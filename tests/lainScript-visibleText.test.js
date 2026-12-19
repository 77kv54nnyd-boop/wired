/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { visibleText } = require("../src/lainScript.js");

test("removes a recognized capsule header and returns its body", () => {
  const calls = [];
  const text = "[capsule 2027-04-03 09:30]\nprivate until then";
  assert.equal(visibleText(text, (value) => {
    calls.push(value);
    return { body: "private until then" };
  }), "private until then");
  assert.deepEqual(calls, [text]);
});

test("preserves ordinary text when no capsule is recognized", () => {
  const text = "ordinary post\nwith another line";
  assert.equal(visibleText(text, () => null), text);
});

test("preserves the existing empty-text fallback", () => {
  assert.equal(visibleText("", () => null), "");
  assert.equal(visibleText(null, () => null), "");
  assert.equal(visibleText(undefined, () => null), "");
});

test("returns an empty capsule body rather than the capsule header", () => {
  assert.equal(visibleText("[capsule 2027-04-03]\n", () => ({ body: "" })), "");
});
