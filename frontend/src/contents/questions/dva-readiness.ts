import { answerKeysMatch, validateAnswerShape } from "@/lib/question-answers";
import { isValidOfficialDocUrl } from "@/lib/official-doc";

export const DVA_DOMAINS = [
  "Development with AWS Services",
  "Security",
  "Testing and Deployment",
  "Troubleshooting and Optimization",
] as const;

export const DVA_FIRST_BATCH_IDS = Array.from({ length: 50 }, (_, i) =>
  `dva-${String(i + 1).padStart(3, "0")}`,
);

type RawRecord = Record<string, unknown>;
type DvaBanks = Record<"ja" | "en" | "zh", readonly unknown[]>;

const nonblank = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

function validRecord(value: unknown): value is RawRecord & Parameters<typeof validateAnswerShape>[0] {
  if (typeof value !== "object" || value === null) return false;
  const question = value as RawRecord;
  const choices = question.choices;
  const explanations = question.choiceExplanations;
  if (question.exam !== "DVA-C03" || question.published !== true ||
      !nonblank(question.questionId) || !/^dva-\d{3,}$/.test(question.questionId) ||
      !DVA_DOMAINS.some(domain => domain === question.category && domain === question.domain) ||
      !["easy", "normal", "hard"].some(difficulty => difficulty === question.difficulty) ||
      !nonblank(question.question) || !nonblank(question.explanation) ||
      !nonblank(question.practicalNote) || question.practicalNote.length < 200 ||
      question.practicalNote.split("\n\n").filter(nonblank).length < 2 ||
      !nonblank(question.createdAt) || !nonblank(question.updatedAt) ||
      !Array.isArray(choices) || !choices.every(choice =>
        choice && nonblank(choice.text) && nonblank(choice.choiceId)) ||
      typeof explanations !== "object" || explanations === null ||
      !choices.every(choice => nonblank((explanations as RawRecord)[choice.choiceId])) ||
      !Array.isArray(question.officialDocs) || question.officialDocs.length === 0 ||
      !question.officialDocs.every(doc => doc && nonblank(doc.label) && nonblank(doc.url) &&
        isValidOfficialDocUrl(doc.url)) ||
      !["relatedServices", "relatedTerms", "relatedComparisons", "tags"].every(key =>
        Array.isArray(question[key]) && (question[key] as unknown[]).every(nonblank))) return false;

  return validateAnswerShape(question as unknown as Parameters<typeof validateAnswerShape>[0]);
}

/** Stop the static build rather than publish a partial exam, stale links or empty practice entry.
 * Future batches may add complete trilingual IDs, but the original 50 must remain published.
 */
export function assertDvaReadiness(banks: DvaBanks): void {
  const indexed = (["ja", "en", "zh"] as const).map(locale => {
    const rows = banks[locale];
    if (!Array.isArray(rows) || !rows.every(validRecord)) {
      throw new Error(`Incomplete DVA question records: ${locale}`);
    }
    const map = new Map(rows.map(row => [row.questionId, row]));
    if (map.size !== rows.length || !DVA_FIRST_BATCH_IDS.every((id, i) => rows[i]?.questionId === id)) {
      throw new Error(`Incomplete or duplicate DVA first-batch IDs: ${locale}`);
    }
    return map;
  });
  const base = indexed[0];
  const baseIds = [...base.keys()];
  for (const other of indexed.slice(1)) {
    if (other.size !== base.size || [...other.keys()].some((id, i) => id !== baseIds[i])) {
      throw new Error("DVA locale ID order/count mismatch");
    }
    for (const [id, row] of base) {
      const matched = other.get(id);
      if (!matched || !answerKeysMatch(row, matched) ||
          !["exam", "category", "domain", "difficulty", "createdAt", "updatedAt"].every(key => row[key] === matched[key]) ||
          !["relatedServices", "relatedTerms", "relatedComparisons", "tags"].every(key =>
            JSON.stringify(row[key]) === JSON.stringify(matched[key]))) {
        throw new Error(`DVA locale parity mismatch: ${String(id)}`);
      }
    }
  }
}
