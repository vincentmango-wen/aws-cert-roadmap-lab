# Issue 390 Visual Revision Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the owner-approved roadmap placement, slate/sky palette, emphasized exam codes and consistent CLF/SAA/AIF resource presentation.

**Architecture:** Keep the existing localized roadmap routes and shared CertificationsPage component. Use existing `CertificationGuide.localHref` to select resource-bearing cards and guides; do not introduce a second certification inventory or infer resource coverage from exam names.

**Tech Stack:** Next.js, React, TypeScript, CSS Modules, Tailwind, Vitest; repository CI Node 22.13.0 / npm 10.9.2.

**Spec:** Owner-approved conversation mock `390-revision-mock.html` (2026-12-03), stored outside the repository at `C:/Users/vince/.codex/visualizations/2026/11/29/01a2272d-3236-7642-b533-4c8da691ac65/390-revision-mock.html`. Feedback is recorded in https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/398#issuecomment-7372310125 . The mock defines visual changes, not replacement copy or resource destinations.

## Task contract and allowance

- Same task: issue #390 / PR #398. Predecessor: approved trilingual overview and current-dev integration. No new task allowance.
- Current checkout: FUMI, `codex/390-certification-overview-dev`, HEAD `2fd20fae57b99587ab73e9b7ef6810f683ff9696`; index and working tree were clean before this plan.
- Preserve ordinary attempts 1–3, all historical evidence and the original desktop checkout. 3/3 remains used.
- Design approval received. The original plan was preparatory only; execution began after the separate bounded-attempt authorization below.
- Exception authorized on 2026-12-03: the owner replied "OK" to the explicit request for one bounded fourth correction attempt covering this plan and its verification. Attempt 4 begins with the regression-test edits; ordinary attempts 1–3 remain unchanged. Any further correction approach requires another explicit bounded authorization.

## Global constraints

- Preserve ja/en/zh routes, all 13 complete guides, existing source facts and MLA uncertainty notices.
- Do not copy the mock's abbreviated roadmap, abbreviated non-AIF guide content, inert actions or demonstration destinations into production.
- Keep working practice links for CLF, SAA and AIF. Do not invent article links or promise complete certification coverage. Existing article content is unaffected by this visual revision.
- Do not add official certification badge artwork: applicable catalog-use permission has not been established.
- No dependency, lockfile, CI, release flag, WAF/SQS, global HTML language or unrelated issue changes.
- Existing chapter-anchor limitation remains out of scope. Preserve currently supported anchor switching.
- No merge, AWS operation, production deployment or #396 modification. Existing scoped feature submission/automatic Preview authorization remains separate from implementation and repair approval.

## Review focus

- Long English/Japanese titles and combined MLA codes must wrap at 320px without hiding content.
- Hero links, secondary copy, metadata and focus indicators must remain readable on the new dark surface.
- Resource highlighting must apply only to CLF/SAA/AIF, without implying materials for the other ten certifications.
- The roadmap entry must follow the entire hero and precede learning steps in all three locales.
- Production resource actions must retain real localized destinations, unlike demonstration-only mock actions.

### Task 1: Approved visual revision

**Files:**
- Modify `frontend/src/app/(site)/roadmap/page.tsx`.
- Modify `frontend/src/app/(site)/en/roadmap/page.tsx`.
- Modify `frontend/src/app/(site)/zh/roadmap/page.tsx`.
- Modify `frontend/src/components/certifications/CertificationsPage.tsx`.
- Modify `frontend/src/components/certifications/certifications.module.css`.
- Test `frontend/src/app/__tests__/certifications.test.tsx`.
- Update this plan with authorization, repair ledger and results. Keep raw evidence outside the repository.

**Interfaces:** Retain `CertificationsPage({ locale }: { locale: Locale })` and `getCertificationGuides(locale)`. Consume existing `guide.code`, `guide.localHref` and localized resource copy; no public route/data interface changes.

