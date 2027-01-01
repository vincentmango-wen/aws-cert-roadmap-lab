import { isCalendarDate } from "./dates";
import type { DailyUpdateGroup } from "./group-by-date";
import type { Locale } from "./types";

export type UpdateMonth = `${number}-${number}`;
export type UpdatePeriod = "latest" | "all" | UpdateMonth;

function isUpdateMonth(value: string): value is UpdateMonth {
  return /^\d{4}-\d{2}$/.test(value) && isCalendarDate(`${value}-01`);
}

function groupMonth(date: string): UpdateMonth | undefined {
  const month = date.slice(0, 7);
  return isCalendarDate(date) && isUpdateMonth(month) ? month : undefined;
}

/** Date strings are the recorded Taipei calendar dates, not local timestamps. */
export function getLatestUpdateMonth(groups: readonly DailyUpdateGroup[]): UpdateMonth | undefined {
  return groups.map(group => groupMonth(group.date)).filter((month): month is UpdateMonth => !!month).sort().at(-1);
}

/** Include empty months between the first and last recorded dates. */
export function getUpdateMonths(groups: readonly DailyUpdateGroup[]): UpdateMonth[] {
  const recorded = groups.map(group => groupMonth(group.date)).filter((month): month is UpdateMonth => !!month).sort();
  if (!recorded.length) return [];
  const monthIndex = (month: UpdateMonth) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  const months: UpdateMonth[] = [];
  for (let index = monthIndex(recorded.at(-1)!); index >= monthIndex(recorded[0]); index--) {
    months.push(`${String(Math.floor(index / 12)).padStart(4, "0")}-${String(index % 12 + 1).padStart(2, "0")}` as UpdateMonth);
  }
  return months;
}

export function resolveUpdatePeriod(groups: readonly DailyUpdateGroup[], query: string | null, hash: string): {
  period: UpdatePeriod; anchorId?: string;
} {
  const period: UpdatePeriod = query === "all" || (query !== null && isUpdateMonth(query)) ? query : "latest";
  if (!hash) return { period };
  let anchorId: string;
  try {
    anchorId = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return { period };
  }
  const group = groups.find(group =>
    (group.date ? `date-${group.date}` : "undated-announcements") === anchorId ||
    group.items.some(item => item.id === anchorId));
  return group ? { period: groupMonth(group.date) ?? "all", anchorId } : { period };
}

export function isUpdateGroupVisible(group: DailyUpdateGroup, period: UpdatePeriod, latest: UpdateMonth | undefined): boolean {
  if (period === "all") return true;
  if (!group.date) return period === "latest";
  return groupMonth(group.date) === (period === "latest" ? latest : period);
}

export function formatUpdateMonth(month: UpdateMonth, locale: Locale, compact = false): string {
  const languages = { en: "en-US", ja: "ja-JP", zh: "zh-TW" };
  return new Intl.DateTimeFormat(languages[locale], {
    year: "numeric", month: compact && locale === "en" ? "short" : "long", timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}
