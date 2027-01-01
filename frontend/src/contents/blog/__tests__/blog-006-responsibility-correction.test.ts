import { expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { createBlogDetailMetadataInput } from "../../../app/(site)/blog/blog-detail-data";
import sitemap from "../../../app/sitemap";
import { parseCorrectionNotes } from "../../updates/corrections";
import { aggregateUpdates } from "../../updates/aggregate";
import { readArticleCandidates } from "../../updates/article-sources";
import { isPublicUpdatesPath } from "../../updates/index";

it("publishes one shared-responsibility correction with a scoped restore exercise in every locale", () => {
  const slug = "clf-shared-responsibility-model";
  const date = "2026-12-29";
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
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-006", publishedAt: "2026-06-07", updatedAt: date });
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of [
      "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.BackupRetention.html",
      "https://docs.aws.amazon.com/AmazonS3/latest/userguide/versioning-workflows.html",
      "https://docs.aws.amazon.com/lambda/latest/dg/runtime-management-configure-settings.html",
    ]) expect(correction).toContain(source);
    for (const marker of [
      "0–35", "1–35", "RDS Custom", "Multi-AZ DB cluster", "BackupRetentionPeriod",
      "10:00", "10:15", "10:14", "PubliclyAccessible", "Auto", "Function update", "Manual",
      "https://aws.amazon.com/compliance/shared-responsibility-model/",
      "https://docs.aws.amazon.com/AmazonS3/latest/userguide/delete-marker-replication.html",
      "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/infrastructure-security.html",
    ]) expect(content).toContain(marker);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    for (const target of ["/comparisons/iam-user-vs-role-vs-policy", "/comparisons/security-group-vs-nacl", "/terms/rds"]) {
      expect(content).toContain(`](${prefix}${target})`);
      expect(publicPaths.has(`${prefix}${target}`)).toBe(true);
    }
    for (const figure of ["responsibility-split", "service-boundary"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-07", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-006");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-07", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});
