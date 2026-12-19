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

const BINARY_EXTENSIONS = /\.(?:png|jpe?g|gif|webp|avif|heic|ico|icns|bmp|tiff?|pdf|zip|gz|7z|rar|tar|woff2?|ttf|otf|mp3|m4a|aac|flac|ogg|mp4|m4v|webm|mov|avi|mpeg?|wasm|sqlite3?)$/i;
const FORMAT_CHARACTER = /\p{Cf}/u;
const DEFAULT_IGNORABLE = /\p{Default_Ignorable_Code_Point}/u;
const CONTROL_CHARACTER = /\p{Cc}/u;
// Generated PDF.js embeds compact font/CMap byte strings; still scan it for invisible Unicode.
const CONTROL_CHARACTER_EXEMPT_FILES = new Set(["lainpdf.worker.mjs"]);

function isInvisibleOrFormatting(cp) {
  if (cp === 0xfe0e || cp === 0xfe0f) return false;
  const ch = String.fromCodePoint(cp);
  return cp === 0x2800 || FORMAT_CHARACTER.test(ch) || DEFAULT_IGNORABLE.test(ch);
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

function codePointLabel(cp) {
  return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
}

function scanText(text, filePath = "<input>", options = {}) {
  const findings = [];
  const checkControls = options.checkControls !== false && !CONTROL_CHARACTER_EXEMPT_FILES.has(filePath);
  const lines = text.split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    // Strip CR only when this split line was actually terminated by LF.
    // A final lone CR (without a following LF) remains visible to the control check.
    const line = lineIndex < lines.length - 1 ? lines[lineIndex].replace(/\r$/, "") : lines[lineIndex];
    const permittedMarkerLine = allowedLine(filePath, line);
    let column = 0;
    for (const ch of line) {
      column++;
      const cp = ch.codePointAt(0);
      if (cp === 0 && options.checkNul !== false) {
        findings.push(finding(filePath, lineIndex + 1, column, "NUL_BYTE"));
        continue;
      }
      // Tabs are permitted. Other C0/C1 controls are rejected.
      if (checkControls && cp !== 0x09 && CONTROL_CHARACTER.test(ch)) {
        findings.push(finding(filePath, lineIndex + 1, column, codePointLabel(cp)));
        continue;
      }
      if (!isInvisibleOrFormatting(cp)) continue;
      if (cp === 0x2063 && permittedMarkerLine) continue;
      findings.push(finding(filePath, lineIndex + 1, column, codePointLabel(cp)));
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
    if ((cp !== 0x09 && CONTROL_CHARACTER.test(ch)) || isInvisibleOrFormatting(cp)) {
      findings.push(finding(relativePath, 0, column, codePointLabel(cp)));
    }
  }
  return findings;
}

function hasPrefix(bytes, prefix) {
  return bytes.length >= prefix.length && prefix.every((value, index) => bytes[index] === value);
}

function hasAscii(bytes, offset, value) {
  return bytes.length >= offset + value.length &&
    bytes.subarray(offset, offset + value.length).toString("ascii") === value;
}

function isWellFormedPng(bytes) {
  if (!hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return false;
  let offset = 8;
  let sawHeader = false;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > bytes.length) return false;
    if (!sawHeader) {
      if (type !== "IHDR" || length !== 13) return false;
      sawHeader = true;
    }
    offset = end;
    if (type === "IEND") return sawHeader && length === 0 && offset === bytes.length;
  }
  return false;
}

