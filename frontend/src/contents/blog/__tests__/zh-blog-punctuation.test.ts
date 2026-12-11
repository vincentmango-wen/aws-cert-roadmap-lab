import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createBaseline,
  findNewFindings,
  formatFinding,
  readBaseline,
  scanZhBlogCorpus,
  scanZhPunctuation,
} from "../../../../scripts/check-zh-punctuation.mjs";

const scan = (body: string, filename = "sample.mdx") => scanZhPunctuation(body, filename);

describe("Chinese blog punctuation", () => {
  it("reports all six adjacent ASCII punctuation marks with their corresponding full-width forms", async () => {
    const hits = await scan("中文,逗號.句點;分號:冒號?問號!驚嘆號");
    expect(hits.map(({ glyph, replacement }) => [glyph, replacement])).toEqual([
      [",", "，"], [".", "。"], [";", "；"], [":", "："], ["?", "？"], ["!", "！"],
    ]);
    expect(hits.every(({ rule }) => rule === "ZH-BLOG-ASCII-PUNCT")).toBe(true);
  });

  it("uses original CRLF line numbers and one-based Unicode columns, including non-BMP Han", async () => {
    const hits = await scan("---\r\ntitle: 中文,不掃\r\n---\r\n\r\n😀𦍌,再來\r\n");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ file: "sample.mdx", line: 5, column: 3, glyph: ",", replacement: "，" });
    expect(formatFinding(hits[0])).toContain("sample.mdx:5:3");
    expect(formatFinding(hits[0])).toContain("，");
  });

  it("flags balanced tight outer parentheses once, but keeps spaced ASCII and full-width parentheses", async () => {
    const hits = await scan("區域(Region)的規則。區域 (Region) 可用。正文 (說明) 可用。範例（說明）保留。前面 (說明)後面。");
    expect(hits.map(({ rule, glyph, replacement }) => [rule, glyph, replacement])).toEqual([
      ["ZH-BLOG-TIGHT-PARENS", "()", "（）"],
      ["ZH-BLOG-TIGHT-PARENS", "()", "（）"],
    ]);
    expect(formatFinding(hits[0])).toContain("or add spacing around");
  });

  it("protects frontmatter, fenced/inline code, URLs, destinations and MDX without suppressing neighboring prose", async () => {
    const hits = await scan([
      "---", "title: '欄位,說明(標題)'", "---", "",
      "保護 `中文,參數(方法)`,後面。",
      "", "```js", "const sample = '文字,程式';", "", "const pair = '區域(Region)可用';", "```", "",
      "網址 https://example.org/中文,測試?參數=值 接續,文字。",
      "網址 <https://example.org/中文,測試?參數=值> 之後,文字。",
      "路徑 /章節/中文,測試?參數=值 接續,文字。",
      "[標籤,文字](/zh/章節,位置?參數=值) 後段,文字。",
      "[有,引用][參考]", "", "[參考]: https://example.org/中文,路徑?參數=值", "",
      "![替代,保護](/images/文章,圖片)", "",
      '<Callout caption="文字,格式(說明)">元件,保護</Callout>', "",
      "前面,文字 {'文字,內容'} 後面,文字。",
    ].join("\n"));
    expect(hits.map(({ glyph }) => glyph)).toEqual(Array(9).fill(","));
  });

  it("does not confuse word punctuation, versions, decimal values, Markdown or technical tokens with Chinese prose", async () => {
    const text = [
      "English prose, with clauses; e.g. ordinary marks: safe? Yes! Ok.",
      "像 e.g.中文示例、i.e.更多說明，數字 3.14、v1.2.3 以及 08:30。",
      "檔名 報表.json、版本 v1.2.測試、文字...停頓。",
      "轉義\\,保護；編碼 &amp;中文。",
      "1. 中文開始。",
      "中文、另一項，句子。",
      "**文字**: 安全列外。HTML 實體 &#58;中文。",
    ].join("\n\n");
    expect(await scan(text)).toEqual([]);
  });

  it("checks standard JSX prose children but not markup, attributes, expressions, raw text or custom components", async () => {
    const hits = await scan([
      `<aside title="屬性,略過">內文,檢查 {'表達式,略過'}</aside>`,
      '',
      '開頭,確認 <span data-label="屬性,略過">標籤內,檢查</span>,後續內容。',
      '',
      '<code>程式,略過</code>',
      '',
      '<div hidden>不顯示,略過</div>',
      '',
      '<CustomWidget caption="屬性,略過">自訂內容,略過</CustomWidget>',
    ].join("\n"));
    expect(hits.map(({ line, glyph }) => [line, glyph])).toEqual([
      [1, ","], [3, ","], [3, ","], [3, ","],
    ]);
  });

  it("recognizes the tight outer boundary of a balanced nested parenthetical", async () => {
    const hits = await scan("中文(補述（詞）及 A(B))後文。前面 (A(B)) 後文。");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ rule: "ZH-BLOG-TIGHT-PARENS", glyph: "()" });
  });

  it("protects unmistakable routes without requiring a preceding space, including adjacent Chinese text", async () => {
    const hits = await scan("請查看/zh/文章?章節=一。請查看./文章?章節=一。URL 後方,照樣檢查。詞彙/另一項,這不是網址。");
    expect(hits.map(({ glyph }) => glyph)).toEqual([",", ","]);
  });

  it("still checks plain text in Markdown headings, lists and GFM table cells", async () => {
    const hits = await scan("# 標題:例\n\n- 中文,項目。\n\n| 名稱 | 說明 |\n| --- | --- |\n| 表格,值 | 正常 |");
    expect(hits.map(({ glyph }) => glyph)).toEqual([":", ",", ","]);
  });

  it("reports a strict MDX parse error rather than treating unreadable content as clean", async () => {
    await expect(scan("內文 <Broken", "invalid.mdx")).rejects.toThrow(/invalid\.mdx.*unscannable MDX/);
  });
});

