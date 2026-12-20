# Issue 528, article 2: Java on Elastic Beanstalk Cluster Mode

- **Article:** `blog-030`. The first figure follows the Maven ZIP through CodeBuild and ECR to the Beanstalk/EKS environment, then contrasts it with the HTTPS request path. The second figure separates image processing, readiness, and the contract check or trace. The nearest separate site resources explain CodeBuild as a build service and ECR as an image registry; neither supplies this end-to-end release decision or evidence chain.
- **Composition and review:** Designed using UI UX Designer. [Owner-approved desktop and mobile preview, zh/ja/en](https://app.slack.com/archives/C0CR5EBERDM/p1797742739513599). The site renditions adapt the approved three numbered lanes into two figures so the labels remain readable in the existing responsive renderer. Build direction, private client path, and verification conditions have the same order in all three locales. Diagrams use color and numbered, distinct panels; alt sentences carry the learning point.
- **Rendering:** Run `python3 scripts/illustrations/blog-528-cluster-java.py` with the existing Pillow/Noto font environment, or add `--output /tmp/cluster-java-preview`. The script writes only the 480×640, 576×584 and 1120×440 progressive 4:4:4 JPEGs. It checks per-variant and article budgets; no renderer, CSS, workflow or fonts are changed.

## Shared fact sheet for zh / ja / en

| Decision or receipt | Same fact in all three editions | Primary source |
| --- | --- | --- |
| GA and Region | September 17, 2026; commercial Regions with Elastic Beanstalk, with CodeBuild additionally required for source builds. Tokyo appears in both service lists. | [GA announcement](https://aws.amazon.com/about-aws/whats-new/2026/09/elastic-beanstalk-cluster-mode/), [Beanstalk endpoints](https://docs.aws.amazon.com/general/latest/gr/elasticbeanstalk.html), [CodeBuild endpoints](https://docs.aws.amazon.com/general/latest/gr/codebuild.html) |
| Build boundary | ZIP with root Maven POM; explicit buildpack builder and build role; source ZIP through CodeBuild to ECR. A provided image uses a separate API path and can be `UNPROCESSED`. | [Cluster application versions](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/beanstalk-cluster-app-versions.html) |
| Request boundary | VPC-reachable client, internal HTTPS ALB and Java replica; private ingress is not a substitute for the required outbound route. | [Cluster networking](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/configuring-cluster-networking.html) |
| Expected test contract | `v2` processed and digest recorded; environment and readiness checked; `DEMO-001` returns HTTP 200 with v2; one sandbox-only 500 gets separately correlated in the configured trace backend. | [Monitoring Cluster environments](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/monitoring-cluster-environments.html) |
| Failure and cost | Stop on failed build/readiness/contract, preserve v1 and its image for rollback; review underlying resource costs. No live AWS run, performance measurement, or exam claim. | [Pricing](https://aws.amazon.com/elasticbeanstalk/pricing/) |

Clean prose (Markdown AST, excluding reference links and code): zh 1,957 graphemes; ja 3,341 graphemes; en 797 words. The 18 JPEGs total 891,500 bytes.
The CodeBuild/ECR site glossary paths and the two additional non-blog AWS guides are included in all three editions. Neither the preview nor the site illustrations show actual credentials, network identifiers, account details or user records.
