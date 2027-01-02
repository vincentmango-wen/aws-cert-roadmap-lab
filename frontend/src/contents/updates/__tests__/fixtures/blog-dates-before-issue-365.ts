import type { ArticleCandidate } from "../../types";

const recordedDates = new Map([
  ["blog-001", "2026-06-01"],
  ["blog-002", "2026-11-09"],
  ["blog-003", "2026-06-01"],
  ["blog-004", "2026-06-01"],
  ["blog-005", "2026-06-01"],
  ["blog-006", "2026-08-02"],
  ["blog-007", "2026-08-20"],
  ["blog-008", "2026-11-09"],
  ["blog-009", "2026-08-20"],
  ["blog-010", "2026-08-02"],
  ["blog-011", "2026-08-20"],
  ["blog-012", "2026-08-02"],
  ["blog-013", "2026-08-20"],
  ["blog-015", "2026-11-09"],
  ["blog-019", "2026-08-20"],
  ["blog-020", "2026-08-20"],
  ["blog-021", "2026-08-20"],
  ["blog-022", "2026-08-02"],
  ["blog-026", "2026-11-09"],
]);

/** Restore the two blog entries as they existed at November 12–18 test dates. */
export function beforeIssue365Corrections(articles: ArticleCandidate[]): ArticleCandidate[] {
  const historical = structuredClone(articles);
  for (const article of historical) {
    const updatedAt = article.kind === "blog" ? recordedDates.get(article.id) : undefined;
    if (!updatedAt) continue;
    for (const locale of ["en", "ja", "zh"] as const) {
      const translation = article.translations[locale];
      if (!translation) continue;
      translation.updatedAt = updatedAt;
      translation.correctionNotes =
        article.id === "blog-008" || article.id === "blog-002" || article.id === "blog-015"
          ? {
              entries: translation.correctionNotes?.entries.filter(({ date }) => date === "2026-11-09") ?? [],
              errors: translation.correctionNotes?.errors ?? [],
            }
          : { entries: [], errors: [] };
    }
  }
  return historical;
}
