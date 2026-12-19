import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createAifQuestionsListPath, getPublishedQuestionsByLocale, getPublishedAifQuestionsByLocale, getQuestionStaticParams } from "@/app/(site)/questions/question-detail-data";
import { getDictionary } from "@/i18n/dictionaries";
import sitemap from "@/app/sitemap";
import { buildQuestionQuizJsonLd } from "@/lib/questionJsonLd";
import { aggregateUpdates } from "@/contents/updates/aggregate";
import { isPublicUpdatesPath } from "@/contents/updates";
import JaIndex from "@/app/(site)/questions/page";
import EnIndex from "@/app/(site)/en/questions/page";
import ZhIndex from "@/app/(site)/zh/questions/page";
import { AifQuestionsPage, aifListMetadata } from "@/app/(site)/questions/aif-page-data";
import { getAvailableLocalesForPathname } from "@/i18n/locales";
import { announcements } from "@/contents/updates/announcements";

const counts = [6, 7, 9, 4, 4];
const categories = ["Fundamentals of AI and ML", "Fundamentals of GenAI", "Applications of Foundation Models", "Guidelines for Responsible AI", "Security, Compliance, and Governance for AI Solutions"] as const;

describe("AIF-C01 batch #369", () => {
  it.each(["ja", "en", "zh"] as const)("registers all 30 original questions, labels and routes in %s", (locale) => {
    const questions = getPublishedAifQuestionsByLocale(locale);
    const originalIds = Array.from({ length: 30 }, (_, index) => `aif-c01-${String(index + 1).padStart(3, "0")}`);
    const originalIdSet = new Set(originalIds);
    const originalBatch = questions.filter((q) => originalIdSet.has(q.questionId));
    expect(originalBatch.map((q) => q.questionId)).toEqual(originalIds);
    expect(categories.map((category) => originalBatch.filter((q) => q.category === category).length)).toEqual(counts);
    expect(originalBatch.every((q) => q.exam === "AIF-C01" && q.choices.length === 4 &&
      q.choices.filter((choice) => choice.choiceId === q.correctChoiceId).length === 1 &&
      Object.keys(q.choiceExplanations ?? {}).length === 4 && (q.officialDocs?.length ?? 0) > 0)).toBe(true);
    expect(new Set(getPublishedQuestionsByLocale(locale).map((q) => q.questionId)).size).toBe(getPublishedQuestionsByLocale(locale).length);
    expect(getQuestionStaticParams(locale)).toContainEqual({ questionId: "aif-c01-030" });
    expect(categories.every((category) => getDictionary(locale).questions.categoryLabels[category]?.length)).toBe(true);
    expect(createAifQuestionsListPath(locale)).toBe(`${locale === "ja" ? "" : "/" + locale}/questions/aif`);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const listRoute = createAifQuestionsListPath(locale);
    expect(isPublicUpdatesPath("/questions/aif", locale)).toBe(true);
    const routes = new Set(sitemap().map((route) => new URL(route.url).pathname));
    expect(routes.has(listRoute)).toBe(true);
    expect(questions.every((q) => routes.has(`${prefix}/questions/${q.questionId}`))).toBe(true);
    expect(aifListMetadata(locale).alternates?.canonical).toMatch(new RegExp(`${listRoute}$`));
    expect(Object.keys(aifListMetadata(locale).alternates?.languages ?? {}).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
    expect(getAvailableLocalesForPathname(listRoute)).toEqual(expect.arrayContaining(["ja", "en", "zh"]));
    expect(getAvailableLocalesForPathname(`${prefix}/questions/aif-c01-001`)).toEqual(expect.arrayContaining(["ja", "en", "zh"]));
    for (const question of originalBatch) {
      const quiz = buildQuestionQuizJsonLd(question, locale);
      expect(quiz.educationalAlignment).toContainEqual(expect.objectContaining({ targetName: "AWS Certified AI Practitioner (AIF-C01)" }));
      expect(quiz.hasPart).toMatchObject([{ acceptedAnswer: { text: question.choices.find((c) => c.choiceId === question.correctChoiceId)?.text } }]);
    }
  });
  it.each([["ja", JaIndex], ["en", EnIndex], ["zh", ZhIndex]] as const)("%s index links to the list and shows only AIF category options", (locale, Index) => {
    const index = renderToStaticMarkup(createElement(Index));
    expect(index).toContain(`href="${createAifQuestionsListPath(locale)}"`);
    expect(Object.keys(aifListMetadata(locale).alternates?.languages ?? {}).sort()).toEqual(["en", "ja", "x-default", "zh-Hant"]);
    const list = renderToStaticMarkup(createElement(AifQuestionsPage, { locale }));
    const categorySelect = list.match(/<select[^>]*id="question-category-filter"[^>]*>[\s\S]*?<\/select>/)?.[0];
    expect(categorySelect).toBeDefined();
    expect(categorySelect?.match(/<option\b/g)).toHaveLength(6); // all plus five exam domains
    expect(categorySelect).toContain("Fundamentals of GenAI");
    expect(categorySelect).not.toContain("Cloud Concepts");
  });

  it("keeps answer, choice, category and difficulty structure equivalent across locales", () => {
    const shape = (locale: "ja" | "en" | "zh") => getPublishedAifQuestionsByLocale(locale).map(({ questionId, correctChoiceId, correctChoiceIds, category, domain, difficulty, choices }) =>
      ({ questionId, correctChoiceId, correctChoiceIds, category, domain, difficulty, choices: choices.map((c) => c.choiceId) }));
    expect(shape("zh")).toEqual(shape("ja"));
    expect(shape("en")).toEqual(shape("ja"));
  });
  it("registers a tri-language question-bank announcement", () => {
    expect(announcements.find((entry) => entry.id === "aif-c01-001-030")).toMatchObject({
      date: "2026-11-21", category: "question-bank", translations: { zh: expect.any(Object), ja: expect.any(Object), en: expect.any(Object) }, links: [{ path: "/questions/aif" }],
    });
    const publish = aggregateUpdates({ articles: [], announcements, today: "2026-11-21", isPublicPath: (target, language) => isPublicUpdatesPath(target, language) });
    for (const locale of ["ja", "en", "zh"] as const) {
      expect(publish.itemsByLocale[locale].find((item) => item.id === "announcement:aif-c01-001-030")?.links).toMatchObject([
        { href: createAifQuestionsListPath(locale) },
      ]);
    }
  });
});

describe("AIF-C01 daily batch #457", () => {
  const ids = Array.from({ length: 30 }, (_, i) => `aif-c01-${String(31 + i).padStart(3, "0")}`);
  const idSet = new Set(ids);
  const newCounts = [6, 7, 8, 4, 5];
  const noticeId = "aif-c01-031-060";
  const date = "2026-12-14";

  it.each(["ja", "en", "zh"] as const)("registers the additions, static routes and quiz data in %s", (locale) => {
    const batch = getPublishedAifQuestionsByLocale(locale).filter((q) => idSet.has(q.questionId));
    expect(batch.map((q) => q.questionId)).toEqual(ids);
    expect(categories.map((category) => batch.filter((q) => q.category === category).length)).toEqual(newCounts);
    const params = new Set(getQuestionStaticParams(locale).map((p) => p.questionId));
    for (const question of batch) {
      expect(params.has(question.questionId)).toBe(true);
      expect(question.choices.map((choice) => choice.choiceId)).toEqual(["A", "B", "C", "D"]);
      expect(Object.keys(question.choiceExplanations ?? {}).sort()).toEqual(["A", "B", "C", "D"]);
      expect(buildQuestionQuizJsonLd(question, locale).hasPart).toMatchObject([
        { acceptedAnswer: { text: question.choices.find((c) => c.choiceId === question.correctChoiceId)?.text } },
      ]);
    }
  });

  it.each(["ja", "en", "zh"] as const)("shows exactly one localized announcement on its date in %s", (locale) => {
    expect(announcements.filter((entry) => entry.id === noticeId)).toMatchObject([
      { category: "question-bank", eventKind: "new", published: true, date },
    ]);
    const get = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
      .itemsByLocale[locale].filter((item) => item.id === `announcement:${noticeId}`);
    expect(get("2026-12-13")).toEqual([]);
    expect(get(date)).toMatchObject([{ links: [{ href: createAifQuestionsListPath(locale) }] }]);
  });
});

describe("AIF-C01 daily batch #510", () => {
  const ids = Array.from({ length: 30 }, (_, index) => `aif-c01-${String(index + 61).padStart(3, "0")}`);
  const idSet = new Set(ids);
  const chooseTwo = new Set(["aif-c01-066", "aif-c01-073", "aif-c01-082", "aif-c01-086", "aif-c01-090"]);
  it.each(["ja", "en", "zh"] as const)("exports 30 new questions with the expected 25/5 split in %s", (locale) => {
    const batch = getPublishedAifQuestionsByLocale(locale).filter((question) => idSet.has(question.questionId));
    const routes = new Set(getQuestionStaticParams(locale).map(({ questionId }) => questionId));
    expect(batch.map(({ questionId }) => questionId)).toEqual(ids);
    expect(categories.map(category => batch.filter(question => question.category === category).length)).toEqual([6, 7, 9, 4, 4]);
    expect(batch.filter(question => question.questionType === "multiple").map(({ questionId }) => questionId)).toEqual([...chooseTwo]);
    for (const question of batch) {
      expect(routes.has(question.questionId)).toBe(true);
      const quiz = buildQuestionQuizJsonLd(question, locale);
      if (question.questionType === "multiple") {
        const answers = question.choices.filter(choice => question.correctChoiceIds.includes(choice.choiceId));
        expect(question.choices.map(({ choiceId }) => choiceId)).toEqual(["A", "B", "C", "D", "E"]);
        expect(answers).toHaveLength(2);
        for (const relations of [question.relatedServices, question.relatedTerms, question.relatedComparisons, question.tags]) {
          expect(relations?.length).toBeGreaterThan(0);
        }
        expect(quiz.hasPart).toMatchObject([{ answerCount: 2, acceptedAnswer: answers.map(({ text }) => ({ text })) }]);
      } else {
        expect(question.choices.map(({ choiceId }) => choiceId)).toEqual(["A", "B", "C", "D"]);
        expect(quiz.hasPart).toMatchObject([{ answerCount: 1, acceptedAnswer: { text: question.choices.find(choice => choice.choiceId === question.correctChoiceId)?.text } }]);
      }
    }
    const publicResults = aggregateUpdates({ articles: [], announcements, today: "2026-12-17", isPublicPath: isPublicUpdatesPath });
    expect(publicResults.itemsByLocale[locale].filter(item => item.id === "announcement:aif-c01-061-090")).toMatchObject([
      { eventKind: "new", links: [{ href: createAifQuestionsListPath(locale) }] },
    ]);
  });
});
