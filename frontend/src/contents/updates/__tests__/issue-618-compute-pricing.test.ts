import fs from "node:fs";
import { expect, it } from "vitest";
import en from "../../../../contents/terms/terms.en.json";
import ja from "../../../../contents/terms/terms.ja.json";
import zh from "../../../../contents/terms/terms.zh.json";
import { readPerAnnouncement, perAnnouncementDirectory } from "../per-announcement";
import { aggregateUpdates } from "../aggregate";
import { isPublicUpdatesPath } from "../index";

const terms = { en, ja, zh };
const lambdaPricing = "https://aws.amazon.com/lambda/pricing/";
const fargatePricing = "https://aws.amazon.com/fargate/pricing/";
const ec2Pricing = "https://aws.amazon.com/ec2/pricing/on-demand/";
const date = "2026-12-27";
const expected = {
  en: {
    lambda: ["Default on-demand Event Functions", "no invocations", "even without requests", "Managed Instances", "without separately billing", "SnapStart"],
    fargate: ["requested vCPU", "image download", "not measured CPU utilization", "unused capacity", "no universal utilization cutoff"],
  },
  ja: {
    lambda: ["オンデマンド Event Functions", "呼び出しがなければ", "リクエストがなくても", "Managed Instances", "別途課金されない", "SnapStart"],
    fargate: ["要求した vCPU", "イメージの取得開始", "実測 CPU 使用率", "未使用の容量", "一律の使用率基準"],
  },
  zh: {
    lambda: ["隨需 Event Functions", "沒有呼叫", "沒有請求", "Managed Instances", "不另按每次請求", "SnapStart"],
    fargate: ["所請求的 vCPU", "下載映像開始", "並非按 CPU 實際使用率", "未使用的容量", "沒有固定的使用率"],
  },
};

it.each(["zh", "ja", "en"] as const)("distinguishes Lambda idle charges and managed-instance billing in %s", (locale) => {
  const entry = terms[locale].find(t => t.termId === "lambda")!;
  const paragraph = entry.practicalNote.split("\n\n")[1];
  for (const phrase of expected[locale].lambda) expect(paragraph.toLowerCase()).toContain(phrase.toLowerCase());
  expect(paragraph).toContain("Provisioned Concurrency");
  expect(entry.officialDocs.map(d => d.url)).toContain(lambdaPricing);
  expect(entry.updatedAt).toBe(date);
  expect(entry.practicalNote).toContain("2026-11-21");
});

it.each(["zh", "ja", "en"] as const)("distinguishes Fargate requested capacity from EC2 running time in %s", (locale) => {
  const entry = terms[locale].find(t => t.termId === "fargate")!;
  for (const phrase of expected[locale].fargate) expect(entry.practicalNote.split("\n\n")[1].toLowerCase()).toContain(phrase.toLowerCase());
  expect(entry.officialDocs.map(d => d.url)).toEqual(expect.arrayContaining([fargatePricing, ec2Pricing]));
  expect(entry.costNotes?.[0]).toMatch(/requested|要求|請求/);
  expect(entry.updatedAt).toBe(date);
  expect(entry.practicalNote).toContain("2026-11-21");
});

it("renders the two separate first-deployment notices exactly once per locale with disjoint coverage", () => {
  const ids = ["issue-618-lambda-pricing", "issue-618-fargate-pricing"] as const;
  const files = new Map<string, string>();
  for (const id of ids) {
    const file = `src/contents/updates/by-id/${id}.json`;
    if (fs.existsSync(file)) files.set(perAnnouncementDirectory + id + ".json", fs.readFileSync(file, "utf8"));
  }
  const entries = readPerAnnouncement(files);
  expect([...entries.keys()].sort()).toEqual([...ids].sort());
  const notices = ids.map(id => entries.get(id)!.announcement!);
  const inventory = aggregateUpdates({ articles: [], announcements: notices, today: date, isPublicPath: isPublicUpdatesPath });
  for (const id of ids) {
    const entry = entries.get(id)!;
    expect(entry.announcement).toMatchObject({ id, date: "", dateSource: "first-deployment", eventKind: "update", category: "glossary", published: true });
    expect(entry.record).toMatchObject({ id, disposition: "announce", announcementId: id });
    const term = id.includes("lambda") ? "lambda" : "fargate";
    expect(entry.record!.changes.map(c => c.key).sort()).toEqual(["en", "ja", "zh"].map(l => `frontend/contents/terms/terms.${l}.json#${term}`));
    for (const locale of ["zh", "ja", "en"] as const) {
      const cards = inventory.itemsByLocale[locale].filter(i => i.id === `announcement:${id}`);
      expect(cards).toHaveLength(1);
      expect(cards[0].links[0].href).toBe(`${locale === "ja" ? "" : "/" + locale}/terms`);
      expect(cards[0].date).toBe("");
    }
  }
});
