import unittest
from auth import AuthService, AuthError, Cookie, Session, ABSOLUTE, IDLE, AUDIT_CODES, safe_audit, verify_telemetry_contract
from fake_store import FakeStore, FakeIdentity

ORIGIN = "https://members.example.invalid"

class AuthTests(unittest.TestCase):
    def setUp(self):
        self.clock = [1_800_000_000]
        self.provider = FakeIdentity()
        self.provider.now = lambda: self.clock[0]
        self.store = FakeStore()
        self.audit = []
        self.svc = AuthService(self.store, self.provider, ORIGIN, b"k"*32, lambda: self.clock[0], self.audit.append, enabled=True)
        self.store.profiles["member-test"] = "ACTIVE"

    def login(self, destination="/zh/questions", **kwargs):
        start = self.svc.start_login(ORIGIN, destination)
        return self.svc.callback(start.state, start.binding.value, "synthetic-code", **kwargs)

    def test_disabled(self):
        svc = AuthService(self.store, self.provider, ORIGIN, b"k"*32, lambda: self.clock[0], self.audit.append)
        with self.assertRaises(AuthError):
            svc.start_login(ORIGIN, "/")
        self.assertFalse(self.provider.calls)
        self.assertFalse(self.store.flows)

    def test_login_revokes_before_session_and_no_tokens_stored(self):
        result = self.login()
        self.assertEqual(self.provider.calls, ["exchange", "verify", "revoke"])
        self.assertEqual(self.store.session_count_at_commit, [0])
        self.assertEqual(result.return_path, "/zh/questions")
        self.assertEqual(result.cookie.name, "__Host-member_session")
        self.assertIn("Secure; HttpOnly; SameSite=Lax; Path=/", result.cookie.header())
        self.assertNotIn("Domain=", result.cookie.header())
        self.assertEqual(result.cookie.max_age, ABSOLUTE)
        self.assertNotIn(result.cookie.value, repr(self.store.sessions))
        self.assertNotIn("fake-refresh", repr(self.store.sessions))
        self.assertNotIn("fake-access", repr(result))
        self.assertEqual(self.svc.session(result.cookie.value).member_id, "member-test")
        self.assertNotIn("member_id", self.svc.session(result.cookie.value).public_payload())
        self.assertEqual(result.clear_flow.max_age, 0)

    def test_revoke_uncertain_no_session_or_replay(self):
        start = self.svc.start_login(ORIGIN, "/")
        self.provider.revoke_ok = False
        with self.assertRaises(AuthError):
            self.svc.callback(start.state, start.binding.value, "synthetic-code")
        self.assertFalse(self.store.sessions)
        self.provider.revoke_ok = True
        with self.assertRaises(AuthError):
            self.svc.callback(start.state, start.binding.value, "synthetic-code")

    def test_relogin_replaces_previous_sid_and_repeated_callback_denied(self):
        old = self.login().cookie.value
        start = self.svc.start_login(ORIGIN, "/")
        new = self.svc.callback(start.state, start.binding.value, "synthetic-code", previous_sid=old).cookie.value
        self.assertNotEqual(old, new)
        with self.assertRaises(AuthError):
            self.svc.session(old)
        self.assertEqual(self.svc.session(new).member_id, "member-test")
        with self.assertRaises(AuthError):
            self.svc.callback(start.state, start.binding.value, "synthetic-code")

    def test_callback_binding_expiry_and_unsafe_redirect(self):
        for value in ("//evil.invalid/x", "https://evil.invalid", "/%2fevil.invalid", "/zh/questions?token=abc", "/zh/../en", "/member-api/session", "/unknown"):
            with self.subTest(value=value), self.assertRaises(AuthError):
                self.svc.start_login(ORIGIN, value)
        start = self.svc.start_login(ORIGIN, "/")
        with self.assertRaises(AuthError):
            self.svc.callback(start.state, "bad-binding", "synthetic-code")
        self.clock[0] += 601
        with self.assertRaises(AuthError):
            self.svc.callback(start.state, start.binding.value, "synthetic-code")
        self.assertFalse(self.provider.calls)

    def test_session_idle_absolute_and_profile_fence(self):
        sid = self.login().cookie.value
        self.clock[0] += IDLE - 30
        self.svc.session(sid)
        self.clock[0] += IDLE
        with self.assertRaises(AuthError):
            self.svc.session(sid)
        sid = self.login().cookie.value
        for _ in range(3):
            self.clock[0] += IDLE - 1
            self.svc.session(sid)
        self.clock[0] += 3
        with self.assertRaises(AuthError):
            self.svc.session(sid)
        sid = self.login().cookie.value
        self.store.profiles["member-test"] = "DELETING"
        with self.assertRaises(AuthError):
            self.svc.session(sid)

    def test_mutation_csrf_origin_and_logout(self):
        sid = self.login().cookie.value
        csrf = self.svc.session(sid).csrf
        for origin, token, content_type in [("https://www.example.invalid",csrf,"application/json"), (ORIGIN,"wrong","application/json"), (ORIGIN,csrf,"text/plain"), (None,csrf,"application/json")]:
            with self.assertRaises(AuthError):
                self.svc.logout(sid, origin, token, content_type)
        cleared = self.svc.logout(sid, ORIGIN, csrf, "application/json")
        self.assertEqual(cleared.max_age, 0)
        with self.assertRaises(AuthError):
            self.svc.session(sid)
        self.assertEqual(self.provider.calls, ["exchange", "verify", "revoke"])

    def test_recent_login_required_and_provider_failure_never_leaks(self):
        sid = self.login().cookie.value
        self.clock[0] += 301
        with self.assertRaises(AuthError):
            self.svc.begin_delete(sid, ORIGIN, self.svc.session(sid).csrf, "application/json", confirm=True)
        self.assertEqual(self.store.profiles["member-test"], "ACTIVE")
        self.provider.auth_time = self.clock[0] - 1000
        sid = self.login().cookie.value
        with self.assertRaises(AuthError):
            self.svc.begin_delete(sid, ORIGIN, self.svc.session(sid).csrf, "application/json", confirm=True)
        start = self.svc.start_login(ORIGIN, "/")
        sentinel = "SYNTHETIC-CODE-COOKIE-REFERER"
        with self.assertRaises(AuthError) as caught:
            self.svc.callback(start.state, start.binding.value, sentinel)
        self.assertNotIn(sentinel, str(caught.exception))
        self.assertNotIn(sentinel, repr(self.audit))

    def test_receipt_one_time_confirmation_requires_origin_cookie_and_nonce(self):
        sid = self.login().cookie.value
        csrf = self.svc.session(sid).csrf
        receipt = self.svc.begin_delete(sid, ORIGIN, csrf, "application/json", confirm=True)
        with self.assertRaises(AuthError):
            self.svc.session(sid)
        self.assertEqual(self.svc.deletion_status(receipt.cookie.value, ORIGIN, receipt.nonce, "application/json"), "pending")
        self.store.complete_deletion("member-test")
        with self.assertRaises(AuthError):
            self.svc.deletion_status(receipt.cookie.value, "https://www.example.invalid", receipt.nonce, "application/json")
        with self.assertRaises(AuthError):
            self.svc.deletion_status(receipt.cookie.value, ORIGIN, "wrong", "application/json")
        self.assertEqual(self.svc.deletion_status(receipt.cookie.value, ORIGIN, receipt.nonce, "application/json"), "completed")
        self.assertEqual(self.svc.deletion_status(receipt.cookie.value, ORIGIN, receipt.nonce, "application/json"), "unknown")
        self.assertNotIn("member-test", repr(self.store.receipts))

    def test_receipt_expiry_is_logical_not_ttl(self):
        sid = self.login().cookie.value
        receipt = self.svc.begin_delete(sid, ORIGIN, self.svc.session(sid).csrf, "application/json", confirm=True)
        self.store.complete_deletion("member-test")
        self.clock[0] += 600
        self.assertEqual(self.svc.deletion_status(receipt.cookie.value, ORIGIN, receipt.nonce, "application/json"), "unknown")

    def _broken_sink(self, event):
        def sink(record):
            if record["event"] == event:
                raise RuntimeError("SYNTHETIC-AUDIT-FAILURE-SENTINEL")
            self.audit.append(record)
        return sink

    def test_audit_failure_at_start_or_callback_preserves_result(self):
        for event in ("login_started", "login_complete"):
            with self.subTest(event=event):
                self.svc.audit = self._broken_sink(event)
                sid = self.login().cookie.value
                self.assertEqual(self.svc.session(sid).member_id, "member-test")

    def test_audit_failure_at_logout_preserves_cookie_clear(self):
        sid = self.login().cookie.value
        self.svc.audit = self._broken_sink("logout")
        cleared = self.svc.logout(sid, ORIGIN, self.svc.session(sid).csrf, "application/json")
        self.assertEqual(cleared.max_age, 0)
        with self.assertRaises(AuthError):
            self.svc.session(sid)

    def test_audit_failure_at_deletion_preserves_receipt(self):
        sid = self.login().cookie.value
        self.svc.audit = self._broken_sink("deletion_requested")
        receipt = self.svc.begin_delete(sid, ORIGIN, self.svc.session(sid).csrf, "application/json", confirm=True)
        self.assertEqual(self.svc.deletion_status(receipt.cookie.value, ORIGIN, receipt.nonce, "application/json"), "pending")
        self.assertEqual(self.store.profiles["member-test"], "DELETING")

    def test_telemetry_fails_closed_and_sentinel_not_emitted(self):
        sentinel = "SYNTHETIC-COOKIE-QUERY-REFERER-SECRET"
        result = safe_audit("login_failed")
        self.assertNotIn(sentinel, repr(result))
        self.assertNotIn(sentinel, repr(self.audit))
        with self.assertRaises(AuthError):
            safe_audit(sentinel)
        good = dict(cloudfront_fields=["date","time","sc-status"], legacy_logging=False, apigw_fields=["status","requestId"], waf_sampling=False, waf_raw_logging=False, security_lake_raw=False, payload_logging=False, tracing_payload=False)
        self.assertTrue(verify_telemetry_contract(good))
        for name,value in [("cloudfront_fields", ["cs-uri-query"]),("cloudfront_fields",["cs(Cookie)"]),("cloudfront_fields",["cs(Referer)"]),("apigw_fields",["request.querystring"]),("legacy_logging", True),("waf_sampling",True),("waf_raw_logging", True),("security_lake_raw",True),("payload_logging",True),("tracing_payload",True)]:
            with self.subTest(name=name):
                self.assertFalse(verify_telemetry_contract({**good,name:value}))
        self.assertFalse(verify_telemetry_contract({}))

if __name__ == "__main__":
    unittest.main()
