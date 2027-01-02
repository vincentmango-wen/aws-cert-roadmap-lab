"""Offline boundary tests; injected client captures requests without contacting AWS."""
import importlib
import unittest
from copy import deepcopy
from datetime import datetime, timezone

from history import AnswerHistory, GradingManifest, Question
from test_history import MemoryStore, ALICE, EXAM, attempt_id


class ClientError(Exception):
    def __init__(self, code, reasons=None):
        self.response = {"Error": {"Code": code}}
        if reasons is not None:
            self.response["CancellationReasons"] = reasons


class RecordingClient:
    def __init__(self):
        self.calls = []
        self.result = {}
        self.error = None

    def call(self, name, arguments):
        self.calls.append((name, arguments))
        if self.error:
            raise self.error
        return deepcopy(self.result)

    def transact_get_items(self, **kwargs):
        return self.call("get", kwargs)

    def transact_write_items(self, **kwargs):
        return self.call("write", kwargs)

    def query(self, **kwargs):
        return self.call("query", kwargs)

    def batch_write_item(self, **kwargs):
        return self.call("batch", kwargs)


A = ("MEMBER#alice-member", "PROFILE")
C = ("MEMBER#alice-member", "HISTORY#SAA-C03#CONTROL")
I = ("MEMBER#alice-member", "HISTORY#SAA-C03#GEN#0#A#unique")


def av_key(key):
    return {"PK": {"S": key[0]}, "SK": {"S": key[1]}}


class DynamoContractTests(unittest.TestCase):
    def setUp(self):
        try:
            module = importlib.import_module("dynamo_store")
        except ModuleNotFoundError:
            self.fail("The approved DynamoDB transaction adapter does not exist yet")
        self.client = RecordingClient()
        self.store = module.DynamoStore(self.client, "synthetic-members")

    def test_transact_get_snapshot_and_absent_item(self):
        self.client.result = {"Responses": [{"Item": av_key(A) | {"status": {"S": "ACTIVE"}}}, {}]}
        self.assertEqual(self.store.get_many([A, C]), {A: {"status": "ACTIVE"}, C: None})
        self.assertEqual(self.client.calls, [("get", {"TransactItems": [
            {"Get": {"TableName": "synthetic-members", "Key": av_key(A)}},
            {"Get": {"TableName": "synthetic-members", "Key": av_key(C)}}]})])

    def test_partial_or_wrong_key_snapshot_fails_closed(self):
        self.client.result = {"Responses": [{"Item": av_key(C) | {"status": {"S": "ACTIVE"}}}]}
        with self.assertRaises(ValueError):
            self.store.get_many([A])
        self.client.result = {"Responses": []}
        with self.assertRaises(ValueError):
            self.store.get_many([A])

    def test_transact_uses_one_action_per_key_and_cas_conditions(self):
        control = {"state": "active", "epoch": "0", "revision": 1}
        self.assertTrue(self.store.transact({A: {"status": "ACTIVE"}, C: {"state": "active", "epoch": "0", "revision": 0},
                                             I: None}, {C: control, I: {"isCorrect": True, "selectedChoiceIds": ["A"]}}))
        call = self.client.calls[0][1]["TransactItems"]
        self.assertEqual(len(call), 3)
        checks = [x["ConditionCheck"] for x in call if "ConditionCheck" in x]
        self.assertEqual(len(checks), 1)
        self.assertEqual(checks[0]["Key"], av_key(A))
        self.assertIn({"S": "ACTIVE"}, checks[0]["ExpressionAttributeValues"].values())
        puts = {x["Put"]["Item"]["SK"]["S"]: x["Put"] for x in call if "Put" in x}
        self.assertEqual(puts[C[1]]["Item"]["revision"], {"N": "1"})
        self.assertIn({"N": "0"}, puts[C[1]]["ExpressionAttributeValues"].values())
        self.assertIn({"S": "0"}, puts[C[1]]["ExpressionAttributeValues"].values())
        self.assertEqual(puts[I[1]]["Item"]["isCorrect"], {"BOOL": True})
        self.assertEqual(puts[I[1]]["Item"]["selectedChoiceIds"], {"L": [{"S": "A"}]})
        self.assertTrue(puts[I[1]]["ConditionExpression"].startswith("attribute_not_exists"))
        self.assertNotIn("ExpressionAttributeValues", puts[I[1]])

    def test_delete_checks_current_profile_and_job(self):
        j = ("JOB_QUEUE#0", attempt_id(500))
        self.assertTrue(self.store.transact({A: {"status": "DELETING"}, j: {"version": 1}}, {}, [C, j]))
        operations = self.client.calls[0][1]["TransactItems"]
        self.assertEqual(len(operations), 3)
        job_delete = next(x["Delete"] for x in operations if x.get("Delete", {}).get("Key") == av_key(j))
        self.assertIn({"N": "1"}, job_delete["ExpressionAttributeValues"].values())
        self.assertFalse(any("Put" in action for action in operations))

    def test_only_known_retryable_transaction_conflicts_are_false(self):
        self.client.error = ClientError("TransactionCanceledException", [{"Code": "ConditionalCheckFailed"}])
        self.assertFalse(self.store.transact({I: None}, {I: {"isCorrect": False}}))
        for error in (ClientError("TransactionCanceledException"),
                      ClientError("TransactionCanceledException", [{"Code": "ValidationError"}]),
                      ClientError("AccessDeniedException"), TimeoutError("unknown commit")):
            self.client.error = error
            with self.assertRaises(type(error)):
                self.store.transact({I: None}, {I: {"isCorrect": False}})

    def test_query_scopes_strong_prefix_and_progress(self):
        prefix = "HISTORY#SAA-C03#GEN#0#"
        self.client.result = {"Items": [av_key(I) | {"attempts": {"N": "2"}}],
                              "LastEvaluatedKey": av_key(I)}
        page, cursor = self.store.query(I[0], prefix, 25)
        self.assertEqual((page, cursor), ([(I, {"attempts": 2})], I[1]))
        query = self.client.calls[0][1]
        self.assertTrue(query["ConsistentRead"])
        self.assertEqual(query["ExpressionAttributeValues"], {":pk": {"S": I[0]}, ":prefix": {"S": prefix}})
        self.assertEqual(query["Limit"], 25)
        self.client.result = {"Items": []}
        self.store.query(I[0], prefix, 25, I[1])
        self.assertEqual(self.client.calls[-1][1]["ExclusiveStartKey"], av_key(I))

    def test_query_rejects_duplicate_or_backwards_keys(self):
        self.client.result = {"Items": [av_key(I), av_key(I)]}
        with self.assertRaises(ValueError):
            self.store.query(I[0], "HISTORY#SAA-C03#GEN#0#", 25)
        self.client.result = {"Items": [av_key(I)]}
        with self.assertRaises(ValueError):
            self.store.query(I[0], "HISTORY#SAA-C03#GEN#0#", 25, I[1])

    def test_malformed_cancellation_reasons_are_not_retryable(self):
        self.client.error = ClientError("TransactionCanceledException", [{"Code": "ConditionalCheckFailed"}, "bad"])
        with self.assertRaises(ClientError):
            self.store.transact({I: None}, {I: {"isCorrect": False}})

    def test_batch_delete_can_return_unprocessed_only_within_exact_requested_keys(self):
        self.client.result = {"UnprocessedItems": {"synthetic-members": [{"DeleteRequest": {"Key": av_key(I)}}]}}
        self.assertEqual(self.store.batch_delete([I]), [I])
        self.assertEqual(self.client.calls[0][1], {"RequestItems": {"synthetic-members": [{"DeleteRequest": {"Key": av_key(I)}}]}})
        self.client.result = {"UnprocessedItems": {"synthetic-members": [{"DeleteRequest": {"Key": av_key(A)}}]}}
        with self.assertRaises(ValueError):
            self.store.batch_delete([I])


