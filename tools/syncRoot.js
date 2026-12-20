// Makes the published copies in the repository root from the source files in src/.
// GitHub Pages serves the root; src/ is the only place to edit.
//   node tools/syncRoot.js          writes the root copies
//   node tools/syncRoot.js --check  exits with 1 if a root copy is out of date or a root page has a ../ path
// Only two changes are made on the way: the root page loads lainRegex.js from its own folder
// (the ../tools/ path only works inside the repo, not on GitHub Pages under /wired/), and the QR
// library copies leave out the src-only @ts-nocheck comment.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");

// Source file name -> root file name, for every file published from src/ and tools/
function pairs() {
  const list = fs.readdirSync(SRC)
    .filter((f) => /\.(html|js|mjs|css)$/.test(f) && f !== "globals.d.ts")
    .map((f) => [path.join(SRC, f), f]);
  list.push([path.join(ROOT, "tools", "lainRegex.js"), "lainRegex.js"]);
  return list;
}

// The change made for the root copy of one file
function toRoot(name, text) {
  let out = text;
  if (/\.html$/.test(name)) {
    out = out.split("../tools/lainRegex.js").join("lainRegex.js");
    // Published root pages live one directory above src/, so all local ../ references become root-relative.
    out = out.split("../").join("");
  }
  if (/^lainQR(Code)?\.js$/.test(name)) out = out.replace(/^\/\/ @ts-nocheck: third-party[^\n]*\n/, "");
  return out;
}

const check = process.argv.includes("--check");
let bad = 0;
for (const [from, name] of pairs()) {
  const want = toRoot(name, fs.readFileSync(from, "utf8"));
  const to = path.join(ROOT, name);
  const have = fs.existsSync(to) ? fs.readFileSync(to, "utf8") : null;
  if (have === want) continue;
  bad += 1;
  if (check) {
    console.error("out of date: " + name);
  } else {
    fs.writeFileSync(to, want);
    console.log("written: " + name);
  }
}
// Check actual local resource references in published root pages. Do not reject
// harmless "../" text in prose, scripts, or examples; only URL-bearing attributes
// and CSS url() references can cause a page to request a path outside the site root.
function hasParentResourcePath(html) {
  const refs = [];
  const attr = /\\b(?:src|href|poster|action|data)\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))/gi;
  const cssUrl = /url\\(\\s*["']?([^)"']+)["']?\\s*\\)/gi;
  for (const re of [attr, cssUrl]) {
    let match;
    while ((match = re.exec(html))) refs.push(match[1] || match[2] || match[3] || "");
  }
  return refs.some((value) => /^\\s*(?:\\.\\.\\/)+/.test(value));
}
for (const f of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))) {
  if (hasParentResourcePath(fs.readFileSync(path.join(ROOT, f), "utf8"))) {
    bad += 1;
    console.error("root page has a parent-relative resource path: " + f);
  }
}
if (check && bad) {
  console.error(bad + " problem(s). Run: node tools/syncRoot.js");
  process.exit(1);
}
console.log(check ? "root copies are up to date" : "done (" + bad + " file(s) written or fixed)");
