# Issue #397 Comparison Glossary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Use superpowers:subagent-driven-development only if delegation is separately authorized. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore six comparison-to-glossary destinations in three locales, preserve Step Functions regression coverage, and record all 20 glossary-source additions under existing publication rules.

**Architecture:** Reuse existing canonical glossary IDs and static routes. Correct Config metadata and both display maps; add five terms to each locale and the legacy Japanese sitemap source. Use an explicit, unfiltered 18-case acceptance contract and the existing announcement/committed-snapshot publication system.

**Tech Stack:** Existing Next.js/React/TypeScript, JSON content, Vitest, Node publication CLI, static HTML export. No new dependency, framework, CI job or deployment setting.

**Spec:** [Approved design](../specs/2026-12-02-issue-397-design.md).

## Authorization and baseline

The owner explicitly approved the design on 2026-12-02 (Asia/Taipei) and requested this plan for review before implementation. The spec file retains its original submission status as historical text; this paragraph records the subsequent approval without rewriting that artifact. **This plan is pending review. No execution step below is authorized by this planning turn.**

Planning reads use design baseline `9f0d951f6e14daa51ef836f33e07accbc0efe7d5`. This is not a claim that dev remains current at execution. Planning workstation: FUMI; checkout `C:/Users/vince/Desktop/project/aws-cert-roadmap-lab`; branch `codex/390-certification-overview`; HEAD `aaaa046902498e9373cf8de3e5b2f49b9b9f8af6`; index empty. Existing tracked/untracked work is protected. No remote refresh, worktree creation, installation, test run, code modification or Git submission is needed to write this plan.

## Global Constraints

- Preserve the existing FUMI checkout and `.serena/`; do not switch, stash, reset, clean or transplant #390 files. #398 and weekly release #396 are excluded.
- Execution starts only after plan approval and an instruction to proceed. Use a new linked worktree from the latest verified dev SHA; no worktree is created during planning.
- Japanese has no prefix; English uses `/en`; Traditional Chinese uses `/zh`. No redirects to the glossary index, hidden chips, new aliases or locale rerouting.
- `config` becomes `aws-config` only in the target comparison metadata. Both comparison name maps display `AWS Config`. Preserve existing Config content and dates.
- Exactly six required destinations × three locales = 18 required mappings. Missing records must fail, never be filtered out. Preserve all nine existing service-link tests, including the three Step Functions checks.
- Five additions × four source files = 20 publication transitions: 15 localized entries plus five legacy Japanese records. The fourth file does not create a fourth locale.
- One trilingual `glossary-comparison-destinations-397` notice; category `glossary`, event kind `new`. Keep formal release date unset. Actual edit, announcement, validation and deployment dates are distinct.
- No WAF publication edits, comparison MDX rewrites, general guard refactor, package/lock/configuration changes, workflow changes or updates-center feature development.
- Developer documentation and code comments use English. Reader content uses equivalent Taiwan Traditional Chinese, Japanese and English, with Traditional Chinese reviewed first.
- Three repair attempts apply to the single #397 objective, including its eventual PR and any baseline/harness correction. The first corrective edit counts; task boundaries below do not create allowances.
- Commit, push, PR, merge and deployment are distinct authorization gates. No current permission for any of them. Publication validation requires an authorized local committed candidate; without one report pending.

## Review Focus

1. A term exists in Japanese but is missing in English/Chinese: explicit per-locale assertions must fail (Task 2), and direct loads must fail acceptance (Task 4).
2. Config resolves correctly but a card shows `AWS-CONFIG`: test both renderers with the canonical ID, preserving `AWS Config` (Task 2).
3. New localized terms work but disappear from sitemap: test the five legacy records and 15 reciprocal localized sitemap routes (Tasks 2 and 4).
4. A new notice exists but is unpublished, future-dated or duplicated in a locale: real aggregator assertions and unchanged committed-snapshot CLI must reject incomplete coverage (Task 3).
5. Client navigation looks successful because a server rewrites missing pages to an index: verify emitted files, fresh direct loads, expected headings/canonical URLs and a missing-route control on a static server (Task 4).

---

## File map

All paths here are repository-relative within the future isolated worktree. Existing production interfaces are consumed, not redesigned.

