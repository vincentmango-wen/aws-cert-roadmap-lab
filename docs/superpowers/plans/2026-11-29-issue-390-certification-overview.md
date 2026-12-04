# Issue #390 Certification Overview Implementation Plan

> Execution skill: superpowers:executing-plans. Use test-driven-development, systematic-debugging, verification-before-completion, requesting-code-review, and receiving-code-review at their applicable stages. User instructions prohibit commit, push, PR creation, merge, and deployment.

## Contract and authorization

- Goal: add a browsable trilingual AWS certification overview with short in-page guides, accurate exam-version status, official sources, and available local resources.
- Spec: the owner-approved information architecture, AI Practitioner trilingual sample, and interactive mock in this conversation. Mock source remains outside the repository at `C:/Users/vince/.codex/visualizations/2026/11/29/01a2272d-3236-7642-b533-4c8da691ac65/aws-certifications-mock.html`.
- The owner approved the implementation plan and authorized local implementation on 2026-11-29, after checking the base and branch arrangement. Preserve MLA unresolved-source notices.
- Architecture: shared certification facts and version/source records, equivalent ja/en/zh copy, shared presentation, and three thin static route wrappers. Use existing SEO helpers and locale behavior.
- Stack: existing Next.js, React, TypeScript, Tailwind, and Vitest. No additional packages or validation platform.
- Workspace: FUMI, `C:/Users/vince/Desktop/project/aws-cert-roadmap-lab`.
- Related issue: #390. No implementation PR exists or is authorized.
- Predecessors: approved design, sample, source audit, and mock in this conversation. #369 supplies existing AIF practice resources; it does not authorize new questions. #389 / PR #393 is an independent glossary-link task. #348 and updates-center development remain excluded.
- Scope is independent of #389 because it adds a certification selection guide, not glossary-link repairs. Existing tasks retain their repair histories.

## Base and branch decision

- Initial branch: `codex/fix-389-step-functions-link-dev`, HEAD `3b31cc6f6530a119fd5276e5405947e65829869f`. Index and tracked/untracked status were clean.
- GitHub inspection: PR #393 remains open against `dev`; its source is the initial branch. Remote `dev` and locally available `origin/dev` both identify `aaaa046902498e9373cf8de3e5b2f49b9b9f8af6`.
- Created local branch `codex/390-certification-overview` from that exact dev commit, in the requested desktop checkout. The #389 branch and master refs were not moved. No worktree, cherry-pick, merge, fetch, or push was performed.
- Ruling: use the clean dev base rather than stack #390 on the unmerged #389 commit. This avoids including independent changes. Cost: inherited dev baseline failures must be resolved under an explicitly authorized baseline procedure before feature implementation.

## Scope and acceptance

- Routes: `/certifications`, `/en/certifications`, `/zh/certifications`; Japanese retains unprefixed URLs.
- Sections: introduction and verification status; goal-based starting points; grouped summaries and in-page index; expanded short guides; exam-status explanation; return to the existing roadmap.
- Groups: Business, Foundational, Associate, Professional, Specialty. Current reviewed inventory has 13 stable certification IDs; exam versions are not separate certifications.
- Each guide: official name/category, audience, coverage, suggested background, exam codes/status, official overview and version-specific guide, available local resources, verification date.
- Retain the approved AIF sample equivalently in all three locales. Other guides must include all fixed fields even where the mock abbreviated them.
- Preserve existing CLF-to-SAA roadmap content and add same-language overview links only. Do not redesign global navigation.
- Separate exam availability from local resource support. Link only actual same-language resources; do not imply full preparation coverage.
- Share stable certification anchors across locales. Preserve valid anchors during language switching on certification overview routes only; invalid anchors resolve to the target overview. Keep existing behavior elsewhere.
- Correct self-canonical, reciprocal ja/en/zh-Hant hreflang, x-default, sitemap and existing locale-seal behavior. Never change the publication flag to pass a test.
- Responsive desktop/390px/320px layouts, wrapping names, keyboard operation, visible focus and unobscured anchor headings.
- Exclusions: new questions, detail routes per certification, search/filter system, site redesign, updates-center, tooling replacement, deployment settings, scheduled monitoring.

