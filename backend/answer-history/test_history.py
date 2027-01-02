"""Behavior tests exercise the service with an atomic in-memory port."""
import importlib
import threading
import unittest
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from uuid import UUID

ALICE = "alice-member"
BOB = "bob-member"
EXAM = "SAA-C03"
OTHER = "CLF-C02"
T0 = datetime(2027, 1, 2, tzinfo=timezone.utc)


def attempt_id(n):
    return str(UUID(int=n, version=4))


class MemoryStore:
    """Test-only store. Enforces CAS/atomicity under a lock."""
    def __init__(self):
        self.rows = {}
        self.lock = threading.RLock()
        self.conflict_once = False
        self.partial_once = False
        self.before_transaction = None
        self.after_transaction = None

    def get_many(self, keys):
        with self.lock:
            return {key: deepcopy(self.rows.get(key)) for key in keys}

    def transact(self, conditions, puts, deletes=()):
        with self.lock:
            if self.before_transaction:
                callback = self.before_transaction
                self.before_transaction = None
                callback()
            if self.conflict_once:
                self.conflict_once = False
                return False
            for key, expected in conditions.items():
                row = self.rows.get(key)
                if expected is None:
                    if row is not None:
                        return False
                elif row is None or any(row.get(field) != value for field, value in expected.items()):
                    return False
            for key, row in puts.items():
                self.rows[key] = deepcopy(row)
            for key in deletes:
                self.rows.pop(key, None)
            if self.after_transaction:
                callback = self.after_transaction
                self.after_transaction = None
                callback()
            return True

    def query(self, pk, prefix, limit, after=None):
        with self.lock:
            keys = sorted(key for key in self.rows if key[0] == pk and key[1].startswith(prefix)
                          and (after is None or key[1] > after))
            page = keys[:limit]
            return [(key, deepcopy(self.rows[key])) for key in page], page[-1][1] if len(keys) > limit else None

    def batch_delete(self, keys):
        with self.lock:
            if self.partial_once:
                self.partial_once = False
                unprocessed = keys[-1:]
            else:
                unprocessed = []
            for key in keys:
                if key not in unprocessed:
                    self.rows.pop(key, None)
            return unprocessed


