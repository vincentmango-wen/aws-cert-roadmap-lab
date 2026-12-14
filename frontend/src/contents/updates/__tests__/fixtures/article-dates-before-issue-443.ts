import type { ArticleCandidate } from "../../types";

/** Restore the two CloudWatch articles for fixed pre-#443 inventory tests. */
export function beforeIssue443Corrections(articles: ArticleCandidate[]): ArticleCandidate[] {
  const historical = structuredClone(articles);
  for (const article of historical) {
    const updatedAt = article.kind === "architecture" && article.id === "arc-010"
      ? "2026-11-17"
      : article.kind === "blog" && article.id === "blog-025" ? "2026-08-20" : undefined;
    if (!updatedAt) continue;
    for (const translation of Object.values(article.translations)) {
      translation.updatedAt = updatedAt;
      if (translation.correctionNotes) {
        translation.correctionNotes.entries = translation.correctionNotes.entries.filter((entry) => entry.date !== "2026-12-12");
      }
    }
  }
  return historical;
}