## Planned files and interfaces

Paths below are relative to the repository root.

- `frontend/src/contents/certifications/`: types, shared certification/version/source facts, localized copy, data tests.
- `frontend/src/components/certifications/`: overview, summary and guide presentation.
- `frontend/src/app/(site)/certifications/page.tsx`, `frontend/src/app/(site)/en/certifications/page.tsx`, `frontend/src/app/(site)/zh/certifications/page.tsx`: route wrappers.
- Existing three localized roadmap pages: overview entry links.
- `frontend/src/components/i18n/LanguageSwitcher.tsx`: overview-only anchor preservation, with regression coverage.
- `frontend/src/app/sitemap.ts`: overview route registration.
- `frontend/src/app/__tests__/certifications.test.tsx`: integrated routes, links, markup and metadata behavior.

Interfaces:

```ts
getCertificationGuides(locale: Locale): readonly CertificationGuide[]
createCertificationHref(locale: Locale, hash?: string): string
certificationsMetadata(locale: Locale): Metadata
CertificationsPage({ locale }: { locale: Locale }): ReactElement
```

Certification identity, exam-version facts, localized prose and local resources are separate concerns. Source records retain URL, applicability, checked date, and unresolved discrepancies. An announced date must not silently become confirmed availability through wall-clock comparison.

## Task sequence

### A. Baseline and contract

- [x] Verify computer, path, branch, HEAD, index and untracked files.
- [x] Inspect remote dev and #389 PR relationship; choose and create the independent local branch.
- [x] Preserve the owner-approved contract, original repair history and baseline findings.
- [x] Establish a passing baseline before production implementation. The owner-authorized prerequisite transfer and serial test invocation passed; see the execution record.

### B. Certification data and evidence

- [x] Recheck all official sources at execution time; record original outputs locally and concise provenance in source records.
- [x] Write and observe failing tests for unique certification identity, matching three-locale coverage, version-specific official links, unresolved MLA state and actual local resource destinations.
- [x] Implement the minimum data contracts and source-backed inventory.
- [x] Run focused tests to green. Do not change expected inventory silently if official catalog scope changes.

### C. Trilingual content

- [x] Complete all fixed guide fields, beginning with the approved AI Practitioner sample.
- [x] Check Traditional Chinese, Japanese and English for equivalent facts, caveats and scope.
- [x] Verify local links against actual published resources and official guide links against the intended exam version.
- [x] Keep audit discussion internal except reader-relevant source uncertainty, which remains visible.

### D. Pages and components

- [x] Write and observe failing render/route tests for all three pages, complete guide inventory, summary-to-guide anchors and the AIF resource link.
- [x] Implement shared page presentation and thin route wrappers following the approved mock and existing site chrome.
- [x] Run focused tests to green; refactor only with green tests.

### E. Navigation and SEO

- [x] Write and observe failing tests for localized roadmap entry links, valid/invalid certification anchor switching, and unchanged behavior on unrelated routes.
- [x] Implement overview-only anchor handling using the existing switcher, not a second global switcher.
- [x] Write and observe failing metadata/sitemap tests; implement route registration with existing SEO helpers.
- [x] Test both locale publication states through isolated tests without changing production flags; verify canonical URLs exclude hashes.

### F. Acceptance and review

