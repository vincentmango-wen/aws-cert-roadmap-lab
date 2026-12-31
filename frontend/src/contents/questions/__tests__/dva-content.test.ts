import { describe, expect, it } from "vitest";
import { getDvaBank } from "@/contents/questions/dva-bank";
import { DVA_DOMAINS } from "@/contents/questions/dva-readiness";
import { validateAnswerShape } from "@/lib/question-answers";
import { isValidOfficialDocUrl } from "@/lib/official-doc";

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const count = (s: string, locale: "ja" | "en" | "zh") => locale === "en"
  ? (s.normalize("NFC").match(/[\p{L}\p{N}]+(?:['’.\-][\p{L}\p{N}]+)*/gu) ?? []).length
  : [...graphemes.segment(s.normalize("NFC").replace(/\s/gu, ""))].length;

const temporarySaaLimits = {
  ja: [[65, 240], [2, 85], [45, 220], [18, 140]],
  zh: [[50, 185], [2, 65], [35, 180], [14, 110]],
  en: [[24, 80], [1, 27], [14, 75], [6, 45]],
} as const;

describe("DVA editorial batch #669", () => {
  it.each(["ja", "en", "zh"] as const)("checks complete #669 distributions and fields in %s", (locale) => {
    const rows = getDvaBank(locale).slice(0, 50);
    expect(rows).toHaveLength(50);
    expect(rows.filter(row => row.questionType === "multiple")).toHaveLength(8);
    expect(rows.filter(row => row.questionType !== "multiple")).toHaveLength(42);
    expect(["easy", "normal", "hard"].map(difficulty => rows.filter(row => row.difficulty === difficulty).length)).toEqual([13, 27, 10]);
    expect(DVA_DOMAINS.map(domain => rows.filter(row => row.domain === domain).length)).toEqual([15, 13, 11, 11]);
    for (const row of rows) {
      expect(validateAnswerShape(row), row.questionId).toBe(true);
      expect(row.practicalNote!.length, row.questionId).toBeGreaterThanOrEqual(200);
      expect(row.practicalNote!.split("\n\n").filter(p => p.trim()), row.questionId).toHaveLength(2);
      expect(row.officialDocs!.length, row.questionId).toBeGreaterThan(0);
      for (const doc of row.officialDocs!) expect(isValidOfficialDocUrl(doc.url), row.questionId).toBe(true);
      for (const [index, fields] of [ [row.question], row.choices.map(choice => choice.text),
        [row.explanation], row.choices.map(choice => row.choiceExplanations![choice.choiceId]!) ].entries()) {
        const [min, max] = temporarySaaLimits[locale][index];
        for (const field of fields) {
          expect(count(field, locale), row.questionId).toBeGreaterThanOrEqual(min);
          expect(count(field, locale), row.questionId).toBeLessThanOrEqual(max);
        }
      }
    }
  });
});
