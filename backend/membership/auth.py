"""Offline member-origin B1 authentication domain contract; not an HTTP handler.

No provider SDK, AWS adapter, network call or production configuration is included.
A real adapter must implement every atomic storage contract before activation.
"""
from dataclasses import dataclass, field
from hashlib import sha256
import hmac
import base64
import re
import secrets
from typing import Callable, Protocol
from urllib.parse import urlsplit

ABSOLUTE = 24 * 60 * 60
IDLE = 8 * 60 * 60
RECENT_LOGIN = 300
FLOW_LIFETIME = 600
RECEIPT_LIFETIME = 600
SESSION_COOKIE = "__Host-member_session"
FLOW_COOKIE = "__Host-member_oauth"
RECEIPT_COOKIE = "__Host-member_deletion"
TOKEN = re.compile(r"^[A-Za-z0-9_-]{43}$")
MEMBER_ID = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
AUDIT_CODES = frozenset({"login_started", "login_failed", "login_complete", "logout", "deletion_requested", "denied"})
NO_STORE = {"Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff"}


class AuthError(Exception):
    """Fixed external error; do not retain provider exception details."""


def new_secret() -> str:
    return secrets.token_urlsafe(32)


def digest(purpose: str, value: str) -> str:
    return sha256((purpose + ":" + value).encode()).hexdigest()


def valid_secret(value: object) -> bool:
    if not isinstance(value, str) or not TOKEN.fullmatch(value):
        return False
    try:
        raw = base64.urlsafe_b64decode(value + "=")
        return len(raw) == 32 and base64.urlsafe_b64encode(raw).decode().rstrip("=") == value
    except (ValueError, TypeError):
        return False


def safe_audit(code: str) -> dict[str, str]:
    if code not in AUDIT_CODES:
        raise AuthError("invalid audit code")
    return {"event": code}


def verify_telemetry_contract(config: dict) -> bool:
    """Inert preflight contract, not evidence of AWS configuration.

    Require explicitly selected metadata only; disable sampling/raw logs and
    capture. Any missing setting or extra selected field fails closed.
    """
    if not isinstance(config, dict):
        return False
    cloudfront_allowed = {"date", "time", "sc-status", "x-edge-result-type", "time-taken", "cs-method"}
    apigw_allowed = {"status", "requestId", "routeKey", "responseLatency"}
    keys = {"cloudfront_fields", "apigw_fields", "legacy_logging", "waf_sampling", "waf_raw_logging", "security_lake_raw", "payload_logging", "tracing_payload"}
    if set(config) != keys:
        return False
    try:
        cf, api = config["cloudfront_fields"], config["apigw_fields"]
        if not isinstance(cf, list) or not isinstance(api, list) or not cf or not api:
            return False
        if not set(cf) <= cloudfront_allowed or not set(api) <= apigw_allowed:
            return False
    except TypeError:
        return False
    return all(config[key] is False for key in keys - {"cloudfront_fields", "apigw_fields"})


@dataclass(frozen=True)
class Cookie:
    name: str
    value: str = field(repr=False)
    max_age: int = ABSOLUTE

    def header(self) -> str:
        if self.name not in {SESSION_COOKIE, FLOW_COOKIE, RECEIPT_COOKIE}:
            raise AuthError("invalid cookie")
        if self.max_age < 0 or (self.max_age == 0 and self.value != "") or (self.max_age > 0 and not valid_secret(self.value)):
            raise AuthError("invalid cookie")
        return f"{self.name}={self.value}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age={self.max_age}"


@dataclass(frozen=True)
class LoginStart:
    state: str = field(repr=False)
    binding: Cookie = field(repr=False)
    challenge: str


@dataclass(frozen=True)
class LoginResult:
    cookie: Cookie = field(repr=False)
    return_path: str
    clear_flow: Cookie = field(default_factory=lambda: Cookie(FLOW_COOKIE, "", 0))


@dataclass(frozen=True)
class Flow:
    binding_hash: str
    verifier: str = field(repr=False)
    expires: int
    return_path: str


@dataclass(frozen=True)
class ProviderTokens:
    access: str = field(repr=False)
    refresh: str = field(repr=False)


@dataclass(frozen=True)
class VerifiedIdentity:
    member_id: str
    auth_time: int


@dataclass(frozen=True)
class Session:
    member_id: str
    expires: int
    idle_until: int
    authenticated_at: int


@dataclass(frozen=True)
class SessionView:
    member_id: str = field(repr=False)
    csrf: str = field(repr=False)
    expires: int

    def public_payload(self) -> dict:
        return {"authenticated": True, "csrf": self.csrf, "expires": self.expires}


