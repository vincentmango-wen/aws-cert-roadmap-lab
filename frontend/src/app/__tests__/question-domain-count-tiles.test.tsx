import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import JapaneseAifPage from "../(site)/questions/aif/page";
import EnglishAifPage from "../(site)/en/questions/aif/page";
import ChineseAifPage from "../(site)/zh/questions/aif/page";
import JapaneseClfPage from "../(site)/questions/clf/page";
import EnglishClfPage from "../(site)/en/questions/clf/page";
import ChineseClfPage from "../(site)/zh/questions/clf/page";
import JapaneseSaaPage from "../(site)/questions/saa/page";
import EnglishSaaPage from "../(site)/en/questions/saa/page";
import ChineseSaaPage from "../(site)/zh/questions/saa/page";
import * as questionData from "../(site)/questions/question-detail-data";

function renderHero(Page: ComponentType) {
  const html = renderToStaticMarkup(createElement(Page));
  const hero = html.match(/<(header|section)\b[^>]*>[\s\S]*?<\/\1>/)?.[0];

  if (!hero?.includes("<h1")) {
    throw new Error("Expected the exam-list hero");
  }

  return hero;
}

function readTiles(hero: string) {
  return [...hero.matchAll(/<div[^>]+><p[^>]+>([^<]+)<\/p><p[^>]+>(\d+)(?:<span[^>]+>([^<]*)<\/span>)?<\/p><\/div>/g)]
    .map(([, label, count, unit]) => ({ label, count: Number(count), unit: unit?.trim() ?? "" }));
}

describe("AIF-C01 list hero domain counts", () => {
  it.each([
    ["ja", JapaneseAifPage, "問", ["AIと機械学習の基礎", "生成AIの基礎", "基盤モデルの活用", "責任あるAIの指針", "AIソリューションのセキュリティ、コンプライアンス、ガバナンス"]],
    ["en", EnglishAifPage, "", ["Fundamentals of AI and ML", "Fundamentals of GenAI", "Applications of Foundation Models", "Guidelines for Responsible AI", "Security, Compliance, and Governance for AI Solutions"]],
    ["zh", ChineseAifPage, "題", ["AI 與機器學習基礎", "生成式 AI 基礎", "基礎模型的應用", "負責任 AI 的指引", "AI 解決方案的安全性、合規與治理"]],
  ] as const)("renders five localized domains in exam order (%s)", (locale, Page, unit, labels) => {
    const hero = renderHero(Page);
    const published = questionData.getPublishedAifQuestionsByLocale(locale);
    const counts = [
      "Fundamentals of AI and ML",
      "Fundamentals of GenAI",
      "Applications of Foundation Models",
      "Guidelines for Responsible AI",
      "Security, Compliance, and Governance for AI Solutions",
    ].map((category) => published.filter((question) => question.category === category).length);

    expect(hero).toContain("border-violet-200 bg-violet-50");
    expect(counts.every((count) => count > 0)).toBe(true);
    expect(readTiles(hero)).toEqual(labels.map((label, index) => ({ label, count: counts[index], unit })));
  });

  it("recounts the supplied locale data in domain order and omits zero-count domains", () => {
    const getPublishedQuestions = questionData.getPublishedAifQuestionsByLocale;
    const questions = getPublishedQuestions("zh");
    const reducedQuestions = [
      ...questions.filter((question) => question.category === "Guidelines for Responsible AI").slice(0, 1),
      ...questions.filter((question) => question.category === "Fundamentals of AI and ML").slice(0, 2),
    ];
    const data = vi.spyOn(questionData, "getPublishedAifQuestionsByLocale")
      .mockImplementation((locale) => locale === "zh" ? reducedQuestions : getPublishedQuestions(locale));

    try {
      expect(readTiles(renderHero(ChineseAifPage))).toEqual([
        { label: "AI 與機器學習基礎", count: 2, unit: "題" },
        { label: "負責任 AI 的指引", count: 1, unit: "題" },
      ]);
    } finally {
      data.mockRestore();
    }
  });
});

describe("SAA-C03 and CLF-C02 list scope", () => {
  it.each([
    ["SAA-C03", JapaneseSaaPage, "text-emerald-200", [
      "セキュアなアーキテクチャ",
      "耐障害性のあるアーキテクチャ",
      "高性能なアーキテクチャ",
      "コスト最適化されたアーキテクチャ",
    ]],
    ["CLF-C02", JapaneseClfPage, "text-blue-200", [
      "クラウドの概念",
      "セキュリティとコンプライアンス",
      "クラウド技術とサービス",
      "請求・料金・サポート",
    ]],
  ] as const)("preserves the Japanese %s count grid and units", (_exam, Page, labelColor, labels) => {
    const hero = renderHero(Page);
    const tiles = readTiles(hero);
    expect(hero).toContain("mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4");
    expect(hero.match(new RegExp(`<p class="text-sm font-semibold ${labelColor}">`, "g"))).toHaveLength(4);
    expect(tiles.map((tile) => tile.label)).toEqual(labels);
    expect(tiles.map((tile) => tile.unit)).toEqual(["問", "問", "問", "問"]);
  });

  it.each([
    ["English SAA-C03", EnglishSaaPage],
    ["Traditional Chinese SAA-C03", ChineseSaaPage],
    ["English CLF-C02", EnglishClfPage],
    ["Traditional Chinese CLF-C02", ChineseClfPage],
  ] as const)("keeps count tiles off the %s hero", (_name, Page) => {
    expect(readTiles(renderHero(Page))).toEqual([]);
  });
});
