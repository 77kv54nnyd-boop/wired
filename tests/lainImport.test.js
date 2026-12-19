/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { create, PAGE_BREAK, IMPORT_EXPANDED } = require("../src/lainImport.js");

const enc = new TextEncoder();
const bytes = enc.encode("archive");
function node(localName, textContent = "", attrs = {}, descendants = []) {
  return {
    localName, textContent,
    getAttribute(name) { return attrs[name] || ""; },
    getAttributeNS(_ns, name) { return attrs[name] || ""; },
    getElementsByTagNameNS(_ns, name) { return name === "*" ? descendants : descendants.filter(x => x.localName === name); }
  };
}
function parserFor(fixtures) {
  return (source) => {
    if (!(source in fixtures)) throw new Error("unexpected parser input");
    return fixtures[source];
  };
}
function zip(files, capture) {
  return async (input, limit, translate) => {
    assert.deepEqual(input, bytes);
    assert.equal(limit, IMPORT_EXPANDED);
    if (capture) capture(translate);
    return new Map(Object.entries(files).map(([name, value]) => [name, enc.encode(value)]));
  };
}
function block(text, parent = null) {
  return { textContent: text, parentElement: parent, closest(selector) { return parent && selector.includes(parent.localName) ? parent : null; } };
}

test("DOCX preserves Word paragraph order, tabs, page breaks and trailing whitespace behavior", async () => {
  const p1 = node("p", "", {}, [node("t", "Hello"), node("tab"), node("t", "world   ")]);
  const p2 = node("p", "", {}, [node("t", "second"), node("br", "", { type: "page" }), node("t", " paragraph")]);
  const doc = { getElementsByTagName(name) { return []; }, getElementsByTagNameNS(_ns, name) { return name === "p" ? [p1, p2] : []; } };
  const api = create(zip({ "word/document.xml": "<doc/>" }));
  const result = await api.docxToLainText(bytes, { parseXml: parserFor({ "<doc/>": doc }) });
  assert.equal(result, "Hello\tworld\n" + PAGE_BREAK + "\nsecond paragraph");
});

test("DOCX rejects absent document parts and malformed XML", async () => {
  const apiMissing = create(zip({}));
  await assert.rejects(apiMissing.docxToLainText(bytes, { parseXml: () => ({}) }), /no document part/);
  const apiBad = create(zip({ "word/document.xml": "<broken/>" }));
  await assert.rejects(apiBad.docxToLainText(bytes, { parseXml: () => ({ getElementsByTagName: () => [{}] }) }), /bad xml/);
});

test("EPUB follows spine order, resolves relative and percent-encoded resources, and avoids nested duplicate text", async () => {
  const container = { getElementsByTagNameNS: () => [node("rootfile", "", { "full-path": "OPS/package.opf" })] };
  const opf = {
    getElementsByTagNameNS(_ns, name) {
      if (name === "item") return [
        node("item", "", { id: "one", href: "Text/one%20chapter.xhtml" }),
        node("item", "", { id: "two", href: "../Text/two.xhtml" })
      ];
      if (name === "itemref") return [node("itemref", "", { idref: "two" }), node("itemref", "", { idref: "one" })];
      return [];
    }
  };
  const nested = block("nested");
  const outer = block("outer nested");
  const nestedChild = block("nested", { localName: "li", closest() { return this; } });
  const htmlOne = { body: { querySelectorAll: () => [block("  Chapter   one "), nestedChild] } };
  const htmlTwo = { body: { querySelectorAll: () => [outer, nested] } };
  const fixtures = { "<container/>": container, "<opf/>": opf };
  const archive = {
    "META-INF/container.xml": "<container/>", "OPS/package.opf": "<opf/>",
    "Text/two.xhtml": "chapter-two", "OPS/Text/one chapter.xhtml": "chapter-one"
  };
  const api = create(zip(archive));
  const parseHtml = (s) => s === "chapter-two" ? htmlTwo : htmlOne;
  const result = await api.epubToLainText(bytes, { parseXml: parserFor(fixtures), parseHtml });
  assert.equal(result, "outer nested\nnested\n" + PAGE_BREAK + "\nChapter one");
});

test("EPUB rejects malformed XML, duplicate manifest IDs, missing spine IDs and unsafe references", async () => {
  const container = { getElementsByTagNameNS: () => [node("rootfile", "", { "full-path": "OPS/package.opf" })] };
  const base = { "META-INF/container.xml": "<container/>", "OPS/package.opf": "<opf/>", "OPS/ch.xhtml": "chapter" };
  const parse = (opf) => parserFor({ "<container/>": container, "<opf/>": opf });
  const duplicate = { getElementsByTagNameNS(_ns, name) {
    return name === "item" ? [node("item", "", { id: "x", href: "ch.xhtml" }), node("item", "", { id: "x", href: "ch.xhtml" })] : [];
  } };
  const missingSpine = { getElementsByTagNameNS(_ns, name) {
    return name === "item" ? [node("item", "", { id: "x", href: "ch.xhtml" })] :
      name === "itemref" ? [node("itemref", "", { idref: "absent" })] : [];
  } };
  const escape = { getElementsByTagNameNS(_ns, name) {
    return name === "item" ? [node("item", "", { id: "x", href: "../../outside.xhtml" })] :
      name === "itemref" ? [node("itemref", "", { idref: "x" })] : [];
  } };
  const html = () => ({ body: { querySelectorAll: () => [] } });
  await assert.rejects(create(zip(base)).epubToLainText(bytes, { parseXml: parse({ getElementsByTagName: () => [{}] }), parseHtml: html }), /bad xml/);
  await assert.rejects(create(zip(base)).epubToLainText(bytes, { parseXml: parse(duplicate), parseHtml: html }), /bad manifest/);
  await assert.rejects(create(zip(base)).epubToLainText(bytes, { parseXml: parse(missingSpine), parseHtml: html }), /missing spine item/);
  await assert.rejects(create(zip(base)).epubToLainText(bytes, { parseXml: parse(escape), parseHtml: html }), /bad spine reference/);
});

test("EPUB skips missing chapter files but preserves the order and separators of present chapters", async () => {
  const container = { getElementsByTagNameNS: () => [node("rootfile", "", { "full-path": "book.opf" })] };
  const opf = { getElementsByTagNameNS(_ns, name) {
    return name === "item" ? [node("item", "", { id: "a", href: "missing.xhtml" }), node("item", "", { id: "b", href: "present.xhtml" })] :
      name === "itemref" ? [node("itemref", "", { idref: "a" }), node("itemref", "", { idref: "b" })] : [];
  } };
  const api = create(zip({ "META-INF/container.xml": "<c/>", "book.opf": "<o/>", "present.xhtml": "present" }));
  const result = await api.epubToLainText(bytes, {
    parseXml: parserFor({ "<c/>": container, "<o/>": opf }),
    parseHtml: () => ({ body: { querySelectorAll: () => [block("Present")] } })
  });
  assert.equal(result, "Present");
});
