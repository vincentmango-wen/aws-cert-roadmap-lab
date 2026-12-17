import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { recoveryCopy, recoveryDestinations, renderRecoveryPanel } from "../src/components/not-found/recovery.mjs";

const outDir = path.resolve("out");
const locales = [
  { locale: "ja", home: "index.html", output: "404.html" },
  { locale: "en", home: "en.html", output: "en/404.html" },
  { locale: "zh", home: "zh.html", output: "zh/404.html" },
];

async function requireExport(relativePath) {
  const file = await stat(path.join(outDir, relativePath), { throwIfNoEntry: false });
  if (!file?.isFile()) {
    throw new Error(`Expected static export: out/${relativePath}`);
  }
}

function requireMatch(value, pattern, label) {
  const match = value.match(pattern);
  if (!match) throw new Error(`Expected generated site shell: ${label}`);
  return match;
}

function staticHeader(header) {
  const button = requireMatch(header, /<button\b[^>]*aria-controls="site-navigation"[^>]*>[\s\S]*?<\/button>/, "navigation trigger");
  const panel = requireMatch(header, /<div\b[^>]*id="site-navigation"[^>]*>[\s\S]*<\/div>(?=<\/div><\/div>\s*<\/header>$)/, "navigation panel");

  // Reuse the responsive site markup and styles; make the menu operable without hydration.
  const summary = button[0].replace(/^<button\b/, "<summary")
    .replace(/ (?:type|aria-controls|aria-expanded)="[^"]*"/gu, "")
    .replace(/<\/button>$/, "</summary>");
  const content = panel[0].replace(/ id="site-navigation"/u, "").replace(/ data-expanded="[^"]*"/u, "")
    // The Home link is current in the source document, not on an error page.
    .replace(/(<a\b[^>]*__primaryLink[^>]*?) aria-current="page"/u,
      (_, link) => link.replace("bg-slate-900 text-white focus-visible:outline-white",
        "text-slate-700 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-slate-900"));
  const desktop = content.replace(/^<div\b([^>]*) class="/u, '<div$1 class="nf503-static-desktop ');
  return header.replace(button[0] + panel[0],
    () => `<details class="nf503-menu">${summary}${content}</details>${desktop}`);
}

async function readShell(home) {
  // Restrict extraction to this build's exported homes; never include viewer input or hydration.
  await requireExport(home);
  const html = await readFile(path.join(outDir, home), "utf8");
  const links = [...new Set([...html.matchAll(/<link rel="stylesheet" href="(\/_next\/static\/[\w~./-]+\.css)"[^>]*>/gu)].map((match) => match[1]))];
  if (!links.length) throw new Error(`Expected same-origin stylesheet links in ${home}`);
  for (const href of links) await requireExport(href.slice(1));
  const wrapper = requireMatch(html, /<div\b[^>]*class="[^"]*__siteLayout[^"]*"[^>]*>/u, "layout wrapper")[0];
  const header = requireMatch(html, /<header\b[^>]*__header[^>]*>[\s\S]*?<\/header>/u, "header")[0];
  const footer = requireMatch(html, /<footer\b[^>]*>[\s\S]*?<\/footer>(?=<\/div>)/u, "footer")[0];
  const main = requireMatch(html, /<main\b[^>]*id="main-content"[^>]*>\s*<div\b[^>]*>/u, "main")[0];
  const frame = wrapper + header + footer + main;
  if (/<(?:script|iframe|link|style)\b|\son[a-z]+\s*=|\ssrc="(?:https?:)?\/\//iu.test(frame)) {
    throw new Error(`Unexpected resource or behavior in generated site shell: ${home}`);
  }
  return { links, wrapper, header: staticHeader(header), footer, main };
}

const css = await readFile(new URL("../src/components/not-found/recovery.css", import.meta.url), "utf8");
const menuCss = `
.nf503-menu summary { list-style: none; cursor: pointer; }
.nf503-menu summary::-webkit-details-marker { display: none; }
.nf503-menu[open] > div { position: absolute; right: 0; top: 100%; }
.nf503-static-desktop { display: none !important; }
@media (min-width: 1200px) and (min-height: 320px) {
  .nf503-menu { display: none; }
  .nf503-static-desktop { display: flex !important; }
}
`;

await requireExport("404.html"); // Do not write outside a successful Next export.
const documents = [];
for (const { locale, home, output } of locales) {
  for (const href of recoveryDestinations(locale)) await requireExport(href.slice(1) + ".html");
  const { links, wrapper, header, footer, main } = await readShell(home);
  const { lang, title } = recoveryCopy[locale];
  const sheets = links.map((href) => `<link rel="stylesheet" href="${href}">`).join("");
  const doc = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${title} | AWS Cert Roadmap Lab</title>
${sheets}<style>${css}${menuCss}</style></head>
<body>${wrapper}${header}${main}${renderRecoveryPanel(locale)}</div></main>${footer}</div></body></html>
`;
  documents.push({ output, doc });
}
for (const { output, doc } of documents) {
  await writeFile(path.join(outDir, output), doc, "utf8");
}
