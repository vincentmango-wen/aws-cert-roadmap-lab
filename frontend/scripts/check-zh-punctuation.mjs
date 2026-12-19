import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";

const BLOG_DIRECTORY = fileURLToPath(new URL("../contents/blog/zh/", import.meta.url));
const BASELINE_FILE = fileURLToPath(new URL("./zh-blog-punctuation-baseline.json", import.meta.url));

const PUNCTUATION = Object.freeze({ ",": "，", ".": "。", ";": "；", ":": "：", "?": "？", "!": "！" });
const PUNCTUATION_RULE = "ZH-BLOG-ASCII-PUNCT";
const PARENTHESIS_RULE = "ZH-BLOG-TIGHT-PARENS";
const CONTEXT_RADIUS = 16;
const INITIAL_FENCE = /^\uFEFF?---[ \t]*(?:\r\n|\n|\r)/u;
const FRONTMATTER = /^\uFEFF?---[ \t]*(?:\r\n|\n|\r)[\s\S]*?^---[ \t]*(?:\r\n|\n|\r|$)/mu;
const PROTECTED_NODES = new Set([
  "code", "inlineCode", "html", "definition", "image", "imageReference",
  "mdxjsEsm", "mdxFlowExpression", "mdxTextExpression",
]);
// Only familiar content-bearing elements have predictably readable children.
const PROSE_ELEMENTS = new Set([
  "a", "article", "aside", "b", "blockquote", "caption", "dd", "details", "div", "dl", "dt",
  "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "i", "li", "ol",
  "p", "section", "small", "span", "strong", "summary", "table", "tbody", "td", "th", "thead", "tr", "ul",
]);
const HAN_BEFORE = /\p{Script=Han}$/u;
const HAN_AFTER = /^\p{Script=Han}/u;

/** @typedef {{ type: string, position?: {start: {offset: number}, end: {offset: number}}, children?: AstNode[], url?: string, value?: string, name?: string, attributes?: {name?: string, value?: unknown}[] }} AstNode */
/** @typedef {{file: string, line: number, column: number, closingColumn?: number, rule: string, glyph: string, replacement: string, fingerprint: string}} Finding */
/** @typedef {{version: number, files: Record<string, Record<string, number>>}} Baseline */

// Angle-bracket autolinks are not accepted by the MDX JSX grammar. Hide just
// those URL literals before parsing, preserving every UTF-16 source offset.
function hideAngleAutolinks(body) {
  return body.replace(
    /<(?:[a-z][a-z0-9+.-]*:\/\/[^<>\s]+|mailto:[^<>\s]+|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})>/giu,
    (url) => " ".repeat(url.length),
  );
}

