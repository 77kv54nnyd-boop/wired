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
