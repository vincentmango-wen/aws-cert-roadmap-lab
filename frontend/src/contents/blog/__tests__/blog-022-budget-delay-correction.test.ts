import { expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { createBlogDetailMetadataInput } from "../../../app/(site)/blog/blog-detail-data";
import sitemap from "../../../app/sitemap";
import { parseCorrectionNotes } from "../../updates/corrections";
import { aggregateUpdates } from "../../updates/aggregate";
import { readArticleCandidates } from "../../updates/article-sources";
import { isPublicUpdatesPath } from "../../updates/index";

it("publishes the independent delayed-budget correction and reproducible threshold example in every locale", () => {
  const slug = "aws-budgets-cost-guardrail";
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
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-022", publishedAt: "2026-06-07", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
      "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-controls.html",
      "https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/",
    ]) expect(correction).toContain(source);
    for (const marker of [
      "USD 4", "USD 5", "USD 8", "USD 10", "USD 12",
      "Actual", "Forecasted", "8–12", "Cost Explorer", "Budget Actions",
      "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-action-block-bedrock.html",
      "https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html",
    ]) expect(content).toContain(marker);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/terms/aws-budgets", "/terms/cost-explorer", "/terms/cloudwatch"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["budget-thresholds", "alert-to-investigation"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-07", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-022");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});