class ContractTests(unittest.TestCase):
    def setUp(self):
        self.store = MemoryStore()
        for person in (ALICE, BOB):
            self.store.rows[("MEMBER#" + person, "PROFILE")] = {"status": "ACTIVE"}
        self.clock = T0
        try:
            self.domain = importlib.import_module("history")
        except ModuleNotFoundError:
            self.fail("The approved AnswerHistory service does not exist yet")
        self.manifest = self.domain.GradingManifest("v1", {
            "saa-035": self.domain.Question(EXAM, ("A", "B", "C", "D"), ("D",)),
            "saa-036": self.domain.Question(EXAM, ("A", "B", "C", "D", "E"), ("A", "C")),
            "clf-033": self.domain.Question(OTHER, ("A", "B", "C", "D"), ("C",)),
        })
        self.service = self.domain.AnswerHistory(self.store, lambda: self.manifest, lambda: self.clock)

    def payload(self, n=1, question="saa-035", choices=None, locale="zh-TW", version="v1", epoch="0"):
        return {"attemptId": attempt_id(n), "questionId": question, "selectedChoiceIds": choices or ["D"],
                "locale": locale, "questionVersion": version, "epoch": epoch}

    def submit(self, n=1, **kw):
        return self.service.submit(ALICE, EXAM, self.payload(n, **kw))

    def control(self):
        return self.service.get_question(ALICE, EXAM, "saa-035")

    def assert_error(self, status, code, operation):
        with self.assertRaises(self.domain.HistoryError) as ctx:
            operation()
        self.assertEqual((ctx.exception.status, ctx.exception.code), (status, code))

    def test_three_languages_aggregate_and_last_server_sequence(self):
        self.assertEqual(self.submit(1, locale="zh-TW")[0], 201)
        self.clock += timedelta(seconds=1)
        self.submit(2, locale="ja")
        self.clock -= timedelta(seconds=2)  # server sequence survives clock regression
        self.submit(3, choices=["A"], locale="en")
        question = self.control()
        self.assertEqual((question["attempts"], question["correct"], question["wrong"], question["lastResult"]),
                         (3, 2, 1, "last_wrong"))
        summary = self.service.get_exams(ALICE)[EXAM]
        self.assertEqual((summary["questionsAnswered"], summary["attempts"], summary["correct"], summary["wrong"],
                          summary["accuracyPercent"]), (1, 3, 2, 1, 66.7))
        self.assertEqual(self.service.markers(ALICE, EXAM, ["saa-035", "saa-036"])["markers"],
                         {"saa-035": "last_wrong", "saa-036": "not_answered"})

    def test_exact_choice_set_and_unique_questions(self):
        self.submit(1)
        status, result = self.submit(2, question="saa-036", choices=["C", "A"])
        self.assertEqual(status, 201)
        self.assertTrue(result["attempt"]["isCorrect"])
        self.assertEqual(result["attempt"]["selectedChoiceIds"], ["A", "C"])
        self.assertEqual(self.service.get_exams(ALICE)[EXAM]["questionsAnswered"], 2)
        self.submit(3, question="saa-036", choices=["B", "A"])
        self.assertEqual(self.service.get_question(ALICE, EXAM, "saa-036")["lastResult"], "last_wrong")

    def test_retry_after_ten_minutes_and_correction_keeps_original_judgment(self):
        status, first = self.submit(1)
        self.assertEqual(status, 201)
        self.clock += timedelta(minutes=11)
        self.manifest = self.domain.GradingManifest("v2", {
            "saa-035": self.domain.Question(EXAM, ("A", "B", "C", "D"), ("A",)),
        })
        status, replay = self.submit(1)
        self.assertEqual(status, 200)
        self.assertEqual(replay["attempt"], first["attempt"])
        self.assertTrue(replay["attempt"]["isCorrect"])
        self.assertEqual(self.control()["attempts"], 1)
        self.assert_error(409, "QUESTION_VERSION_MISMATCH", lambda: self.submit(2))
        self.submit(2, version="v2")
        self.assertEqual((self.control()["correct"], self.control()["wrong"]), (1, 1))

    def test_invalid_request_never_writes_or_leaks_member(self):
        cases = [
            self.payload(1, choices=["D", "D"]),
            self.payload(2, locale="zh"),
            self.payload(3, choices=["X"]),
            self.payload(4, question="clf-033"),
            self.payload(5, question="missing"),
            dict(self.payload(6), isCorrect=True),
            dict(self.payload(7), memberId=BOB),
            dict(self.payload(8), submittedAt="pretend"),
            dict(self.payload(9), attemptId="not-uuid"),
        ]
        for request in cases:
            with self.subTest(request=request):
                self.assert_error(400, "INVALID_ATTEMPT", lambda: self.service.submit(ALICE, EXAM, request))
        self.assertEqual(self.control()["attempts"], 0)
        self.assertEqual(self.service.get_exams(BOB)[EXAM]["attempts"], 0)
        self.assertEqual(len(self.store.rows), 2)  # no implicit profile or control creation

    def test_id_collision_with_different_payload_is_conflict(self):
        self.submit(1)
        self.assert_error(409, "ATTEMPT_CONFLICT", lambda: self.submit(1, choices=["A"]))
        self.assertEqual(self.control()["attempts"], 1)

    def test_missing_and_inactive_profiles_cannot_create_records(self):
        self.assert_error(401, "UNAUTHENTICATED", lambda: self.service.submit(None, EXAM, self.payload()))
        self.assert_error(403, "MEMBER_INACTIVE", lambda: self.service.submit("ghost", EXAM, self.payload()))
        self.store.rows[("MEMBER#" + ALICE, "PROFILE")]["status"] = "DELETING"
        self.assert_error(403, "MEMBER_INACTIVE", lambda: self.submit(1))
        self.assertEqual(len(self.store.rows), 2)

    def test_projection_cas_conflict_retries_without_duplicate(self):
        self.store.conflict_once = True
        self.submit(1)
        self.assertEqual(self.control()["attempts"], 1)
        self.assertEqual(len([k for k in self.store.rows if "#A#" in k[1]]), 1)
        self.store.before_transaction = lambda: self.submit(2, choices=["A"])
        self.submit(3)
        self.assertEqual((self.control()["attempts"], self.control()["correct"], self.control()["wrong"]), (3, 2, 1))

    def test_lost_transaction_response_does_not_duplicate_attempt_or_clear(self):
        def lost():
            raise TimeoutError("committed, response lost")
        self.store.after_transaction = lost
        with self.assertRaises(TimeoutError):
            self.submit(1)
        self.assertEqual(self.submit(1)[0], 200)
        self.assertEqual(self.control()["attempts"], 1)
        req = {"operationId": attempt_id(502), "epoch": "0", "revision": self.control()["revision"], "confirm": True}
        self.store.after_transaction = lost
        with self.assertRaises(TimeoutError):
            self.service.clear(ALICE, EXAM, req)
        self.assertEqual(self.service.clear(ALICE, EXAM, req)[0], 202)
        self.assertEqual(len([key for key in self.store.rows if key[0] == "JOB_QUEUE#0"]), 1)

    def test_lost_worker_lease_delays_cleanup_and_later_resumes(self):
        self.submit(1)
        op = attempt_id(503)
        self.service.clear(ALICE, EXAM, {"operationId": op, "epoch": "0", "revision": self.control()["revision"],
                                         "confirm": True})
        self.store.after_transaction = lambda: (_ for _ in ()).throw(TimeoutError("leased, worker crashed"))
        with self.assertRaises(TimeoutError):
            self.service.process_clear_step(op)
        self.assertEqual(self.service.process_clear_step(op)["state"], "clearing")
        self.assertTrue(any("#A#" in key[1] for key in self.store.rows))
        self.clock += timedelta(seconds=61)
        self.assertEqual(self.service.process_clear_step(op)["state"], "clearing")
        self.assertEqual(self.service.process_clear_step(op)["state"], "complete")

    def test_corrupt_projection_never_reports_false_zero_on_replay(self):
        self.submit(1)
        qkey = ("MEMBER#" + ALICE, "HISTORY#SAA-C03#GEN#0#Q#saa-035")
        self.store.rows.pop(qkey)
        self.assert_error(503, "HISTORY_UNAVAILABLE", lambda: self.submit(1))

    def test_manifest_rejects_mutable_answer_sets(self):
        with self.assertRaises(ValueError):
            self.domain.Question(EXAM, tuple("ABCD"), ["D"])

    def test_two_members_and_two_exams_are_isolated(self):
        self.submit(1)
        self.service.submit(BOB, EXAM, self.payload(1, choices=["A"]))
        self.service.submit(ALICE, OTHER, self.payload(1, question="clf-033", choices=["C"]))
        self.assertEqual(self.service.get_question(BOB, EXAM, "saa-035")["correct"], 0)
        self.assertEqual(self.service.get_exams(ALICE)[OTHER]["attempts"], 1)
        self.assertEqual(self.service.get_exams(ALICE)[EXAM]["attempts"], 1)
        self.assertEqual(self.service.get_exams(BOB)[OTHER]["accuracyPercent"], None)

    def test_clear_requires_exact_generation_revision_and_confirmation(self):
        self.submit(1)
        current = self.control()
        request = {"operationId": attempt_id(500), "epoch": "0", "revision": current["revision"], "confirm": True}
        self.assert_error(400, "INVALID_CLEAR", lambda: self.service.clear(ALICE, EXAM, dict(request, confirm=False)))
        self.submit(2)
        self.assert_error(409, "HISTORY_CHANGED", lambda: self.service.clear(ALICE, EXAM, request))
        self.assertEqual(self.control()["attempts"], 2)

    def test_clear_fences_and_resumes_after_partial_batch_then_verified_zero(self):
        for n in range(1, 31):
            self.submit(n)
        self.service.submit(ALICE, OTHER, self.payload(1, question="clf-033", choices=["C"]))
        self.service.submit(BOB, EXAM, self.payload(1))
        sitting_key = ("MEMBER#" + ALICE, "SITTING#unchanged")
        self.store.rows[sitting_key] = {"score": 80}
        request = {"operationId": attempt_id(500), "epoch": "0", "revision": self.control()["revision"], "confirm": True}
        status, op = self.service.clear(ALICE, EXAM, request)
        self.assertEqual(status, 202)
        self.assertEqual(op["state"], "clearing")
        self.assertEqual(self.service.clear(ALICE, EXAM, request)[0], 202)
        self.assert_error(409, "HISTORY_CLEARING", lambda: self.submit(31))
        self.assert_error(409, "HISTORY_CLEARING", self.control)
        self.assertEqual(self.service.get_exams(ALICE)[EXAM], {"state": "clearing", "operationId": request["operationId"]})
        self.store.partial_once = True
        self.assertEqual(self.service.process_clear_step(request["operationId"])["state"], "clearing")
        self.assertEqual(self.service.clear_status(ALICE, EXAM, request["operationId"])["state"], "clearing")
        for _ in range(5):
            result = self.service.process_clear_step(request["operationId"])
            if result["state"] == "complete":
                break
        self.assertEqual(result["state"], "complete")
        final = self.control()
        self.assertEqual((final["attempts"], final["lastResult"]), (0, "not_answered"))
        self.assertNotEqual(final["epoch"], "0")
        self.assertEqual(self.service.get_exams(ALICE)[EXAM]["accuracyPercent"], None)
        self.assertEqual(self.service.get_exams(BOB)[EXAM]["attempts"], 1)
        self.assertEqual(self.service.get_exams(ALICE)[OTHER]["attempts"], 1)
        self.assertEqual(self.store.rows[sitting_key], {"score": 80})
        self.assertFalse(any(k[0] == "MEMBER#" + ALICE and k[1].startswith("HISTORY#SAA-C03#GEN#0#")
                             for k in self.store.rows))
        self.assertNotIn(("JOB_QUEUE#0", request["operationId"]), self.store.rows)
        self.assert_error(409, "HISTORY_CHANGED", lambda: self.submit(1))
        self.submit(1, epoch=final["epoch"])
        self.assertEqual(self.service.process_clear_step(request["operationId"])["state"], "absent")
        self.assertEqual(self.control()["attempts"], 1)

    def test_clear_will_not_delete_unrecognized_item_in_generation(self):
        self.submit(1)
        extra = ("MEMBER#" + ALICE, "HISTORY#SAA-C03#GEN#0#UNRECOGNIZED")
        self.store.rows[extra] = {"unrecognized": True}
        op = attempt_id(504)
        self.service.clear(ALICE, EXAM, {"operationId": op, "epoch": "0", "revision": self.control()["revision"],
                                         "confirm": True})
        self.assert_error(409, "CLEAR_CONFLICT", lambda: self.service.process_clear_step(op))
        self.assertIn(extra, self.store.rows)
        self.assertTrue(any("#A#" in key[1] for key in self.store.rows))

    def test_reused_operation_id_cannot_revive_an_earlier_epoch(self):
        epochs = ["0"]
        for n in (500, 501, 500):
            control = self.control()
            request = {"operationId": attempt_id(n), "epoch": control["epoch"],
                       "revision": control["revision"], "confirm": True}
            self.service.clear(ALICE, EXAM, request)
            self.assertEqual(self.service.process_clear_step(request["operationId"])["state"], "complete")
            epochs.append(self.control()["epoch"])
        self.assertEqual(len(set(epochs)), 4)
        self.assert_error(409, "HISTORY_CHANGED", lambda: self.submit(1, epoch=epochs[1]))

    def test_account_deletion_removes_attempts_controls_and_job_reference(self):
        self.submit(1)
        self.service.submit(ALICE, OTHER, self.payload(1, question="clf-033", choices=["C"]))
        self.service.submit(BOB, EXAM, self.payload(1))
        op = attempt_id(500)
        self.service.clear(ALICE, EXAM, {"operationId": op, "epoch": "0", "revision": self.control()["revision"],
                                         "confirm": True})
        self.assert_error(409, "MEMBER_NOT_DELETING", lambda: self.service.purge_member_history_step(ALICE))
        self.store.rows[("MEMBER#" + ALICE, "PROFILE")]["status"] = "DELETING"
        self.assert_error(403, "MEMBER_INACTIVE", lambda: self.submit(2))
        for _ in range(4):
            if self.service.purge_member_history_step(ALICE)["state"] == "complete":
                break
        self.assertEqual(self.service.purge_member_history_step(ALICE)["state"], "complete")
        self.assertFalse(any(k[0] == "MEMBER#" + ALICE and k[1].startswith("HISTORY#") for k in self.store.rows))
        self.assertNotIn(("JOB_QUEUE#0", op), self.store.rows)
        self.assertEqual(self.service.get_question(BOB, EXAM, "saa-035")["attempts"], 1)
        self.assertEqual(self.service.process_clear_step(op)["state"], "absent")


if __name__ == "__main__":
    unittest.main()
