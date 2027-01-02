"""Offline Answer History domain; only a trusted server may supply the principal.

No client initialization, authentication, publishing or deployment entry point.
"""
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from types import MappingProxyType
from typing import Callable, Mapping
import re
from uuid import UUID, uuid4

from store import Key, Row, Store

EXAMS = ("CLF-C02", "SAA-C03", "AIF-C01", "DVA-C03")
LOCALES = ("zh-TW", "ja", "en")
RETRIES = 5
CHUNK = 25
LEASE_SECONDS = 60
QUEUE = "JOB_QUEUE#0"
ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
MEMBER_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
VERSION_PATTERN = re.compile(r"^[A-Za-z0-9._:-]{1,128}$")


class HistoryError(Exception):
    def __init__(self, status: int, code: str):
        super().__init__(code)
        self.status, self.code = status, code


def require_member(principal: str | None) -> str:
    if not isinstance(principal, str) or not MEMBER_PATTERN.fullmatch(principal):
        raise HistoryError(401, "UNAUTHENTICATED")
    return principal


def require_exam(exam: str) -> str:
    if exam not in EXAMS:
        raise HistoryError(400, "INVALID_EXAM")
    return exam


def owner(member: str) -> str:
    return "MEMBER#" + member


def profile_key(member: str) -> Key:
    return owner(member), "PROFILE"


def control_key(member: str, exam: str) -> Key:
    return owner(member), f"HISTORY#{exam}#CONTROL"


def generation_prefix(exam: str, epoch: str) -> str:
    return f"HISTORY#{exam}#GEN#{epoch}#"


def attempt_key(member: str, exam: str, epoch: str, attempt_id: str) -> Key:
    return owner(member), generation_prefix(exam, epoch) + "A#" + attempt_id


def question_key(member: str, exam: str, epoch: str, question_id: str) -> Key:
    return owner(member), generation_prefix(exam, epoch) + "Q#" + question_id


def valid_uuid(value) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = UUID(value)
        return parsed.version == 4 and str(parsed) == value
    except ValueError:
        return False


def valid_epoch(value) -> bool:
    return value == "0" or valid_uuid(value)


@dataclass(frozen=True)
class Question:
    exam: str
    choices: tuple[str, ...]
    correct: tuple[str, ...]

    def __post_init__(self):
        if (self.exam not in EXAMS or self.choices not in (tuple("ABCD"), tuple("ABCDE"))
                or not isinstance(self.correct, tuple) or len(self.correct) != len(self.choices) - 3
                or len(set(self.correct)) != len(self.correct)
                or not set(self.correct).issubset(self.choices)):
            raise ValueError("Invalid grading manifest question")


@dataclass(frozen=True)
class GradingManifest:
    """Only a trusted, published-release manifest provider may construct this."""
    version: str
    questions: Mapping[str, Question]

    def __post_init__(self):
        if not isinstance(self.version, str) or not VERSION_PATTERN.fullmatch(self.version):
            raise ValueError("Invalid grading manifest version")
        copied = dict(self.questions)
        if any(not isinstance(key, str) or not ID_PATTERN.fullmatch(key)
               or not isinstance(question, Question) for key, question in copied.items()):
            raise ValueError("Invalid grading manifest")
        object.__setattr__(self, "questions", MappingProxyType(copied))

    def grade(self, exam: str, request: dict) -> bool:
        if request["questionVersion"] != self.version:
            raise HistoryError(409, "QUESTION_VERSION_MISMATCH")
        question = self.questions.get(request["questionId"])
        if (question is None or question.exam != exam
                or len(request["selectedChoiceIds"]) != len(question.correct)
                or not set(request["selectedChoiceIds"]).issubset(question.choices)):
            raise HistoryError(400, "INVALID_ATTEMPT")
        return set(request["selectedChoiceIds"]) == set(question.correct)


