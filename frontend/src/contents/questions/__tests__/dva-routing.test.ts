import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DvaQuestionsPage, dvaListMetadata } from "@/app/(site)/questions/dva-page-data";
import { createDvaQuestionsListPath, createQuestionDetailMetadataInput, getPublishedDvaQuestionsByLocale } from "@/app/(site)/questions/question-detail-data";
import { getPublishedComparisons } from "@/app/(site)/comparisons/comparison-detail-data";
import { getTerms } from "@/app/(site)/terms/term-detail-data";
import { buildQuestionQuizJsonLd } from "@/lib/questionJsonLd";
import { createSearchIndex } from "@/lib/search/catalog";
import sitemap from "@/app/sitemap";
import Ja from "@/app/(site)/questions/page";
import En from "@/app/(site)/en/questions/page";
import Zh from "@/app/(site)/zh/questions/page";

describe("DVA entry, localized routes and related content", () => {
  it.each([["ja", Ja], ["en", En], ["zh", Zh]] as const)("renders DVA routes, four domains, metadata and source links in %s", (locale, Hub) => {
    const path = createDvaQuestionsListPath(locale);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const hub = renderToStaticMarkup(createElement(Hub));
    expect(hub).toContain(`href="${path}"`);
    const list = renderToStaticMarkup(createElement(DvaQuestionsPage, { locale }));
    const select = list.match(/<select[^>]*id="question-category-filter"[^>]*>[\s\S]*?<\/select>/)?.[0];
    expect(select?.match(/<option\b/g)).toHaveLength(5);
    expect(select).toContain("Development with AWS Services");
    expect(select).not.toContain("Cloud Concepts");
    expect(list).toContain("30%");
    expect(list).toContain("26%");
    expect(list.match(/>22%<\/p>/g)).toHaveLength(2);
    expect(dvaListMetadata(locale).alternates?.canonical).toMatch(new RegExp(`${path}$`));
    expect(Object.keys(dvaListMetadata(locale).alternates?.languages ?? {}).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
    const published = getPublishedDvaQuestionsByLocale(locale).slice(0, 50);
    const paths = new Set(sitemap().map(route => new URL(route.url).pathname));
    expect(paths.has(path)).toBe(true);
    expect(published.every(q => paths.has(`${prefix}/questions/${q.questionId}`))).toBe(true);
    const search = createSearchIndex(locale);
    expect(search.filter(entry => entry.type === "question" && entry.href.startsWith(`${prefix}/questions/dva-`)).length).toBeGreaterThanOrEqual(50);
    const terms = new Set(getTerms(locale).map(term => term.termId));
    const comparisons = new Set(getPublishedComparisons(locale).map(comparison => comparison.slug));
    for (const question of published) {
      const detail = createQuestionDetailMetadataInput(locale, question.questionId);
      expect(detail.enableLanguageAlternates).toBe(true);
      expect(buildQuestionQuizJsonLd(question, locale).educationalAlignment).toContainEqual(
        expect.objectContaining({ targetName: "AWS Certified Developer – Associate (DVA-C03)" }),
      );
      expect(question.relatedServices?.every(id => terms.has(id)), question.questionId).toBe(true);
      expect(question.relatedTerms?.every(id => terms.has(id)), question.questionId).toBe(true);
      expect(question.relatedComparisons?.every(id => comparisons.has(id)), question.questionId).toBe(true);
    }
  });
});
