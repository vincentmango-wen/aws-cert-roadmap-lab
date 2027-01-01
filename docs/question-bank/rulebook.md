# Practice question authoring rulebook

Read this before drafting or reviewing new practice questions. It governs new
question-bank additions, not existing questions or unrelated corrections. The
repository workflow remains in [AGENTS.md](../../AGENTS.md). Follow the
[SAA-C03 template](../seo/saa-c03-question-authoring-template.md),
[Choose two template](../seo/multiple-response-question-authoring-template.md),
[answer formats](../seo/question-answer-formats.md) and
[translation checklist](../checklist/P5-062-translation-quality-checklist.md)
for field examples, schema and language review.

## Daily batch

The approved 50-question batch is **42 single-answer (A–D) and 8 Choose two
(A–E)**, with **13 easy, 27 normal and 10 hard**. Count question IDs, not
translations. These are site editorial targets, not AWS exam proportions or
grading claims. They apply when the daily 50-question workflow is activated
separately. Until then, the existing daily workflow remains 30 questions
(25 single-answer and 5 Choose two); this document does not change its schedule,
task name, limits or activation date. Confirm the target for any final partial
batch separately rather than padding it.

A single-answer item uses only `correctChoiceId` and has exactly one defensible
answer. A Choose two item sets `questionType: multiple`, uses only
`correctChoiceIds` with exactly two distinct IDs, and awards credit only for the
exact pair, without partial credit. See [#465][465], [#492][492], [#493][493]
and the owner-approved [#513][513] v3.

Assign difficulty independently of question type and length:

- **Easy:** Apply one clear constraint to select a mechanism. Example: give an
  EC2 workload access to S3 without embedded credentials using an
  [IAM role for EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html).
- **Normal:** Apply at least two meaningful conditions. Example: restore reads
  to an object in a versioned S3 bucket while retaining old versions by
  [removing the current delete marker](https://docs.aws.amazon.com/AmazonS3/latest/userguide/ManagingDelMarkers.html).
- **Hard:** Reason through interacting constraints or a failure mode. Example:
  preserve FIFO order and avoid retrying already successful messages by
  [stopping after the first failure and reporting failed and unprocessed messages](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html).

Do not equate a long stem, an obscure fact, or multiple answers with higher
difficulty. Keep all reasoning within the applicable exam's official scope.
For the 50-question workflow use one exam, one issue and one PR per batch.
Two internal authoring/review passes of 25 can share one branch (21 single/4
multiple in each, with difficulty splits 6/14/5 and 7/13/5). Run all checks on
the combined batch. Do not combine delayed batches to catch up.

Each 50-question batch adds 150 localized records, compared with 90 today.
[PR #511's CI](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/actions/runs/49966269436)
completed in about 2m 45s for 30 questions; budget roughly 3–5 minutes for
50-question CI initially, excluding queueing and editorial review. That is an
estimate, not a measured result. Record actual authoring, blind-review, local
check and CI times in the first three 50-question batches. If two batches in
a row cannot be reviewed and verified the same day, report it and revisit
cadence rather than opening extra PRs.

## Editorial and source requirements

1. **Domain coverage:** Start with the current official
   [AWS exam guide](https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html)
   for the target exam. Use its domain weights and gaps in the current bank to
   plan the distribution. Report both batch and cumulative counts.
2. **Originality:** Search the current bank and the rest of the new batch for
   overlap in learning objective, scenario and solution. Changing a company
   name or paraphrasing a stem is not a distinct item. Never translate,
   reconstruct or republish official sample or leaked exam questions.
3. **Distractors:** Each wrong choice must fail a stated requirement. Keep
   length, specificity and tone comparable; do not give away the key with
   wording. For Choose two, rule out a third defensible correct option.
4. **Blind solve and fact-check:** In all three locales, solve without first
   reading the answer key. Check every choice against the stated requirements
   and actual AWS behavior. Cite the official AWS source that supports each
   correct choice, not a generic landing page. Make region, time, pricing or
   feature assumptions explicit where they affect the answer.

These four additions were approved in [#513][513]. Preserve factual and
semantic parity across zh, ja and en: question ID, type, options and their IDs,
domain, difficulty, requirements, answer set and reasoning must agree. Natural
wording can differ. No new zh punctuation exceptions
([#469][469]); do not modify code or URLs in order to pass punctuation checks.

### Required content

Populate nonempty `officialDocs`, `practicalNote`, `explanation` and a
nonempty `choiceExplanations` entry for every offered option. Each choice
explanation must say why that choice works or fails; a source may support
several choices if it directly explains each relevant behavior.

Populate **all four** of `relatedServices`, `relatedTerms`,
`relatedComparisons` and `tags`. Keep their IDs/values identical across the
three records and verify they resolve against the repository's existing
service, glossary, comparison and tag data in all locales. A comparison link
must directly explain the tested learning objective. If no such site comparison
exists, `relatedComparisons` may be an empty array, but include the directly
relevant AWS official documentation for each locale in `officialDocs`
(`zh_tw`, `ja_jp`, and English; use English only when that documentation
is unavailable in the corresponding language). List missing comparison
topics separately; never fill a field with an unrelated reference. Other
relationship fields retain their existing requirements.
See [#486][486] / [#487][487], the [SAA authoring template](../seo/saa-c03-question-authoring-template.md)
and [#513][513]. This is not a retroactive requirement.

## Hard length boundaries for new questions

Apply inclusive limits by exam and language, not by difficulty. Assess
individual options and individual per-choice explanations; an average cannot
hide a failure. Count `explanation` as the main explanation; do not include
`practicalNote`, references, question IDs, or choice keys. Use display text
for textual Markdown links and count the contents, not the backticks, of
inline code.

- **JA/ZH:** Normalize NFC, remove whitespace (including newlines) and count
  visible Unicode graphemes using Node 22.24.0's `Intl.Segmenter`. Visible
  punctuation, numbers, and Latin terms count.
- **EN:** Normalize NFC and count letter/number word tokens; keep internal
  apostrophes, hyphens and periods in single words, such as `Multi-AZ`,
  `don't` and `S3`. Standalone punctuation does not count.

| Exam | Locale | Stem | Each choice | Main explanation | Each choice explanation |
|---|---|---:|---:|---:|---:|
| CLF-C02 | ja | 24–120 | 2–45 | 30–160 | 15–90 |
| CLF-C02 | zh | 18–90 | 2–40 | 20–130 | 10–75 |
| CLF-C02 | en | 8–42 | 1–16 | 8–65 | 4–40 |
| SAA-C03 | ja | 65–240 | 2–85 | 45–220 | 18–140 |
| SAA-C03 | zh | 50–185 | 2–65 | 35–180 | 14–110 |
| SAA-C03 | en | 24–80 | 1–27 | 14–75 | 6–45 |
| DVA-C03 | ja | 65–240 | 2–85 | 45–220 | 18–140 |
| DVA-C03 | zh | 50–185 | 2–65 | 35–180 | 14–110 |
| DVA-C03 | en | 24–80 | 1–27 | 14–75 | 6–45 |
| AIF-C01 | ja | 35–155 | 2–65 | 22–125 | 12–75 |
| AIF-C01 | zh | 26–125 | 2–55 | 16–100 | 10–62 |
| AIF-C01 | en | 15–60 | 1–25 | 8–45 | 4–28 |

DVA-C03 temporarily uses the same hard length boundaries as SAA-C03, as approved for #669.

The SAA Japanese scenario-writing targets (150–205 characters for stems,
45–75 per option, [#435][435] / [#459][459]) are guidance, not hard limits.
Do not pad a short service name. The [#372 layout measurement](../superpowers/specs/2026-11-21-issue-372-design.md)
is a separate heuristic for selecting long fixtures for layout review.

In the #513 v3 snapshot (`5ac79e8`, 280 unique IDs / 840 localized records),
median SAA hard stems were shorter than normal stems in all locales, while
hard explanations had higher medians. Relaxing only SAA stem and choice
minimums reduced retrospective out-of-range IDs from 102 to 79; loosening
only the hard-stem maximum would have reduced them to 101. These numbers are
design evidence, not reasons to rewrite existing questions.

## Verification and pull request evidence

Use the repository's existing checks. For every new batch record the verified
base/head; compare parsed records and ensure no existing question changed
under an unchanged ID, and all additions are represented in all three locales.
Apply the active batch size, type and difficulty targets; report domain
counts, answer distribution and repeated runs/pairs in ID order. Retain the
existing whole-file single-answer position guard; do not hard-code arbitrary
new answer-letter quotas. Validate length per field, schema, unique IDs,
trilingual parity, primary sources, nonempty relationship fields and link
resolution, and zh punctuation. Human review still checks uniqueness,
difficulty, accuracy and the truth of claims that automated checks cannot
prove.

A future read-only AIDD batch audit can automate the deterministic checks by
comparing base/head and selecting new IDs without rewriting them. It should
test an unchanged ID with an edited record, missing translation and fields,
exact boundary and one unit outside, full-width punctuation, AWS compound
words and rendered Markdown. This documentation change does not install or
modify a verifier.

Include a **Question-bank audit** section in the English PR description:
rulebook followed; base/head and question ID range; totals and Choose two IDs;
difficulty, domain and answer distribution; per-field length validation; no
existing records changed; citations and related IDs checked; zh punctuation;
blind-solve and near-duplicate review; six actual local check results with
durations and CI status. Do not send incomplete or unverified batches.

[435]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/435
[459]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/459
[465]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/465
[469]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/469
[486]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/486
[487]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/487
[492]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/492
[493]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/493
[513]: https://github.com/vincentmango-wen/aws-cert-roadmap-lab/issues/513
