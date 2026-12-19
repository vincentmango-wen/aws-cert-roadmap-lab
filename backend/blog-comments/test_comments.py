import json
import unittest
from uuid import uuid4

from comments import CommentService
from fake_store import Store


NOW = 1_800_000_000
ACTOR = "arn:aws:sts::123456789012:assumed-role/moderator/session"
ORIGIN = "https://preview.example.com"
ROUTES = {
    "create": "POST /v1/blog/{locale}/{postId}/comments",
    "read": "GET /v1/blog/{locale}/{postId}/comments",
    "queue": "GET /v1/moderation/blog-comments",
    "action": "POST /v1/moderation/blog-comments/actions",
}


def request(kind, data=None, locale="en", identity=None, origin=ORIGIN, post="blog-001"):
    event = {
        "version": "2.0", "routeKey": ROUTES[kind], "headers": {"origin": origin},
        "pathParameters": {"locale": locale, "postId": post},
        "requestContext": {"http": {"sourceIp": "192.0.2.1"}},
    }
    if data is not None:
        event["body"] = json.dumps(data)
    if identity:
        event["requestContext"]["authorizer"] = {"iam": {"userArn": identity}}
    return event


def run(handler, req):
    res = handler(req)
    assert res["headers"]["cache-control"] == "no-store"
    return res["statusCode"], json.loads(res["body"])


