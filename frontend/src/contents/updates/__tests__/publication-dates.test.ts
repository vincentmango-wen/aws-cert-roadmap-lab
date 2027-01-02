import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { aggregateUpdates } from "../aggregate";
import { groupUpdatesByDate } from "../group-by-date";
import { readPublicationDates, applyGitPublicationDates, publicationReceiptIds, checkReleaseDates } from "../publication-dates";
import { UpdatesPage } from "@/components/updates/UpdatesPage";
import { UpdatesSection } from "@/components/updates/UpdatesSection";
import { SectionUpdateList } from "@/components/updates/SectionUpdateList";
import type { Announcement } from "../types";

const today = "2027-01-08";
const langs = ["zh", "en", "ja"] as const;
const translations = {
  zh: { title: "新題庫", summary: "內容" },
  en: { title: "New questions", summary: "Details" },
  ja: { title: "新問題", summary: "内容" },
};
const legacy: Announcement = {
  id: "historic", date: "2026-12-01", published: true, category: "question-bank",
  eventKind: "new", translations, links: [{ path: "/questions/aif", labels: { zh: "題庫", en: "Questions", ja: "問題集" } }],
};
const pending: Announcement = { ...legacy, id: "pending", date: "", dateSource: "first-deployment" };
const correction: Announcement = { ...pending, id: "fix", corrects: "historic", eventKind: "update", translations: {
  zh: { ...translations.zh, updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "更正" }] }] },
  en: { ...translations.en, updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "Correction" }] }] },
  ja: { ...translations.ja, updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "訂正" }] }] },
}};
const notices = [legacy, pending, correction];
const row = (id: string, date = today) => ({ id, date });
const inventory = () => aggregateUpdates({ articles: [], announcements: notices, today, isPublicPath: () => true });
const dates = (rows: unknown) => readPublicationDates(rows, notices, today);

describe("Git-announcement dates", () => {
  it("accepts an empty date list with no guessed dates", () => {
    expect(dates([]).size).toBe(0);
    const value = inventory();
    expect(applyGitPublicationDates(value, dates([]))).toBe(value);
  });
  it.each([
    null, {}, [row("historic")], [row("missing")], [row("pending", "2027-02-29")],
    [row("pending", "2027-01-09")], [row("pending"), row("pending")],
    [{ ...row("pending"), locale: "zh" }], [{ id: "pending", date: 20270108 }],
  ])("rejects invalid date rows: %j", (value) => expect(() => dates(value)).toThrow());
  it("rejects changing an unpublished or already dated notice", () => {
    expect(() => readPublicationDates([row("pending")], [{ ...pending, published: false }], today)).toThrow();
    expect(() => readPublicationDates([row("pending")], [{ ...pending, date: today }], today)).toThrow();
    expect(() => readPublicationDates([row("pending")], [pending, pending], today)).toThrow();
  });
  it.each(langs)("shows static dates, pending only in Preview, retains old date and correction note (%s)", (locale) => {
    const result = applyGitPublicationDates(inventory(), dates([row("fix")]));
    const items = result.itemsByLocale[locale];
    expect(groupUpdatesByDate(items).map(g => g.date)).toEqual(["", today, "2026-12-01"]);
    expect(items.find(i => i.id === "announcement:fix")?.changeNotes).toMatchObject({ status: "available", entry: { date: today } });
    expect(publicationReceiptIds(items)).toEqual(["pending"]);
    const pendingCopy = { zh: "等待發布", en: "Awaiting publication", ja: "公開待ち" }[locale];
    const views = (showPendingPreview: boolean) => [
      renderToStaticMarkup(createElement(UpdatesPage, { items, locale, showPendingPreview })),
      renderToStaticMarkup(createElement(UpdatesSection, { items, locale, showPendingPreview })),
      renderToStaticMarkup(createElement(SectionUpdateList, { items, locale, section: "questions", showPendingPreview })),
    ];
    for (const html of views(true)) {
      expect(html).toContain(pendingCopy);
      expect(html).toContain(today);
      expect(html).not.toContain('dateTime=""');
    }
    for (const html of views(false)) {
      expect(html).not.toContain(pendingCopy);
      expect(html).toContain(today);
    }
    expect(items.find(i => i.id === "announcement:historic")?.date).toBe("2026-12-01");
    expect(applyGitPublicationDates(result, dates([row("fix")])).itemsByLocale[locale]).toEqual(items);
  });
  it("fails closed for dates targeting notices omitted by aggregation", () => {
    const result = inventory();
    result.itemsByLocale.en = result.itemsByLocale.en.filter(i => i.id !== "announcement:fix");
    expect(() => applyGitPublicationDates(result, dates([row("fix")]))).toThrow();
  });
  it("requires an exact date-only set for the newly included notices; leaves historical unknowns alone", () => {
    const before = [legacy, pending];
    const after = [...before, correction];
    const result = checkReleaseDates(before, after, new Map(), dates([row("fix")]), today);
    expect(result).toEqual(["fix"]);
    expect(() => checkReleaseDates(before, after, new Map(), new Map(), today)).toThrow();
    expect(() => checkReleaseDates(before, after, new Map(), dates([row("pending"), row("fix")]), today)).toThrow();
    expect(() => checkReleaseDates(before, after, new Map(), dates([row("fix", "2027-01-07")]), today)).toThrow();
    expect(() => checkReleaseDates(before, after, dates([row("pending", "2027-01-07")]), dates([row("fix")]), today)).toThrow();
    expect(() => checkReleaseDates(before, after, dates([row("pending", "2027-01-07")]), dates([row("pending"), row("fix")]), today)).toThrow();
  });
});
