/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildEpub, PDF_PAGE_BREAK } = require("../src/lainExport.js");

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Parse both ZIP directory representations and verify that they describe the same,
// contiguous set of stored entries. This intentionally checks the archive itself,
// not just the local-file headers that happen to precede each payload.
function zipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const fail = (message) => assert.fail("Invalid ZIP archive: " + message);
  const need = (offset, length, label) => {
    if (!Number.isSafeInteger(offset) || offset < 0 || length < 0 || offset + length > bytes.length) fail(label + " is out of bounds");
  };

  let endOffset = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 22 - 0xffff); at--) {
    if (view.getUint32(at, true) === 0x06054b50) { endOffset = at; break; }
  }
  if (endOffset < 0) fail("end-of-central-directory record is missing");
  need(endOffset, 22, "end-of-central-directory record");
  const disk = view.getUint16(endOffset + 4, true);
  const centralDisk = view.getUint16(endOffset + 6, true);
  const diskEntries = view.getUint16(endOffset + 8, true);
  const totalEntries = view.getUint16(endOffset + 10, true);
  const centralSize = view.getUint32(endOffset + 12, true);
  const centralOffset = view.getUint32(endOffset + 16, true);
  const commentLength = view.getUint16(endOffset + 20, true);
  need(endOffset, 22 + commentLength, "end-of-central-directory comment");
  if (endOffset + 22 + commentLength !== bytes.length) fail("unexpected trailing bytes");
  if (disk !== 0 || centralDisk !== 0 || diskEntries !== totalEntries) fail("multi-disk ZIP is not supported");
  if (totalEntries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) fail("ZIP64 is not supported by this test parser");
  if (centralOffset + centralSize !== endOffset) fail("central-directory bounds do not match end record");
  need(centralOffset, centralSize, "central directory");

  const entries = [];
  let centralAt = centralOffset;
  for (let index = 0; index < totalEntries; index++) {
    need(centralAt, 46, "central-directory entry");
    if (view.getUint32(centralAt, true) !== 0x02014b50) fail("bad central-directory signature");
    const flags = view.getUint16(centralAt + 8, true);
    const method = view.getUint16(centralAt + 10, true);
    const crc = view.getUint32(centralAt + 16, true);
    const compressedSize = view.getUint32(centralAt + 20, true);
    const uncompressedSize = view.getUint32(centralAt + 24, true);
    const nameLength = view.getUint16(centralAt + 28, true);
    const extraLength = view.getUint16(centralAt + 30, true);
    const entryCommentLength = view.getUint16(centralAt + 32, true);
    const diskStart = view.getUint16(centralAt + 34, true);
    const localOffset = view.getUint32(centralAt + 42, true);
    const recordLength = 46 + nameLength + extraLength + entryCommentLength;
    need(centralAt, recordLength, "central-directory variable fields");
    if (diskStart !== 0) fail("entry references another disk");
    if (flags !== 0x0800 || method !== 0) fail("unexpected flags or compression method");
    if (compressedSize !== uncompressedSize) fail("stored entry sizes differ");
    const name = decoder.decode(bytes.subarray(centralAt + 46, centralAt + 46 + nameLength));
    entries.push({ name, crc, compressedSize, uncompressedSize, flags, method, localOffset });
    centralAt += recordLength;
  }
  if (centralAt !== centralOffset + centralSize) fail("central-directory entry count or size mismatch");

  const localEntries = new Map();
  let localAt = 0;
  for (const entry of entries) {
    if (entry.localOffset !== localAt) fail("local-header offset is incorrect or entries are not contiguous");
    need(localAt, 30, "local-file header");
    if (view.getUint32(localAt, true) !== 0x04034b50) fail("bad local-file header signature");
    const flags = view.getUint16(localAt + 6, true);
    const method = view.getUint16(localAt + 8, true);
    const localCrc = view.getUint32(localAt + 14, true);
    const localCompressedSize = view.getUint32(localAt + 18, true);
    const localUncompressedSize = view.getUint32(localAt + 22, true);
    const nameLength = view.getUint16(localAt + 26, true);
    const extraLength = view.getUint16(localAt + 28, true);
    const nameStart = localAt + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + entry.compressedSize;
    need(localAt, 30 + nameLength + extraLength + entry.compressedSize, "local-file entry");
    const localName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    if (localName !== entry.name) fail("local and central-directory filenames differ");
    if (flags !== entry.flags || method !== entry.method) fail("local and central-directory flags or methods differ");
    if (localCrc !== entry.crc) fail("local and central-directory CRC values differ");
    if (localCompressedSize !== entry.compressedSize || localUncompressedSize !== entry.uncompressedSize) fail("local and central-directory sizes differ");
    const data = bytes.subarray(dataStart, dataEnd);
    if (crc32(data) !== entry.crc) fail("entry CRC does not match payload");
    if (localEntries.has(entry.name)) fail("duplicate entry name");
    localEntries.set(entry.name, { method, bytes: data, crc: entry.crc, localOffset: entry.localOffset });
    localAt = dataEnd;
  }
  if (localAt !== centralOffset) fail("local entries do not end at the central directory");
  return localEntries;
}

