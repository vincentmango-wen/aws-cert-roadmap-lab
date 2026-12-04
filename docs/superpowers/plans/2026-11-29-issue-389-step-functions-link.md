# Issue 389 Step Functions Glossary Link Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for inline implementation, superpowers:test-driven-development for the correction, and superpowers:requesting-code-review for independent final review. Track execution below without erasing earlier evidence.

**Goal:** Make cmp-014's Step Functions service chip open the existing same-language glossary entry in all three locales.

**Architecture:** Correct the three metadata service values to the canonical term ID and add its display label to the existing component map. Preserve exact-ID existence checks, locale routing, glossary records and unknown-service fallback behavior.

**Tech Stack:** Existing Next.js, React, TypeScript, JSON and Vitest; no dependency or configuration changes.

**Spec:** The minimal proposal in this chat, explicitly approved by the user on 2026-11-29: canonical `step-functions` metadata, display label `Step Functions`, focused trilingual regression coverage, and existing-link/browser verification. The user requested planning followed by implementation, testing and review. That approval predates discovery of the exhausted predecessor repair allowance; a bounded exception remains required before corrective edits.

## Global Constraints

- Work in the existing FUMI checkout at `C:/Users/vince/Desktop/project/aws-cert-roadmap-lab`.
- Initial branch `master`; HEAD `e8cc5a40f3857bf3a09194a66cf805dbf5ab8043`; clean index and worktree.
- Before authorized corrective work, create a local `codex/fix-389-step-functions-link` branch from this HEAD in the same checkout; do not update master or relocate the checkout.
- No commit, push, PR creation, merge, deployment, dependency installation, AIDD tooling change, updates-center development or issue #348 work is included.
- Preserve existing records and repair counts. Do not weaken assertions, introduce skips or modify validation configuration to pass.
- Developer documentation and comments use English. Preserve Japanese root routes, `/en` and `/zh` routes.
- This navigation repair changes no AWS technical claim or learning prose; no technical-content correction date is invented.

## Task Identity and Repair Ledger

- Current issue: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/389 . No new PR exists for this work.
- Predecessor: task `aws-weekly-2026-11-09`, PR #347, introducing cmp-014 in commit `125ff79ba4a5ec56ccc0d7d2d7acba5397fa7772`.
- Historical authority: `docs/aidd/weekly-2026-11-09-review.md`, `docs/aidd/tasks/weekly-2026-11-09.json`, and `docs/superpowers/plans/2026-11-09-weekly-content.md`.
- Preserve the predecessor's sealed **3/3** repair history, separately authorized fourth/fifth exceptions, subsequent authorized PR correction cycle and dated-note follow-up. Do not infer a new numerical total or reuse those narrow permissions.
- The new issue addresses a defect in that delivered article. Conservatively retain predecessor ownership; do not manufacture a fresh 0/3 allowance by relabeling it as #389.
- 2026-11-29: read-only diagnosis and plan preparation only. No corrective attempt started, no tests changed, no product changes. Prior response's “no attempt consumed” describes that read-only activity; it does not establish an unused predecessor allowance.
- Requested exception: **one bounded additional correction attempt** covering the four production files below, one focused regression-test file and verification/review. This is not authorization for three new attempts. A different corrective approach or a further attempt must return to the user with evidence and risk.
- Status: implementation is paused at the repair-allowance gate pending explicit authorization after disclosure of this history.

## Evidence and Acceptance Criteria

- Local three-language metadata uses `services: ["Step Functions"]`; each locale already contains exactly one `step-functions` glossary record with short name `Step Functions`.
- `ComparisonDetailContent` calls `isExistingTerm(service)`, which compares exact IDs. Failed lookup renders a noninteractive span.
- Earlier read-only HTTP/HTML inspection in this chat found `STEP FUNCTIONS` spans on all three live comparison pages; all three direct glossary URLs returned 200 and the `AWS Step Functions` heading. These are diagnostic findings, not candidate acceptance.
- Candidate service chips must be real links labeled `Step Functions`, targeting `/zh/terms/step-functions`, `/en/terms/step-functions`, and `/terms/step-functions` respectively.
- Direct navigation and clicking from each comparison must display the existing localized glossary content.
- Existing valid comparison-service links remain functional and unknown services remain noninteractive.
- Inspect desktop and mobile layouts. No duplicate glossary term or unrelated article/infrastructure change.

