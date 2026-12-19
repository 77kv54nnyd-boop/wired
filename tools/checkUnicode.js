#!/usr/bin/env node
"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const INVISIBLE_SEPARATOR = String.fromCodePoint(0x2063);
const ALLOWED_LINES = Object.freeze({
  "lainRecovery.js": ['  const DB_MARK = "<U+2063>db1:";'],
  "src/lainRecovery.js": ['  const DB_MARK = "<U+2063>db1:";'],
  "stats.js": ['  const DB_MARK = "<U+2063>db1:"; // the mark of a post text sealed in the database (same as wired.js)'],
  "src/stats.js": ['  const DB_MARK = "<U+2063>db1:"; // the mark of a post text sealed in the database (same as wired.js)'],
  "tests/lainRecovery.test.js": [
    '  assert.equal(DB_MARK, "<U+2063>db1:");',
    '  assert.equal(isDbSealed("<U+2063>db1:payload"), true);',
    '  for (const value of ["", "plain text", "db1:payload", null, undefined, 0, {}, new String("<U+2063>db1:payload")]) {'
  ],
  "LainBoard/AI-HANDOVER.md": [
    '- **2026-12-19 — Database-sealed marker helper extraction (OpenAI assistant):** Extracts the pure `isDbSealed()` marker check into `src/lainRecovery.js`, preserving the exact `<U+2063>db1:` marker and string-only behavior. Adds Node coverage for marked, unmarked, empty, and non-string values; integrates the recovery test suite into both required PR jobs. Updates the recovery module cache reference and app patch version. Root copies are generated from `src/`; target is `development`, with `main` and production unchanged.'
  ],
  "LainBoard/architecture.md": [
    '- `isDbSealed()` lives in `src/lainRecovery.js` and checks the existing `<U+2063>db1:` prefix on string values. Encryption, decryption, and storage operations remain in `wired.js`.'
  ]
});

const BINARY_EXTENSIONS = /\.(?:png|jpe?g|gif|webp|avif|heic|ico|icns|bmp|tiff?|pdf|zip|gz|br|7z|rar|tar|woff2?|ttf|otf|eot|mp3|m4a|aac|flac|ogg|mp4|m4v|webm|mov|avi|mpeg?|wasm|bin|sqlite3?|db)$/i;
const FORMAT_CHARACTER = /\p{Cf}/u;
const DEFAULT_IGNORABLE = /\p{Default_Ignorable_Code_Point}/u;

// Preserve the conventional text/emoji presentation selectors; reject all other
// Default_Ignorable_Code_Point characters, including supplementary selectors.
function isInvisibleOrFormatting(cp) {
  if (cp === 0xfe0e || cp === 0xfe0f) return false;
  const ch = String.fromCodePoint(cp);
  return cp === 0x2800 || // Braille Pattern Blank is not Default_Ignorable in all Unicode versions
    FORMAT_CHARACTER.test(ch) || DEFAULT_IGNORABLE.test(ch);
}

function allowedLine(filePath, line) {
  const expected = ALLOWED_LINES[filePath];
  if (!expected) return false;
  const markerCount = line.split(INVISIBLE_SEPARATOR).length - 1;
  return markerCount === 1 && expected.some((value) =>
    value.replaceAll("<U+2063>", INVISIBLE_SEPARATOR) === line
  );
}

function finding(file, line, column, codePoint) {
  return { file, line, column, codePoint };
}

function scanText(text, filePath = "<input>") {
  const findings = [];
  const lines = text.split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex].replace(/\r$/, "");
    const permittedMarkerLine = allowedLine(filePath, line);
    let column = 0;
    for (const ch of line) {
      column++;
      const cp = ch.codePointAt(0);
      if (cp === 0) {
        findings.push(finding(filePath, lineIndex + 1, column, "NUL_BYTE"));
        continue;
      }
      if (!isInvisibleOrFormatting(cp)) continue;
      if (cp === 0x2063 && permittedMarkerLine) continue;
      findings.push(finding(
        filePath, lineIndex + 1, column,
        "U+" + cp.toString(16).toUpperCase().padStart(4, "0")
      ));
    }
  }
  return findings;
}

function scanFilename(relativePath) {
  const findings = [];
  let column = 0;
  for (const ch of relativePath) {
    column++;
    const cp = ch.codePointAt(0);
    if (isInvisibleOrFormatting(cp)) {
      findings.push(finding(
        relativePath, 0, column,
        "U+" + cp.toString(16).toUpperCase().padStart(4, "0")
      ));
    }
  }
  return findings;
}

function scanRepository(root = process.cwd()) {
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0").filter(Boolean);
  const findings = [];
  let scanned = 0;
  let skippedBinary = 0;

  for (const relativePath of tracked) {
    findings.push(...scanFilename(relativePath));
    const absolutePath = path.join(root, relativePath);
    const stat = fs.lstatSync(absolutePath);
    if (stat.isSymbolicLink()) {
      // Scan the stored link target itself; never follow it (it may be dangling).
      // The symlink's own extension must not suppress inspection of its target.
      const target = fs.readlinkSync(absolutePath);
      scanned++;
      findings.push(...scanText(target, relativePath + " (symlink target)"));
      continue;
    }
    if (!stat.isFile()) continue;
    if (BINARY_EXTENSIONS.test(relativePath)) {
      skippedBinary++;
      continue;
    }
    const bytes = fs.readFileSync(absolutePath);
    let content;
    try {
      // ignoreBOM:true preserves U+FEFF in the decoded string so it is rejected.
      content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      findings.push(finding(relativePath, 1, 1, "INVALID_UTF8"));
      continue;
    }
    scanned++;
    findings.push(...scanText(content, relativePath.split(path.sep).join("/")));
  }
  return { scanned, skippedBinary, findings };
}

if (require.main === module) {
  const result = scanRepository();
  if (result.findings.length) {
    for (const item of result.findings) {
      const location = item.line === 0
        ? `filename:column ${item.column}`
        : `${item.line}:${item.column}`;
      process.stderr.write(`${JSON.stringify(item.file)}:${location}: ${item.codePoint}\n`);
    }
    process.stderr.write(`Unicode guard: ${result.findings.length} unapproved finding(s) across ${result.scanned} text files.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`Unicode guard: ${result.scanned} tracked text files scanned; ${result.skippedBinary} known binary files skipped; no unapproved invisible/formatting characters found.\n`);
  }
}

module.exports = { isInvisibleOrFormatting, scanText, scanFilename, scanRepository };
