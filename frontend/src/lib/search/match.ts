import type { Locale } from "@/i18n/locales";

export const searchTypes = ["blog", "comparison", "architecture", "term", "question"] as const;
export type SearchType = (typeof searchTypes)[number];
export type SearchEntry = {
  type: SearchType;
  href: string;
  title: string;
  summary: string;
  keywords?: string[];
  /** Valid YYYY-MM-DD publication date, only for article content. */
  p?: string;
  /** Valid YYYY-MM-DD update date. */
  u?: string;
};

const segmenters = new Map<Locale, Intl.Segmenter>();
const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

function normalize(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();
}

function words(value: string, locale: Locale): string[] {
  if (locale === "en" || typeof Intl.Segmenter !== "function") return value.match(/[\p{L}\p{N}]+/gu) ?? [];
  let segmenter = segmenters.get(locale);
  if (!segmenter) {
    segmenter = new Intl.Segmenter(locale === "zh" ? "zh-TW" : "ja", { granularity: "word" });
    segmenters.set(locale, segmenter);
  }
  return Array.from(segmenter.segment(value))
    .filter((word) => word.isWordLike)
    .map((word) => word.segment);
}

export function prepareSearch(entries: readonly SearchEntry[], locale: Locale) {
  return entries.map((entry) => {
    const title = normalize(entry.title);
    const keywords = entry.keywords?.map(normalize) ?? [];
    const summary = normalize(entry.summary);
    return {
      entry,
      title,
      keywords,
      summary,
      headingWords: words([title, ...keywords].join(" "), locale),
      summaryWords: words(summary, locale),
    };
  });
}

export function search(entries: ReturnType<typeof prepareSearch>, query: string, locale: Locale): SearchEntry[] {
  const normalized = normalize(query).slice(0, 160);
  if (normalized.length < 2) return [];
  const tokens = [...new Set(words(normalized, locale))].slice(0, 16);
  if (!tokens.length) return [];
  const contains = (text: string, word: string) => cjk.test(word) && text.includes(word);
  const matches = (vocabulary: string[], word: string) => vocabulary.some((candidate) =>
    candidate === word || (!cjk.test(word) && word.length >= 2 && candidate.startsWith(word)),
  );

  return entries.flatMap(({ entry, title, keywords, summary, headingWords, summaryWords }) => {
    const exact = title === normalized || keywords.includes(normalized);
    const primary = exact || contains(title, normalized) || keywords.some((keyword) => contains(keyword, normalized));
    const body = contains(summary, normalized);
    if (!primary && !body && !tokens.every((token) =>
      matches(headingWords, token) || matches(summaryWords, token) ||
      [title, ...keywords, summary].some((value) => contains(value, token)),
    )) return [];
    const headingCount = tokens.filter((token) => matches(headingWords, token)).length;
    return [{ entry, score: (exact ? 100 : primary ? 70 : 0) + headingCount * 8 + (body ? 3 : 0) }];
  }).sort((a, b) => b.score - a.score || a.entry.href.localeCompare(b.entry.href))
    .map(({ entry }) => entry);
}
