// Builds the public Privacy Policy, Terms of Service and account deletion
// pages in docs/ (served by GitHub Pages) from constants/legal.ts, the same
// text the app shows, so the store links and the in-app pages never differ.
//
//   npm run legal:pages        regenerate docs/
//   npm run legal:check        fail if docs/ is out of date (run by `npm test`)
//
// Needs Node 22.18 or later, which can import the .ts file directly.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ACCOUNT_DELETION, PRIVACY_POLICY, TERMS_OF_SERVICE } from "../constants/legal.ts";

const DOCS = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");

const PAGES = [
  { file: "privacy.html", doc: PRIVACY_POLICY },
  { file: "terms.html", doc: TERMS_OF_SERVICE },
  { file: "delete-account.html", doc: ACCOUNT_DELETION },
];

const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Escapes the text, then turns bare https:// links into anchors.
const inline = (text) =>
  escape(text).replace(/https:\/\/[^\s<]+[^\s<.,;:)]/g, (url) => `<a href="${url}">${url}</a>`);

const STYLE = `
  :root { color-scheme: light dark; --bg: #fafafa; --text: #18181b; --muted: #71717a; --border: #e4e4e7; }
  @media (prefers-color-scheme: dark) { :root { --bg: #0a0a0a; --text: #fafafa; --muted: #a1a1aa; --border: #27272a; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
    font: 16px/1.6 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 48px 20px 64px; }
  nav { font: 13px/1 ui-monospace, "JetBrains Mono", Menlo, monospace; margin-bottom: 40px; }
  nav a { color: var(--muted); margin-right: 16px; text-decoration: none; }
  nav a:hover, nav a[aria-current] { color: var(--text); }
  h1 { font-size: 28px; line-height: 1.2; margin: 0 0 8px; }
  h2 { font-size: 18px; margin: 36px 0 8px; padding-top: 20px; border-top: 1px solid var(--border); }
  .date { color: var(--muted); font-size: 14px; margin: 0 0 24px; }
  a { color: inherit; }
  li { margin: 6px 0; }
`;

const NAV = [
  ["index.html", "devsgram"],
  ["privacy.html", "Privacy"],
  ["terms.html", "Terms"],
  ["delete-account.html", "Delete account"],
];

function layout(file, title, body) {
  const nav = NAV.map(
    ([href, label]) => `<a href="${href}"${href === file ? ' aria-current="page"' : ""}>${label}</a>`,
  ).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<nav>${nav}</nav>
${body}
</main>
</body>
</html>
`;
}

function renderDocument(file, doc) {
  const sections = doc.sections
    .map((section) => {
      const paragraphs = (section.paragraphs ?? []).map((p) => `<p>${inline(p)}</p>`).join("\n");
      const bullets = section.bullets?.length
        ? `<ul>\n${section.bullets.map((b) => `<li>${inline(b)}</li>`).join("\n")}\n</ul>`
        : "";
      return [`<h2>${escape(section.heading)}</h2>`, paragraphs, bullets].filter(Boolean).join("\n");
    })
    .join("\n");
  const body = `<h1>${escape(doc.title)}</h1>
<p class="date">Effective ${escape(doc.effectiveDate)}</p>
<p>${inline(doc.intro)}</p>
${sections}`;
  return layout(file, `${doc.title} · devsgram`, body);
}

function renderIndex() {
  const links = PAGES.map(({ file, doc }) => `<li><a href="${file}">${escape(doc.title)}</a></li>`).join("\n");
  return layout(
    "index.html",
    "devsgram",
    `<h1>devsgram</h1>
<p>A social app for developers.</p>
<ul>
${links}
</ul>`,
  );
}

export function renderAll() {
  return {
    "index.html": renderIndex(),
    ...Object.fromEntries(PAGES.map(({ file, doc }) => [file, renderDocument(file, doc)])),
    // Serve the files as they are (no Jekyll processing on GitHub Pages).
    ".nojekyll": "",
  };
}

async function main() {
  const pages = renderAll();
  if (process.argv.includes("--check")) {
    const stale = [];
    for (const [file, html] of Object.entries(pages)) {
      const current = await readFile(join(DOCS, file), "utf8").catch(() => null);
      if (current !== html) stale.push(file);
    }
    if (stale.length) {
      console.error(`docs/ is out of date with constants/legal.ts (${stale.join(", ")}). Run: npm run legal:pages`);
      process.exit(1);
    }
    return;
  }
  await mkdir(DOCS, { recursive: true });
  for (const [file, html] of Object.entries(pages)) await writeFile(join(DOCS, file), html);
  console.log(`Wrote ${Object.keys(pages).length} files to docs/`);
}

await main();