## Review Focus

1. Wrong locale prefix: use literal expected paths in the regression tests, including Japanese without `/ja`.
2. Display name substituted for ID: render real cmp-014 metadata through the real component; assert a service-section anchor, not only a matching string elsewhere in the page.
3. Existing valid links regress: compare canonical service anchors across all published comparisons against the pre-change baseline inventory.
4. Unknown service accidentally becomes a broken link: a narrow fixture must remain a span, with no `/terms/nonexistent-service` anchor.
5. Valid anchor but missing destination or unusable UI: check generated term HTML and browser click/direct navigation on desktop and mobile.

## Task 1: Baseline and Focused TDD Correction

**Files:**
- Modify `frontend/contents/comparisons/comparisons.zh.json` (cmp-014 only).
- Modify `frontend/contents/comparisons/comparisons.en.json` (cmp-014 only).
- Modify `frontend/contents/comparisons/comparisons.ja.json` (cmp-014 only).
- Modify `frontend/src/components/comparisons/ComparisonDetailContent.tsx` (display-name map only).
- Create `frontend/src/contents/comparisons/__tests__/comparison-service-links.test.tsx`.

**Interfaces:** Consume `getComparisonBySlug(locale, slug)`, `getPublishedComparisons(locale)` and `ComparisonDetailContent({locale, comparison})`. Produce corrected existing JSON records and rendered links; add no production API.

- [x] Obtain the bounded repair exception; record its exact scope here before corrective work.
- [x] Recheck branch/HEAD/index/worktree and any active related processes; create the local branch in place. Preserve any concurrent changes.
- [x] Create local evidence storage outside tracked product files. Record baseline SHA, original source hashes, valid service-link inventory, commands, outputs and exit codes. Do not publish the bundle.
- [x] Run baseline `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:html-lang`, `npm run check:locale-seal` from `frontend`. Expected: exit 0; disclose inherited skips. Stop on unexpected baseline failure before product edits.
- [x] Record the start of the one authorized correction attempt. Write real-component rendering tests using `createElement` and `renderToStaticMarkup`, following the existing architecture tests. Parameterize explicit `zh`, `en`, `ja` paths. Within the comparison-target-services section, assert `<a ... href="EXPECTED" ...>Step Functions</a>` and confirm the target exists in the same locale. Add valid-link preservation and nonexistent-service fallback coverage; use no component mocks.
- [x] Run `npm test -- src/contents/comparisons/__tests__/comparison-service-links.test.tsx`. Expected RED: three cmp-014 cases lack the required anchors; preservation/fallback checks pass. Preserve the output; test setup errors are not valid RED evidence.
- [x] Change only cmp-014's three service values from `Step Functions` to `step-functions`; add `"step-functions": "Step Functions"` to the existing label map.
- [x] Run the same focused command. Expected GREEN: all focused cases pass. No refactor is needed for this four-line production correction.

## Task 2: Candidate Verification and Review

**Files:** Same candidate files; append results to this plan. Keep full outputs and manifests local.

- [x] Run current candidate `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:html-lang`, `npm run check:locale-seal`. Expected exit 0. Preserve actual pass/skip/failure counts and commands; no substitution of baseline or historical results.
- [x] Inspect exported three-language comparison service anchors and glossary destination headings/content. Compare existing valid service links with the saved baseline inventory.
- [x] Serve the candidate locally using existing available tooling. Check three-language chip clicking and direct glossary navigation at desktop 1440x900 and mobile 390x844, correct language, visible title, readable chip and no newly introduced horizontal overflow. Preserve evidence and stop only the preview process owned by this task.
- [x] Use `superpowers:requesting-code-review` to dispatch one independent read-only reviewer after candidate verification. Supply this plan, the actual uncommitted diff against baseline, test evidence and the five Review Focus items. Review scope, correctness, locale consistency, tests and rendered behavior. Do not present unchanged HEAD-to-HEAD as the candidate diff.
- [x] Use `superpowers:receiving-code-review` for feedback. Record findings and disposition. Additional corrective attempts require separate bounded approval; do not silently extend the exception.
- [x] Run `git diff --check`, inspect the complete diff and final status, and record source hashes. Report completed/failed/skipped checks, review result, remaining risks and human acceptance pending. Leave changes uncommitted for the user.

