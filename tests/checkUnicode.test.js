/* Lain License 1.0; see LICENSE. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { scanText, scanFilename, scanRepository } = require("../tools/checkUnicode.js");

test("accepts ordinary ASCII, international text, tabs, CRLF, and standard text/emoji presentation selectors", () => {
  assert.deepEqual(scanText("Hello — Ελληνικά — 日本語 — ⚙️︎\tvalue\r\nnext", "sample.txt"), []);
});

test("rejects zero-width spaces, joiners, and bidi formatting controls", () => {
  for (const cp of [0x200b, 0x200c, 0x200d, 0x202e, 0x2066, 0x2069]) {
    const findings = scanText("safe" + String.fromCodePoint(cp) + "text", "sample.js");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].codePoint, "U+" + cp.toString(16).toUpperCase().padStart(4, "0"));
    assert.equal(findings[0].line, 1);
    assert.equal(findings[0].column, 5);
  }
});

test("rejects Unicode Tag characters used by ASCII smuggling", () => {
  const tag = String.fromCodePoint(0xe0061);
  assert.deepEqual(scanText("visible" + tag + "hidden", "prompt.md").map((x) => x.codePoint), ["U+E0061"]);
});

test("rejects Default_Ignorable_Code_Point characters beyond General_Category Cf", () => {
  for (const cp of [0x034f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x180b, 0x180e, 0x2800, 0x3164, 0xfe00, 0xe0100]) {
    assert.equal(scanText(String.fromCodePoint(cp), "sample.txt").length, 1, cp.toString(16));
  }
  assert.equal(scanText(String.fromCodePoint(0xfe0f), "emoji.txt").length, 0);
});

test("allows only the exact documented database marker on its allowlisted line", () => {
  const marker = String.fromCodePoint(0x2063);
  assert.deepEqual(scanText('  const DB_MARK = "' + marker + 'db1:";', "src/lainRecovery.js"), []);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'db1:"; extra', "src/lainRecovery.js").length, 1);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'db1:";', "unapproved.js").length, 1);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'other:";', "src/lainRecovery.js").length, 1);
});

test("reports line and Unicode code-point column for multiline input", () => {
  const findings = scanText("first\n🙂" + String.fromCodePoint(0x200b) + "last", "sample.txt");
  assert.deepEqual(findings, [{ file: "sample.txt", line: 2, column: 2, codePoint: "U+200B" }]);
});

test("rejects embedded C0/C1 controls but preserves tabs and CRLF line endings", () => {
  for (const cp of [0x0001, 0x0008, 0x000d, 0x001b, 0x007f, 0x0085, 0x009f]) {
    const findings = scanText("left" + String.fromCodePoint(cp) + "right", "controls.txt");
    assert.equal(findings.length, 1, cp.toString(16));
    assert.equal(findings[0].codePoint, "U+" + cp.toString(16).toUpperCase().padStart(4, "0"));
  }
  assert.deepEqual(scanText("first\r\nsecond\tvalue", "crlf.txt"), []);
  assert.deepEqual(scanText("safe\r", "lone-cr.txt").map((item) => item.codePoint), ["U+000D"]);
  assert.deepEqual(scanText("safe\r\n", "crlf-final.txt"), []);
});

test("scans generated PDF.js worker for invisible Unicode while tolerating embedded font control bytes", () => {
  const payload = String.fromCodePoint(0x001b) + String.fromCodePoint(0x0004) + String.fromCodePoint(0x200b);
  assert.deepEqual(scanText(payload, "lainpdf.worker.mjs").map((item) => item.codePoint), ["U+200B"]);
  assert.deepEqual(scanText(String.fromCodePoint(0x001b), "other-worker.mjs").map((item) => item.codePoint), ["U+001B"]);
});

test("scans filenames for invisible, formatting, and control characters", () => {
  const hidden = scanFilename("folder/name" + String.fromCodePoint(0x202e) + ".js");
  assert.equal(hidden.length, 1);
  assert.equal(hidden[0].codePoint, "U+202E");
  assert.equal(hidden[0].line, 0);
  const control = scanFilename("folder/" + String.fromCodePoint(0x001b) + "name.js");
  assert.equal(control.length, 1);
  assert.equal(control[0].codePoint, "U+001B");
});

test("repository scan checks symlink targets without following them, including dangling links", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unicode-symlink-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  const hiddenTarget = "missing-" + String.fromCodePoint(0x200b) + ".txt";
  fs.symlinkSync(hiddenTarget, path.join(root, "hidden-link.png"));
  fs.symlinkSync("does-not-exist.txt", path.join(root, "dangling-link"));
  execFileSync("git", ["add", "--all"], { cwd: root });
  const result = scanRepository(root);
  assert.ok(result.findings.some((item) =>
    item.file === "hidden-link.png (symlink target)" && item.codePoint === "U+200B"
  ));
  assert.equal(result.findings.some((item) => item.file === "dangling-link"), false);
  assert.equal(result.scanned, 2);
});

test("repository scan catches NUL bytes, BOMs, invalid UTF-8, deceptive filenames, and text disguised as binary", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unicode-guard-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  fs.writeFileSync(path.join(root, "nul.txt"), Buffer.from([0x61, 0x00, 0xe2, 0x80, 0x8b, 0x62]));
  fs.writeFileSync(path.join(root, "bom.txt"), Buffer.from([0xef, 0xbb, 0xbf, 0x61]));
  fs.writeFileSync(path.join(root, "invalid.txt"), Buffer.from([0xff, 0xfe]));
  fs.writeFileSync(path.join(root, "image.png"), Buffer.from([0x00, 0xff, 0x00]));
  fs.writeFileSync(path.join(root, "payload.png"), "plain text " + String.fromCodePoint(0x200b));
  const realPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jk9sAAAAASUVORK5CYII=", "base64");
  fs.writeFileSync(path.join(root, "real-image.png"), realPng);
  const hiddenUtf8 = Buffer.concat([
    Buffer.from([0xff, 0x00]),
    Buffer.from(String.fromCodePoint(0x200b), "utf8"),
    Buffer.from([0xfe, 0x80])
  ]);
  // Place the UTF-8 sequence directly beside non-text binary bytes: no
  // printable-ASCII context is present before or after the hidden character.
  // Plausible signatures with hidden Unicode embedded in the binary payload.
  const jpegComment = Buffer.alloc(4 + hiddenUtf8.length);
  jpegComment.set([0xff, 0xfe, 0x00, hiddenUtf8.length + 2], 0);
  hiddenUtf8.copy(jpegComment, 4);
  fs.writeFileSync(path.join(root, "payload.jpg"), Buffer.concat([Buffer.from([0xff, 0xd8]), jpegComment, Buffer.from([0xff, 0xd9])]));
  // Incidental UTF-8-shaped bytes in JPEG image data are not text metadata.
  fs.writeFileSync(path.join(root, "photo-data.jpg"), Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]), hiddenUtf8, Buffer.from([0xff, 0xd9])]));
  fs.writeFileSync(path.join(root, "payload.gif"), Buffer.concat([
    Buffer.from("GIF89a"), Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x21, 0xfe, hiddenUtf8.length]), hiddenUtf8, Buffer.from([0x00, 0x3b])
  ]));
  // Image-data sub-blocks are binary and must not trigger on incidental byte patterns.
  fs.writeFileSync(path.join(root, "photo-data.gif"), Buffer.concat([
    Buffer.from("GIF89a"), Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c]),
    Buffer.from([0, 0, 0, 0, 1, 0, 1, 0, 0, 2, hiddenUtf8.length]), hiddenUtf8, Buffer.from([0, 0x3b])
  ]));
  fs.writeFileSync(path.join(root, "payload.pdf"), Buffer.concat([
    Buffer.from("%PDF-1.7\\n1 0 obj << /Title ("), hiddenUtf8, Buffer.from(") >> endobj\\n%%EOF\\n")
  ]));
  fs.writeFileSync(path.join(root, "stream-data.pdf"), Buffer.concat([
    Buffer.from("%PDF-1.7\\nstream\\n"), hiddenUtf8, Buffer.from("\\nendstream\\n%%EOF\\n")
  ]));
  const zipHeader = Buffer.alloc(30);
  zipHeader.writeUInt32LE(0x04034b50, 0);
  zipHeader.writeUInt16LE(0x0800, 6);
  zipHeader.writeUInt16LE(0, 8);
  zipHeader.writeUInt16LE(hiddenUtf8.length, 26);
  fs.writeFileSync(path.join(root, "payload.zip"), Buffer.concat([zipHeader, hiddenUtf8]));
  const zipDataHeader = Buffer.alloc(30);
  zipDataHeader.writeUInt32LE(0x04034b50, 0);
  zipDataHeader.writeUInt16LE(0x0000, 6);
  zipDataHeader.writeUInt16LE(0, 8);
  zipDataHeader.writeUInt32LE(hiddenUtf8.length, 18);
  fs.writeFileSync(path.join(root, "archive-data.zip"), Buffer.concat([zipDataHeader, Buffer.from("x"), hiddenUtf8]));
  // A magic prefix plus appended UTF-8 payload is not a structurally valid PNG.
  fs.writeFileSync(path.join(root, "spoofed-image.png"), Buffer.concat([realPng, Buffer.from("metadata " + String.fromCodePoint(0x200b))]));
  const deceptiveName = "hidden" + String.fromCodePoint(0x200b) + ".txt";
  fs.writeFileSync(path.join(root, deceptiveName), "ordinary text");
  execFileSync("git", ["add", "--all"], { cwd: root });
  const result = scanRepository(root);
  const codes = result.findings.map((item) => item.codePoint);
  assert.ok(codes.includes("NUL_BYTE"));
  assert.ok(codes.includes("U+200B"));
  assert.ok(codes.includes("U+FEFF"));
  assert.ok(codes.includes("INVALID_UTF8"));
  assert.ok(result.findings.some((item) => item.file === deceptiveName && item.codePoint === "U+200B"));
  assert.ok(result.findings.some((item) => item.file === "payload.png" && item.codePoint === "U+200B"));
  assert.ok(result.findings.some((item) => item.file === "spoofed-image.png" && item.codePoint === "U+200B"));
  for (const file of ["payload.jpg", "payload.gif", "payload.pdf", "payload.zip"]) {
    assert.ok(result.findings.some((item) => item.file === file && item.codePoint === "U+200B"), file);
  }
  assert.equal(result.findings.some((item) => item.file === "real-image.png" && item.codePoint === "INVALID_UTF8"), false);
  for (const file of ["photo-data.jpg", "photo-data.gif", "stream-data.pdf", "archive-data.zip"]) {
    assert.equal(result.findings.some((item) => item.file === file && item.codePoint === "U+200B"), false, file);
  }
  assert.equal(result.skippedBinary, 8);
});
