/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPdf, PDF_PAGE_BREAK } = require("../src/lainExport.js");

function pdfText(bytes) {
  return Buffer.from(bytes).toString("latin1");
}

function pageCount(pdf) {
  const match = pdf.match(/\/Type \/Pages \/Count (\d+)/);
  assert.ok(match, "PDF page tree is present");
  return Number(match[1]);
}

test("builds a valid PDF 1.4 document with one A4 page and an xref table", () => {
  const bytes = buildPdf(["Hello", "Wired"], null);
  const pdf = pdfText(bytes);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(pdf.startsWith("%PDF-1.4\n"));
  assert.match(pdf, /\/MediaBox \[0 0 595 842\]/);
  assert.equal(pageCount(pdf), 1);
  assert.match(pdf, /xref\n0 \d+\n/);
  assert.match(pdf, /trailer\n<< \/Size \d+ \/Root 1 0 R >>/);
  assert.ok(pdf.endsWith("%%EOF"));
});

test("escapes PDF string delimiters and substitutes characters outside WinAnsi", () => {
  const pdf = pdfText(buildPdf(["round (parens)", "back\\slash", "café", "snowman ☃"], null));
  assert.ok(pdf.includes("(round \\(parens\\)) Tj T*"));
  assert.ok(pdf.includes("(back\\\\slash) Tj T*"));
  assert.ok(pdf.includes("(café) Tj T*"));
  assert.ok(pdf.includes("(snowman ?) Tj T*"));
});

test("starts a new page at an explicit page-break marker", () => {
  const pdf = pdfText(buildPdf(["first", PDF_PAGE_BREAK, "second"], null));
  assert.equal(pageCount(pdf), 2);
  assert.ok(pdf.includes("(first) Tj T*"));
  assert.ok(pdf.includes("(second) Tj T*"));
});

test("automatically paginates after 52 text lines", () => {
  const lines = Array.from({ length: 53 }, (_, i) => "line-" + (i + 1));
  const pdf = pdfText(buildPdf(lines, null));
  assert.equal(pageCount(pdf), 2);
  assert.ok(pdf.includes("(line-52) Tj T*"));
  assert.ok(pdf.includes("(line-53) Tj T*"));
});

test("embeds JPEG bytes and reserves first-page space for the picture", () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x7f, 0xd9]);
  const picture = { width: 100, height: 300, bytes: jpeg };
  const lines = Array.from({ length: 29 }, (_, i) => "line-" + (i + 1));
  const bytes = buildPdf(lines, picture);
  const pdf = pdfText(bytes);
  assert.equal(pageCount(pdf), 2);
  assert.match(pdf, /\/Subtype \/Image \/Width 100 \/Height 300/);
  assert.match(pdf, /\/Filter \/DCTDecode \/Length 6/);
  assert.ok(pdf.includes("/Im1 Do"));
  assert.ok(Buffer.from(bytes).includes(Buffer.from(jpeg)));
});
