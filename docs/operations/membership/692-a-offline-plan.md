# Membership foundation Gate A implementation plan

> **For agentic workers:** Use superpowers:executing-plans and test-driven development. This is the approved v2 contract, not an AWS change plan.

**Goal:** Verify an offline-only, dark-by-default member-origin authentication/session contract.

**Architecture:** A future independent member-domain static export and same-origin BFF remain disabled. Python standard-library domain service with injected identity provider and atomic storage interfaces; offline fake implementations only. Frontend TypeScript feature gate has no consumers yet.

**Tech stack:** Python 3 standard library, TypeScript/Vitest, existing six frontend gates; no dependency, workflow or infrastructure changes.

**Scope and constraints:** Approved B1, 24-hour absolute / 8-hour idle lifetime, 256-bit opaque host-only HttpOnly Secure SameSite=Lax cookies. Cognito refresh revocation acknowledged before any app session is created. No retained OAuth tokens, no live identity provider, no deployment, no routes or public member entry, no credentials. Account-deletion proof is scoped, hashed and single-use. Audit records contain only allowlisted categorical fields; synthetic telemetry checks are not AWS verification. Existing #694 PROFILE status ACTIVE/DELETING and MEMBER partition references are the integration contract.

## Tasks

1. **Frontend flag:** create failing tests in frontend/src/lib/membership-feature.test.ts for missing/false/malformed flags and strict independent build target. Implement frontend/src/lib/membership-feature.ts; no callers, no routes.
2. **Offline auth:** failing backend/membership/test_auth.py scenarios for disabled mode, OAuth state/binding/expiry/replay, strictly allowed return paths, token revocation before session, session lifetime/rotation, malformed cookies/Origin/CSRF, logout and deletion-proof consumption. Implement auth.py using atomic store protocol; fake_store.py is offline only. No bearer tokens in replies, stores or logs. Session updates/creation/deletion fences are atomic; durable backend is deferred.
3. **Audit/config contract:** tests reject query/cookie/Referer payload capture, WAF sampling or Security Lake raw collection until proven safe; verify synthetic sentinels not emitted. Inert review template, not infrastructure deployment config. No unknown log data rendered.
4. **Acceptance:** run unit tests and six frontend gates unchanged at pinned Node/npm. Check git diff scope; create/verify restorable Git bundle of fixed candidate before gates; record exact outputs. Review candidate, no merge/deploy. Stage 2/Sitting and #693/694 route integration remain deferred.

## Stopping conditions

Any unexpected baseline failure, test timeout, AWS network, permission expansion, workflow edit, unapproved actual route, or failure to isolate artifacts stops the affected step. Repair ledger starts at 0/3; expected RED is not a repair. No thresholds or existing assertions modified.
