# First-publication apply (review draft, disabled by default)

This adds a separate post-success receipt workflow for #437. It does not modify
`Deploy Frontend`, `scripts/release/`, the read-only audit workflow, the live
site, or any AWS resource. It does not create, permission, deploy or activate
anything. Role creation, bucket/policy review, checkpoint seeding, an isolated
canary and production activation are separate owner decisions.

## Evidence and activation boundary

- The controller is eligible only on this repository's protected `master`,
  its own first attempt, with the exact string repository variable
  `AWS437_AUTO_APPLY=true`. An independent read-only job calls GitHub before
  any credential step. Pull requests run Node fixtures with no AWS or OIDC.
  There is no schedule or push trigger. The parallel audit remains read-only.
- `workflow_run` observes completion of **Deploy Frontend**; a guarded
  `workflow_dispatch` takes a previously existing source run ID for recovery.
  Neither creates nor re-runs a deploy. Source must be that exact workflow
  file, in this repository/head repository, branch master, event
  `workflow_dispatch`, attempt 1. Both the exact deploy and record jobs must
  have succeeded and the run must have completed successfully. The deploy
  job must also have exactly one completed, successful `Verify served frontend
  against the release artifact` step, with timestamps inside that job. Both exactly
  skipped is a no-op with no STS or S3 access; one skipped or any uncertainty
  stops. A weekly scheduling tick and a deployment rerun are not deployment
  evidence. The current weekly release is manually dispatched.
- Trusted code comes from the writer workflow's own default-branch commit,
  not from the triggering run, pull request, or ZIP. The existing audit
  checks a bounded, gap-intolerant GitHub history, first-parent master merge,
  second parent, ordinary protected claim/completion tags, exact tree-named
  artifact and ZIP digest. The existing dry-run recorder reads the three
  actual static Updates pages and recomputes the earliest date from the
  successful deploy job completion in **Asia/Taipei**. It never runs any
  archive content. Only identical repeat dry-run receipts are applied.
- The seed is the already approved 50450753070 boundary and the two already
  observed receipts, not current time, writer time, or an arbitrary newer run.
  A separately approved bootstrap must write exactly this state to the
  private state store before enabling the workflow:
  ```json
  {
    "version": 1,
    "last": {"id": 50450753070, "createdAt": "2026-12-19T05:47:42Z"},
    "known": ["issue-496-amplify", "saa-c03-079-108"],
    "pending": null
  }
  ```
  Verify both historical receipts and all intervening runs before activation.
  An absent/invalid state file never implicitly bootstraps or rewrites history.

## Apply, interruption, and rollback

1. Read the private checkpoint using its S3 ETag. Reconcile any already
   reserved batch first, using the preserved private manifest and original ZIP
   bytes; never use a later timestamp to repair a gap.
2. Before the first public receipt, stage the complete evidence/receipts
   manifest and ZIP bytes in a **distinct private, versioned state bucket**.
   Evidence keys contain the SHA-256 of the manifest. The private object
   create uses `If-None-Match: *`; a duplicate is accepted only if its
   bytes match. Atomically reserve the checkpoint as pending using `If-Match`
   with its ETag. Never acquire ownership with a blind checkpoint overwrite.
3. Recheck the source attempts, deployment/recording jobs and exact served-site
   verification step, exact protected tags
   and the trusted master ancestry before applying. Existing checkpoint IDs are
   excluded. For each new canonical ID, use only `PutObject` on `v1/<id>.json`,
   with expected bucket owner and `If-None-Match: *`. Both a confirmed creation
   and a 412 require same-origin public JSON read-back exactly equal to the
   frozen evidence. A 409 gets one explicit conditional retry; CLI retries are
   off. No overwrite, deletion, listing, S3 direct receipt reads, ACL, or
   release controller permissions are used.
4. Only when every receipt is confirmed advance the private checkpoint by
   compare-and-swap. A stale cache, unknown response, restart, failed public
   read-back, or differing 412 leaves the batch pending. Resolve by a new
   approved writer dispatch for the original successful source, not by
   redeploying or rerunning the original GitHub attempt. If a later verified
   event arrives, it reconciles the pending batch before evaluating its own.
   GitHub may coalesce pending concurrency jobs; the bounded history scan is
   the reconciliation mechanism, not a FIFO assumption.
5. Pause/revoke only the writer opt-in/roles on incident. Existing immutable
   receipts and the independent read-only audit remain unchanged. Review
   exact hashes and persisted evidence before resuming. Do not delete or
   re-date a receipt as rollback; an incorrect receipt requires a separately
   approved visible correction policy. A workflow failure does not undo site
   deployment.

Stop if the complete intervening history cannot be proven before an artifact
expires or exceeds the audit's bounds. A previously sealed pending ZIP can
still be recovered from private storage after the original download URL
expires; all digests and exact source state are reverified. Do not use a stale
private file to manufacture a missed release. Site changes may reach viewers
before receipt propagation; expected validation includes the three-language
Updates/home/section behavior after a future authorized normal release. This
PR does not exercise CloudFront or AWS.

