# Choose two practice-question authoring template

Use this shared template for original three-language practice content after the #465 format/player PR **and this template PR** are merged into dev and verified. Until then, every new daily question remains single-answer. After activation, each daily batch of 30 has 25 single-answer questions and 5 Choose two questions (about 17%). This is a site editorial target, not an AWS exam composition or grading claim.

## 1. Stem and requirements

- Use one clear scenario with testable requirements, explicit constraints, and a decisive tradeoff. State which two actions or statements to choose. Do not copy or translate sample exam items.
- Put the choice count in the player using the question type (繁中「選出兩個答案」, 日本語「2つ選択してください」, English “Choose two answers”). Keep any prompt in the stem natural rather than repeating the UI instruction.
- Specify whether both selections must work together to satisfy the requirements, or whether they independently meet a condition. Do not silently switch between those meanings across locales.

## 2. Exactly five choices and two correct IDs

- Provide A, B, C, D and E in that order. Include exactly two correct choices and three plausible distractors. Each distractor must fail a stated requirement for a specific reason.
- Keep choices comparable in tone, length and form. Avoid wording that gives the answer away, duplicate meanings, or a third defensible choice. Avoid “all/none of the above.”
- Record `"questionType": "multiple"` and `"correctChoiceIds": ["B", "E"]` (example IDs only). Never include the single-answer `correctChoiceId` on the same item. Both correct IDs must be selected to earn credit; no partial score.
- Retain the same letter-to-meaning mapping, two correct IDs, exam/domain and publishing state in zh, ja and en. Reordering the correct ID array does not affect grading.

## 3. Explanations and official references

- Start with the reason the exact pair meets the requirements. Provide all five `choiceExplanations` (mark each correct choice with `正確。` / `正解。` / `Correct.`). Explain the failed requirement for each distractor.
- Add a practical note that separates real-world nuance from the stem constraints. Use AWS primary sources that support both correct choices; link more than one when one document cannot substantiate both.
- Blind-solve each localized stem and all five choices before reading the key. Confirm the same unique pair in all three locales, and check against existing questions for scenario and concept duplication. Review repeated obvious key pairs across the new batch as a cue, not a quota.

## 4. Original drafting scaffold

| Field | What to fill |
| --- | --- |
| Question dry-run | An operator must block public access to a bucket and deny non-TLS object requests. Which two controls directly satisfy these requirements? |
| A | Enable versioning (retains versions, not access control). |
| B | Enable S3 Block Public Access (addresses public access). |
| C | Shorten the object retention period (does not enforce transport). |
| D | Enable server access logging (records requests, does not block them). |
| E | Deny requests with `aws:SecureTransport` equal to `false` in the bucket policy (enforces secure transport). |
| Key | B and E; no credit for a partially correct pair. |
| Sources | [S3 Block Public Access](https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html) and [S3 policy keys](https://docs.aws.amazon.com/AmazonS3/latest/userguide/amazon-s3-policy-keys.html). |

This scaffold is documentation only. Do not add it to a published question bank.