- [x] From `frontend`, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:html-lang`, `npm run check:locale-seal` on the final candidate. Record commands, runtimes, results, skips and limitations.
- [x] Inspect ja/en/zh at desktop, 390px and 320px, including keyboard navigation, focus, anchor visibility and real language switching.
- [x] Check official link destinations, translation equivalence, scope and existing roadmap/Blog regressions.
- [x] Request a fresh whole-change review including uncommitted/untracked files; review-only delegation is required by the execution skill. Do not rely on a HEAD-only diff because the user prohibited commits.
- [x] Classify findings before any corrections. Use TDD and the same repair ledger for authorized fixes. User acceptance remains pending.

## Review focus

1. Registration versus delivery dates: a future exam must not appear currently available (Task B/E).
2. Language-limited retirement versus certification retirement: preserve applicable language conditions in all locales (Task B/C).
3. Missing local resources: no invented routes, translation fallbacks or full-preparation claims (Task B/C/D).
4. Hashes and global switcher regressions: preserve only supported overview anchors; unrelated navigation stays unchanged (Task E).
5. MLA source conflict: no hidden promotion of announced dates or deletion of the unresolved notice (Task B/C).

## MLA handling

Checked sources in the design phase on 2026-11-29:

- Official overview: https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/
- Official MLA-C02 guide: https://docs.aws.amazon.com/aws-certification/latest/machine-learning-engineer-associate-02/machine-learning-engineer-associate-02.html
- Official update: https://aws.amazon.com/blogs/training-and-certification/september-2026-new-offerings/

The guide identifies MLA-C02; the overview table prints ME1-C02. Use MLA-C02 attributed to the guide and visibly retain the disagreement; do not assert that ME1-C02 is definitively a typo. The official blog announces GA on 2027-01-14 while the overview still says TBD. Retain the announcement as an attributed date, not a resolved fact. Current English beta and the continuing Japanese/Korean/Simplified Chinese MLA-C01 availability must remain separate from the discontinued English MLA-C01 version.

Recheck before implementation and final review. Do not silently remove the notice, auto-promote status on a date boundary, or schedule monitoring. If sources later converge, preserve prior evidence and update all locales and tests. After publication, substantive corrections require actual dated trilingual correction notes.

## Repair ledger

- Allowance: one #390 task, three repair attempts total; no reset on branch, phase or PR changes.
- Attempt 1/3 (already used): the mock correction preserved the selected certification anchor through language switching and reapplied presentation settings. VM interaction checks passed in all three languages. The owner accepted counting this in the approved implementation plan.
- Current stage: correction attempt 3/3 completed and verified on current dev; no ordinary attempts remain. Attempt 2 repaired the obsolete MLA-C01 source link; attempt 3 refreshed the verified DVA status on 2026-12-02. Original prerequisite histories remain unchanged; see the dated execution records.
- Baseline ownership: the CRLF assertion amendment is already part of independent #389 / PR #393 history. The 404 negative-fixture failure belongs to the inherited #381 artifact harness. Do not silently move either correction into #390 or reset its historical count.

## Execution record: baseline gate

- Initial shell exposed bundled Node 24.22.3 but no npm on PATH. A direct `npm test` invocation failed to resolve npm; this is a command-environment failure, not a test result.
- Located the existing installation `C:/Users/vince/DevTools/node/22.13.0` (npm 10.9.2), matching frontend CI. Only the command process PATH was adjusted; no tools were installed or configuration changed.
- Bundled Node 24 diagnostic: `node --test scripts/__tests__/not-found-artifacts-check.mjs` passed 2/2. This does not establish a passing Node 22 baseline.
- Bundled Node 24 diagnostic: `node node_modules/vitest/vitest.mjs run` failed: 627 passed, 6 failed, 22 inherited skips (49 files: 46 passed, 3 failed). Three failures are CRLF heading assertions for ja/en/zh in `comparison-links.test.ts:143`; the other three are existing 5000ms timeouts in all-content MDX links, real-source update eligibility, and Japanese update route rendering. These are diagnostic observations, not #390 regressions.
- Required Node 22.13.0 / npm 10.9.2: `npm.cmd test` failed before Vitest, 1 passed / 1 failed. The negative test `missing exported destinations stop the build before replacing the fallback` matches only `en/questions.html`; Windows ENOENT contains `en\\questions.html`. The intended missing-file failure occurs, but the test's path assertion rejects it.
- The #389 commit changes the comparison heading split from `split("\n")` to `split(/\r?\n/)`; this amendment is not in the selected dev base. No amendment was copied.
- The sequential Node 22 evidence rerun completed: unmodified `npm test` exited 1 with the same negative-fixture path assertion failure (1 passed / 1 failed). Standalone Vitest exited 1: 630 passed, 3 CRLF heading assertions failed, 22 inherited skips (49 files: 48 passed, 1 failed). The earlier Node 24 timeouts did not reproduce. Standalone Vitest is diagnosis, not a replacement for `npm test`.
- Original rerun output is retained locally in ignored `tmp/issue-390/baseline-npm-test-node22.log` and `tmp/issue-390/baseline-vitest-node22.log`. Both processes completed; no interrupted test process remains pending from this run.
- Feature implementation is paused at the baseline gate. No lint/typecheck/build/HTML-language/locale-seal acceptance claim is made.

## Stopping and handoff

AGENTS.md requires: "Baseline failures pause feature implementation. Repair only within the approved scope and remaining allowance." It also requires the applicable baseline procedure for verifier/assertion changes. Obtain an explicit decision about the inherited prerequisite repairs and their original task ownership before corrective edits. Do not hide failures using skips, larger timeouts, a different platform, or weaker assertions.

Ruling: retain the desktop checkout and use the owner-authorized local branch. Do not run skill steps that create commits, remove evidence, or presume committed history; the user's no-commit instruction and project evidence-retention rules take precedence. Cost: work and evidence remain local and need manual inclusion in a future authorized submission.

No commit, push, PR, merge, deployment or production workflow dispatch is authorized. MLA notices remain a binding requirement when implementation resumes.

## Prerequisite ownership reconciliation — 2026-11-29

The owner authorized addressing baseline blockers under their original task histories, confirming allowances and approach first, and resuming #390 only after a passing baseline. No commit, push, PR or deployment is authorized.

Fresh preflight: FUMI, the requested desktop checkout, branch `codex/390-certification-overview`, HEAD `aaaa046902498e9373cf8de3e5b2f49b9b9f8af6`; empty index, this untracked plan is the only working-tree change. No source/test correction started.

New evidence supersedes the earlier incomplete attribution of the 404 blocker solely to #381:

- The negative fixture originated in #381 / PR #384, commit `9c743efddbc0134743e96ef417b257cc57c1bdbb`. The original local #381 ledger records attempts 1/3 (prototype) and 2/3 (supplemental Location coverage). Later integration accounting is not established by that local ledger; do not assume one unused attempt.
- Both exact portability fixes already exist in #375 / PR #387, commit `efa616249b0099266c1b17388de16489798b0035`, retained at reviewed head `20f9e0d59e324d88d1d1365c6b161554627a6e37`. Its external `implementation-20261128/ledger.md` explicitly counted both in attempt 1/3. Its final history is 3/3, with no remaining ordinary repair allowance. Preserve that recorded accounting without retroactively transferring it to #381.
- The identical CRLF correction also exists in #389 / PR #393 head `3b31cc6f6530a119fd5276e5405947e65829869f`. Its single bounded additional attempt is already used; the predecessor's 3/3 and earlier exceptions remain unchanged. It is not fresh authorization for another correction.
- #390 remains 1/3 used, two remaining; prerequisite history is not reset by this branch or taken from #390.
- PR #387 remains open and unmerged. The owner's exact-head review approves a future dev merge but holds it until the separate #385 release completes and requires leaving that PR branch unchanged. This task will not perform that merge or modify the PR branch. PR #393 is also unmerged.

Evidence: `C:/Users/vince/Documents/Codex/aws-cert-roadmap-lab/issue-375/implementation-20261128/ledger.md`; `C:/Users/vince/Documents/Codex/aws-cert-roadmap-lab/issue-381/local-prototype-20261127-01/progress.md`; #389's committed implementation plan; GitHub PR #387 owner comment `7250386439` and PR #393. Original evidence and records remain untouched.

### Concrete proposed prerequisite transfer (pending accounting decision)

Copy only these existing hunks, unchanged, into the current local branch as uncommitted prerequisite changes:

1. `frontend/scripts/__tests__/not-found-artifacts-check.mjs:66`: `/en\/questions\.html/` becomes `/en[\\/]+questions\.html/`, exactly as recorded in #375. Preserve child-process failure and unchanged fallback assertions.
2. `frontend/src/contents/comparisons/__tests__/comparison-links.test.ts:143`: `split("\n")` becomes `split(/\r?\n/)`, exactly as recorded in #375 and #389. Preserve exact first-heading equality and all three locales.

Do not transplant either full feature commit, alter Git refs, import updates-center work, change timeouts/worker configuration, remove assertions, or add skips. Review exact source provenance and unchanged assertion semantics; retain the previous RED logs, run focused checks, then all six standard frontend commands sequentially on Node 22.13.0. A new failure requiring a different correction stops for diagnosis and allowance review. Only a passing baseline permits #390 TDD implementation, with the MLA notice retained.

The remaining decision is whether to record this exact-hunk transfer as reuse of already completed prerequisite repairs, preserving all existing counters, rather than starting or renumbering a repair under another task. AGENTS.md requires explicit owner decisions for active-task accounting transitions and forbids silent retroactive splitting/renumbering. No such transition is inferred from the general instruction to address original-task baseline issues. No code/test changes or new repair attempts have been made during this reconciliation.

### Owner decision and transfer — 2026-11-29

The owner explicitly approved copying these two existing lines unchanged, recording reuse of completed prerequisite repairs, preserving original counts without a new allowance. Applied only the two specified hunks in the current desktop branch. All previous histories remain intact; #390 remains 1/3. Baseline validation uses all six unchanged package scripts on Node 22.13.0, sequentially, with original outputs retained locally. No commit, push, PR or deployment is permitted. Resume #390 only after the baseline gate passes; retain MLA uncertainty.

Baseline lint and typecheck passed. The first full default-parallel test run passed both Node artifact tests and 631 Vitest tests, with 22 inherited skips and two 5000ms timeouts: Japanese architecture dated corrections and English static-site-s3-cloudfront rendering. Both transplanted assertions passed. An unchanged rerun is retained separately; it exposed a Japanese updates-route timeout instead. No source, assertions, timeout, skip, configuration or package script changed in response.

Ruling: after the unchanged rerun finishes, use the original #375 diagnostic invocation `npm test -- --maxWorkers=1` on FUMI to run every test with unchanged assertions and timeout, then run the remaining baseline commands sequentially. This adjusts process scheduling for this invocation only, not the verifier or CI configuration; it consumes no repair attempt. Cost: a passing serial baseline will not prove default-parallel stability, which remains explicitly unverified/failed. No feature implementation starts before all six checks pass with the actual invocation disclosed.

### Baseline passed and initial implementation — 2026-11-29

All six baseline checks completed successfully on Node 22.13.0: lint, typecheck, `npm test -- --maxWorkers=1` (2 Node tests; 633 Vitest passed, 22 inherited skips), build (822 generated routes), HTML language (821 files), locale seal (817 sitemap entries). Original logs are `tmp/issue-390/transferred-baseline-*.log`; the two default-parallel failures remain recorded. All baseline processes completed before feature edits.

Initial #390 implementation: data RED 6 assertion failures for missing implementation, then GREEN 6/6; route/navigation/SEO RED 6 assertion failures, then combined GREEN 12/12. Evidence: data-red/green.log and routes-red/green.log. Shared facts and localized copy were extracted from the owner-approved mock; audience/background fields were completed against official guides. The shared server page, thin routes, roadmap links, small client-safe anchor inventory and existing SEO helpers implement the approved scope. Lint and typecheck both passed for this initial candidate. Full candidate testing/build is in progress. No corrective approach or additional repair attempt has begun.

Source recheck found one pending candidate defect: the MLA-C01 HTML guide linked by the official overview also returns 404. AWS's official PDF at `https://d1.awsstatic.com/training-and-certification/docs-machine-learning-engineer-associate/AWS-Certified-Machine-Learning-Engineer-Associate_Exam-Guide.pdf` is reachable and identifies MLA-C01. Preserve this failure and replace the candidate's obsolete guide link in the consolidated correction pass after review. MLA code/date uncertainty remains unchanged. This does not authorize a material design change or weaken source verification.