class TestComments(unittest.TestCase):
    def setUp(self):
        self.clock = NOW
        self.store = Store()
        self.service = CommentService(
            self.store, {"en": {"blog-001"}, "ja": {"blog-001"}, "zh": set()},
            origin=ORIGIN, rate_salt="local-salt-only-not-an-aws-secret", moderator_prefix=ACTOR.rsplit("/", 1)[0] + "/",
            enabled=True, clock=lambda: self.clock,
        )

    def submit(self, **data):
        return run(self.service.submit, request("create", {
            "intent": "public", "consent": True, "text": "Needs a source.", "intentId": uuid4().hex, **data,
        }))

    def action(self, verb, record_id, **data):
        return run(self.service.moderate, request("action", {
            "action": verb, "id": record_id, **data,
        }, identity=ACTOR))

    def queued(self):
        return run(self.service.moderate, request("queue", identity=ACTOR))[1]["items"]

    def test_intent_validation_and_rate_limit(self):
        self.assertEqual(self.submit(intent="private")[0], 400)
        self.assertEqual(self.submit(consent=False)[0], 400)
        self.assertEqual(self.submit(email="raw@example.com")[0], 400)
        self.assertEqual(self.submit(text="mail me at person@example.com")[0], 400)
        self.assertEqual(self.submit(text="Call 0912-345-678")[0], 400)
        self.assertEqual(self.submit(text="<script>alert(1)</script>")[0], 400)
        self.assertEqual(self.submit(text="a" * 1001)[0], 400)
        self.assertEqual(run(self.service.submit, request("create", {
            "intent": "public", "consent": True, "text": "Example", "intentId": uuid4().hex,
        }, origin="https://other.example.com"))[0], 403)
        self.assertEqual(self.submit()[0], 202)
        self.assertEqual(self.submit()[0], 202)
        self.assertEqual(self.submit()[0], 202)
        self.assertEqual(self.submit()[0], 429)
        self.assertNotIn("192.0.2.1", repr(self.store.__dict__))

    def test_retry_does_not_create_or_charge_a_second_submission(self):
        key = "a" * 32
        self.assertEqual(self.submit(intentId=key)[0], 202)
        self.clock += 601
        self.assertEqual(self.submit(intentId=key)[0], 202)
        self.assertEqual(self.submit(intentId=key, text="A different body")[0], 409)
        self.assertEqual(len(self.store.pending_rows), 1)
        self.assertEqual(sum(self.store.rates.values()), 2)

    def test_public_projection_and_moderation(self):
        self.assertEqual(self.submit()[0], 202)
        key = self.queued()[0]["id"]
        self.assertEqual(run(self.service.read, request("read")), (200, {"comments": []}))
        self.assertEqual(run(self.service.moderate, request("queue")), (403, {"error": "forbidden"}))
        spoof = request("queue")
        spoof["headers"]["x-role-arn"] = ACTOR
        self.assertEqual(run(self.service.moderate, spoof)[0], 403)
        self.assertEqual(self.action("approve", key, text="Corrected wording.")[0], 200)
        self.assertEqual(self.queued(), [])
        published = run(self.service.read, request("read"))[1]["comments"][0]
        public_id = published["id"]
        self.assertRegex(public_id, r"^[a-f0-9]{32}$")
        self.assertNotIn(public_id, key)
        self.assertEqual(self.action("reply", key, text="Invalid", locale="en", postId="blog-001")[0], 400)
        self.assertEqual(self.action("reply", public_id, text="Thanks.", locale="en", postId="blog-001")[0], 200)
        self.assertEqual(self.action("reply", public_id, text="Second", locale="en", postId="blog-001")[0], 409)
        comments = run(self.service.read, request("read"))[1]["comments"]
        self.assertEqual(set(comments[0]), {"id", "text", "publishedAt", "reply"})
        self.assertEqual(comments[0]["text"], "Corrected wording.")
        self.assertEqual(comments[0]["reply"]["text"], "Thanks.")
        self.assertEqual(run(self.service.read, request("read", locale="ja")), (200, {"comments": []}))
        self.assertEqual(run(self.service.read, request("read", locale="zh"))[0], 404)
        self.assertEqual(self.action("unpublish", public_id, locale="en", postId="blog-001")[0], 200)
        self.assertEqual(run(self.service.read, request("read")), (200, {"comments": []}))

    def test_expiry_denies_review_and_write_even_before_ttl(self):
        self.assertEqual(self.submit()[0], 202)
        key = self.queued()[0]["id"]
        self.clock += 30 * 86400
        self.assertIn(key, self.store.pending_rows)
        self.assertEqual(self.queued(), [])
        self.assertEqual(self.action("approve", key, text="Too late.")[0], 409)
        self.assertEqual(run(self.service.read, request("read")), (200, {"comments": []}))

    def test_moderation_cursor_is_returned_for_filtered_empty_page(self):
        self.assertEqual(self.submit()[0], 202)
        live_id = self.queued()[0]["id"]
        for offset in range(25):
            key = f"{NOW+offset+1:010d}#" + uuid4().hex
            self.store.pending_rows[key] = {"id": key, "expiresAt": NOW}
        first = request("queue", identity=ACTOR)
        status, payload = run(self.service.moderate, first)
        self.assertEqual(status, 200)
        self.assertEqual(payload["items"], [])
        self.assertTrue(payload["next"])
        first["queryStringParameters"] = {"after": payload["next"]}
        _, second = run(self.service.moderate, first)
        self.assertEqual(second["items"][0]["id"], live_id)
        self.assertIsNone(second["next"])

    def test_reject_does_not_publish(self):
        self.assertEqual(self.submit()[0], 202)
        self.assertEqual(self.action("reject", self.queued()[0]["id"])[0], 200)
        self.assertEqual(self.queued(), [])
        self.assertEqual(run(self.service.read, request("read")), (200, {"comments": []}))

    def test_disabled_has_no_store_effects(self):
        self.service.enabled = False
        for method, kind in ((self.service.submit, "create"), (self.service.read, "read"),
                             (self.service.moderate, "queue")):
            self.assertEqual(run(method, request(kind))[0], 404)
        self.assertFalse(self.store.pending_rows)
        self.assertFalse(self.store.public_rows)


    def test_two_articles_and_three_languages_remain_independent(self):
        scopes = [(locale, post) for locale in ("ja", "en", "zh") for post in ("blog-001", "blog-002")]
        self.service.catalog = {locale: {"blog-001", "blog-002"} for locale in ("ja", "en", "zh")}
        expected = {}
        for index, (locale, post) in enumerate(scopes):
            raw = f"Draft {index}"
            submit = request("create", {"intent": "public", "consent": True, "text": raw,
                                         "intentId": uuid4().hex}, locale=locale, post=post)
            submit["requestContext"]["http"]["sourceIp"] = f"192.0.2.{index + 1}"
            self.assertEqual(run(self.service.submit, submit)[0], 202)
            self.assertEqual(run(self.service.read, request("read", locale=locale, post=post)), (200, {"comments": []}))
            pending = self.queued()[0]
            self.assertEqual((pending["locale"], pending["postId"]), (locale, post))
            expected[locale, post] = f"Reviewed article comment {index}"
            self.assertEqual(self.action("approve", pending["id"], text=expected[locale, post])[0], 200)

        for locale, post in scopes:
            status, reply = run(self.service.read, request("read", locale=locale, post=post))
            self.assertEqual(status, 200)
            self.assertEqual([row["text"] for row in reply["comments"]], [expected[locale, post]])
        for invalid in ("blog-999", "clf-013", "../blog-001"):
            self.assertEqual(run(self.service.read, request("read", post=invalid))[0], 404)
            self.assertEqual(run(self.service.submit, request("create", {}, post=invalid))[0], 404)
        wrong = request("read")
        wrong["routeKey"] = "GET /v1/questions/{locale}/{questionId}/comments"
        self.assertEqual(run(self.service.read, wrong)[0], 404)