function binaryTextRanges(bytes, extension) {
  const ranges = [];
  const add = (start, end) => { if (end > start && end <= bytes.length) ranges.push([start, end]); };
  if (extension === ".jpg" || extension === ".jpeg") {
    if (!hasPrefix(bytes, [0xff, 0xd8])) return ranges;
    let offset = 2;
    while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;
      const length = bytes.readUInt16BE(offset);
      if (length < 2 || offset + length > bytes.length) break;
      if (marker === 0xfe) add(offset + 2, offset + length);
      if (marker === 0xe1) {
        const payload = bytes.subarray(offset + 2, offset + length);
        const xmp = Buffer.from("http://ns.adobe.com/xap/1.0/\0");
        if (payload.subarray(0, xmp.length).equals(xmp)) add(offset + 2 + xmp.length, offset + length);
      }
      offset += length;
    }
  } else if (extension === ".gif") {
    if (!(hasAscii(bytes, 0, "GIF87a") || hasAscii(bytes, 0, "GIF89a")) || bytes.length < 13) return ranges;
    let offset = 13;
    const packed = bytes[10];
    if (packed & 0x80) offset += 3 * (1 << ((packed & 7) + 1));
    while (offset < bytes.length) {
      const introducer = bytes[offset++];
      if (introducer === 0x3b) break;
      if (introducer === 0x2c) {
        if (offset + 9 > bytes.length) break;
        const flags = bytes[offset + 8];
        offset += 9;
        if (flags & 0x80) offset += 3 * (1 << ((flags & 7) + 1));
        if (offset >= bytes.length) break;
        offset++;
        while (offset < bytes.length) { const n = bytes[offset++]; if (!n) break; offset += n; }
      } else if (introducer === 0x21) {
        if (offset >= bytes.length) break;
        const label = bytes[offset++];
        if (label === 0xfe) {
          while (offset < bytes.length) {
            const n = bytes[offset++];
            if (!n) break;
            add(offset, offset + n);
            offset += n;
          }
        } else {
          if (label === 0x01) offset += 12;
          if (label === 0xff) offset += 12;
          while (offset < bytes.length) { const n = bytes[offset++]; if (!n) break; offset += n; }
        }
      } else break;
    }
  } else if (extension === ".png") {
    if (!hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return ranges;
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset);
      const type = bytes.toString("ascii", offset + 4, offset + 8);
      const end = offset + 12 + length;
      if (end > bytes.length) break;
      if (type === "tEXt" && length > 0) {
        const zero = bytes.indexOf(0, offset + 8);
        if (zero >= 0 && zero < offset + 8 + length) add(zero + 1, offset + 8 + length);
      } else if (type === "iTXt" && length > 0) {
        const dataStart = offset + 8;
        const keywordEnd = bytes.indexOf(0, dataStart);
        if (keywordEnd >= dataStart && keywordEnd < offset + 8 + length) {
          let p = keywordEnd + 3;
          const languageEnd = bytes.indexOf(0, p);
          if (languageEnd >= p && languageEnd < offset + 8 + length) {
            p = languageEnd + 1;
            const translatedEnd = bytes.indexOf(0, p);
            if (translatedEnd >= p && translatedEnd < offset + 8 + length) add(translatedEnd + 1, offset + 8 + length);
          }
        }
      }
      offset = end;
      if (type === "IEND") break;
    }
  } else if (extension === ".pdf") {
    // Compressed PDF streams may contain arbitrary raster/font bytes. Scan PDF
    // syntax and literal metadata outside stream bodies, not arbitrary streams.
    const marker = Buffer.from("stream");
    let cursor = 0;
    while (cursor < bytes.length) {
      const start = bytes.indexOf(marker, cursor);
      if (start < 0) { add(cursor, bytes.length); break; }
      add(cursor, start);
      let bodyStart = start + marker.length;
      if (bytes[bodyStart] === 0x0d && bytes[bodyStart + 1] === 0x0a) bodyStart += 2;
      else if (bytes[bodyStart] === 0x0a || bytes[bodyStart] === 0x0d) bodyStart++;
      const end = bytes.indexOf(Buffer.from("endstream"), bodyStart);
      if (end < 0) break;
      cursor = end + 9;
    }
  } else if (extension === ".zip") {
    // Entry names are explicit text fields; compressed member data is not text.
    let offset = 0;
    while (offset + 30 <= bytes.length) {
      if (bytes.readUInt32LE(offset) !== 0x04034b50) {
        const next = bytes.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), offset + 1);
        if (next < 0) break;
        offset = next;
        continue;
      }
      const nameLength = bytes.readUInt16LE(offset + 26);
      const extraLength = bytes.readUInt16LE(offset + 28);
      if (offset + 30 + nameLength + extraLength > bytes.length) break;
      add(offset + 30, offset + 30 + nameLength);
      const flags = bytes.readUInt16LE(offset + 6);
      const method = bytes.readUInt16LE(offset + 8);
      const compressedSize = bytes.readUInt32LE(offset + 18);
      offset += 30 + nameLength + extraLength;
      if (flags & 8 || method !== 0) break;
      offset += compressedSize;
    }
  }
  return ranges;
}

/** Inspect valid UTF-8 only inside format-defined text/metadata regions. */

function scanBinaryUnicode(bytes, filePath, extension) {
  const findings = [];
  const ranges = binaryTextRanges(bytes, extension);
  for (const [rangeStart, rangeEnd] of ranges) {
  for (let offset = rangeStart; offset < rangeEnd;) {
    const first = bytes[offset];
    let length = 0;
    let cp = 0;
    if (first >= 0xc2 && first <= 0xdf) { length = 2; cp = first & 0x1f; }
    else if (first >= 0xe0 && first <= 0xef) { length = 3; cp = first & 0x0f; }
    else if (first >= 0xf0 && first <= 0xf4) { length = 4; cp = first & 0x07; }
    else { offset++; continue; }
    if (offset + length > bytes.length) { offset++; continue; }
    let valid = true;
    for (let index = 1; index < length; index++) {
      const next = bytes[offset + index];
      if ((next & 0xc0) !== 0x80) { valid = false; break; }
      cp = (cp << 6) | (next & 0x3f);
    }
    const minimum = length === 2 ? 0x80 : length === 3 ? 0x800 : 0x10000;
    if (!valid || cp < minimum || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
      offset++;
      continue;
    }
    // Any strictly valid UTF-8 encoding of a prohibited code point is
    // reportable, regardless of adjacent bytes. Binary payloads need not
    // contain printable text around an embedded Unicode sequence.
    if (isInvisibleOrFormatting(cp)) {
      findings.push(finding(filePath, 1, offset + 1, codePointLabel(cp)));
    }
    offset += length;
  }
  }
  return findings;
}

