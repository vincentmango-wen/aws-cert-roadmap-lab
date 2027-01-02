import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Root, RootContent } from "mdast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { loadBlogContent } from "../../../app/(site)/blog/blog-content-loader";
import sitemap from "../../../app/sitemap";
import { parseCorrectionNotes } from "../../updates/corrections";
import { blogPosts } from "../blogPosts";

const slug = "ecr-image-tags-digests-lifecycle";
const destinations = ["/questions/dva-085", "/terms/ecr", "/terms/ecs"];
const facts = ["DVA-C03", "3.1.2", "MUTABLE", "IMMUTABLE", "IMMUTABLE_WITH_EXCLUSION", "MUTABLE_WITH_EXCLUSION", "ImageTagAlreadyExistsException", "sha256:", "candidate", "release-v1", "release-v0", "R0", "C1", "C2", "imageDigest", "ACTIVE", "CloudTrail"];
const sources = ["image-tag-mutability.html", "API_PutImageTagMutability.html", "task_definition_parameters.html", "deployment-type-ecs.html", "LifecyclePolicies.html", "lpp_creation.html", "archive-image.html", "restore-image.html", "developer-associate-03-domain3.html"];
const floors = { zh: 1500, ja: 2650, en: 560 } as const;
const closing = new Set(["延伸學習", "関連学習", "Further learning", "AWS 官方參考", "AWS公式リファレンス", "Official AWS references"]);

function countProse(content: string, locale: keyof typeof floors) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(content);
  const blocks: string[] = [];
  function read(node: Root | RootContent): string {
    if (node.type === "inlineCode" || node.type === "text") return node.value;
    if (["image", "imageReference", "code", "html", "definition", "table"].includes(node.type)) return "";
    return "children" in node ? node.children.map((child) => read(child as RootContent)).join("") : "";
  }
  let excluded = false;
  for (const block of tree.children) {
    if (block.type === "heading" && block.depth === 2) excluded = closing.has(read(block));
    if (excluded) continue;
    if (block.type === "paragraph" && !(block.children.length === 1 && block.children[0].type === "link")) {
      const value = read(block); if (value.trim()) blocks.push(value);
    } else if (block.type === "list") {
      for (const item of block.children) { const value = read(item); if (value.trim()) blocks.push(value); }
    }
  }
  const clean = blocks.join(" ").replace(/https?:\/\/\S+/g, "").normalize("NFC");
  const count = locale === "en" ? [...clean.matchAll(/[\p{L}\p{N}]+(?:[-.'’][\p{L}\p{N}]+)*/gu)].length : [...new Intl.Segmenter(locale, { granularity: "grapheme" }).segment(clean)].filter(({ segment }) => /\S/u.test(segment)).length;
  return { blocks: blocks.length, count };
}

describe.each(["zh", "ja", "en"] as const)("ECR artifact release article %s", (locale) => {
  it("registers the localized worked example with exact learning paths, primary references and R3 floor", () => {
    const article = loadBlogContent(locale, slug);
    expect(article?.frontmatter).toMatchObject({ postId: "blog-033", slug, published: true, publishedAt: "2027-01-02", updatedAt: "2027-01-02" });
    expect(blogPosts.find((post) => post.slug === slug)?.examCodes).toEqual(["DVA-C03"]);
    const content = article!.content;
    for (const fact of facts) expect(content).toContain(fact);
    for (const source of sources) expect(content).toContain(source);
    const localeDoc = locale === "zh" ? "zh_tw/" : locale === "ja" ? "ja_jp/" : "";
    for (const source of ["AmazonECR/latest/userguide/image-tag-mutability.html", "AmazonECR/latest/userguide/LifecyclePolicies.html", "AmazonECS/latest/developerguide/task_definition_parameters.html", "AmazonECR/latest/userguide/archive-image.html", "AmazonECR/latest/userguide/restore-image.html"]) expect(content).toContain(`https://docs.aws.amazon.com/${localeDoc}${source}`);
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const paths = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
    for (const dest of destinations) { expect(content).toContain(`](${prefix}${dest})`); expect(paths.has(prefix + dest)).toBe(true); }
    expect(paths.has(`${prefix}/blog/${slug}`)).toBe(true);
    expect(parseCorrectionNotes(content, locale)).toMatchObject({ entries: [], errors: [] });
    const measured = countProse(content, locale);
    expect(measured.blocks).toBeGreaterThanOrEqual(6);
    expect(measured.count).toBeGreaterThanOrEqual(floors[locale]);
    const figures = [...content.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)];
    expect(figures.map((match) => match[2])).toEqual(["digest", "retention"].map((figure) => `/images/blog/${slug}/${figure}.${locale}-240.jpg`));
    for (const figure of figures) expect(figure[1].length).toBeGreaterThan(30);
  });
  it("supplies all six bounded JPEG renditions", () => {
    for (const figure of ["digest", "retention"]) for (const width of [240, 288, 560]) {
      const file = fs.readFileSync(path.join(process.cwd(), "public/images/blog", slug, `${figure}.${locale}-${width}.jpg`));
      expect(file.subarray(0, 2).toString("hex")).toBe("ffd8");
      expect(file.length).toBeLessThanOrEqual((width === 560 ? 65 : 50) * 1024);
    }
  });
});
