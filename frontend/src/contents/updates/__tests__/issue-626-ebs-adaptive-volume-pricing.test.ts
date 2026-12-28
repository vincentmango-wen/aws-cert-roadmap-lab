import fs from "node:fs";
import { expect, it } from "vitest";
import en from "../../../../contents/terms/terms.en.json";
import ja from "../../../../contents/terms/terms.ja.json";
import zh from "../../../../contents/terms/terms.zh.json";
import { readPerAnnouncement, perAnnouncementDirectory } from "../per-announcement";
import { aggregateUpdates } from "../aggregate";
import { isPublicUpdatesPath } from "../index";

const terms = { en, ja, zh };
const id = "issue-626-ebs-adaptive-volume-pricing";
const date = "2026-12-28";
const sources = [
  "https://aws.amazon.com/about-aws/whats-new/2026/11/ebs-adaptive-volumes/",
  "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volume-types.html",
  "https://aws.amazon.com/ebs/pricing/",
];
const expected = {
  en: ["provisioned capacity", "used storage", "performance is provisioned and billed separately", "does not include baseline IOPS or throughput", "maximum capacity", "counts toward your quota", "TRIM", "cannot be configured as Multi-AZ", "throughput scales with provisioned IOPS"],
  ja: ["プロビジョニングした容量", "使用したストレージ", "性能は別々に設定・課金", "ベースライン IOPS とスループットは含まれない", "最大容量", "クォータに算入", "TRIM", "Multi-AZ に構成できない", "設定した IOPS に応じてスループットが変わる"],
  zh: ["預先配置的容量", "實際使用的儲存空間", "效能另行配置與計費", "不含基準 IOPS 與輸送量", "最大容量", "計入配額", "TRIM", "不能配置為 Multi-AZ", "輸送量隨佈建 IOPS 變化"],
};

it.each(["zh", "ja", "en"] as const)("distinguishes adaptive and ordinary EBS billing in %s", (locale) => {
  const entry = terms[locale].find(t => t.termId === "ebs")!;
  expect(entry.costNotes?.[0]).toMatch(/gp3a.*io2a/);
  for (const phrase of expected[locale]) expect(entry.practicalNote).toContain(phrase);
  expect(entry.officialDocs.map(d => d.url)).toEqual(expect.arrayContaining(sources));
  expect(entry.updatedAt).toBe(date);
});

it("renders one localized first-deployment correction with only EBS coverage", () => {
  const file = `src/contents/updates/by-id/${id}.json`;
  const files = new Map<string, string>();
  if (fs.existsSync(file)) files.set(perAnnouncementDirectory + id + ".json", fs.readFileSync(file, "utf8"));
  const entries = readPerAnnouncement(files);
  expect([...entries.keys()]).toEqual([id]);
  const entry = entries.get(id)!;
  expect(entry.announcement).toMatchObject({ id, date: "", dateSource: "first-deployment", eventKind: "update", category: "glossary", published: true });
  expect(entry.record).toMatchObject({ id, disposition: "announce", announcementId: id });
  expect(entry.record!.changes.map(c => c.key).sort()).toEqual(["en", "ja", "zh"].map(l => `frontend/contents/terms/terms.${l}.json#ebs`));
  const inventory = aggregateUpdates({ articles: [], announcements: [entry.announcement!], today: date, isPublicPath: isPublicUpdatesPath });
  for (const locale of ["zh", "ja", "en"] as const) {
    const cards = inventory.itemsByLocale[locale].filter(i => i.id === `announcement:${id}`);
    expect(cards).toHaveLength(1);
    expect(cards[0].links[0].href).toBe(`${locale === "ja" ? "" : "/" + locale}/terms`);
    expect(cards[0].date).toBe("");
  }
});
