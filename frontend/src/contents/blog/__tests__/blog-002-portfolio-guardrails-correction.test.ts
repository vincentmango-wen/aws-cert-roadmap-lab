import { expect, it } from "vitest";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import { createBlogDetailMetadataInput } from "../../../app/(site)/blog/blog-detail-data";
import { getTermById } from "../../../app/(site)/terms/term-detail-data";
import { blogPosts } from "../blogPosts";
import { parseCorrectionNotes } from "../../updates/corrections";
import { aggregateUpdates } from "../../updates/aggregate";
import { readArticleCandidates } from "../../updates/article-sources";
import { isPublicUpdatesPath } from "../../updates/index";

const slug = "aws-free-tier-portfolio";
const date = "2027-01-01";
const sources = [
  "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html",
  "https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html",
  "https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-access-control.html",
  "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html",
  "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html",
];
const localizedMarkers = {
  en: ["ordinary AWS Budgets alerts can be delayed", "CORS is not authentication", "pay-as-you-go and flat-rate", "regular S3 origin", "500 visits", "6 objects", "20 submissions", "no browser cache"],
  ja: ["通常の AWS Budgets の通知には遅延", "CORS は認証ではなく", "従量課金と定額プラン", "通常の S3 オリジン", "閲覧 500 回", "6 個のオブジェクト", "フォーム送信 20 件", "ブラウザーキャッシュなし"],
  zh: ["一般 AWS Budgets 通知可能延遲", "CORS 不是身分驗證", "按量計費與定額方案", "一般 S3 來源", "500 次瀏覽", "6 個物件", "20 筆聯絡表單", "不使用瀏覽器快取"],
};

it("preserves the original date and correction and publishes one new sourced portfolio guardrail correction in all locales", () => {
  const registry = blogPosts.find(({ postId }) => postId === "blog-002")!;
  expect(registry).toMatchObject({ publishedAt: "2026-06-01", updatedAt: date });
  expect(registry.publicUpdatesDate).toBeUndefined();
  const articles = readArticleCandidates({ blogRegistry: [registry] });
  const inventory = aggregateUpdates({
    articles, announcements: [], today: date,
    isPublicPath: (path, locale) => isPublicUpdatesPath(path, locale, articles),
  });
  for (const locale of ["ja", "en", "zh"] as const) {
    const loaded = loadBlogContent(locale, slug);
    const content = loaded?.content ?? "";
    const notes = parseCorrectionNotes(content, locale);
    expect(notes.errors).toEqual([]);
    expect(notes.entries.map(({ date }) => date)).toEqual([date, "2026-11-09"]);
    const correction = JSON.stringify(notes.entries[0]);
    for (const source of sources) {
      const localizedSource = locale === "en" ? source : source.replace("docs.aws.amazon.com/", `docs.aws.amazon.com/${locale === "zh" ? "zh_tw" : "ja_jp"}/`);
      expect(correction).toContain(localizedSource);
    }
    expect(loaded?.frontmatter).toMatchObject({ postId: "blog-002", publishedAt: "2026-06-01", updatedAt: date });
    expect(createBlogDetailMetadataInput(locale, slug)).toMatchObject({ publishedTime: "2026-06-01", modifiedTime: date });
    const visible = inventory.itemsByLocale[locale].filter(({ id }) => id === "blog:blog-002");
    expect(visible).toHaveLength(1);
    expect(visible[0]).toMatchObject({ date, publishedAt: "2026-06-01", eventKind: "update", changeNotes: { status: "available", entry: { date } } });
  }
});

it("teaches the same synthetic phased portfolio decision and preserves both approved figures and published learning destinations", () => {
  const articles = readArticleCandidates({ blogRegistry: [] });
  for (const locale of ["ja", "en", "zh"] as const) {
    const content = loadBlogContent(locale, slug)?.content ?? "";
    for (const marker of [...localizedMarkers[locale], "100 KB", "3,000", "300 MB", "POST /contact", "HTTP 200", "HTTP 403", "HTTP 400", "PutItem"]) {
      expect(content).toContain(marker);
    }
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const term = getTermById(locale, "aws-budgets");
    expect(term?.termId).toBe("aws-budgets");
    expect(content).toContain(`](${prefix}/terms/aws-budgets)`);
    expect(isPublicUpdatesPath("/architectures/static-site-s3-cloudfront", locale, articles)).toBe(true);
    expect(content).toContain(`](${prefix}/architectures/static-site-s3-cloudfront)`);
    for (const figure of ["free-tier-check", "portfolio-flow"]) {
      expect(content).toContain(`/images/blog/${slug}/${figure}.${locale}-240.jpg`);
    }
  }
});
