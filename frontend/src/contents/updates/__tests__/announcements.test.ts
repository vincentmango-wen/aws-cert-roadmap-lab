import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { announcements } from "../announcements";
import { aggregateUpdates } from "../aggregate";
import { readArticleCandidates } from "../article-sources";
import { isPublicUpdatesPath, selectHomeUpdates } from "../index";
import type { Announcement, ArticleCandidate } from "../types";

const make = (id = "first", date = "2026-11-09"): Announcement => ({ id, date, eventKind: "update", category: "feature", published: true, links: [], translations: {
  ja: { title: "日本語", summary: "説明", updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "更新内容" }] }] },
  en: { title: "English", summary: "Summary", updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "Complete update" }] }] },
  zh: { title: "繁體中文", summary: "說明", updateNotes: [{ type: "paragraph", children: [{ type: "text", value: "完整更新說明" }] }] },
} });
const run = (values: Announcement[], isPublicPath = () => true) => aggregateUpdates({ articles: [], announcements: values, today: "2026-11-12", isPublicPath });

it.each(["zh", "ja", "en"] as const)("shows the AWS Budgets correction once with a localized glossary link in %s", locale => {
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-12-11", isPublicPath: isPublicUpdatesPath });
  const matches = result.itemsByLocale[locale].filter(item => item.id === "announcement:aws-budgets-alerts-not-spending-cap");
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({
    category: "glossary", eventKind: "update", date: "2026-12-11", changeNotes: { status: "available" },
    links: [{ href: `${locale === "ja" ? "" : `/${locale}`}/terms` }],
  });
});

it.each(["zh", "ja", "en"] as const)("publishes the issue-397 glossary notice once in %s", locale => {
  const notices = announcements.filter(value => value.id === "glossary-comparison-destinations-397");
  expect(notices).toHaveLength(1);
  const notice = notices[0];
  expect(notice).toMatchObject({ category: "glossary", eventKind: "new", published: true, date: "2026-12-07" });
  expect(notice.translations[locale].title.trim().length).toBeGreaterThan(0);
  expect(notice.translations[locale].summary.trim().length).toBeGreaterThan(0);
  expect(notice.links).toHaveLength(1);
  expect(notice.links[0].path).toBe("/terms");
  expect(notice.links[0].labels[locale].trim().length).toBeGreaterThan(0);
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-12-07", isPublicPath: isPublicUpdatesPath });
  const items = result.itemsByLocale[locale].filter(item => item.id === "announcement:glossary-comparison-destinations-397");
  expect(items).toHaveLength(1);
  expect(items[0].links[0].href).toBe(`${locale === "ja" ? "" : `/${locale}`}/terms`);
});

it.each(["ja", "en", "zh"] as const)("announces the certification overview with a public localized link in %s", (locale) => {
  const notice = announcements.find(value => value.id === "aws-certification-overview");
  expect(notice).toMatchObject({ eventKind: "new", category: "feature", date: "2026-12-03", published: true });
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-12-03", isPublicPath: isPublicUpdatesPath });
  const items = result.itemsByLocale[locale].filter(item => item.id === "announcement:aws-certification-overview");
  expect(items).toHaveLength(1);
  expect(items[0].links[0].href).toBe(`${locale === "ja" ? "" : `/${locale}`}/certifications`);
  expect(items[0].title).toBe(notice?.translations[locale].title);
  expect(items[0].summary).toBe(notice?.translations[locale].summary);
  expect(aggregateUpdates({ articles: [], announcements, today: "2026-12-02", isPublicPath: isPublicUpdatesPath }).itemsByLocale[locale].some(item => item.id === "announcement:aws-certification-overview")).toBe(false);
});

