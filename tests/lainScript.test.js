/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainScript.js");
const { blogDateTime, findNextCodeClosers, collectFootnotes, parseMoodRun, classifyLainScriptLine } = api;

test("exports a frozen API with nine pure helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["blogDateTime", "classifyLainScriptLine", "codeBlocksOf", "collectFootnotes", "findNextCodeClosers", "headerPresent", "parseMoodRun", "visibleBody", "visibleText"]);
});
test("finds the next closing code delimiter", () => {
  assert.deepEqual(findNextCodeClosers(["{{", "one", "}}", "{{", "two"]), [2, 2, -1, -1, -1]);
  assert.deepEqual(findNextCodeClosers(["}}", "{{", "}}"]), [2, 2, -1]);
  assert.deepEqual(findNextCodeClosers([]), []);
});
test("collects footnotes, indented continuation paragraphs, and source-line flags", () => {
  const lines = ["A [^first].", "[^first]: first", "    continuation", "", "    second paragraph", "ordinary", "[^second]: another", "[^first]: duplicate"];
  const result = collectFootnotes(lines);
  assert.deepEqual(Array.from(result.noteText.entries()), [["first", ["first", "continuation", "second paragraph"]], ["second", ["another"]]]);
  assert.deepEqual(result.skipLine, [false, true, true, true, true, false, true, false]);
});
test("does not absorb non-indented lines and ignores duplicate definitions", () => {
  const result = collectFootnotes(["[^id]: note", "plain", "  two spaces", "[^id]: ignored"]);
  assert.deepEqual(result.noteText.get("id"), ["note"]);
  assert.deepEqual(result.skipLine, [true, false, false, false]);
});
test("parses valid consecutive mood entries", () => {
  assert.deepEqual(parseMoodRun(["1 H", "2 A", "31 D", "plain"], 0), { days: [{day:1,mood:"H"},{day:2,mood:"A"},{day:31,mood:"D"}], nextIndex:3 });
});
test("rejects invalid mood starts and stops before invalid days", () => {
  for (const line of ["0 H", "32 H", "1 X"]) assert.equal(parseMoodRun([line], 0), null);
  assert.deepEqual(parseMoodRun(["1 H", "32 A", "2 W"], 0), { days: [{day:1,mood:"H"}], nextIndex:1 });
});
test("classifies headings and quote levels", () => {
  for (let n=1;n<=4;n++) assert.deepEqual(classifyLainScriptLine("#".repeat(n)+" title"), {type:"line",classes:["md-line","md-heading","md-h"+n],text:"title"});
  assert.deepEqual(classifyLainScriptLine(">> quoted"), {type:"line",classes:["md-line","md-quote","md-quote-2"],text:"quoted"});
  assert.deepEqual(classifyLainScriptLine(">>>>>> quoted").classes, ["md-line","md-quote","md-quote-4"]);
  assert.equal(classifyLainScriptLine("##### title").text, "##### title");
});
test("classifies indentation and normalizes bullet and numbered items", () => {
  assert.deepEqual(classifyLainScriptLine("    indented").classes, ["md-line","md-indent-2"]);
  assert.deepEqual(classifyLainScriptLine("\t\tindented").classes, ["md-line","md-indent-2"]);
  for (const marker of ["-","*","+"]) assert.deepEqual(classifyLainScriptLine("  "+marker+" item"), {type:"line",classes:["md-line","md-indent-1","md-item"],text:"\u2022 item"});
  assert.deepEqual(classifyLainScriptLine("12) item"), {type:"line",classes:["md-line","md-item"],text:"12. item"});
  assert.equal(classifyLainScriptLine("1234. item").text, "1234. item");
});
test("recognizes horizontal rules and preserves ordinary and blank lines", () => {
  for (const line of ["---","- - -","***","* * *","___","_ _ _","  ---  "]) assert.deepEqual(classifyLainScriptLine(line), {type:"rule",classes:["md-rule"],text:""});
  assert.equal(classifyLainScriptLine("--").type, "line");
  assert.deepEqual(classifyLainScriptLine("plain"), {type:"line",classes:["md-line"],text:"plain"});
  assert.deepEqual(classifyLainScriptLine(""), {type:"line",classes:["md-line"],text:""});
});
test("rejects non-string line input", () => { assert.throws(() => classifyLainScriptLine(null), TypeError); });
