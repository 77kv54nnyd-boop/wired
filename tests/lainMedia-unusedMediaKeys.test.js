/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { unusedMediaKeys } = require("../src/lainMedia.js");

test("returns no keys when there are no stored media keys", () => {
  assert.deepEqual(unusedMediaKeys([], new Set()), []);
});

test("returns no keys when every stored key is referenced", () => {
  assert.deepEqual(unusedMediaKeys(["photo", "video"], new Set(["photo", "video"])), []);
});

test("returns every stored key when none are referenced", () => {
  assert.deepEqual(unusedMediaKeys(["photo", "video"], new Set()), ["photo", "video"]);
});

test("returns only unreferenced keys from a mixed set", () => {
  assert.deepEqual(unusedMediaKeys(["photo", "video", "audio", "pdf"], new Set(["video", "pdf"])), ["photo", "audio"]);
});

test("preserves stored-key order and handles duplicate stored keys", () => {
  assert.deepEqual(unusedMediaKeys(["old", "used", "old"], new Set(["used"])), ["old", "old"]);
});

test("does not mutate the supplied key collection or used-key set", () => {
  const keys = ["old", "used"];
  const used = new Set(["used"]);
  unusedMediaKeys(keys, used);
  assert.deepEqual(keys, ["old", "used"]);
  assert.deepEqual([...used], ["used"]);
});