it.each(["ja", "en", "zh"] as const)("publishes the SAA-045 correction once and keeps B in %s", (locale) => {
  const id = "saa-045-gp3-performance-correction";
  const date = "2026-12-11";
  const notices = announcements.filter(value => value.id === id);
  expect(notices).toHaveLength(1);
  expect(notices[0]).toMatchObject({ eventKind: "update", category: "question-bank", date, published: true });
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id === `announcement:${id}`);
  expect(view("2026-12-10")).toEqual([]);
  const items = view(date);
  expect(items).toHaveLength(1);
  expect(items[0].links[0].href).toBe(`${locale === "ja" ? "" : `/${locale}`}/questions/saa`);
  expect(items[0].changeNotes.status).toBe("available");
  const bank = JSON.parse(fs.readFileSync(path.join(process.cwd(), `contents/questions/saa-c03.${locale}.json`), "utf8"));
  const question = bank.find((value: { questionId: string }) => value.questionId === "saa-045");
  expect(question).toMatchObject({ published: true, correctChoiceId: "B", updatedAt: date });
  expect(question.question).toContain("Nitro");
  expect(question.question).toContain("16 KiB");
  expect(question.choiceExplanations.A).toContain("30,000 IOPS");
  expect(question.choiceExplanations.A).toContain("500 MiB/s");
  expect(question.choiceExplanations.B).toContain("io2 Block Express");
  expect(question.practicalNote).toContain(date);
});

it.each([
  ["ja", "練習問題に「ランダムに出題」を追加", "/questions"],
  ["en", "Random question navigation for practice", "/en/questions"],
  ["zh", "練習題新增「隨機出題」", "/zh/questions"],
] as const)("shows random question navigation once on the announcement date in %s", (locale, title, href) => {
  const id = "practice-random-question-436";
  const date = "2026-12-12";
  const list = announcements.filter(value => value.id === id);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ category: "feature", eventKind: "new", date, published: true });
  const get = (today: string) => aggregateUpdates({
    articles: [], announcements, today, isPublicPath: isPublicUpdatesPath,
  }).itemsByLocale[locale].filter(item => item.id === `announcement:${id}`);
  expect(get("2026-12-11")).toEqual([]);
  const items = get(date);
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ title, eventKind: "new", date, dateLabel: "announced", changeNotes: { status: "not-applicable" } });
  expect(items[0].summary).toBe(list[0].translations[locale].summary);
  expect(items[0].summary.trim().length).toBeGreaterThan(0);
  expect(items[0].links.map(link => link.href)).toEqual([href]);
  expect(items[0].links[0].label.trim().length).toBeGreaterThan(0);
});

it.each(["ja", "en", "zh"] as const)("publishes the EBS glossary correction and comparison correction separately in %s", (locale) => {
  const date = "2026-12-11";
  const id = "ebs-az-guidance-correction-415";
  const guide = "https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html";
  const notice = announcements.filter(value => value.id === id);
  expect(notice).toHaveLength(1);
  expect(notice[0]).toMatchObject({ category: "glossary", eventKind: "update", date, published: true });
  const articles = readArticleCandidates();
  const cmp = articles.find(value => value.kind === "comparison" && value.id === "cmp-001");
  expect(cmp?.translations[locale]).toMatchObject({
    slug: "s3-vs-ebs-vs-efs", publishedAt: "2026-06-01", updatedAt: date, metadataConflict: false,
  });
  const result = aggregateUpdates({
    articles, announcements, today: date,
    isPublicPath: (target, language) => isPublicUpdatesPath(target, language, articles),
  });
  const prefix = locale === "ja" ? "" : "/" + locale;
  for (const [itemId, link] of [
    ["announcement:" + id, "/terms"],
    ["comparison:cmp-001", "/comparisons/s3-vs-ebs-vs-efs"],
  ]) {
    const items = result.itemsByLocale[locale].filter(item => item.id === itemId);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ eventKind: "update", date, changeNotes: { status: "available" } });
    expect(items[0].links[0].href).toBe(prefix + link);
    expect(JSON.stringify(items[0].changeNotes)).toContain(guide);
    expect(result.diagnostics.filter(diagnostic => diagnostic.id === itemId)).toEqual([]);
  }
});

