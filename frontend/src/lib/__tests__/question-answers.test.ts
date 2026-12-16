import { describe, expect, it } from "vitest";
import { answerKeysMatch, isExactAnswer, validateAnswerShape } from "../question-answers";

const choices = ["A", "B", "C", "D", "E"].map((choiceId) => ({ choiceId }));
const multi = { questionType: "multiple", choices, correctChoiceIds: ["B", "E"] };

describe("question answer format", () => {
  it("accepts legacy and explicitly tagged single answers", () => {
    const single = { choices: choices.slice(0, 4), correctChoiceId: "A" };
    expect(validateAnswerShape(single)).toBe(true);
    expect(validateAnswerShape({ ...single, questionType: "single" })).toBe(true);
  });

  it("requires ordered A–E and exactly two distinct known IDs for multiple answers", () => {
    expect(validateAnswerShape(multi)).toBe(true);
    for (const correctChoiceIds of [["B"], ["B", "B"], ["B", "F"], ["A", "B", "E"]]) {
      expect(validateAnswerShape({ ...multi, correctChoiceIds })).toBe(false);
    }
    expect(validateAnswerShape({ ...multi, correctChoiceId: "B" })).toBe(false);
    expect(validateAnswerShape({ ...multi, questionType: "unknown" })).toBe(false);
    expect(validateAnswerShape({ ...multi, choices: choices.slice(0, 4) })).toBe(false);
  });

  it("compares locale answers as sets and grades all or nothing", () => {
    expect(answerKeysMatch(multi, { ...multi, correctChoiceIds: ["E", "B"] })).toBe(true);
    expect(answerKeysMatch(multi, { ...multi, correctChoiceIds: ["D", "B"] })).toBe(false);
    expect(isExactAnswer(["B", "E"], ["E", "B"])).toBe(true);
    for (const selected of [[], ["B"], ["B", "B"], ["B", "C"], ["B", "E", "A"]] as const) {
      expect(isExactAnswer(["B", "E"], selected)).toBe(false);
    }
  });
});