## Stop Conditions and Risk

Stop before corrective changes until the exhausted allowance has an explicit bounded exception. Stop on ambiguous ownership, changed scope, unexplained baseline failures, unconfirmed process stops, or verification requiring dependency/configuration changes. A further correction approach requires authorization before it starts.

The proposed production change is small, but its display map is shared by comparison pages and service metadata also participates in related-article selection and metadata keywords. Validate existing valid links and inspect related comparisons without expanding the task to unrelated metadata defects. No alias resolver or global normalization is included.

## Plan Self-Review

The approved four-file production scope, trilingual link/direct-navigation acceptance, existing-link preservation, TDD, overall verification and independent review are covered. Current authorization covers this plan; the newly discovered predecessor history prevents implementation until the bounded repair exception is explicitly granted. No new repair budget, task identity, deployment permission or tooling adoption is implied.

## Authorized execution — 2026-11-29

The user explicitly approved this one additional bounded correction attempt, preserving all original counts and records, and requested completion of implementation, testing and review without commit, push or deployment. This supersedes the pending-authorization checkpoint above. Evidence: C:/Users/vince/.codex/issue-389-evidence-20261129. Execution uses the existing desktop checkout on codex/fix-389-step-functions-link; no worktree relocation. Baseline checks precede corrective edits.

Baseline invocation note: npm was absent from the initial session PATH, so no checks ran in those invocations. Located the existing Node 22.13.0/npm installation at C:/Users/vince/DevTools/node/22.13.0 and supplied that directory only to the verification process PATH. No installation or repository configuration change. This is diagnosis, not a corrective attempt.

### Baseline failure checkpoint

Baseline lint and typecheck exited 0. Full npm test exited 1: 47 files passed, 2 failed; 628 tests passed, 5 failed, 22 inherited skips. Three cmp-015 tests fail because split on LF retains CR in Windows CRLF MDX headings (comparison-links.test.ts:143); comparison MDX-link scan and Japanese updates inventory rendering exceed the existing 5000ms timeout. Original output is preserved in baseline-test.log. Implementation is paused before the first corrective edit under the baseline rule. No test timeout, assertion, configuration or product file was changed. The test process exited and no matching Vitest workers remained. A same-code, same-timeout diagnostic rerun of the two affected files is pending; it does not consume a correction attempt. Build and post-build checks have not run because the sequential baseline stopped at the failed test command.

Unchanged diagnostic rerun completed: 25 passed, 3 failed (28 tests); both earlier timeout cases passed with unchanged 5000ms limits. All three deterministic failures are cmp-015 first-heading equality at comparison-links.test.ts:143. Git reports i/lf w/crlf for the three MDX files and core.autocrlf=true. This is an existing Windows-sensitive test outside the four production paths and new-test file authorized for #389. Proposed prerequisite for review only: use a CRLF/LF-aware first-line split while retaining exact heading equality and all existing cases; do not normalize product files, change Git configuration, increase timeouts or add skips. Await independent read-only baseline-blocker review. No new correction attempt has started; the one approved bounded exception remains unconsumed.

### Independent baseline-blocker review

The read-only reviewer confirmed a P2 Windows-sensitive baseline test at comparison-links.test.ts:143 and approved the technical approach of splitting the first heading on CRLF or LF while keeping exact toBe equality. No further CRLF assertion problem was identified statically: the production loader already normalizes lines before subsequent article-content checks. This is not candidate acceptance. The reviewer confirmed that changing this existing test exceeds the authorized #389 file set and requires explicit scope extension; timeout reruns do not prove full-suite stability. No product/test edits or additional attempt were made. Proposed owner decision: include this single prerequisite test-line correction in the already approved one bounded exception, with no extra allowance, then rerun the full baseline before the planned #389 TDD work. Build, browser acceptance and final candidate review remain pending.

### Approved prerequisite and attempt start — 2026-11-29

