import fs from "node:fs";
import { expect, it } from "vitest";
import enTerms from "../../../../contents/terms/terms.en.json";
import jaTerms from "../../../../contents/terms/terms.ja.json";
import zhTerms from "../../../../contents/terms/terms.zh.json";
import enQuestions from "../../../../contents/questions/saa-c03.en.json";
import jaQuestions from "../../../../contents/questions/saa-c03.ja.json";
import zhQuestions from "../../../../contents/questions/saa-c03.zh.json";
import { readPerAnnouncement, perAnnouncementDirectory } from "../per-announcement";
import { aggregateUpdates } from "../aggregate";
import { isPublicUpdatesPath } from "../index";
import { selectSectionUpdates } from "../section-updates";
import type { Question } from "@/types/question";

const terms = { en: enTerms, ja: jaTerms, zh: zhTerms };
const questions = { en: enQuestions, ja: jaQuestions, zh: zhQuestions };
const locales = ["en", "ja", "zh"] as const;
const id = "issue-667-inspector-scan-coverage";
const date = "2027-01-01";
const docBases = {
  en: "https://docs.aws.amazon.com/inspector/latest/user/",
  ja: "https://docs.aws.amazon.com/ja_jp/inspector/latest/user/",
  zh: "https://docs.aws.amazon.com/zh_tw/inspector/latest/user/",
};
const products = {
  en: "https://aws.amazon.com/inspector/",
  ja: "https://aws.amazon.com/jp/inspector/",
  zh: "https://aws.amazon.com/tw/inspector/",
};
const expected = {
  en: {
    note: ["Network reachability findings are exclusive to EC2 instances.", "enable standard scanning first", "optional Lambda code scanning", "supported runtimes and resource eligibility", "In hybrid scanning mode", "Amazon EBS snapshots", "does not automatically exclude"],
    question: "it generates network reachability findings only for EC2 instances.",
    choice: "generates network reachability findings only for EC2 instances.",
    correct: "Enable Amazon GuardDuty",
  },
  ja: {
    note: ["ネットワーク到達可能性の検出結果は EC2 インスタンスに限られる。", "標準スキャンを先に有効化", "オプションの Lambda コードスキャン", "サポートするランタイムと対象条件", "ハイブリッドスキャンモード", "Amazon EBS スナップショット", "必ず対象外になるわけではなく"],
    question: "ネットワーク到達可能性の検出結果は EC2 インスタンスに限られる。",
    choice: "ネットワーク到達可能性の検出結果を生成するのは EC2 インスタンスに限られます。",
    correct: "Amazon GuardDutyを有効化する",
  },
  zh: {
    note: ["網路可達性類型的偵測結果僅適用於 EC2 執行個體。", "必須先啟用標準掃描", "選用的 Lambda 程式碼掃描", "執行環境與資格條件", "混合掃描模式", "Amazon EBS 快照", "不代表一定無法掃描"],
    question: "網路可達性類型的偵測結果僅適用於 EC2 執行個體。",
    choice: "僅為 EC2 執行個體產生網路可達性類型的偵測結果。",
    correct: "啟用 Amazon GuardDuty",
  },
};

it.each(locales)("distinguishes eligible Inspector scan methods and finding types in %s", (locale) => {
  const entry = terms[locale].find(t => t.termId === "inspector")!;
  for (const phrase of expected[locale].note) expect(entry.practicalNote).toContain(phrase);
  expect(entry.officialDocs.map(d => d.url)).toEqual(expect.arrayContaining([
    products[locale],
    ...["what-is-inspector.html", "scanning-ec2.html", "scanning-lambda.html", "findings-types.html", "supported.html"].map(p => docBases[locale] + p),
  ]));
  expect(entry.updatedAt).toBe("2027-01-02");
});

it.each(locales)("clarifies the Inspector distractor without changing GuardDuty as answer in %s", (locale) => {
  const q = (questions[locale] as Question[]).find(q => q.questionId === "saa-035")!;
  expect(q.practicalNote).toContain(expected[locale].question);
  expect(q.choiceExplanations?.C).toContain(expected[locale].choice);
  expect(q.correctChoiceId).toBe("D");
  expect(q.choices.map(c => c.choiceId)).toEqual(["A", "B", "C", "D"]);
  expect(q.choices.find(c => c.choiceId === "D")?.text).toBe(expected[locale].correct);
  expect(q.officialDocs?.map(d => d.url)).toContain(docBases[locale] + "findings-types.html");
  expect(q.createdAt).toBe("2026-07-31");
  expect(q.updatedAt).toBe(date);
});

it("renders one localized correction across both sections with only the six Inspector records", () => {
  const file = `src/contents/updates/by-id/${id}.json`;
  const files = new Map<string, string>();
  if (fs.existsSync(file)) files.set(perAnnouncementDirectory + id + ".json", fs.readFileSync(file, "utf8"));
  const entries = readPerAnnouncement(files);
  expect([...entries.keys()]).toEqual([id]);
  const entry = entries.get(id)!;
  expect(entry.announcement).toMatchObject({ id, date: "", dateSource: "first-deployment", eventKind: "update", category: "question-bank", published: true });
  expect(entry.record).toMatchObject({ id, disposition: "announce", announcementId: id });
  expect(entry.record!.changes.map(c => c.key).sort()).toEqual([
    ...locales.map(l => `frontend/contents/questions/saa-c03.${l}.json#saa-035`),
    ...locales.map(l => `frontend/contents/terms/terms.${l}.json#inspector`),
  ]);
  const inventory = aggregateUpdates({ articles: [], announcements: [entry.announcement!], today: date, isPublicPath: isPublicUpdatesPath });
  for (const locale of locales) {
    const cards = inventory.itemsByLocale[locale].filter(i => i.id === `announcement:${id}`);
    const prefix = locale === "ja" ? "" : "/" + locale;
    expect(cards).toHaveLength(1);
    expect(cards[0].links.map(l => l.href)).toEqual([`${prefix}/questions/saa`, `${prefix}/terms`]);
    expect(cards[0].date).toBe("");
    for (const kind of ["questions", "glossary"] as const) {
      const notices = selectSectionUpdates(cards, kind, locale);
      expect(notices.map(n => n.id)).toEqual([`announcement:${id}`]);
      expect(notices[0].href).toBe(`${prefix}/updates#announcement:${id}`);
    }
    expect(entry.announcement!.translations[locale].summary).toContain("Amazon GuardDuty");
    const notes = entry.announcement!.translations[locale].updateNotes ?? [];
    expect(notes[0]).toMatchObject({ type: "paragraph", children: [{ type: "text", value: expect.stringContaining(date) }] });
    expect(notes[1]).toMatchObject({ type: "paragraph", children: expect.arrayContaining(
      ["scanning-ec2.html", "scanning-lambda.html", "findings-types.html"].map(p => expect.objectContaining({ type: "link", href: docBases[locale] + p })),
    ) });
  }
});
