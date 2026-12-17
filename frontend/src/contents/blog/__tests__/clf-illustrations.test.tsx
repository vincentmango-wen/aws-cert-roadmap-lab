import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  blogDetailLabelsByLocale,
  getBlogPostBySlug,
} from "@/app/(site)/blog/blog-detail-data";
import { BlogPostContent } from "@/components/blog/BlogPostContent";

const locales = ["zh", "en", "ja"] as const;
const illustratedPosts = [
  [
    "aws-cloud-practitioner-roadmap",
    [
      "study-path",
      "practice-loop"
    ]
  ],
  [
    "aws-free-tier-portfolio",
    [
      "free-tier-check",
      "portfolio-flow"
    ]
  ],
  [
    "clf-aws-global-infrastructure",
    [
      "region-az-edge",
      "cloudfront-delivery"
    ]
  ],
  [
    "clf-aws-pricing-basics",
    [
      "billing-units",
      "idle-cost-check"
    ]
  ],
  [
    "clf-iam-basics",
    [
      "identity-types",
      "narrow-permissions"
    ]
  ],
  [
    "clf-monitoring-cloudwatch-basics",
    [
      "metrics-logs-alarms",
      "observability-boundaries"
    ]
  ],
  [
    "aws-budgets-cost-guardrail",
    [
      "budget-thresholds",
      "alert-to-investigation"
    ]
  ]
] as const;

describe.each(illustratedPosts.map(([slug, illustrations]) => ({ slug, illustrations })))(
  "$slug illustrations",
  ({ slug, illustrations }) => {
    it.each(locales)("renders both %s figures with localized alt and responsive JPEGs", (locale) => {
      const post = getBlogPostBySlug(locale, slug)!;
      const html = renderToStaticMarkup(
        <BlogPostContent locale={locale} post={post} labels={blogDetailLabelsByLocale[locale]} />,
      );
      const figures = [...html.matchAll(/<figure[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
      expect(figures).toHaveLength(2);
      let localeBytes = 0;
      for (const [index, illustration] of illustrations.entries()) {
        const base = `/images/blog/${slug}/${illustration}.${locale}`;
        const figure = figures[index];
        expect(figure).toContain("<picture");
        expect(figure).toContain('loading="lazy"');
        expect(figure).toContain('decoding="async"');
        expect(figure).toMatch(/alt="[^"]{20,}"/);
        expect(figure).toContain(`media="(min-width: 680px)" srcSet="${base}-560.jpg 2x"`);
        expect(figure).toContain(`media="(min-width: 360px)" srcSet="${base}-288.jpg 2x"`);
        expect(figure).toContain(`src="${base}-240.jpg"`);
        for (const width of [240, 288, 560]) {
          const jpeg = fs.readFileSync(path.join(process.cwd(), "public", `${base}-${width}.jpg`));
          expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
          localeBytes += jpeg.byteLength;
          expect(jpeg.byteLength).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
        }
      }
      expect(localeBytes).toBeLessThanOrEqual(330 * 1024);
    });
  },
);
