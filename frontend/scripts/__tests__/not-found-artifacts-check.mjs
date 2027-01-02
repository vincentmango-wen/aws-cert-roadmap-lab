import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";

const frontend = fileURLToPath(new URL("../../", import.meta.url));
const generate = path.join(frontend, "scripts", "write-not-found-artifacts.mjs");
const setHtmlLang = path.join(frontend, "scripts", "set-html-lang.mjs");
const actionSlugs = ["roadmap", "terms", "questions", "architectures", "blog", "contact"];
const panels = [
  ["404.html", "ja", "ページが見つかりません", "", "学習ロードマップへ"],
  ["en/404.html", "en", "Page not found", "en", "Open the learning roadmap"],
  ["zh/404.html", "zh-Hant", "這條路找不到了", "zh", "前往學習路線圖"],
];
const sheet = "/_next/static/chunks/shared.css";
const homeFixtures = ["index.html", "en.html", "zh.html"];
const pageLanguageFixtures = [
  ["index.html", "ja"], ["en.html", "en"], ["zh.html", "zh-Hant"],
  ["zh/terms/rds.html", "zh-Hant"], ["zh/questions/clf-142.html", "zh-Hant"],
  ["en/terms/rds.html", "en"], ["terms/rds.html", "ja"],
  ["zhish/example.html", "ja"],
];
const destinations = panels.flatMap(([, , , prefix]) =>
  actionSlugs.map((slug) => [prefix, slug + ".html"].filter(Boolean).join("/")),
);
function shellFixture() {
  return `<html lang="ja"><head><link rel="stylesheet" href="${sheet}"/></head><body><div class="shared__siteLayout">
<header class="shared__header"><a href="#main-content">Skip</a><div><a href="/">Brand</a>
<div class="shared__disclosure"><button class="shared__trigger" aria-controls="site-navigation" aria-expanded="false">Menu</button><div id="site-navigation" data-expanded="false"><nav><a href="/">Home</a></nav><div><a hrefLang="ja" lang="ja" href="/">JA</a><a hrefLang="en" lang="en" href="/en">EN</a><a hrefLang="zh-Hant" lang="zh-Hant" href="/zh">ZH</a></div></div></div></div></header>
<main id="main-content" tabindex="-1" class="flex-1"><div class="page-container">Fixture body</div></main>
<footer class="shared__footer"><a href="https://example.com/">Footer link</a></footer></div></body></html>`;
}

function prepare(t) {
  const cwd = mkdtempSync(path.join(tmpdir(), "not-found-artifacts-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ["404.html", ...homeFixtures, ...pageLanguageFixtures.map(([file]) => file), ...destinations, sheet.slice(1)]) {
    const target = path.join(cwd, "out", file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, homeFixtures.includes(file) ? shellFixture() : '<html lang="ja"><head></head><body>Next export fixture</body></html>');
  }
  return cwd;
}

function invoke(script, cwd, ...args) {
  return execFileSync(process.execPath, [script, ...args], { cwd, stdio: "pipe" });
}

test("export produces reachable locale-correct 404 documents with only the root locale selector", (t) => {
  const cwd = prepare(t);
  invoke(generate, cwd);
  invoke(setHtmlLang, cwd);
  invoke(setHtmlLang, cwd, "--check");
  for (const [file, lang, heading, prefix, primary] of panels) {
    const document = readFileSync(path.join(cwd, "out", file), "utf8");
    const html = document.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gu, "");
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gu)];
    assert.equal(scripts.length, file === "404.html" ? 1 : 0, file);
    if (file === "404.html") assert.ok(html.indexOf("<script>") < html.indexOf("</head>"));
    const langLinks = [...html.matchAll(/<a hrefLang="([^"]+)"[^>]* href="([^"]+)"/gu)].map((m) => [m[1], m[2]]);
    const expected = [["ja", "/404.html"], ["en", "/en/404.html"], ["zh-Hant", "/zh/404.html"]];
    assert.deepEqual(langLinks, [...expected, ...expected], file);
    assert.ok(html.startsWith(`<!doctype html>\n<html lang="${lang}">`), file);
    assert.ok(html.includes(`<h1 id="nf503-title">${heading}</h1>`), file);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, file);
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(html, /<main id="main-content" tabindex="-1"/);
    assert.match(html, /<svg[^>]+class="art"[^>]+aria-hidden="true"[^>]+focusable="false"/);
    assert.match(html, /<header class="shared__header">/);
    assert.match(html, /<footer class="shared__footer">/);
    assert.match(html, /<details class="nf503-menu">/);
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
    const links = actionSlugs.map((slug) => "/" + [prefix, slug].filter(Boolean).join("/"));
    assert.deepEqual([...main.matchAll(/<a\b[^>]* href="([^"]+)"/g)].map((m) => m[1]), links);
    assert.match(main, new RegExp(`<a class="cta" href="${links[0]}"><span>${primary}</span>`));
    assert.match(html, /:focus-visible/);
    assert.doesNotMatch(html.replace(/<script>[\s\S]*?<\/script>/gu, ""), /<script\b|@font-face|@import|http-equiv="refresh"|(?:src|href)="(?:https?:)?\/\/[^"]+\.(?:js|css|woff2?)(?:["?])/i);
    assert.equal([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).join(), sheet);
  }
  const before = panels.map(([file]) => readFileSync(path.join(cwd, "out", file), "utf8"));
  invoke(generate, cwd);
  assert.deepEqual(panels.map(([file]) => readFileSync(path.join(cwd, "out", file), "utf8")), before);
});

