import datetime
import json
import tempfile
import unittest
from pathlib import Path
from uuid import uuid4
from zipfile import ZipFile

from dynamo_store import DynamoStore
from package import ROOT, package, published_catalog


class Recorder:
    def __init__(self):
        self.operations = []
        self.gets = []

    def get_item(self, **params):
        self.gets.append(params)
        return {}

    def transact_write_items(self, **params):
        self.operations.extend(params["TransactItems"])


class TestStagingContract(unittest.TestCase):
    def test_idempotency_counters_and_pending_insert_are_one_transaction(self):
        client = Recorder()
        db = DynamoStore(client, "private", None)
        self.assertEqual(db.enqueue({
            "id": "1800000000#" + uuid4().hex, "text": "review me", "expiresAt": 1802592000,
        }, "address#123#hash", 123, "a" * 32, "digest", 1800000000), "accepted")
        self.assertEqual(len(client.gets), 1)
        self.assertTrue(client.gets[0]["ConsistentRead"])
        self.assertEqual(client.gets[0]["Key"]["pk"], {"S": "INTENT"})
        self.assertEqual(len(client.operations), 4)
        self.assertTrue(all(next(iter(action.values()))["TableName"] == "private" for action in client.operations))
        self.assertEqual(client.operations[2]["Put"]["Item"]["pk"], {"S": "INTENT"})
        self.assertNotIn("text", client.operations[2]["Put"]["Item"])
        self.assertEqual(client.operations[3]["Put"]["Item"]["pk"], {"S": "QUEUE"})
        self.assertTrue(all("ConditionExpression" in next(iter(i.values())) for i in client.operations))

    def test_retry_short_circuits_database_writes(self):
        client = Recorder()
        response = lambda **_: {"Item": {"expiresAt": {"N": "1800000001"}, "binding": {"S": "digest"}}}
        client.get_item = response
        result = DynamoStore(client, "private", None).enqueue(
            {}, "ignored", 3, "a" * 32, "digest", 1800000000)
        self.assertEqual(result, "accepted")
        self.assertEqual(client.operations, [])

    def test_queue_passes_real_last_evaluated_key_when_no_rows_survive(self):
        client = Recorder()
        key = "1800000000#" + uuid4().hex
        client.query = lambda **_: {"Items": [], "LastEvaluatedKey": {"sk": {"S": key}}}
        store = DynamoStore(client, "private", None)
        self.assertEqual(store.queue(1800000000), ([], key))

    def test_approval_public_item_ignores_private_fields(self):
        recorded = Recorder()
        db = DynamoStore(recorded, "private", "public")
        queue_id = "1800000000#" + uuid4().hex
        public_id = uuid4().hex
        self.assertTrue(db.approve(queue_id, 1800000000, {
            "id": public_id, "locale": "ja", "postId": "blog-001", "text": "Approved.",
            "publishedAt": datetime.datetime.fromtimestamp(1800000000, datetime.timezone.utc).isoformat(),
            "intent": "never-published", "rawEmail": "never-published",
        }, "trusted request identity"))
        self.assertEqual(recorded.operations[0]["Delete"]["Key"]["sk"], {"S": queue_id})
        self.assertIn("expiresAt > :now", recorded.operations[0]["Delete"]["ConditionExpression"])
        self.assertEqual(recorded.operations[0]["Delete"]["ExpressionAttributeValues"][":now"], {"N": "1800000000"})
        public = recorded.operations[1]["Put"]
        self.assertEqual(public["TableName"], "public")
        self.assertEqual(public["Item"]["sk"], {"S": public_id})
        self.assertEqual(set(public["Item"]), {"pk", "sk", "id", "text", "publishedAt"})

    def test_staging_gate_role_separation_iam_and_logging(self):
        template = json.loads((ROOT / "infra" / "blog-comments" / "staging.template.json").read_text())
        self.assertEqual(template["Parameters"]["EnableIsolatedStaging"]["Default"], "false")
        self.assertTrue(template["Parameters"]["RateSalt"]["NoEcho"])
        resources = template["Resources"]
        self.assertTrue(all(v["Condition"] == "IsStagingEnabled" for v in resources.values()))
        self.assertEqual(resources["PendingTable"]["Properties"]["TimeToLiveSpecification"],
                         {"AttributeName": "expiresAt", "Enabled": True})
        for suffix in ("Queue", "Action"):
            self.assertEqual(resources[suffix + "Route"]["Properties"]["AuthorizationType"], "AWS_IAM")
        for suffix in ("Read", "Submit"):
            self.assertEqual(resources[suffix + "Route"]["Properties"]["AuthorizationType"], "NONE")
        read = json.dumps(resources["ReadRole"])
        submit = json.dumps(resources["SubmitRole"])
        self.assertNotIn("PendingTable", read)
        self.assertNotIn("PublicTable", submit)
        self.assertNotIn("dynamodb:", json.dumps(resources["ModeratorRole"]))
        self.assertIn("aws:MultiFactorAuthPresent", json.dumps(resources["ModeratorRole"]))
        self.assertNotIn("sourceIp", resources["Staging"]["Properties"]["AccessLogSettings"]["Format"])

    def test_bundle_is_deterministic_and_rejects_question_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            scope = Path(directory)
            source = scope / "catalog.json"
            catalog = {"ja": ["blog-001", "blog-002"], "en": [], "zh": ["blog-002"]}
            source.write_text(json.dumps(catalog))
            self.assertEqual(published_catalog(source), catalog)
            first, second = scope / "one.zip", scope / "two.zip"
            package(first, source)
            package(second, source)
            self.assertEqual(first.read_bytes(), second.read_bytes())
            with ZipFile(first) as archive:
                self.assertEqual(set(archive.namelist()), {"comments.py", "dynamo_store.py", "catalog.json"})
                self.assertEqual(json.loads(archive.read("catalog.json")), catalog)
            source.write_text(json.dumps({**catalog, "ja": ["clf-013"]}))
            with self.assertRaises(ValueError):
                published_catalog(source)

    def test_stage_is_blog_only_and_has_no_default_provisioning(self):
        t = json.loads((ROOT / "infra" / "blog-comments" / "staging.template.json").read_text())
        resources = t["Resources"]
        self.assertEqual(resources["ReadRoute"]["Properties"]["RouteKey"], "GET /v1/blog/{locale}/{postId}/comments")
        self.assertEqual(resources["SubmitRoute"]["Properties"]["RouteKey"], "POST /v1/blog/{locale}/{postId}/comments")
        self.assertEqual(resources["QueueRoute"]["Properties"]["RouteKey"], "GET /v1/moderation/blog-comments")
        self.assertTrue(all(v["Condition"] == "IsStagingEnabled" for v in resources.values()))
        self.assertNotIn("QUESTION#", json.dumps(t))
