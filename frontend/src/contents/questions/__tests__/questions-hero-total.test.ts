import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Real question pages and locale loaders are exercised below. The separate updates
// section scans all content at render time and has its own integration tests.
vi.mock("@/components/updates/SectionUpdates", () => ({ SectionUpdates: () => null }));

const pages = {
  ja: () => import("@/app/(site)/questions/page"),
  en: () => import("@/app/(site)/en/questions/page"),
  zh: () => import("@/app/(site)/zh/questions/page"),
};

type Locale = keyof typeof pages;
const locales = ["ja", "en", "zh"] as const;

function expectedHeroText(locale: Locale, count: number) {
  if (locale === "ja") return `収録問題数 ${count}問`;
  if (locale === "zh") return `題庫總題數 ${count} 題`;
  return `${count} ${count === 1 ? "question" : "questions"} in the bank`;
}

function heroText(html: string) {
  const hero = [...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)]
    .map(([section]) => section)
    .find((section) => /<h1\b/.test(section));
  expect(hero).toBeDefined();
  return hero?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ") ?? "";
}

async function renderPage(locale: Locale) {
  const { default: Page } = await pages[locale]();
  return renderToStaticMarkup(createElement(Page));
}

describe("practice-question hero totals", () => {
  it.each(locales)("renders the published total for %s in the hero", async (locale) => {
    const { getQuestionsByLocale } = await import("@/app/(site)/questions/question-detail-data");
    const count = getQuestionsByLocale(locale).filter(({ published }) => published).length;
    const html = await renderPage(locale);

    expect(heroText(html)).toContain(expectedHeroText(locale, count));
    if (locale === "ja") expect(html).toContain(`全${count}問`);
  });

  it("increases only the locale with an extra published question after reloading the pages", async () => {
    const { getQuestionsByLocale } = await import("@/app/(site)/questions/question-detail-data");
    const baseline = locales.map((locale) =>
      getQuestionsByLocale(locale).filter(({ published }) => published).length,
    );

    vi.resetModules();
    vi.doMock("../../../../contents/questions/aif-c01.ja.json", async (importOriginal) => {
      const actual = await importOriginal<{ default: typeof import("../../../../contents/questions/aif-c01.ja.json") }>();
      const extra = { ...actual.default[0], questionId: "aif-c01-hero-fixture-ja", published: true };
      return { default: [...actual.default, extra] };
    });
    vi.doMock("../../../../contents/questions/aif-c01.en.json", async (importOriginal) => {
      const actual = await importOriginal<{ default: typeof import("../../../../contents/questions/aif-c01.en.json") }>();
      const extra = { ...actual.default[0], questionId: "aif-c01-hero-fixture-en", published: false };
      return { default: [...actual.default, extra] };
    });

    try {
      const html = await Promise.all(locales.map(renderPage));
      for (const [index, locale] of locales.entries()) {
        const expected = baseline[index] + (locale === "ja" ? 1 : 0);
        expect(heroText(html[index])).toContain(expectedHeroText(locale, expected));
        if (locale === "ja") expect(html[index]).toContain(`全${expected}問`);
      }
    } finally {
      vi.doUnmock("../../../../contents/questions/aif-c01.ja.json");
      vi.doUnmock("../../../../contents/questions/aif-c01.en.json");
      vi.resetModules();
    }
  });
});
