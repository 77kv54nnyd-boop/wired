/* Lain License 1.0; see LICENSE. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { scanText } = require("../tools/checkUnicode.js");

test("accepts ordinary ASCII, international text, and emoji variation selectors", () => {
  assert.deepEqual(scanText("Hello — Ελληνικά — 日本語 — 👩‍💻", "sample.txt"), []);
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

test("rejects combining grapheme joiner, fillers, and Braille blank", () => {
  for (const cp of [0x034f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x180b, 0x2800, 0x3164, 0xffa0]) {
    assert.equal(scanText(String.fromCodePoint(cp), "sample.txt").length, 1);
  }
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
