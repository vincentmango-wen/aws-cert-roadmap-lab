import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as questionList from "../QuestionListClient";
const { QuestionListClient } = questionList;
import {
  getPublishedAifQuestionsByLocale,
  getPublishedClfQuestionsByLocale,
  getPublishedQuestionByIdLocale,
  getPublishedSaaQuestionsByLocale,
} from "@/app/(site)/questions/question-detail-data";
import { isPublishedLocale } from "@/i18n/release-gate";
import type { Locale } from "@/i18n/locales";
import type { ExamCode, Question } from "@/types/question";

vi.mock("@/i18n/release-gate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/release-gate")>();
  return { ...actual, isPublishedLocale: vi.fn(actual.isPublishedLocale) };
});

const cases = [
  ["ja", "ランダムに出題", "この試験の全 ", " 問から出題（絞り込み・ページに関係なく）。"],
  ["zh", "隨機出題", "從本考試全部 ", " 題抽選，不受篩選或分頁限制。"],
  ["en", "Random question", "Pick from all ", " questions in this exam, regardless of filters or page."],
] as const;
const exams = [
  ["SAA-C03", getPublishedSaaQuestionsByLocale],
  ["CLF-C02", getPublishedClfQuestionsByLocale],
  ["AIF-C01", getPublishedAifQuestionsByLocale],
] as const;

function render(locale: Locale, exam: ExamCode, questions: Question[]) {
  return renderToStaticMarkup(<QuestionListClient locale={locale} exam={exam} questions={questions} />);
}

function action(html: string) {
  return html.match(/<button[^>]*aria-describedby="[^"]+"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
}

function fixture(id: string): Question {
  const question = getPublishedQuestionByIdLocale("en", id);
  if (!question) throw new Error(`Missing fixture: ${id}`);
  return question;
}

describe("random launch on the exam list", () => {
  afterEach(() => vi.mocked(isPublishedLocale).mockClear());

  it.each(cases)("renders one native %s action before category and difficulty", (locale, label, before, after) => {
    for (const [exam, getQuestions] of exams) {
      const questions = getQuestions(locale);
      const html = render(locale, exam, questions);
      const button = action(html);
      expect(button).toContain('type="button"');
      expect(button).toContain(label);
      expect(button).not.toContain("disabled=\"\"");
      expect(html).toContain(`${before}${questions.length}${after}`);
      expect(html.indexOf(button!)).toBeLessThan(html.indexOf('id="question-category-filter"'));
      expect(html.indexOf('id="question-category-filter"')).toBeLessThan(html.indexOf('id="question-difficulty-filter"'));
      expect(html.match(new RegExp(label, "g"))).toHaveLength(1);
      const scopeId = button?.match(/aria-describedby="([^"]+)"/)?.[1];
      expect(html).toContain(`id="${scopeId}"`);
    }
  });

  it("keeps the full same-exam published pool, ignoring unpublished or different exam entries", () => {
    const published = fixture("saa-001");
    const other = fixture("clf-001");
    const draft = { ...fixture("saa-002"), published: false };
    const html = render("en", "SAA-C03", [published, other, draft]);
    expect(html).toContain("Pick the only published question in this exam, regardless of filters or page.");
    expect(action(html)).not.toContain("disabled=\"\"");
  });

  it("keeps the action disabled with a clear explanation for an empty pool", () => {
    const html = render("en", "SAA-C03", []);
    expect(action(html)).toContain("disabled=\"\"");
    expect(html).toContain("No published questions available.");
  });

  it("does not offer unpublished localized URLs when the locale is sealed", () => {
    vi.mocked(isPublishedLocale).mockReturnValueOnce(false);
    const html = render("en", "SAA-C03", [fixture("saa-001")]);
    expect(action(html)).toContain("disabled=\"\"");
    expect(html).toContain("No published questions available.");
  });

  it("picks first and last eligible IDs using the existing localized detail URL", () => {
    expect(typeof questionList.pickListRandomQuestionPath).toBe("function");
    expect(questionList.pickListRandomQuestionPath("ja", ["saa-001", "saa-002"], () => 0)).toBe("/questions/saa-001");
    expect(questionList.pickListRandomQuestionPath("zh", ["saa-001", "saa-002"], () => 0.9999)).toBe("/zh/questions/saa-002");
    expect(questionList.pickListRandomQuestionPath("en", ["clf-001"], () => 0.9999)).toBe("/en/questions/clf-001");
    expect(questionList.pickListRandomQuestionPath("en", [], () => 0)).toBeUndefined();
  });

  it("does not pick a question during initial render", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    try {
      const questions = [fixture("saa-001"), fixture("saa-002")];
      const html = render("en", "SAA-C03", questions);
      random.mockReturnValue(0.9999);
      expect(render("en", "SAA-C03", questions)).toBe(html);
      expect(random).not.toHaveBeenCalled();
    } finally {
      random.mockRestore();
    }
  });
});
