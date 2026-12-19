"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  SOURCE_SHA256,
  verifySourceBytes,
  parseVariationSource,
  renderProjection
} = require("../tools/generateEmojiVariationBases.js");

function fixture(records, version = "18.0.0") {
  return [
    "# emoji-variation-sequences.txt",
    "# Version: " + version,
    "# fixture",
    ...records
  ].join("\n") + "\n";
}

test("pins the raw official Unicode Emoji 18.0.0 source digest", () => {
  assert.match(SOURCE_SHA256, /^[0-9a-f]{64}$/);
  assert.throws(
    () => verifySourceBytes(Buffer.from("# Version: 18.0.0\n")),
    /source SHA-256 mismatch/
  );
  const altered = Buffer.from("tampered official Unicode source");
  assert.throws(() => verifySourceBytes(altered), /source SHA-256 mismatch/);
  assert.equal(
    crypto.createHash("sha256").update(altered).digest("hex") === SOURCE_SHA256,
    false
  );
});

test("parses complete paired variation sequences and renders deterministic ranges", () => {
  const source = fixture([
    "0023 FE0E  ; text style;  # NUMBER SIGN",
    "0023 FE0F  ; emoji style; # NUMBER SIGN",
    "002A FE0E  ; text style;  # ASTERISK",
    "002A FE0F  ; emoji style; # ASTERISK",
    "0030 FE0E  ; text style;  # DIGIT ZERO",
    "0030 FE0F  ; emoji style; # DIGIT ZERO",
    "0031 FE0E  ; text style;  # DIGIT ONE",
    "0031 FE0F  ; emoji style; # DIGIT ONE"
  ]);
  const bases = parseVariationSource(source, 4);
  assert.deepEqual(bases, [0x23, 0x2a, 0x30, 0x31]);
  const projection = renderProjection(bases);
  assert.match(projection, /0023\n002A\n0030-0031\n$/);
  assert.equal(renderProjection(bases), projection);
});

test("rejects wrong versions, malformed rows, duplicates, and incomplete pairs", () => {
  assert.throws(() => parseVariationSource(fixture([
    "0023 FE0E  ; text style;"
  ], "17.0.0"), 1), /not version 18\.0\.0/);
  assert.throws(() => parseVariationSource(fixture([
    "0023 FE0E  ; text style;"
  ]), 1), /lacks a complete/);
  assert.throws(() => parseVariationSource(fixture([
    "0023 FE0E  ; text style;",
    "0023 FE0E  ; text style;",
    "0023 FE0F  ; emoji style;"
  ]), 1), /Duplicate variation sequence/);
  assert.throws(() => parseVariationSource(fixture([
    "0023 FE0E  ; emoji style;",
    "0023 FE0F  ; emoji style;"
  ]), 1), /Mismatched variation selector style/);
  assert.throws(() => parseVariationSource(fixture([
    "not a Unicode data row"
  ]), 1), /Malformed Unicode variation sequence/);
});

test("requires exactly the expected number of bases and both selectors per base", () => {
  const source = fixture([
    "0023 FE0E  ; text style;",
    "0023 FE0F  ; emoji style;"
  ]);
  assert.throws(() => parseVariationSource(source), /Unexpected Unicode variation sequence count/);
});
