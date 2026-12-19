import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { announcements } from "../../updates/announcements";
import { aggregateUpdates } from "../../updates/aggregate";
import { isPublicUpdatesPath } from "../../updates";

const locales = ["zh", "ja", "en"] as const;
const id = "waf-pricing-correction";
const pricing = "https://aws.amazon.com/waf/pricing/";
const clarification = "https://aws.amazon.com/blogs/security/introducing-aws-waf-simplified-pricing/";

it.each(locales)("keeps the SAA-031 answer and exposes dated WAF guidance with primary sources in %s", (locale) => {
  const read = (name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "contents", name), "utf8"));
  const q = read(`questions/saa-c03.${locale}.json`).find((v: { questionId: string }) => v.questionId === "saa-031");
  const term = read(`terms/terms.${locale}.json`).find((v: { termId: string }) => v.termId === "waf");
  expect(q.correctChoiceId).toBe("B");
  expect(q.practicalNote).not.toContain("\n\n\n");
  if (locale === "zh") {
    for (const record of [q, term]) expect(record.practicalNote).toContain("截至 2027-01-31（含當日）的用量");
    expect(JSON.stringify(announcements.find((entry) => entry.id === id))).toContain("截至 2027-01-31（含當日）的用量");
  }
  expect(q.choices.map((v: { choiceId: string }) => v.choiceId)).toEqual(["A", "B", "C", "D"]);
  for (const record of [q, term]) {
    for (const date of ["2026-11-28", "2026-11-23", "2027-01-31", "2027-02-01"]) expect(record.practicalNote).toContain(date);
    expect(record.officialDocs.map((doc: { url: string }) => doc.url)).toEqual(expect.arrayContaining([pricing, clarification]));
  }
});

it("publishes the approved WAF announcement using the PR date", () => {
  const entries = announcements.filter((entry) => entry.id === id);
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({ eventKind: "update", category: "question-bank", published: true, date: "2026-12-04" });
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-12-10", isPublicPath: isPublicUpdatesPath });
  for (const locale of locales) expect(result.itemsByLocale[locale].filter((entry) => entry.id === `announcement:${id}`)).toHaveLength(1);
  expect(result.diagnostics).toEqual([{ code: "future-date", id: "announcement:saa-045-gp3-performance-correction" }, { code: "future-date", id: "announcement:aws-budgets-alerts-not-spending-cap" }, { code: "future-date", id: "announcement:practice-random-question-436" }, { code: "future-date", id: "announcement:ebs-az-guidance-correction-415" }, { code: "future-date", id: "announcement:saa-c03-069-078" }, { code: "future-date", id: "announcement:app-runner-saa-050-correction-2026-12-12" }, { code: "future-date", id: "announcement:cloudtrail-glossary-coverage-404" }, { code: "future-date", id: "announcement:clf-013-cloudtrail-coverage-450" }, { code: "future-date", id: "announcement:aif-c01-031-060" }, { code: "future-date", id: "announcement:clf-c02-053-082" }, { code: "future-date", id: "announcement:saa-040-ebs-scope-correction-484" }, { code: "future-date", id: "announcement:elb-glossary-correction-481" }, { code: "future-date", id: "announcement:acm-glossary-correction-482" }, { code: "future-date", id: "announcement:aif-c01-061-090" }, { code: "future-date", id: "announcement:clf-c02-083-132" }, { code: "future-date", id: "announcement:clf-c02-133-142" }, { code: "future-date", id: "announcement:aif-c01-091-140" }]);
});

it("publishes exactly one localized WAF correction with a later synthetic announcement date", () => {
  const entry = announcements.find((value) => value.id === id);
  expect(entry).toBeDefined();
  if (!entry) return;
  // This date is fixture-only, not a release instruction or a production date.
  const candidate = { ...structuredClone(entry), published: true, date: "2026-12-10" };
  const values = announcements.map((value) => value.id === id ? candidate : value);
  const result = aggregateUpdates({ articles: [], announcements: values, today: "2026-12-10", isPublicPath: isPublicUpdatesPath });
  for (const locale of locales) {
    const matches = result.itemsByLocale[locale].filter((value) => value.id === `announcement:${id}`);
    expect(matches).toHaveLength(1);
    const item = matches[0];
    expect(item).toMatchObject({ date: "2026-12-10", dateLabel: "announced", eventKind: "update", changeNotes: { status: "available" } });
    expect(JSON.stringify(item.changeNotes)).toContain("2026-11-28");
    expect(JSON.stringify(item.changeNotes)).toContain(pricing);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    expect(item.links.map((link) => link.href)).toEqual([`${prefix}/questions/saa`, `${prefix}/terms`]);
    expect(result.itemsByLocale[locale][0].id).toBe(`announcement:${id}`);
    expect(result.itemsByLocale[locale].some((value) => value.id === "announcement:lambda-event-functions-timeout-correction")).toBe(true);
  }
  expect(result.diagnostics).toEqual([{ code: "future-date", id: "announcement:saa-045-gp3-performance-correction" }, { code: "future-date", id: "announcement:aws-budgets-alerts-not-spending-cap" }, { code: "future-date", id: "announcement:practice-random-question-436" }, { code: "future-date", id: "announcement:ebs-az-guidance-correction-415" }, { code: "future-date", id: "announcement:saa-c03-069-078" }, { code: "future-date", id: "announcement:app-runner-saa-050-correction-2026-12-12" }, { code: "future-date", id: "announcement:cloudtrail-glossary-coverage-404" }, { code: "future-date", id: "announcement:clf-013-cloudtrail-coverage-450" }, { code: "future-date", id: "announcement:aif-c01-031-060" }, { code: "future-date", id: "announcement:clf-c02-053-082" }, { code: "future-date", id: "announcement:saa-040-ebs-scope-correction-484" }, { code: "future-date", id: "announcement:elb-glossary-correction-481" }, { code: "future-date", id: "announcement:acm-glossary-correction-482" }, { code: "future-date", id: "announcement:aif-c01-061-090" }, { code: "future-date", id: "announcement:clf-c02-083-132" }, { code: "future-date", id: "announcement:clf-c02-133-142" }, { code: "future-date", id: "announcement:aif-c01-091-140" }]);
});

const shieldScope = {
  zh: ["僅限 Shield Advanced 保護的資源", "現行計費", "既有 WAF 包含範圍", "不代表所有 WAF 功能免費", "進階防護請求仍可能另計費"],
  en: ["Only resources protected by Shield Advanced", "current pricing", "existing WAF entitlement", "not all WAF features are free", "premium protection requests can still incur charges"],
  ja: ["Shield Advanced で保護されたリソースに限り", "現行料金", "既存の WAF 利用枠", "すべての WAF 機能が無料になるわけではない", "高度な保護のリクエストには引き続き料金が発生する場合がある"],
};
it.each(locales)("limits the Shield Advanced pricing exception to protected resources in %s", (locale) => {
  const read = (name: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), "contents", name), "utf8"));
  const q = read(`questions/saa-c03.${locale}.json`).find((v: { questionId: string }) => v.questionId === "saa-031");
  const term = read(`terms/terms.${locale}.json`).find((v: { termId: string }) => v.termId === "waf");
  for (const record of [q, term]) {
    for (const phrase of shieldScope[locale]) expect(record.practicalNote).toContain(phrase);
    expect(record.practicalNote).toContain("2026-11-29");
    expect(record.practicalNote.indexOf("2026-11-29")).toBeGreaterThan(record.practicalNote.indexOf("2026-11-28"));
  }
  expect(term.costNotes[0]).toContain("Shield Advanced");
  expect(q.correctChoiceId).toBe("B");
});
