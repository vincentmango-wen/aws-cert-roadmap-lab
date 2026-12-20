# Blog illustration guidelines

Use [blog-028](../../frontend/contents/blog/en/lambda-durable-execution-pause-resume.mdx) as the rendering reference. Images supplement the article; the prose must still explain every step or rule without them.

## What to illustrate

- Use one figure when a reader benefits from seeing a scenario, state transition, sequence, decision fork, or responsibility boundary. Add a second only when it teaches a distinct point; add a third only if an essential decision cannot be understood without it and the reviewer agrees. Do not illustrate every heading.
- Put an opening figure after the introductory paragraph and a concept figure just below its heading. Keep the figure on a standalone Markdown line with blank lines around it. Do not put figures in tables or replace code, examples, or source links.
- Keep the same figure order and meaning in Traditional Chinese, Japanese, and English. Write a short localized title and at most three short supporting lines or phrases (ideally one clause per bullet). Check line breaks at both mobile widths rather than shrinking type to force a fit. Preserve identifiers and official AWS product names.

**Make the illustration visual first and use text as support.** State the one thing the reader should understand before drawing. Use position, paths or arrows, scale, explicit boundaries, or distinct shapes to show that relationship; icons alone are not evidence unless their arrangement communicates it. Limit in-image text to a short title, short labels, units or sample values needed to interpret the visual. Put definitions, steps, exact identifiers not needed on the figure, and caveats in the surrounding article or caption; preserve the takeaway in localized alt text. A reviewer should still be able to identify the main relationship if the explanatory text is hidden. Check all three locales at desktop and both mobile breakpoints, and reflow or simplify crowded designs rather than shrinking type. Use symbols or patterns as well as color, and label illustrative values as examples.

## Format and assets

| Variant (CSS) | Encoded at 2× | Target maximum |
| --- | --- | --- |
| 240 × 320 px | 480 × 640 px | 50 KiB |
| 288 × 292 px | 576 × 584 px | 50 KiB |
| 560 × 220 px | 1120 × 440 px | 65 KiB |

Use editorial diagrams: warm paper `#FFFAF0`, dark ink `#1B2E39`, sparse illustrations, and teal/red or blue accents. Accompany status colors with shapes, symbols, or text. Prefer the locally installed Noto Sans CJK Regular/Bold collection and the locale-appropriate faces (TC, JP, Latin with JP fallback). Start with body labels at 16 CSS px; verify CJK glyph coverage, contrast, and line wrapping. Do not commit fonts.

Save each image as `frontend/public/images/blog/<slug>/<figure>.<locale>-<width>.jpg`. Use progressive optimized JPEG; start around quality 79 with 4:4:4 chroma for text edges. Use flat fills and limit decorative texture before reducing quality; check the 240 CSS-pixel rendition after compressing. Measure each asset and the contribution of all variants. The current renderer chooses one rendition per figure with viewport-based sources and loads lazily. The per-article repository ceiling for two figures (three locales each) is about 0.97 MiB. The initial two pilots use about 1.62 MiB total.

Embed only the 240 file in MDX so the existing blog renderer can derive the responsive sources:

```md
![Localized text alternative](/images/blog/<slug>/<figure>.<locale>-240.jpg)
```

Write an alt sentence for the figure's intent, not a list of its decorative objects. Explain what happens or which two things are compared; keep identifiers when they carry meaning. Use the same language as the page, without “image of”, filename, exam guarantees, or new claims. Avoid square brackets in the alt on this renderer.

## Generation and review

Design every blog figure with **UI UX Designer** (`uiuxdesigner`) before rendering. Start with the article’s teaching goal, then choose a composition that makes its actual relationship, sequence, decision, comparison, or quantity visible. Reuse the palette, fonts, grid, and named service symbols as appropriate, but do not apply one composition template to all articles. A new title, color, or icon does not count as a different composition.

Keep a design record under `docs/seo/blog-illustration-designs/issue-<number>.md`. Identify the source section, teaching goal, composition, the three locales, and review evidence. Link the approved preview or its review thread and record the rendered evidence in the corresponding PR. Keep editable labels and placement with the generator in `scripts/illustrations/`.

Use the existing local Python + Pillow approach in `scripts/illustrations/`. Use the shared service symbols and colors from `blog-diagram-style.py` and the pilot font and wrapping helpers. With Noto Sans CJK Regular and Bold installed under `/usr/share/fonts/opentype/noto/`:

```sh
python3 scripts/illustrations/blog-497-pilot.py --output /tmp/blog-497-preview
python3 scripts/illustrations/blog-497-pilot.py
python3 scripts/illustrations/blog-498.py --output /tmp/blog-498-preview
python3 scripts/illustrations/blog-498.py
```

No generation is required by the site build. Review the three locales at desktop and both mobile breakpoints, confirm alt and correct image source (the Markdown punctuation scanner skips image nodes; separately pass localized Traditional Chinese alt strings through its prose rules), and report the actual compressed bytes for each changed article (all committed variants). Keep authoring scripts editable; commit only the site variants, not contact sheets or raster preview PDFs.

- blog-026: order redelivery after the introduction, partial batch response beneath its heading.
- blog-006: shared responsibility after the introduction, the EC2/Lambda boundary beneath its heading.
