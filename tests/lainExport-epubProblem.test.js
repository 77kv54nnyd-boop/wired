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
const { epubProblem } = api;

const messages = {
  epubNeedsHeader: "EPUB needs a LainScript header.",
  epubMissingFields: "Missing EPUB fields:"
};
const translate = (key) => messages[key];

test("exports epubProblem as part of the frozen export API", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), [
    "PAGE_BREAK", "PDF_PAGE_BREAK", "articleCss", "buildDocx", "buildEpub", "buildPdf", "buildZip", "docxParagraph", "epubProblem",
    "escapeExportHtml", "exportBaseName", "exportCredit", "exportMarkdown", "exportPlainLines", "splitExportPages", "wrapPdfLines"
  ]);
  assert.equal(typeof epubProblem, "function");
});

test("requires an EPUB header", () => {
  assert.equal(epubProblem(null, translate), "EPUB needs a LainScript header.");
  assert.equal(epubProblem({}, translate), "EPUB needs a LainScript header.");
});

test("requires a store and language", () => {
  assert.equal(
    epubProblem({ epub: { store: "", language: "", description: "" } }, translate),
    "Missing EPUB fields: Store, Language"
  );
});

test("validates all Apple Books metadata and description length", () => {
  const blog = { epub: {
    store: "apple", language: "en", description: "Short",
    category: "", publisher: "", originalDate: ""
  } };
  assert.equal(
    epubProblem(blog, translate),
    "Missing EPUB fields: Description (50+ characters), Category, Publisher, Originaldate"
  );
});

test("accepts complete Apple Books metadata", () => {
  const blog = { epub: {
    store: "apple", language: "en", description: "A".repeat(50),
    category: "Fiction", publisher: "Publisher", originalDate: "2026-01-01"
  } };
  assert.equal(epubProblem(blog, translate), "");
});

test("validates Amazon metadata without requiring Apple-only fields", () => {
  const blog = { epub: {
    store: "amazon", language: "en", description: "", category: "",
    publisher: "", originalDate: ""
  } };
  assert.equal(epubProblem(blog, translate), "Missing EPUB fields: Description, Category");
  blog.epub.description = "A description";
  blog.epub.category = "Fiction";
  assert.equal(epubProblem(blog, translate), "");
});

test("validates combined stores and keeps the existing missing-field order", () => {
  const blog = { epub: {
    store: "both", language: "en", description: "A".repeat(50),
    category: "", publisher: "", originalDate: ""
  } };
  assert.equal(
    epubProblem(blog, translate),
    "Missing EPUB fields: Category, Publisher, Originaldate"
  );
});

test("uses the injected translator for both validation messages", () => {
  const calls = [];
  const customTranslate = (key) => {
    calls.push(key);
    return key === "epubNeedsHeader" ? "HEADER" : "FIELDS";
  };
  assert.equal(epubProblem(null, customTranslate), "HEADER");
  assert.equal(epubProblem({ epub: { store: "", language: "", description: "" } }, customTranslate), "FIELDS Store, Language");
  assert.deepEqual(calls, ["epubNeedsHeader", "epubMissingFields"]);
});
