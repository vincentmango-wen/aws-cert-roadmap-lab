import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { scanProseMarks, scanZhPunctuation } from "./check-zh-punctuation.mjs";

const CONTENT_ROOT = fileURLToPath(new URL("../contents/", import.meta.url));
const BASELINE_FILE = fileURLToPath(new URL("./zh-content-punctuation-baseline.json", import.meta.url));
const QUESTION = {
  id: "questionId",
  text: ["question", "explanation", "practicalNote"],
  question: true,
  references: true,
};
const CATALOG = {
  id: "slug",
  text: ["title", "description"],
  lists: ["tags"],
};
const JSON_FILES = new Map([
  ["questions/saa-c03.zh.json", QUESTION],
  ["questions/clf-c02.zh.json", QUESTION],
  ["questions/aif-c01.zh.json", QUESTION],
  ["questions/dva-c03.zh.json", QUESTION],
  ["terms/terms.zh.json", {
    id: "termId",
    text: ["name", "shortName", "summary", "oneLine", "practicalNote"],
    lists: ["useCases", "examPoints", "saaPoints", "costNotes", "securityNotes"],
    references: true,
  }],
  ["architectures/architectures.zh.json", CATALOG],
  ["comparisons/comparisons.zh.json", CATALOG],
]);
const MDX_DIRS = ["architectures/zh", "comparisons/zh"];
const IGNORE = new Set(["code", "inlineCode", "html", "definition", "image", "imageReference"]);
const CONTEXT_RADIUS = 16;
const markdown = unified().use(remarkParse).use(remarkGfm).freeze();
const keyPart = (part) => String(part).replaceAll("~", "~0").replaceAll("/", "~1");
const makePointer = (parts) => "/" + parts.map(keyPart).join("/");

function findLeaves(node, visit) {
  if (IGNORE.has(node.type)) return;
  if (node.type === "link" && node.children?.length === 1 && node.children[0].type === "text") {
    const label = node.children[0].value;
    if ([label, "mailto:" + label, "http://" + label].includes(node.url)) return;
  }
  if (node.type === "text") visit(node);
  else node.children?.forEach((child) => findLeaves(child, visit));
}

function scanJsonField(raw, file, pointer, entry, stableField) {
  // Keep this superset in sync with the raw glyphs handled by scanProseMarks.
  if (!/[,.;:?!()]/u.test(raw)) return [];
  const findings = [];
  const ast = markdown.parse(raw);
  findLeaves(ast, (node) => {
    const start = node.position.start.offset;
    const end = node.position.end.offset;
    const leaf = raw.slice(start, end);
    scanProseMarks(leaf, (offset, oldRule, glyph, replacement, closingOffset) => {
      const at = start + offset;
      const rule = oldRule.replace("ZH-BLOG-", "ZH-CONTENT-");
      const contextAt = (index) => {
        const line = raw.slice(0, index).split(/\r\n|\r|\n/u).at(-1);
        const rest = raw.slice(index).split(/\r\n|\r|\n/u)[0];
        return [...line].slice(-CONTEXT_RADIUS).join("") + [...rest].slice(0, CONTEXT_RADIUS + 1).join("");
      };
      const digest = createHash("sha256").update(JSON.stringify([
        entry, stableField, glyph, contextAt(at), closingOffset === undefined
          ? null : contextAt(start + closingOffset),
      ])).digest("hex");
      // JSON Pointer identifies the exact string; the fingerprint uses a stable
      // record ID and field, not source line numbers or outer array order.
      findings.push({
        file, pointer, entry, rule, glyph, replacement, fingerprint: rule + ":" + digest,
      });
    }, { protectArns: true });
  });
  return findings;
}

export function scanJsonContent(source, file) {
  const schema = JSON_FILES.get(file);
  if (!schema) throw new Error("Unknown zh JSON corpus file: " + file);
  try {
    const data = JSON.parse(source);
    if (!Array.isArray(data)) throw new Error("expected a top-level array");
    const findings = [];
    const ids = new Set();
    for (const [row, item] of data.entries()) {
      const entry = item?.[schema.id];
      if (typeof entry !== "string" || !entry) throw new Error("missing stable ID at " + row);
      if (ids.has(entry)) throw new Error("duplicate stable ID " + entry);
      ids.add(entry);
      const scan = (raw, components, stable = components) => {
        const pointer = makePointer([row, ...components]);
        if (typeof raw !== "string") throw new Error(pointer + " must be a string");
        findings.push(...scanJsonField(raw, file, pointer, entry, makePointer(stable)));
      };
      const list = (key) => {
        const values = item[key];
        if (!Array.isArray(values)) throw new Error(makePointer([row, key]) + " must be an array");
        return values;
      };
      for (const key of schema.text) if (Object.hasOwn(item, key)) scan(item[key], [key]);
      for (const key of schema.lists ?? []) {
        if (!Object.hasOwn(item, key)) continue;
        for (const [i, value] of list(key).entries()) {
          scan(value, [key, i], [key]);
        }
      }
      if (schema.question && Object.hasOwn(item, "choices")) {
        const choiceIds = new Set();
        for (const [i, choice] of list("choices").entries()) {
          const choiceId = choice?.choiceId;
          if (typeof choiceId !== "string" || !choiceId || choiceIds.has(choiceId)) {
            throw new Error(makePointer([row, "choices", i]) + " needs a unique choice ID");
          }
          choiceIds.add(choiceId);
          scan(choice.text, ["choices", i, "text"], ["choices", choiceId, "text"]);
        }
      }
      if (schema.question && Object.hasOwn(item, "choiceExplanations")) {
        const values = item.choiceExplanations;
        if (!values || typeof values !== "object" || Array.isArray(values)) {
          throw new Error(makePointer([row, "choiceExplanations"]) + " must be an object");
        }
        for (const [id, value] of Object.entries(values)) scan(value, ["choiceExplanations", id]);
      }
      if (schema.references && Object.hasOwn(item, "officialDocs")) {
        for (const [i, doc] of list("officialDocs").entries()) {
          scan(doc?.label, ["officialDocs", i, "label"], ["officialDocs", "label"]);
        }
      }
    }
    return findings;
  } catch (error) {
    throw new Error(file + ": unscannable JSON content: " + error.message, { cause: error });
  }
}

