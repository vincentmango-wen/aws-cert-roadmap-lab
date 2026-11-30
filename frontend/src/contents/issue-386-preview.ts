import type { Comparison } from "@/types/comparison";
import type { Announcement, ArticleCandidate } from "./updates/types";

// Review fixture only. Never write these values back to publication sources.
export const issue386PreviewDate = "2026-11-29";
const comparisonId = "cmp-016";
const comparisonSlug = "sqs-standard-vs-fifo";

export function isIssue386Preview(): boolean {
  return process.env.VERCEL === "1"
    && process.env.VERCEL_ENV === "preview"
    && process.env.VERCEL_GIT_COMMIT_REF === "codex/386-waf-sqs-content";
}

export function preview386Comparisons(values: Comparison[]): Comparison[] {
  if (!isIssue386Preview()) return values;
  return values.map((value) => value.comparisonId === comparisonId
    && value.slug === comparisonSlug && !value.published && value.publishedAt === ""
    ? { ...value, published: true, publishedAt: issue386PreviewDate }
    : value);
}

export function preview386Updates(articles: ArticleCandidate[], announcements: Announcement[]) {
  if (!isIssue386Preview()) return { articles, announcements };
  return {
    articles: articles.map((article) => {
      if (article.kind !== "comparison" || article.id !== comparisonId || article.slug !== comparisonSlug) return article;
      const copy = structuredClone(article);
      for (const translation of Object.values(copy.translations)) {
        if (!translation.published && translation.publishedAt === "") {
          translation.published = true;
          translation.publishedAt = issue386PreviewDate;
        }
      }
      return copy;
    }),
    announcements: announcements.map((value) => value.id === "waf-pricing-correction"
      && !value.published && value.date === ""
      ? { ...structuredClone(value), published: true, date: issue386PreviewDate }
      : value),
  };
}
