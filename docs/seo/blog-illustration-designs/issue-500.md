# AWS Lab #500 · editorial illustration handoff (approved)

Design method: use UI UX Designer's Layout, Grid and Hierarchy and Design Handoff guidance to define one instructional focal point per figure, a predictable left/top reading start, visibly related groups, good text contrast, and a responsive/asset verification checklist. Shared colors, surface, typefaces and service icon identities come from the AWS Lab illustration family; the pattern of relationships, not a reusable three-card template, determines each layout. Pillow renders 2× 240/288/560 px CSS widths. No additional fonts/dependencies.

| Article | Figure 1 composition / purpose | Figure 2 composition / purpose |
|---|---|---|
| blog-011 | Paired failure-state comparison: single AZ outage vs standby in another AZ | ALB branch tree and capacity footer separate health routing from ASG capacity |
| blog-012 | VPC nesting shows public ALB and private app | Outbound lanes show private route via NAT, IGW and Internet |
| blog-013 | Private-origin trust boundary, with blocked direct path | Diamond branches cache hit and miss |
| blog-014 | Access-pattern comparison, not a service ranking | Form receipt and one resulting DynamoDB write |
| blog-015 | Topology strips: queue, fan-out, rules | Two deliveries converge on one durable side effect |
| blog-027 | Two gates on opposite sides of authorized execution | Post-execution output cutoff: entire result withheld in this example |

Review checklist: confirm text identical in meaning across zh/ja/en; preserve locale-specific natural alt and the specified placement; check each of the three actual JPEG sizes and legibility at 240px; measure total per article, not the PDF wrapper; scan Chinese alt with the repo's prose scanner and run check:zh-punctuation separately after approval. The article text, metadata, and URLs are unchanged; only standalone image references were added. No icons claim to be an AWS official logo.

The [trilingual design approval](https://app.slack.com/archives/C0CR5EBERDM/p1797494010830499) covers all twelve figures. Opening figures follow the introduction; the AgentCore opening figure follows the opening paragraph inside the first section, before its table. Concept figures sit directly under their section heading. The editable record in `scripts/illustrations/blog-500-design.json` contains all exact localized anchors, titles, and text alternatives.

Generate from the repository root:

```sh
python3 scripts/illustrations/blog-500.py --output /tmp/blog-500-preview
python3 scripts/illustrations/blog-500.py
```

The existing renderer reserves three different fixed slot sizes. Diagrams keep the approved artwork's proportions when placed inside those slots: padding, not stretching or clipping. No renderer, dependencies, fonts, or existing generator code changed. The PR includes screenshots from the actual static output at both desktop and mobile widths, and records all committed compressed sizes.
