/**
 * Choice-integrity invariants added during independent ACR-003 engineering verification. Mutation tests
 * exposed gaps that all 48 existing tests missed: a nonexistent correctChoiceId E (JSON type assertions
 * bypass TS validation), a deleted choiceExplanations key, and a wrong correct-answer slot shared by all
 * locales. Locale parity alone compares IDs, not whether their meaning still matches after translated
 * choices are reordered.
 *
 * Invariants:
 * 1. The choice IDs and answer key match the declared question format.
 * 2. Every choice has a nonempty explanation and extra keys are rejected.
 * 3. The locale's correct-answer markers identify exactly the correct IDs.
 *
 * Coverage: all locale files for CLF-C02, SAA-C03 and AIF-C01.
 * Answer-letter distribution is intentionally separate. At creation, the 80-question dataset was biased
 * toward A (CLF 90%, SAA 77% at 30 questions); a distribution test would immediately fail. ACR-004 owns
 * that correction.
 */
import { describe, expect, it } from "vitest";

import { getCorrectChoiceIds, validateAnswerShape } from "@/lib/question-answers";
import type { Question } from "@/types/question";

import clfEn from "../../../../contents/questions/clf-c02.en.json";
import clfJa from "../../../../contents/questions/clf-c02.ja.json";
import clfZh from "../../../../contents/questions/clf-c02.zh.json";
import saaEn from "../../../../contents/questions/saa-c03.en.json";
import saaJa from "../../../../contents/questions/saa-c03.ja.json";
import saaZh from "../../../../contents/questions/saa-c03.zh.json";
import aifEn from "../../../../contents/questions/aif-c01.en.json";
import aifJa from "../../../../contents/questions/aif-c01.ja.json";
import aifZh from "../../../../contents/questions/aif-c01.zh.json";

type Locale = "ja" | "en" | "zh";
type FileEntry = { name: string; locale: Locale; questions: Question[] };

const FILES: FileEntry[] = [
  { name: "clf-c02.ja", locale: "ja", questions: clfJa as Question[] },
  { name: "clf-c02.en", locale: "en", questions: clfEn as Question[] },
  { name: "clf-c02.zh", locale: "zh", questions: clfZh as Question[] },
  { name: "saa-c03.ja", locale: "ja", questions: saaJa as Question[] },
  { name: "saa-c03.en", locale: "en", questions: saaEn as Question[] },
  { name: "saa-c03.zh", locale: "zh", questions: saaZh as Question[] },
  { name: "aif-c01.ja", locale: "ja", questions: aifJa as Question[] },
  { name: "aif-c01.en", locale: "en", questions: aifEn as Question[] },
  { name: "aif-c01.zh", locale: "zh", questions: aifZh as Question[] },
];

/**
 * Localized prefixes identifying a correct choice. Covers spelling variants found across all 1,200
 * existing slots.
 */
const CORRECT_MARKER: Record<Locale, RegExp> = {
  ja: /^正解(です|。)/,
  en: /^Correct[.。]/,
  zh: /^(正解|正確)[。.]/,
};

describe("questions choice integrity", () => {
  it("(1) each question uses the expected choices and valid answer key", () => {
    for (const { name, questions } of FILES) {
      for (const q of questions) {
        expect(validateAnswerShape(q), `[${name}] ${q.questionId}: invalid choices or answer key`).toBe(true);
      }
    }
  });

  it("(2) each choice has a nonempty explanation and no extra key exists", () => {
    const violations: string[] = [];

    for (const { name, questions } of FILES) {
      for (const q of questions) {
        const explanations = q.choiceExplanations;

        if (!explanations) {
          violations.push(
            `[${name}] questionId=${q.questionId} — choiceExplanations missing`,
          );
          continue;
        }

        if (Object.keys(explanations).length !== q.choices.length) {
          violations.push(`[${name}] questionId=${q.questionId} — unexpected explanation keys`);
        }
        for (const { choiceId: id } of q.choices) {
          const text = explanations[id];
          if (typeof text !== "string" || text.trim().length === 0) {
            violations.push(
              `[${name}] questionId=${q.questionId} — choiceExplanations["${id}"] missing or empty`,
            );
          }
        }
      }
    }

    expect(
      violations,
      `choiceExplanations violations (${violations.length} found):\n${violations.join("\n")}`,
    ).toHaveLength(0);
  });

  it("(3) the correct-answer marker sits on exactly the correct answer slots in every locale", () => {
    const violations: string[] = [];

    for (const { name, locale, questions } of FILES) {
      const marker = CORRECT_MARKER[locale];

      for (const q of questions) {
        const marked = q.choices.map((c) => c.choiceId).filter((id) =>
          marker.test((q.choiceExplanations?.[id] ?? "").trim()),
        );

        const expected = getCorrectChoiceIds(q);
        if (marked.length !== expected.length || marked.some((id) => !expected.includes(id))) {
          violations.push(
            `[${name}] questionId=${q.questionId} — answer key=[${expected.join(",")}] but marker found on [${marked.join(",") || "none"}]`,
          );
        }
      }
    }

    expect(
      violations,
      `correct-answer marker misalignment (${violations.length} found) — ` +
        `this usually means choices were reordered during translation or correctChoiceId points at the wrong slot:\n${violations.join("\n")}`,
    ).toHaveLength(0);
  });
});
