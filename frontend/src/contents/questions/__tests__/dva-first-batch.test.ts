import { describe, expect, it } from "vitest";
import { getPublishedQuestionsByLocale, getQuestionStaticParams, getRandomQuestionCandidateIds, getAdjacentQuestionIds } from "@/app/(site)/questions/question-detail-data";
import { getCertificationGuides } from "@/contents/certifications/data";

describe("DVA-C03 first published batch", () => {
  it.each(["ja", "en", "zh"] as const)("publishes all 50 first-batch DVA IDs atomically in %s", (locale) => {
    const ids = getPublishedQuestionsByLocale(locale).filter(q => String(q.exam) === "DVA-C03").map(q => q.questionId);
    expect(ids.slice(0, 50)).toEqual(Array.from({length: 50}, (_, i) => `dva-${String(i+1).padStart(3, "0")}`));
    expect(getQuestionStaticParams(locale).map(({ questionId }) => questionId)).toContain("dva-050");
    expect(getCertificationGuides(locale).find(guide => guide.id === "developer-associate")?.localHref).toBe(`${locale === "ja" ? "" : "/" + locale}/questions/dva`);
  });

  it("keeps DVA random and adjacent question navigation within DVA", () => {
    const candidates = getRandomQuestionCandidateIds("ja", "dva-001");
    expect(candidates).toContain("dva-050");
    expect(candidates.every(id => id.startsWith("dva-"))).toBe(true);
    expect(getAdjacentQuestionIds("ja", "dva-001")).toEqual({previousQuestionId:null,nextQuestionId:"dva-002"});
    expect(getAdjacentQuestionIds("ja", "dva-050")).toEqual({previousQuestionId:"dva-049",nextQuestionId:"dva-051"});
    expect(getAdjacentQuestionIds("ja", "dva-051").previousQuestionId).toBe("dva-050");
    expect(getAdjacentQuestionIds("ja", "dva-100").nextQuestionId).toBeNull();
  });
});
