import { preview386Updates } from "../issue-386-preview";
import fs from "node:fs";
import path from "node:path";
import { isPublishedLocale } from "@/i18n/release-gate";
import { createLocalizedPath } from "@/i18n/locales";
import { readArticleCandidates } from "./article-sources";
import { aggregateUpdates } from "./aggregate";
import { announcements } from "./announcements";
import { perAnnouncementDirectory, readPerAnnouncement } from "./per-announcement";
import { getUpdatesBuildDate } from "./dates";
import publicationDates from "./publication-dates.json";
import { applyGitPublicationDates, readPublicationDates } from "./publication-dates";
import type { ArticleCandidate, Locale, UpdateItem } from "./types";

const staticPublicPaths = new Set(["/", "/roadmap", "/certifications", "/questions", "/questions/saa", "/questions/dva", "/questions/aif", "/questions/clf", "/blog", "/architectures", "/comparisons", "/terms", "/about", "/updates"]);

export function isPublicUpdatesPath(target: string, locale: Locale, articles?: ArticleCandidate[]): boolean {
  if (!isPublishedLocale(locale)) return false;
  if (staticPublicPaths.has(target)) {
    const frontend = fs.existsSync(path.join(process.cwd(), "src", "app")) ? process.cwd() : path.join(process.cwd(), "frontend");
    return fs.existsSync(path.join(frontend, "src", "app", "(site)", createLocalizedPath(locale, target).slice(1), "page.tsx"));
  }
  const folders = { blog: "blog", architecture: "architectures", comparison: "comparisons" };
  return (articles ?? readArticleCandidates()).some((article) => {
    const t = article.translations[locale];
    return target === `/${folders[article.kind]}/${article.slug}` && !!t?.published && !t.noIndex && t.bodyPresent && !t.metadataConflict;
  });
}
export function selectHomeUpdates(items: UpdateItem[]): UpdateItem[] {
  const dated = new Set(items.filter(item => item.date).slice(0, 5).map(item => item.id));
  return items.filter(item => !item.date || dated.has(item.id));
}

export function selectLatestArticles(items: UpdateItem[]): UpdateItem[] {
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  return items.filter((item) => item.category === "blog")
    .sort((a, b) => compare(b.date, a.date) || compare(a.id, b.id)).slice(0, 3);
}

function readIndividualAnnouncements() {
  const root = fs.existsSync(path.join(process.cwd(), "src", "app")) ? path.resolve("..") : process.cwd();
  const dir = path.join(root, perAnnouncementDirectory);
  if (!fs.existsSync(dir)) return [];
  const files = new Map<string, string>();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("Expected a regular per-ID publication file");
    files.set(perAnnouncementDirectory + entry.name, fs.readFileSync(path.join(dir, entry.name), "utf8"));
  }
  return Array.from(readPerAnnouncement(files).values()).flatMap(entry => entry.announcement ? [entry.announcement] : []);
}

export function getUpdatesInventory() {
  const preview = preview386Updates(readArticleCandidates(), [...announcements, ...readIndividualAnnouncements()]);
  const { articles } = preview;
  const today = getUpdatesBuildDate();
  const dates = readPublicationDates(publicationDates, preview.announcements, today);
  const inventory = aggregateUpdates({ articles, announcements: preview.announcements, today, isPublicPath: (target, locale) => isPublicUpdatesPath(target, locale, articles) });
  return applyGitPublicationDates(inventory, dates);
}
