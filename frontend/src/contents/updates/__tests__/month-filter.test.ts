import { describe, expect, it } from "vitest";
import { groupUpdatesByDate } from "../group-by-date";
import { applyFirstPublicationDates } from "../first-publication";
import { getUpdateMonths, getLatestUpdateMonth, resolveUpdatePeriod, isUpdateGroupVisible, formatUpdateMonth } from "../month-filter";
import type { UpdateItem } from "../types";

const entry = (id: string, date: string, dateSource?: "first-deployment"): UpdateItem => ({
  id, date, dateSource, dateLabel: "announced", category: "feature", eventKind: "new",
  title: id, summary: id, links: [], changeNotes: { status: "not-applicable" },
});
const items = [
  entry("announcement:pending", "", "first-deployment"),
  entry("blog:dec", "2026-12-31"), entry("announcement:dec2", "2026-12-01"),
  entry("blog:sept", "2026-09-30"), entry("blog:jan", "2026-01-01"),
  entry("blog:prev", "2025-12-31"),
];
const groups = groupUpdatesByDate(items);
const visible = (source: typeof groups, query: string | null, hash = "") => {
  const { period } = resolveUpdatePeriod(source, query, hash);
  const latest = getLatestUpdateMonth(source);
  return source.filter(g => isUpdateGroupVisible(g, period, latest)).flatMap(g => g.items.map(i => i.id));
};

describe("Updates month filter", () => {
  it("uses populated calendar months, includes gaps and crosses years", () => {
    expect(getLatestUpdateMonth(groups)).toBe("2026-12");
    expect(getUpdateMonths(groups)).toEqual([
      "2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07", "2026-06",
      "2026-05", "2026-04", "2026-03", "2026-02", "2026-01", "2025-12",
    ]);
    expect(getLatestUpdateMonth(groupUpdatesByDate([entry("older", "2024-02-29")]))).toBe("2024-02");
    expect(getUpdateMonths(groupUpdatesByDate([entry("leap", "2024-02-29"), entry("march", "2024-03-01")]))).toEqual(["2024-03", "2024-02"]);
    expect(getLatestUpdateMonth([])).toBeUndefined();
    expect(getUpdateMonths(groupUpdatesByDate([items[0]]))).toEqual([]);
  });

  it("defaults to the latest populated calendar month plus undated, and preserves the source", () => {
    const before = structuredClone(groups);
    expect(visible(groups, null)).toEqual(["announcement:pending", "blog:dec", "announcement:dec2"]);
    expect(visible(groups, "2026-12")).toEqual(["blog:dec", "announcement:dec2"]);
    expect(visible(groups, "2026-09")).toEqual(["blog:sept"]);
    expect(visible(groups, "2026-10")).toEqual([]);
    expect(visible(groups, "2024-02")).toEqual([]);
    expect(visible(groups, "all")).toEqual(items.map(i => i.id));
    expect(groups).toEqual(before);
  });

  it("treats malformed months as latest but a valid empty month as an explicit period", () => {
    for (const value of ["", "2026-00", "2026-13", "2026-9", "0000-01", "latest", "<script>", "2026-12-01"]) {
      expect(resolveUpdatePeriod(groups, value, "").period).toBe("latest");
    }
    expect(resolveUpdatePeriod(groups, "2026-10", "").period).toBe("2026-10");
    expect(visible([], null)).toEqual([]);
    expect(visible(groupUpdatesByDate([items[0]]), null)).toEqual(["announcement:pending"]);
  });

  it("opens original item and date anchors before applying a conflicting month", () => {
    expect(resolveUpdatePeriod(groups, "2026-12", "#blog%3Asept")).toEqual({ period: "2026-09", anchorId: "blog:sept" });
    expect(resolveUpdatePeriod(groups, null, "#date-2025-12-31")).toEqual({ period: "2025-12", anchorId: "date-2025-12-31" });
    expect(resolveUpdatePeriod(groups, "2026-09", "#announcement:pending")).toEqual({ period: "all", anchorId: "announcement:pending" });
    expect(resolveUpdatePeriod(groups, "2026-09", "#undated-announcements")).toEqual({ period: "all", anchorId: "undated-announcements" });
    expect(resolveUpdatePeriod(groups, "2026-09", "#unknown")).toEqual({ period: "2026-09" });
    expect(resolveUpdatePeriod(groups, "2026-09", "#%zz")).toEqual({ period: "2026-09" });
  });

  it("regroups a receipt exactly once and updates latest without moving a manual month", () => {
    const receipt = new Map([["pending", "2027-01-01"]]);
    const resolved = groupUpdatesByDate(applyFirstPublicationDates(items, receipt));
    expect(visible(resolved, null)).toEqual(["announcement:pending"]);
    expect(visible(resolved, "2026-12")).toEqual(["blog:dec", "announcement:dec2"]);
    expect(visible(resolved, "all").filter(id => id === "announcement:pending")).toHaveLength(1);
    expect(resolveUpdatePeriod(resolved, "2026-12", "#announcement:pending").period).toBe("2027-01");
    const failed = groupUpdatesByDate(applyFirstPublicationDates(items, new Map()));
    expect(visible(failed, null)).toEqual(["announcement:pending", "blog:dec", "announcement:dec2"]);
    const pastReceipt = groupUpdatesByDate(applyFirstPublicationDates(items, new Map([["pending", "2026-10-01"]])));
    expect(visible(pastReceipt, null)).toEqual(["blog:dec", "announcement:dec2"]);
    expect(visible(pastReceipt, "2026-10")).toEqual(["announcement:pending"]);
  });

  it("formats the same month in each locale", () => {
    expect(formatUpdateMonth("2026-12", "en")).toBe("December 2026");
    expect(formatUpdateMonth("2026-12", "en", true)).toBe("Dec 2026");
    expect(formatUpdateMonth("2026-12", "ja", true)).toBe("2026年12月");
    expect(formatUpdateMonth("2026-12", "zh", true)).toBe("2026年12月");
    expect(formatUpdateMonth("2026-12", "ja")).toBe("2026年12月");
    expect(formatUpdateMonth("2026-12", "zh")).toBe("2026年12月");
  });
});