it.each(["ja", "en", "zh"] as const)("lists the CloudTrail glossary correction once on its PR date in %s", (locale) => {
  const id = "cloudtrail-glossary-coverage-404";
  const date = "2026-12-14";
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id === `announcement:${id}`);
  expect(view("2026-12-13")).toEqual([]);
  const items = view(date);
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({
    category: "glossary", eventKind: "update", date, changeNotes: { status: "available" },
    links: [{ href: `${locale === "ja" ? "" : `/${locale}`}/terms` }],
  });
  const notes = JSON.stringify(items[0].changeNotes);
  expect(notes).toContain("2026-12-21");
  expect(notes).toContain("https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html");
  expect(notes).toContain("https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-s3-data-events-governance.html");
});

it.each(["ja", "en", "zh"] as const)("publishes the CLF-013 CloudTrail correction once and keeps C in %s", (locale) => {
  const date = "2026-12-14";
  const id = "announcement:clf-013-cloudtrail-coverage-450";
  const historyGuide = "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-console.html";
  const s3Guide = "https://docs.aws.amazon.com/AmazonS3/latest/userguide/enable-cloudtrail-logging-for-s3.html";
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id === id);
  expect(view("2026-12-13")).toEqual([]);
  const items = view(date);
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({
    category: "question-bank", eventKind: "update", date, changeNotes: { status: "available" },
    links: [{ href: `${locale === "ja" ? "" : `/${locale}`}/questions/clf` }],
  });
  const notes = JSON.stringify(items[0].changeNotes);
  expect(notes).toContain(historyGuide);
  expect(notes).toContain(s3Guide);
  const bank = JSON.parse(fs.readFileSync(path.join(process.cwd(), `contents/questions/clf-c02.${locale}.json`), "utf8"));
  const question = bank.find((value: { questionId: string }) => value.questionId === "clf-013");
  expect(question).toMatchObject({ published: true, correctChoiceId: "C", updatedAt: date });
  expect(question.practicalNote).toContain("90");
  expect(question.practicalNote).toContain(date);
  expect(question.officialDocs.map((doc: { url: string }) => doc.url)).toEqual([historyGuide, s3Guide]);
});

it.each(["ja", "en", "zh"] as const)("publishes exactly one SAA-040 correction for EBS and DynamoDB TTL in %s", locale => {
  const date = "2026-12-17";

  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id.startsWith("announcement:saa-040-"));
  expect(view("2026-12-16")).toEqual([]);
  expect(view("2026-12-18")).toHaveLength(1);
  const items = view(date);
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({
    id: "announcement:saa-040-ebs-scope-correction-484", category: "question-bank", eventKind: "update", date, changeNotes: { status: "available", entry: { date } },
    links: [{ href: `${locale === "ja" ? "" : `/${locale}`}/questions/saa` }],
  });
  const notes = JSON.stringify(items[0].changeNotes);
  expect(notes).toContain("https://docs.aws.amazon.com/ebs/latest/userguide/ebs-multi-az-volumes.html");
  expect(notes).toMatch(/EBS[\s\S]+MREC[\s\S]+MRSC/);
  for (const doc of ["TTL.html", "global-tables-mrec.html", "global-tables-mrsc.html", "ttl-expired-items.html"]) {
    expect(notes).toContain(`https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/${doc}`);
  }
  const bank = JSON.parse(fs.readFileSync(path.join(process.cwd(), `contents/questions/saa-c03.${locale}.json`), "utf8"));
  const question = bank.find((value: { questionId: string }) => value.questionId === "saa-040");
  expect(question).toMatchObject({ published: true, correctChoiceId: "C" });
  expect(question.practicalNote).toMatch(/MREC[\s\S]+MRSC[\s\S]+2026-12-16[\s\S]+2026-12-17/);
  expect(question.practicalNote).toContain("Amazon EBS Multi-AZ volumes");
});

