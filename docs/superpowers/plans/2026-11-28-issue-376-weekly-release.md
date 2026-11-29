# Issue #376 unattended weekly release implementation record

The approved revision is [the implementation plan on #383](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/383#issuecomment-7257416167). The original check-only plan is retained below for history.

- [x] Bind the scheduled candidate to both refs, an independent exact-head approval, exact-base CI evidence, and a synthetic merge tree.
- [x] Build without AWS credentials; request a single claimed, SHA-guarded merge and reconcile the actual parents/tree. Deploy only the verified same-run artifact.
- [x] Add offline policy and entry-point fixtures for selection, claim, merge, artifact identity and fail-closed AWS boundaries.
- [ ] Verify the real production branch/environment controls and a complete rollback baseline; separately approve activation.
- [ ] Observe an eligible first run and verify actual AWS deployment receipts.

GitHub can omit PR association in workflow-run metadata. The routine CI workflow now verifies the checkout parent pair for same-repo release PRs and records the base in the successful checks. The scheduled gate accepts only exact correlated evidence; older runs without this proof may not qualify.

<details>
<summary>Original check-only plan (historical)</summary>

# Issue #376 Weekly Release Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans (or approved subagent-driven development). Check off only observed work.

**Goal:** One approved Sunday 22:00 Asia/Taipei release of pending frontend changes, without changing S3 sync semantics.

**Architecture:** Update the existing deployment workflow in place so the existing workflow state is not silently replaced. Use a read-only scheduling and eligibility path, a credential-free build, and a gated production job. A unique GitHub tag claims the calendar window before any AWS operation; duplicate or ambiguous claims stop.

**Tech stack:** GitHub Actions, Node test runner, existing AWS CLI deployment.
**Spec:** [Issue #376](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/376), revised weekly-only scope. The owner moved the window to Sunday 22:00 Taipei on 2026-11-28.

## Scope and gates

- [ ] Pin current master. Add failing tests for wrong day, window edges, stale master, non-release PRs, failed or missing checks, no frontend changes, retry and duplicate tag claims.
- [ ] Implement and exercise the release gate and workflow wiring. Maintain explicit owner review, green candidate checks, a protected production environment and a separate activation flag. Do not change build inputs, object comparison, S3 settings or CloudFront in this change.
- [ ] Verify local tests and workflow configuration, review the branch diff and open the implementation PR without merging.
- [ ] Later, separately authorized: follow the cutover and rollback runbook, validate no-write behavior and observe the first eligible production release. No live action or credential changes in the implementation phase.

The retired incremental deployment prototype and PR #382 are predecessors, not dependencies. Preserve their historical repair ledger. The present change implements the owner's weekly-only replacement; publishing a new PR does not reset existing limits.

</details>