@dataclass(frozen=True)
class DeleteResult:
    cookie: Cookie = field(repr=False)
    nonce: str = field(repr=False)
    clear_session: Cookie = field(default_factory=lambda: Cookie(SESSION_COOKIE, "", 0))


class IdentityProvider(Protocol):
    """Trusted adapter MUST verify signature, issuer, client, token_use, time,
    exact required scope and Google-only authentication before returning sub.
    The adapter MUST never log token, code, provider error body or verifier.
    Exchange must use confidential client + PKCE; only fake supplied here.
    """
    def exchange(self, code: str, verifier: str) -> ProviderTokens: ...
    def verify(self, access: str) -> VerifiedIdentity: ...
    def revoke(self, refresh: str) -> bool: ...


class Store(Protocol):
    """Implement transaction/strong read semantics; no read-then-upsert.

    OAuth flow consume condition is one-time and checks binding & expiration.
    Session creation requires ACTIVE PROFILE and unoccupied digest; reference
    indexed under MEMBER#sub is atomic, including revocation of a previous presented SID. Session check/touch requires existing
    SID + Active PROFILE + strict idle/absolute bounds, atomically. Never extend
    absolute bound or recreate revoked record. Account-lock must create pending
    deletion job and receipt and change PROFILE ACTIVE -> DELETING in one
    transaction, including 0 <= now-auth_time <= 300. Completion verifies all member data and Cognito removal, then
    deletes account/session refs and clears receipt identity. TTL is cleanup,
    not an authorization control. Receipt consume is conditional and one-time.
    """
    def save_flow(self, state_hash: str, flow: Flow) -> bool: ...
    def consume_flow(self, state_hash: str, binding_hash: str, now: int) -> Flow | None: ...
    def create_session(self, sid_hash: str, session: Session, replace_sid_hash: str | None) -> bool: ...
    def check_and_touch(self, sid_hash: str, now: int) -> Session | None: ...
    def revoke_session(self, sid_hash: str, now: int) -> bool: ...
    def lock_deletion(self, sid_hash: str, receipt_hash: str, nonce_hash: str, now: int, expires: int) -> bool: ...
    def receipt_status(self, receipt_hash: str, nonce_hash: str, now: int) -> str: ...


def safe_return_path(value: str) -> bool:
    # Only paths planned for the member shell; no arbitrary destinations,
    # percent escapes, traversal, query, fragments or backslashes.
    if not isinstance(value, str) or len(value) > 256:
        return False
    return re.fullmatch(r"/(?:zh/|en/)?(?:questions(?:/(?:clf|saa|aif|dva|(?:clf|saa|aif|dva)-[0-9]{3,5}))?|member)?/?", value) is not None and not value.startswith("//") and "//" not in value


