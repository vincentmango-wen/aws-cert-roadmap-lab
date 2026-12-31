import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Root, RootContent } from "mdast";
import { renderToStaticMarkup } from "react-dom/server";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { MarkdownContent } from "@/components/comparisons/MarkdownContent";
import { getComparisonBySlug, getComparisonStaticParams } from "@/app/(site)/comparisons/comparison-detail-data";

const slug = "dynamodb-base-table-vs-lsi-vs-gsi";
const locales = ["zh", "ja", "en"] as const;
const proseFloors = { zh: 1500, ja: 2650, en: 560 } as const;
const closingHeadings = new Set(["AWS 官方參考", "AWS公式リファレンス", "Official AWS references", "相關用語", "関連用語", "Related terms", "相關題目", "関連問題", "Related questions"]);

function countCleanProse(content: string, locale: (typeof locales)[number]) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(content);
  const blocks: string[] = [];
  function text(node: Root | RootContent): string {
    if (node.type === "inlineCode" || node.type === "text") return node.value;
    if (node.type === "image" || node.type === "imageReference" || node.type === "code" || node.type === "html" || node.type === "definition" || node.type === "table") return "";
    return "children" in node ? node.children.map((child) => text(child as RootContent)).join("") : "";
  }
  let inReferences = false;
  for (const block of tree.children) {
    if (block.type === "heading" && block.depth === 2) inReferences = closingHeadings.has(text(block));
    if (inReferences) continue;
    if (block.type === "paragraph") {
      if (block.children.length === 1 && block.children[0].type === "link") continue;
      const value = text(block);
      if (value.trim()) blocks.push(value);
    } else if (block.type === "list") {
      for (const item of block.children) {
        const value = text(item);
        if (value.trim()) blocks.push(value);
      }
    }
  }
  const clean = blocks.join(" ").replace(/https?:\/\/\S+/g, "").normalize("NFC");
  const n = locale === "en"
    ? [...clean.matchAll(/[\p{L}\p{N}]+(?:[-.'’][\p{L}\p{N}]+)*/gu)].length
    : [...new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(clean)].filter(({ segment }) => /\S/u.test(segment)).length;
  return { blocks: blocks.length, count: n };
}

describe("DynamoDB base, LSI and GSI comparison", () => {
  it.each(locales)("registers the %s localized article without adding an unapproved DVA route", (locale) => {
    const article = getComparisonBySlug(locale, slug);
    expect(article).toMatchObject({
      comparisonId: "cmp-023", slug, category: "Database", level: "intermediate",
      examScopes: [], services: ["dynamodb"],
      published: true, locale,
    });
    expect(getComparisonStaticParams(locale)).toContainEqual({ comparisonSlug: slug });
    const raw = fs.readFileSync(path.join(process.cwd(), "contents/comparisons", locale, slug + ".mdx"), "utf8");
    const { data, content } = matter(raw);
    expect(content.trimStart().split("\n")[0]).toBe(`# ${article!.title}`);
    if (locale === "ja") expect(data).toMatchObject({ title: article!.title, description: article!.description });
    expect(article!.content).toContain("DVA-C03");
    expect(article!.content).toContain("1.3.2");
    expect(article!.content).toContain("1.3.4");
    for (const token of ["QualitySamples", "LAB-A", "LAB-B", "S-017", "S-018", "S-301", "S-401", "LabId", "SampleId", "CollectedAt", "ReviewBucket", "ReviewDueAt", "ReviewerNote", "CollectedIndex", "ReviewIndex", "ConsistentRead", "KEYS_ONLY", "INCLUDE", "ALL", "GetItem", "Query", "Scan", "LastEvaluatedKey", "ReturnConsumedCapacity", "INDEXES", "2.5", "0.7", "0.6", "10 GB"]) {
      expect(article!.content, token).toContain(token);
    }
    const measured = countCleanProse(article!.content, locale);
    expect(measured.blocks).toBeGreaterThanOrEqual(6);
    expect(measured.count).toBeGreaterThanOrEqual(proseFloors[locale]);
  });

  it.each(locales)("renders one %s illustration and direct localized learning destinations", (locale) => {
    const article = getComparisonBySlug(locale, slug)!;
    const html = renderToStaticMarkup(<MarkdownContent content={article.content} locale={locale} />);
    const base = `/images/comparisons/${slug}/query-keys.${locale}`;
    expect([...html.matchAll(/<picture>/g)]).toHaveLength(1);
    expect(html).toContain(`src="${base}-240.jpg"`);
    expect(html).toMatch(/alt="[^"]{20,}"/);
    expect(html).toContain('loading="lazy"');
    const prefix = locale === "ja" ? "" : "/" + locale;
    expect(html).toContain(`href="${prefix}/terms/dynamodb"`);
    expect(html).toContain(`href="${prefix}/questions/dva-005"`);
    expect(html).toContain(`href="${prefix}/questions/dva-008"`);
    for (const width of [240, 288, 560]) {
      const jpeg = fs.readFileSync(path.join(process.cwd(), "public", `${base}-${width}.jpg`));
      expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
      expect(jpeg.byteLength).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
    }
  });
});
