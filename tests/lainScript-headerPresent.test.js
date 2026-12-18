/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { headerPresent } = require("../src/lainScript.js");

test("recognizes blog and mail headers in parser order", () => {
  const calls = [];
  assert.equal(headerPresent("post", (text) => { calls.push("blog:" + text); return {}; },
    () => { calls.push("mail"); return {}; }, () => { calls.push("meta"); return null; }), true);
  assert.deepEqual(calls, ["blog:post"]);
  calls.length = 0;
  assert.equal(headerPresent("mail", () => { calls.push("blog"); return null; },
    (text) => { calls.push("mail:" + text); return {}; }, () => { calls.push("meta"); return null; }), true);
  assert.deepEqual(calls, ["blog", "mail:mail"]);
});

test("recognizes a metadata header, including an empty metadata body", () => {
  const calls = [];
  assert.equal(headerPresent("meta", () => { calls.push("blog"); return null; },
    () => { calls.push("mail"); return null; }, (text) => { calls.push("meta:" + text); return ""; }), true);
  assert.deepEqual(calls, ["blog", "mail", "meta:meta"]);
});

test("recognizes partially entered Author and To headers", () => {
  for (const text of ["--\nAuthor:", "----\n author : ", "——\nTo: someone", "--\nTO:"]) {
    assert.equal(headerPresent(text, () => null, () => null, () => null), true, text);
  }
});

test("does not mistake ordinary text or unrelated fields for a header", () => {
  for (const text of ["", "ordinary post", "--\nSubject: hello", "----\nDate: today"]) {
    assert.equal(headerPresent(text, () => null, () => null, () => null), false, text);
  }
});
