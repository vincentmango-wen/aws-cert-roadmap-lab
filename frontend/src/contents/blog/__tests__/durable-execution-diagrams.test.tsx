import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  blogDetailLabelsByLocale,
  getBlogPostBySlug,
} from "@/app/(site)/blog/blog-detail-data";
import { BlogPostContent } from "@/components/blog/BlogPostContent";

const slug = "lambda-durable-execution-pause-resume";
const diagrams = ["scenario", "pause-states", "checkpoint-replay", "operator-decisions"];
const locales = ["zh", "en", "ja"] as const;

describe("durable execution article diagrams", () => {
  it.each(locales)("%s publishes all four localized diagrams with text alternatives", (locale) => {
    const post = getBlogPostBySlug(locale, slug);
    expect(post).not.toBeNull();
    const html = renderToStaticMarkup(
      <BlogPostContent locale={locale} post={post!} labels={blogDetailLabelsByLocale[locale]} />,
    );
    const figures = [...html.matchAll(/<figure[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
    expect(figures).toHaveLength(4);
    const suffix = locale === "ja" ? "" : "." + locale;
    for (const [index, diagram] of diagrams.entries()) {
      const src = `/images/blog/${slug}/${diagram}${suffix}.svg`;
      expect(figures[index]).toContain(`src="${src}"`);
      expect(figures[index]).toMatch(/alt="[^"]{12,}"/);
      expect(figures[index]).toContain("w-full");
      const svg = fs.readFileSync(path.join(process.cwd(), "public", src), "utf8");
      expect(svg).toContain(`xml:lang="${locale === "zh" ? "zh-Hant" : locale}"`);
      expect(svg).toMatch(/viewBox="0 0 320 \d+"/);
      expect(svg).toMatch(/<desc id="desc">[^<]+<\/desc>/);
      expect(svg.match(/<text\b/g)?.length).toBeGreaterThanOrEqual(8);
    }
  });

  it("preserves existing article links and does not recognize remote images as figures", () => {
    const locale = "en";
    const post = getBlogPostBySlug(locale, "lambda-beginner-serverless");
    expect(post).not.toBeNull();
    const html = renderToStaticMarkup(
      <BlogPostContent
        locale={locale}
        post={{ ...post!, content: post!.content + "\n\n![Remote image](https://example.com/chart.svg)" }}
        labels={blogDetailLabelsByLocale[locale]}
      />,
    );
    expect(html).toContain('href="https://example.com/chart.svg"');
    expect(html).not.toContain("<figure");
    expect(html).not.toContain('src="https://example.com/chart.svg"');
  });
});
