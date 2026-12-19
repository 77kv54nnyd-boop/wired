/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { capitalized } = require("../src/lainUtils.js");

test("capitalizes only the first character", () => {
  assert.equal(capitalized("january"), "January");
  assert.equal(capitalized("hello WORLD"), "Hello WORLD");
  assert.equal(capitalized("éclair"), "Éclair");
});

test("preserves empty strings and already-capitalized text", () => {
  assert.equal(capitalized(""), "");
  assert.equal(capitalized("January"), "January");
});
