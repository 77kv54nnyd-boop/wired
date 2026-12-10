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
const SITE = path.join(ROOT, "site");
// Files of the repo root that are not published (they are not part of the site)
const NOT_PUBLISHED = ["README.md", "SECURITY.md", "LICENSE", "NOTICE.txt", "jsconfig.json", "feed.xml"];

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
  if (/\.html$/.test(name)) out = out.split("../tools/lainRegex.js").join("lainRegex.js");
  if (/^lainQR(Code)?\.js$/.test(name)) out = out.replace(/^\/\/ @ts-nocheck: third-party[^\n]*\n/, "");
  return out;
}

const check = process.argv.includes("--check");
let bad = 0;
for (const [from, name] of pairs()) {
  const want = toRoot(name, fs.readFileSync(from, "utf8"));
  const to = path.join(ROOT, name);
  const have = fs.existsSync(to) ? fs.readFileSync(to, "utf8") : null;
  const site = path.join(SITE, name);
  const siteHave = fs.existsSync(site) ? fs.readFileSync(site, "utf8") : null;
  if (have !== want) {
    bad += 1;
    if (check) console.error("out of date: " + name);
    else { fs.writeFileSync(to, want); console.log("written: " + name); }
  }
  if (siteHave !== want) {
    bad += 1;
    if (check) console.error("out of date in site/: " + name);
    else { fs.mkdirSync(SITE, { recursive: true }); fs.writeFileSync(site, want); console.log("written: site/" + name); }
  }
}
// Files that are not made from src/ are copied from the root to site/ unchanged
for (const f of fs.readdirSync(ROOT)) {
  const from = path.join(ROOT, f);
  if (!fs.statSync(from).isFile() || NOT_PUBLISHED.includes(f) || f.startsWith(".") || fs.existsSync(path.join(SRC, f))) continue;
  const to = path.join(SITE, f);
  const same = fs.existsSync(to) && fs.readFileSync(to).equals(fs.readFileSync(from));
  if (same) continue;
  bad += 1;
  if (check) console.error("out of date in site/: " + f);
  else { fs.mkdirSync(SITE, { recursive: true }); fs.copyFileSync(from, to); console.log("copied: site/" + f); }
}
// A root page must never point at a path outside the repo
for (const f of fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))) {
  if (fs.readFileSync(path.join(ROOT, f), "utf8").includes("../")) {
    bad += 1;
    console.error("root page uses a ../ path: " + f);
  }
}
if (check && bad) {
  console.error(bad + " problem(s). Run: node tools/syncRoot.js");
  process.exit(1);
}
console.log(check ? "root copies are up to date" : "done (" + bad + " file(s) written or fixed)");
