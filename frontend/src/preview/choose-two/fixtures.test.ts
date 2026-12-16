import { describe, expect, it, vi } from "vitest";
import { answerKeysMatch, validateAnswerShape } from "@/lib/question-answers";
import { filterValidOfficialDocs } from "@/lib/official-doc";
import { chooseTwoExamples, getPreviewChooseTwoExamples } from "./data";
import { getPublishedQuestionsByLocale, getQuestionForDetailPage, getQuestionStaticParams, getSaaQuestionListForPage } from "@/app/(site)/questions/question-detail-data";
import enBank from "../../../contents/questions/saa-c03.en.json";
import jaBank from "../../../contents/questions/saa-c03.ja.json";
import zhBank from "../../../contents/questions/saa-c03.zh.json";

describe("isolated Choose two review examples", () => {
  it("uses preview fixtures on the normal SAA list and routes only on the exact preview branch", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "preview/465-choose-two-examples");
    vi.stubEnv("VERCEL_ENV", "production");
    try {
      expect(getPreviewChooseTwoExamples("zh")).toHaveLength(0);
      expect(getQuestionForDetailPage("zh", "saa-901")).toBeUndefined();
      vi.stubEnv("VERCEL_ENV", "preview");
      vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature/unrelated");
      expect(getQuestionForDetailPage("en", "saa-901")).toBeUndefined();
      vi.stubEnv("VERCEL_GIT_COMMIT_REF", "preview/465-choose-two-examples");
      for (const locale of ["en", "ja", "zh"] as const) {
        const ids = chooseTwoExamples[locale].map(({ questionId }) => questionId);
        expect(getSaaQuestionListForPage(locale).slice(-5).map(({ questionId }) => questionId)).toEqual(ids);
        expect(getQuestionStaticParams(locale).slice(-5).map(({ questionId }) => questionId)).toEqual(ids);
        expect(getPublishedQuestionsByLocale(locale).some(({ questionId }) => ids.includes(questionId))).toBe(false);
        expect(getQuestionForDetailPage(locale, "saa-901")?.questionType).toBe("multiple");
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("has exactly five three-language examples absent from every canonical question bank", () => {
    const ids = ["saa-901", "saa-902", "saa-903", "saa-904", "saa-905"];
    const bankIds = new Set([...enBank, ...jaBank, ...zhBank].map((q) => q.questionId));
    for (const locale of ["en", "ja", "zh"] as const) {
      const fixtures = chooseTwoExamples[locale];
      expect(fixtures.map(({ questionId }) => questionId)).toEqual(ids);
      for (const [index, item] of fixtures.entries()) {
        expect(item.published).toBe(false);
        expect(bankIds.has(item.questionId)).toBe(false);
        expect(item.questionType).toBe("multiple");
        expect(validateAnswerShape(item)).toBe(true);
        expect(answerKeysMatch(chooseTwoExamples.en[index], item)).toBe(true);
        expect(Object.keys(item.choiceExplanations ?? {})).toEqual(["A", "B", "C", "D", "E"]);
        expect(filterValidOfficialDocs(item.officialDocs)).toHaveLength(2);
      }
    }
  });
});