test("root selector changes the complete document only for the exact locale segment", (t) => {
  const cwd = prepare(t);
  invoke(generate, cwd);
  const html = readFileSync(path.join(cwd, "out", "404.html"), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/u)?.[1];
  assert.ok(script, "root selector must be an inline script");
  for (const [file, lang] of [["en/404.html", "en"], ["zh/404.html", "zh-Hant"]]) {
    const direct = readFileSync(path.join(cwd, "out", file), "utf8");
    const template = html.match(new RegExp('<template id="nf503-' + lang + '">([\\s\\S]*?)</template>', "u"))?.[1];
    assert.equal(template, direct.match(/<body>([\s\S]*?)<\/body>/u)?.[1]);
  }
  for (const [pathname, expected] of [
    ["/en", "en"], ["/en/", "en"], ["/en/missing", "en"],
    ["/zh", "zh-Hant"], ["/zh/", "zh-Hant"], ["/zh/missing", "zh-Hant"],
    ["/", "ja"], ["/404.html", "ja"], ["/english", "ja"], ["/zhish/example", "ja"], ["/EN/missing", "ja"],
    ["/en%2Fmissing", "ja"], ["/foo/en/missing", "ja"], ["/%3Cscript%3E", "ja"]
  ]) {
    const attributes = new Map();
    const templates = new Map([["nf503-en", {content: "EN"}], ["nf503-zh-Hant", {content: "ZH"}]]);
    const root = { lang: "ja", setAttribute: (key, value) => attributes.set(key, value), removeAttribute: (key) => attributes.delete(key) };
    let callback, rendered = "JA";
    const document = { documentElement: root, title: "original",
      addEventListener: (event, fn) => { assert.equal(event, "DOMContentLoaded"); callback = fn; },
      getElementById: (id) => templates.get(id),
      body: { replaceChildren: (content) => { rendered = content; } },
    };
    runInNewContext(script, { location: { pathname }, document });
    if (expected !== "ja") {
      assert.equal(attributes.get("data-nf503-localizing"), "", pathname);
      assert.equal(rendered, "JA");
      callback();
      assert.match(document.title, expected === "en" ? /Page not found/ : /這條路找不到了/);
    } else assert.equal(callback, undefined, pathname);
    assert.equal(root.lang, expected, pathname);
    assert.equal(rendered, expected === "en" ? "EN" : expected === "zh-Hant" ? "ZH" : "JA");
    assert.equal(attributes.size, 0);
  }
});

