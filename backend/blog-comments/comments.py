"""Isolated HTTP API v2 handlers for moderated blog article comments."""
import datetime as dt
import hashlib
import hmac
import ipaddress
import json
import os
import re
import time
import unicodedata
import uuid
from functools import lru_cache
from pathlib import Path

POST = "POST /v1/blog/{locale}/{postId}/comments"
GET = "GET /v1/blog/{locale}/{postId}/comments"
QUEUE = "GET /v1/moderation/blog-comments"
ACTION = "POST /v1/moderation/blog-comments/actions"
POST_ID = re.compile(r"blog-[0-9]{3,6}")
ID = re.compile(r"[0-9]{10}#[a-f0-9]{32}")
OPAQUE = re.compile(r"[a-f0-9]{32}")
SESSION = re.compile(r"[A-Za-z0-9_+=,.@-]{2,64}")
PRIVATE = re.compile(r"[\w.\-+]+@[\w.-]+\.[\w]+|(?<!\w)\+?\d(?:[\s.()-]*\d){7,}(?!\w)|"
                     r"https?://|www\.|AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|-----BEGIN[^\n]*KEY-----", re.I)
LIMIT = 1000
WINDOW_SEC = 600
PENDING_SEC = 30 * 86400


def result(status, value):
    return {"statusCode": status, "headers": {
        "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
        "x-content-type-options": "nosniff",
    }, "body": json.dumps(value, ensure_ascii=False)}


def error(status, name):
    return result(status, {"error": name})


def stamp(now):
    return dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat()


def parse_body(event):
    if event.get("isBase64Encoded"):
        return {}
    raw = event.get("body")
    if not isinstance(raw, str) or len(raw.encode("utf-8", errors="replace")) > 12_000:
        return {}
    try:
        data = json.loads(raw)
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def plain(value):
    if not isinstance(value, str):
        return None
    clean = unicodedata.normalize("NFC", value.strip())
    if not 1 <= len(clean) <= LIMIT or any(
        ch != "\n" and unicodedata.category(ch) in ("Cc", "Cs", "Cf") for ch in clean
    ):
        return None
    inspected = unicodedata.normalize("NFKC", clean)
    if "<" in inspected or ">" in inspected or PRIVATE.search(inspected):
        return None
    return clean


def named(mapping, key):
    value = mapping.get(key) if isinstance(mapping, dict) else None
    return value if isinstance(value, dict) else {}


