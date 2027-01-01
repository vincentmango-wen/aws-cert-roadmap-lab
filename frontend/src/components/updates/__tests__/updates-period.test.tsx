import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { UpdatesPage } from "../UpdatesPage";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale, UpdateItem } from "@/contents/updates/types";

const entry = (id: string, date: string, dateSource?: "first-deployment"): UpdateItem => ({
  id, date, dateSource, dateLabel: "announced", category: "feature", eventKind: "new",
  title: id, summary: id, links: [{ href: "/terms", label: "Terms" }], changeNotes: { status: "not-applicable" },
});

it.each(["ja", "en", "zh"] as Locale[])("keeps every static marker but hides old groups with localized controls in %s", locale => {
  const items = [
    entry("announcement:pending", "", "first-deployment"),
    entry("blog:dec", "2026-12-31"),
    entry("blog:older", "2026-09-30"),
  ];
  const copy = getDictionary(locale).updates;
  const html = renderToStaticMarkup(createElement(UpdatesPage, { items, locale, showPendingPreview: false }));
  expect(html).toContain('id="updates-period"');
  expect(html).toContain('aria-live="polite"');
  expect(html).toContain(copy.periodFilter.label);
  expect(html).toContain(copy.periodFilter.all);
  expect(html).toContain('value="latest" selected=""');
  expect(html).toContain('value="2026-10"');
  expect(html).toMatch(/<div[^>]*data-period-month="2026-09"[^>]*hidden[^>]*>/);
  expect(html).not.toMatch(/<div[^>]*data-period-month="2026-12"[^>]*hidden/);
  expect(html).not.toMatch(/<div[^>]*data-period-month="undated"[^>]*hidden/);
  expect([...html.matchAll(/data-update-id="([^"]+)"/g)].map(m => m[1])).toEqual(items.map(i => i.id));
  expect(html).toContain('data-first-publication-id="pending"');
  expect(html).toContain('id="date-2026-09-30"');
  const empty = renderToStaticMarkup(createElement(UpdatesPage, { items: [], locale }));
  expect(empty).toContain(copy.empty);
  expect(empty).toContain('id="updates-period"');
});