| Path | Responsibility |
| --- | --- |
| `frontend/contents/comparisons/comparisons.zh.json`, `comparisons.ja.json`, `comparisons.en.json` | Replace the one Config service ID per file |
| `frontend/contents/terms/terms.zh.json`, `terms.ja.json`, `terms.en.json` | Five localized term additions each |
| `frontend/contents/terms/terms.json` | Five Japanese legacy additions for current sitemap |
| `frontend/src/components/comparisons/ComparisonDetailContent.tsx` | Add canonical Config display map entry |
| `frontend/src/components/comparisons/ComparisonsListClient.tsx` | Same display mapping for comparison cards |
| `frontend/src/contents/comparisons/__tests__/comparison-service-links.test.tsx` | Add literal 18-case contract and three Config list-label cases; retain existing nine tests |
| `frontend/src/contents/comparisons/__tests__/issue-397-glossary-content.test.ts` (new) | Required content fields, identity parity, official sources and legacy parity |
| `frontend/docs/p5-032-aws-terminology-rules.md` | Add five naming-matrix rows and keep count accurate |
| `frontend/src/contents/updates/announcements.ts` | One new trilingual notice |
| `frontend/src/contents/updates/__tests__/announcements.test.ts` | Extend exact ID expectation; test real new notice aggregation |
| `frontend/src/contents/updates/publication-records.json` | Append one announce decision containing exactly 20 real transitions |
| `docs/superpowers/specs/2026-12-02-issue-397-design.md`, this plan | Approved requirements and execution tracking; carry only these task documents into the new worktree |

Keep raw logs, source manifests, screenshots, browser matrix and repair ledger in a local evidence directory outside the repository, proposed `C:/Users/vince/.codex/evidence/issue-397/`. Check for existing evidence and preserve it; use a unique run subdirectory. Do not publish evidence automatically or collect credentials/environment dumps.

## Task 1: Establish the isolated baseline and task contract

**Files:** Read current `AGENTS.md`, this plan, the spec, `frontend/package.json`, lockfile, CI runtime declarations, `docs/seo/update-publication.md`, and relevant source files. Create local evidence only after execution authorization.

**Interfaces:** Produces a pinned full `BASE_SHA`, an isolated checkout, the original-workspace hash manifest, baseline command results and the continuous #397 repair ledger. Tasks 2–4 consume that exact baseline; a later moving alias cannot replace it silently.

- [ ] Confirm execution authorization. Read `superpowers:using-git-worktrees` and `superpowers:executing-plans`; use TDD, systematic debugging, verification-before-completion and review skills at their applicable steps. Proposed execution is sequential in this chat; no implementation subagents without authorization.
- [ ] Record hostname, resolved original checkout, branch, HEAD, index diff and every modified/untracked file; hash protected files and `.serena/` contents locally. Check existing worktrees/branches and prior #397 evidence. Resolve any interrupted run before retrying.
- [ ] Recheck GitHub #397 and duplicate PR work; keep #398/#396 read-only. Fetch only dev, compare `git rev-parse origin/dev` to `git ls-remote origin refs/heads/dev`, and record the agreed full SHA as `BASE_SHA`. Compare relevant source/rules with the design baseline. Stop on material drift or duplicate work; do not force the design over new content.
- [ ] Verify the proposed branch/path are unused. Create branch `codex/397-comparison-glossary` and linked worktree `C:/Users/vince/.codex/worktrees/issue-397-comparison-glossary/aws-cert-roadmap-lab` from `BASE_SHA`, using the worktree skill. Do not reuse #390/#398 worktrees. Verify new HEAD equals `BASE_SHA` and new index/worktree are clean. Copy only the approved #397 design and reviewed plan as task documents; never transplant product files from #390.
- [ ] Record objective, 18 mappings, Step Functions regression, 20 additions, predecessor #389/#393, excluded #390/#398/#396 and current allowance. This planning turn consumed zero attempts. Confirm no inherited #397 attempt before starting corrections; unclear ownership requires clarification. Log attempt number/start/change set/results/end continuously; one planned correction approach may span Tasks 2–3, but a new corrective approach is a new attempt.
- [ ] Inspect current scripts and select the existing PR-CI Node/npm versions, recording actual versions. Install only with the existing lockfile (`npm ci` in `frontend`) when execution scope permits; preserve lockfile/configuration. No alternative runtime/platform installation as a workaround.
- [ ] Run the six baseline commands in Task 4 on the untouched source baseline, sequentially, and save each command/output/exit. Expected: checks pass with inherited skips explicitly recorded. A baseline failure pauses product implementation; diagnose using systematic-debugging without changing assertions, timeouts or skips. #398's historical results are not evidence for this baseline.
- [ ] Verify original workspace hashes, branch/HEAD and index are unchanged. Review the baseline/ownership evidence before corrective edits. No commit is needed for this setup task.