Source collection: Node fetch could not connect; retained its failures without changing TLS trust or installing tools. Native PowerShell HTTPS succeeded with the existing system configuration, so original public HTML responses and a SHA-256/applicability manifest are being saved under ignored `tmp/issue-390/sources/`. Web-tool evidence for the 404 and PDF is also retained. This is read-only source diagnosis, not a product/harness correction.

### Correction attempt 2/3 — 2026-11-29

Initial candidate verification completed: lint/typecheck passed; `npm test -- --maxWorkers=1` passed 2 Node tests and 645 Vitest tests with 22 inherited skips; build generated 825 routes; HTML-language check passed 824 files; locale seal passed 820 sitemap entries. Logs: `tmp/issue-390/candidate-*.log`. Default-parallel stability remains unproven.

Attempt 2 begins with a regression assertion for the verified MLA-C01 PDF destination, followed by replacing the obsolete HTML link and identifying the PDF format in its visible link label. Preserve all three unresolved-source notices and existing exam-version facts. This is a #390 source-link correction, not another prerequisite allowance. Attempt 1 remains recorded; one ordinary attempt remains after this correction starts. The independent reviewer has confirmed the same 404 and found no other substantive source discrepancy so far.

Browser checks inspected all three locales at desktop, 390px and 320px; long names wrap, no horizontal overflow was observed, AIF headings settle around 110px below the viewport top, and keyboard focus has a visible 3px outline. Actual language switching preserves valid AIF anchors and drops an invalid anchor. The Traditional Chinese AIF practice link reaches its real localized page.

