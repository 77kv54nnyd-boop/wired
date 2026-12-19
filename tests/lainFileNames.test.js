/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainFileNames.js");
const { lsNameNow } = api;

test("exports a frozen API with the filename generator", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api), ["lsNameNow"]);
  assert.equal(typeof lsNameNow, "function");
});

test("formats local date and time with zero-padded fields and the default extension", () => {
  const date = new Date(2026, 10, 3, 4, 5, 6);
  const names = new Set();
  assert.equal(lsNameNow(names, undefined, date), "03112026040506.ltext");
  assert.deepEqual([...names], ["03112026040506.ltext"]);
});

test("supports caller-provided extensions", () => {
  const date = new Date(2026, 0, 9, 8, 7, 6);
  assert.equal(lsNameNow(new Set(), ".ls", date), "09012026080706.ls");
  assert.equal(lsNameNow(new Set(), ".lcode", date), "09012026080706.lcode");
});

test("resolves same-second collisions and reserves every generated name", () => {
  const date = new Date(2026, 10, 30, 10, 19, 7);
  const names = new Set();
  assert.equal(lsNameNow(names, ".ls", date), "30112026101907.ls");
  assert.equal(lsNameNow(names, ".ls", date), "30112026101907-2.ls");
  assert.equal(lsNameNow(names, ".ls", date), "30112026101907-3.ls");
  assert.deepEqual([...names], [
    "30112026101907.ls",
    "30112026101907-2.ls",
    "30112026101907-3.ls"
  ]);
});

test("keeps independent name registries independent", () => {
  const date = new Date(2026, 5, 18, 12, 30, 0);
  const first = new Set();
  const second = new Set();
  assert.equal(lsNameNow(first, ".ltext", date), "18062026123000.ltext");
  assert.equal(lsNameNow(second, ".ltext", date), "18062026123000.ltext");
  assert.equal(lsNameNow(first, ".ltext", date), "18062026123000-2.ltext");
});