// The Markdown AST handles URL destinations and most autolinks. The additional
// spans cover literal URL/route tokens and encoded entities in prose leaves.
function protectedSpans(raw) {
  const urls = /(?:[a-z][a-z0-9+.-]*:\/\/|mailto:|\bwww\.|\.{1,2}\/(?=[\p{L}\p{N}])|\/(?:[a-z0-9_-]+\/)+(?=[\p{L}\p{N}])|(?<![\p{L}\p{N}_/])(?:\/\/|\/)(?=[\p{L}\p{N}]))[^\s<>`"「」『』【】、。，；：？！（）]+/giu;
  const entities = /&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]*);/giu;
  return [...raw.matchAll(urls), ...raw.matchAll(entities)].map((match) => [
    match.index, match.index + match[0].length,
  ]);
}

function escapedAt(raw, offset) {
  let i = offset - 1;
  while (raw[i] === "\\") i--;
  return (offset - 1 - i) % 2 === 1;
}

function ambiguousPeriod(raw, offset) {
  // A Han-named file, dotted property, ellipsis, version, list marker or
  // conventional English abbreviation need not be Chinese sentence punctuation.
  const before = raw.slice(0, offset);
  const after = raw.slice(offset + 1);
  return /^[A-Za-z0-9.]/u.test(after)
    || before.endsWith(".")
    || /^\s*\d{1,9}$/u.test(before.slice(before.lastIndexOf("\n") + 1))
    || /\bv?\d+(?:\.\d+)+$/iu.test(before)
    || /\b(?:(?:[a-z]\.)+[a-z]|etc|vs|mr|mrs|ms|dr|prof|inc|ltd|no)$/iu.test(before);
}

/** Apply the same punctuation rules to a source leaf from either parser. */
export function scanProseMarks(raw, record, { protectArns = false } = {}) {
  const spans = protectedSpans(raw);
  if (protectArns) {
    for (const match of raw.matchAll(/\barn:[^\s<>`"「」『』【】、。，；：？！（）]+/giu)) {
      spans.push([match.index, match.index + match[0].length]);
    }
  }
  const isProtected = (offset) => escapedAt(raw, offset)
    || spans.some(([from, to]) => from <= offset && offset < to);
  const hanBefore = (i) => HAN_BEFORE.test(raw.slice(0, i));
  const hanAfter = (i) => HAN_AFTER.test(raw.slice(i + 1));
  for (const match of raw.matchAll(/[,.;:?!]/gu)) {
    const i = match.index;
    const glyph = match[0];
    if (isProtected(i) || (!hanBefore(i) && !hanAfter(i)) || (glyph === "." && ambiguousPeriod(raw, i))) continue;
    record(i, PUNCTUATION_RULE, glyph, PUNCTUATION[glyph]);
  }

  let open;
  let depth = 0;
  for (const match of raw.matchAll(/[()\n\r]/gu)) {
    const i = match.index;
    const glyph = match[0];
    if (glyph === "\n" || glyph === "\r") {
      open = undefined;
      depth = 0;
    } else if (!isProtected(i)) {
      if (glyph === "(") {
        if (depth === 0) open = i;
        depth++;
      } else if (depth > 0) {
        depth--;
        if (depth === 0 && open !== undefined && (hanBefore(open) || hanAfter(i))) {
          record(open, PARENTHESIS_RULE, "()", "（）", i);
        }
      }
    }
  }
}

function sourceLocations(source) {
  const lines = source.split(/\r\n|\n|\r/u);
  const starts = [0, ...Array.from(source.matchAll(/\r\n|\n|\r/gu), (breakAt) => breakAt.index + breakAt[0].length)];
  return (offset) => {
    let lo = 0;
    let hi = starts.length;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (starts[mid] > offset) hi = mid;
      else lo = mid;
    }
    return { line: lo + 1, column: [...source.slice(starts[lo], offset)].length + 1, text: lines[lo] };
  };
}

/**
 * Detect only the named raw punctuation in reader-visible prose leaves.
 * @param {string} source original MDX
 * @param {string} file path relative to the zh blog directory
 * @returns {Promise<Finding[]>}
 */
