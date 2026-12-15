import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { aggregateUpdates } from "../aggregate";
import { groupUpdatesByDate } from "../group-by-date";
import { selectSectionUpdates } from "../section-updates";
import { fetchFirstPublicationDates, applyFirstPublicationDates } from "../first-publication";
import { UpdatesSection } from "@/components/updates/UpdatesSection";
import { UpdatesPage } from "@/components/updates/UpdatesPage";
import { SectionUpdateList } from "@/components/updates/SectionUpdateList";
import type { Announcement } from "../types";

const locales = ["ja", "en", "zh"] as const;
const site = "https://www.aws-cert-roadmap-lab.com";
const legacy: Announcement = {
  id: "historic", date: "2026-11-30", published: true, category: "glossary", eventKind: "new",
  translations: { ja: { title: "旧", summary: "内容" }, en: { title: "Old", summary: "Details" }, zh: { title: "舊", summary: "內容" } },
  links: [{ path: "/terms", labels: { ja: "用語", en: "Glossary", zh: "術語" } }],
};
const pending: Announcement = {
  ...legacy, id: "first", date: "", dateSource: "first-deployment",
  translations: { ja: { title: "新", summary: "内容" }, en: { title: "First", summary: "Details" }, zh: { title: "新", summary: "內容" } },
};
const inventory = () => aggregateUpdates({ articles: [], announcements: [legacy, pending], isPublicPath: () => true, today: "2026-12-14" });

describe("first publication notices", () => {
  it.each(locales)("keeps undated notices visible without a date line on all %s surfaces", (locale) => {
    const { itemsByLocale, diagnostics } = inventory();
    expect(diagnostics).toEqual([]);
    const items = itemsByLocale[locale];
    const rendered = [
      renderToStaticMarkup(createElement(UpdatesPage, { locale, items })),
      renderToStaticMarkup(createElement(UpdatesSection, { locale, items })),
      renderToStaticMarkup(createElement(SectionUpdateList, { locale, section: "glossary", items })),
    ];
    for (const html of rendered) {
      expect(html).toContain("announcement:first");
      expect(html).not.toContain('dateTime=""');
      expect(html).not.toMatch(/等待發布|Awaiting publication|公開待ち/);
      expect(html).toContain("2026-11-30");
    }
    const updated = applyFirstPublicationDates(items, new Map([["first", "2026-12-15"], ["historic", "2026-12-18"]]));
    expect(groupUpdatesByDate(updated).map((g) => g.date)).toEqual(["2026-12-15", "2026-11-30"]);
    expect(selectSectionUpdates(updated, "glossary", locale).map((item) => item.date)).toEqual(["2026-12-15", "2026-11-30"]);
    expect(updated[0].id).toBe("announcement:first");
    for (const html of [
      renderToStaticMarkup(createElement(UpdatesPage, { locale, items: updated })),
      renderToStaticMarkup(createElement(UpdatesSection, { locale, items: updated })),
      renderToStaticMarkup(createElement(SectionUpdateList, { locale, section: "glossary", items: updated })),
    ]) {
      expect(html).toContain('dateTime="2026-12-15"');
      expect(html).toContain('dateTime="2026-11-30"');
    }
  });

  it("does not fetch on preview or assign a mismatched, guessed or malformed date", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(Response.json({ version: 1, id: "elsewhere", date: "2026-12-15" }))
      .mockResolvedValueOnce(Response.json({ version: 1, id: "first", date: "2026-02-30" }))
      .mockResolvedValueOnce(Response.json({ version: 1, id: "first", date: "2026-12-15" }));
    const signal = new AbortController().signal;
    expect(await fetchFirstPublicationDates("https://preview.vercel.app", ["first"], signal, request)).toEqual(new Map());
    expect(request).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) expect(await fetchFirstPublicationDates(site, ["first", "../wrong"], signal, request)).toEqual(new Map());
    expect(await fetchFirstPublicationDates(site, ["first", "first"], signal, request)).toEqual(new Map([["first", "2026-12-15"]]));
    expect(request).toHaveBeenCalledTimes(4);
    expect(request.mock.calls[0][0]).toBe("/.well-known/first-publication/v1/first.json");
    expect(request.mock.calls[0][1]).toMatchObject({ cache: "no-cache", redirect: "error" });
  });

  it("shows a localized pending label in previews only", () => {
    const items = inventory().itemsByLocale.zh;
    const html = renderToStaticMarkup(createElement(UpdatesPage, { items, locale: "zh", showPendingPreview: true }));
    expect(html).toContain("等待發布");
    expect(html).toContain("2026-11-30");
  });

  it("does not promote unpublished items, legacy blank dates or future planned dates", () => {
    const { itemsByLocale, diagnostics } = aggregateUpdates({ articles: [],
      announcements: [{ ...pending, published: false }, { ...legacy, id: "blank", date: "" }, { ...legacy, id: "future", date: "2027-01-01" }],
      isPublicPath: () => true, today: "2026-12-14" });
    expect(itemsByLocale.ja).toEqual([]);
    expect(diagnostics.map((d) => d.code)).toEqual(["unpublished", "invalid-date", "future-date"]);
  });
});