it("uses explicit announcement events and complete localized update notes", () => {
  expect(run(announcements).itemsByLocale.zh[0]).toMatchObject({ eventKind: "new", changeNotes: { status: "not-applicable" } });
  expect(run([make()]).itemsByLocale.en[0]).toMatchObject({ eventKind: "update", changeNotes: { status: "available", entry: { date: "2026-11-09", blocks: [{ type: "paragraph", children: [{ type: "text", value: "Complete update" }] }] } } });
});

it("rejects unspecified events, incomplete update notes and unsafe note links", () => {
  const missing = make(); delete (missing as Partial<Announcement>).eventKind;
  const incomplete = make(); delete incomplete.translations.zh.updateNotes;
  const unsafe = make(); unsafe.translations.en.updateNotes = [{ type: "paragraph", children: [{ type: "link", href: "javascript:alert(1)", children: [{ type: "text", value: "Unsafe" }] }] }];
  for (const value of [missing, incomplete, unsafe]) {
    expect(run([value]).itemsByLocale.ja).toEqual([]);
    expect(run([value]).diagnostics.length).toBeGreaterThan(0);
  }
});

it("requires a correcting announcement to be explicitly Update", () => {
  const correction = make("second"); correction.corrects = "first"; correction.eventKind = "new";
  expect(run([make(), correction]).itemsByLocale.en.map((value) => value.id)).toEqual(["announcement:first"]);
});

it("contains the exact approved question-bank and feature announcements", () => {
  expect(announcements.map((value) => value.id).sort()).toEqual(["acm-glossary-correction-482", "aif-c01-001-030", "aif-c01-031-060", "aif-c01-061-090", "aif-c01-091-140", "app-runner-saa-050-correction-2026-12-12", "aws-budgets-alerts-not-spending-cap", "aws-certification-overview", "clf-013-cloudtrail-coverage-450", "clf-c02-053-082", "clf-c02-083-132", "clf-c02-133-142", "cloudtrail-glossary-coverage-404", "ebs-az-guidance-correction-415", "elb-glossary-correction-481", "glossary-comparison-destinations-397", "lambda-event-functions-timeout-correction", "latest-articles-and-updates", "practice-random-question-436", "saa-040-ebs-scope-correction-484", "saa-045-gp3-performance-correction", "saa-c03-051-060", "saa-c03-061-068-clf-c02-051-052", "saa-c03-069-078", "waf-pricing-correction"]);
  expect(announcements.find((value) => value.id === "saa-c03-061-068-clf-c02-051-052")).toMatchObject({
    category: "question-bank", eventKind: "new", date: "2026-11-20", published: true,
    links: [{ path: "/questions/saa" }, { path: "/questions/clf" }],
  });
  expect(announcements.find((value) => value.id === "saa-c03-051-060")).toMatchObject({ id: "saa-c03-051-060", category: "question-bank", date: "2026-11-09", published: true, translations: {
    zh: { title: "新增 10 道 SAA-C03 情境題", summary: "新增 10 道 SAA-C03 情境題，提供繁體中文、日文與英文版本，附四個選項、正確答案及逐項解析。" },
    ja: { title: "SAA-C03のシナリオ問題を10問追加", summary: "SAA-C03のシナリオ問題を10問追加しました。日本語・英語・繁体字中国語で、4つの選択肢、正解、各選択肢の解説を確認できます。" },
    en: { title: "10 new SAA-C03 scenario questions", summary: "Added 10 SAA-C03 scenario questions in Japanese, English, and Traditional Chinese, with four choices, the correct answer, and explanations for each choice." },
  }, links: [{ path: "/questions/saa" }] });
  for (const locale of ["ja", "en", "zh"] as const) {
    const questions: { questionId: string; published: boolean }[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), `contents/questions/saa-c03.${locale}.json`), "utf8"));
    for (let i = 51; i <= 60; i++) expect(questions.find((q) => q.questionId === `saa-${String(i).padStart(3, "0")}`)?.published).toBe(true);
    expect(isPublicUpdatesPath("/questions/saa", locale)).toBe(true);
    expect(isPublicUpdatesPath("/does-not-exist", locale)).toBe(false);
  }
});