## Task 2: Restore the six destinations with a fixed test contract

**Files:** Comparison metadata, four term sources, two comparison components, two comparison test files, naming rules from the file map.

**Interfaces:** Consume `getComparisonBySlug(locale, slug)`, `getTerms(locale): AwsTerm[]`, `getTermStaticParams(locale): {termId: string}[]`, `getComparisonsPageData(locale): ComparisonsPageData`, existing `serviceSection(locale, comparison, heading)` and the two React renderers. Produce existing-schema term records and links; introduce no new production API.

- [ ] Add the following literal pairs to the existing service-link test, with fixed locales `{ locale: "zh", prefix: "/zh", heading: "比較對象服務" }`, `{ locale: "ja", prefix: "", heading: "比較対象サービス" }`, `{ locale: "en", prefix: "/en", heading: "Services compared" }`. Expand only by `flatMap`, without a source-dependent filter.

```ts
const requiredPairs = [
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "nat-gateway", "NAT Gateway"],
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "nat-instance", "NAT Instance"],
  ["nat-gateway-vs-nat-instance-vs-vpc-endpoint", "vpc-endpoint", "VPC Endpoint"],
  ["bedrock-vs-sagemaker", "bedrock", "Bedrock"],
  ["bedrock-vs-sagemaker", "sagemaker", "SageMaker"],
  ["cloudwatch-vs-cloudtrail-vs-config", "aws-config", "AWS Config"],
] as const;
// requiredCases carries locale, prefix, heading, slug, termId and label.
expect(requiredCases).toHaveLength(18);
expect(new Set(requiredCases.map(c => `${c.locale}/${c.slug}/${c.termId}`)).size).toBe(18);
```

- [ ] Add `it.each(requiredCases)` named `requires $locale/$slug -> $termId`. Assert comparison is present/published, `services` contains the literal expected ID, and the localized term lookup has exactly one match. Assert static params contain `{termId}` and the service section has an anchor with the exact localized href and label, not an inert span or glossary-index fallback. For Config assert services exclude `config`. Keep `.filter()` only for counting matching records inside assertions; never use it to construct or skip required cases.
- [ ] Add three `renders canonical AWS Config on the comparison list in $locale` tests. Render `ComparisonsListClient` using `getComparisonsPageData(locale)` narrowed to the target comparison, with its `config` service mapped to `aws-config` in the test fixture before the production fix. Assert the canonical href and `AWS Config` label and absence of `AWS-CONFIG`. The fixture isolates the display-map failure from the metadata failure. Add the same canonical-input display assertion for detail rendering. Retain unknown-service fallback and all existing Step Functions tests.
- [ ] Create the focused glossary-content test. For each of the five IDs in each locale assert exactly one record, correct locale, nonblank required strings, at least one nonblank use case/exam point, source-approved `officialDocs`, correct `comparisonSlugs`, and consistent `name`/`shortName`. Assert exactly five matching legacy records, with fields equal to Japanese additions except the optional locale field. Assert existing Config occurs once and retains its official name. Use the approved design's names/categories/one-line anchors; do not test implementation-shaped snapshots of all text.
- [ ] Run from `frontend`: `npm exec --no -- vitest run src/contents/comparisons/__tests__/comparison-service-links.test.tsx src/contents/comparisons/__tests__/issue-397-glossary-content.test.ts`. Capture RED: all six destination cases per locale fail for missing IDs/records/links, new content cases fail, and canonical Config labels expose the map gap. Existing nine regression tests must retain their baseline status. Syntax/module/tool errors do not count as the intended RED.
- [ ] Begin/log corrective attempt 1 only after ownership/baseline gates pass. Recheck the six official documentation links in the spec and record source date, scope and claim mapping. Write Traditional Chinese first, then Japanese/English equivalents: required fields plus sources and comparison association; concise summary/use cases/exam distinctions/practical note. Use existing supported exam scopes only where justified; an empty supported array is preferable to inventing an exam association. No new AIF schema. Preserve the scope distinctions for NAT public/private, self-managed NAT, endpoint types and SageMaker AI naming. Use actual edit date for `updatedAt`, not this plan date automatically.
- [ ] Add `nat-gateway`, `nat-instance`, `vpc-endpoint`, `bedrock`, `sagemaker` once to each locale source. Copy the five Japanese records into legacy `terms.json` using its existing locale-field convention. Keep every pre-existing term byte/semantic change out of scope, especially Config and WAF. Add the five naming-matrix rows required by terminology rules; preserve existing rows.
- [ ] Replace only the Config service ID in the three target comparison records. Add `"aws-config": "AWS Config"` to both existing maps; retain the old compatibility entry. Do not refactor the maps or change Bedrock/SageMaker chip labels.
- [ ] Rerun the exact focused command. Expected GREEN: all 18 required mapping tests, Config display tests, content parity tests and all nine existing regression tests pass with no new skip. Compare base-to-candidate JSON by record ID: exactly five additions per term source, zero edits/deletions of old records; exactly one Config mapping edit per comparison file.
- [ ] Demonstrate failure sensitivity with isolated in-memory fixtures or locally captured/recoverable test-fixture copies: remove only an English required term and revert only one Config service mapping. Each condition must fail its named required assertion while the manifest remains 18. Do not mutate the original checkout or weaken the test list; expected negative-fixture failures do not consume a repair attempt. Rerun unchanged green sources after fixture cleanup.
- [ ] Review content/source/translation parity and the diff before the publication task. Commit checkpoint only if local commits have been explicitly authorized; stage only the listed task files, never `git add .`. Otherwise preserve the work and mark the checkpoint uncommitted.

