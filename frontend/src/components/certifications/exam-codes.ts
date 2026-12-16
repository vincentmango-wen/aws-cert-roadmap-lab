import facts from "@/contents/certifications/facts.json";

type ExamTagPalette = {
  readonly background: string;
  readonly foreground: string;
};

const PALETTES = {
  AIB: { background: "#F5E4FF", foreground: "#5D257A" },
  CLF: { background: "#DBEAFE", foreground: "#18458E" },
  AIF: { background: "#CFFAFE", foreground: "#15546A" },
  SAA: { background: "#DCFCE7", foreground: "#185537" },
  DVA: { background: "#FEE2E2", foreground: "#881D27" },
  SOA: { background: "#CFF6ED", foreground: "#15574A" },
  DEA: { background: "#FFE5D0", foreground: "#763718" },
  MLA: { background: "#F9DDEB", foreground: "#7F254E" },
  SAP: { background: "#E9E7FF", foreground: "#433180" },
  DOP: { background: "#F3EAD8", foreground: "#65471D" },
  AIP: { background: "#FFDDDF", foreground: "#923441" },
  ANS: { background: "#E4ECF4", foreground: "#354A62" },
  SCS: { background: "#EDF5C8", foreground: "#445714" },
} satisfies Record<string, ExamTagPalette>;

// Older content keeps the original exam code. The current DVA fact names C03.
const HISTORICAL_CODES = ["DVA-C02"] as const;

export function splitExamCodes(label: string): string[] {
  return label.split("/").map((value) => value.trim()).filter(Boolean);
}

export const EXAM_CODES: readonly string[] = Object.freeze([
  ...new Set([...facts.flatMap(({ code }) => splitExamCodes(code)), ...HISTORICAL_CODES]),
]);

const knownCodes = new Set(EXAM_CODES);

export function isExamCode(code: string): boolean {
  return knownCodes.has(code);
}

export function getExamTagPalette(code: string): ExamTagPalette | undefined {
  if (!isExamCode(code)) return undefined;
  const family = code.split("-")[0];
  return Object.prototype.hasOwnProperty.call(PALETTES, family)
    ? PALETTES[family as keyof typeof PALETTES]
    : undefined;
}
