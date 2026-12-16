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

/** Review fixtures only. Never include these in published data, search, or sitemap. */
export function getPreviewChooseTwoExamples(locale: PreviewLocale): readonly Question[] {
  if (process.env.VERCEL !== "1"
    || process.env.VERCEL_ENV !== "preview"
    || process.env.VERCEL_GIT_COMMIT_REF !== "preview/465-choose-two-examples") return [];
  return chooseTwoExamples[locale];
}
