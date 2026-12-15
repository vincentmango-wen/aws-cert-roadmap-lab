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

const copy = {
  ja: { label: "収録問題数", unit: "問", tagline: "問題は順次追加中" },
  en: { label: "Question bank", unit: "questions", tagline: "More questions are on the way." },
  zh: { label: "題庫總題數", unit: "題", tagline: "題庫持續增加中" },
};

function heroMarkup(html: string) {
  const hero = [...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)]
    .map(([section]) => section)
    .find((section) => /<h1\b/.test(section));
  expect(hero).toBeDefined();
  return hero ?? "";
}

function expectHeroTotal(html: string, locale: Locale, count: number) {
  const hero = heroMarkup(html);
  const card = hero.match(/<div\b[^>]*data-question-hero-total=""[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
  const number = card.match(/<span\b[^>]*data-question-count-static=""[^>]*>(\d+)<\/span>/);
  expect(number?.[1]).toBe(String(count));
  expect(card).toMatch(/<span\b(?=[^>]*aria-hidden="true")(?=[^>]*data-question-count-animated="")[^>]*><\/span>/);
  expect(card).not.toMatch(/<(svg|img)\b/);
  expect(card.indexOf(copy[locale].label)).toBeGreaterThanOrEqual(0);
  expect(card.indexOf(copy[locale].label)).toBeLessThan(number?.index ?? 0);
  expect(card).toContain(locale === "en" && count === 1 ? "question" : copy[locale].unit);
  expect(hero.indexOf(copy[locale].tagline)).toBeGreaterThan(hero.indexOf(card));
  expect(hero.indexOf(copy[locale].tagline)).toBeLessThan(hero.indexOf("<a "));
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

    expectHeroTotal(html, locale, count);
    if (locale === "ja") expect(html).toContain(`全${count}問`);
  });

  it.each(locales)("keeps only the terminology link in the %s hero and retains exam card links", async (locale) => {
    const html = await renderPage(locale);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const hrefs = (markup: string) => [...markup.matchAll(/<a\b[^>]*href="([^"]+)"/g)]
      .map(([, href]) => href);

    expect(hrefs(heroMarkup(html))).toEqual([`${prefix}/terms`]);

    const examLinks = hrefs([...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g)]
      .map(([article]) => article).join(""));
    expect(examLinks).toContain(`${prefix}/questions/clf`);
    expect(examLinks).toContain(locale === "ja" ? "/questions/saa-001" : `${prefix}/questions/saa`);
    expect(examLinks).toContain(`${prefix}/questions/aif`);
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
        expectHeroTotal(html[index], locale, expected);
        if (locale === "ja") expect(html[index]).toContain(`全${expected}問`);
      }
    } finally {
      vi.doUnmock("../../../../contents/questions/aif-c01.ja.json");
      vi.doUnmock("../../../../contents/questions/aif-c01.en.json");
      vi.resetModules();
    }
  });
});