it("permits a feature with no links but requires a public question link", () => {
  expect(run([make()]).itemsByLocale.ja[0].links).toEqual([]);
  const question = make(); question.category = "question-bank";
  expect(run([question]).itemsByLocale.ja).toEqual([]);
  question.links = [{ path: "/questions/saa", labels: { ja: "問題", en: "Questions", zh: "題庫" } }];
  expect(run([question]).itemsByLocale.en[0].links[0].href).toBe("/en/questions/saa");
  expect(run([question], () => false).itemsByLocale.ja).toEqual([]);
});

it.each(["2026-02-30", "2026-11-13"])("omits invalid or future announcement %s", (date) => expect(run([make("first", date)]).itemsByLocale.ja).toEqual([]));
it("omits unpublished, missing copy, empty labels and invalid links across locales", () => {
  const unpublished = make(); unpublished.published = false;
  const title = make(); title.translations.en.title = " ";
  const summary = make(); summary.translations.zh.summary = "";
  const label = make(); label.links = [{ path: "/questions/saa", labels: { ja: "", en: "Questions", zh: "題庫" } }];
  const external = make(); external.links = [{ path: "https://example.com", labels: { ja: "問題", en: "Questions", zh: "題庫" } }];
  for (const value of [unpublished, title, summary, label, external]) expect(run([value]).itemsByLocale.ja).toEqual([]);
  expect(run([make(), make()]).itemsByLocale.ja).toEqual([]);
});

it("keeps the original and links chronological corrections both ways", () => {
  const original = make("first", "2026-11-01"), newer = make("third", "2026-11-11"), earlier = make("second", "2026-11-09");
  newer.corrects = earlier.corrects = "first";
  const items = run([newer, original, earlier]).itemsByLocale.ja;
  expect(items.find((i) => i.id === "announcement:first")).toMatchObject({ date: "2026-11-01", title: original.translations.ja.title, corrections: ["announcement:second", "announcement:third"] });
  expect(items.find((i) => i.id === "announcement:second")?.corrects).toBe("announcement:first");
});

it("rejects self, dangling and cyclic correction relationships", () => {
  const self = make(); self.corrects = self.id;
  const dangling = make(); dangling.corrects = "missing";
  const a = make("a"), b = make("b"); a.corrects = "b"; b.corrects = "a";
  for (const values of [[self], [dangling], [a, b]]) {
    expect(run(values).itemsByLocale.ja).toEqual([]);
    expect(run(values).diagnostics.length).toBeGreaterThan(0);
  }
});

it("never links originals to omitted future or unpublished corrections", () => {
  const future = make("future", "2026-11-13"), hidden = make("hidden");
  future.corrects = hidden.corrects = "first"; hidden.published = false;
  expect(run([make(), future, hidden]).itemsByLocale.ja).toMatchObject([{ id: "announcement:first", corrections: [] }]);
});

it("sorts mixed items consistently and previews at most the first five", () => {
  const translation = { id: "z", slug: "sample", title: "title", summary: "summary", published: true, noIndex: false, bodyPresent: true, publishedAt: "2026-11-09" };
  const article: ArticleCandidate = { kind: "blog", id: "z", slug: "sample", translations: { ja: translation, en: translation, zh: translation } };
  const result = aggregateUpdates({ articles: [article], announcements: [make("z"), make("a"), make("new", "2026-11-10")], today: "2026-11-12", isPublicPath: () => true });
  for (const items of Object.values(result.itemsByLocale)) {
    expect(items.map((i) => i.id)).toEqual(["announcement:new", "announcement:a", "announcement:z", "blog:z"]);
    expect(selectHomeUpdates(items)).toEqual(items);
    const six = [...items, { ...items[0], id: "announcement:fifth" }, { ...items[0], id: "announcement:sixth" }];
    expect(selectHomeUpdates(six)).toEqual(six.slice(0, 5));
    expect(selectHomeUpdates(items.slice(0, 1))).toEqual(items.slice(0, 1));
  }
  expect(selectHomeUpdates([])).toEqual([]);
});

