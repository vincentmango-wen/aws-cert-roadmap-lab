# Practice-question answer formats

## Backward compatibility

The existing A–D JSON and single-answer player remain unchanged. A single-answer question omits `questionType` or explicitly sets it to `"single"`, stores one A–D `correctChoiceId`, and never includes `correctChoiceIds`.

A Choose two question sets `"questionType": "multiple"`, provides exactly five choices in A–E order and stores exactly two distinct IDs in `correctChoiceIds`. Do not add `correctChoiceId` to this format. Every choice has an explanation, including the two correct choices. The three translations must agree on the question type, choice IDs and answer set. Answer array order is immaterial; rendering uses choice order.

## Behavior and verification

The player uses native checkboxes with a two-choice limit and permits deselection. Submit is disabled until two choices are selected. Grading compares the exact answer set, with no partial credit. Retry clears selection and the result. The two correct choices are present in the initially collapsed HTML explanation; static checks verify each text in the answer summary. The existing Quiz markup continues to use a singular accepted answer for single-answer items and lists two accepted answers for Choose two. Search indexes still omit answer data.

The frontend format, parity and integrity tests and AIDD content checks enforce these rules. Keep fixture items out of the published bank. Daily sets remain all single-answer until the player/data and authoring-template PRs both merge into dev and are verified. After that, the site editorial target is 25 single-answer and 5 Choose two items per batch of 30. This is not an AWS exam composition or scoring claim. See the official [SAA-C03 exam guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html) for AWS question types.
