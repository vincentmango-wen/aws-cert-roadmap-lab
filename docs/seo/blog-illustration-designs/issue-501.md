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
