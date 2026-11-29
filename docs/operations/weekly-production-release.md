# Weekly production release (#376)

## Routine operation

Prepare one same-repository `dev → master` release PR and have an independent authorized maintainer review its exact head. Required PR CI must pass for the current candidate. The existing CI records a successful git-parent validation in the job steps; this is required where GitHub omits PR association metadata. If a base or head moves, obtain fresh CI evidence and repeat approval for a different head. No one needs to be online during the scheduled window. Changes to workflow or release-controller files require a separately reviewed configuration change; they are not routine frontend releases.

Sunday 22:00 Asia/Taipei, the trusted GitHub Actions workflow on `master` checks approval and current refs, then builds the pinned synthetic merge tree with no AWS credentials. It rechecks those conditions before and after claiming the weekly slot, requests one normal protected merge, and compares the returned commit's two parents and tree with the reviewed build. A separate job of the same run verifies the artifact digest, current master, and exact deployment receipt before uploading. The scheduled workflow SHA is only the controller revision, never the content candidate. It never depends on a bot merge triggering another workflow. A merge request and first S3 write must start no later than 22:29:59 Taipei; delayed runs do not catch up. A failed or uncertain attempt never deletes its claim or retries. A GitHub-only job records the merged SHA in a completion tag after successful S3 and CloudFront steps. A prior claim without a matching completion record blocks later automatic releases pending reviewed reconciliation.

The target is unchanged: existing frontend build settings, S3 sync and CloudFront invalidation. There is no object-by-object comparison. Artifacts in the scheduled workflow are retained for 14 days; keep an independently recoverable baseline separately.

## Before activation (separate approval)

1. Pause and drain the legacy writer. Keep its current AWS write safeguards until the reviewed cutover, confirm the last known deployed revision, and verify independent access to a complete recovery artifact. The Git SHA, successful CI, and old pilot archive are not adequate substitutes.
2. Verify that `master` is the protected trusted default branch; enforce PR review, CI and current-base checks, prevent unauthorized writes and bypass, and serialize release merges. Protect both the weekly claim and completion namespaces against alteration/deletion while allowing its single creation. Confirm the automation identity can merge with the rules actually on. Only the head has an atomic merge API precondition; branch control and post-merge parent/tree checks cover base drift. Never loosen protections merely to make automation run.
3. Inspect the real `aws-production` environment, trusted deployment branch/workflow, and exact AWS OIDC scope. The old runtime human approval is incompatible with unattended release. Prove the approved combination of advance review and unattended protected deployment without broadening trust or asking for a second Sunday click. Confirm the production role can write only the intended bucket and create/read invalidation for that distribution. If verification fails, keep the writer disabled.
4. Validate the workflow with the release flag off and no credentials. Separately obtain approval for the configuration merge, enabling the workflow, release flag and corresponding AWS protection changes. Start with one reviewed eligible release and verify its exact merge SHA, S3 completion and CloudFront invalidation. Only then mark recurring deployment accepted.

## Outcomes and rollback

| Outcome | Meaning and action |
| --- | --- |
| Skipped | A scheduled run observed no eligible candidate. Nothing was merged or deployed by that run. |
| Schedule missed | No run exists for the window; do not treat it as an empty week or trigger a catch-up deploy. |
| Merged, not deployed or unconfirmed | Keep the exact merge SHA and previous verified deployed SHA separate. Do not infer publication from an empty diff. If there may have been writes, block subsequent releases and inspect before recovery. |
| Verified | Record the exact merge SHA and successful deployment run, with S3 and CloudFront steps completed; compare S3 counts where available. |

If a write has not started, stop and preserve the prior site. If a write may be partial, first stop new releases and verify in-flight writes actually ceased. Recovery of the last verified artifact, including deleted assets and relevant cached content, is a separate explicitly authorized action; a Git revert is not a restore. A consumed slot cannot be reset automatically.

#385 at `67f0ebb5960f7c30063a2d9a62a55fe381b9d153` is a real merged-but-unpublished example. A later eligible content release can carry it. With no real change, keep it pending or obtain separate, exact recovery approval. Never manufacture a diff.