const approvedFeatureCopy = {
  "zh": {
    "title": "新增「最新文章」與「最新內容與公告」",
    "summary": "首頁新增「最新文章」與「最新內容與公告」，讓你更容易找到近期發布或更新的學習內容，以及網站的新功能與題庫消息。 「最新文章」依文章的發布或更新日期，列出最近的三篇部落格文章，並提供文章連結。 「最新內容與公告」彙整文章、架構與比較內容的發布及更新，以及題庫和網站功能公告。首頁顯示最近三則，完整清單可在「最新內容與公告」頁查看。 每則項目會標示新增或更新及相關日期；更新內容會呈現已記錄的修正說明與來源連結，缺少說明時也會明確標示。上述功能提供繁體中文、英文與日文版本。",
    "homeLabel": "前往首頁查看最新文章",
    "updatesLabel": "查看最新內容與公告"
  },
  "en": {
    "title": "Introducing Latest Articles and Latest Content and Announcements",
    "summary": "The home page adds Latest Articles and Latest Content and Announcements, making it easier to find recently published or updated learning content, new site features, and question-bank news. Latest Articles lists the three most recent blog articles by publication or update date and provides links to the articles. Latest Content and Announcements brings together new and updated articles, architecture guides, and comparisons, as well as question-bank and site-feature announcements. The home page shows the three most recent items; the full list is available on the Latest Content and Announcements page. Each item shows whether it is new or updated and its relevant date. Updated content includes recorded correction notes and source links; missing notes are also clearly indicated. These features are available in Traditional Chinese, English, and Japanese.",
    "homeLabel": "View Latest Articles on the home page",
    "updatesLabel": "View Latest Content and Announcements"
  },
  "ja": {
    "title": "「最新記事」と「最新コンテンツとお知らせ」を追加",
    "summary": "ホームページに「最新記事」と「最新コンテンツとお知らせ」を追加し、最近公開・更新された学習コンテンツや、サイトの新機能、問題集のお知らせを見つけやすくしました。 「最新記事」では、公開日または更新日が新しいブログ記事を3件表示し、各記事へのリンクを掲載しています。 「最新コンテンツとお知らせ」では、記事、アーキテクチャ解説、比較コンテンツの公開・更新情報と、問題集やサイト機能のお知らせをまとめて確認できます。ホームページには最新の3件を表示し、全件は「最新コンテンツとお知らせ」ページで確認できます。 各項目には新規・更新の区分と関連する日付を表示します。更新されたコンテンツには、記録された修正内容と参照元へのリンクを表示し、説明がない場合もその旨を明示します。これらの機能は繁体字中国語、英語、日本語で利用できます。",
    "homeLabel": "ホームページで最新記事を見る",
    "updatesLabel": "最新コンテンツとお知らせを見る"
  }
} as const;

