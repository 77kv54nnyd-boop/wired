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

const BINARY_EXTENSIONS = /\.(?:png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|otf|eot|mp3|mp4|webm|mov|wasm|bin)$/i;
const FORMAT_CHARACTER = /\p{Cf}/u;

function isInvisibleOrFormatting(cp) {
  const ch = String.fromCodePoint(cp);
  return FORMAT_CHARACTER.test(ch) ||
    cp === 0x034f || // Combining Grapheme Joiner
    cp === 0x115f || cp === 0x1160 || // Hangul fillers
    cp === 0x17b4 || cp === 0x17b5 || // Khmer inherent-vowel controls
    cp === 0x180b || cp === 0x180c || cp === 0x180d || cp === 0x180f ||
    cp === 0x2800 || // Braille Pattern Blank
    cp === 0x3164 || cp === 0xffa0; // Hangul fillers
}

function allowedLine(filePath, line) {
  const expected = ALLOWED_LINES[filePath];
  if (!expected) return false;
  const markerCount = line.split(INVISIBLE_SEPARATOR).length - 1;
  return markerCount === 1 && expected.some((value) =>
    value.replaceAll("<U+2063>", INVISIBLE_SEPARATOR) === line
  );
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
      if (!isInvisibleOrFormatting(cp)) continue;
      if (cp === 0x2063 && permittedMarkerLine) continue;
      findings.push({
        file: filePath,
        line: lineIndex + 1,
        column,
        codePoint: "U+" + cp.toString(16).toUpperCase().padStart(4, "0")
      });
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
    if (BINARY_EXTENSIONS.test(relativePath)) {
      skippedBinary++;
      continue;
    }
    const absolutePath = path.join(root, relativePath);
    const bytes = fs.readFileSync(absolutePath);
    if (bytes.includes(0)) {
      skippedBinary++;
      continue;
    }
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      findings.push({
        file: relativePath,
        line: 1,
        column: 1,
        codePoint: "INVALID_UTF8"
      });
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
      process.stderr.write(`${item.file}:${item.line}:${item.column}: ${item.codePoint}\n`);
    }
    process.stderr.write(`Unicode guard: ${result.findings.length} unapproved finding(s) across ${result.scanned} text files.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`Unicode guard: ${result.scanned} tracked text files scanned; ${result.skippedBinary} binary files skipped; no unapproved invisible/formatting characters found.\n`);
  }
}

module.exports = { isInvisibleOrFormatting, scanText, scanRepository };
