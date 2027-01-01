import fs from "node:fs";
import { expect, it } from "vitest";
import en from "../../../../contents/terms/terms.en.json";
import ja from "../../../../contents/terms/terms.ja.json";
import zh from "../../../../contents/terms/terms.zh.json";

const terms = { en, ja, zh };
const budgetsSource = "https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-action-block-bedrock.html";
const spendLimitSource = "https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html";
const creditsSource = "https://aws.amazon.com/about-aws/whats-new/2026/12/free-tier-credits-amplify-dynamodb/";
const acmSources = ["https://aws.amazon.com/certificate-manager/pricing/", "https://aws.amazon.com/about-aws/whats-new/2026/11/aws-certificate-manager-essentials-pro-plans/"];
const expected = {
  en: { budgets: ["management account", "SCP", "new inference requests", "already running", "not an immediate account-wide spending cap"], freeTier: ["Paid plan", "project-level", "pre-tax", "90 days", "USD 20", "five of seven", "USD 100"], acm: ["Essentials", "Pro", "ACME", "export-certificate", "AWS Private CA", "Tokyo", "Taipei", "monthly allowance"] },
  ja: { budgets: ["管理アカウント", "SCP", "新規推論リクエスト", "実行中", "即時のアカウント全体の支出上限ではない"], freeTier: ["Paid プラン", "プロジェクト単位", "税引前", "90 日", "20 米ドル", "7 つから 5 つ", "100 米ドル"], acm: ["Essentials", "Pro", "ACME", "export-certificate", "AWS Private CA", "東京", "台北", "月間無料枠"] },
  zh: { budgets: ["管理帳戶", "SCP", "新的推論請求", "執行中的", "不是即時的帳戶整體支出上限"], freeTier: ["Paid 方案", "專案層級", "稅前", "90 天", "20 美元", "7 項中選 5 項", "100 美元"], acm: ["Essentials", "Pro", "ACME", "export-certificate", "AWS Private CA", "東京", "臺北", "每月免費額度"] },
};

it.each(["en", "ja", "zh"] as const)("keeps the approved pricing and cost-control distinctions in %s", (locale) => {
  const budgets = terms[locale].find(({ termId }) => termId === "aws-budgets")!;
  const acm = terms[locale].find(({ termId }) => termId === "acm")!;
  const article = fs.readFileSync(`contents/blog/${locale}/aws-free-tier-portfolio.mdx`, "utf8");
  for (const phrase of expected[locale].budgets) expect(budgets.practicalNote).toContain(phrase);
  expect(budgets.officialDocs.map(({ url }) => url)).toContain(budgetsSource);
  for (const phrase of expected[locale].freeTier) expect(article).toContain(phrase);
  expect(article).toContain(spendLimitSource);
  expect(article).toContain(creditsSource);
  for (const phrase of expected[locale].acm) expect(acm.practicalNote).toContain(phrase);
  expect(acm.officialDocs.map(({ url }) => url)).toEqual(expect.arrayContaining(acmSources));
  expect(acm.updatedAt).toBe("2026-12-28");
  expect(budgets.updatedAt).toBe("2026-12-28");
  expect(article).toContain('publishedAt: "2026-06-01"');
  expect(article).toContain('updatedAt: "2027-01-01"');
});
