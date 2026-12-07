# #396 — One-time recovery release review

**Review only. Do not merge this review PR as part of the release.** This record does not install an Actions workflow or authorize a merge, dispatch, AWS write, flag change, or rollback. The regular Sunday workflow remains unchanged.

## Frozen scope and evidence

| Item | Evidence |
| --- | --- |
| Release PR | [#396](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/396), same-repository `dev → master` |
| Frozen head | `839f7a2ae77168d4b7b8c9c032960e535d2cd053` |
| Current base at preparation | `23c7af64078baed675729e7d086b8e9a5ef5e408` |
| Expected merge tree for that pair | `37f70e76b00981db184eaeb2a9dcd4445e126617` |
| Remote CI | [CI 47606458908](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/actions/runs/47606458908) passed on **old** base `670f0b7457e928c7e7d51d4d344401803e14c1a0`; not current-base evidence |
| Local checks on the frozen pair | Node 22.13.0 lint, type check, 736 tests passed, 22 existing skips, and export; Node 20.20.2 build and strict publication checks passed. Local output is **not** the production artifact. |
| Rollback readiness | Prior offline backup validation exists; match to the currently served release, independent restore access, and current writer isolation not confirmed. |

The previous scheduled run [47704567514](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/actions/runs/47704567514) skipped the write stages outside the window. This exception covers the frozen batch only, including #399 (SQS and WAF publication); no later feature, content, or release change is bundled in.

## Proposed protected execution, pending separate review

1. **Fix the evidence gap, not the candidate.** Obtain a fresh required GitHub CI run on the exact #396 base and head, with the reviewed-base job step verifying the actual two parents. Re-running an old event or substituting preview/local CI does not satisfy this gate. If the platform cannot refresh current-pair CI without changing the candidate or disrupting the existing release PR, stop and bring that decision back to the owner. Re-read refs, required checks, branch protection, and independent approval against the exact #396 head.
2. **Verify a real rollback baseline.** Identify the last confirmed live deployment independently of Git, tie it to a verified artifact and manifest (keys, content hashes, cache/content headers and deletion reconciliation), and confirm a separate operator can retrieve and restore it. Verify the production environment and OIDC restrictions allow this exact trusted workflow without broadening branch, role, bucket or distribution scope. If a legacy or concurrent production writer can run, or restore evidence is incomplete, stop.
3. **Review a separate temporary writer only after steps 1–2 are resolved.** Proposed shape: explicit manual dispatch on protected default branch only; a hard-coded #396 head and expected base/tree, no arbitrary ref/target inputs; existing `aws-production` controls and `aws-production-frontend` concurrency group; single persistent claim and matching completion receipt, with an unresolved claim preventing retry and later production writes until reconciled. Do not change the Sunday cron, feature flag or legacy deployment entry. Installing the temporary writer changes `master`: refresh the exact base/tree, required CI and rollout authorization before allowing a dispatch. Test wrong refs, approval, digests, duplicate claims, and unavailable rollback evidence without AWS credentials.
4. **Only after explicit rollout authorization:** build with production Node 20 settings, run strict publication verification, and seal the artifact and digest before obtaining AWS credentials. Recheck approvals and refs before a normal protected #396 merge. Check the actual merge parents and tree, exact artifact digest, and new `master` before any S3 write. Deploy exactly that artifact once, wait for CloudFront invalidation, and verify the live revision evidence, including three locales of the SQS comparison, WAF glossary, and updates pages. Record what merged and what went live as separate fields. Retire the temporary writer through a separate reviewed change.
5. **Stop or recover.** If no write started, stop; preserve production. If S3 write state is partial or unknown, prevent new writers and confirm in-flight writes stopped. Do not rerun, clear the claim, or assume a Git revert rolls back S3. After separate authorization, the independent operator restores the verified prior artifact and its headers, reconciles added/deleted objects, waits for cache invalidation, and verifies the prior live site before releasing the hold.

The next weekly release may run only for a new eligible candidate and an approved rollout. A successful catch-up must be reconciled to a verified live revision before the next attempt. With no new content, skip rather than upload the same batch again.
