import type { SearchEntry } from "./match";
import { isSearchDate } from "./date.mjs";

export const searchOrders = ["relevance", "updated", "published"] as const;
export type SearchOrder = (typeof searchOrders)[number];
const pageSize = 30;

export function orderSearchResults(entries: readonly SearchEntry[], order: SearchOrder): readonly SearchEntry[] {
  if (order === "relevance") return entries;
  const field = order === "published" ? "p" : "u";
  // Stable date sorting leaves ties (including all missing dates) in matcher relevance/href order.
  return entries.map((entry) => ({ entry, date: isSearchDate(entry[field]) ? entry[field] : "" }))
    .sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0)
    .map(({ entry }) => entry);
}

export function paginateSearchResults<T>(entries: readonly T[], requestedPage: number) {
  const totalPages = Math.ceil(entries.length / pageSize);
  const boundedPage = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  const page = Math.max(1, Math.min(totalPages, boundedPage));
  const start = (page - 1) * pageSize;
  const last = Math.min(start + pageSize, entries.length);
  return { page, totalPages, first: entries.length > 0 ? start + 1 : 0, last, items: entries.slice(start, last) };
}

export function searchPageButtons(page: number, totalPages: number): Array<number | "gap-before" | "gap-after"> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const start = Math.min(Math.max(2, page - 1), totalPages - 3);
  const end = start + 2;
  return [
    1,
    ...(start > 2 ? ["gap-before" as const] : []),
    ...Array.from({ length: 3 }, (_, index) => start + index),
    ...(end < totalPages - 1 ? ["gap-after" as const] : []),
    totalPages,
  ];
}