## Task 3: Announce the additions and cover all 20 source transitions

**Files:** `announcements.ts`, its existing test file, `publication-records.json`. Read `docs/seo/update-publication.md` and existing publication tests/CLI without changing their validators.

**Interfaces:** Consume the 20 additions from Task 2, `aggregateUpdates({articles, announcements, today, isPublicPath})`, `isPublicUpdatesPath(path, locale)`, and announcement ID `glossary-comparison-destinations-397`. Produce one `Announcement` and one appended ledger decision with `disposition: "announce"`, the same `announcementId`, and exact `{key,before,after}` changes.

- [ ] Add the new ID to the exact expected announcement-ID array in `announcements.test.ts`, retaining every existing ID and equality assertion. Add `publishes the issue-397 glossary notice once in every locale`: find exactly one source notice; assert category `glossary`, event kind `new`, complete translations and `/terms` link labels. Aggregate using actual reviewed Taiwan validation date and real `isPublicUpdatesPath`; for each locale expect exactly one item with ID `announcement:glossary-comparison-destinations-397` and href `/zh/terms`, `/terms` or `/en/terms`. Do not substitute `() => true` for route eligibility.
- [ ] Run `npm exec --no -- vitest run src/contents/updates/__tests__/announcements.test.ts`; save intended RED for the absent notice. Existing historical-date assertions remain unchanged. Record any unrelated failure separately.
- [ ] Append the notice using approved trilingual titles from the spec and equivalent reader-focused summaries describing five additions and restored links. Use actual authorized announcement date, not a planned production date. New content uses `eventKind: "new"`; do not fabricate correction history. Retain all historical announcements, including WAF flags/dates/copy. If the editorial date/publication decision is not ready, hold here and report publication pending; do not mark substantive content `no-announcement` or publish placeholders.
- [ ] Rerun announcement tests and existing `publication-validation.test.ts` / `publication-git.test.ts` using installed Vitest. Expected: all pass without changes to validators. Retain existing negative tests for unpublished/future/incomplete/duplicate notices. Confirm the real notice appears once per locale, and the old notice set is unchanged except this addition.
- [ ] At the local-commit authorization gate, prepare the explicit file list and concrete diff for review. If authorization is absent, stop before committing and report the exact remaining publication work. If authorized, commit the candidate with content/notice so the unchanged CLI can inspect Git blobs; record this candidate SHA as the fingerprint-extraction snapshot. Do not push.
- [ ] Run from `frontend`: `node scripts/check-update-publications.mjs --base <BASE_SHA> --candidate <committed-candidate-sha> --today <actual-Taiwan-validation-date>`. The initial uncovered-addition result is expected diagnostic evidence, not publication success. Save full output and exit code; require exactly the intended 20 additions and no other changed keys. Unexpected transitions block ledger writing.
- [ ] Append one decision (stable decision ID `issue-397-glossary-additions`) using the exact 20 CLI-reported changes and a concise internal summary. Each `before` must be null and each `after` the actual SHA-256. The expected set is the Cartesian product of the five IDs and these four sources:

