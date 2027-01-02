import { locales } from "@/i18n/locales";
import { isCalendarDate } from "./dates";
import { applyFirstPublicationDates, firstPublicationId, isPublicationId } from "./first-publication";
import type { Announcement, UpdateInventory, UpdateItem } from "./types";

/** Separate date-only history; an array makes duplicate notice IDs detectable. */
export function readPublicationDates(raw: unknown, notices: readonly Announcement[], today: string): Map<string, string> {
  if (!isCalendarDate(today) || !Array.isArray(raw)) throw new Error("Invalid publication dates document");
  const result = new Map<string, string>();
  for (const row of raw) {
    if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).sort().join(",") !== "date,id"
      || typeof row.id !== "string" || !isPublicationId(row.id)
      || typeof row.date !== "string" || !isCalendarDate(row.date) || row.date > today) {
      throw new Error("Invalid publication date row");
    }
    const matching = notices.filter(notice => notice.id === row.id);
    if (matching.length !== 1 || matching[0].published !== true
      || matching[0].date !== "" || matching[0].dateSource !== "first-deployment") {
      throw new Error(`Publication date does not target an eligible notice: ${row.id}`);
    }
    if (result.has(row.id)) throw new Error(`Duplicate publication date: ${row.id}`);
    result.set(row.id, row.date);
  }
  return result;
}

/** Dates are applied on the server, prior to all home/archive/section selection. */
export function applyGitPublicationDates(inventory: UpdateInventory, dates: ReadonlyMap<string, string>): UpdateInventory {
  if (!dates.size) return inventory;
  const itemsByLocale = { ...inventory.itemsByLocale };
  for (const locale of locales) {
    const items = itemsByLocale[locale];
    for (const [id, date] of dates) {
      const targets = items.filter(item => firstPublicationId(item) === id);
      if (targets.length !== 1 || (targets[0].date && targets[0].date !== date)) {
        throw new Error(`Publication date is missing or inconsistent in ${locale}: ${id}`);
      }
    }
    const dated = applyFirstPublicationDates(items, dates);
    const byId = new Map(dated.map(item => [item.id, item]));
    itemsByLocale[locale] = dated.map(item => item.corrections?.length ? {
      ...item,
      corrections: [...item.corrections].sort((a, b) => {
        const first = byId.get(a)?.date ?? "";
        const second = byId.get(b)?.date ?? "";
        return first < second ? -1 : first > second ? 1 : a < b ? -1 : a > b ? 1 : 0;
      }),
    } : item);
  }
  return { ...inventory, itemsByLocale };
}

/** Retain old receipt lookup only for unresolved first-deployment announcements. */
export function publicationReceiptIds(items: readonly UpdateItem[]): string[] {
  return [...new Set(items.flatMap(item => {
    const id = firstPublicationId(item);
    return id && !item.date ? [id] : [];
  }))].sort();
}

/**
 * A normal release may date exactly the new notices from the proven live tree.
 * Historical reconciliation (or uncertain/partial publication) is not this operation.
 */
export function checkReleaseDates(
  beforeNotices: readonly Announcement[], afterNotices: readonly Announcement[],
  beforeDates: ReadonlyMap<string, string>, afterDates: ReadonlyMap<string, string>, releaseDate: string,
): string[] {
  if (!isCalendarDate(releaseDate)) throw new Error("Invalid release date");
  for (const [id, date] of beforeDates) {
    if (afterDates.get(id) !== date) throw new Error(`Recorded date changed or removed: ${id}`);
  }
  const previousIds = new Set(beforeNotices.map(notice => notice.id));
  const expected = afterNotices
    .filter(notice => !previousIds.has(notice.id) && notice.published && notice.dateSource === "first-deployment")
    .map(notice => notice.id).sort();
  const added = [...afterDates.keys()].filter(id => !beforeDates.has(id)).sort();
  if (JSON.stringify(expected) !== JSON.stringify(added)) {
    throw new Error(`Date coverage mismatch; expected [${expected.join(", ")}], got [${added.join(", ")}]`);
  }
  for (const id of added) {
    if (afterDates.get(id) !== releaseDate) throw new Error(`Date must match the release day: ${id}`);
  }
  return expected;
}
