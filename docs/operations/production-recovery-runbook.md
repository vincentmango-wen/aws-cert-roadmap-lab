# Production frontend recovery

This runbook covers recovery of the static AWS Cert Roadmap Lab website. It does not authorize a deployment, an AWS configuration change, or a production recovery drill.

Use the [deployment failure runbook](deploy-failure-runbook.md) to locate the failing step and the [production release runbook](weekly-production-release.md) for the normal review and deployment gates. Since [PR #452](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/452), the protected `master` [Deploy Frontend workflow](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/blob/master/.github/workflows/deploy-frontend.yml) is manual-only (`workflow_dispatch`). Older cron, rerun, or direct-sync examples in the companion guides do not authorize recovery under the current flow.

## 1. Establish what failed

Record the incident, the failed run and step, the reviewed PR/head, the merged Git revision (if any), and the last independently verified live revision. Keep Git and production status separate.

| Evidence | Next step |
| --- | --- |
| Build or approval failed before any production write | Preserve the live site. Diagnose the failure; do not restore unchanged objects. |
| S3 writes began, were partial, or are uncertain | Stop new releases, verify that in-flight writers have stopped, and compare current object keys and metadata against the last-good manifest. Preserve claims and logs. Do not retry or delete claim/completion tags to clear the gate. |
| Intended complete S3 objects are verified and only CloudFront invalidation failed | With owner approval, address the invalidation on the configured distribution; do not upload the site again just to clear stale cache. |

## 2. Select a known-good recovery source

Start with the last release that completed S3, CloudFront and public-content checks, backed by its completion record or independently verified incident evidence. Record its **full merged commit SHA**, tree SHA, Actions run URL and verification timestamp. A newer merge, a green CI run, or the workflow trigger SHA alone is not the live revision.

- **Prefer the retained artifact for byte-for-byte recovery.** Record its opaque identifier or approved private location, the retention deadline from that individual run, and the expected artifact and file-manifest digests. Match the inner `frontend.tar` digest to the release receipt; a GitHub ZIP digest is not the inner tar digest. Extract into an isolated directory, reject unexpected paths or links, and compare the file hashes and target key list before planning a write. The current workflow requests 14 days of artifact retention; check the actual expiry and availability instead of assuming a copy is still there.
- **If the artifact is unavailable, rebuild the pinned revision.** Use a clean checkout of the full known-good SHA, the original runner and Node.js version (the current release workflow selects Node 22.24.0 / npm 10.9.9; older artifacts may require their original runtime for isolated reconstruction only, never a new production build on a vulnerable runtime), the committed lockfile, and `npm ci` followed by the normal checks and `npm run build`. Use the original build-time values for `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, and `NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_ID` where configured. Compare `frontend/out` to the preserved hashes or verify the expected pages and asset set. An unverified or different rebuild is a new recovery candidate, not a byte-for-byte restoration. If neither the source nor the expected output can be established, stop and escalate rather than guessing.
- **For a targeted object repair,** retained [S3 object versions](https://docs.aws.amazon.com/AmazonS3/latest/userguide/RestoringPreviousVersions.html) can be a recovery source. Identify the exact key and version of each required object. Prefer copying a verified prior version as a new current version over deleting versions; an approval for a release is not approval for that copy or for deletion.

## 3. Choose a recovery route and confirm access

1. **Default to the existing deployment role.** If OIDC fails, an authorized AWS administrator compares the current trust and permissions with the approved configuration record. Restore only the known-good, exact scope after separate approval; do not broaden trust, add permanent credentials, or disable public-access restrictions. Once the scoped configuration is in place, the owner can use the workflow's **Verify the AWS OIDC role and origin without releasing** option with no PR or head fields. This verifies role assumption and the intended S3 origin; it does not prove write or restoration access.
2. **If there is a legitimate new corrective or revert candidate,** prepare a narrowly scoped change on `dev` and one `dev → master` release PR without unrelated work. Use the established protections: review the exact head, require current-base CI, satisfy the release checks and recovery attestation in the current release runbook, and obtain owner authorization to dispatch `Deploy Frontend` once on protected `master`. Provide the reviewed PR number and full `dev` SHA. Let the workflow handle merge and publication; do not merge separately or create a dummy commit to trigger deployment.
3. **If recovering an already merged or previously claimed revision,** stop at the verified artifact or object-version manifest, a read-only comparison of present versus required keys, and the recovery plan. The current workflow cannot replay a consumed head or accept a previously merged SHA as a new open release PR. Its `recovery_run_id` is a sealed historical exception for #396, not a general restore switch. The owner must separately approve the exact restoration path, trusted operator and identity, write scope, cache invalidation, and any claim reconciliation. If the existing role cannot be used through an authorized path, report that blocker. Do not run a direct sync, reset tags, bypass branch controls, or delete objects solely because they are absent from a selected archive.

Use a dedicated recovery role only if a concrete incident, such as a compromised deployment role or an unavailable OIDC deployment path, requires independent access that cannot be met by restoring the existing scoped role. Consider it separately with independently verified, narrowly scoped and time-limited permission to the intended resources. Do not create a role, change permissions, or add checks to every normal release just to prepare for that possibility.

## 4. Keep configuration separate from content

Rebuilding from Git recreates site files, not cloud configuration. Record the last approved state in the owner-approved private operations record, with the revision, date and who verified it. In public Git, document field names and use placeholders rather than publishing private snapshots, identifiers that need to remain private, or credentials.

| Component | What to record |
| --- | --- |
| IAM / GitHub | Role and OIDC provider references, repository, protected ref, workflow and environment trust conditions, audience, scoped permissions and the secret or variable names used by the workflow. Record the authorized administrator who can repair the role. Do not record credential or secret values. |
| S3 | Origin bucket reference, region, versioning state, public-access blocks, encryption, lifecycle rules where applicable, bucket policy and its CloudFront OAC restriction. Record the approved manifest location and any permitted cleanup scope. |
| CloudFront | Distribution and origin references, OAC, default root object, cache behaviors, TLS and aliases, custom error responses, and edge-function associations and their deployed revisions. Record the invalidation scope and reference. |

## 5. Verify the real production site

1. Confirm the approved S3 write is complete against the intended key list, representative object hashes and required response metadata. For partial recovery, reconcile explicitly which objects were written and which remain uncertain.
2. Confirm that the planned CloudFront invalidation for the correct distribution reaches `Completed`. [Invalidation removes cached files](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Invalidation.html); it is not evidence that the origin contents are correct.
3. Fetch the canonical production homepage (`/`), `/sitemap.xml`, and `/terms/lambda` without relying on browser cache. Require HTTP 200 and bytes matching the selected artifact or approved manifest; also check the affected URL or locale. A healthy preview or HTTP 200 alone does not prove that the intended revision is being served.
4. Record the verified deployed revision, artifact or manifest, run or restoration evidence, S3 and invalidation results, checked URLs, and verification time. For a normal release use its generated completion record. Do not synthesize a completion for a failed run; document separately approved recovery in the incident record.

Routine releases keep their existing checks: approved revision, required CI, and production verification. This runbook adds no recurring recovery drill or pre-release gate.