Existing limitation found during browser inspection: client-side locale navigation can retain/reset the root `html` language to Japanese because the unchanged root layout hard-codes `lang="ja"`; the existing build script corrects static export files only. Direct loads of all three exported pages have the correct language. Review confirmed this behavior predates #390 and also uses the pre-existing Next Link switcher. Do not expand this feature into a global locale-layout repair or claim that live-navigation HTML language is fixed.

Attempt 2 correction: the new exact MLA-C01 PDF assertion failed in all three locales (3 failed, 3 passed); after changing only the shared source destination and PDF label, all 12 focused tests passed. The official PDF was saved with HTTP 200, MLA-C01 Version 1.0 applicability and SHA-256 in `tmp/issue-390/sources/mla-c01-pdf-manifest.json`. The old HTML 404 evidence remains intact. The independent reviewer rechecked the correction and closed the sole Important finding, reporting no remaining Critical, Important or Minor findings. Review evidence and executor rulings are in `tmp/issue-390/review.md`; browser observations are in `tmp/issue-390/browser-verification.md`.

Final candidate so far: lint and typecheck passed; unchanged full `npm test -- --maxWorkers=1` passed 2 Node tests and 645 Vitest tests, with 22 inherited skips (52 suites). Final build and output checks remain in progress. No additional repair attempt has started.

