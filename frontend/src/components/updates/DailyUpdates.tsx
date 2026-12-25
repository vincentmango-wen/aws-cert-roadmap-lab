"use client";

import { useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import type { Locale, UpdateItem } from "@/contents/updates/types";
import { groupUpdatesByDate } from "@/contents/updates/group-by-date";
import { getLatestUpdateMonth, getUpdateMonths, resolveUpdatePeriod, isUpdateGroupVisible, formatUpdateMonth, type UpdatePeriod } from "@/contents/updates/month-filter";
import { getDictionary } from "@/i18n/dictionaries";
import { DailyUpdateCard } from "./DailyUpdateCard";
import { useFirstPublicationDates } from "./useFirstPublicationDates";

const locationEvent = "updates-period-change";
function subscribeLocation(onChange: () => void) {
  for (const event of ["popstate", "hashchange", locationEvent]) window.addEventListener(event, onChange);
  return () => {
    for (const event of ["popstate", "hashchange", locationEvent]) window.removeEventListener(event, onChange);
  };
}
const getLocation = () => window.location.search + window.location.hash;
const getServerLocation = () => "";
function pushLocation(url: URL) {
  if (url.href !== window.location.href) window.history.pushState(null, "", url);
  window.dispatchEvent(new Event(locationEvent));
}
function focusAnchor(id: string) {
  const target = document.getElementById(id);
  if (!target || target.closest("[hidden]")) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "start" });
}
const samePage = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");

export function DailyUpdates({ items, locale, showPendingPreview }: { items: UpdateItem[]; locale: Locale; showPendingPreview?: boolean }) {
  const copy = getDictionary(locale).updates;
  const filter = copy.periodFilter;
  const groups = groupUpdatesByDate(useFirstPublicationDates(items));
  const latest = getLatestUpdateMonth(groups);
  const location = useSyncExternalStore(subscribeLocation, getLocation, getServerLocation);
  const [search, fragment] = location.split("#", 2);
  const query = new URLSearchParams(search).get("month");
  const { period, anchorId } = resolveUpdatePeriod(groups, query, fragment ? `#${fragment}` : "");
  const months = getUpdateMonths(groups);
  // A valid shared month outside the recorded range is still an explicit empty period.
  if (period !== "all" && period !== "latest" && !months.includes(period)) months.push(period);
  months.sort().reverse();

  const count = groups.reduce((sum, group) =>
    sum + (isUpdateGroupVisible(group, period, latest) ? group.items.length : 0), 0);
  const select = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!anchorId) return;
    const frame = requestAnimationFrame(() => focusAnchor(anchorId));
    return () => cancelAnimationFrame(frame);
  }, [anchorId, period, location]);

  function choosePeriod(value: UpdatePeriod, refocus = false) {
    const url = new URL(window.location.href);
    if (value === "latest") url.searchParams.delete("month");
    else url.searchParams.set("month", value);
    url.hash = "";
    pushLocation(url);
    if (refocus) select.current?.focus();
  }

  // The existing Next links can also jump to a card in a hidden month. Handle
  // unmodified same-page anchor clicks before the router attempts to scroll.
  function followAnchor(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.getAttribute("target") && link.getAttribute("target") !== "_self")) return;
    const url = new URL(link.getAttribute("href")!, window.location.href);
    if (url.origin !== window.location.origin || !samePage(url.pathname, window.location.pathname) || !url.hash) return;
    const { anchorId: targetId } = resolveUpdatePeriod(groups, url.searchParams.get("month"), url.hash);
    if (!targetId) return;
    event.preventDefault();
    const alreadyThere = getLocation() === url.search + url.hash;
    url.pathname = window.location.pathname;
    pushLocation(url);
    if (alreadyThere) focusAnchor(targetId);
  }

  return <div className="min-w-0 space-y-4" onClickCapture={followAnchor}>
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
        <div className="min-w-0 flex-1">
          <label htmlFor="updates-period" className="mb-2 block text-sm font-semibold text-slate-950">{filter.label}</label>
          <select id="updates-period" ref={select} value={period}
            onChange={event => choosePeriod(event.currentTarget.value as UpdatePeriod)}
            className="block min-h-11 w-full min-w-0 rounded-lg border border-slate-500 bg-white px-3 py-2 text-sm font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">
            <option value="latest">{latest ? `${filter.latest} (${formatUpdateMonth(latest, locale, true)})` : filter.latest}</option>
            {months.map(month => <option key={month} value={month}>{formatUpdateMonth(month, locale)}</option>)}
            <option value="all">{filter.all}</option>
          </select>
        </div>
        <button type="button" onClick={() => choosePeriod("latest", true)}
          className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-left text-sm font-semibold text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{filter.reset}</button>
      </div>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-slate-600">
      {(count === 1 ? filter.countOne : filter.count).replace("{n}", String(count))}
    </p>
    {count === 0 && <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
      <p className="font-semibold text-slate-950">{items.length ? filter.empty : copy.empty}</p>
      <p className="text-sm leading-7 text-slate-600">{filter.emptyHelp}</p>
      {period !== "all" && <button type="button" onClick={() => choosePeriod("all", true)}
        className="min-h-11 w-full rounded-lg border border-sky-700 bg-sky-50 px-3 py-2 text-left text-sm font-semibold text-sky-800 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{filter.all}</button>}
    </div>}
    <div className="grid grid-cols-1 gap-6">
      {groups.map(group => <div key={group.date} data-period-month={group.date.slice(0, 7) || "undated"}
        hidden={!isUpdateGroupVisible(group, period, latest)}>
        <DailyUpdateCard group={group} locale={locale} showPendingPreview={showPendingPreview} />
      </div>)}
    </div>
  </div>;
}
