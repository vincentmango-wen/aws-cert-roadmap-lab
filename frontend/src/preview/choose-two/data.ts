import type { Question } from "@/types/question";
import en from "./en.json";
import ja from "./ja.json";
import zh from "./zh.json";

export type PreviewLocale = "ja" | "en" | "zh";
export const chooseTwoExamples: Record<PreviewLocale, Question[]> = {
  ja: ja as Question[],
  en: en as Question[],
  zh: zh as Question[],
};