it.each(["ja", "en", "zh"] as const)("publishes the complete approved feature announcement and localized destinations in %s", (locale) => {
  const feature = announcements.find((value) => value.id === "latest-articles-and-updates");
  expect(feature).toBeDefined();
  if (!feature) return;
  const approved = approvedFeatureCopy[locale];
  expect(feature).toMatchObject({ category: "feature", eventKind: "new", date: "2026-11-13", published: true });
  expect(feature.corrects).toBeUndefined();
  expect(feature.translations[locale]).toEqual({ title: approved.title, summary: approved.summary });
  expect(feature.links.map((link) => [link.path, link.labels[locale]])).toEqual([["/", approved.homeLabel], ["/updates", approved.updatesLabel]]);
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-11-13", isPublicPath: (target, language) => isPublicUpdatesPath(target, language) });
  const value = result.itemsByLocale[locale].find((entry) => entry.id === "announcement:latest-articles-and-updates");
  const destinations = { ja: ["/", "/updates"], en: ["/en", "/en/updates"], zh: ["/zh", "/zh/updates"] };
  expect(value).toMatchObject({ eventKind: "new", date: "2026-11-13", dateLabel: "announced", changeNotes: { status: "not-applicable" }, title: approved.title, summary: approved.summary });
  expect(value?.links.map((link) => link.href)).toEqual(destinations[locale]);
  expect(result.diagnostics).toEqual([{ code: "future-date", id: "announcement:saa-c03-061-068-clf-c02-051-052" }, { code: "future-date", id: "announcement:aif-c01-001-030" }, { code: "future-date", id: "announcement:lambda-event-functions-timeout-correction" }, { code: "future-date", id: "announcement:waf-pricing-correction" }, { code: "future-date", id: "announcement:aws-certification-overview" }, { code: "future-date", id: "announcement:glossary-comparison-destinations-397" }, { code: "future-date", id: "announcement:saa-045-gp3-performance-correction" }, { code: "future-date", id: "announcement:aws-budgets-alerts-not-spending-cap" }, { code: "future-date", id: "announcement:practice-random-question-436" }, { code: "future-date", id: "announcement:ebs-az-guidance-correction-415" }, { code: "future-date", id: "announcement:saa-c03-069-078" }, { code: "future-date", id: "announcement:app-runner-saa-050-correction-2026-12-12" }, { code: "future-date", id: "announcement:cloudtrail-glossary-coverage-404" }, { code: "future-date", id: "announcement:clf-013-cloudtrail-coverage-450" }, { code: "future-date", id: "announcement:aif-c01-031-060" }, { code: "future-date", id: "announcement:clf-c02-053-082" }, { code: "future-date", id: "announcement:saa-040-ebs-scope-correction-484" }, { code: "future-date", id: "announcement:elb-glossary-correction-481" }, { code: "future-date", id: "announcement:acm-glossary-correction-482" }, { code: "future-date", id: "announcement:aif-c01-061-090" }, { code: "future-date", id: "announcement:clf-c02-083-132" }, { code: "future-date", id: "announcement:clf-c02-133-142" }, { code: "future-date", id: "announcement:aif-c01-091-140" }]);
});

it.each(["unpublished", "missing-title", "missing-summary", "empty-label", "sealed-destination"] as const)("omits the feature consistently across locales when %s", (failure) => {
  const source = announcements.find((value) => value.id === "latest-articles-and-updates");
  expect(source).toBeDefined();
  if (!source) return;
  const feature = structuredClone(source);
  if (failure === "unpublished") feature.published = false;
  if (failure === "missing-title") feature.translations.en.title = "";
  if (failure === "missing-summary") feature.translations.ja.summary = " ";
  if (failure === "empty-label") feature.links[1].labels.zh = "";
  const result = aggregateUpdates({ articles: [], announcements: [feature], today: "2026-11-13", isPublicPath: (target, locale) => !(failure === "sealed-destination" && locale === "en" && target === "/updates") });
  for (const locale of ["ja", "en", "zh"] as const) expect(result.itemsByLocale[locale]).toEqual([]);
  const code = failure === "unpublished" ? "unpublished" : failure === "missing-title" || failure === "missing-summary" ? "missing-translation" : "invalid-public-link";
  expect(result.diagnostics).toContainEqual({ code, id: "announcement:latest-articles-and-updates" });
});