### Final verification and local handoff — 2026-11-29

All six final checks passed on Node 22.13.0 / npm 10.9.2, sequentially:

| Command | Exit | Elapsed | Result |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 28.65s | No errors |
| `npm run typecheck` | 0 | 26.13s | No errors |
| `npm test -- --maxWorkers=1` | 0 | 163.27s | 2 Node tests; 645 Vitest passed, 22 inherited skips, 52 suites |
| `npm run build` | 0 | 313.90s | 825 static routes; existing Blog dynamic-path Turbopack warning retained |
| `npm run check:html-lang` | 0 | 9.98s | 824 HTML files |
| `npm run check:locale-seal` | 0 | 4.80s | 820 sitemap entries, released mode |

Original final outputs and command timings: `tmp/issue-390/final-*.log`. No tests/assertions/skips/timeouts or package configuration were weakened. Default-parallel baseline timeouts remain disclosed; serial passing does not establish parallel stability.

Final browser recheck: reloaded rebuilt output, verified exact MLA-C01 PDF href and PDF label in ja/en/zh, preserved ME1-C02 and announced-date uncertainty, checked the changed link's 320px context, and restored normal viewport. Full earlier desktop/390px/320px and navigation observations remain applicable because the correction only changed the source destination and link label. Independent review has no unresolved findings. Existing live-navigation html-language limitation remains outside this feature, as explained above.