// Extensions are only hints. Skip a file only when its bytes also match a
// recognized format signature; a text file renamed to image.png is still scanned.
function isKnownBinaryFile(relativePath, bytes) {
  if (!BINARY_EXTENSIONS.test(relativePath)) return false;
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === ".png") return isWellFormedPng(bytes);
  if (ext === ".jpg" || ext === ".jpeg") return hasPrefix(bytes, [0xff, 0xd8, 0xff]) && bytes.length >= 4 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  if (ext === ".gif") return (hasAscii(bytes, 0, "GIF87a") || hasAscii(bytes, 0, "GIF89a")) && bytes.length >= 14 && bytes[bytes.length - 1] === 0x3b;
  if (ext === ".webp") return hasAscii(bytes, 0, "RIFF") && hasAscii(bytes, 8, "WEBP");
  if ([".avif", ".heic"].includes(ext)) return hasAscii(bytes, 4, "ftyp");
  if (ext === ".ico") return hasPrefix(bytes, [0x00, 0x00, 0x01, 0x00]);
  if (ext === ".icns") return hasAscii(bytes, 0, "icns");
  if (ext === ".bmp") return hasAscii(bytes, 0, "BM");
  if (ext === ".tif" || ext === ".tiff") {
    return hasPrefix(bytes, [0x49, 0x49, 0x2a, 0x00]) || hasPrefix(bytes, [0x4d, 0x4d, 0x00, 0x2a]);
  }
  if (ext === ".pdf") return hasAscii(bytes, 0, "%PDF-");
  if (ext === ".zip") return hasPrefix(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    hasPrefix(bytes, [0x50, 0x4b, 0x05, 0x06]) || hasPrefix(bytes, [0x50, 0x4b, 0x07, 0x08]);
  if (ext === ".gz") return hasPrefix(bytes, [0x1f, 0x8b]);
  if (ext === ".7z") return hasPrefix(bytes, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]);
  if (ext === ".rar") return hasPrefix(bytes, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]);
  if (ext === ".tar") return hasAscii(bytes, 257, "ustar");
  if (ext === ".woff") return hasAscii(bytes, 0, "wOFF");
  if (ext === ".woff2") return hasAscii(bytes, 0, "wOF2");
  if (ext === ".ttf") return hasPrefix(bytes, [0x00, 0x01, 0x00, 0x00]);
  if (ext === ".otf") return hasAscii(bytes, 0, "OTTO");
  if (ext === ".mp3") return hasAscii(bytes, 0, "ID3") || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (ext === ".m4a" || ext === ".mp4" || ext === ".m4v" || ext === ".mov") return hasAscii(bytes, 4, "ftyp");
  if (ext === ".aac") return bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
  if (ext === ".flac") return hasAscii(bytes, 0, "fLaC");
  if (ext === ".ogg") return hasAscii(bytes, 0, "OggS");
  if (ext === ".webm" || ext === ".mkv") return hasPrefix(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
  if (ext === ".avi") return hasAscii(bytes, 0, "RIFF") && hasAscii(bytes, 8, "AVI ");
  if (ext === ".mpg" || ext === ".mpeg") return hasPrefix(bytes, [0x00, 0x00, 0x01, 0xba]) || hasPrefix(bytes, [0x00, 0x00, 0x01, 0xb3]);
  if (ext === ".wasm") return hasPrefix(bytes, [0x00, 0x61, 0x73, 0x6d]);
  if (ext === ".sqlite" || ext === ".sqlite3") return hasAscii(bytes, 0, "SQLite format 3\u0000");
  return false;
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
      const target = fs.readlinkSync(absolutePath);
      scanned++;
      findings.push(...scanText(target, relativePath + " (symlink target)"));
      continue;
    }
    if (!stat.isFile()) continue;
    const bytes = fs.readFileSync(absolutePath);
    if (isKnownBinaryFile(relativePath, bytes)) {
      skippedBinary++;
      // Inspect valid UTF-8 Unicode sequences without decoding arbitrary binary data.
      findings.push(...scanBinaryUnicode(bytes, relativePath.split(path.sep).join("/"), path.extname(relativePath).toLowerCase()));
      continue;
    }
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      // Inspect decodable UTF-8 runs in malformed binary-looking files too.
      // This catches a valid-looking magic prefix followed by hidden payloads.
      const decoded = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true }).decode(bytes);
      findings.push(...scanText(decoded, relativePath.split(path.sep).join("/"), { checkControls: false, checkNul: false }));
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
    process.stdout.write(`Unicode guard: ${result.scanned} tracked text files scanned; ${result.skippedBinary} recognized binary files skipped; no unapproved invisible/formatting characters found.\n`);
  }
}

module.exports = { isInvisibleOrFormatting, scanText, scanFilename, isKnownBinaryFile, binaryTextRanges, scanBinaryUnicode, scanRepository };