def default_control() -> Row:
    return {"state": "active", "epoch": "0", "revision": 0, "questionsAnswered": 0,
            "attempts": 0, "correct": 0, "wrong": 0}


def blank_question() -> Row:
    return {"attempts": 0, "correct": 0, "wrong": 0, "lastResult": "not_answered", "lastSequence": 0}


def require_active(profile: Row | None) -> None:
    if profile is None or profile.get("status") != "ACTIVE":
        raise HistoryError(403, "MEMBER_INACTIVE")


def require_available(control: Row) -> None:
    if control["state"] != "active":
        raise HistoryError(409, "HISTORY_CLEARING")


def control_condition(raw: Row | None):
    return None if raw is None else {key: raw[key] for key in ("revision", "epoch", "state")}


def exam_summary(control: Row) -> Row:
    if control["state"] != "active":
        return {"state": "clearing", "operationId": control["operationId"]}
    count = control["attempts"]
    accuracy = None if count == 0 else float(
        (Decimal(control["correct"]) * 100 / Decimal(count)).quantize(
            Decimal("0.1"), rounding=ROUND_HALF_UP))
    return {key: control[key] for key in ("state", "epoch", "revision", "questionsAnswered",
                                        "attempts", "correct", "wrong")} | {"accuracyPercent": accuracy}


def question_result(control: Row, row: Row | None) -> Row:
    return {"epoch": control["epoch"], "revision": control["revision"]} | (row or blank_question())


def validate_attempt(payload) -> dict:
    fields = {"attemptId", "questionId", "selectedChoiceIds", "locale", "questionVersion", "epoch"}
    if not isinstance(payload, dict) or set(payload) != fields:
        raise HistoryError(400, "INVALID_ATTEMPT")
    choices = payload["selectedChoiceIds"]
    if (not valid_uuid(payload["attemptId"])
            or not isinstance(payload["questionId"], str) or not ID_PATTERN.fullmatch(payload["questionId"])
            or not isinstance(choices, list) or len(choices) not in (1, 2)
            or any(not isinstance(choice, str) or choice not in "ABCDE" or len(choice) != 1 for choice in choices)
            or len(set(choices)) != len(choices)
            or payload["locale"] not in LOCALES
            or not isinstance(payload["questionVersion"], str)
            or not VERSION_PATTERN.fullmatch(payload["questionVersion"])
            or not valid_epoch(payload["epoch"])):
        raise HistoryError(400, "INVALID_ATTEMPT")
    return dict(payload, selectedChoiceIds=sorted(choices))


def validate_clear(payload) -> dict:
    if (not isinstance(payload, dict)
            or set(payload) != {"operationId", "epoch", "revision", "confirm"}
            or not valid_uuid(payload["operationId"]) or not valid_epoch(payload["epoch"])
            or type(payload["revision"]) is not int or payload["revision"] < 0
            or payload["confirm"] is not True):
        raise HistoryError(400, "INVALID_CLEAR")
    return dict(payload)