All test/build sessions completed. A loopback-only static preview remains available for owner review at `http://127.0.0.1:4390/zh/certifications` (local script `tmp/issue-390/preview.cjs`, exec session 66750). No public exposure or deployment occurred.

Final state: `codex/390-certification-overview`, HEAD remains `aaaa046902498e9373cf8de3e5b2f49b9b9f8af6`; index empty. Work remains uncommitted. The two prerequisite lines are unchanged transfers with original counting preserved. #390 is 2/3 used, one remaining. No commit, push, PR, merge or deployment was performed; user acceptance remains pending.

## Current-dev integration authorization — 2026-12-02

The owner authorized an independent worktree from the latest remote dev, transfer of only #390, renewed verification, and a scoped commit/push/Ready-for-review PR targeting dev. This supersedes the earlier no-commit/no-push/no-PR restriction for #390 only. Merge, deployment, AWS operations and changes to #396 remain unauthorized. Reuse the approved design and prior review; preserve the original checkout and unrelated untracked documents.

Remote dev was fetched and pinned to `9f0d951f6e14daa51ef836f33e07accbc0efe7d5`. Native managed worktree: `C:/Users/vince/.codex/worktrees/issue-390-dev-integration/aws-cert-roadmap-lab`, branch `codex/390-certification-overview-dev`. Original checkout remains on aaaa046 with its changes intact. Both prerequisite test fixes already match dev and are excluded. Five tracked #390 changes and fifteen explicitly listed new files transferred without conflict or hash mismatch. No WAF/SQS, release-setting, package or unrelated document changes were transferred.

CI runtime Node 22.13.0/npm 10.9.2, locked npm ci succeeded without lockfile changes. Before transfer, default npm test passed 2 Node tests and 703 Vitest tests but timed out in one existing publication CLI fixture (5000ms); 22 inherited skips. Unchanged serial supplemental invocation passed all 704 Vitest tests (57 suites) and both Node tests. This is local evidence, not GitHub CI success. Transferred #390 focused tests passed 12/12 before correction.

### Correction attempt 3/3 begins — source refresh, 2026-12-02

All 31 official source destinations were fetched successfully and preserved with applicability, date and hashes outside the repository. DVA-C03 delivery is now active: the official version comparison explicitly states DVA-C02 use until 2026-11-30 and DVA-C03 use beginning 2026-12-01. Refresh the current code/status, retain retired C02 history and source, update equivalent trilingual notes and source-check dates, and add a failing assertion before production edits. The independent reviewer confirms this is a factual refresh under the approved design, not a redesign. MLA overview still prints ME1-C02 and TBD, while its guide says MLA-C02 and the blog announces 2027-01-14; keep all three unresolved notices. The verified MLA-C01 PDF remains available.

This consumes the final ordinary #390 correction attempt; 3/3 used, no reset or new allowance. Do not start a different correction approach without explicit bounded authorization. Old task histories remain unchanged.

Ruling: original evidence and worktree are preserved despite generic skill cleanup recommendations. Native worktree isolation follows current owner authorization. No acceptance tests or harness settings are weakened.