- [ ] Confirm explicit bounded attempt-4 authorization and current local/remote refs. Diagnose unexpected concurrent changes or baseline failures before editing.
- [ ] Add RED assertions to the existing locale-parametrized rendering tests: the overview entry occurs after the roadmap hero's closing section and before the learning-step section; all 13 cards and 13 guides expose exam codes through `strong`; CLF/SAA/AIF guides and cards receive the shared featured treatment; other guides do not; each existing practice link retains its locale prefix and exact `/questions/clf`, `/questions/saa` or `/questions/aif` destination.
- [ ] Run `npx vitest run src/app/__tests__/certifications.test.tsx` from frontend and retain expected failures before product changes.
- [ ] Move the entry after the hero on all three roadmap pages. Keep it outside the hero, before learning steps; replace violet styling with sky styling and use wrapping spacing rather than a fixed offset.
- [ ] Apply the roadmap's slate/sky palette to hero, text, metadata, links, buttons, cards, featured guides, borders, hover and focus. Use slate-950 hero, white heading, slate-300 supporting copy, sky-300 hero links, sky-700 links on light surfaces, sky-400 primary CTA and slate-950 CTA text. Preserve amber warning semantics. Scope hero overrides so global link styles cannot make dark-surface text unreadable.
- [ ] Render exam identifiers as bold framed elements in both cards and guide headers. Use fit-content sizing, wrapping and a neutral contrasting border; preserve the full combined MLA identifier.
- [ ] Use `Boolean(guide.localHref)` for shared CLF/SAA/AIF card and guide emphasis. Give existing practice actions the same sky CTA styling. Keep AIF-specific domains and prose specific to AIF; retain full CLF/SAA audience/background/scope copy.
- [ ] Run the focused rendering suite and existing certification data/navigation tests; confirm GREEN without changing test timeouts, skips or assertion strength.

### Task 2: Acceptance, review and submission evidence

- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:html-lang`, and `npm run check:locale-seal` on the current candidate using CI Node/npm. Preserve full commands and results. If the existing FUMI timeout repeats, record it and use an unchanged single-worker supplemental run; never call that GitHub CI success.
- [ ] Inspect actual built ja/en/zh roadmap and overview at desktop, 390px and 320px. Verify entry order, 13 framed codes in cards and guides, exactly three featured resource certifications, contrast/focus, long-title wrapping, full MLA notice and working practice destinations.
- [ ] Verify valid locale-switch anchors and sitemap alternates remain intact. Record existing global HTML lang behavior without expanding scope.
- [ ] Perform final scope/code/rendering review under the project workflow. Stop for a different correction approach, changed design or exceeded bounded allowance; do not spend a fifth attempt implicitly.
- [ ] Record exact candidate SHA and distinguish local checks, remote CI and pending human acceptance. Submit only explicit #390 paths to the existing PR under the standing scoped commit/push authorization after passing applicable gates and rechecking side effects. Do not create another PR or change #396.

## Plan self-review

The approved changes map to Task 1 and all five review conditions map to automated or browser checks in Tasks 1–2. No new product facts, asset licenses, infrastructure settings or test-platform changes are required. This is one cohesive visual correction approach, not multiple new task allowances.

## Attempt 4 execution evidence — 2026-12-03

The owner explicitly approved the bounded fourth attempt. Original ordinary allowance remains 3/3; no fifth correction approach is authorized.

Unchanged focused baseline: 12/12 passed. Added regressions produced 9 expected failures and 5 passes (entry order, code emphasis and featured-guide parity in each locale). Following the visual implementation, rendering/data/navigation tests passed 21/21. CSS contrast calculations for primary text/link/button combinations range from 5.93:1 to 20.17:1.

Fresh read-only review by `review_390_visual_revision` found no Critical or Important issues. Deferred Minor: tests check all 26 emphasized code elements but sample six code values and count highlighted index cards rather than checking each mapping. Production uses the shared `guide.code` and `guide.localHref` data correctly. No additional correction was made for this minor.

Current verification blocker:

- Node 22.13.0 / npm 10.9.2: lint and typecheck passed.
- Default `npm test`: both Node tests passed; Vitest 705 passed, 12 test timeouts and one hook timeout. The hook prevented eight tests from running, so the reported 30 skips comprise those eight plus 22 inherited skips. No skips or timeout settings were added.
- The first attempted `npm test -- --maxWorkers=1` did not forward the option through the shell: npm echoed plain `vitest run`. Preserve that log as a second parallel run (714 passed, 11 timeouts, 22 skips), not serial evidence.
- Explicit Node/npm CLI invocation verified `vitest run --maxWorkers=1`: both Node tests passed; Vitest 723 passed, 2 timeouts, 22 inherited skips, 60 suites. The failures are `CLI verifies a distinct covered candidate` and `CLI propagates stale-coverage failure` in the unchanged `publication-git.test.ts`, at the unchanged 5000ms threshold. This is not a passing acceptance run or remote CI evidence.
- The 2026-12-02 historical serial log explicitly includes `--maxWorkers=1`; its record remains unchanged.

Submission is paused. Do not commit or push this revision while full validation is unresolved. Do not change the unrelated publication verifier or weaken tests to pass. Build/render verification may continue to complete reviewable evidence without corrective baseline edits. Full logs remain in the ignored plan workspace `.superpowers/sdd/2026-12-03-issue-390-visual-revision/`; original evidence and worktrees are preserved.

Final noncorrective acceptance evidence:

- Build passed (460.60s), including the existing postbuild language update and locale seal. `check:html-lang` separately passed for 824 files (10.34s). `check:locale-seal` separately passed with 820 sitemap entries in released mode (3.71s).
- Actual built overview inspected in ja/en/zh at 390px and 320px; desktop inspected at 1280px. All 26 emphasized exam codes and all three resource-bearing guides remained present. MLA ambiguity notice remained intact. At 320px the shared outer layout extends to 320px while the document client width is 305px due to the scrollbar; the overview content itself remains within x=16..304. No global-layout correction was made.
- Actual built roadmap entry follows the hero by 24px in all locales at desktop. Traditional Chinese 390px screenshot confirms readable hero and the entry beginning immediately below it.
- Keyboard activation produced the valid `#solutions-architect-associate` hash; the English language switch preserved that hash and the target exists. This confirms URL/target preservation, not scroll-position accuracy: the target was not observed aligned to the viewport after activation. Do not claim full anchor-scroll acceptance from this evidence.
- Existing localized practice destinations were checked by rendering tests and code review; end-to-end browser practice-link navigation and keyboard focus appearance were not completed. Browser viewport overrides were reset.
- Review found no Critical or Important findings. Full-suite acceptance remains blocked by the two unchanged CLI test timeouts described above. No commit, push, new remote CI run, PR update, merge or deployment was performed. Candidate remains an uncommitted diff over `2fd20fae57b99587ab73e9b7ef6810f683ff9696`.

Owner submission decision (2026-12-03): After the two CLI timeouts and incomplete browser checks were explicitly reported, the owner instructed pushing this revision to PR #398. This supersedes the submission pause above for this candidate only. It does not declare validation passed, authorize baseline repairs, reset the repair ledger, or authorize merge/deployment. Preserve all outstanding evidence for review.

## Bounded attempt 5 — remove unavailable-resource badges

Owner explicitly authorized this limited correction, related tests and push to PR #398 on 2026-12-03. Same task #390/#398; ordinary 3/3 and exception 4 remain used. Baseline is 8736c20007bd3e5db7e458ff0647716f7d4e4d37, clean index/worktree on FUMI. No sixth approach is authorized.

Approved design: omit only the index badge for certifications without localHref in ja/en/zh. Retain existing practice badges and links, exam-status badges, all short-guide copy and MLA warnings. No new links or source changes.

