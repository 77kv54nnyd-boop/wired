/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildDocx, PDF_PAGE_BREAK } = require("../src/lainExport.js");
function zipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), decoder = new TextDecoder(), entries = new Map();
  let at = 0;
  while (at + 4 <= bytes.length && view.getUint32(at, true) === 0x04034b50) {
    const nameLength = view.getUint16(at + 26, true), extraLength = view.getUint16(at + 28, true), size = view.getUint32(at + 18, true);
    const nameAt = at + 30, dataAt = nameAt + nameLength + extraLength;
    entries.set(decoder.decode(bytes.subarray(nameAt, nameAt + nameLength)), bytes.subarray(dataAt, dataAt + size));
    at = dataAt + size;
  }
  return entries;
}
test("builds a DOCX ZIP with content types, package relationships and A4 document", () => {
  const entries = zipEntries(buildDocx(["Hello", "Wired"], null));
  assert.deepEqual([...entries.keys()], ["[Content_Types].xml", "_rels/.rels", "word/document.xml"]);
  const types = new TextDecoder().decode(entries.get("[Content_Types].xml"));
  const rels = new TextDecoder().decode(entries.get("_rels/.rels"));
  const document = new TextDecoder().decode(entries.get("word/document.xml"));
  assert.match(types, /wordprocessingml\.document\.main\+xml/);
  assert.match(rels, /Target="word\/document\.xml"/);
  assert.match(document, /<w:pgSz w:w="11906" w:h="16838"\/>/);
  assert.match(document, /<w:t xml:space="preserve">Hello<\/w:t>/);
  assert.match(document, /<w:t xml:space="preserve">Wired<\/w:t>/);
});
test("preserves escaped Word text and explicit page breaks", () => {
  const entries = zipEntries(buildDocx(['  A & B <C> "D"', PDF_PAGE_BREAK, "after"], null));
  const document = new TextDecoder().decode(entries.get("word/document.xml"));
  assert.match(document, /  A &amp; B &lt;C&gt; &quot;D&quot;/);
  assert.match(document, /<w:br w:type="page"\/>/);
  assert.ok(document.indexOf('w:type="page"') < document.indexOf(">after<"));
});
test("embeds optional JPEG media and scales oversized images to six inches", () => {
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x7f, 0xd9]);
  const entries = zipEntries(buildDocx(["Photo"], { width: 1000, height: 500, bytes: jpeg }));
  assert.deepEqual([...entries.keys()], ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/_rels/document.xml.rels", "word/media/image1.jpeg"]);
  const types = new TextDecoder().decode(entries.get("[Content_Types].xml"));
  const rels = new TextDecoder().decode(entries.get("word/_rels/document.xml.rels"));
  const document = new TextDecoder().decode(entries.get("word/document.xml"));
  assert.match(types, /Extension="jpeg" ContentType="image\/jpeg"/);
  assert.match(rels, /Target="media\/image1\.jpeg"/);
  assert.match(document, /<wp:extent cx="5486400" cy="2743200"\/>/);
  assert.deepEqual([...entries.get("word/media/image1.jpeg")], [...jpeg]);
});
