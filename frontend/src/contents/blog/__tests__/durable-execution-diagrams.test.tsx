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
const illustrations = ["scenario", "pause-states", "checkpoint-replay", "operator-decisions"];
const locales = ["zh", "en", "ja"] as const;

describe("durable execution article illustrations", () => {
  it.each(locales)("%s publishes all four localized responsive JPEG illustrations with text alternatives", (locale) => {
    const post = getBlogPostBySlug(locale, slug);
    expect(post).not.toBeNull();
    const html = renderToStaticMarkup(
      <BlogPostContent locale={locale} post={post!} labels={blogDetailLabelsByLocale[locale]} />,
    );
    const figures = [...html.matchAll(/<figure[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
    expect(figures).toHaveLength(4);
    for (const [index, illustration] of illustrations.entries()) {
      const src = `/images/blog/${slug}/${illustration}.${locale}`;
      const figure = figures[index];
      expect(figure).toContain("<picture");
      expect(figure).toMatch(/alt="[^"]{12,}"/);
      expect(figure).toContain(`media="(min-width: 680px)" srcSet="${src}-560.jpg 2x"`);
      expect(figure).toContain(`media="(min-width: 360px)" srcSet="${src}-288.jpg 2x"`);
      expect(figure).toContain(`src="${src}-240.jpg"`);
      expect(figure).toContain("w-[240px] min-[360px]:w-[288px] min-[680px]:w-[560px]");
      for (const width of [240, 288, 560]) {
        const jpeg = fs.readFileSync(path.join(process.cwd(), "public", `${src}-${width}.jpg`));
        expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
      }
    }
  });

  it("preserves existing article links and does not recognize remote images as figures", () => {
    const locale = "en";
    const post = getBlogPostBySlug(locale, "lambda-beginner-serverless");
    expect(post).not.toBeNull();
    const html = renderToStaticMarkup(
      <BlogPostContent
        locale={locale}
        post={{ ...post!, content: post!.content + "\n\n![Remote image](https://example.com/chart.en.jpg)\n\n![Unlisted image](/images/elsewhere/chart.en.jpg)" }}
        labels={blogDetailLabelsByLocale[locale]}
      />,
    );
    expect(html).toContain('href="https://example.com/chart.en.jpg"');
    expect([...html.matchAll(/<figure\b/g)]).toHaveLength(2);
    expect(html).not.toContain('src="/images/elsewhere/chart.en.jpg"');
    expect(html).not.toContain('src="https://example.com/chart.en.jpg"');
  });
});