Plan: add a locale-parametrized rendering regression proving absence of text.none, exactly three practice badges, and ten unchanged detailNone paragraphs; observe RED. Change the single index badge expression to conditional rendering; run rendering, data and navigation tests plus typecheck. Review the bounded diff, record results and preserve historical full-suite timeouts. Commit only component, regression test and this plan, then push the existing feature branch after remote/side-effect checks. Stop for unexpected failures or scope changes; do not alter validation infrastructure or unrelated baseline tests. Full CI remains a separate exact-head result.

Attempt 5 results: RED 3 failed/14 passed on the absent-badge assertion; GREEN 24/24 across rendering, guide-data and navigation suites using Node 22.13.0 and explicit --maxWorkers=1. TypeScript noEmit passed. Fresh read-only review found no Critical, Important or Minor issues. Existing localized practice links and ten detailNone paragraphs per locale remain covered. Full local suite/build/browser were not rerun for this one-expression deletion; prior evidence is historical. Remote CI and Vercel on parent 8736c20 were confirmed successful, but do not establish success for this new candidate. Scope remains exactly component, test and plan; no source facts, CSS, release settings or dependencies changed. Historical timeout evidence and all prior repair counts remain intact.
Targeted ESLint also passed for the changed component and rendering test (exit 0, no diagnostics).
## Bounded attempt 6 — certification overview announcement

Owner approved the exact three-language announcement copy, direct overview links and announcement date 2026-12-03, and explicitly authorized this sixth limited correction, related tests and push to PR #398. No merge or deployment. Ordinary 3/3 and exceptions 4/5 remain used. Baseline: 187b1a61ecfa7df4d072f1f26498f1051c16a21a, clean worktree. This is the same #390/#398 task, not a new allowance or resumption of updates-center development.

Implementation plan:
- Add regression coverage for one new feature notice, date 2026-12-03, approved translations and localized /certifications destinations; confirm pre-date omission and rendering on all three Updates/home pages. Preserve existing announcement inventory assertions, adding exactly the approved ID.
- Add committed-snapshot coverage for /certifications destination support with real localized routes, plus rejection when a locale route is absent. Observe RED before production edits.
- Append the literal announcement and add /certifications only to the existing runtime and committed-snapshot destination allowlists. Retain locale and route-existence checks. No publication ledger entries are needed because no quiz/glossary source changes occur. Do not alter WAF/SQS flags, old notices, release gates or dates.
- Run related Updates/certification suites, typecheck, targeted lint and committed publication check; inspect complete diff and obtain independent review. Preserve historical timeout evidence; do not alter harness/timeouts/skips. Any new correction approach or scope expansion requires renewed bounded authorization.
- Commit only scoped files and this plan; verify PR head/base/workflows/integrations and push the existing branch. Record new-head CI separately from local checks. Raw evidence remains local.

Attempt 6 execution paused at RED/baseline gate:
- Three related suites: 40 passed; 7 expected new regression failures (three announcement records, three rendered home/Updates locales, one committed destination); 2 existing CLI tests timed out at unchanged 5000ms. No announcement or production validator edits have begun.
- Unchanged CLI-only diagnostic rerun: 2 passed, 1 timed out (CLI propagates stale-coverage failure, 5369ms), 6 tests deselected by the explicit -t CLI filter. This is a diagnostic run, not a passing suite or new skip configuration. No test assertions, thresholds, dependencies or CLI implementation changed.
- Parent 187b1a6 GitHub Frontend CI is successful, but it cannot substitute for this candidate's local baseline. Root cause of local elapsed-time variation is not established. Under AGENTS.md's baseline-failure gate, feature implementation and submission are paused. Do not treat the seven intended RED failures as baseline defects.
- Preserve attempt 6 authorization and started-test work; it remains the same bounded attempt, not a new allowance. No commit/push, merge or deployment. Raw outputs: attempt6-red.log and attempt6-cli-baseline.log in the existing ignored evidence workspace.