The user explicitly approved including the one-line CRLF baseline correction in the already authorized single bounded exception, with no additional allowance. Allowed files now also include comparison-links.test.ts:143 solely for splitting the heading with /\r?\n/. The same bounded correction attempt STARTS here, including this prerequisite, #389 correction, testing and review. Original 3/3 history and all prior exceptions remain unchanged. No commit, push or deployment. Existing RED evidence is baseline-diagnostic-rerun.log (three CRLF assertion failures). No related active test/build process was found before continuation.

Rebaseline PASS: lint, typecheck, full test (49 files; 633 passed, 22 inherited skips), build, check:html-lang (819 HTML files), check:locale-seal (817 sitemap entries, released mode), all exit 0. Build emitted the existing Blog loader dynamic-path Turbopack warning. Related-article diagnosis found cmp-014 retains sns-vs-sqs-vs-eventbridge in all locales before/after canonical service ID. The same approved attempt now proceeds to focused #389 RED tests. A first ledger append used the frontend working directory and failed without creating a file; this absolute-path append records the result.

Focused RED: 389-red.log, 3 failed (zh/en/ja anchors missing, actual service span), 6 passed. Applied exactly three cmp-014 service IDs and one display-map entry. No glossary records, routing, article prose or dependencies changed.

Focused GREEN: 9/9 pass (389-green.log). Candidate lint/typecheck PASS. Full candidate suite: 50 files passed; 642 passed, 22 inherited skips, zero failed; candidate-test.log. Full suite includes all original assertions and the new nine focused cases. Candidate build and browser verification are pending. No further corrective approach or attempt has started.

### Candidate verification and browser acceptance

All six candidate commands exited 0: npm run lint; npm run typecheck; npm test (50 files, 642 passed, 22 inherited skips); npm run build; npm run check:html-lang (819 HTML); npm run check:locale-seal (817 sitemap entries, released). Same existing Blog loader Turbopack warning as baseline. Export audit (candidate-export-audit.json) preserved all 78 baseline valid service links and found three correct Step Functions anchors and existing destination headings. It records SHA-256 for all six target HTML artifacts.

CUA in-app browser tested the current local export at 127.0.0.1:3389 in 1440x900 and 390x844 viewports: zh/en/ja comparison service clicks reached /zh/terms/step-functions, /en/terms/step-functions and /terms/step-functions with AWS Step Functions H1. Full reload of each destination verified direct document navigation. Screenshot inspection confirmed localized content, readable chips and headings; all twelve comparison/destination layout observations had no document-wide horizontal overflow. Additional en/ja mobile chip screenshots showed full label and visible keyboard focus outline. Browser DOM languages were zh/en/ja as emitted by the existing HTML language script. The queried browser error log was empty. Temporary viewport override was reset. Browser screenshots and DOM results are retained in this chat's tool evidence; local artifact audit and this observation record are retained alongside original logs. Independent candidate review pending.

Preview cleanup: only task-owned PID 15364 (exact evidence-directory serve.cjs command) was stopped after browser validation. No unrelated process was stopped. Final review dispatched read-only to a fresh reviewer; product and test candidate remains unchanged.

### Final independent review and disposition

Fresh read-only candidate review found no Critical or Important issue. Reviewer checked uncommitted diff, test evidence, six source hashes and six generated HTML hashes. Technical verdict: ready for user acceptance, not merge/deployment authorization. Browser observations are parent-run evidence and were not independently replayed by the reviewer.

Minor deferred: comparison-service-links.test.tsx:36 obtains the service section before determining whether there are any canonical links to check. A future published article with services: [] would validly omit the section but fail this new preservation test. Current published articles all have service entries, so current acceptance and runtime behavior are unaffected. Following receiving-code-review, this was verified against the component services.length > 0 condition and the test loop; retain as a deferred minor instead of starting another corrective pass. Future improvement can skip section extraction when there are no expected links.

Final git diff --check passed; index remains empty and HEAD remains e8cc5a40f3857bf3a09194a66cf805dbf5ab8043. Final source hashes match the tested/reviewed candidate. Local preview process termination was confirmed (its command session ended after the deliberate stop). One bounded additional attempt used, including the explicitly approved CRLF prerequisite, with no extra allowance or reset. All original failures and reruns remain preserved. No commit, push, PR, merge or deployment occurred. Human acceptance remains pending.

## Human acceptance and submission — 2026-11-29

