/**
 * ACR-004 / GitHub #312 regression invariants. Previously CLF-C02 correct answers were heavily biased
 * toward A (45/50, 90%) with no D answers; SAA-C03 had 28/50 A answers (56%). Selecting A alone
 * undermined practice-test validity. ACR-010's static explanations made the bias machine-readable,
 * risking a low-quality generated-content signal. scripts/rebalance-question-answers.mjs corrected the
 * order deterministically; these tests prevent recurrence when adding questions.
 *
 * Invariants:
 * 1. No correctChoiceId exceeds 40% of answers. Four choices ideally have 25% each; 20 of 50 leaves room
 * beyond a balanced 12-13 while catching the old 90%/56% bias.
 * 2. Every A/B/C/D choice is correct at least once.
 * 3. Question choices follow canonical A–D or A–E order.
 * The letter-share and coverage checks only count single-answer questions.
 *
 * Cross-locale correctChoiceId equality is already covered by IMMUTABLE_FIELDS in
 * questions-locale-parity.test.ts (3); do not duplicate it here.
 */
import { describe, expect, it } from "vitest";

import { MULTIPLE_CHOICE_IDS, SINGLE_CHOICE_IDS } from "@/lib/question-answers";
import type { SingleChoiceId, Question } from "@/types/question";

import clfEn from "../../../../contents/questions/clf-c02.en.json";
import clfJa from "../../../../contents/questions/clf-c02.ja.json";
import clfZh from "../../../../contents/questions/clf-c02.zh.json";
import saaEn from "../../../../contents/questions/saa-c03.en.json";
import saaJa from "../../../../contents/questions/saa-c03.ja.json";
import saaZh from "../../../../contents/questions/saa-c03.zh.json";
import aifEn from "../../../../contents/questions/aif-c01.en.json";
import aifJa from "../../../../contents/questions/aif-c01.ja.json";
import aifZh from "../../../../contents/questions/aif-c01.zh.json";

const CHOICE_IDS = SINGLE_CHOICE_IDS;

/**
 * Maximum share for the most frequent correct-answer letter. Four-choice questions ideally have 25% per
 * letter.
 */
const MAX_SHARE = 0.4;

type FileEntry = { name: string; questions: Question[] };

const FILES: FileEntry[] = [
  { name: "clf-c02.ja", questions: clfJa as Question[] },
  { name: "clf-c02.en", questions: clfEn as Question[] },
  { name: "clf-c02.zh", questions: clfZh as Question[] },
  { name: "saa-c03.ja", questions: saaJa as Question[] },
  { name: "saa-c03.en", questions: saaEn as Question[] },
  { name: "saa-c03.zh", questions: saaZh as Question[] },
  { name: "aif-c01.ja", questions: aifJa as Question[] },
  { name: "aif-c01.en", questions: aifEn as Question[] },
  { name: "aif-c01.zh", questions: aifZh as Question[] },
];

const countByChoiceId = (questions: Question[]): Record<SingleChoiceId, number> => {
  const counts: Record<SingleChoiceId, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of questions) {
    if (q.questionType !== "multiple" && CHOICE_IDS.includes(q.correctChoiceId)) {
      counts[q.correctChoiceId] += 1;
    }
  }
  return counts;
};

const formatCounts = (
  counts: Record<SingleChoiceId, number>,
  total: number,
): string =>
  CHOICE_IDS.map(
    (id) => `${id}=${counts[id]} (${((counts[id] / total) * 100).toFixed(1)}%)`,
  ).join(", ");

describe("questions answer distribution", () => {
  it(`(1) no single correctChoiceId exceeds ${MAX_SHARE * 100}% of a file`, () => {
    const violations: string[] = [];

    for (const { name, questions } of FILES) {
      const total = questions.filter((q) => q.questionType !== "multiple").length;
      expect(total, `[${name}] must not be empty`).toBeGreaterThan(0);

      const counts = countByChoiceId(questions);
      for (const id of CHOICE_IDS) {
        const share = counts[id] / total;
        if (share > MAX_SHARE) {
          violations.push(
            `[${name}] correctChoiceId="${id}" is ${(share * 100).toFixed(1)}% ` +
              `of ${total} questions (limit ${MAX_SHARE * 100}%) — ${formatCounts(counts, total)}`,
          );
        }
      }
    }

    expect(
      violations,
      `answer distribution is skewed (${violations.length} found) — ` +
        `learners could game the quiz by always picking the same letter:\n${violations.join("\n")}`,
    ).toHaveLength(0);
  });

  it("(2) every choiceId A-D is the correct answer for at least one question", () => {
    const violations: string[] = [];

    for (const { name, questions } of FILES) {
      const counts = countByChoiceId(questions);
      for (const id of CHOICE_IDS) {
        if (counts[id] === 0) {
          violations.push(
            `[${name}] correctChoiceId="${id}" never occurs — ${formatCounts(counts, questions.filter((q) => q.questionType !== "multiple").length)}`,
          );
        }
      }
    }

    expect(
      violations,
      `unused correct-answer slots (${violations.length} found):\n${violations.join("\n")}`,
    ).toHaveLength(0);
  });

  it("audits multiple-response answer pairs separately from single-answer letters", () => {
    const allowedPairs = new Set<string>(MULTIPLE_CHOICE_IDS.flatMap((first, index) =>
      MULTIPLE_CHOICE_IDS.slice(index + 1).map((second) => first + second),
    ));
    for (const { name, questions } of FILES) {
      const pairs = new Map<string, number>();
      for (const question of questions) {
        if (question.questionType !== "multiple") continue;
        const key = [...question.correctChoiceIds].sort().join("");
        pairs.set(key, (pairs.get(key) ?? 0) + 1);
      }
      // Validate legitimate combinations but do not impose arbitrary pair quotas.
      for (const [key, count] of pairs) {
        expect(allowedPairs.has(key), `${name}: invalid pair ${key} on ${count} item(s)`).toBe(true);
      }
    }
  });

  it("(3) choices are listed in canonical order for their type", () => {
    const violations: string[] = [];

    for (const { name, questions } of FILES) {
      for (const q of questions) {
        const ids = q.choices.map((c) => c.choiceId);
        const expected = q.questionType === "multiple" ? MULTIPLE_CHOICE_IDS : CHOICE_IDS;
        if (ids.join(",") !== expected.join(",")) {
          violations.push(
            `[${name}] questionId=${q.questionId} — choices order is [${ids.join(",")}], expected [${expected.join(",")}]`,
          );
        }
      }
    }

    expect(
      violations,
      `choice ordering violations (${violations.length} found):\n${violations.join("\n")}`,
    ).toHaveLength(0);
  });
});
