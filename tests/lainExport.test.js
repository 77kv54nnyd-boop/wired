/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainExport.js");
const {
  PAGE_BREAK, PDF_PAGE_BREAK, exportBaseName, exportCredit, exportPlainLines, splitExportPages,
  escapeExportHtml, wrapPdfLines, docxParagraph
} = api;

test("exports a frozen API including browser-independent PDF, DOCX and EPUB builders", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), [
    "PAGE_BREAK", "PDF_PAGE_BREAK", "buildDocx", "buildEpub", "buildPdf", "buildZip", "docxParagraph", "epubProblem", "escapeExportHtml",
    "exportBaseName", "exportCredit", "exportMarkdown", "articleCss", "exportPlainLines", "splitExportPages", "wrapPdfLines"
  ]);
  for (const helper of [exportBaseName, exportCredit, api.epubProblem, exportPlainLines, splitExportPages, escapeExportHtml, wrapPdfLines, docxParagraph, api.exportMarkdown, api.articleCss, api.buildPdf, api.buildZip, api.buildDocx, api.buildEpub]) {
    assert.equal(typeof helper, "function");
  }
});

test("uses the blog File name and falls back when it is absent", () => {
  assert.equal(exportBaseName({ file: "hello-lain" }), "hello-lain");
  assert.equal(exportBaseName({ file: "" }), "wired-article");
  assert.equal(exportBaseName({}), "wired-article");
  assert.equal(exportBaseName(null), "wired-article");
});


test("formats the export credit with an optional author and supplied year", () => {
  assert.equal(exportCredit(null, 2026), "Exported by Wired © 2026");
  assert.equal(exportCredit({}, 2026), "Exported by Wired © 2026");
  assert.equal(exportCredit({ author: "@writer" }, 2026), "Exported by Wired © 2026 by @writer");
  assert.equal(exportCredit({ author: "writer" }, 2026), "Exported by Wired © 2026 by @writer");
  assert.equal(exportCredit({ author: "" }, 2026), "Exported by Wired © 2026");
});

test("uses the current calendar year when no year is supplied", () => {
  assert.equal(exportCredit(null), "Exported by Wired © " + new Date().getFullYear());
});


test("splits export text into pages while preserving empty pages and whitespace", () => {
  assert.deepEqual(splitExportPages("before\n  ---page---  \n\n---page---\nafter"), [
    ["before"], [""], ["after"]
  ]);
  assert.deepEqual(splitExportPages(""), [[""]]);
  assert.deepEqual(splitExportPages("one\ntwo"), [["one", "two"]]);
});

test("formats article metadata and rendered body blocks as plain lines", () => {
  const blog = { title: "A title", author: "@writer" };
  const body = "first\nsecond\n---page---\nthird";
  const rendered = [["first", "second"], ["third"]];
  assert.deepEqual(exportPlainLines(body, blog, rendered, "18 December 2026"), [
    "A title", "@writer · 18 December 2026", "",
    "first", "", "second", PDF_PAGE_BREAK, "third"
  ]);
});

test("recognizes page breaks with surrounding whitespace and keeps empty pages", () => {
  const body = "before\n  ---page---  \n\n---page---\nafter";
  assert.deepEqual(exportPlainLines(body, null, [["before"], [""], ["after"]], ""), [
    "before", PDF_PAGE_BREAK, "", PDF_PAGE_BREAK, "after"
  ]);
  assert.equal(PAGE_BREAK, "---page---");
  assert.equal(PDF_PAGE_BREAK, "\f");
});

test("falls back to source text when no rendered blocks are supplied", () => {
  assert.deepEqual(exportPlainLines("one\ntwo", null, null, ""), ["one", "two"]);
});

test("escapes HTML and XML text characters in the established order", () => {
  assert.equal(escapeExportHtml('& < > "'), "&amp; &lt; &gt; &quot;");
  assert.equal(escapeExportHtml("already &amp;"), "already &amp;amp;");
  assert.equal(escapeExportHtml("plain text"), "plain text");
});

test("wraps lines, collapses whitespace, and preserves blank lines and page breaks", () => {
  assert.deepEqual(wrapPdfLines(["  alpha   beta  ", "", "one two three", PDF_PAGE_BREAK], 8), [
    "alpha", "beta", "", "one two", "three", PDF_PAGE_BREAK
  ]);
});

test("hard-wraps a word longer than the requested width", () => {
  assert.deepEqual(wrapPdfLines(["abcdefghij"], 4), ["abcd", "efgh", "ij"]);
});

test("rejects invalid PDF line widths rather than looping", () => {
  assert.throws(() => wrapPdfLines(["text"], 0), RangeError);
  assert.throws(() => wrapPdfLines(["text"], 1.5), RangeError);
});

test("creates a Word paragraph with escaped text and preserved spaces", () => {
  assert.equal(
    docxParagraph('  A & B <C> "D"'),
    '<w:p><w:r><w:t xml:space="preserve">  A &amp; B &lt;C&gt; &quot;D&quot;</w:t></w:r></w:p>'
  );
});

test("creates a Word page-break paragraph for the PDF page marker", () => {
  assert.equal(docxParagraph(PDF_PAGE_BREAK), '<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
});