it("publishes only the approved ten-question SAA-C03 addition through the localized announcement", () => {
  const notice = announcements.find((value) => value.id === "saa-c03-069-078");
  expect(notice).toMatchObject({ category: "question-bank", eventKind: "new", date: "2026-12-11", published: true, links: [{ path: "/questions/saa" }] });
  const hasNotice = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath }).itemsByLocale;
  const before = hasNotice("2026-12-10");
  const published = hasNotice("2026-12-11");
  for (const [locale, path] of [["ja", "/questions/saa"], ["en", "/en/questions/saa"], ["zh", "/zh/questions/saa"]] as const) {
    expect(before[locale].find((entry) => entry.id === "announcement:saa-c03-069-078")).toBeUndefined();
    expect(published[locale].find((entry) => entry.id === "announcement:saa-c03-069-078")).toMatchObject({
      eventKind: "new", links: [{ href: path }],
    });
    const questions: { questionId: string; published: boolean }[] = JSON.parse(fs.readFileSync(`contents/questions/saa-c03.${locale}.json`, "utf8"));
    expect(questions.filter((q) => /^saa-0(?:69|7[0-8])$/.test(q.questionId) && q.published).map((q) => q.questionId))
      .toEqual(Array.from({ length: 10 }, (_, index) => `saa-0${69 + index}`));
  }
});

it.each(["ja", "en", "zh"] as const)("preserves the SAA-040 EBS correction history and localized link, in %s", (locale) => {
  const date = "2026-12-17";
  const prefix = locale === "ja" ? "" : `/${locale}`;
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id === "announcement:saa-040-ebs-scope-correction-484");
  expect(view("2026-12-16")).toEqual([]);
  expect(view(date)).toHaveLength(1);
  expect(view(date)[0]).toMatchObject({
    category: "question-bank", eventKind: "update", date, changeNotes: { status: "available" },
    links: [{ href: `${prefix}/questions/saa` }],
  });
  const items = JSON.parse(fs.readFileSync(path.join(process.cwd(), `contents/questions/saa-c03.${locale}.json`), "utf8"));
  const question = items.find((item: { questionId: string }) => item.questionId === "saa-040");
  expect(question).toMatchObject({ correctChoiceId: "C", updatedAt: "2026-07-31" });
  expect(question.relatedTerms).toContain("ebs");
  expect(question.practicalNote).toContain("Amazon EBS Multi-AZ volumes");
  expect(question.practicalNote).toContain("2026-12-16");
});


it.each(["ja", "en", "zh"] as const)("publishes the 50-question CLF-C02 batch once and links to its localized list in %s", (locale) => {
  const result = aggregateUpdates({ articles: [], announcements, today: "2026-12-18", isPublicPath: isPublicUpdatesPath });
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(result.itemsByLocale[locale].filter((item) => item.id === "announcement:clf-c02-083-132")).toMatchObject([
    { eventKind: "new", date: "2026-12-18", links: [{ href: `${prefix}/questions/clf` }] },
  ]);
});

it.each(["ja", "en", "zh"] as const)("publishes the ten-question supplementary CLF-C02 batch once in %s", (locale) => {
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter((item) => item.id === "announcement:clf-c02-133-142");
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(view("2026-12-17")).toEqual([]);
  expect(view("2026-12-18")).toMatchObject([
    { eventKind: "new", date: "2026-12-18", links: [{ href: `${prefix}/questions/clf` }] },
  ]);
});

it.each(["ja", "en", "zh"] as const)("links the new AIF-C01 batch exactly once in %s", (locale) => {
  const view = (today: string) => aggregateUpdates({ articles: [], announcements, today, isPublicPath: isPublicUpdatesPath })
    .itemsByLocale[locale].filter(item => item.id === "announcement:aif-c01-091-140");
  const prefix = locale === "ja" ? "" : `/${locale}`;
  expect(view("2026-12-18")).toEqual([]);
  expect(view("2026-12-19")).toMatchObject([
    { category: "question-bank", eventKind: "new", date: "2026-12-19", links: [{ href: `${prefix}/questions/aif` }] },
  ]);
});
