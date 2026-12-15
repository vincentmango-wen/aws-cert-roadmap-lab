import { getArchitectures } from "@/app/(site)/architectures/architecture-detail-data";
import { loadBlogContent } from "@/app/(site)/blog/blog-content-loader";
import { getPublishedBlogPosts } from "@/app/(site)/blog/blog-detail-data";
import { getComparisons } from "@/app/(site)/comparisons/comparison-detail-data";
import { getPublishedQuestionsByLocale, getQuestionCategoryDisplayLabel } from "@/app/(site)/questions/question-detail-data";
import { getTerms } from "@/app/(site)/terms/term-detail-data";
import { createLocalizedPath, getAvailableLocalesForPathname, type Locale } from "@/i18n/locales";
import { isPublishedLocale, isSealedPathname } from "@/i18n/release-gate";
import type { SearchEntry, SearchType } from "./match";
import { isSearchDate } from "./date.mjs";

const objectStorageByLocale = { ja: "オブジェクトストレージ", en: "object storage", zh: "物件儲存" };
const routeByType: Record<SearchType, string> = {
  architecture: "architectures", comparison: "comparisons", blog: "blog", term: "terms", question: "questions",
};

export function createSearchIndex(locale: Locale): SearchEntry[] {
  if (!isPublishedLocale(locale)) return [];
  const records: SearchEntry[] = [];
  const append = (type: SearchType, id: string, title: string, summary: string, keywords?: string[], dates?: { publishedAt?: unknown; updatedAt?: unknown }) => {
    // Only known learning-detail paths are allowed. Reject route separators and test placeholders.
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return;
    const path = `/${routeByType[type]}/${id}` as const;
    const href = createLocalizedPath(locale, path);
    if (!getAvailableLocalesForPathname(path).includes(locale) || isSealedPathname(href)) return;
    records.push({
      type, href, title, summary,
      ...(keywords?.length ? { keywords } : {}),
      ...(isSearchDate(dates?.publishedAt) ? { p: dates.publishedAt } : {}),
      ...(isSearchDate(dates?.updatedAt) ? { u: dates.updatedAt } : {}),
    });
  };

  for (const post of getPublishedBlogPosts(locale)) {
    if (!post.published || post.noIndex) continue;
    // Public detail pages can render fallback Japanese in scaffold mode; search never leaks it.
    const content = loadBlogContent(locale, post.slug);
    if (!content?.frontmatter.published || content.frontmatter.noIndex) continue;
    const { title, description } = content.frontmatter;
    if (title && description) append("blog", post.slug, title, description, undefined, post);
  }
  // Use the actual locale arrays, without architecture fallback or comparison preview injection.
  for (const item of getArchitectures(locale)) {
    if (item.published) append("architecture", item.slug, item.title, item.description, undefined, item);
  }
  for (const item of getComparisons(locale)) {
    if (item.published) append("comparison", item.slug, item.title, item.description, undefined, item);
  }
  for (const term of getTerms(locale) as ReturnType<typeof getTerms> & Array<{ published?: boolean }>) {
    if (term.published === false) continue;
    const keywords = [...new Set([term.shortName, term.termId].filter(Boolean))];
    if (term.termId === "s3") keywords.push(objectStorageByLocale[locale]);
    append("term", term.termId, term.name, term.oneLine || term.summary, keywords, { updatedAt: term.updatedAt });
  }
  for (const question of getPublishedQuestionsByLocale(locale)) {
    if (!question.published) continue;
    append("question", question.questionId, question.questionId.toUpperCase(), question.question, [
      question.exam,
      getQuestionCategoryDisplayLabel(locale, question),
    ], { updatedAt: question.updatedAt });
  }

  return records.sort((left, right) => left.href.localeCompare(right.href));
}