## Policy drafts (not installable as printed)

Use a separate environment `aws437-first-publication-writer` restricted to
protected master, scoped OIDC trust for only this repository/environment and
`aud=sts.amazonaws.com`, controlled changes to workflow files and environment,
temporary sessions, and no shared production role. Role names in the disabled
workflow are proposed distinct names; no existing role is reused. Environment
credentials are distinct action outputs and are not exported globally.
Never place account identifiers, bucket names, a live role identifier or
credentials in a tracked file or public logs. Replace the obvious placeholders
only in a separately approved private setup. Resource policy and role identity
policy validation in an isolated account are required before any provisioning.

Receipt identity, conditional puts only:
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": "s3:PutObject",
    "Resource": "<RECEIPT_OBJECT_PREFIX_ARN_ENDING_V1_SLASH_STAR>",
    "Condition": {"StringEquals": {"s3:if-none-match": "*"}}
  }]
}
```

Private evidence/checkpoint identity:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":"s3:GetObject","Resource":["<PRIVATE_EVIDENCE_OBJECT_PREFIX_ARN>","<EXACT_PRIVATE_CHECKPOINT_OBJECT_ARN>"]},
    {"Effect":"Allow","Action":"s3:PutObject","Resource":"<PRIVATE_EVIDENCE_OBJECT_PREFIX_ARN>","Condition":{"StringEquals":{"s3:if-none-match":"*"}}},
    {"Effect":"Allow","Action":"s3:PutObject","Resource":"<EXACT_PRIVATE_CHECKPOINT_OBJECT_ARN>","Condition":{"Null":{"s3:if-match":"false"},"StringNotEquals":{"s3:if-match":"*"}}}
  ]
}
```

The receipt bucket additionally needs an explicit resource-policy deny for
unconditional receipt creates and unauthorized mutation/deletion; retain the
existing narrowly scoped CloudFront OAC read behavior. Give neither writer
role DeleteObject, ListBucket or KMS grants by default. Use TLS, Block Public
Access, versioning, service-managed encryption and private evidence
retention (no expiry of unresolved evidence). The checkpoint seed's
one-time/bootstrap access is not part of either runtime policy. See
[AWS conditional write policy guidance](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes-enforce.html)
and [GitHub workflow_run behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run).


## Archive capacity preflight (read only)

The trusted controller verifies each GitHub ZIP (256 MiB maximum), streams its
single `frontend.tar` (1 GiB maximum) through a bounded decoder, and checks
actual size, complete stream termination and CRC independently of the logical
TAR end. The three expected static Updates pages remain limited to 16 MiB
each. Extended TAR metadata is bounded (64 KiB per header, 16 MiB total);
sparse archives are not expected for the static export. These are separate
resource limits, not AWS service quotas. Existing timeouts, artifact provenance
and receipt data are unchanged. Reaching any byte limit's 80% threshold emits a
capacity warning without blocking an otherwise valid inspection. Exceeding a
hard limit or any inconsistency fails closed. Warnings are diagnostic only;
they are not added to the sealed receipt or checkpoint data.

Before a release PR is approved, use the trusted master inspector (not code
from the candidate branch) against the **locally staged candidate ZIP** with
the same single-`frontend.tar` layout as Deploy Frontend. Run from the trusted
checkout, replacing the placeholder with the verified candidate's static
export directory. The private local staging ZIP uses the same TAR layout and
DEFLATE; the GitHub upload envelope may differ, so repeat with the original
downloaded ZIP after deployment.

```sh
set -eu
umask 077
CANDIDATE_OUT='<BUILT_STATIC_OUT>'
STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT
tar -C "$CANDIDATE_OUT" -cf "$STAGE/frontend.tar" .
python3 - "$STAGE" <<'PY'
import sys, zipfile
from pathlib import Path
stage = Path(sys.argv[1])
with zipfile.ZipFile(stage / "candidate.zip", "w",
                     compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
    archive.write(stage / "frontend.tar", "frontend.tar")
print("ZIP bytes:", (stage / "candidate.zip").stat().st_size)
print("TAR bytes:", (stage / "frontend.tar").stat().st_size)
PY
DIGEST=$(sha256sum "$STAGE/candidate.zip" | cut -d' ' -f1)
python3 -B frontend/scripts/inspect-first-publication-artifact.py \
  "$STAGE/candidate.zip" "sha256:$DIGEST"
```

Capture both stdout (three localized ID sets) and stderr (capacity warnings).
Verify locale sets agree, report any warning and exact measured usage before
approval, and stop on any failure. This local size/content preflight does not
prove publication or replace the independently downloaded, provenance-checked
GitHub artifact after a real successful deployment. The existing read-only
audit and writer summaries also surface warnings from their sealed-artifact
inspection. Do not modify deployment workflows or release archives to bypass
capacity checks.
