import type { ArticleCandidate } from "../../types";

/** Restore prior metadata for fixed inventory snapshots taken before #443 and later corrections. */
export function beforeIssue443Corrections(articles: ArticleCandidate[]): ArticleCandidate[] {
  const historical = structuredClone(articles);
  for (const article of historical) {
    if (article.kind === "comparison" && (article.id === "cmp-006" || article.id === "cmp-008")) {
      for (const translation of Object.values(article.translations)) {
        translation.updatedAt = "2026-06-21";
      }
      continue;
    }
    const updatedAt = article.kind === "architecture" && article.id === "arc-010"
      ? "2026-11-17"
      : article.kind === "blog" && (article.id === "blog-024" || article.id === "blog-025") ? "2026-08-20"
        : article.kind === "blog" && (article.id === "blog-014" || article.id === "blog-023") ? "2026-08-02"
          : article.kind === "blog" && (article.id === "blog-016" || article.id === "blog-017" || article.id === "blog-018") ? "2026-08-20" : undefined;
    if (!updatedAt) continue;
    const correctionDate = article.id === "blog-023" ? "2026-12-16"
      : article.id === "blog-017" ? "2026-12-18"
        : article.id === "blog-018" ? "2026-12-20" : "2026-12-12";
    for (const translation of Object.values(article.translations)) {
      translation.updatedAt = updatedAt;
      if (translation.correctionNotes) {
        translation.correctionNotes.entries = translation.correctionNotes.entries.filter((entry) =>
          entry.date !== correctionDate && !(article.id === "blog-025" && entry.date === "2026-12-29"),
        );
      }
    }
  }
  return historical;
}
