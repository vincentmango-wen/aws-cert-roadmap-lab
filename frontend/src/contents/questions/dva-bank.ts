import ja from "../../../contents/questions/dva-c03.ja.json";
import en from "../../../contents/questions/dva-c03.en.json";
import zh from "../../../contents/questions/dva-c03.zh.json";
import type { Locale } from "@/i18n/locales";
import type { Question } from "@/types/question";
import { assertDvaReadiness } from "./dva-readiness";

const raw = { ja, en, zh };
assertDvaReadiness(raw);

export function getDvaBank(locale: Locale): Question[] {
  return raw[locale] as Question[];
}
