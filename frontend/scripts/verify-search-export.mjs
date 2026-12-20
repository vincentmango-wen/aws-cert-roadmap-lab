import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { isSearchDate } from "../src/lib/search/date.mjs";

const out = path.resolve("out");
const gate = readFileSync("src/i18n/release-gate.ts", "utf8")
  .match(/LOCALIZED_ROUTES_PUBLISHED\s*:\s*boolean\s*=\s*(true|false)/)?.[1];
if (!gate) throw new Error("Cannot verify the search publication gate.");
const paths = { blog: "blog", comparison: "comparisons", architecture: "architectures", term: "terms", question: "questions" };
const keys = new Set(["type", "href", "title", "summary", "keywords", "p", "u"]);

for (const locale of ["ja", "en", "zh"]) {
  const indexPath = path.join(out, "search-data", locale, "index.json");
  if (locale !== "ja" && gate === "false") {
    if (existsSync(indexPath)) throw new Error(`Search JSON exists for sealed locale ${locale}.`);
    continue;
  }
  const data = readFileSync(indexPath);
  const records = JSON.parse(data);
  if (!Array.isArray(records) || records.length === 0) throw new Error(`Empty search export: ${locale}`);
  const seen = new Set();
  for (const record of records) {
    const prefix = locale === "ja" ? "" : `/${locale}`;
    const kind = paths[record.type];
    if (!Object.hasOwn(paths, record.type) || typeof record.href !== "string" ||
        !record.href.startsWith(`${prefix}/${kind}/`) ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.href.slice(`${prefix}/${kind}/`.length)) ||
        Object.keys(record).some((key) => !keys.has(key)) || typeof record.title !== "string" ||
        typeof record.summary !== "string" ||
        (record.keywords !== undefined && (!Array.isArray(record.keywords) || record.keywords.some((key) => typeof key !== "string"))) ||
        (Object.hasOwn(record, "p") && (!isSearchDate(record.p) || ["question", "term"].includes(record.type))) ||
        (Object.hasOwn(record, "u") && !isSearchDate(record.u)) ||
        seen.has(record.href)) throw new Error(`Invalid or duplicate search record: ${record.href}`);
    seen.add(record.href);
    const target = path.join(out, record.href.slice(1));
    const htmlPath = [`${target}.html`, path.join(target, "index.html")].find(existsSync);
    if (!htmlPath) throw new Error(`Search result missing from static export: ${record.href}`);
    const html = readFileSync(htmlPath, "utf8");
    // Match the document language written by the post-export pass.
    const lang = locale === "zh" ? "zh-Hant" : locale;
    if (!new RegExp(`<html\\b[^>]*\\blang=["']${lang}["']`, "i").test(html) ||
        /<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)[^>]*>/i.test(html)) {
      throw new Error(`Search result is non-indexable or has the wrong locale: ${record.href}`);
    }
  }
  const gzipBytes = gzipSync(data).byteLength;
  if (gzipBytes > 120 * 1024) throw new Error(`Search index exceeds 120 KiB gzip: ${locale} (${gzipBytes} bytes)`);
  console.log(`[search-export] ${locale}: ${records.length} routes, ${data.byteLength} raw bytes, ${gzipBytes} gzip bytes.`);
}
