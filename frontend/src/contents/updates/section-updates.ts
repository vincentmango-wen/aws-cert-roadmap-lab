import { createLocalizedPath, type Locale } from "@/i18n/locales";
import type { UpdateItem } from "./types";

const articlePaths = {
  architecture: "/architectures",
  blog: "/blog",
  comparison: "/comparisons",
} as const;

const questionPaths = ["/questions", "/questions/aif", "/questions/clf", "/questions/saa"] as const;

export type SectionUpdatesKind = keyof typeof articlePaths | "glossary" | "questions";
export type SectionUpdate = Pick<UpdateItem, "id" | "title" | "date" | "dateLabel" | "eventKind" | "dateSource"> & { href: string };

function getDestination(item: UpdateItem, section: SectionUpdatesKind, locale: Locale): string | undefined {
  if (section === "architecture" || section === "blog" || section === "comparison") {
    if (item.category !== section) return undefined;
    const prefix = `${createLocalizedPath(locale, articlePaths[section])}/`;
    return item.links.find(({ href }) => href.startsWith(prefix) && /^[a-z0-9-]+$/.test(href.slice(prefix.length)))?.href;
  }

  // Use the declared destinations, never translated titles or incidental links in prose.
  if (!item.id.startsWith("announcement:")) return undefined;
  const hasDestination = (path: string) => item.links.some(({ href }) => href === createLocalizedPath(locale, path));
  const matches = section === "questions"
    ? item.category === "question-bank" && questionPaths.some(hasDestination)
    : (item.category === "glossary" || (item.category === "question-bank" && item.eventKind === "update"))
      && hasDestination("/terms");
  if (!matches) return undefined;

  // An announcement may cover multiple items or point back to the current landing page.
  return `${createLocalizedPath(locale, "/updates")}#${item.id}`;
}

/** Project from the validated, newest-first locale inventory without changing its tie order. */
export function selectSectionUpdates(
  publishedItems: readonly UpdateItem[],
  section: SectionUpdatesKind,
  locale: Locale,
): SectionUpdate[] {
  const selected: SectionUpdate[] = [];
  const ids = new Set<string>();
  const destinations = new Set<string>();
  for (const item of publishedItems) {
    if (ids.has(item.id)) continue;
    const href = getDestination(item, section, locale);
    if (href === undefined || destinations.has(href)) continue;
    ids.add(item.id);
    destinations.add(href);
    const { id, title, date, dateLabel, eventKind, dateSource } = item;
    selected.push({ id, title, date, dateLabel, eventKind, href, ...(dateSource && { dateSource }) });
    if (selected.length === 2) break;
  }
  return selected;
}

/** Keep all eligible undated notices so that receipt dates can reorder the two slots. */
export function selectSectionCandidates(items: UpdateItem[], section: SectionUpdatesKind, locale: Locale): UpdateItem[] {
  const dated = new Set(selectSectionUpdates(items.filter(item => item.date), section, locale).map(item => item.id));
  return items.filter(item => dated.has(item.id) || (!item.date && getDestination(item, section, locale) !== undefined));
}