```text
frontend/contents/terms/terms.zh.json#<id>
frontend/contents/terms/terms.ja.json#<id>
frontend/contents/terms/terms.en.json#<id>
frontend/contents/terms/terms.json#<id>
```

- [ ] Preserve the base ledger as an immutable prefix. For this not-yet-submitted task, keep one net base-to-final decision rather than accumulating intermediate contradictory transitions. Do not include `aws-config`, WAF, questions or inherited aggregate-release gaps. Review count (20), uniqueness (20), source distribution (5 each), `before:null`, announcement link and real digests.
- [ ] If authorized, commit the ledger, record final candidate SHA and rerun the same CLI with unchanged `BASE_SHA` and actual Taiwan date. Required success: exit 0, `Coverage verified for committed snapshots only`, resolved expected SHAs and complete coverage. Uncommitted changes cannot be represented by this result. The diagnostic run and expected uncovered changes are not a new corrective approach; actual corrections to a failed ledger/harness follow the shared attempt policy.
- [ ] Review the real three-language notice and preserve all output. A scoped dev-base pass is not a master-to-weekly-head pass and cannot clear #396's independent WAF gaps. No change to #396/#398, production dates, release flags or CI wiring.

## Task 4: Verify the complete candidate and obtain review

**Files:** Read/verify candidate source, `frontend/out` static export and local evidence. No additional product change is implied. Browser automation or a local verification script may live only in the evidence directory unless separately reviewed.

**Interfaces:** Consume the fixed 18-case manifest from Task 2, the three explicit Step Functions cases, final candidate SHA, and Task 3's publication evidence. Produce a per-case result matrix, six-command logs, export/sitemap evidence, independent review findings and a human-review handoff.

