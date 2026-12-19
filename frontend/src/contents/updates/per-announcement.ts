import { isPublicationId } from "./first-publication";
import { parsePublicationRecords, type PublicationRecord } from "./publication-validation";
import { locales } from "@/i18n/locales";
import type { Announcement } from "./types";

export const perAnnouncementDirectory = "frontend/src/contents/updates/by-id/";
const allowedLocales = new Set<string>(locales);
const recordLike = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const hasOnly = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every(key => keys.includes(key));

type Entry = { announcement?: Announcement; record?: PublicationRecord };

export function readPerAnnouncement(files: ReadonlyMap<string, string>): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  for (const [path, text] of [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    if (!path.startsWith(perAnnouncementDirectory)) continue;
    const filename = path.slice(perAnnouncementDirectory.length);
    const id = filename.slice(0, -5);
    if (!filename.endsWith(".json") || !isPublicationId(id) || text.length > 64_000) throw new Error(`Invalid per-ID publication path: ${path}`);
    const raw: unknown = JSON.parse(text);
    if (!recordLike(raw) || !hasOnly(raw, ["announcement", "record"]) || (!raw.announcement && !raw.record)) {
      throw new Error(`Invalid per-ID publication entry: ${id}`);
    }
    let announcement: Announcement | undefined;
    let record: PublicationRecord | undefined;
    if (raw.announcement !== undefined) {
      const a = raw.announcement;
      if (!recordLike(a) || !hasOnly(a, ["id", "published", "date", "dateSource", "category", "eventKind", "translations", "links", "corrects"])
        || a.id !== id || a.date !== "" || a.dateSource !== "first-deployment" || a.published !== true
        || !["feature", "question-bank", "glossary"].some(value => value === a.category)
        || (a.eventKind !== "new" && a.eventKind !== "update")
        || (a.corrects !== undefined && (typeof a.corrects !== "string" || !isPublicationId(a.corrects)))
        || !recordLike(a.translations) || Object.keys(a.translations).some(locale => !allowedLocales.has(locale))
        || locales.some(locale => {
          const t = (a.translations as Record<string, unknown>)[locale];
          return !recordLike(t) || typeof t.title !== "string" || typeof t.summary !== "string";
        })
        || !Array.isArray(a.links) || a.links.some(l => !recordLike(l) || typeof l.path !== "string"
          || !recordLike(l.labels) || locales.some(key => typeof (l.labels as Record<string, unknown>)[key] !== "string"))) {
        throw new Error(`Invalid first-deployment announcement: ${id}`);
      }
      announcement = a as Announcement;
    }
    if (raw.record !== undefined) {
      [record] = parsePublicationRecords([raw.record]);
      if (record.id !== id || (record.disposition === "announce" && (!announcement || record.announcementId !== id))) {
        throw new Error(`Per-ID record does not match: ${id}`);
      }
    }
    if (announcement && announcement.category !== "feature" && record?.disposition !== "announce") {
      throw new Error(`Missing per-ID content decision: ${id}`);
    }
    entries.set(id, { announcement, record });
  }
  return entries;
}