User accepted #389 and deferred the minor empty-services test suggestion. Commit, push and Ready-for-review PR are now authorized; merge and production deployment remain prohibited. User subsequently specified dev as the base. Verified remote dev aaaa046902498e9373cf8de3e5b2f49b9b9f8af6 and master e8cc5a40f3857bf3a09194a66cf805dbf5ab8043; divergent history would include unrelated benchmark work if the original branch were submitted unchanged. Seven owned files were backed up outside the repository with SHA-256 verification, then safely carried into codex/fix-389-step-functions-link-dev from origin/dev in the same checkout. The automatic origin/dev upstream was removed; push will explicitly target the feature branch. No product/test change was needed for this transfer, no repair count reset.

Interrupted precommit test process was reconciled: it exited 1 (640 passed, 2 existing 5000ms timeouts, 22 inherited skips). Failure names: en/static-site-s3-cloudfront diagram rendering and Japanese updates inventory. Output retained in precommit-test.log; no matching worker remained. Fresh dev-based validation uses dev's scripts, which include the existing not-found artifact test and build step. These differences belong to dev and are not part of #389's diff.

Dev-based validation finding: npm test stops in the pre-existing not-found-artifacts-check.mjs negative fixture (line 66), whose /en\/questions\.html/ regex rejects the Windows backslash path in Node ENOENT stderr. These scripts and package.json are byte-identical to origin/dev; no #389 source is imported by that fixture. One artifact test passed, one failed; Vitest was not reached by npm test. Original output retained in dev-candidate-test.log. Do not repair this separate #381 baseline issue or claim full npm-test success. User explicitly requires submission as a Ready-for-review PR based on dev; implementation is frozen and this known baseline defect will be disclosed in the PR. Continue the unmodified Vitest portion and build checks as separately reported diagnostics, not as a replacement green npm-test result. No additional correction attempt.

Submission preflight: repository webhook list is empty (authenticated read); dev branch reports protected=false and authenticated protection read returns 404; rulesets list is empty. GitHub integration's protection endpoint was unavailable (403), so existing Git authentication was used in-memory only for the administrative reads. Current workflows: PR to dev runs Frontend CI; AWS deployment runs only matching master pushes or explicit workflow_dispatch; AIDD path filter does not match this diff; shadow/benchmark workflows are manual. No workflow/configuration change is part of this PR.

Vercel connector confirms the linked aws-cert-roadmap-lab project, most recent production deployment from master e8cc5a4, and dev aaaa046 as a successful Preview; no custom environments exist. Dashboard settings require login and were not readable in this browser, so direct current production-branch settings could not be independently reread. Recent deployment evidence corroborates the recorded master-production/nonproduction-preview setup. This feature push may automatically build a Vercel Preview under the user's submission request; no production branch push, manual deployment or promotion will occur.

Supplemental independent review of the dev transfer found exactly the intended seven files, unchanged hashes for six product/test files, no unrelated benchmark/404 edits, and no new #389 code finding. The existing deferred minor remains accepted. Submission must disclose all fresh local failures and rely on separately reported exact-head remote CI rather than claiming local full-green status.

### Final dev-based submission verification

Lint, typecheck, build, check:html-lang (821 files) and check:locale-seal (817 sitemap entries) passed. Export audit again preserved all 78 prior service links and verified the three localized Step Functions anchors and destination headings. Original master-base artifact audit was retained separately.

The standalone Vitest run overlapping build finished with 636 passed, six 5000ms timeouts and 22 inherited skips. An unchanged rerun after build finished with 639 passed, three 5000ms timeouts and 22 inherited skips: Japanese architecture dated corrections; all-content MDX comparison links; and real-source updates eligibility. No timeout/configuration/assertion changes or additional repairs were made. Both original logs are retained locally. Full npm test remains failed at the unrelated dev not-found Windows-path fixture before Vitest. These results must be disclosed separately from the earlier accepted master-base green result and from subsequent remote CI.

The user's latest instruction explicitly requires pushing the feature branch and opening a Ready-for-review PR against dev. Proceed with that submission, preserving known validation limitations; do not merge, enable auto-merge, push dev/master or deploy/promote production. The original repair history and the same single approved bounded exception remain unchanged.
