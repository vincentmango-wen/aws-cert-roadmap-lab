"""Signed operator helper. It sends requests only to the exact staging HTTP API."""
import argparse
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


def request_plan(args):
    if not re.fullmatch(r"[a-z0-9]{10}", args.api_id):
        raise ValueError("Expected the exact 10-character API ID of the approved staging stack")
    if not re.fullmatch(r"[a-z]{2}(?:-[a-z]+)+-\d+", args.region):
        raise ValueError("Invalid AWS Region")
    match = re.fullmatch(r"arn:aws:iam::([0-9]{12}):role/(?:[^/]+/)*([A-Za-z0-9_+=,.@-]+)", args.role_arn)
    if not match:
        raise ValueError("Expected the approved staging moderator IAM role ARN")
    prefix = f"arn:aws:sts::{match[1]}:assumed-role/{match[2]}/"
    url = f"https://{args.api_id}.execute-api.{args.region}.amazonaws.com/staging/v1/moderation/comments"
    if args.action == "queue":
        if args.after is not None and not re.fullmatch(r"[0-9]{10}#[a-f0-9]{32}", args.after):
            raise ValueError("Invalid queue cursor")
        return "GET", url + ("?" + urllib.parse.urlencode({"after": args.after}) if args.after else ""), None, prefix
    pattern = r"[0-9]{10}#[a-f0-9]{32}" if args.action in ("approve", "reject") else r"[a-f0-9]{32}"
    if not re.fullmatch(pattern, args.id):
        raise ValueError("Invalid comment ID")
    payload = {key: getattr(args, key) for key in ("action", "id")}
    if args.action in ("reply", "unpublish"):
        payload.update(locale=args.locale, questionId=args.question)
    if args.action in ("approve", "reply"):
        with args.text_file.open("rb") as source:
            approved = source.read(12_001)
        if len(approved) > 12_000:
            raise ValueError("Text file is too large")
        payload["text"] = approved.decode("utf-8")
    return "POST", url + "/actions", json.dumps(payload).encode(), prefix


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ("profile", "api-id", "region", "role-arn"):
        parser.add_argument("--" + flag, required=True)
    subs = parser.add_subparsers(dest="action", required=True)
    subs.add_parser("queue").add_argument("--after")
    for verb in ("approve", "reject", "reply", "unpublish"):
        sub = subs.add_parser(verb)
        sub.add_argument("id")
        if verb in ("reply", "unpublish"):
            sub.add_argument("locale", choices=("ja", "en", "zh"))
            sub.add_argument("question")
        if verb in ("approve", "reply"):
            sub.add_argument("--text-file", type=Path, required=True)
    args = parser.parse_args()
    try:
        method, url, data, prefix = request_plan(args)
    except (ValueError, OSError):
        parser.exit(2, "Invalid staging arguments or unreadable review file.\n")

    try:
        import boto3
        from botocore.auth import SigV4Auth
        from botocore.awsrequest import AWSRequest
        session = boto3.Session(profile_name=args.profile, region_name=args.region)
        creds = session.get_credentials().get_frozen_credentials()
        if not creds.token:
            parser.exit(2, "Use the staging role's short-lived, MFA-authenticated profile.\n")
        # Use the exact same frozen credentials for the identity probe and signature.
        sts = session.client("sts", aws_access_key_id=creds.access_key,
                             aws_secret_access_key=creds.secret_key, aws_session_token=creds.token)
        if not sts.get_caller_identity()["Arn"].startswith(prefix):
            parser.exit(2, "The profile is not the requested staging moderator role.\n")
        headers = {"content-type": "application/json"} if data is not None else {}
        req = AWSRequest(method=method, url=url, data=data, headers=headers)
        SigV4Auth(creds, "execute-api", args.region).add_auth(req)
        signed = urllib.request.Request(url, data=data, headers=dict(req.headers), method=method)
        with urllib.request.build_opener(NoRedirect).open(signed, timeout=10) as response:
            reading = response.read(160_001)
            if len(reading) > 160_000:
                parser.exit(2, "Unexpected staging response size.\n")
            print(json.dumps(json.loads(reading), ensure_ascii=False, indent=2))
    except urllib.error.HTTPError as exc:
        parser.exit(1, f"Moderation request failed (HTTP {exc.code}).\n")
    except Exception:
        parser.exit(1, "Moderation request failed. Check staged API/profile configuration.\n")


if __name__ == "__main__":
    main()
