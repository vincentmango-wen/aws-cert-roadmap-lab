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

it("exposes an independent VPC routing correction and worked routing example in every locale", () => {
  const slug = "saa-vpc-public-private-subnet";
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
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-012", publishedAt: "2026-06-07", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://docs.aws.amazon.com/vpc/latest/userguide/subnet-route-tables.html",
      "https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateways-regional.html",
      "https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html",
    ]) expect(correction).toContain(source);
    for (const marker of ["10.42.0.0/16", "10.42.10.0/24", "10.42.20.0/24", "10.42.110.0/24", "10.42.120.0/24", "Regional NAT Gateway", "Zonal NAT Gateway", "0.0.0.0/0", "::/0", "443", "8080", "egress-only Internet Gateway"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/vpc", "/comparisons/security-group-vs-nacl", "/architectures/three-tier-vpc"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["subnet-layout", "private-egress"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-07", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-012");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});