describe("legacy baseline", () => {

  it("accepts the legacy context if the same text moves within the same file; stale allowances are read-only", async () => {
    const old = await scan("原句,保留。\n\n舊文:保留。");
    const baseline = createBaseline(old);
    const before = JSON.stringify(baseline);
    const moved = await scan("新增一行。\n\n\n原句,保留。");
    expect(findNewFindings(moved, baseline)).toEqual([]);
    expect(JSON.stringify(baseline)).toBe(before);
  });

  it("keeps only bounded raw context so an unrelated same-line edit does not invalidate the allowance", async () => {
    const unchanged = "這一段描述了幾個重點並保留原來的句子,後面已有足夠的文字保留這個舊標點位置。";
    const baseline = createBaseline(await scan(unchanged));
    const sameLine = await scan("在很遠的位置插入這些新內容。" + unchanged + "然後新增這些無關文字。");
    expect(sameLine[0].column).toBeGreaterThan(20);
    expect(findNewFindings(sameLine, baseline)).toEqual([]);
    expect(findNewFindings(await scan(unchanged.replace("句子,", "改句,")), baseline)).toHaveLength(1);
  });

  it("reports one new occurrence when one identical legacy line is duplicated in the same file", async () => {
    const baseline = createBaseline(await scan("原句,保留。"));
    const duplicated = await scan("原句,保留。\n\n原句,保留。");
    expect(findNewFindings(duplicated, baseline)).toMatchObject([{ file: "sample.mdx", line: 3, glyph: "," }]);
  });

  it("does not let a removed legacy entry offset added context or the same context in a new article", async () => {
    const baseline = createBaseline(await scan("老句,保留。\n\n老文,文字。"));
    const changed = await scan("老句,保留。\n\n新句,違規。");
    expect(findNewFindings(changed, baseline)).toMatchObject([{ file: "sample.mdx", line: 3 }]);
    const newFile = await scan("老句,保留。", "new-article.mdx");
    expect(findNewFindings(newFile, baseline)).toMatchObject([{ file: "new-article.mdx", line: 1 }]);
  });

  it("discovers new zh MDX automatically and does not scan other file extensions or locales", async () => {
    const found = await mkdtemp(path.join(tmpdir(), "zh-blog-punctuation-"));
    try {
      const zh = path.join(found, "zh");
      const en = path.join(found, "en");
      await Promise.all([mkdir(zh), mkdir(en)]);
      await Promise.all([
        writeFile(path.join(zh, "clean.mdx"), "繁中，沒有違規。"),
        writeFile(path.join(zh, "new.mdx"), "繁中,新增違規。"),
        writeFile(path.join(zh, "plain.txt"), "這個,不掃描。"),
        writeFile(path.join(en, "ignored.mdx"), "中文,忽略。"),
      ]);
      const result = await scanZhBlogCorpus(zh);
      expect(result.files).toEqual(["clean.mdx", "new.mdx"]);
      expect(result.findings).toMatchObject([{ file: "new.mdx", line: 1 }]);
    } finally {
      await rm(found, { recursive: true, force: true });
    }
  });
});

it("has no unbaselined findings across the current zh blog corpus", async () => {
  const { files, findings } = await scanZhBlogCorpus();
  const baseline = await readBaseline();
  expect(files.length).toBeGreaterThan(0);
  expect(findNewFindings(findings, baseline).map(formatFinding)).toEqual([]);
});
