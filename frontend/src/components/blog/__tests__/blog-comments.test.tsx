import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlogCommentsPanel } from "../BlogComments";
import {
  blogCommentsEndpoint,
  blogCommentsCopy,
  parsePublishedBlogComments,
} from "@/lib/blog-comments";
import { getBlogCommentCatalog, getBlogPostBySlug } from "@/app/(site)/blog/blog-detail-data";
import { isCommentableBlogTranslation } from "@/lib/blog-comment-eligibility";

const origin = "https://comments.example.test/staging";

describe("blog comment scope", () => {
  it("uses stable article IDs and no endpoint for disabled or question feedback", () => {
    expect(blogCommentsEndpoint("true", origin, "zh", "blog-001")).toBe(
      origin + "/v1/blog/zh/blog-001/comments",
    );
    expect(blogCommentsEndpoint("false", origin, "zh", "blog-001")).toBeNull();
    expect(blogCommentsEndpoint("true", origin, "zh", "clf-013")).toBeNull();
    expect(blogCommentsEndpoint("true", "https://name@comments.example.test", "ja", "blog-001")).toBeNull();
  });

  it("accepts only a real published translation of the same stable ID", () => {
    const expected = { postId: "blog-001", slug: "example-slug", published: true };
    const source = { confirmedForComments: true, frontmatter: { ...expected, noIndex: false }, content: "text" };
    expect(isCommentableBlogTranslation(true, expected, source)).toBe(true);
    expect(isCommentableBlogTranslation(false, expected, source)).toBe(false);
    expect(isCommentableBlogTranslation(true, expected, null)).toBe(false);
    expect(isCommentableBlogTranslation(true, expected, { ...source, confirmedForComments: false })).toBe(false);
    expect(isCommentableBlogTranslation(true, expected, { ...source, frontmatter: { ...source.frontmatter, postId: "blog-002" } })).toBe(false);
    expect(isCommentableBlogTranslation(true, expected, { ...source, frontmatter: { ...source.frontmatter, noIndex: true } })).toBe(false);
  });

  it("derives the allowlist from checkout blog pages, not questions", () => {
    const actual = getBlogCommentCatalog();
    for (const locale of ["ja", "en", "zh"] as const) {
      expect(actual[locale]).toEqual(expect.arrayContaining(["blog-001", "blog-002"]));
      expect(actual[locale]).not.toContain("clf-013");
      expect(getBlogPostBySlug(locale, "aws-cloud-practitioner-roadmap")?.commentsEligible).toBe(true);
      expect(getBlogPostBySlug(locale, "missing-blog-451")).toBeNull();
    }
  });

  it("renders an inline, labeled form but not a false empty state during initial load", () => {
    for (const locale of ["ja", "en", "zh"] as const) {
      const html = renderToStaticMarkup(<BlogCommentsPanel locale={locale} endpoint={origin} />);
      expect(html).toContain("<textarea");
      expect(html).toContain("aria-describedby");
      expect(html).toContain(blogCommentsCopy[locale].loading);
      expect(html).not.toContain(blogCommentsCopy[locale].empty);
      expect(html).not.toContain("/contact");
    }
    expect(blogCommentsCopy.zh.empty).toBe("本篇文章沒有留言");
    expect(blogCommentsCopy.ja.empty).toBe("この記事にはまだコメントがありません。");
    expect(blogCommentsCopy.en.empty).toBe("There are no comments on this article yet.");
  });

  it("projects replies and never returns private fields", () => {
    const publishedAt = "2026-12-01T00:00:00Z";
    expect(parsePublishedBlogComments({comments:[{id:"a".repeat(32), text:"Public", publishedAt, privateEmail:"x", reply:{text:"Reply", publishedAt, internalId:"x"}}]}))
      .toEqual([{id:"a".repeat(32),text:"Public",publishedAt,reply:{text:"Reply",publishedAt}}]);
    expect(() => parsePublishedBlogComments({comments:[{id:"queued", text:"Not public", publishedAt}]})).toThrow();
  });
});