class CommentService:
    def __init__(self, store, catalog, *, origin, rate_salt, moderator_prefix, enabled, clock=time.time):
        self.store, self.catalog = store, catalog
        self.origin, self.rate_salt = origin, rate_salt
        self.moderator_prefix, self.enabled, self.clock = moderator_prefix, enabled, clock

    def visible(self, locale, article):
        return (
            isinstance(locale, str) and isinstance(article, str) and POST_ID.fullmatch(article)
            and article in self.catalog.get(locale, ())
        )

    def route(self, event, *keys):
        return self.enabled and event.get("version") == "2.0" and event.get("routeKey") in keys

    def submit(self, event):
        if not self.route(event, POST):
            return error(404, "not_found")
        if not self.origin or named(event, "headers").get("origin") != self.origin:
            return error(403, "forbidden")
        params = named(event, "pathParameters")
        loc, article = params.get("locale"), params.get("postId")
        if not self.visible(loc, article):
            return error(404, "not_found")
        data = parse_body(event)
        if set(data) != {"intent", "consent", "text", "intentId"} or data["intent"] != "public" or data["consent"] is not True:
            return error(400, "invalid")
        intent_id = data["intentId"]
        text = plain(data["text"])
        if not isinstance(intent_id, str) or not OPAQUE.fullmatch(intent_id) or text is None:
            return error(400, "invalid")
        if len(self.rate_salt) < 32:
            return error(503, "unavailable")
        try:
            address = ipaddress.ip_address(named(named(event, "requestContext"), "http").get("sourceIp", ""))
        except ValueError:
            return error(400, "invalid")
        # Keyed, time-bucketed identifier only; do not log or persist the source address.
        address = getattr(address, "ipv4_mapped", None) or address
        if address.version == 6:
            address = ipaddress.ip_network((address, 64), strict=False).network_address
        now = int(self.clock())
        window = now // WINDOW_SEC
        digest = hmac.new(self.rate_salt.encode(), f"{window}|{address}".encode(), hashlib.sha256).hexdigest()
        identifier = f"{now:010d}#{uuid.uuid4().hex}"
        binding = hmac.new(self.rate_salt.encode(),
                           json.dumps(["blog-comment/v1", intent_id, loc, article, text]).encode(),
                           hashlib.sha256).hexdigest()
        queued = self.store.enqueue({
            "id": identifier, "locale": loc, "postId": article, "text": text,
            "submittedAt": stamp(now), "expiresAt": now + PENDING_SEC,
        }, f"address#{window}#{digest}", window, intent_id, binding, now)
        if queued == "accepted":
            return result(202, {"accepted": True})
        if queued == "conflict":
            return error(409, "conflict")
        return error(429, "rate_limit")

    def read(self, event):
        if not self.route(event, GET):
            return error(404, "not_found")
        params = named(event, "pathParameters")
        loc, article = params.get("locale"), params.get("postId")
        if not self.visible(loc, article):
            return error(404, "not_found")
        comments = []
        for row in self.store.read(loc, article):
            item = {key: row[key] for key in ("id", "text", "publishedAt")}
            if isinstance(row.get("reply"), dict):
                item["reply"] = {key: row["reply"][key] for key in ("text", "publishedAt")}
            comments.append(item)
        return result(200, {"comments": comments})

    def moderate(self, event):
        if not self.route(event, QUEUE, ACTION):
            return error(404, "not_found")
        identity = named(named(named(event, "requestContext"), "authorizer"), "iam")
        actor = identity.get("userArn", "")
        if not self.moderator_prefix or not isinstance(actor, str) or not actor.startswith(self.moderator_prefix):
            return error(403, "forbidden")
        if not SESSION.fullmatch(actor[len(self.moderator_prefix):]):
            return error(403, "forbidden")
        now = int(self.clock())
        if event.get("routeKey") == QUEUE:
            query = named(event, "queryStringParameters")
            after = query.get("after")
            if set(query) - {"after"} or (after and (not isinstance(after, str) or not ID.fullmatch(after))):
                return error(400, "invalid")
            rows, next_cursor = self.store.queue(now, after)
            return result(200, {
                "items": [{key: row[key] for key in ("id", "locale", "postId", "text", "submittedAt")}
                          for row in rows if row["expiresAt"] > now],
                "next": next_cursor,
            })
        data = parse_body(event)
        verb, identifier = data.get("action"), data.get("id")
        required = {
            "approve": {"action", "id", "text"},
            "reject": {"action", "id"},
            "reply": {"action", "id", "locale", "postId", "text"},
            "unpublish": {"action", "id", "locale", "postId"},
        }
        if (not isinstance(verb, str) or verb not in required or set(data) != required[verb]
                or not isinstance(identifier, str)
                or not (ID if verb in ("approve", "reject") else OPAQUE).fullmatch(identifier)):
            return error(400, "invalid")
        text = plain(data.get("text")) if "text" in data else None
        if "text" in data and text is None:
            return error(400, "invalid")
        if verb == "approve":
            pending = self.store.pending(identifier)
            if not pending or pending["expiresAt"] <= now:
                return error(409, "conflict")
            loc, article = pending["locale"], pending["postId"]
            if not self.visible(loc, article):
                return error(404, "not_found")
            changed = self.store.approve(identifier, now, {
                # Sort pagination by publication time. This prefix carries only the already public time,
                # never any portion of the pending record ID.
                "id": f"{now:012x}{uuid.uuid4().hex[12:]}", "locale": loc, "postId": article,
                "text": text, "publishedAt": stamp(now),
            }, actor)
        elif verb == "reject":
            changed = self.store.reject(identifier, now, actor)
        else:
            loc, article = data["locale"], data["postId"]
            if not (isinstance(loc, str) and loc in ("ja", "en", "zh")
                    and isinstance(article, str) and POST_ID.fullmatch(article)):
                return error(400, "invalid")
            if verb == "reply":
                if not self.visible(loc, article):
                    return error(404, "not_found")
                changed = self.store.reply(loc, article, identifier, {
                    "text": text, "publishedAt": stamp(now),
                }, actor)
            else:
                # Allow cleanup if a previously public article was unpublished.
                changed = self.store.unpublish(loc, article, identifier, actor)
        return result(200, {"ok": True}) if changed else error(409, "conflict")


@lru_cache
def runtime():
    import boto3  # supplied by the Lambda runtime; no AWS SDK required by domain unit tests
    from dynamo_store import DynamoStore
    catalog = json.loads(Path(__file__).with_name("catalog.json").read_text(encoding="utf-8"))
    return CommentService(
        DynamoStore(boto3.client("dynamodb"), os.environ.get("PENDING_TABLE"), os.environ.get("PUBLIC_TABLE")),
        {key: set(values) for key, values in catalog.items()}, origin=os.environ.get("COMMENT_ORIGIN"),
        rate_salt=os.environ.get("RATE_SALT", ""), moderator_prefix=os.environ.get("MODERATOR_PREFIX"),
        enabled=True,
    )


def invoke(method, event):
    if os.environ.get("COMMENTS_ENABLED") != "true":
        return error(404, "not_found")
    try:
        return getattr(runtime(), method)(event)
    except Exception:  # No logging of events, SDK messages/requests, moderation content, or source IPs.
        return error(503, "unavailable")


def submit(event, _context):
    return invoke("submit", event)


def read(event, _context):
    return invoke("read", event)


def moderate(event, _context):
    return invoke("moderate", event)
