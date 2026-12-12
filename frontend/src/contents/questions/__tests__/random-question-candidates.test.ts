import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAdjacentQuestionIds,
  getQuestionStaticParams,
  getRandomQuestionCandidateIds,
} from "@/app/(site)/questions/question-detail-data";
import { isPublishedLocale } from "@/i18n/release-gate";

vi.mock("@/i18n/release-gate", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/release-gate")>();
  return { ...actual, isPublishedLocale: vi.fn(actual.isPublishedLocale) };
});

vi.mock("../../../../contents/questions/clf-c02.en.json", () => ({
  default: [
    { questionId: "clf-001", exam: "CLF-C02", published: true },
    { questionId: "clf-en-only", exam: "CLF-C02", published: true },
    { questionId: "clf-draft", exam: "CLF-C02", published: false },
  ],
}));

vi.mock("../../../../contents/questions/clf-c02.zh.json", () => ({
  default: [{ questionId: "clf-001", exam: "CLF-C02", published: true }],
}));

describe("random question candidates", () => {
  afterEach(() => vi.mocked(isPublishedLocale).mockClear());

  it("uses only other published static IDs in the requested locale and exact exam", () => {
    expect(getQuestionStaticParams("en")).toContainEqual({ questionId: "clf-en-only" });
    expect(getQuestionStaticParams("en")).not.toContainEqual({ questionId: "clf-draft" });
    expect(getAdjacentQuestionIds("en", "clf-en-only").nextQuestionId).toBe("saa-001");
    expect(getRandomQuestionCandidateIds("en", "clf-001")).toEqual(["clf-en-only"]);
    expect(getRandomQuestionCandidateIds("en", "clf-en-only")).toEqual(["clf-001"]);
  });

  it("returns no alternate when the only published same-exam question is the current one", () => {
    expect(getQuestionStaticParams("zh")).not.toContainEqual({ questionId: "clf-en-only" });
    expect(getRandomQuestionCandidateIds("zh", "clf-001")).toEqual([]);
  });

  it("does not offer candidates for an unknown or unpublished question", () => {
    expect(getRandomQuestionCandidateIds("en", "unknown")).toEqual([]);
    expect(getRandomQuestionCandidateIds("en", "clf-draft")).toEqual([]);
  });

  it.each(["en", "zh"] as const)("does not offer candidates when locale %s is sealed", (locale) => {
    expect(getQuestionStaticParams(locale)).toContainEqual({ questionId: "saa-001" });
    expect(getRandomQuestionCandidateIds(locale, "saa-001")).not.toHaveLength(0);
    vi.mocked(isPublishedLocale).mockReturnValueOnce(false);
    expect(getRandomQuestionCandidateIds(locale, "saa-001")).toEqual([]);
    expect(isPublishedLocale).toHaveBeenCalledWith(locale);
  });
});
