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
const { codeBlocksOf } = api;

test("exports codeBlocksOf as part of the frozen LainScript API", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof codeBlocksOf, "function");
});

test("extracts one code block and preserves its contents", () => {
  assert.deepEqual(codeBlocksOf("before\n{{\nconst answer = 42;\n}}\nafter"), ["const answer = 42;"]);
});

test("extracts multiple blocks in document order", () => {
  const source = "{{\nfirst\n}}\nmiddle\n{{\nsecond\nthird\n}}";
  assert.deepEqual(codeBlocksOf(source), ["first", "second\nthird"]);
});

test("accepts whitespace around delimiter lines and empty blocks", () => {
  assert.deepEqual(codeBlocksOf("  {{  \n  }}  \n\t{{\nvalue\n\t}}"), ["", "value"]);
});

test("treats nested-looking openers as code content until the next closer", () => {
  assert.deepEqual(codeBlocksOf("{{\nouter\n{{\ninner\n}}\nafter"), ["outer\n{{\ninner"]);
});

test("ignores unmatched openers and stray closing delimiters", () => {
  assert.deepEqual(codeBlocksOf("}}\nplain\n{{\nunfinished\n{{\n}}"), ["unfinished\n{{"]);
  assert.deepEqual(codeBlocksOf("{{\nunfinished"), []);
  assert.deepEqual(codeBlocksOf("plain\n}}"), []);
});

test("handles empty, nullish, and non-string inputs consistently", () => {
  assert.deepEqual(codeBlocksOf(""), []);
  assert.deepEqual(codeBlocksOf(null), []);
  assert.deepEqual(codeBlocksOf(undefined), []);
  assert.deepEqual(codeBlocksOf(123), []);
});

test("handles large input with many unmatched openers", () => {
  const source = Array.from({ length: 20000 }, (_, index) => index % 2 ? "{{" : "payload").join("\n");
  assert.deepEqual(codeBlocksOf(source), []);
  assert.deepEqual(codeBlocksOf(source + "\n}}"), [source.slice(source.indexOf("\n") + 1)]);
});