Review minor deferred: externally supplied `#starting-points` and `#short-guides` chapter anchors are not in the language-switch allowlist; switching locale drops them. All clickable certification/index anchors remain supported. Do not expand the final correction pass for this low-impact improvement.

Evidence directory: `C:/Users/vince/Documents/Codex/aws-cert-roadmap-lab/issue-390/integration-20261202`. Original 2026-11-29 review/verification evidence remains in the original checkout's ignored tmp directory. Integration ledger preserves source manifest, preflight, test outputs and scope checks.

### Integration results and submission boundary — 2026-12-02

The DVA regression was observed RED (3 failed, 3 passed), then GREEN (12/12 focused tests). Final checks on the integrated candidate:

| Command | Exit | Elapsed | Result |
| --- | --- | --- | --- |
| `npm run lint` | 0 | 41.23s | Passed |
| `npm run typecheck` | 0 | 26.11s | Passed |
| `npm test` | 1 | 99.06s | Node 2 passed; Vitest 715 passed, one existing publication CLI 5000ms timeout, 22 inherited skips |
| `npm test -- --maxWorkers=1` | 0 | 171.97s | Node 2 passed; Vitest 716 passed, 22 inherited skips, 60 suites |
| `npm run build` | 0 | 170.91s | 825 generated routes; existing Blog dynamic-path warning |
| `npm run check:html-lang` | 0 | 8.04s | 824 files passed |
| `npm run check:locale-seal` | 0 | 4.11s | 820 sitemap entries, released mode |

The default-parallel failure is the same pre-transfer baseline fixture, `CLI verifies a distinct covered candidate`. No harness, timeout, assertion, skip, configuration or publication flag was changed. Supplemental serial success does not establish default-parallel or GitHub CI success.

Fresh read-only integration review found one Important (DVA stale status, now covered by RED-to-GREEN and full-suite verification) and the deferred chapter-anchor Minor above. Executor performed the reviewer's excluded browser/heavy-validation checks. Existing root HTML language behavior remains outside scope by owner instruction; no release-readiness or deployment claim is inferred from integration checks.

Browser verification used the new worktree's built output at loopback port 4391. Clicked all three roadmap entry links to their same-language overviews; actual zh-to-en switch preserved `#ai-practitioner`; invalid hash switching targets omit the hash. Inspected all three locales at 390px and 320px: no horizontal overflow, readable long headings and notices. Verified updated Japanese DVA copy and unchanged Chinese MLA code/date notice plus the exact official PDF href. Browser error log was empty. Viewport override restored. Sitemap contains all three overview routes with ja/en/zh-Hant/x-default alternatives. Local builds use existing fallback site hosts because production site variables were not imported; GitHub CI must verify its configured environment separately.

All 31 official links returned 200; the MLA-C01 PDF SHA-256 matches the previously verified Version 1.0. Original workspace hashes for all 26 pre-existing changed/untracked files remain unchanged. Final remote-dev recheck remains 9f0d951. The staged scope is limited to #390's five tracked and fifteen added files, with no WAF/SQS publication settings, deployment changes or unrelated documents.

Remote submission is not yet performed. Read-only Vercel UI confirms Preview Branch Tracking enabled for All unassigned branches. A feature push/PR can therefore create an automatic Preview deployment, which conflicts with the owner's explicit no-deployment boundary. No Vercel setting was changed. Complete the authorized local commit and reviewable PR body, then obtain a narrow owner decision before push/PR. GitHub CI has not run for this candidate.

#396 still has no specified freeze cutoff/coordinator. Recommend inclusion only if the submission boundary is resolved, unchanged GitHub CI passes and exact-head review completes before the eventual freeze. Otherwise defer to the next weekly release without blocking #376. A later authorized dev merge requires #396 to redo preflight and approval for its new head; the WAF announcement gap remains independent. No merge, AWS access, workflow dispatch, deployment or #396 mutation was performed.
