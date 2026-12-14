import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("question feedback rendering", () => {
  it("keeps all three private links on when the public switch is unset", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_PRACTICE_COMMENTS_ENABLED", undefined);
    vi.stubEnv("NEXT_PUBLIC_PRACTICE_COMMENTS_API_BASE_URL", undefined);
    const { QuestionFeedback } = await import("../QuestionFeedback");
    for (const locale of ["ja", "en", "zh"] as const) {
      const rendered = renderToStaticMarkup(createElement(QuestionFeedback, {
        locale, questionId: "clf-013", publicLocaleEnabled: true,
      }));
      const expected = locale === "ja" ? "" : "/" + locale;
      expect(rendered).toContain('href="' + expected + '/contact?question=clf-013"');
      expect(rendered).not.toContain("question-public-comment");
    }
  });

  it("renders disclosed opt-in, without any request during static rendering; sealed locale stays off", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_PRACTICE_COMMENTS_ENABLED", "true");
    vi.stubEnv("NEXT_PUBLIC_PRACTICE_COMMENTS_API_BASE_URL", "https://mock.example.com/staging");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { QuestionFeedback } = await import("../QuestionFeedback");
    for (const [locale, consent] of [
      ["ja", "公開のための審査を依頼します"],
      ["en", "request review for public posting"],
      ["zh", "同意送交審核後公開"],
    ] as const) {
      const rendered = renderToStaticMarkup(createElement(QuestionFeedback, {
        locale, questionId: "aif-c01-001", publicLocaleEnabled: true,
      }));
      expect(rendered).toContain(consent);
      expect(rendered).toContain("question-public-comment");
      expect(rendered).toContain('type="submit" disabled=""');
    }
    const sealed = renderToStaticMarkup(createElement(QuestionFeedback, {
      locale: "zh", questionId: "aif-c01-001", publicLocaleEnabled: false,
    }));
    expect(sealed).not.toContain("question-public-comment");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