class AnswerHistory:
    def __init__(self, store: Store, manifest: Callable[[], GradingManifest],
                 clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)):
        self.store, self.manifest, self.clock = store, manifest, clock

    def _snapshot(self, member, exam, key_builder):
        """Strong transactional snapshot across PROFILE, CONTROL and requested generation."""
        pkey, ckey = profile_key(member), control_key(member, exam)
        for _ in range(RETRIES):
            initial = self.store.get_many([pkey, ckey])
            require_active(initial[pkey])
            control = initial[ckey] or default_control()
            require_available(control)
            keys = list(key_builder(control["epoch"]))
            snapshot = self.store.get_many([pkey, ckey, *keys])
            require_active(snapshot[pkey])
            current = snapshot[ckey] or default_control()
            require_available(current)
            if control_condition(initial[ckey]) == control_condition(snapshot[ckey]):
                return current, snapshot[ckey], snapshot
        raise HistoryError(409, "HISTORY_CHANGED")

    def _known_question(self, exam, question_id):
        if (not isinstance(question_id, str)
                or not (question := self.manifest().questions.get(question_id)) or question.exam != exam):
            raise HistoryError(400, "INVALID_QUESTION")

    def get_exams(self, principal):
        member = require_member(principal)
        pkey = profile_key(member)
        keys = [control_key(member, exam) for exam in EXAMS]
        rows = self.store.get_many([pkey, *keys])
        require_active(rows[pkey])
        return {exam: exam_summary(rows[key] or default_control()) for exam, key in zip(EXAMS, keys)}

    def get_question(self, principal, exam, question_id):
        member, exam = require_member(principal), require_exam(exam)
        self._known_question(exam, question_id)
        control, _, rows = self._snapshot(
            member, exam, lambda epoch: [question_key(member, exam, epoch, question_id)])
        return question_result(control, rows[question_key(member, exam, control["epoch"], question_id)])

    def markers(self, principal, exam, question_ids):
        member, exam = require_member(principal), require_exam(exam)
        if (not isinstance(question_ids, list) or not 1 <= len(question_ids) <= 50
                or any(not isinstance(q, str) for q in question_ids)
                or len(set(question_ids)) != len(question_ids)):
            raise HistoryError(400, "INVALID_MARKERS")
        for q in question_ids:
            self._known_question(exam, q)
        control, _, rows = self._snapshot(
            member, exam, lambda epoch: [question_key(member, exam, epoch, q) for q in question_ids])
        return {"epoch": control["epoch"], "revision": control["revision"], "markers": {
            q: (rows[question_key(member, exam, control["epoch"], q)] or blank_question())["lastResult"]
            for q in question_ids}}

    def submit(self, principal, exam, payload):
        member, exam = require_member(principal), require_exam(exam)
        request = validate_attempt(payload)
        pkey, ckey = profile_key(member), control_key(member, exam)
        akey = attempt_key(member, exam, request["epoch"], request["attemptId"])
        qkey = question_key(member, exam, request["epoch"], request["questionId"])
        for _ in range(RETRIES):
            control, raw_control, rows = self._snapshot(member, exam, lambda _: [akey, qkey])
            if request["epoch"] != control["epoch"]:
                raise HistoryError(409, "HISTORY_CHANGED")
            previous, existing = rows[qkey], rows[akey]
            if existing is not None:
                if previous is None or raw_control is None:
                    raise HistoryError(503, "HISTORY_UNAVAILABLE")
                if any(existing.get(key) != value for key, value in request.items()):
                    raise HistoryError(409, "ATTEMPT_CONFLICT")
                return 200, {"attempt": existing, "question": question_result(control, previous),
                             "exam": exam_summary(control)}
            correct = self.manifest().grade(exam, request)
            next_revision = control["revision"] + 1
            attempt = dict(request, exam=exam, isCorrect=correct,
                           submittedAt=self.clock().astimezone(timezone.utc).isoformat().replace("+00:00", "Z"),
                           sequence=next_revision)
            next_control = dict(control, revision=next_revision, attempts=control["attempts"] + 1,
                                correct=control["correct"] + int(correct), wrong=control["wrong"] + int(not correct),
                                questionsAnswered=control["questionsAnswered"] + int(previous is None))
            previous_counts = previous or blank_question()
            next_question = {"attempts": previous_counts["attempts"] + 1,
                             "correct": previous_counts["correct"] + int(correct),
                             "wrong": previous_counts["wrong"] + int(not correct),
                             "lastResult": "last_correct" if correct else "last_wrong",
                             "lastSequence": next_revision}
            # Each item has one transaction action (the conditions on the puts
            # are included on those same actions by the persistence adapter).
            conditions = {pkey: {"status": "ACTIVE"}, ckey: control_condition(raw_control),
                          akey: None, qkey: None if previous is None else {"lastSequence": previous["lastSequence"]}}
            if self.store.transact(conditions, {ckey: next_control, akey: attempt, qkey: next_question}):
                return 201, {"attempt": attempt, "question": question_result(next_control, next_question),
                             "exam": exam_summary(next_control)}
        raise HistoryError(409, "HISTORY_CHANGED")

    @staticmethod
    def _clear_response(control):
        return {"operationId": control["operationId"], "state": "clearing" if control["state"] == "clearing" else "complete",
                "epoch": control["epoch"]}

    def clear(self, principal, exam, payload):
        member, exam = require_member(principal), require_exam(exam)
        request = validate_clear(payload)
        pkey, ckey = profile_key(member), control_key(member, exam)
        jkey = QUEUE, request["operationId"]
        for _ in range(RETRIES):
            rows = self.store.get_many([pkey, ckey, jkey])
            require_active(rows[pkey])
            control = rows[ckey] or default_control()
            if request["operationId"] == control.get("operationId"):
                if (request["epoch"], request["revision"]) != (control["oldEpoch"], control["clearRevision"]):
                    raise HistoryError(409, "CLEAR_CONFLICT")
                return (202 if control["state"] == "clearing" else 200), self._clear_response(control)
            require_available(control)
            if request["epoch"] != control["epoch"] or request["revision"] != control["revision"]:
                raise HistoryError(409, "HISTORY_CHANGED")
            if rows[jkey] is not None:
                raise HistoryError(409, "CLEAR_CONFLICT")
            # Server-generated epoch is independent of the client operation ID.
            # Even reuse of an old operation ID cannot reopen a retired generation.
            next_control = dict(control, state="clearing", oldEpoch=control["epoch"],
                                epoch=str(uuid4()), revision=control["revision"] + 1,
                                operationId=request["operationId"], clearRevision=control["revision"])
            job = {"memberId": member, "exam": exam, "oldEpoch": control["epoch"],
                   "epoch": next_control["epoch"], "version": 1, "leaseUntil": 0}
            if self.store.transact({pkey: {"status": "ACTIVE"}, ckey: control_condition(rows[ckey]), jkey: None},
                                   {ckey: next_control, jkey: job}):
                return 202, self._clear_response(next_control)
        raise HistoryError(409, "HISTORY_CHANGED")

    def clear_status(self, principal, exam, operation_id):
        member, exam = require_member(principal), require_exam(exam)
        if not valid_uuid(operation_id):
            raise HistoryError(400, "INVALID_CLEAR")
        pkey, ckey = profile_key(member), control_key(member, exam)
        rows = self.store.get_many([pkey, ckey])
        require_active(rows[pkey])
        control = rows[ckey]
        if control is None or control.get("operationId") != operation_id:
            raise HistoryError(404, "CLEAR_NOT_FOUND")
        return self._clear_response(control)

    def process_clear_step(self, operation_id):
        """Internal worker: one bounded chunk; callers may resume on a later poll.
        No client route exposes this method. Lease expiry covers worker crashes.
        """
        if not valid_uuid(operation_id):
            raise HistoryError(400, "INVALID_CLEAR")
        jkey = QUEUE, operation_id
        job = self.store.get_many([jkey])[jkey]
        if job is None:
            return {"state": "absent"}
        member, exam = job["memberId"], job["exam"]
        require_member(member)
        require_exam(exam)
        pkey, ckey = profile_key(member), control_key(member, exam)
        rows = self.store.get_many([pkey, ckey, jkey])
        job = rows[jkey]
        control = rows[ckey]
        if job is None:
            return {"state": "absent"}
        if (rows[pkey] or {}).get("status") != "ACTIVE":
            return {"state": "blocked"}
        if (control is None or control["state"] != "clearing" or control.get("operationId") != operation_id
                or job["memberId"] != member or job["exam"] != exam or control["epoch"] != job["epoch"]
                or control["oldEpoch"] != job["oldEpoch"] or job["oldEpoch"] == job["epoch"]
                or not valid_epoch(job["oldEpoch"]) or not valid_uuid(job["epoch"])):
            raise HistoryError(409, "CLEAR_CONFLICT")
        now = int(self.clock().timestamp())
        if job["leaseUntil"] > now:
            return {"state": "clearing"}
        leased = dict(job, version=job["version"] + 1, leaseUntil=now + LEASE_SECONDS)
        conditions = {pkey: {"status": "ACTIVE"}, ckey: control_condition(control),
                      jkey: {"version": job["version"]}}
        if not self.store.transact(conditions, {jkey: leased}):
            return {"state": "clearing"}
        lease_conditions = dict(conditions)
        lease_conditions[jkey] = {"version": leased["version"]}
        prefix = generation_prefix(exam, job["oldEpoch"])
        page, cursor = self.store.query(owner(member), prefix, CHUNK)
        if not page and cursor is None:
            # Old generation was fenced at clear start. A strong empty read
            # plus leased control CAS is the only route to completion.
            final = dict(control, state="active", revision=control["revision"] + 1,
                         attempts=0, correct=0, wrong=0, questionsAnswered=0)
            if self.store.transact(lease_conditions, {ckey: final}, (jkey,)):
                return {"state": "complete"}
            return {"state": "clearing"}
        keys = [key for key, _ in page]
        for pk, sk in keys:
            if pk != owner(member) or not sk.startswith(prefix):
                raise HistoryError(409, "CLEAR_CONFLICT")
            suffix = sk[len(prefix):]
            if not ((suffix.startswith("A#") and valid_uuid(suffix[2:]))
                    or (suffix.startswith("Q#") and ID_PATTERN.fullmatch(suffix[2:]))):
                raise HistoryError(409, "CLEAR_CONFLICT")
        if keys:
            # Whole old-generation prefix is permanently fenced. Late workers
            # and replayed deletes cannot reach the current generation.
            self.store.batch_delete(keys)
        self.store.transact(lease_conditions,
                            {jkey: dict(leased, leaseUntil=0, version=leased["version"] + 1)})
        # Irrespective of partial/unprocessed deletion, never report completion
        # on the same batch. The next step re-queries the remaining old keys.
        return {"state": "clearing"}

    def purge_member_history_step(self, principal):
        """Internal #692 cascade fragment. PROFILE must already be DELETING.

        Only History and associated pending clear-job keys are removed here;
        the account deletion coordinator owns Sitting, PROFILE and identity.
        """
        member = require_member(principal)
        pkey = profile_key(member)
        if (self.store.get_many([pkey])[pkey] or {}).get("status") != "DELETING":
            raise HistoryError(409, "MEMBER_NOT_DELETING")
        page, cursor = self.store.query(owner(member), "HISTORY#", CHUNK)
        if not page and cursor is None:
            if (self.store.get_many([pkey])[pkey] or {}).get("status") != "DELETING":
                raise HistoryError(409, "MEMBER_NOT_DELETING")
            return {"state": "complete"}
        conditions = {pkey: {"status": "DELETING"}}
        deletes = []
        for key, row in page:
            deletes.append(key)
            if key[1].endswith("#CONTROL") and row.get("state") == "clearing":
                job_key = QUEUE, row["operationId"]
                job = self.store.get_many([job_key])[job_key]
                if job is None:
                    conditions[job_key] = None
                else:
                    if job.get("memberId") != member or control_key(member, job.get("exam")) != key:
                        raise HistoryError(409, "CLEAR_CONFLICT")
                    conditions[job_key] = {"memberId": member, "version": job["version"]}
                    deletes.append(job_key)
        # Control and job markers disappear in the same transaction, so
        # deleting the control cannot orphan a queue entry.
        if deletes:
            self.store.transact(conditions, {}, deletes)
        return {"state": "deleting"}
