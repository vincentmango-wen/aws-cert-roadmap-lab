import { beforeEach, describe, expect, it, vi } from "vitest";
import { scanJsonContent } from "../../../scripts/zh-content-punctuation.mjs";

const { parseCall } = vi.hoisted(() => ({ parseCall: vi.fn<(document: string) => void>() }));

vi.mock("remark-parse", async (importOriginal) => {
  const { default: installParser } = await importOriginal<typeof import("remark-parse")>();
  const instrumented: typeof installParser = function (options) {
    installParser.call(this, options);
    const parse = this.parser;
    if (!parse) throw new Error("remark-parse did not install a parser");
    this.parser = (document, file) => {
      parseCall(document);
      return parse(document, file);
    };
  };
  return { default: instrumented };
});

const path = "questions/saa-c03.zh.json";
const scan = (question: unknown) =>
  scanJsonContent(JSON.stringify([{ questionId: "saa-example", question }]), path);

describe("Markdown parsing of candidate punctuation", () => {
  beforeEach(() => parseCall.mockClear());

  it("does not invoke the parser for a field with no candidate glyphs", () => {
    expect(scan("繁中，標點。**重點**、普通文字")).toEqual([]);
    expect(parseCall).not.toHaveBeenCalled();
  });

  it("still validates field type before considering the shortcut", () => {
    expect(() => scan(123)).toThrow("/0/question must be a string");
    expect(parseCall).not.toHaveBeenCalled();
  });

  it.each([",", ".", ";", ":", "?", "!", "(", ")"])("keeps parsing for %s", (mark) => {
    const question = `逗號${mark}文字`;
    scan(question);
    expect(parseCall).toHaveBeenCalledExactlyOnceWith(question);
  });

  it("preserves punctuation locations and protected Markdown semantics", () => {
    const question = "[頁面](https://example.test/文件?參數) `不用,掃描` 跳脫\\,保留。應選擇(權限)設定,繼續";
    const findings = scan(question);
    expect(parseCall).toHaveBeenCalledExactlyOnceWith(question);
    expect(findings.map(({ glyph, pointer, entry }) => [glyph, pointer, entry])).toEqual([
      [",", "/0/question", "saa-example"],
      ["()", "/0/question", "saa-example"],
    ]);
  });
});