- [ ] Use `superpowers:verification-before-completion`. Run these commands sequentially from the isolated `frontend`, retaining each exit/output rather than masking failures with chained commands:

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run check:html-lang
npm run check:locale-seal
```

Expected: exit 0 for all six; full test results include all new required cases and preserve inherited identities/skips. `npm test` includes Node tests before Vitest. A supplemental serial run may diagnose timing, but cannot replace a failing default command or be reported as CI success. Do not install another validator or change timeout/configuration/lockfile to obtain green results.

- [ ] Audit exported anchors and files against the literal destination matrix below. Require exact term heading/name, localized explanatory text, correct canonical path and no 404/index fallback; verify every relevant comparison anchor and all three existing Step Functions targets. Verify the five legacy records produce 15 sitemap URLs with reciprocal alternate languages, and Config/Step Functions sitemap routes remain intact. Keep sitemap implementation untouched.

| Source comparison slug | Traditional Chinese destination | Japanese destination | English destination |
| --- | --- | --- | --- |
| `nat-gateway-vs-nat-instance-vs-vpc-endpoint` | `/zh/terms/nat-gateway` | `/terms/nat-gateway` | `/en/terms/nat-gateway` |
| `nat-gateway-vs-nat-instance-vs-vpc-endpoint` | `/zh/terms/nat-instance` | `/terms/nat-instance` | `/en/terms/nat-instance` |
| `nat-gateway-vs-nat-instance-vs-vpc-endpoint` | `/zh/terms/vpc-endpoint` | `/terms/vpc-endpoint` | `/en/terms/vpc-endpoint` |
| `bedrock-vs-sagemaker` | `/zh/terms/bedrock` | `/terms/bedrock` | `/en/terms/bedrock` |
| `bedrock-vs-sagemaker` | `/zh/terms/sagemaker` | `/terms/sagemaker` | `/en/terms/sagemaker` |
| `cloudwatch-vs-cloudtrail-vs-config` | `/zh/terms/aws-config` | `/terms/aws-config` | `/en/terms/aws-config` |

- [ ] Serve generated static output using an available local server with directory-index support and no SPA rewrite. Confirm a deliberately missing term URL returns a genuine not-found response rather than the glossary/home page. Use an installed tool/runtime; do not download a new dependency or alter app routing for the audit. Record port/process ownership and stop only the server started for this run.
- [ ] At desktop 1280px and mobile 320px widths, execute each matrix cell twice: actual click from `<prefix>/comparisons/<slug>`, then a fresh direct navigation to the term URL. Each must show the expected localized term, canonical destination and usable body, with no wrong-locale redirect/fallback. This is **18 × 2 navigation modes × 2 widths = 72 required observations**. Capture screenshots for all six destination types in all three locales at both widths and keep per-case outcomes. A missing anchor is a failed case, not a skipped click.
- [ ] Separately repeat click/direct navigation from `step-functions-standard-vs-express` to `/zh/terms/step-functions`, `/terms/step-functions`, `/en/terms/step-functions` at both widths: **3 × 2 × 2 = 12 regression observations**. Keep the nine existing automated service-link tests as well. Check keyboard Enter/focus for each required link, readable wrapping, no horizontal overflow and no console failures; inspect both Config list and detail labels in all languages.
- [ ] Inspect the new glossary announcement in `/zh/updates`, `/updates`, `/en/updates`; confirm one item per locale, correct localized glossary link, actual announcement date and preserved historical notices. Check homepage existing five-entry behavior using existing tests rather than redesigning it. Browser unavailability is a blocker/pending item, never replaced by static markup alone.
- [ ] Review complete base-to-candidate diff: allowed paths only; old content preserved; 20 source additions; no #390 edits or imported work; no dates invented; no unrelated comparison changes. Recompute original FUMI protected hashes and verify branch/HEAD/index still match. Confirm candidate evidence refers to current code and rerun affected checks after any authorized correction.
- [ ] Use `superpowers:requesting-code-review` for independent final review at execution time; use `superpowers:receiving-code-review` for feedback. Supply exact base/head, spec, plan, source manifest, repair ledger and actual results. Review technical correctness, scope, Taiwan Chinese/Japanese/English consistency, source claims, publication records and desktop/mobile rendering. Reviewer feedback is not human acceptance and does not grant another repair allowance.
- [ ] Prepare the handoff with actual commands/exits/counts/skips, 72 required and 12 regression navigation outcomes, committed publication result or explicit pending status, review findings and remaining blockers. Stop for human acceptance. Do not open PR, push, merge, enable auto-merge, dispatch a workflow or deploy. A future separately authorized PR is Ready for review targeting dev, after fresh side-effect/remote/protection preflight.

## Repair ledger and stopping conditions

Planning status: **0 corrective attempts in this turn**. Preserve all prior #397 history discovered at execution; #389/#393 and earlier comparison/Blog limits and exceptions do not reset. Each new correction approach, including fixes to this task's baseline/harness, consumes the next attempt. Routine expected TDD RED, negative fixtures, pure diagnosis and unchanged reruns are recorded but do not create attempts. Interruption after corrective changes begin still consumes the attempt. Before attempt 4, report evidence/cause/proposed bounded correction/risk and obtain explicit authorization.

Stop affected work for unclear ownership, existing concurrent implementation, dirty/unexpected isolated baseline, material design drift, unrelated baseline failure, exhausted allowance, uncertain process state, unavailable browser verification, missing announcement decision or unapproved local commit. Missing publication evidence blocks a release-ready claim. Do not fix WAF/weekly release or rewrite rules to unblock #397. The historical-vs-dev deployment-rule discrepancy remains deferred to a separately authorized release decision; this plan authorizes no release operation.

## Planning self-review and handoff

- Spec coverage: isolated latest-dev start and ownership → Task 1; canonical IDs/content/names/sitemap source → Task 2; announcement and 20 transitions → Task 3; full commands, 18 mappings, Step Functions, browser/export checks and review → Task 4.
- Failure modes in Review Focus each have an owning assertion/audit. Test-case enumeration is independent of source eligibility. No new production interface or generic validator is introduced.
- The existing exact announcement-ID assertion must be extended, not weakened. Adding its new case is a necessary test-scope detail of the approved announcement, not a CI change.
- This plan contains no formal release date, fabricated digest, implementation result or publication-success claim. No implementation/test/browser/publication action has run in this planning turn.
- Recommended execution after approval: sequential `executing-plans` in this chat because the content, fixed mappings and ledger share one tightly scoped correction. The owner may choose another execution method; that choice and permission to begin remain pending.

**Current gate: submit this plan for owner review and stop.**
