# Issue #437 — inert isolated writer test templates

These files are review-only templates for the isolated, synthetic first-publication writer acceptance exercise. They are deliberately stored in documentation, not in GitHub's executable workflow directory. This change does not activate a workflow, grant AWS permission, create resources, write a receipt or checkpoint, modify a production deployment, or change the existing publication contract.

## Boundary and separate activation

The literal placeholder __AWS437_ISOLATED_REPO__ in all six YAML templates and in the probe is intentionally not a valid repository full name. The workflow job repository equality tests cannot match a real repository until rendered. The probe also rejects an unresolved or otherwise malformed repository name and explicitly rejects this formal repository before requesting an OIDC token. The fixtures render an imaginary repository **only in memory**. No actual private repository, immutable repository/account identifiers, secrets, configuration, or credentials are stored here.

Do not render, execute, dispatch, or copy files to the production repository's executable workflow directory. After explicit maintainer authorization of a separate test run, the operator may render the exact approved placeholder with the owner-approved **private test repository** in a private offline staging directory, review every output (including equality guards and the expected immutable subject), and copy only the six YAML files to the isolated repository's .github/workflows directory and the probe to its scripts directory. The archive filename 437-isolation-case-variant.yml must be mapped back to 437-ISOLATION-caller.yml **only in case-sensitive Linux private staging** for the intentional caller-case negative; the other five filenames stay unchanged. The safe archive name avoids collisions on macOS/Windows checkouts. The actual runtime guard keeps the exact case-sensitive variant. The private AWS setup package, its exact hash, expiry, role/bucket configuration, immutable identifiers and environment secrets are independently staged and verified by the maintainer; they are not part of this PR. Do not paste them into this public repository, PR, logs or issue comments. Placeholder substitution does not authorize any live operation.

The isolated repository's exact branch/environment restrictions, GitHub OIDC provider and test roles must be verified beforehand. Only synthetic, disposable resources are in scope. The workflow entry point is push-only on the two explicitly named isolated test branches; each stage uses an exact commit message and first run attempt. No workflow_dispatch, periodic schedule, pull_request_target or production release is configured. The caller-name probes do not get id-token permission or request a token.

## Test sequence (requires separate approval per stage)

1. Independently verify the isolated setup, exact trust/permissions and bounded deadline. No production permissions or configuration may be widened. Initial S3 versioning propagation wait is 15 minutes, then bounded trust opens for 180 minutes. Remaining-window gates: verify 150 minutes, wrong-branch phase 120, other negatives 90, positive 45, readback 20.
2. On the isolated negative branch, the exact first attempt with AWS437_WRONG_BRANCH must genuinely obtain a GitHub token with expected differing claims and receive a real STS denial for **both** test roles. A skipped job, malformed token, expired token, runner problem or network failure is not a PASS.
3. On the isolated positive branch, AWS437_NEGATIVE runs wrong environment, reusable workflow, direct job and audience probes for both roles, plus the deny-only mirror and three distinct caller filename guard checks (renamed, case change and same display name). Actual cross-repository exercise is explicitly SKIP; mirror denial is not equivalent to that exercise. The wrong audience can return the specific incorrect-audience InvalidIdentityToken result; other STS negative cases require AccessDenied. Verify the actual runs, exact heads, and terminal results **before** approving a new stage. Do not treat a GitHub trigger or workflow skip as denial evidence.
4. Only after all required prior negative/guard gates PASS and maintainer approval, a separately reviewed same-tree commit with AWS437_POSITIVE runs exact-role 900-second sessions and the 24 synthetic S3 operations, including conditional receipt creation and checkpoint compare-and-swap with an actual ETag, duplicate/stale 412s, no-condition/wrong-prefix/list/delete/version-delete/cross-role denials. Positive role identities and version IDs must be confirmed. An unexpected credential or S3 response stops; no blind retry.
5. The maintainer separately verifies exact synthetic bytes and one receipt/two checkpoint versions, no extras. Every outcome (including FAIL/SKIP/expiry) requires ending/cancelling the test runs, separately authorized MFA lock, verified deny-only role and session policies, a 61-minute minimum after lock for maximum role session expiry, and separately authorized cleanup of only the exact tagged ephemeral resources, branches and environments. No production writer activation follows from these tests.

No actual GitHub OIDC exchange, AWS resource provisioning, policy validation, S3 request or cleanup takes place in this PR or in the unit tests. Genuine live evidence remains pending.

## Offline verification

From this documentation directory, run:

~~~sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_437_isolation_probe
~~~

Tests use fictional role/config/claims, mocks, local temporary files, error classification, exact template guard assertions and simulated command contracts; code refuses wrong, unconfigured or formal repository values. Do not infer live acceptance from these results. Existing frontend checks and deployment controls remain unchanged.

See the [first publication design](../first-publication-dates.md), [AWS OIDC condition keys](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_iam-condition-keys.html), [GitHub OIDC reusable workflows](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-with-reusable-workflows), [S3 conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html), and [S3 versioning propagation](https://docs.aws.amazon.com/AmazonS3/latest/userguide/versioning-workflows.html).
