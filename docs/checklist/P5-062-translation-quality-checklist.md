# Translation Quality Review Checklist (P5-062)

Use this checklist to apply existing policies to a specific review candidate. It is an evidence interface, not a replacement terminology policy, an automated quality score, or permission to publish. Developer records are English; quoted source specimens retain their original language.

## Scope and authority

Read the current versions of these canonical sources before reviewing:

- [Project rules](../../AGENTS.md): scope, approvals, language, repair history and verification.
- [AWS terminology rules](../../frontend/docs/p5-032-aws-terminology-rules.md): official names, prefixes, abbreviations, category keys and language conventions.
- [Content policy](../seo/content-policy.md): prohibited claims, disclaimers and page-specific requirements.
- [Correction provenance](../seo/content-policy.md#16-reader-facing-corrections-and-editorial-provenance): substantive corrections and recorded dates.
- [Multilingual policy](../designs/16_i18n_policy.md): locale IDs, URLs, language mapping and translation scope. Historical rollout quantities are not evidence of current delivery.

Record the actual approved scope and current owner decisions. Taiwan Traditional Chinese content priority does not change the Japanese default route or authorize a new locale. If policies, examples or current source documentation conflict, record the conflicting sections and mark the affected judgement `BLOCKED`; do not silently invent an exception or rewrite policy.

## Start with an identifiable candidate

1. Name the issue/PR, content group and content ID. List each Japanese, English and Taiwan Traditional Chinese source and rendered route. Record exclusions with reasons.
2. Record repository, branch, exact commit, uncommitted status and SHA-256 of every reviewed file, including dirty files. A commit alone cannot identify an uncommitted candidate. Include policy revisions and build profile/date.
3. Confirm publication eligibility against current registries, release gates and generated output. Do not enable a sealed locale or publish a draft for the review.
4. Identify the reviewer, actual check date/time and evidence location. Keep internal evidence local unless publication is separately authorized; exclude credentials and environment dumps.
5. Record required criteria before judging results. Missing translation, source access, screenshot, reviewer or other required evidence is `BLOCKED`, not an unchecked pass.

## Criteria and required evidence

Use one evidence row per criterion and locale, or an explicitly enumerated cross-locale comparison. Split rows when results differ. Every ID below must have a disposition for each applicable reviewed group.

| ID | Observable check | Required evidence and policy reference |
|---|---|---|
| T1 | Official AWS names, Amazon/AWS prefixes and abbreviations match the relevant primary AWS documentation; first body occurrence and later abbreviations follow policy. Do not translate service names. | Exact source text/location, current AWS URL, relevant supporting section, check date, and terminology-rule section. A naming matrix is a starting point, not proof that a current name was checked. |
| T2 | Exam codes, IDs, category/level keys, punctuation and surrounding language follow the canonical conventions; Chinese prose is Taiwan Traditional Chinese. | Side-by-side fields/text and terminology-rule sections. Flag ambiguous or contradictory specimens for owner interpretation rather than guessing. |
| C1 | Titles, body, choices/explanations, UI and metadata do not assert leaked/actual exam content, passing guarantees or false AWS affiliation. | Contextual reading in all locales against content policy §§3–12, including the relevant disclaimer. A text-search hit is a lead, not a semantic verdict. |
| C2 | Practice questions are presented as original learning material; unofficial status and learning purpose are clear where required. | Question/disclaimer text and provenance available to the reviewer. Do not claim originality is proven merely because IDs are unique. |
| S1 | Translations preserve meaning, negation, modality, actors, numerical values, units, conditions, exceptions and scope. | Side-by-side sentences and reviewer reasoning; unchanged IDs or passing parity checks alone cannot establish equivalence. |
| S2 | Each asserted technical claim has primary evidence that actually supports it for the stated service, storage class, Region/AZ, account type and relevant effective date. | Claim-to-source mapping with supporting section and limitations. Allowed domain or working URL alone is insufficient. Distinguish designed durability from availability/guarantees and a general rule from an exception. |
| S3 | For questions, choice IDs, correct answer and explanations agree across locales and yield one correct answer under the same constraints. Distractors remain intentionally incorrect. | All choices, answer ID, explanation and distractor roles compared side by side. Do not treat a distractor as an endorsed claim. Check duplication within the authorized question scope; record limits of any originality review. |
| L1 | Content IDs/slugs and related destinations refer to the intended localized content. Japanese retains unprefixed URLs; English uses `/en`; Traditional Chinese uses `/zh`. | Registry/source comparison and observed same-locale navigation. Keep data locale `zh` distinct from HTML language `zh-Hant`; HTML values are `ja`, `en`, `zh-Hant`. |
| L2 | Current publication gates, metadata/canonical/hreflang behavior and rendered language agree with the approved profile. | Exact build/profile, generated route/HTML and observed language-switcher destination. A source file's existence does not prove public availability. |
| P1 | Substantive published corrections have equivalent notes stating what changed, affected claim/scope and supporting primary sources. | Current diff, three-language notes and provenance under content policy §16. Typography-only changes need no correction note. |
| P2 | Correction dates are actual recorded dates; later entries preserve earlier history. | Commit/review record supporting each date. Mark an unknown historical date unknown. A routine source-check date or updated timestamp is not a correction date. Keep translation/workflow discussion in internal records. |
| R1 | Text, headings, tables and controls render without unintended clipping or unusable wrapping in each required locale and viewport. | Candidate URL, browser, viewport, screenshot reference and direct observation; inspect intended table scrolling separately from accidental page overflow. Source/HTML checks alone do not satisfy visual review. |
| R2 | Keyboard navigation reaches relevant controls/links with visible focus, meaningful accessible names and usable activation. Language changes and related links retain the intended locale/content. | Observed keyboard steps, focused-element evidence, accessible names and destination checks. A screenshot alone does not establish accessibility; do not claim full accessibility conformance from this limited review. |

For the three-group demonstration, observe each group in `ja`, `en`, and `zh` at **390×844** and **1440×900**: 18 group/locale/viewport observations. Missing mobile evidence leaves the affected rendering criteria `BLOCKED`, even if desktop and source checks pass.

Run `npm run check:zh-punctuation` from `frontend/` before submitting Traditional Chinese editorial changes. The same checker runs through `npm test` in Frontend CI. It covers word-adjacent ASCII punctuation and tight parentheses in blog prose and in selected question, glossary, architecture and comparison fields. Keep reviewed legacy counts unchanged unless retiring fixed findings; do not refresh the baseline to hide a new finding. This check complements, but does not replace, judgment about language or meaning.

## Context and exceptions

A prohibited expression may occur inside a quotation, disclaimer or policy specimen. Preserve the exact context when reviewing it. Do not automatically fail a negated disclaimer, but do not invent a blanket exemption either: unresolved interpretation is `BLOCKED` with a policy-owner question. The content policy's explicit exception for its own specimens does not automatically apply to every other page.

Current AWS documentation can qualify or contradict older learning content. Record the affected claim and applicability; do not silently replace source text or issue a whole-site quality pass. A failure found during a sample review is a finding with ownership and follow-up, not authorization for bulk repair.

## Reusable evidence record

Copy the following fields into a local review record. Replace every placeholder; never leave a default `PASS`.

| Field | Value to record |
|---|---|
| Review ID / issue / associated PR | `<identity; unknown or none with reason>` |
| Content group and ID | `<glossary/comparison/question; exact ID and slug>` |
| Scope and exclusions | `<what was reviewed; why anything was excluded>` |
| Repository / branch / exact commit | `<candidate identity>` |
| Dirty state / file paths / SHA-256 manifest | `<all reviewed source and policy paths; manifest reference>` |
| Locales and routes | `<ja, en, zh; exact URLs and publication eligibility>` |
| Build profile / effective build date / artifact identity | `<approved gate state, command, output hashes>` |
| Reviewer / actual check date-time / timezone | `<person or agent; YYYY-MM-DD; actual time and zone>` |
| Baseline and candidate verification | `<commands, exit codes, passed/skipped counts, logs; limitations>` |
| Related ownership / repair ledger | `<existing task history and allowance; unknown stays unknown>` |

| Criterion ID | Locale(s) | Exact claim/text and source location | Primary source URL and supporting section | Applicability/effective conditions | Actual check date | Evidence reference | Reviewer | Result | Reason / owner / next action |
|---|---|---|---|---|---|---|---|---|---|
| `<T1…R2>` | `<enumerated>` | `<location>` | `<URL or justified N/A>` | `<scope>` | `<YYYY-MM-DD>` | `<file/hash/screenshot/log>` | `<identity>` | `<PASS/FAIL/BLOCKED/N/A>` | `<specific rationale>` |

For rendering rows, include browser/version, viewport, observed text/layout, keyboard steps and destination results in the referenced evidence. For source rows, retain enough of the checked claim and supporting section to reproduce the judgement without copying entire external documents.

## Disposition and re-review

- **PASS:** the applicable check was performed on this exact candidate and its evidence supports the criterion.
- **FAIL:** observed evidence contradicts the criterion. Record the defect and owner; do not repair outside approved scope.
- **BLOCKED:** required evidence/capability is absent, applicability is unresolved, or policy conflicts prevent a justified judgement.
- **N/A:** the criterion does not apply to the explicitly stated scope, with a reason. For example, no substantive content change can make a new-correction requirement inapplicable; it does not excuse reviewing existing inaccurate claims.

A group is ready only when every applicable required criterion passes and every `N/A` is justified. Any required `FAIL` or `BLOCKED` prevents readiness. An empty scope can be justified but is not a content-quality pass. Completing this template does not certify all site content or authorize publication, merge or deployment.

If a reviewed file/hash, relevant policy, source applicability, build profile or rendered artifact changes, retain the old evidence as history and mark affected conclusions `BLOCKED` pending re-review. A changed commit with identical reviewed files still requires checking dependencies/profile before carrying conclusions forward. Never overwrite evidence to imply the new candidate was already reviewed.

## Manual acceptance exercises

These are **synthetic review specimens**, not published defects or approved public wording. Store exercised outcomes in local evidence, not as pre-filled passes in this template.

| Specimen | Required outcome |
|---|---|
| Wrong service prefix contradicted by a checked official source | `FAIL` for T1, with the source and exact mismatch. |
| Ambiguous prohibited phrase quoted inside a disclaimer | `BLOCKED` for C1 until context/policy interpretation is resolved. |
| Missing required locale or missing review evidence | `BLOCKED` for the affected criteria; no aggregate readiness. |
| No content change in the declared scope | Justified `N/A` for a new correction note, not a blanket quality pass. |
| Matching terminology with verified primary evidence | `PASS` for T1 only; other criteria still require review. |
| Matching IDs but a translation omits a negation or changes a numeric condition | `FAIL` for S1 despite structural parity. |
| An allowed official URL does not substantiate the claim | `BLOCKED` for S2 until relevant evidence is obtained. |
| Source hash changes after review, or mobile evidence is missing | Affected conclusions are `BLOCKED` pending re-review. |