class AuthService:
    def __init__(self, store: Store, provider: IdentityProvider, origin: str, csrf_key: bytes,
                 now: Callable[[], int], audit: Callable[[dict], None], *, enabled: bool = False):
        parsed = urlsplit(origin)
        if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
                or parsed.path or parsed.query or parsed.fragment or len(csrf_key) < 32):
            raise AuthError("invalid configuration")
        self.store, self.provider, self.origin = store, provider, origin
        self.csrf_key, self.now, self.audit, self.enabled = csrf_key, now, audit, enabled is True

    def _audit(self, code: str) -> None:
        # Categorical best-effort diagnostics must never hide the successful
        # result of an already committed state transition. Production sink
        # health/availability is a separate acceptance gate. Never echo the
        # sink exception (it could contain configuration or request data).
        try:
            self.audit(safe_audit(code))
        except Exception:
            pass

    def _enabled(self) -> None:
        if not self.enabled:
            raise AuthError("disabled")

    def _origin(self, origin: str | None) -> None:
        self._enabled()
        if origin != self.origin:
            raise AuthError("denied")

    def _sid(self, sid: str) -> str:
        self._enabled()
        if not valid_secret(sid):
            raise AuthError("denied")
        return digest("session", sid)

    def _csrf(self, sid: str) -> str:
        # Returned only by the same-origin no-store session endpoint.
        return hmac.new(self.csrf_key, ("csrf:" + sid).encode(), sha256).hexdigest()

    def _mutation(self, sid: str, origin: str | None, csrf: str, content_type: str) -> str:
        self._origin(origin)
        key = self._sid(sid)
        if not isinstance(content_type, str) or content_type.split(";", 1)[0].strip().lower() != "application/json":
            raise AuthError("denied")
        if not isinstance(csrf, str) or not re.fullmatch(r"[0-9a-f]{64}", csrf) or not hmac.compare_digest(csrf, self._csrf(sid)):
            raise AuthError("denied")
        return key

    def start_login(self, origin: str | None, return_path: str) -> LoginStart:
        self._origin(origin)
        if not safe_return_path(return_path):
            raise AuthError("denied")
        state, binding, verifier = new_secret(), new_secret(), new_secret()
        flow = Flow(digest("binding", binding), verifier, self.now()+FLOW_LIFETIME, return_path)
        if not self.store.save_flow(digest("state", state), flow):
            raise AuthError("denied")
        challenge = base64.urlsafe_b64encode(sha256(verifier.encode()).digest()).decode().rstrip("=")
        self._audit("login_started")
        return LoginStart(state, Cookie(FLOW_COOKIE, binding, FLOW_LIFETIME), challenge)

    def callback(self, state: str, binding: str, authorization_code: str, *, previous_sid: str | None = None) -> LoginResult:
        self._enabled()
        if not valid_secret(state) or not valid_secret(binding) or not isinstance(authorization_code, str) or not 1 <= len(authorization_code) <= 4096:
            raise AuthError("denied")
        flow = self.store.consume_flow(digest("state", state), digest("binding", binding), self.now())
        if flow is None:
            raise AuthError("denied")
        # The provider tokens are transient; revoke before any App Session.
        # Failure, including uncertain response, leaves no session. Never emit
        # provider exceptions or retry a consumed callback.
        try:
            tokens = self.provider.exchange(authorization_code, flow.verifier)
            try:
                identity = self.provider.verify(tokens.access)
            finally:
                revoked = self.provider.revoke(tokens.refresh)
            if (not isinstance(identity, VerifiedIdentity) or not isinstance(identity.member_id, str)
                    or not MEMBER_ID.fullmatch(identity.member_id) or type(identity.auth_time) is not int
                    or not 0 <= identity.auth_time <= self.now() or revoked is not True):
                raise AuthError("login failed")
        except Exception:
            self._audit("login_failed")
            raise AuthError("login failed") from None
        finally:
            # The adapter must not retain plaintext credentials. No token is
            # persisted or returned by this domain service.
            tokens = None
        sid = new_secret()
        now = self.now()
        old_hash = digest("session", previous_sid) if previous_sid is not None and valid_secret(previous_sid) else None
        if not self.store.create_session(digest("session", sid), Session(identity.member_id, now+ABSOLUTE, now+IDLE, identity.auth_time), old_hash):
            self._audit("login_failed")
            raise AuthError("login failed")
        self._audit("login_complete")
        return LoginResult(Cookie(SESSION_COOKIE, sid, ABSOLUTE), flow.return_path)

    def session(self, sid: str) -> SessionView:
        record = self.store.check_and_touch(self._sid(sid), self.now())
        if record is None:
            raise AuthError("denied")
        return SessionView(record.member_id, self._csrf(sid), record.expires)

    def logout(self, sid: str, origin: str | None, csrf: str, content_type: str) -> Cookie:
        key = self._mutation(sid, origin, csrf, content_type)
        if not self.store.revoke_session(key, self.now()):
            raise AuthError("denied")
        self._audit("logout")
        # Hosted Cognito logout redirect is a future HTTP adapter responsibility.
        # No Google logout and no automatic sign-in after Lab logout.
        return Cookie(SESSION_COOKIE, "", 0)

    def begin_delete(self, sid: str, origin: str | None, csrf: str, content_type: str, *, confirm: bool) -> DeleteResult:
        key = self._mutation(sid, origin, csrf, content_type)
        if confirm is not True:
            raise AuthError("denied")
        # The atomic store contract requires recent verified provider auth_time.
        receipt, nonce = new_secret(), new_secret()
        now = self.now()
        if not self.store.lock_deletion(key, digest("receipt", receipt), digest("nonce", nonce), now, now+RECEIPT_LIFETIME):
            raise AuthError("denied")
        self._audit("deletion_requested")
        return DeleteResult(Cookie(RECEIPT_COOKIE, receipt, RECEIPT_LIFETIME), nonce)

    def deletion_status(self, receipt: str, origin: str | None, nonce: str, content_type: str) -> str:
        self._origin(origin)
        if not isinstance(content_type, str) or content_type.split(";", 1)[0].strip().lower() != "application/json" or not valid_secret(receipt) or not valid_secret(nonce):
            raise AuthError("denied")
        result = self.store.receipt_status(digest("receipt", receipt), digest("nonce", nonce), self.now())
        if result not in {"pending", "completed", "unknown"}:
            raise AuthError("denied")
        return result