export async function scanZhPunctuation(source, file) {
  const frontmatter = source.match(INITIAL_FENCE) ? source.match(FRONTMATTER)?.[0] : "";
  if (frontmatter === undefined) throw new Error(`${file}: unscannable MDX: unclosed frontmatter`);
  const body = hideAngleAutolinks(source.slice(frontmatter.length));
  const locate = sourceLocations(source);
  /** @type {Finding[]} */
  const findings = [];

  /** @param {AstNode} node */
  function visit(node) {
    if (PROTECTED_NODES.has(node.type)) return;
    if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
      const hidden = node.attributes?.some(({ name, value }) => name === "hidden"
        || (name === "aria-hidden" && value === "true"));
      if (!node.name || !PROSE_ELEMENTS.has(node.name) || hidden) return;
    }
    if (node.type === "link" && node.children?.length === 1 && node.children[0].type === "text") {
      const label = node.children[0].value;
      if (node.url === label || node.url === `mailto:${label}` || node.url === `http://${label}`) return;
    }
    if (node.type !== "text") {
      node.children?.forEach(visit);
      return;
    }
    if (!node.position) throw new Error("prose node has no source position");

    const start = node.position.start.offset;
    const raw = body.slice(start, node.position.end.offset);
    const record = (offset, rule, glyph, replacement, closeAt) => {
      const { line, column, text } = locate(frontmatter.length + start + offset);
      const closingColumn = closeAt === undefined ? undefined : locate(frontmatter.length + start + closeAt).column;
      // Keep exact, bounded code-point context, not the line or column.
      // The same text can move or be edited beyond the punctuation neighborhood.
      const chars = [...text];
      const contextAt = (index) =>
        chars.slice(Math.max(0, index - 1 - CONTEXT_RADIUS), index + CONTEXT_RADIUS).join("");
      const digest = createHash("sha256")
        .update(JSON.stringify([glyph, contextAt(column), closingColumn === undefined ? null : contextAt(closingColumn)]))
        .digest("hex");
      findings.push({ file, line, column, closingColumn, rule, glyph, replacement, fingerprint: `${rule}:${digest}` });
    };

    scanProseMarks(raw, record);
  }

  try {
    // Parse through the already installed MDX pipeline; never evaluate emitted JavaScript.
    const inspect = () => (tree) => visit(tree);
    await serialize(body, { mdxOptions: { format: "mdx", remarkPlugins: [remarkGfm, inspect] } });
  } catch (error) {
    throw new Error(`${file}: unscannable MDX: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}

/** Read only zh blog MDX; discovering files from disk also covers newly added posts. */
export async function scanZhBlogCorpus(directory = BLOG_DIRECTORY) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mdx"))
    .map((entry) => entry.name).sort();
  if (files.length === 0) throw new Error(`No zh blog MDX posts found: ${directory}`);
  const findings = [];
  for (const file of files) {
    findings.push(...await scanZhPunctuation(await readFile(path.join(directory, file), "utf8"), file));
  }
  return { files, findings };
}

/** @param {Finding[]} findings @returns {Baseline} */
export function createBaseline(findings) {
  /** @type {Baseline} */
  const result = { version: 1, files: {} };
  for (const { file, fingerprint } of [...findings].sort((a, b) =>
    a.file.localeCompare(b.file) || a.fingerprint.localeCompare(b.fingerprint))) {
    const counts = result.files[file] ??= {};
    counts[fingerprint] = (counts[fingerprint] ?? 0) + 1;
  }
  return result;
}

/** @returns {Promise<Baseline>} */
export async function readBaseline(filename = BASELINE_FILE) {
  const baseline = JSON.parse(await readFile(filename, "utf8"));
  if (baseline?.version !== 1 || !baseline.files || typeof baseline.files !== "object" || Array.isArray(baseline.files)) {
    throw new Error("Invalid zh blog punctuation baseline format");
  }
  for (const [file, counts] of Object.entries(baseline.files)) {
    if (!file.endsWith(".mdx") || !counts || typeof counts !== "object" || Array.isArray(counts)
      || Object.entries(counts).some(([key, count]) => !/^ZH-BLOG-(?:ASCII-PUNCT|TIGHT-PARENS):[a-f0-9]{64}$/u.test(key)
        || !Number.isSafeInteger(count) || Number(count) < 1)) {
      throw new Error(`Invalid zh blog punctuation baseline entry: ${file}`);
    }
  }
  return baseline;
}

/** @param {Finding[]} findings @param {Baseline} baseline */
export function findNewFindings(findings, baseline) {
  const seen = new Map();
  return findings.filter(({ file, fingerprint }) => {
    const key = `${file}\0${fingerprint}`;
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    return count > (baseline.files[file]?.[fingerprint] ?? 0);
  });
}

/** @param {Finding} finding */
export function formatFinding({ file, line, column, rule, glyph, replacement }) {
  return `contents/blog/zh/${file}:${line}:${column} [${rule}] ${glyph} → ${replacement}${
    rule === PARENTHESIS_RULE ? " (or add spacing around the half-width pair)" : ""
  }`;
}

async function main() {
  const baseline = await readBaseline();
  const { files, findings } = await scanZhBlogCorpus();
  const introduced = findNewFindings(findings, baseline);
  for (const finding of introduced) console.error(formatFinding(finding));
  console.log(`[zh-blog-punctuation] ${files.length} posts; ${findings.length - introduced.length} legacy findings; ${introduced.length} new findings.`);
  if (introduced.length) process.exitCode = 1;
  const { runAdditionalContentCheck } = await import("./zh-content-punctuation.mjs");
  await runAdditionalContentCheck();
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
