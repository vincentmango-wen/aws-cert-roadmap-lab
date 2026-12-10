"""Inspect and deliver the single sealed #396 archive. No delete or restore operations."""

import base64
import datetime as dt
import hashlib
import hmac
import json
import mimetypes
import os
import re
import shutil
import sys
import tarfile
import threading
import zipfile
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait
from pathlib import Path

SEAL = json.loads(Path(__file__).with_name("publish-existing-396.seal.json").read_text())
ETAG = re.compile(r'"[a-fA-F0-9]{32}(?:-[1-9][0-9]*)?"')
MAX_MEMBER = SEAL["maxBytes"]
MAX_TAR = 160 * 1024 * 1024
MIME = {".html": "text/html", ".css": "text/css", ".js": "application/javascript",
        ".json": "application/json", ".xml": "application/xml", ".svg": "image/svg+xml",
        ".txt": "text/plain", ".woff2": "font/woff2", ".webp": "image/webp"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def sha_file(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def sealed_archive(zipped, destination, zip_digest, tar_digest):
    require(zipped.stat().st_size <= MAX_TAR and hmac.compare_digest(sha_file(zipped), zip_digest),
            "Artifact ZIP SHA-256 mismatch")
    inner = destination.parent / "frontend.tar"
    with zipfile.ZipFile(zipped) as archive:
        require(archive.namelist() == ["frontend.tar"] and
                archive.getinfo("frontend.tar").file_size <= MAX_TAR, "Unexpected ZIP layout")
        with archive.open("frontend.tar") as source, inner.open("xb") as target:
            shutil.copyfileobj(source, target)
    require(hmac.compare_digest(sha_file(inner), tar_digest), "Artifact TAR SHA-256 mismatch")
    files = {}
    members = {}
    seen = set()
    with tarfile.open(inner, "r:") as archive:
        for member in archive:
            key = member.name.removeprefix("./")
            if key == "." and member.isdir():
                key = ""
            parts = key.split("/") if key else []
            require((parts or member.isdir()) and
                    all(p not in ("", ".", "..") for p in parts) and
                    not re.search(r"[\\\x00-\x1f\x7f]", key) and
                    (member.isreg() or member.isdir()) and key not in seen,
                    "Unsafe or duplicate TAR entry")
            seen.add(key)
            if member.isdir():
                continue
            require(0 <= member.size <= MAX_MEMBER and len(files) < SEAL["fileCount"],
                    "Unexpected object size or count")
            files[key] = member.size
            members[key] = member
        require(files, "Empty artifact")
        destination.mkdir()
        for key in files:
            target = destination.joinpath(*key.split("/"))
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(members[key]) as source, target.open("xb") as stream:
                shutil.copyfileobj(source, stream)
    return files


def inventory_digest(inventory):
    records = [[key, *inventory[key]] for key in sorted(inventory)]
    return hashlib.sha256(json.dumps(records, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


def make_plan(files, before, expected, guarded, old_only, new_count):
    require(hmac.compare_digest(inventory_digest(before), expected), "Origin inventory differs from approved baseline")
    require(set(before) - set(files) == old_only and len(set(files) - set(before)) == new_count,
            "New or retained key set unexpectedly changed")
    require(all(key in files and key in before and ETAG.fullmatch(before[key][1]) for key in guarded),
            "One or more protected ETags are missing")
    # Write guarded objects first; then immutable assets before entry points.
    def order(key):
        return (0 if key in guarded and key!="sitemap.xml" else
                1 if key.startswith("_next/static/") else 3 if key in ("index.html","sitemap.xml") else 2, key)
    return {key: before[key][1] if key in guarded else ("*" if key not in before else None)
            for key in sorted(files, key=order)}


def list_inventory(s3, bucket):
    result = {}
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket):
        for item in page.get("Contents", []):
            key, size, etag = item["Key"], item["Size"], item["ETag"]
            require(key not in result and len(result) < 20_000 and
                    type(size) is int and size >= 0 and ETAG.fullmatch(etag), "Invalid or oversized S3 inventory")
            result[key] = (size, etag)
    return result


def upload(s3, bucket, root, plan, journal, ensure_active, workers=12):
    stopped = threading.Event()
    lock = threading.Lock()
    with journal.open("x", encoding="utf-8", buffering=1) as log:
        def write(state, key, **extra):
            with lock:
                print(json.dumps({"state": state, "key": key, **extra}, ensure_ascii=False), file=log, flush=True)

        def put(key, condition):
            if stopped.is_set():
                return
            ensure_active()
            path = root.joinpath(*key.split("/"))
            data = path.read_bytes()
            digest = base64.b64encode(hashlib.sha256(data).digest()).decode("ascii")
            content_type = MIME.get(path.suffix) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
            request = dict(Bucket=bucket, Key=key, Body=data, ContentType=content_type, ChecksumSHA256=digest)
            if condition == "*":
                request["IfNoneMatch"] = "*"
            elif condition:
                request["IfMatch"] = condition
            if stopped.is_set():
                return
            write("attempted", key, new=condition == "*")
            try:
                response = s3.put_object(**request)
                require(response.get("ChecksumSHA256") == digest, "PUT response checksum mismatch")
            except Exception as error:
                stopped.set()
                info = getattr(error, "response", {}).get("ResponseMetadata", {})
                write("unconfirmed", key, status=info.get("HTTPStatusCode"))
                raise RuntimeError("A PUT failed or was not confirmed; do not retry") from None
            write("confirmed", key, new=condition == "*")

        def bounded_batch(items, count):
            with ThreadPoolExecutor(max_workers=count) as pool:
                items = iter(items)
                pending = set()

                def queue_one():
                    if not stopped.is_set() and (item := next(items, None)) is not None:
                        pending.add(pool.submit(put, *item))

                try:
                    for _ in range(count):
                        queue_one()
                    while pending:
                        done, unfinished = wait(pending, return_when=FIRST_COMPLETED)
                        pending = unfinished
                        for future in done:
                            future.result()
                        for _ in done:
                            queue_one()
                except Exception:
                    stopped.set()
                    for future in pending:
                        future.cancel()
                    raise

        # Complete guarded keys (other than sitemap) and immutable assets before the remaining files.
        batches = ([], [], [], [])
        for item in plan.items():
            key, condition = item
            group = (3 if key in {"index.html", "sitemap.xml"} else 0 if condition not in (None, "*")
                     else 1 if key.startswith("_next/static/") else 2)
            batches[group].append(item)
        for group, items in enumerate(batches):
            bounded_batch(items, min(workers, 1) if group in (0, 3) else workers)


def check_archive(root):
    data = root / "artifact.zip"
    require(data.stat().st_size == SEAL["zipSize"], "Artifact ZIP size mismatch")
    files = sealed_archive(data, root / "out", SEAL["zipSha256"], SEAL["tarSha256"])
    require(len(files) == SEAL["fileCount"] and sum(files.values()) == SEAL["totalBytes"] and
            max(files.values()) == SEAL["maxBytes"] and set(SEAL["guarded"]) <= set(files),
            "Sealed artifact inventory mismatch")
    for key, expected in SEAL["routes"].items():
        require(sha_file(root / "out" / key) == expected, "Sealed route hash differs")
    (root / "files.json").write_text(json.dumps(files), encoding="utf-8")
    print(f"Verified both digests and {len(files)} files without AWS")


def deadline():
    expiry=dt.datetime.fromisoformat(json.loads(os.environ["UPLOAD_ATTESTATION"])["expiresAt"])
    require(expiry > dt.datetime.now(dt.timezone.utc), "Write window closed")


def clients():
    import boto3
    from botocore.config import Config
    region = os.environ["AWS_REGION"]
    cfg = Config(region_name=region, retries={"total_max_attempts": 1},
                 connect_timeout=5, read_timeout=15, max_pool_connections=16,
                 ignore_configured_endpoint_urls=True)
    return boto3.session.Session(), cfg


def main(mode):
    root=Path(os.environ["RUNNER_TEMP"],"publish-396")
    if mode=="verify":
        return check_archive(root)
    # Independently bind the intended account resources before acquiring a client.
    targets=[os.environ[k] for k in ("AWS_REGION","S3_BUCKET","DISTRIBUTION","RELEASE_ROLE_ARN")]
    require(hashlib.sha256("\n".join(targets).encode()).hexdigest()==SEAL["targetSha256"], "Wrong production target")
    deadline()
    session, config=clients()
    bucket, distro=targets[1:3]
    if mode=="inventory":
        print(inventory_digest(list_inventory(session.client("s3", config=config), bucket)))
        return
    if mode=="publish":
        s3 = session.client("s3", config=config)
        before=list_inventory(s3,bucket)
        require(len(before)==SEAL["existingCount"],"Unexpected baseline object count")
        files=json.loads((root/"files.json").read_text())
        plan=make_plan(files,before,json.loads(os.environ["UPLOAD_ATTESTATION"])["baselineInventorySha256"],
                       set(SEAL["guarded"]),set(SEAL["oldOnly"]),SEAL["newCount"])
        for key in SEAL["guarded"]:
            current=s3.head_object(Bucket=bucket,Key=key)
            require((current["ContentLength"],current["ETag"]) == before[key], "Protected object changed before first write")
        (root/"intended-new-keys.json").write_text(json.dumps([k for k in plan if k not in before]), encoding="utf-8")
        upload(s3,bucket,root/"out",plan,root/"writes.jsonl",deadline)
        # The invalidation is a separate step and cannot run after a failed PUT.
        print(f"Confirmed {len(plan)} single PUTs; retained {len(SEAL['oldOnly'])} older static objects")
        return
    if mode=="invalidate":
        cf=session.client("cloudfront",config=config)
        result=cf.create_invalidation(DistributionId=distro,InvalidationBatch={
            "Paths":{"Quantity":1,"Items":["/*"]},"CallerReference":"publish-existing-396-"+os.environ["GITHUB_RUN_ID"]})
        job=result["Invalidation"]["Id"]
        (root/"invalidation-id.txt").write_text(job, encoding="utf-8")
        cf.get_waiter("invalidation_completed").wait(DistributionId=distro,Id=job,
                                                   WaiterConfig={"Delay":10,"MaxAttempts":36})
        deadline()
        print("One CloudFront invalidation completed")
        return
    raise ValueError("Unknown upload-only mode")


if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except Exception as error:
        status=getattr(error,"response",{}).get("ResponseMetadata",{}).get("HTTPStatusCode")
        detail=str(error) if isinstance(error,(ValueError,RuntimeError)) else type(error).__name__
        print(f"Publish stopped: {detail} (HTTP {status if status else 'unavailable'}). No automatic retry.",
              file=sys.stderr)
        sys.exit(1)
