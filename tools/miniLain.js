/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// miniLain: makes the JavaScript and HTML files smaller.
//   JavaScript phase 1 removes comments, indentation and blank lines.
//   JavaScript phase 2 (--rename) shortens the names of variables and functions inside functions.
//           Names at the top level of a file are kept, because other scripts can use them.
//   HTML (input ends in .html) removes comments and collapses runs of whitespace to one space.
//           The content of script, style, pre and textarea elements is kept unchanged.
// JavaScript is parsed with the TypeScript package, so strings, regular expressions and template text are never changed.
// A license block comment at the top of a file is kept. Strict mode is kept exactly as the file had it.
// Usage: node tools/miniLain.js [--rename] src/input.js output.js
//        node tools/miniLain.js src/input.html output.html
// TS_PATH = folder of the typescript package (for example node_modules/typescript).
const fs = require("fs");
const ts = require(process.env.TS_PATH);

const args = process.argv.slice(2);
const doRename = args.includes("--rename");
const [input, output] = args.filter((a) => a !== "--rename");

if (input.endsWith(".css")) {
  // CSS: removes comments and whitespace around punctuation. Text inside quotes is kept unchanged.
  const css = fs.readFileSync(input, "utf8");
  const kept = [];
  const hold = (m) => { kept.push(m); return "\u0000" + (kept.length - 1) + "\u0000"; };
  let c = css.replace(/\/\*[\s\S]*?\*\//g, "");
  c = c.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, hold);
  c = c.replace(/\s+/g, " ");
  c = c.replace(/\s*([{};,>])\s*/g, "$1");
  c = c.replace(/:\s+/g, ":"); // a space before : is kept, because "a :hover" is a different selector
  c = c.replace(/;}/g, "}").trim();
  c = c.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
  fs.writeFileSync(output, c + "\n");
  console.log(input + ": " + css.length + " -> " + fs.statSync(output).size + " bytes");
  process.exit(0);
}

if (input.endsWith(".html")) {
  const html = fs.readFileSync(input, "utf8");
  const keep = [];
  const hold = (m) => { keep.push(m); return "\u0000" + (keep.length - 1) + "\u0000"; };
  let t = html;
  let prev;
  do {
    prev = t;
    t = t.replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
  } while (t !== prev);
  t = t.replace(/<(script|style|pre|textarea)\b[\s\S]*?<\/\1\s*>/gi, hold);
  t = t.replace(/\s+/g, " ").trim();
  t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[Number(i)]);
  fs.writeFileSync(output, t + "\n");
  console.log(input + ": " + html.length + " -> " + fs.statSync(output).size + " bytes");
  process.exit(0);
}
const original = fs.readFileSync(input, "utf8");
let src = original;

// Phase 2: rename local names with the language service, so every use is renamed too
function renameLocals(text) {
  const file = "input.js";
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.ESNext, true);
  const taken = new Set();
  (function collectNames(n) {
    if (ts.isIdentifier(n)) taken.add(n.text);
    ts.forEachChild(n, collectNames);
  })(sf);
  const reserved = new Set(["do", "if", "in", "arguments", "eval"]);
  const keptNames = new Set(["exports", "module", "require", "define"]);
  const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$";
  function* candidates() {
    for (const c of letters) yield c;
    for (const a of letters) for (const b of letters) yield a + b;
  }
  const gen = candidates();
  function nextName() {
    for (;;) {
      const name = /** @type {string} */ (gen.next().value);
      if (!taken.has(name) && !reserved.has(name)) { taken.add(name); return name; }
    }
  }
  // Find declarations inside a function (not at the top level of the file)
  const locals = [];
  (function walk(n) {
    let inside = false;
    for (let p = n.parent; p; p = p.parent) {
      if (ts.isFunctionLike(p)) { inside = true; break; }
    }
    if (inside) {
      if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) && ts.isIdentifier(n.name)) locals.push(n.name);
      if (ts.isFunctionDeclaration(n) && n.name) locals.push(n.name);
    }
    ts.forEachChild(n, walk);
  })(sf);
  if (locals.length === 0) return text;

  const host = {
    getScriptFileNames: () => [file],
    getScriptVersion: () => "1",
    getScriptSnapshot: (name) => (name === file ? ts.ScriptSnapshot.fromString(text) : undefined),
    getCurrentDirectory: () => "/",
    getCompilationSettings: () => ({ allowJs: true, noLib: true, target: ts.ScriptTarget.ESNext }),
    getDefaultLibFileName: () => "lib.d.ts",
    fileExists: (name) => name === file,
    readFile: (name) => (name === file ? text : undefined),
    readDirectory: () => [],
    directoryExists: () => true,
    getDirectories: () => [],
  };
  const service = ts.createLanguageService(host, ts.createDocumentRegistry());
  const edits = [];
  const covered = new Set(); // start positions already renamed (one symbol = one group of places)
  for (const id of locals) {
    // Module names are kept: the TypeScript parser treats exports, module and require as module-level names
    if (reserved.has(id.text) || keptNames.has(id.text)) continue;
    const found = (service.findRenameLocations(file, id.getStart(sf), false, false, { providePrefixAndSuffixTextForRename: true }) || [])
      .filter((loc) => loc.fileName === file);
    if (found.length === 0) continue;
    // A symbol that was already renamed through another declaration is skipped as a whole
    if (found.some((loc) => covered.has(loc.textSpan.start))) continue;
    const newName = nextName();
    for (const loc of found) {
      const prefix = loc.prefixText || "";
      const suffix = loc.suffixText || "";
      edits.push({ start: loc.textSpan.start, end: loc.textSpan.start + loc.textSpan.length, text: prefix + newName + suffix });
      covered.add(loc.textSpan.start);
    }
  }
  edits.sort((a, b) => b.start - a.start);
  let out = text;
  let last = Infinity;
  for (const e of edits) {
    if (e.end > last) throw new Error("miniLain: overlapping rename, file left unchanged");
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    last = e.start;
  }
  return out;
}

if (doRename) {
  src = renameLocals(src);
  // Check the renamed code still parses the same way
  const check = ts.createSourceFile("check.js", src, ts.ScriptTarget.ESNext, true);
  if (check.parseDiagnostics && check.parseDiagnostics.length) throw new Error("miniLain: rename broke the syntax of " + input);
}

const result = ts.transpileModule(src, {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true, sourceMap: false, allowJs: true },
  fileName: input,
  reportDiagnostics: true,
});
if (result.diagnostics && result.diagnostics.length) {
  const msg = result.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")).join("; ");
  console.error("miniLain: " + input + ": " + msg);
  process.exit(1);
}
let body = result.outputText;
// The parser adds "use strict" at the top, so remove it unless the file starts with it itself
const bare = original.replace(/^(\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/))*/, "");
if (!/^\s*["']use strict["'];?/.test(bare)) body = body.replace(/^\s*"use strict";\s*\n?/, "");
let header = "";
const lic = /^\s*\/\*[\s\S]*?\*\//.exec(original);
if (lic && /License/.test(lic[0])) header = lic[0].trim() + "\n";
const lines = body.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
fs.writeFileSync(output, header + lines.join("\n") + "\n");
console.log(input + ": " + original.length + " -> " + fs.statSync(output).size + " bytes" + (doRename ? " (renamed)" : ""));
