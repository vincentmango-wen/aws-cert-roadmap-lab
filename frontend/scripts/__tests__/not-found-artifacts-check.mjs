import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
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
const destinations = panels.flatMap(([, , , prefix]) =>
  actionSlugs.map((slug) => [prefix, slug + ".html"].filter(Boolean).join("/")),
);
function shellFixture() {
  return `<html lang="ja"><head><link rel="stylesheet" href="${sheet}"/></head><body><div class="shared__siteLayout">
<header class="shared__header"><a href="#main-content">Skip</a><div><a href="/">Brand</a>
<div class="shared__disclosure"><button class="shared__trigger" aria-controls="site-navigation" aria-expanded="false">Menu</button><div id="site-navigation" data-expanded="false"><nav><a href="/">Home</a></nav></div></div></div></header>
<main id="main-content" tabindex="-1" class="flex-1"><div class="page-container">Fixture body</div></main>
<footer class="shared__footer"><a href="https://example.com/">Footer link</a></footer></div></body></html>`;
}

function prepare(t) {
  const cwd = mkdtempSync(path.join(tmpdir(), "not-found-artifacts-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ["404.html", ...homeFixtures, ...destinations, sheet.slice(1)]) {
    const target = path.join(cwd, "out", file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, homeFixtures.includes(file) ? shellFixture() : '<html lang="ja"><head></head><body>Next export fixture</body></html>');
  }
  return cwd;
}

function invoke(script, cwd, ...args) {
  return execFileSync(process.execPath, [script, ...args], { cwd, stdio: "pipe" });
}

test("export produces reachable locale-correct 404 documents without script or remote resources", (t) => {
  const cwd = prepare(t);
  invoke(generate, cwd);
  invoke(setHtmlLang, cwd);
  invoke(setHtmlLang, cwd, "--check");
  for (const [file, lang, heading, prefix, primary] of panels) {
    const html = readFileSync(path.join(cwd, "out", file), "utf8");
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
    assert.doesNotMatch(html, /<script\b|@font-face|@import|http-equiv="refresh"|(?:src|href)="(?:https?:)?\/\/[^"]+\.(?:js|css|woff2?)(?:["?])/i);
    assert.equal([...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]).join(), sheet);
  }
  const before = panels.map(([file]) => readFileSync(path.join(cwd, "out", file), "utf8"));
  invoke(generate, cwd);
  assert.deepEqual(panels.map(([file]) => readFileSync(path.join(cwd, "out", file), "utf8")), before);
  assert.match(readFileSync(path.join(cwd, "out", "zh.html"), "utf8"), /^<html lang="zh">/);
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