Attempt 6 baseline diagnosis (owner authorized investigation without changing timeouts/skips):
- A read-only profiling script in the ignored evidence workspace reproduces the existing CLI loading/validation phases against its retained synthetic fixture. Vite import 404ms; server creation 70ms; SSR checker/dependency load 3193ms; dates 1ms; fixture refs 113ms; Git snapshot validation 1054ms; close 14ms; total 4848ms. The expected uncovered-content rejection was observed. This is diagnostic evidence, not a passing Vitest baseline.
- Separate import timings: TypeScript 759ms, unified 62ms, remark-parse 647ms. The checker reaches Markdown parser imports through publication-validation -> aggregate -> corrections even though it needs structured note validation, not Markdown parsing. No source mutation was made for profiling.
- Host sample: CPU load 90%, free physical memory about 5.3GB of 16.5GB. This supports a contention hypothesis, not a proven exclusive cause. Profiling and test wall-clock timings differ, so do not claim a fixed deterministic startup cost.
- Unchanged CLI-only rerun after profiling still failed both substantive CLI tests at 5000ms (1 pass, 2 fail, 6 explicitly deselected diagnostics). No threshold, assertion or skip configuration changes. Baseline remains failing; no announcement production edits or push.
- Provenance: CLI/publication verifier is existing #375 work (efa6162, 4717944), not introduced by #390. Proposed separately reviewed baseline correction: preserve structured note-validation logic while separating it from Markdown parsing imports, reducing unnecessary CLI dependency loading. This is only a proposal; no edits or new allowance assumed. Record original task allowance/ownership before any corrective change. #390 attempt 6 remains paused and retains its existing count and test evidence.

Owner baseline exception approved on 2026-12-04: resume this same #390 attempt 6, complete the approved trilingual announcement dated 2026-12-03 and related checks, then commit/push to existing PR #398 while retaining the known local CLI timeout evidence. This exception does not change test thresholds/skips, claim baseline success, authorize merge/deployment, reset any count, or authorize importing #375 attempt4 or loader prototype changes. Those separate workspaces remain untouched. Earlier pause entries are historical and preserved.
Attempt6 review: the new missing-route fixture accidentally propagated its missing zh route into the later preexisting locale-gate fixture. Retained the missing-route negative commit, added an explicit all-route-presence assertion (RED observed), and restored the route before constructing sealed fixtures. This completes the approved route/gate test isolation in the same attempt6; no product correction approach or acceptance rule changed. Historical announcement prefix verified unchanged. Supported destination documentation now includes the overview.

Attempt 6 final verification (2026-12-04, Node 22.13.0): related Updates, certification data and certification rendering suites passed 243/243 across 14 files with explicit --maxWorkers=1. The earlier candidate run had 239 passes and four timing failures; both outputs remain in local evidence. This single-worker pass is not a full-repository baseline or GitHub CI pass. Full npm test was not rerun. npm run lint, npm run typecheck, npm run build, npm run check:html-lang and npm run check:locale-seal all exited 0 (825 generated routes, 824 HTML files checked, 820 sitemap entries). No thresholds, skips or dependency changes.

Built-output inspection confirmed the notice appears exactly once on each of the three home pages and three Updates pages, with the correct localized certification link. Browser inspection confirmed the approved date/copy, all three destination pages, and no horizontal overflow on the three Updates pages at 390px; the Traditional Chinese mobile card was visually inspected. Temporary viewport override was reset. Independent review rechecked fixture isolation and reported no remaining findings. Scope is eight announcement/allowlist/test/documentation files; historical notices, WAF/SQS publication settings, deployment configuration and separate #375 work remain unchanged. Remote feature head 187b1a6 and dev base 9f0d951 were reconfirmed before submission. Remote CI for the forthcoming commit is a separate result.
