/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { visibleBody } = require("../src/lainScript.js");

test("prefers a blog body and does not consult later parsers", () => {
  const calls = [];
  const result = visibleBody("post", (text) => { calls.push("blog:" + text); return { body: "blog body" }; },
    () => { calls.push("mail"); return { body: "mail body" }; },
    () => { calls.push("meta"); return "meta body"; });
  assert.equal(result, "blog body");
  assert.deepEqual(calls, ["blog:post"]);
});

test("uses the mail body when the blog parser does not match", () => {
  const calls = [];
  const result = visibleBody("mail post", () => { calls.push("blog"); return null; },
    (text) => { calls.push("mail:" + text); return { body: "mail body" }; },
    () => { calls.push("meta"); return "meta body"; });
  assert.equal(result, "mail body");
  assert.deepEqual(calls, ["blog", "mail:mail post"]);
});

test("uses metadata body when neither blog nor mail matches", () => {
  const calls = [];
  const result = visibleBody("metadata post", () => { calls.push("blog"); return null; },
    () => { calls.push("mail"); return null; },
    (text) => { calls.push("meta:" + text); return "metadata body"; });
  assert.equal(result, "metadata body");
  assert.deepEqual(calls, ["blog", "mail", "meta:metadata post"]);
});

test("returns the original text when no header parser matches", () => {
  const text = "ordinary post\nwith another line";
  assert.equal(visibleBody(text, () => null, () => null, () => null), text);
});

test("preserves an empty metadata body and empty original text", () => {
  assert.equal(visibleBody("header", () => null, () => null, () => ""), "");
  assert.equal(visibleBody("", () => null, () => null, () => null), "");
});