class RouteTests(unittest.TestCase):
    def setUp(self):
        try:
            module = importlib.import_module("api")
        except ModuleNotFoundError:
            self.fail("The approved internal route adapter does not exist yet")
        self.dispatch = module.dispatch
        self.store = MemoryStore()
        self.store.rows[A] = {"status": "ACTIVE"}
        self.history = AnswerHistory(self.store, lambda: GradingManifest("r1", {
            "saa-035": Question(EXAM, tuple("ABCD"), ("D",))
        }), lambda: datetime(2027, 1, 2, tzinfo=timezone.utc))
        self.base = "/v1/answer-history/exams"
        self.exam = self.base + "/" + EXAM
        self.payload = {"attemptId": attempt_id(1), "questionId": "saa-035", "selectedChoiceIds": ["D"],
                        "locale": "en", "questionVersion": "r1", "epoch": "0"}

    def request(self, method, path, body=None, principal=ALICE):
        response = self.dispatch(self.history, principal, method, path, body)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        return response

    def test_routes_expose_exact_history_contract(self):
        self.assertEqual(self.request("GET", self.base).body[EXAM]["accuracyPercent"], None)
        self.assertEqual(self.request("POST", self.exam + "/attempts", self.payload).status, 201)
        self.assertEqual(self.request("POST", self.exam + "/attempts", self.payload).status, 200)
        question = self.request("GET", self.exam + "/questions/saa-035").body
        self.assertEqual(question["attempts"], 1)
        self.assertEqual(self.request("POST", self.exam + "/markers:batch", {"questionIds": ["saa-035"]}).body["markers"],
                         {"saa-035": "last_correct"})
        op = attempt_id(501)
        clear_body = {"operationId": op, "epoch": question["epoch"], "revision": question["revision"], "confirm": True}
        self.assertEqual(self.request("DELETE", self.exam, clear_body).status, 202)
        self.assertEqual(self.request("GET", self.exam + "/clear/" + op).body["state"], "clearing")

    def test_no_client_principal_or_worker_routes_and_no_sensitive_error_return(self):
        self.assertEqual(self.request("GET", self.base, principal=None).status, 401)
        self.assertEqual(self.request("POST", self.exam + "/attempts", dict(self.payload, memberId="another")).status, 400)
        self.assertEqual(self.request("POST", "/internal/process-clear", {}).status, 404)
        self.assertEqual(self.request("GET", self.base, body={"memberId": "another"}).status, 400)
        self.assertEqual(self.request("POST", self.exam + "/attempts", self.payload, principal="another").status, 403)
        self.store.before_transaction = lambda: (_ for _ in ()).throw(TimeoutError("private internal resource"))
        response = self.request("POST", self.exam + "/attempts", self.payload)
        self.assertEqual((response.status, response.body), (503, {"code": "HISTORY_UNAVAILABLE"}))


if __name__ == "__main__":
    unittest.main()
