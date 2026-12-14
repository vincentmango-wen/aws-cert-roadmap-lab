import { isCalendarDate } from "./dates";
import type { UpdateItem } from "./types";

const origin = "https://www.aws-cert-roadmap-lab.com";
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const prefix = "announcement:";
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function isPublicationId(id: string): boolean {
  return id.length <= 120 && idPattern.test(id);
}

export function compareUpdates(a: UpdateItem, b: UpdateItem): number {
  const group = ({ id }: UpdateItem) => id.startsWith(prefix) ? 0 : 1;
  // Undated cards stay visible, in ID order, without borrowing a dated position.
  return Number(!!a.date) - Number(!!b.date) || compare(b.date, a.date) || group(a) - group(b) || compare(a.id, b.id);
}

export function firstPublicationId(item: Pick<UpdateItem, "id" | "dateSource">): string | undefined {
  if (item.dateSource !== "first-deployment" || !item.id.startsWith(prefix)) return;
  const id = item.id.slice(prefix.length);
  if (isPublicationId(id)) return id;
}

export function applyFirstPublicationDates(items: UpdateItem[], dates: ReadonlyMap<string, string>): UpdateItem[] {
  if (!dates.size) return items;
  return items.map((item) => {
    const id = firstPublicationId(item);
    const date = !item.date && id ? dates.get(id) : undefined;
    if (!date || !isCalendarDate(date)) return item;
    return { ...item, date, changeNotes: item.changeNotes.status === "available"
      ? { ...item.changeNotes, entry: { ...item.changeNotes.entry, date } }
      : item.changeNotes };
  }).sort(compareUpdates);
}

export function isProductionPublicationOrigin(value: string): boolean {
  return value === origin;
}

export async function fetchFirstPublicationDates(
  requestOrigin: string, ids: string[], signal: AbortSignal, request: typeof fetch = fetch,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!isProductionPublicationOrigin(requestOrigin)) return result;
  const remaining = [...new Set(ids.filter(isPublicationId))];
  // Small batches bound parallel origin requests when loading the full archive.
  for (let offset = 0; offset < remaining.length && !signal.aborted; offset += 6) {
    await Promise.all(remaining.slice(offset, offset + 6).map(async (id) => {
      try {
        const response = await request(`/.well-known/first-publication/v1/${id}.json`, {
          signal, credentials: "omit", redirect: "error", cache: "no-cache",
        });
        if (!response.ok || !response.headers.get("content-type")?.startsWith("application/json")) return;
        const value: unknown = await response.json();
        if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1
          || !("id" in value) || value.id !== id || !("date" in value)
          || typeof value.date !== "string" || !isCalendarDate(value.date)) return;
        result.set(id, value.date);
      } catch {
        // The page still shows its static content; a refresh can recover the date.
      }
    }));
  }
  return result;
}
