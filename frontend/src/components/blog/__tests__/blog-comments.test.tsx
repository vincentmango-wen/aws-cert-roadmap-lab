import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { isValidElement, Children, type ReactElement, type ReactNode } from "react";
import { BlogCommentsPanel } from "../BlogComments";
import {
  blogCommentsEndpoint,
  blogCommentsCopy,
  parsePublishedBlogComments,
} from "@/lib/blog-comments";
import { getBlogCommentCatalog, getBlogPostBySlug } from "@/app/(site)/blog/blog-detail-data";
import { isCommentableBlogTranslation } from "@/lib/blog-comment-eligibility";

const origin = "https://comments.example.test/staging";

const expectedCopy = {
  zh: {
    empty: "本篇文章尚無留言，歡迎成為第一位留言的讀者。",
    invite: "文章哪裡還不清楚？歡迎提出相關問題、指出可能已過時的說明，或分享自己的學習方法。你的留言，也是我持續改善網站的動力！",
    disclosure: "你可以匿名留言。請勿填寫姓名、電子郵件地址或其他個人資料。",
    sent: "留言已送交審核，通過後將公開顯示。待審留言會在 30 天後到期。",
    expiry: "待審留言會在 30 天後到期。",
  },
  en: {
    empty: "No comments yet. Be the first to comment.",
    invite: "Have a question about this article? Feel free to ask, point out something that may be outdated, or share how you studied. Your comments motivate me to keep improving this site!",
    disclosure: "You can post anonymously. Please do not include your name, email address, or other personal information.",
    sent: "Your comment has been submitted for review and will be published if approved. Pending comments expire after 30 days.",
    expiry: "Pending comments expire after 30 days.",
  },
  ja: {
    empty: "この記事にはまだコメントがありません。最初のコメントをお待ちしています。",
    invite: "この記事についての疑問はありませんか？ 質問や、古くなっているかもしれない説明の指摘、ご自身の学習方法の共有など、お気軽にコメントしてください。皆さんのコメントが、サイトをより良くしていく励みになります！",
    disclosure: "匿名でコメントできます。氏名、メールアドレス、その他の個人情報は書かないでください。",
    sent: "コメントを審査に送信しました。承認後に公開されます。審査中の投稿は30日で期限切れになります。",
    expiry: "審査中の投稿は30日で期限切れになります。",
  },
} as const;

type HookContext = { values: unknown[]; refs: Array<{ current: unknown }>; stateSlot: number; refSlot: number };
const hooks = vi.hoisted(() => ({ context: null as HookContext | null }));

// The project's Vitest environment is Node and has no DOM dependency. Keep
// React's real server renderer and temporarily provide state storage for the
// actual panel's event handlers. No GET or POST can reach a real service.
vi.mock("react", async (importOriginal) => {
  const react = await importOriginal<typeof import("react")>();
  return {
    ...react,
    useId: () => hooks.context ? ":comment-copy-test:" : react.useId(),
    useEffect: (...args: Parameters<typeof react.useEffect>) => {
      if (!hooks.context) react.useEffect(...args);
    },
    useRef: (initial: unknown) => {
      const context = hooks.context;
      if (!context) return react.useRef(initial);
      const slot = context.refSlot++;
      return context.refs[slot] ?? (context.refs[slot] = { current: initial });
    },
    useState: (initial: unknown) => {
      const context = hooks.context;
      if (!context) return react.useState(initial);
      const slot = context.stateSlot++;
      if (slot === context.values.length) {
        context.values.push(typeof initial === "function" ? initial() : initial);
      }
      return [context.values[slot], (next: unknown) => {
        context.values[slot] = typeof next === "function" ? next(context.values[slot]) : next;
      }];
    },
  };
});

function findControl(node: ReactNode, kind: string): ReactElement | undefined {
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (node.type === kind) return node;
  for (const child of Children.toArray(node.props.children)) {
    const found = findControl(child, kind);
    if (found) return found;
  }
}

function renderPanel(locale: keyof typeof expectedCopy, context: HookContext) {
  context.stateSlot = 0;
  context.refSlot = 0;
  hooks.context = context;
  try {
    return BlogCommentsPanel({ endpoint: origin, locale });
  } finally {
    hooks.context = null;
  }
}

async function simulateSubmission(locale: keyof typeof expectedCopy, responseStatus: number | "network-error") {
  const context: HookContext = { values: [], refs: [], stateSlot: 0, refSlot: 0 };
  const request = vi.fn(async () => {
    if (responseStatus === "network-error") throw new Error("Synthetic network failure");
    return new Response(null, { status: responseStatus });
  });
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("window", { crypto: globalThis.crypto, setTimeout, clearTimeout });
  try {
    const blank = renderPanel(locale, context);
    const textArea = findControl(blank, "textarea") as ReactElement<{
      onChange: (event: { target: { value: string } }) => void;
    }>;
    const checkbox = findControl(blank, "input") as ReactElement<{
      onChange: (event: { target: { checked: boolean } }) => void;
    }>;
    textArea.props.onChange({ target: { value: "Synthetic comment for offline copy test" } });
    checkbox.props.onChange({ target: { checked: true } });
    const form = findControl(renderPanel(locale, context), "form") as ReactElement<{
      onSubmit: (event: { preventDefault: () => void }) => Promise<void>;
    }>;
    await form.props.onSubmit({ preventDefault: vi.fn() });
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(origin, expect.objectContaining({ method: "POST" }));
    return renderToStaticMarkup(renderPanel(locale, context));
  } finally {
    vi.unstubAllGlobals();
  }
}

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
      expect(html).toContain(expectedCopy[locale].disclosure);
      expect(html).toContain(expectedCopy[locale].invite);
      expect(html).not.toContain(expectedCopy[locale].expiry);
      expect(blogCommentsCopy[locale].disclosure).toBe(expectedCopy[locale].disclosure);
    }
    expect(blogCommentsCopy.zh.empty).toBe(expectedCopy.zh.empty);
    expect(blogCommentsCopy.ja.empty).toBe(expectedCopy.ja.empty);
    expect(blogCommentsCopy.en.empty).toBe(expectedCopy.en.empty);
  });

  for (const locale of ["ja", "en", "zh"] as const) {
    it(`shows review and pending expiry only after a successful HTTP 202 in ${locale}`, async () => {
      const html = await simulateSubmission(locale, 202);
      expect(html).toContain(`<p role="status" aria-live="polite">${expectedCopy[locale].sent}</p>`);
      expect(html.split(expectedCopy[locale].expiry)).toHaveLength(2);
    });

    it.each([
      [400, "invalid"],
      [429, "limited"],
      [503, "retry"],
      ["network-error", "retry"],
    ] as const)(`keeps pending expiry out of the %s submission error in ${locale}`, async (status, key) => {
      const html = await simulateSubmission(locale, status);
      expect(html).toContain(blogCommentsCopy[locale][key]);
      expect(html).not.toContain(expectedCopy[locale].expiry);
      expect(html).not.toContain(expectedCopy[locale].sent);
    });
  }

  it("projects replies and never returns private fields", () => {
    const publishedAt = "2026-12-01T00:00:00Z";
    expect(parsePublishedBlogComments({comments:[{id:"a".repeat(32), text:"Public", publishedAt, privateEmail:"x", reply:{text:"Reply", publishedAt, internalId:"x"}}]}))
      .toEqual([{id:"a".repeat(32),text:"Public",publishedAt,reply:{text:"Reply",publishedAt}}]);
    expect(() => parsePublishedBlogComments({comments:[{id:"queued", text:"Not public", publishedAt}]})).toThrow();
  });
});