test("export declares the document language without changing ordinary page bodies", (t) => {
  const cwd = prepare(t);
  const read = (file) => readFileSync(path.join(cwd, "out", file), "utf8");
  const before = pageLanguageFixtures.map(([file]) => read(file));
  invoke(setHtmlLang, cwd);
  for (const [i, [file, lang]] of pageLanguageFixtures.entries()) {
    assert.equal(read(file), before[i].replace('<html lang="ja">', `<html lang="${lang}">`), file);
  }
  const after = pageLanguageFixtures.map(([file]) => read(file));
  assert.match(invoke(setHtmlLang, cwd).toString(), /changed 0 files/);
  assert.deepEqual(pageLanguageFixtures.map(([file]) => read(file)), after);
  invoke(setHtmlLang, cwd, "--check");
});

test("check mode rejects generic Chinese and the wrong script without writing", (t) => {
  const cwd = prepare(t);
  invoke(setHtmlLang, cwd);
  const fixtures = [["zh.html", "zh"], ["zh/terms/rds.html", "zh-Hans"]];
  const tampered = fixtures.map(([file, lang]) => {
    const target = path.join(cwd, "out", file);
    const html = readFileSync(target, "utf8").replace('lang="zh-Hant"', `lang="${lang}"`);
    writeFileSync(target, html);
    return [target, html];
  });
  assert.throws(() => invoke(setHtmlLang, cwd, "--check"), (error) => {
    assert.equal(error.status, 1);
    const stderr = String(error.stderr);
    assert.match(stderr, /zh\.html: expected <html lang="zh-Hant">/);
    assert.match(stderr, /zh\/terms\/rds\.html: expected <html lang="zh-Hant">/);
    return true;
  });
  for (const [target, html] of tampered) assert.equal(readFileSync(target, "utf8"), html);
});

test("missing exported destinations stop the build before replacing the fallback", (t) => {
  const cwd = prepare(t);
  rmSync(path.join(cwd, "out", "en", "questions.html"));
  assert.throws(() => invoke(generate, cwd), (error) => {
    assert.match(String(error.stderr), /en[\\/]+questions\.html/);
    return true;
  });
  assert.match(readFileSync(path.join(cwd, "out", "404.html"), "utf8"), /Next export fixture/);
});

test("search export accepts zh-Hant and rejects generic, wrong-script and noindex results", (t) => {
  const cwd = prepare(t);
  const gate = path.join(cwd, "src", "i18n", "release-gate.ts");
  mkdirSync(path.dirname(gate), { recursive: true });
  writeFileSync(gate, "export const LOCALIZED_ROUTES_PUBLISHED: boolean = true;\n");

  for (const [locale, prefix] of [["ja", ""], ["en", "/en"], ["zh", "/zh"]]) {
    const index = path.join(cwd, "out", "search-data", locale, "index.json");
    mkdirSync(path.dirname(index), { recursive: true });
    writeFileSync(index, JSON.stringify([{ type: "term", href: `${prefix}/terms/rds`, title: "Example", summary: "Example" }]));
  }

  const verify = path.join(frontend, "scripts", "verify-search-export.mjs");
  const zh = path.join(cwd, "out", "zh", "terms", "rds.html");
  invoke(setHtmlLang, cwd);
  const correct = readFileSync(zh, "utf8");
  assert.match(invoke(verify, cwd).toString(), /\[search-export\] zh: 1 routes/);

  for (const tampered of [
    correct.replace('lang="zh-Hant"', 'lang="zh"'),
    correct.replace('lang="zh-Hant"', 'lang="zh-Hans"'),
    correct.replace("<head>", '<head><meta name="robots" content="noindex">'),
  ]) {
    writeFileSync(zh, tampered);
    assert.throws(() => invoke(verify, cwd), (error) => {
      assert.equal(error.status, 1);
      assert.match(String(error.stderr), /Search result is non-indexable or has the wrong locale: \/zh\/terms\/rds/);
      return true;
    });
  }
});
