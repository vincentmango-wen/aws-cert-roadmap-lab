#!/usr/bin/env python3
"""Read-only Friday CloudFront source and association comparison."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
FUNCTIONS = {
    "aws-cert-url-rewrite": "url-rewrite.js",
    "aws437-first-publication-rewrite": "first-publication-rewrite.js",
}
WWW = "www.aws-cert-roadmap-lab.com"
APEX = "aws-cert-roadmap-lab.com"
PREFIX = "/.well-known/first-publication/v1/*"
ENV = {**os.environ, "AWS_MAX_ATTEMPTS": "1", "AWS_PAGER": "", "AWS_CLI_AUTO_PROMPT": "off"}


def read(operation, *args):
    allowed = {"list-distributions", "get-distribution-config", "describe-function", "get-function"}
    if operation not in allowed:
        raise ValueError
    result = subprocess.run(
        ["aws", "--region", "us-east-1", "--no-cli-pager", "--output", "json",
         "cloudfront", operation, *args],
        env=ENV, capture_output=True, check=True, timeout=90,
    )
    return json.loads(result.stdout)


def inventory(objects):
    def associations(item):
        for pattern, behavior in [("default", item["DefaultCacheBehavior"])] + [
            (b["PathPattern"], b) for b in item.get("CacheBehaviors", {}).get("Items", [])
        ]:
            for association in behavior.get("FunctionAssociations", {}).get("Items", []):
                yield (pattern, association["EventType"], association["FunctionARN"].rsplit("/", 1)[-1])
    return [(item["Id"], *row) for item in objects for row in associations(item)]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    listed = read("list-distributions")["DistributionList"]
    if listed.get("IsTruncated") is not False:
        raise ValueError
    objects = listed.get("Items", [])
    matching = [d for d in objects if {WWW, APEX} & set(d.get("Aliases", {}).get("Items", []))]
    if len(matching) != 1 or not {WWW, APEX} <= set(matching[0]["Aliases"]["Items"]):
        raise ValueError
    dist = matching[0]
    identifier = dist["Id"]
    expected_rows = sorted([
        (identifier, "default", "viewer-request", "aws-cert-url-rewrite"),
        (identifier, PREFIX, "viewer-request", "aws437-first-publication-rewrite"),
    ])
    rows = sorted(row for row in inventory(objects) if row[0] == identifier or row[-1] in FUNCTIONS)
    first = read("get-distribution-config", "--id", identifier)
    configured_rows = sorted(inventory([dict(first["DistributionConfig"], Id=identifier)]))
    if rows != expected_rows or configured_rows != expected_rows:
        print("DRIFT: viewer-request associations")
        return 1
    good = dist["Status"] == "Deployed"
    with TemporaryDirectory(prefix="cf401-drift-") as directory:
        for name, filename in FUNCTIONS.items():
            expected = digest(ROOT / filename)
            for stage in ("LIVE", "DEVELOPMENT"):
                args = ("--name", name, "--stage", stage)
                before = read("describe-function", *args)
                path = Path(directory) / "code.js"
                received = read("get-function", *args, str(path))
                after = read("describe-function", *args)
                if not before["ETag"] or not before["ETag"] == received["ETag"] == after["ETag"]:
                    raise ValueError
                actual = digest(path)
                path.unlink()
                same = expected == actual
                good &= same
                print(f"{name} {stage}: {'MATCH' if same else 'DRIFT'} repo={expected} aws={actual}")
    if first != read("get-distribution-config", "--id", identifier):
        raise ValueError
    print("Associations: expected two viewer-request behaviors; distribution "
          + ("deployed" if dist["Status"] == "Deployed" else "not deployed"))
    return 0 if good else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, KeyError, ValueError, TypeError, subprocess.SubprocessError):
        print("STOP: AWS read, data shape, or snapshot consistency check failed.", file=sys.stderr)
        sys.exit(2)
