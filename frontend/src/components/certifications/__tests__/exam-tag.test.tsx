import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ExamTag } from "../ExamTag";
import { EXAM_CODES, getExamTagPalette } from "../exam-codes";

describe("shared exam tags", () => {
  it("keeps old, current and upcoming codes distinct with the same family palette", () => {
    expect(EXAM_CODES).toHaveLength(15);
    expect(new Set(EXAM_CODES).size).toBe(15);
    expect(getExamTagPalette("DVA-C02")).toEqual(getExamTagPalette("DVA-C03"));
    expect(getExamTagPalette("MLA-C01")).toEqual(getExamTagPalette("MLA-C02"));
    expect(getExamTagPalette("MLA-C09")).toBeUndefined();
  });

  it("uses readable colors for every supported code", () => {
    function luminance(hex: string) {
      const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }
    for (const code of EXAM_CODES) {
      const palette = getExamTagPalette(code);
      expect(palette, code).toBeDefined();
      if (!palette) continue;
      const values = [luminance(palette.background), luminance(palette.foreground)];
      expect((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05), code).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("renders the exact code as text at both sizes without adding focusable controls", () => {
    const markup = renderToStaticMarkup(<><ExamTag code="SAA-C03" /><ExamTag code="AIF-C01" size="compact" /></>);
    expect(markup).toMatch(/<span[^>]+>SAA-C03<\/span>/);
    expect(markup).toMatch(/<span[^>]+>AIF-C01<\/span>/);
    expect(markup).toContain("text-[13px]");
    expect(markup).toContain("text-[12px]");
    expect(markup).not.toMatch(/tabindex|button|<a /i);
  });
});