export async function scanAdditionalZhContent(root = CONTENT_ROOT) {
  const files = [...JSON_FILES.keys()];
  for (const directory of MDX_DIRS) {
    const entries = await readdir(path.join(root, directory), { withFileTypes: true });
    const local = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mdx"));
    if (local.length === 0) throw new Error("No zh MDX files in " + directory);
    files.push(...local.map((entry) => directory + "/" + entry.name));
  }
  files.sort();
  const findings = [];
  for (const file of files) {
    const raw = await readFile(path.join(root, file), "utf8");
    if (JSON_FILES.has(file)) findings.push(...scanJsonContent(raw, file));
    else findings.push(...(await scanZhPunctuation(raw, file)).map((finding) => ({
      ...finding,
      rule: finding.rule.replace("ZH-BLOG-", "ZH-CONTENT-"),
      fingerprint: finding.fingerprint.replace("ZH-BLOG-", "ZH-CONTENT-"),
    })));
  }
  return { files, findings };
}

export function createContentBaseline(findings) {
  const baseline = { version: 1, files: {} };
  for (const { file, fingerprint } of [...findings].sort((a, b) =>
    a.file.localeCompare(b.file) || a.fingerprint.localeCompare(b.fingerprint))) {
    const counts = baseline.files[file] ??= {};
    counts[fingerprint] = (counts[fingerprint] ?? 0) + 1;
  }
  return baseline;
}

function validateBaseline(baseline) {
  if (baseline?.version !== 1 || !baseline.files || typeof baseline.files !== "object"
    || Array.isArray(baseline.files)) throw new Error("Invalid zh content punctuation baseline");
  for (const [file, entries] of Object.entries(baseline.files)) {
    const inScope = JSON_FILES.has(file)
      || MDX_DIRS.some((dir) => file.startsWith(dir + "/") && /^[^/\\]+\.mdx$/u.test(file.slice(dir.length + 1)));
    if (!inScope || !entries || typeof entries !== "object" || Array.isArray(entries)
      || !Object.keys(entries).length || Object.entries(entries).some(([key, value]) =>
        !/^ZH-CONTENT-(?:ASCII-PUNCT|TIGHT-PARENS):[0-9a-f]{64}$/u.test(key)
        || !Number.isSafeInteger(value) || value < 1)) {
      throw new Error("Invalid zh content punctuation baseline entry: " + file);
    }
  }
}

export function assessContentBaseline(findings, baseline) {
  validateBaseline(baseline);
  const seen = new Map();
  const key = (file, fingerprint) => file + "\0" + fingerprint;
  const introduced = findings.filter(({ file, fingerprint }) => {
    const k = key(file, fingerprint);
    const count = (seen.get(k) ?? 0) + 1;
    seen.set(k, count);
    return count > (baseline.files[file]?.[fingerprint] ?? 0);
  });
  const stale = [];
  for (const [file, entries] of Object.entries(baseline.files)) {
    for (const [fingerprint, previous] of Object.entries(entries)) {
      const current = seen.get(key(file, fingerprint)) ?? 0;
      if (current < previous) stale.push({ file, fingerprint, previous, current });
    }
  }
  return { introduced, stale };
}

export function formatContentFinding({ file, pointer, entry, line, column, rule, glyph, replacement }) {
  const location = pointer ? "#" + pointer + " [" + entry + "]" : ":" + line + ":" + column;
  return "contents/" + file + location + " [" + rule + "] " + glyph + " → " + replacement;
}

/** @param {{ quiet?: boolean, scan?: Awaited<ReturnType<typeof scanAdditionalZhContent>> }} [options] */
export async function runAdditionalContentCheck({ quiet = false, scan } = {}) {
  const { files, findings } = scan ?? await scanAdditionalZhContent();
  const baseline = JSON.parse(await readFile(BASELINE_FILE, "utf8"));
  const result = assessContentBaseline(findings, baseline);
  if (!quiet) {
    for (const finding of result.introduced) console.error(formatContentFinding(finding));
    for (const { file, fingerprint, previous, current } of result.stale) {
      console.error("contents/" + file + " stale baseline " + fingerprint + ": " + previous
        + " → " + current + "; reduce or remove this exception.");
    }
    console.log("[zh-content-punctuation] " + files.length + " files; "
      + (findings.length - result.introduced.length) + " legacy findings; "
      + result.introduced.length + " new findings; " + result.stale.length + " stale baseline keys.");
    if (result.introduced.length || result.stale.length) process.exitCode = 1;
  }
  return result;
}
