# Issue #498: CLF blog illustration design

The owner approved the [three-locale composition comparison](https://app.slack.com/archives/C0CR5EBERDM/p1797489616593129) in the [issue review thread](https://app.slack.com/archives/C0CR5EBERDM/p1797490035343749). UI UX Designer’s layout and hierarchy and design-handoff guidance informed the designs: one teaching goal, matching information grouped by proximity, and the same reading order and accessible labels on mobile. Pillow renders them with the shared type metrics and service symbols. The approved region map, IAM fork, and budget threshold chart anchor the batch.

| Article | Source sections and teaching goals | Compositions |
| --- | --- | --- |
| 001, Cloud Practitioner roadmap | Learning order and how to revisit the concepts behind an answer | Study stairs; a closed review loop |
| 002, Free Tier portfolio | Check account conditions before building; trace two different requests | Checkpoint sheet; two-lane service map |
| 007, Global infrastructure | Show containment separately from edge delivery; distinguish cache hits from cache misses | Nested region map; cache decision branches |
| 008, Pricing basics | Compare meters rather than dollar amounts; show that idle time may still cost money | Service-specific meter lanes (revised in #603); usage/idle timeline |
| 009, IAM basics | Separate group membership from role assumption; bound a Lambda role's permitted action and resource | Membership inset and separate role; scope fork |
| 010, CloudWatch basics | Show the shapes of metrics, logs, and alarms; choose the service by question | Monitoring panels; question-to-service lookup |
| 022, AWS Budgets | Distinguish actual spend from a separate forecast alert; trace from notification to the resources to inspect | Illustrative threshold plot; narrowing investigation |

The [editable design data](../../../scripts/illustrations/blog-498-design.json) contains exact heading anchors, three-language visible labels and alt text. The [generator](../../../scripts/illustrations/blog-498.py) keeps deliberate composition primitives separate; the global palette, fonts and service symbols do not dictate how the material is arranged. Review each figure at the 240, 288 and 560 CSS-pixel variants. Budget thresholds shown are a conceptual illustration, not account data; an alert does not automatically stop billing.

## PR #603: pricing meters revision

The owner selected [option A](https://app.slack.com/archives/C0CR5EBERDM/p1798171887578099): one distinct colored, outlined row for each service, with both of its own common PAYG meters inside the boundary. The icons distinguish S3 storage and requests, Lambda (Event) invocations and memory × time, and CloudFront viewer transfer and requests. The layouts retain 16 CSS-pixel labels at 240, 288 and 560 px for all three locales. The existing idle-cost illustration and the article text are unchanged. The editable lane renderer is `scripts/illustrations/blog-603-billing-units.py`.