const text = entry => new TextDecoder().decode(entry.bytes);
const fixed = { appVersion: "0.1.566", documentLanguage: "en", now: "2026-12-19T12:34:56.000Z", identifier: "test-id" };

test("EPUB ZIP local headers and central directory agree on entries, CRCs, sizes and offsets", () => {
  const archive = buildEpub(["Hello", "Wired"], null, null, "wired-article", fixed);
  const entries = zipEntries(archive);
  assert.deepEqual([...entries.keys()], ["mimetype", "META-INF/container.xml", "OEBPS/content.opf", "OEBPS/nav.xhtml", "OEBPS/toc.ncx", "OEBPS/copyright.xhtml", "OEBPS/text.xhtml"]);
  assert.equal(entries.get("mimetype").method, 0);
  assert.equal(text(entries.get("mimetype")), "application/epub+zip");
  assert.match(text(entries.get("META-INF/container.xml")), /full-path="OEBPS\\/content\\.opf"/);
  const opf = text(entries.get("OEBPS/content.opf"));
  assert.match(opf, /version="3\\.0" unique-identifier="bookid"/);
  assert.match(opf, /<dc:identifier id="bookid">urn:uuid:test-id<\\/dc:identifier>/);
  assert.match(opf, /<dc:language>en<\\/dc:language>/);
  assert.match(opf, /dcterms:modified">2026-12-19T12:34:56Z/);
  assert.match(opf, /Epub created with Wired 0\\.1\\.566/);
});

test("rejects corrupted central-directory CRCs and local-header CRCs", () => {
  const original = buildEpub(["CRC check"], null, null, "crc", fixed);
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength);
  const end = original.length - 22;
  const central = view.getUint32(end + 16, true);
  const badCentralCrc = original.slice();
  new DataView(badCentralCrc.buffer).setUint32(central + 16, view.getUint32(central + 16, true) ^ 1, true);
  assert.throws(() => zipEntries(badCentralCrc), /CRC values differ|CRC does not match/);

  const badLocalCrc = original.slice();
  new DataView(badLocalCrc.buffer).setUint32(14, view.getUint32(14, true) ^ 1, true);
  assert.throws(() => zipEntries(badLocalCrc), /CRC values differ/);
});

test("rejects invalid central-directory local-header offsets", () => {
  const original = buildEpub(["Offset check"], null, null, "offset", fixed);
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength);
  const end = original.length - 22;
  const central = view.getUint32(end + 16, true);
  const badOffset = original.slice();
  new DataView(badOffset.buffer).setUint32(central + 42, central, true);
  assert.throws(() => zipEntries(badOffset), /offset is incorrect|bad local-file header signature/);
});

test("preserves blog metadata, XML escaping, ISBN and copyright", () => {
  const blog = { title: "A & B <C>", author: "@A & B", epub: { isbn: "9781234567890", language: "fr-CA", subtitle: "Sub <title>", publisher: "P & Q", description: "Description & details", category: "Fiction", keywords: ["One", "Two & Three"], rights: "Rights <reserved>", originalDate: "2024-01-02" } };
  const z = zipEntries(buildEpub(["Text & <more>"], null, blog, "fallback", fixed));
  const opf = text(z.get("OEBPS/content.opf"));
  assert.match(opf, /urn:isbn:9781234567890/);
  assert.match(opf, /<dc:title id="maintitle">A &amp; B &lt;C&gt;<\\/dc:title>/);
  assert.match(opf, /<dc:creator>A &amp; B<\\/dc:creator>/);
  assert.match(opf, /<dc:publisher>P &amp; Q<\\/dc:publisher>/);
  assert.match(opf, /<dc:subject>Two &amp; Three<\\/dc:subject>/);
  assert.match(text(z.get("OEBPS/text.xhtml")), /xml:lang="fr-CA"/);
  assert.match(text(z.get("OEBPS/text.xhtml")), /<p>Text &amp; &lt;more&gt;<\\/p>/);
  assert.match(text(z.get("OEBPS/copyright.xhtml")), /Rights &lt;reserved&gt;/);
});

test("preserves page breaks and embeds JPEG cover bytes", () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x7f, 0xd9]);
  const z = zipEntries(buildEpub(["Before", PDF_PAGE_BREAK, "After"], { width: 640, height: 480, bytes: jpeg }, null, "article", fixed));
  assert.ok(z.has("OEBPS/image.jpeg"));
  const opf = text(z.get("OEBPS/content.opf"));
  const chapter = text(z.get("OEBPS/text.xhtml"));
  assert.match(opf, /properties="cover-image"/);
  assert.match(chapter, /<img src="image\\.jpeg" alt=""/);
  assert.match(chapter, /class="pagebreak"/);
  assert.deepEqual([...z.get("OEBPS/image.jpeg").bytes], [...jpeg]);
});

test("uses sanitized document language and generated copyright year for non-blog article", () => {
  const z = zipEntries(buildEpub(["Plain"], null, null, "plain", { ...fixed, documentLanguage: "de_AT" }));
  assert.match(text(z.get("OEBPS/text.xhtml")), /xml:lang="deAT"/);
  assert.match(text(z.get("OEBPS/copyright.xhtml")), /Copyright © 2026\\. All rights reserved\\./);
});
