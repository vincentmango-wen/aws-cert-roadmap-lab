import { describe, expect, it, vi } from "vitest";
import { answerKeysMatch, validateAnswerShape } from "@/lib/question-answers";
import { filterValidOfficialDocs } from "@/lib/official-doc";
import { chooseTwoExamples } from "./data";
import { previewMetadata, previewParams, renderChooseTwoPreview } from "./page";
import enBank from "../../../contents/questions/saa-c03.en.json";
import jaBank from "../../../contents/questions/saa-c03.ja.json";
import zhBank from "../../../contents/questions/saa-c03.zh.json";

describe("isolated Choose two review examples", () => {
  it("does not expose the examples in non-preview builds", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "preview/465-choose-two-examples");
    vi.stubEnv("VERCEL_ENV", "production");
    try {
      await expect(renderChooseTwoPreview("zh", Promise.resolve({ questionId: "saa-901" }))).rejects.toThrow(/404/);
      vi.stubEnv("VERCEL_ENV", "preview");
      vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature/unrelated");
      await expect(renderChooseTwoPreview("zh", Promise.resolve({ questionId: "saa-901" }))).rejects.toThrow(/404/);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("has exactly five three-language examples absent from every canonical question bank", () => {
    const ids = ["saa-901", "saa-902", "saa-903", "saa-904", "saa-905"];
    const bankIds = new Set([...enBank, ...jaBank, ...zhBank].map((q) => q.questionId));
    for (const locale of ["en", "ja", "zh"] as const) {
      const fixtures = chooseTwoExamples[locale];
      expect(previewMetadata(locale).robots).toMatchObject({ index: false, follow: false });
      expect(previewParams(locale).map(({ questionId }) => questionId)).toEqual(ids);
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
