import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  blogDetailLabelsByLocale,
  getBlogPostBySlug,
} from "@/app/(site)/blog/blog-detail-data";
import { BlogPostContent } from "@/components/blog/BlogPostContent";

function getProgressiveJpegDimensions(jpeg: Buffer): [width: number, height: number] {
  for (let offset = 2; offset + 4 <= jpeg.length;) {
    if (jpeg[offset] !== 0xff || jpeg[offset + 1] === 0xda) break;
    if (jpeg[offset + 1] === 0xff) {
      offset += 1;
      continue;
    }
    const length = jpeg.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > jpeg.length) break;
    if (jpeg[offset + 1] === 0xc2 && length >= 8) {
      return [jpeg.readUInt16BE(offset + 7), jpeg.readUInt16BE(offset + 5)];
    }
    offset += 2 + length;
  }
  throw new Error("No progressive JPEG frame header found.");
}

const locales = ["zh", "en", "ja"] as const;
const illustratedPosts = [
  [
    "s3-cloudfront-static-site",
    [
      "private-origin-flow",
      "static-export-check"
    ]
  ],
  [
    "lambda-api-gateway-beginner",
    [
      "api-and-code-boundary",
      "cors-browser-boundary"
    ]
  ],
  [
    "aws-portfolio-serverless-architecture",
    [
      "mvp-static-dynamic",
      "mvp-guardrail-check"
    ]
  ],
  [
    "github-actions-oidc-deploy",
    [
      "oidc-short-lived-session",
      "verified-deployment-flow"
    ]
  ],
  [
    "serverless-contact-api-flow",
    [
      "contact-validation-save",
      "storage-vs-logs"
    ]
  ],
  [
    "lambda-cloudwatch-logs-check",
    [
      "safe-operational-logs",
      "incident-request-correlation"
    ]
  ]
] as const;

describe.each(illustratedPosts.map(([slug, illustrations]) => ({ slug, illustrations })))(
  "$slug illustrations",
  ({ slug, illustrations }) => {
    it.each(locales)("renders the expected %s figures with localized alt and responsive JPEGs", (locale) => {
      const post = getBlogPostBySlug(locale, slug)!;
      const html = renderToStaticMarkup(
        <BlogPostContent locale={locale} post={post} labels={blogDetailLabelsByLocale[locale]} />,
      );
      const figures = [...html.matchAll(/<figure[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
      expect(figures).toHaveLength(illustrations.length);
      if (slug === "github-actions-oidc-deploy") {
        expect(html).not.toContain("pinned-manual-release");
      }
      let localeBytes = 0;
      for (const [index, illustration] of illustrations.entries()) {
        const base = `/images/blog/${slug}/${illustration}.${locale}`;
        const figure = figures[index];
        expect(figure).toContain("<picture");
        expect(figure).toContain('loading="lazy"');
        expect(figure).toContain('decoding="async"');
        expect(figure).toMatch(/alt="[^"]{20,}"/);
        for (const [width, height, attributes] of [
          [240, 320, `src="${base}-240.jpg"`],
          [288, 292, `media="(min-width: 360px)" srcSet="${base}-288.jpg 2x"`],
          [560, 220, `media="(min-width: 680px)" srcSet="${base}-560.jpg 2x"`],
        ] as const) {
          const element = figure.match(/<(?:img|source)\b[^>]*>/g)?.find((tag) => tag.includes(attributes));
          expect(element).toContain(`width="${width}" height="${height}"`);
          const jpeg = fs.readFileSync(path.join(process.cwd(), "public", `${base}-${width}.jpg`));
          expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
          expect(getProgressiveJpegDimensions(jpeg)).toEqual([width * 2, height * 2]);
          localeBytes += jpeg.byteLength;
          expect(jpeg.byteLength).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
        }
      }
      expect(localeBytes).toBeLessThanOrEqual(330 * 1024);
    });
  },
);
