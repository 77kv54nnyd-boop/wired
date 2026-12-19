#!/usr/bin/env node
"use strict";

// Rebuilds the Unicode Emoji 18.0.0 variation-base projection from the
// official source. The raw-byte digest is checked before UTF-8 decoding.
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const SOURCE_URL = "https://www.unicode.org/Public/18.0.0/ucd/emoji/emoji-variation-sequences.txt";
const SOURCE_SHA256 = "ff1707564aa1f1b2fcf4ec92d609d4cb26940bc0d4dcf07f5328ad6879e84da3";
const PROJECTION_PATH = path.join(__dirname, "data", "emoji-variation-bases-18.0.0.txt");
const PROJECTION_SHA256 = "9da2efb70e43e9fa3705e98a9624827564fc2f0f92922a18ba25a61750ca0c52";
const HEADER = [
  "# Unicode Emoji 18.0.0 variation-sequence bases.",
  "# Generated projection of the official emoji-variation-sequences.txt:",
  "# " + SOURCE_URL,
  "# Each scalar or inclusive range has both U+FE0E and U+FE0F sequences.",
  "# Update only alongside a reviewed Unicode data-version change."
].join("\n") + "\n";

function verifySourceBytes(bytes) {
  const actual = crypto.createHash("sha256").update(bytes).digest("hex");
  if (actual !== SOURCE_SHA256) {
    throw new Error("Unicode Emoji 18.0.0 source SHA-256 mismatch: " + actual);
  }
  return bytes;
}

function parseVariationSource(source, expectedBaseCount = 371) {
  if (!source.split(/\r?\n/).includes("# Version: 18.0.0")) {
    throw new Error("Unicode emoji variation source is not version 18.0.0");
  }
  const sequences = new Map();
  let recordCount = 0;
  for (const [index, rawLine] of source.split(/\r?\n/).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^([0-9A-F]{4,6})[ \t]+(FE0E|FE0F)[ \t]*;[ \t]*(text style|emoji style)[ \t]*;(?:[ \t]*#.*)?$/.exec(line);
    if (!match) throw new Error("Malformed Unicode variation sequence at line " + (index + 1));
    const base = Number.parseInt(match[1], 16);
    const selector = match[2];
    const expectedStyle = selector === "FE0E" ? "text style" : "emoji style";
    if (match[3] !== expectedStyle) {
      throw new Error("Mismatched variation selector style at line " + (index + 1));
    }
    let selectors = sequences.get(base);
    if (!selectors) {
      selectors = new Set();
      sequences.set(base, selectors);
    }
    if (selectors.has(selector)) {
      throw new Error("Duplicate variation sequence at line " + (index + 1));
    }
    selectors.add(selector);
    recordCount++;
  }
  for (const [base, selectors] of sequences) {
    if (selectors.size !== 2 || !selectors.has("FE0E") || !selectors.has("FE0F")) {
      throw new Error("Base U+" + base.toString(16).toUpperCase() + " lacks a complete FE0E/FE0F pair");
    }
  }
  if (sequences.size !== expectedBaseCount || recordCount !== expectedBaseCount * 2) {
    throw new Error("Unexpected Unicode variation sequence count: " + sequences.size + " bases, " + recordCount + " records");
  }
  return [...sequences.keys()].sort((a, b) => a - b);
}

function renderProjection(bases) {
  if (!Array.isArray(bases) || bases.length === 0) throw new Error("No variation bases to render");
  const lines = [];
  for (let i = 0; i < bases.length;) {
    const first = bases[i];
    let last = first;
    while (i + 1 < bases.length && bases[i + 1] === last + 1) {
      last = bases[++i];
    }
    const format = (cp) => cp.toString(16).toUpperCase().padStart(4, "0");
    lines.push(first === last ? format(first) : format(first) + "-" + format(last));
    i++;
  }
  return HEADER + lines.join("\n") + "\n";
}

async function readOfficialSource(sourcePath) {
  if (sourcePath) return fs.readFileSync(sourcePath);
  const response = await fetch(SOURCE_URL, { redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Unicode source download failed: HTTP " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const sourcePath = args.find((arg) => !arg.startsWith("--"));
  const bytes = verifySourceBytes(await readOfficialSource(sourcePath));
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  // The official header includes a Unicode copyright symbol; data rows are
  // constrained to ASCII by the strict parser below.
  const projection = renderProjection(parseVariationSource(source));
  const digest = crypto.createHash("sha256").update(projection, "utf8").digest("hex");
  if (digest !== PROJECTION_SHA256) {
    throw new Error("Generated Unicode variation projection digest mismatch: " + digest);
  }
  if (check) {
    const current = fs.readFileSync(PROJECTION_PATH, "utf8");
    if (current !== projection) {
      throw new Error("Checked-in Unicode variation projection is stale; run node tools/generateEmojiVariationBases.js");
    }
    process.stdout.write("Unicode Emoji 18.0.0 source digest and generated projection verified.\n");
  } else {
    fs.writeFileSync(PROJECTION_PATH, projection);
    process.stdout.write("Regenerated " + path.relative(process.cwd(), PROJECTION_PATH) + ".\n");
  }
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  });
}

module.exports = { SOURCE_URL, SOURCE_SHA256, PROJECTION_SHA256, verifySourceBytes, parseVariationSource, renderProjection };
