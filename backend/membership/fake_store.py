"""Fake identity and atomic in-memory store for Gate A only; never deploy."""
from dataclasses import replace
import hmac
from threading import RLock
from auth import Flow, Session, ProviderTokens, VerifiedIdentity, IDLE, RECENT_LOGIN, AuthError


class FakeIdentity:
    def __init__(self):
        self.calls = []
        self.revoke_ok = True
        self.member = "member-test"
        self.now = lambda: 0
        self.auth_time = None

    def exchange(self, code, verifier):
        self.calls.append("exchange")
        if code != "synthetic-code" or not verifier:
            raise AuthError("fake refused")
        return ProviderTokens("fake-access", "fake-refresh")

    def verify(self, access):
        self.calls.append("verify")
        if access != "fake-access":
            raise AuthError("fake refused")
        return VerifiedIdentity(self.member, self.auth_time if self.auth_time is not None else self.now())

    def revoke(self, refresh):
        self.calls.append("revoke")
        return refresh == "fake-refresh" and self.revoke_ok


class FakeStore:
    def __init__(self):
        self.lock = RLock()
        self.profiles = {}
        self.flows = {}
        self.sessions = {}
        self.references = {}
        self.receipts = {}
        self.deletion_jobs = {}
        self.session_count_at_commit = []

    def save_flow(self, state_hash: str, flow: Flow) -> bool:
        with self.lock:
            if state_hash in self.flows:
                return False
            self.flows[state_hash] = flow
            return True

    def consume_flow(self, state_hash, binding_hash, now):
        with self.lock:
            flow = self.flows.get(state_hash)
            if not flow or flow.expires <= now or not hmac.compare_digest(flow.binding_hash, binding_hash):
                return None
            del self.flows[state_hash]
            return flow

    def create_session(self, sid_hash: str, session: Session, replace_sid_hash: str | None) -> bool:
        with self.lock:
            if self.profiles.get(session.member_id) != "ACTIVE" or sid_hash in self.sessions:
                return False
            if replace_sid_hash is not None:
                old = self.sessions.pop(replace_sid_hash, None)
                if old is not None:
                    self.references[old.member_id].discard(replace_sid_hash)
            self.session_count_at_commit.append(len(self.sessions))
            self.sessions[sid_hash] = session
            self.references.setdefault(session.member_id, set()).add(sid_hash)
            return True

    def _active_session(self, sid_hash, now):
        record = self.sessions.get(sid_hash)
        if record is None or record.expires <= now or record.idle_until <= now or self.profiles.get(record.member_id) != "ACTIVE":
            return None
        return record

    def check_and_touch(self, sid_hash, now):
        with self.lock:
            record = self._active_session(sid_hash, now)
            if record is None:
                return None
            updated = replace(record, idle_until=min(record.expires, now + IDLE))
            self.sessions[sid_hash] = updated
            return updated

    def revoke_session(self, sid_hash, now):
        with self.lock:
            record = self._active_session(sid_hash, now)
            if record is None:
                return False
            del self.sessions[sid_hash]
            self.references[record.member_id].discard(sid_hash)
            return True

    def lock_deletion(self, sid_hash, receipt_hash, nonce_hash, now, expires):
        with self.lock:
            record = self._active_session(sid_hash, now)
            if not record or receipt_hash in self.receipts or not 0 <= now-record.authenticated_at <= RECENT_LOGIN:
                return False
            member = record.member_id
            self.profiles[member] = "DELETING"
            self.receipts[receipt_hash] = {"nonce_hash": nonce_hash, "expires": expires, "status": "pending"}
            self.deletion_jobs[member] = receipt_hash
            for ref in self.references.pop(member, set()):
                self.sessions.pop(ref, None)
            return True

    def complete_deletion(self, member):
        """Test-only simulation of the external, verified cascade completion."""
        with self.lock:
            if self.profiles.get(member) != "DELETING" or member not in self.deletion_jobs or self.references.get(member):
                raise AuthError("incomplete")
            receipt_hash = self.deletion_jobs.pop(member)
            del self.profiles[member]
            self.receipts[receipt_hash]["status"] = "completed"

    def receipt_status(self, receipt_hash, nonce_hash, now):
        with self.lock:
            receipt = self.receipts.get(receipt_hash)
            if receipt is None or receipt["expires"] <= now:
                return "unknown"
            if not hmac.compare_digest(receipt["nonce_hash"], nonce_hash):
                raise AuthError("denied")
            status = receipt["status"]
            if status == "completed":
                del self.receipts[receipt_hash]
            return status
