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
function zipEntries(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), d = new TextDecoder(), out = new Map(); let at = 0;
  while (at + 4 <= bytes.length && v.getUint32(at, true) === 0x04034b50) {
    const method=v.getUint16(at+8,true), nl=v.getUint16(at+26,true), el=v.getUint16(at+28,true), size=v.getUint32(at+18,true);
    const na=at+30, da=na+nl+el; out.set(d.decode(bytes.subarray(na,na+nl)),{method,bytes:bytes.subarray(da,da+size)}); at=da+size;
  } return out;
}
const text = e => new TextDecoder().decode(e.bytes);
const fixed={appVersion:"0.1.566",documentLanguage:"en",now:"2026-12-19T12:34:56.000Z",identifier:"test-id"};
test("EPUB package has required first stored mimetype and valid package parts",()=>{
 const z=zipEntries(buildEpub(["Hello","Wired"],null,null,"wired-article",fixed));
 assert.deepEqual([...z.keys()],["mimetype","META-INF/container.xml","OEBPS/content.opf","OEBPS/nav.xhtml","OEBPS/toc.ncx","OEBPS/copyright.xhtml","OEBPS/text.xhtml"]);
 assert.equal(z.get("mimetype").method,0); assert.equal(text(z.get("mimetype")),"application/epub+zip");
 assert.match(text(z.get("META-INF/container.xml")),/full-path="OEBPS\/content\.opf"/);
 const opf=text(z.get("OEBPS/content.opf")); assert.match(opf,/version="3\.0" unique-identifier="bookid"/);
 assert.match(opf,/<dc:identifier id="bookid">urn:uuid:test-id<\/dc:identifier>/);
 assert.match(opf,/<dc:language>en<\/dc:language>/); assert.match(opf,/dcterms:modified">2026-12-19T12:34:56Z/);
 assert.match(opf,/Epub created with Wired 0\.1\.566/);
});
test("preserves blog metadata, XML escaping, ISBN and copyright",()=>{
 const blog={title:"A & B <C>",author:"@A & B",epub:{isbn:"9781234567890",language:"fr-CA",subtitle:"Sub <title>",publisher:"P & Q",description:"Description & details",category:"Fiction",keywords:["One","Two & Three"],rights:"Rights <reserved>",originalDate:"2024-01-02"}};
 const z=zipEntries(buildEpub(["Text & <more>"],null,blog,"fallback",fixed)), opf=text(z.get("OEBPS/content.opf"));
 assert.match(opf,/urn:isbn:9781234567890/); assert.match(opf,/<dc:title id="maintitle">A &amp; B &lt;C&gt;<\/dc:title>/);
 assert.match(opf,/<dc:creator>A &amp; B<\/dc:creator>/); assert.match(opf,/<dc:publisher>P &amp; Q<\/dc:publisher>/);
 assert.match(opf,/<dc:subject>Two &amp; Three<\/dc:subject>/);
 assert.match(text(z.get("OEBPS/text.xhtml")),/xml:lang="fr-CA"/); assert.match(text(z.get("OEBPS/text.xhtml")),/<p>Text &amp; &lt;more&gt;<\/p>/);
 assert.match(text(z.get("OEBPS/copyright.xhtml")),/Rights &lt;reserved&gt;/);
});
test("preserves page breaks and embeds JPEG cover bytes",()=>{
 const jpeg=Uint8Array.from([0xff,0xd8,0xff,0x00,0x7f,0xd9]);
 const z=zipEntries(buildEpub(["Before",PDF_PAGE_BREAK,"After"],{width:640,height:480,bytes:jpeg},null,"article",fixed));
 assert.ok(z.has("OEBPS/image.jpeg")); const opf=text(z.get("OEBPS/content.opf")), chapter=text(z.get("OEBPS/text.xhtml"));
 assert.match(opf,/properties="cover-image"/); assert.match(chapter,/<img src="image\.jpeg" alt=""/); assert.match(chapter,/class="pagebreak"/);
 assert.deepEqual([...z.get("OEBPS/image.jpeg").bytes],[...jpeg]);
});
test("uses sanitized document language and generated copyright year for non-blog article",()=>{
 const z=zipEntries(buildEpub(["Plain"],null,null,"plain",{...fixed,documentLanguage:"de_AT"}));
 assert.match(text(z.get("OEBPS/text.xhtml")),/xml:lang="deAT"/);
 assert.match(text(z.get("OEBPS/copyright.xhtml")),/Copyright © 2026\. All rights reserved\./);
});
