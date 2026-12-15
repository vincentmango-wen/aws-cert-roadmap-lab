import { describe, expect, it } from "vitest";
import {
  assessContentBaseline,
  createContentBaseline,
  formatContentFinding,
  scanAdditionalZhContent,
  scanJsonContent,
} from "../../../scripts/zh-content-punctuation.mjs";

const file = "questions/saa-c03.zh.json";
const q = (questionId: string, question: string) => ({ questionId, question });
const scan = (...entries: ReturnType<typeof q>[]) => scanJsonContent(JSON.stringify(entries), file);

describe("Traditional Chinese non-blog content punctuation", () => {
  it("checks selected question, choice, explanation and documentation-label prose", () => {
    const findings = scanJsonContent(JSON.stringify([{
      ...q("saa-demo", "雲端,安全?"),
      tags: ["識別字,不掃描"],
      choices: [{ choiceId: "A", text: "應選擇(權限)設定" }],
      choiceExplanations: { A: "正確:選項" },
      officialDocs: [{ label: "說明;細節", url: "https://example.test/文件?參數" }],
    }]), file);
    expect(findings.map(({ glyph, pointer }) => [glyph, pointer])).toEqual([
      [",", "/0/question"], ["?", "/0/question"], ["()", "/0/choices/0/text"],
      [":", "/0/choiceExplanations/A"], [";", "/0/officialDocs/0/label"],
    ]);
    expect(formatContentFinding(findings[0])).toContain(
      "contents/questions/saa-c03.zh.json#/0/question",
    );
    expect(formatContentFinding(findings[0])).toContain("saa-demo");
  });

  it("protects technical tokens, Markdown syntax, code, and intentionally spaced parentheses", () => {
    const safe = [
      "時間 12:30、版本 v1.2.3、小數 3.14、千位 1,200、縮寫 e.g.例。",
      "檔案設定.json、[說明](https://example.test/文件?參數)、/zh/名詞/頁?參數",
      "這是 `設定,程式`，區域 (Region) 的名稱。",
      "保留 &amp; 實體與 arn:aws:s3:::資料/路徑",
      "```text\n保留,程式\n```",
    ].join("\n\n");
    expect(scan(q("saa-demo", safe))).toEqual([]);
    expect(scan(q("saa-demo", "使用 S3,接著使用 EC2?是")).map((x) => x.glyph)).toEqual([",", "?"]);
  });

  it("matches by stable entry and counts occurrences; deleting a violation retires its exemption", () => {
    const old = q("saa-old", "既有,文字");
    const clean = q("saa-clean", "既有，文字");
    const baseline = createContentBaseline(scan(old, clean));
    expect(assessContentBaseline(scan(clean, old), baseline)).toEqual({ introduced: [], stale: [] });
    const moved = assessContentBaseline(scan(q("saa-other", old.question), clean), baseline);
    expect(moved.introduced).toHaveLength(1);
    expect(moved.stale).toHaveLength(1);
    expect(assessContentBaseline(scan(q("saa-old", old.question + "\n\n" + old.question)), baseline).introduced)
      .toHaveLength(1);
    expect(assessContentBaseline(scan(clean), baseline).stale).toHaveLength(1);
  });

  it("checks glossary and both article catalogues while ignoring their technical fields", () => {
    for (const [name, item] of [
      ["terms/terms.zh.json", { termId: "t", summary: "簡介,文字", relatedServices: ["值,忽略"] }],
      ["architectures/architectures.zh.json", { slug: "a", title: "架構,摘要", diagramPath: "值,忽略" }],
      ["comparisons/comparisons.zh.json", { slug: "c", description: "比較,摘要", services: ["值,忽略"] }],
    ] as const) {
      expect(scanJsonContent(JSON.stringify([item]), name)).toHaveLength(1);
    }
  });

  it("fails on malformed JSON or duplicate IDs rather than silently skipping them", () => {
    expect(() => scanJsonContent("{", file)).toThrow(file);
    expect(() => scan(q("same", "甲"), q("same", "乙"))).toThrow("duplicate stable ID");
  });

  it("discovers the whole additional zh corpus and rejects new or stale findings", async () => {
    const { files, findings } = await scanAdditionalZhContent();
    expect(files).toContain(file);
    for (const prefix of ["architectures/zh/", "comparisons/zh/"]) {
      expect(files.some((entry) => entry.startsWith(prefix) && entry.endsWith(".mdx"))).toBe(true);
    }
    expect(files.some((entry) => entry.includes(".ja.") || entry.includes(".en."))).toBe(false);
    const { runAdditionalContentCheck } = await import("../../../scripts/zh-content-punctuation.mjs");
    const result = await runAdditionalContentCheck({ quiet: true, scan: { files, findings } });
    expect(result).toEqual({ introduced: [], stale: [] });
  });
});
