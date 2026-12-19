/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { blogDateTime } = require("../src/lainScript.js");

test("combines a blog date and time with one separating space", () => {
  assert.equal(blogDateTime({ date: "19 December 2026", time: "09:45" }), "19 December 2026 09:45");
});

test("returns the date unchanged when the blog has no time", () => {
  assert.equal(blogDateTime({ date: "19 December 2026", time: "" }), "19 December 2026");
  assert.equal(blogDateTime({ date: "19 December 2026" }), "19 December 2026");
});

test("treats null and undefined time values as absent", () => {
  const date = "19 December 2026";
  assert.equal(blogDateTime({ date, time: null }), date);
  assert.equal(blogDateTime({ date, time: undefined }), date);
});

test("preserves whitespace in a present time value", () => {
  assert.equal(blogDateTime({ date: "  19 December 2026  ", time: " 09:45 " }), "  19 December 2026    09:45 ");
  assert.equal(blogDateTime({ date: "19 December 2026", time: "   " }), "19 December 2026    ");
});

test("preserves Unicode date and time text exactly", () => {
  assert.equal(blogDateTime({ date: "２０２６年１２月１９日 📅", time: "午前９:４５ 🕘" }), "２０２６年１２月１９日 📅 午前９:４５ 🕘");
  assert.equal(blogDateTime({ date: "19 décembre 2026 — café", time: "09:45 CET" }), "19 décembre 2026 — café 09:45 CET");
});

test("treats numeric zero as an absent time", () => {
  assert.equal(blogDateTime({ date: "19 December 2026", time: 0 }), "19 December 2026");
});

test("preserves null date values according to the existing formatter contract", () => {
  assert.equal(blogDateTime({ date: null }), null);
  assert.equal(blogDateTime({ date: null, time: "09:45" }), "null 09:45");
});
