/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Search = require("../src/lainSearch.js");
test("normalizes a query by trimming and lowercasing", () => {
  assert.equal(Search.normalizeQuery("  HeLLo  "), "hello");
  assert.equal(Search.normalizeQuery("   "), "");
  assert.equal(Search.normalizeQuery(null), "");
});
test("matches visible post text case-insensitively using the injected visible-text parser", () => {
  const entry = { text: "raw source", time: "2026-12-20", emojis: [] };
  assert.equal(Search.matchesEntry(entry, "rendered words", { visibleText: () => "Rendered Words" }), true);
  assert.equal(Search.matchesEntry(entry, "missing", { visibleText: () => "Rendered Words" }), false);
});
test("matches timestamps and emoji text", () => {
  const entry = { time: "2026-12-20 12:30", text: "", emojis: ["🌲", "🧪"] };
  assert.equal(Search.matchesEntry(entry, "12:30"), true);
  assert.equal(Search.matchesEntry(entry, "🧪"), true);
});
test("matches PDF filename and the existing open/pdf search terms", () => {
  const entry = { text: "attached", pdf: "data:application/pdf;base64,AA==", pdfName: "Report 2026.pdf" };
  assert.equal(Search.matchesEntry(entry, "report 2026.pdf"), true);
  assert.equal(Search.matchesEntry(entry, "open pdf"), true);
});
test("matches audio title, artist and album metadata", () => {
  const entry = { text: "", audio: "lainDB:audio", audioTitle: "Blue Train", audioArtist: "John Coltrane", audioAlbum: "Classic" };
  assert.equal(Search.matchesEntry(entry, "blue train"), true);
  assert.equal(Search.matchesEntry(entry, "john coltrane"), true);
  assert.equal(Search.matchesEntry(entry, "classic"), true);
});
test("edited-only mode works with or without a query", () => {
  const edited = { text: "needle", edited: true };
  const ordinary = { text: "needle", edited: false };
  assert.equal(Search.matchesEntry(edited, "needle", { onlyEdited: true }), true);
  assert.equal(Search.matchesEntry(ordinary, "needle", { onlyEdited: true }), false);
  assert.equal(Search.matchesEntry(edited, "", { onlyEdited: true }), true);
  assert.equal(Search.matchesEntry(ordinary, "", { onlyEdited: true }), false);
  assert.equal(Search.matchesEntry(ordinary, "needle"), true);
});
test("locked entries are excluded before query matching", () => {
  const entry = { text: "secret needle", edited: true };
  const isLocked = value => value === entry.text;
  assert.equal(Search.matchesEntry(entry, "needle", { isLocked }), false);
  assert.equal(Search.matchesEntry(entry, "", { onlyEdited: true, isLocked }), false);
});
test("handles missing optional fields and rejects invalid entries", () => {
  assert.equal(Search.matchesEntry({}, ""), true);
  assert.equal(Search.matchesEntry(null, ""), false);
  assert.equal(Search.matchesEntry("not an entry", "x"), false);
});
