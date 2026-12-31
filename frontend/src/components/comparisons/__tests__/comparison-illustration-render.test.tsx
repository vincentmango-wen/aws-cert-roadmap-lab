import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkdownContent } from "../MarkdownContent";
import type { ComparisonLocale } from "@/types/comparison";

const slug = "lambda-invocation-modes";
const figure = "event-paths";
const captions = {
  zh: "同步呼叫等待回應,非同步呼叫先由 Lambda 佇列接收事件,事件來源映射由輪詢器讀取來源。",
  ja: "同期呼び出しは応答を待ち、非同期呼び出しは内部キューへ渡し、イベントソースマッピングはソースをポーリングします。",
  en: "Synchronous callers wait for a reply, asynchronous events enter Lambda's internal queue, and event source mappings poll the source.",
} as const;
const locales = ["zh", "ja", "en"] as const;

function render(content: string, locale: ComparisonLocale = "en"): string {
  return renderToStaticMarkup(<MarkdownContent content={content} locale={locale} />);
}

describe("controlled responsive comparison figures", () => {
  it.each(locales)("renders a standalone %s comparison figure with its three local variants", (locale) => {
    const base = `/images/comparisons/${slug}/${figure}.${locale}`;
    const html = render(`![${captions[locale]}](${base}-240.jpg)`, locale);
    expect(html).toContain("<figure");
    expect(html).toContain("<picture>");
    expect(html).toContain(`media="(min-width: 680px)" srcSet="${base}-560.jpg 2x" width="560" height="220"`);
    expect(html).toContain(`media="(min-width: 360px)" srcSet="${base}-288.jpg 2x" width="288" height="292"`);
    expect(html).toContain(`src="${base}-240.jpg"`);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('width="240" height="320"');
    expect(html).toContain(captions[locale].replaceAll("'", "&#x27;"));
    expect(html).not.toContain("<a ");
  });

  it.each([
    "![explanation](https://example.org/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    "![explanation](//example.org/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    "![explanation](/images/blog/lambda-invocation-modes/event-paths.en-240.jpg)",
    "![explanation](/images/comparisons/../event-paths.en-240.jpg)",
    "![explanation](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg?x=1)",
    "![explanation](/images/comparisons/lambda-invocation-modes/event-paths.en-288.jpg)",
    "![explanation](/images/comparisons/lambda-invocation-modes/event-paths.en-240.png)",
    "![explanation](/images/comparisons/lambda-invocation-modes/event-paths.ja-240.jpg)",
    "![ ](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    "![](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    "prefix ![explanation](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    "![explanation](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg) suffix",
    "![first\nsecond](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
    '<img src="/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg">',
  ])("does not create an image for unsupported or malformed syntax (%s)", (content) => {
    const html = render(content);
    expect(html).not.toContain("<picture>");
    expect(html).not.toContain("<img");
  });

  it("preserves existing headings, fenced diagrams, tables and links around an allowed image", () => {
    const html = render([
      "## Selection at a glance",
      "![Three invocation paths](/images/comparisons/lambda-invocation-modes/event-paths.en-240.jpg)",
      "[Lambda](/terms/lambda)",
      "| Mode | Owner |\n| --- | --- |\n| Sync | Caller |",
      "```text\nCaller → Lambda\n```",
    ].join("\n\n"));
    expect(html).toContain("<picture>");
    expect(html).toContain("Selection at a glance");
    expect(html).toContain('href="/en/terms/lambda"');
    expect(html).toContain("<table");
    expect(html).toContain("Caller → Lambda");
    expect(html).toMatch(/<pre class="[^"]*overflow-x-auto/);
  });
});
