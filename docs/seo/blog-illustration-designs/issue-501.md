# Issue #501 · Content-led illustration design
[Trilingual v2 preview review and approval](https://app.slack.com/archives/C0CR5EBERDM/p1797494011931299).

Used UI UX Designer layout, grid and hierarchy and design handoff. Composition decision: one focal relationship per figure; aligned responsive geometry, 8px-like gutters, text labels in addition to color; desktop follows the event/data flow, mobile stacks in reading order. Existing #497 warm paper, Noto Sans CJK, original service glyphs and corresponding colors. Icons and palette repeat, but no common composition is imposed.

- 003: cache hit loop / private OAC miss topology; separate two-path publication acceptance check.
- 004: request path with service-role annotations; browser CORS boundary with explicitly labeled decisions.
- 021: static reading vs contact submission swimlanes; operational checklist.
- 023: OIDC trust request/short-lived credential exchange; pinned manual release timeline and separate unapproved-schedule banner (only placeholders, no real account or role values).
- 024: validation and persistence decision fork; operational data vs sensitive record split.
- 025: safe logging redaction pair; incident triage correlation ladder.

Assets use 2× progressive JPEG variants for 240, 288 and 560 CSS pixels. Each placement and localized alt sentence is editable in [the design data](../../../scripts/illustrations/blog-501-design.json). The existing heading and article text are preserved. Build and render evidence is recorded in the PR.

Regenerate with `python3 scripts/illustrations/blog-501.py`, using the same Noto Sans CJK and Pillow setup as the [shared guidelines](../blog-illustration-guidelines.md).

### blog-023 follow-up: generic deployment verification (#521 / PR #527)

- Source: the deployment-flow section of the revised OIDC article (ZH, JA, EN). The lifecycle of the token remains in the first illustration; the second illustrates what to verify before and after using credentials.
- Composition selected with UI UX Designer: three numbered checkpoints, stacked at both mobile widths and horizontal at desktop. The approved build artifact is the input to the action; the reader-facing result is a separate verification step. Sequence is indicated by arrows and numbers as well as color. Labels and alt text are localized in `scripts/illustrations/blog-501-design.json`.
- Scope: no project-specific triggers, refs, environment names, release schedule, or identifiers. The [review discussion](https://github.com/vincentmango-wen/aws-cert-roadmap-lab/pull/527) describes the approved replacement direction. Screenshots and encoded sizes are recorded with PR #527.

### blog-003 follow-up: unsigned origin verification (#521)

- Source: the implementation and retrieval acceptance sections of the revised S3 + CloudFront static-site guide. The [owner-approved three-locale mock in the #521 review thread](https://app.slack.com/archives/C0CR5EBERDM/p1797491495840159) keeps the first private-origin-flow illustration unchanged.
- The second figure now distinguishes the static-export pipeline (`Next.js → out/ → private S3`) from two unsigned viewer GET checks: a valid public CloudFront object is expected to return HTTP 200, and a direct regular S3 REST request for the same known object is expected to return HTTP 403. The browser icons, arrows, check/cross shapes, status codes and separate rows show this even without color. It does not imply that an authorized operator's signed request is denied; that distinct access case is explained in the prose.
- Composition with UI UX Designer: stacked mobile lanes, independent side-by-side desktop groups, 16 CSS px or larger labels, warm paper and the existing palette. The first figure's nine JPEGs remain byte-for-byte unchanged; only the second figure's nine variants are replaced. All assets and alt labels retain the existing responsive dimensions and localized meaning.
- Regenerate the revised second figure independently with `python3 scripts/illustrations/blog-003-static-export-check.py --output <destination>`; the shared `blog-501.py` generator also delegates this figure to the same renderer. Editable copy is in `blog-501-design.json`. The accepted mock was rendered at JPEG quality 79 with 4:4:4 chroma and progressive encoding.
