# Issue #610 — W51 visual-first redraw

Approved preview v1: [review and approval](https://app.slack.com/archives/C0CR5EBERDM/p1798276095740819).
Follow-up of #528; no technical correction or publication-history change. The three compositions were designed with UI UX Designer and reviewed as decoded JPEGs at 560, 288 and 240 CSS pixels in Traditional Chinese, Japanese and English.

| Article / figure | Source section and teaching goal | Composition | Total JPEG bytes |
| --- | --- | --- | ---: |
| blog-029 / timeline | Opening figure, followed by the sandbox example distinguishing Sign-In and STS expiry | Aligned independent tracks, ticks, separated endpoints, dashed expired segment and cross; caption identifies illustrative times and scale | 234606 |
| blog-030 / paths | Opening figure, supports the separate build and user-request paths | Maven ZIP → CodeBuild → ECR → EKS Pods, and separate client → internal ALB → same EKS Pods; mobile folds the build route | 444757 |
| blog-030 / checks | Require three independent checks | Three separate pictograms for image digest, readiness, response and trace, without arrows or sequence numbering; caption explicitly identifies expected evidence | 308883 |

All 27 site variants match the approved v1 SHA-256 manifest byte-for-byte, use the existing localized fonts, 2× progressive optimized JPEGs, and remain below the 50/50/65 KiB per-variant targets. blog-029 totals 234606 B; blog-030 totals 753640 B (0.719 MiB). Alt and caption changes are localized; all other prose, original dates and publication records are preserved.

Editable source: `scripts/illustrations/blog-610.py`; use `--output /tmp/blog-610-preview` to regenerate outside the site, or omit for site variants. The historical #528 generators and design records are retained.
