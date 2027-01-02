import fs from "node:fs";
import { expect, it } from "vitest";
import enTerms from "../../../../contents/terms/terms.en.json";
import jaTerms from "../../../../contents/terms/terms.ja.json";
import zhTerms from "../../../../contents/terms/terms.zh.json";
import { readPerAnnouncement, perAnnouncementDirectory } from "../per-announcement";
import { aggregateUpdates } from "../aggregate";
import { isPublicUpdatesPath } from "../index";
import publicationDates from "../publication-dates.json";
import { selectSectionUpdates } from "../section-updates";

const terms = { en: enTerms, ja: jaTerms, zh: zhTerms };
const locales = ["en", "ja", "zh"] as const;
const id = "issue-709-inspector-ecr-pricing";
const date = "2027-01-02";
const docs = {
  en: "https://docs.aws.amazon.com/inspector/latest/user/scanning-ecr.html",
  ja: "https://docs.aws.amazon.com/ja_jp/inspector/latest/user/scanning-ecr.html",
  zh: "https://docs.aws.amazon.com/zh_tw/inspector/latest/user/scanning-ecr.html",
};
const prices = {
  en: "https://aws.amazon.com/inspector/pricing/",
  ja: "https://aws.amazon.com/jp/inspector/pricing/",
  zh: "https://aws.amazon.com/tw/inspector/pricing/",
};
const duration = "https://docs.aws.amazon.com/inspector/latest/user/scanning_resources_configure_duration_setting_ecr.html";
const expected = {
  en: ["imageStatus is ACTIVE", "ARCHIVED images are not scanned", "last in use on ECS/EKS, or last pull", "2026-10-15", "7 days", "14 days", "90 days", "Lifetime", "Restoring an image from ARCHIVED to ACTIVE triggers a new scan", "lastActivatedAt", "extending the push-date window alone does not reactivate expired scans", "monthly average of assessed instances", "actively running, scanned hours", "monthly average of scanned functions", "Inspector coverage hours", "standard and code scanning are charged separately", "number of images initially scanned on push and the number of rescans per month", "incur no rescan charges", "Temporary EBS snapshot storage"],
  ja: ["imageStatus が ACTIVE", "ARCHIVED のイメージはスキャンされない", "ECS/EKS の最終使用日、または最終プル日", "2026-10-15", "7 日", "14 日", "90 日", "Lifetime", "ARCHIVED から ACTIVE への復元時には新たなスキャン", "lastActivatedAt", "プッシュ期間を延長するだけでは期限切れで停止したスキャンは再開されない", "平均インスタンス数", "稼働時間に応じて按分", "平均関数数", "カバレッジ時間", "標準スキャンとコードスキャンは別々に課金", "初回スキャンのイメージ数と再スキャン回数", "再スキャン料金はかからない", "EBS スナップショットのストレージ料金"],
  zh: ["imageStatus 為 ACTIVE", "ARCHIVED 映像不掃描", "ECS/EKS 上次使用日期，或上次提取日期", "2026-10-15", "7 天", "14 天", "90 天", "Lifetime", "由 ARCHIVED 恢復為 ACTIVE 時會觸發新掃描", "lastActivatedAt", "僅延長推送期間不會重新啟用已過期而停止監控的掃描", "接受評估的平均數量", "受掃描的執行時數", "掃描的平均函式數", "Inspector 涵蓋時數", "標準掃描與程式碼掃描分開計費", "推送時初次掃描的映像數及重新掃描次數", "不計重新掃描費用", "暫時 EBS 快照儲存"],
};

it.each(locales)("explains current ECR eligibility and distinct Inspector billing in %s", locale => {
  const term = terms[locale].find(t => t.termId === "inspector")!;
  for (const phrase of expected[locale]) expect(term.practicalNote).toContain(phrase);
  expect(term.updatedAt).toBe(date);
});

it("adds a single pending glossary correction with only the three Inspector term records", () => {
  const path = `src/contents/updates/by-id/${id}.json`;
  const files = new Map<string, string>();
  if (fs.existsSync(path)) files.set(perAnnouncementDirectory + id + ".json", fs.readFileSync(path, "utf8"));
  const entries = readPerAnnouncement(files);
  expect([...entries.keys()]).toEqual([id]);
  const entry = entries.get(id)!;
  expect(entry.announcement).toMatchObject({ id, date: "", dateSource: "first-deployment", eventKind: "update", category: "glossary", published: true });
  expect(entry.record).toMatchObject({ id, disposition: "announce", announcementId: id });
  expect(entry.record!.changes.map(c => c.key).sort()).toEqual(locales.map(l => `frontend/contents/terms/terms.${l}.json#inspector`));
  expect(publicationDates).not.toEqual(expect.arrayContaining([expect.objectContaining({ id })]));
  const inventory = aggregateUpdates({ articles: [], announcements: [entry.announcement!], today: date, isPublicPath: isPublicUpdatesPath });
  for (const locale of locales) {
    const cards = inventory.itemsByLocale[locale].filter(i => i.id === `announcement:${id}`);
    const prefix = locale === "ja" ? "" : "/" + locale;
    expect(cards).toHaveLength(1);
    expect(cards[0].date).toBe("");
    expect(cards[0].links.map(l => l.href)).toEqual([`${prefix}/terms`]);
    expect(selectSectionUpdates(cards, "glossary", locale).map(n => n.id)).toEqual([`announcement:${id}`]);
    const notes = entry.announcement!.translations[locale].updateNotes ?? [];
    expect(notes[0]).toMatchObject({ type: "paragraph", children: [{ type: "text", value: expect.stringContaining(date) }] });
    expect(notes[1]).toMatchObject({ type: "paragraph", children: expect.arrayContaining(
      [docs[locale], duration, prices[locale]].map(href => expect.objectContaining({ type: "link", href })),
    ) });
  }
});
