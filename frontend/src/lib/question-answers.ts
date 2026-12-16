import type { ChoiceId, Question } from "@/types/question";

export const SINGLE_CHOICE_IDS = ["A", "B", "C", "D"] as const;
export const MULTIPLE_CHOICE_IDS = [...SINGLE_CHOICE_IDS, "E"] as const;

type RawAnswers = {
  questionType?: unknown;
  choices: readonly { choiceId: string }[];
  correctChoiceId?: unknown;
  correctChoiceIds?: unknown;
};

export function validateAnswerShape(question: RawAnswers): boolean {
  const multiple = question.questionType === "multiple";
  if (!multiple && question.questionType !== undefined && question.questionType !== "single") {
    return false;
  }
  const ids: readonly string[] = multiple ? MULTIPLE_CHOICE_IDS : SINGLE_CHOICE_IDS;
  if (!Array.isArray(question.choices) || question.choices.length !== ids.length ||
      !question.choices.every((choice, index) => choice?.choiceId === ids[index])) {
    return false;
  }

  if (!multiple) {
    return !Object.hasOwn(question, "correctChoiceIds") &&
      typeof question.correctChoiceId === "string" && ids.includes(question.correctChoiceId);
  }

  const correct = question.correctChoiceIds;
  return !Object.hasOwn(question, "correctChoiceId") && Array.isArray(correct) &&
    correct.length === 2 && new Set(correct).size === 2 &&
    correct.every((id) => typeof id === "string" && ids.includes(id));
}

export function getCorrectChoiceIds(question: Question): readonly ChoiceId[] {
  return question.questionType === "multiple"
    ? question.correctChoiceIds
    : [question.correctChoiceId];
}

export function isExactAnswer(correct: readonly ChoiceId[], selected: readonly ChoiceId[]): boolean {
  const selectedIds = new Set(selected);
  return correct.length > 0 && correct.length === selected.length &&
    selectedIds.size === selected.length && correct.every((id) => selectedIds.has(id));
}

export function answerKeysMatch(left: RawAnswers, right: RawAnswers): boolean {
  if (!validateAnswerShape(left) || !validateAnswerShape(right) ||
      (left.questionType ?? "single") !== (right.questionType ?? "single")) {
    return false;
  }
  return left.questionType === "multiple"
    ? isExactAnswer(left.correctChoiceIds as ChoiceId[], right.correctChoiceIds as ChoiceId[])
    : left.correctChoiceId === right.correctChoiceId;
}
