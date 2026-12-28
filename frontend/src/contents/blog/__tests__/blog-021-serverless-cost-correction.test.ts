import { afterAll, expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { createBlogDetailMetadataInput } from "../../../app/(site)/blog/blog-detail-data";
import sitemap from "../../../app/sitemap";
import { parseCorrectionNotes } from "../../updates/corrections";
import { aggregateUpdates } from "../../updates/aggregate";
import { readArticleCandidates } from "../../updates/article-sources";
import { isPublicUpdatesPath } from "../../updates/index";

const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
process.env.NEXT_PUBLIC_SITE_URL = "https://www.aws-cert-roadmap-lab.com";
afterAll(() => {
  if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
});

it("exposes an independent serverless cost correction and worked cost example in every locale", () => {
  const slug = "aws-portfolio-serverless-architecture";
  const date = "2026-12-28";
  const articles = readArticleCandidates();
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  const publicPaths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
  for (const locale of ["ja", "en", "zh"] as const) {
    const loaded = loadBlogContent(locale, slug);
    const content = loaded?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes).toMatchObject({ errors: [], entries: [{ date }] });
    expect(notes.entries).toHaveLength(1);
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-021", publishedAt: "2026-06-07", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://aws.amazon.com/s3/pricing/",
      "https://aws.amazon.com/lambda/pricing/",
      "https://aws.amazon.com/dynamodb/pricing/",
      "https://aws.amazon.com/cloudfront/pricing/",
    ]) expect(correction).toContain(source);
    for (const marker of ["POST /contact", "10,000", "100", "256 MB", "0.2", "5 GB-s", "Provisioned Concurrency", "HTTP 400", "HTTP 201", "PutItem", "CloudWatch"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/lambda", "/architectures/serverless-api-basic"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["mvp-static-dynamic", "mvp-guardrail-check"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-07", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-021");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});
