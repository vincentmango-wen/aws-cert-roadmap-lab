import { describe, expect, it } from "vitest";
import { assertDvaReadiness } from "../dva-readiness";
import ja from "../../../../contents/questions/dva-c03.ja.json";
import en from "../../../../contents/questions/dva-c03.en.json";
import zh from "../../../../contents/questions/dva-c03.zh.json";

describe("DVA atomic release gate", () => {
  const banks = { ja, en, zh };
  const copy = () => structuredClone(banks);
  it("accepts all 50 complete, matching trilingual first-batch records", () => {
    expect(() => assertDvaReadiness(banks)).not.toThrow();
  });
  it("fails closed when one localized record is missing", () => {
    const test = copy();
    test.zh.pop();
    expect(() => assertDvaReadiness(test)).toThrow();
  });
  it("fails closed on ID duplication", () => {
    const test = copy();
    test.ja[1].questionId = test.ja[0].questionId;
    expect(() => assertDvaReadiness(test)).toThrow();
  });
  it("fails closed on a draft or blank explanatory field", () => {
    const draft = copy();
    draft.en[0].published = false;
    expect(() => assertDvaReadiness(draft)).toThrow();
    const blank = copy();
    blank.zh[0].explanation = "";
    expect(() => assertDvaReadiness(blank)).toThrow();
  });
  it("fails closed on cross-language answer or difficulty drift", () => {
    const answerDrift = copy();
    answerDrift.ja[0].correctChoiceId = answerDrift.en[0].correctChoiceId === "A" ? "B" : "A";
    expect(() => assertDvaReadiness(answerDrift)).toThrow();
    const difficultyDrift = copy();
    difficultyDrift.zh[0].difficulty = difficultyDrift.en[0].difficulty === "easy" ? "hard" : "easy";
    expect(() => assertDvaReadiness(difficultyDrift)).toThrow();
  });
});
