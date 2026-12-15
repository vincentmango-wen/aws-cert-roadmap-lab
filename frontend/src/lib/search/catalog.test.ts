import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, generateStaticParams } from "@/app/search-data/[locale]/index.json/route";

const { sealed } = vi.hoisted(() => ({ sealed: { value: false } }));
vi.mock("@/i18n/release-gate", () => ({
  isPublishedLocale: (locale: string) => !sealed.value || locale === "ja",
  isSealedPathname: (path: string) => sealed.value && /^\/(en|zh)\//.test(path),
}));
vi.mock("@/app/(site)/architectures/architecture-detail-data", () => ({
  getArchitectures: () => [
    { slug: "site-design", title: "Architecture", description: "A guide", published: true },
    { slug: "hidden-arch", title: "DRAFT_ARCH_SENTINEL", description: "Hidden", published: false },
  ],
}));
vi.mock("@/app/(site)/comparisons/comparison-detail-data", () => ({
  getComparisons: () => [{ slug: "real", title: "Real comparison", description: "Public", published: true }],
  getPublishedComparisons: () => [{ slug: "preview-fixture", title: "FIXTURE_SENTINEL", published: true }],
}));
vi.mock("@/app/(site)/blog/blog-detail-data", () => ({
  getPublishedBlogPosts: () => [
    { slug: "visible-blog", published: true }, { slug: "noindex", published: true, noIndex: true },
    { slug: "draft", published: true }, { slug: "missing-locale", published: true },
  ],
}));
vi.mock("@/app/(site)/blog/blog-content-loader", () => ({
  loadBlogContent: (_locale: string, slug: string) => slug === "missing-locale" ? null : ({
    frontmatter: { published: slug !== "draft", noIndex: slug === "noindex", title: slug === "visible-blog" ? "Visible blog" : "PRIVATE_BLOG_SENTINEL", description: "Summary" },
  }),
}));
vi.mock("@/app/(site)/questions/question-detail-data", () => ({
  getPublishedQuestionsByLocale: () => [
    { questionId: "clf-001", question: "Public question stem", published: true, exam: "CLF-C02",
      choices: [{ choiceId: "A", text: "CHOICE_SENTINEL" }], correctChoiceId: "A", explanation: "ANSWER_SENTINEL",
      choiceExplanations: { A: "RATIONALE_SENTINEL" }, practicalNote: "PRACTICAL_NOTE_SENTINEL" },
    { questionId: "clf-002", question: "DRAFT_QUESTION_SENTINEL", published: false },
  ],
  getQuestionCategoryDisplayLabel: () => "Cloud concepts",
}));
vi.mock("@/app/(site)/terms/term-detail-data", () => ({
  getTerms: () => [{ termId: "s3", name: "Amazon S3", shortName: "S3", oneLine: "Object storage" }],
}));

async function getIndex(locale: string) {
  return GET(new Request("https://example.com"), { params: Promise.resolve({ locale }) });
}

describe("JSON search artifact", () => {
  beforeEach(() => { sealed.value = false; });

  it("publishes only allowed fields for the active locale and never answer or preview data", async () => {
    const response = await getIndex("zh");
    expect(response.status).toBe(200);
    const json = await response.text();
    const records = JSON.parse(json);
    expect(records.map(({ href }: { href: string }) => href)).toEqual([
      "/zh/architectures/site-design", "/zh/blog/visible-blog", "/zh/comparisons/real", "/zh/questions/clf-001", "/zh/terms/s3",
    ]);
    expect(json).not.toMatch(/SENTINEL|correctChoiceId|choices|choiceExplanations|explanation|practicalNote|noindex|missing-locale/);
    expect(records[3]).toEqual({
      type: "question", href: "/zh/questions/clf-001", title: "CLF-001", summary: "Public question stem",
      keywords: ["CLF-C02", "Cloud concepts"],
    });
  });

  it("has no build params or exposed JSON for sealed locales", async () => {
    sealed.value = true;
    expect(generateStaticParams()).toEqual([{ locale: "ja" }]);
    for (const locale of ["en", "zh", "fr"]) {
      const response = await getIndex(locale);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("");
    }
    expect(await (await getIndex("ja")).text()).not.toMatch(/\/(zh|en)\//);
  });
});
