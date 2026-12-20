# Issue 528, article 3: S3 Tables replication metrics

- **Article:** `blog-031`. [Owner approval of graphical v2 and the illustration guideline](https://app.slack.com/archives/C0CR5EBERDM/p1797752488690069). Three distinct checks justified the approved third figure. None of the diagrams replaces the text, exact AWS field names, or caveats.
- **Figure 1, metric location:** Region columns intersect an account boundary. Both Region groups of metric symbols sit in the source account; only the data-replication arrow enters the destination account.
- **Figure 2, signal interpretation:** Three aligned tracks use a line, bars and discrete shapes. A sample 180→360 seconds crosses the 300-second threshold; 2→8 is the pending trend, 0→1 is a separate failure observation, and an open dash is missing data, not zero. The samples are illustrative, not a service measurement or guarantee.
- **Figure 3, alarm triage:** Alarm → verify account/Region → narrow bucket/namespace/table → separate failure status investigation from backlog recheck. The article also covers the insufficient-data branch and checking a known replica marker.
- **Generation:** Run `python3 scripts/illustrations/blog-528-s3-tables-metrics.py` with Pillow and the existing font environment, or add `--output /tmp/s3-tables-figures`. Outputs are progressive 4:4:4 JPEG at 480×640, 576×584 and 1120×440. Source art is original vector-like Python drawing, not AWS Console screenshots.

## Shared fact sheet

| Topic | Shared fact across zh, ja and en |
| --- | --- |
| Launch and availability | Announced December 8, 2026; available where S3 Tables replication is available. [AWS announcement](https://aws.amazon.com/about-aws/whats-new/2026/12/s3-tables-cloudwatch-metrics/) |
| Account and Region | All three metrics into the source account even across accounts. Use the destination bucket Region for latency and pending; the source Region for failure. [AWS metrics guide](https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-tables-replication-metrics.html) |
| Dimensions | Four source fields and three destination fields; `ALL/ALL` → `orders/ALL` → `orders/events` changes just two dimensions and keeps the destination fixed. Maximum lag, Sum pending, Sum failed tables; opt-in tables only. |
| Practice | Example RPO of 300 seconds, latency threshold Maximum > 300, independent failure Sum > 0, pending trend and missing-data check. Evoke only synthetic observations; no production tests or use of real account values. |
| Learning path | S3 and CloudWatch in each site's glossary plus AWS replication and metrics guides. |

Clean prose: zh 1,678 and ja 2,688 visible graphemes; en 771 words. The 27 renditions total 888,383 bytes.
