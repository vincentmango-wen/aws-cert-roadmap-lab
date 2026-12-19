# Issue 528: AWS Sign-In and STS expiry timeline

- **Article:** `blog-029`, opening figure after the lead.
- **Teaching goal:** The interactive sign-in window and one explicitly requested STS credential set end independently. Both numbers are examples, not defaults; the timeline is not drawn to scale.
- **Composition:** Two separate clocks, no connecting arrow. Desktop places both tracks side by side; the two mobile renditions stack them. Labeled endpoints, different start/end shapes, and numbered track headings convey the relationship without depending on color. All labels and the takeaway have equivalent zh, ja, and en versions.
- **Design record:** The composition and responsive hierarchy used UI UX Designer. [Mock delivered](https://app.slack.com/archives/C0CR5EBERDM/p1797507595256929); [owner approval](https://app.slack.com/archives/C0CR5EBERDM/p1797511089118029) required an example marker adjacent to both durations in all three languages.
- **Rendering:** Run `python3 scripts/illustrations/blog-528-sign-in-sts.py`. It reuses the pilot font and STS palette without shipping fonts or changing the renderer. Outputs are progressive 4:4:4 JPEGs at 480×640, 576×584 and 1120×440 pixels. The article uses a localized alternative describing the independent expirations.
- **Evidence boundary:** Drawn from an illustrative sandbox scenario. No account IDs, actual ARNs, role names, credentials, or live console screenshots appear.
