/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainBackup.js");
const { mixedPostOf } = api;

test("creates a mixed post with its ID, empty text and media map", () => {
  const mixed = new Map();
  const post = mixedPostOf(mixed, "post_0001");
  assert.deepEqual(post, { id: "post_0001", text: "", media: {} });
  assert.equal(mixed.get("post_0001"), post);
});

test("returns the same grouped post for repeated IDs", () => {
  const mixed = new Map();
  const first = mixedPostOf(mixed, "post_0002");
  first.text = "post text";
  first.media.picture = { bytes: new Uint8Array([1, 2, 3]), name: "photo.jpg" };
  const second = mixedPostOf(mixed, "post_0002");
  assert.equal(second, first);
  assert.equal(second.text, "post text");
  assert.deepEqual(second.media.picture, { bytes: new Uint8Array([1, 2, 3]), name: "photo.jpg" });
  assert.equal(mixed.size, 1);
});

test("keeps different IDs in separate post records", () => {
  const mixed = new Map();
  const first = mixedPostOf(mixed, "post_0001");
  const second = mixedPostOf(mixed, "post_0002");
  assert.notEqual(first, second);
  assert.notEqual(first.media, second.media);
  assert.deepEqual([...mixed.keys()], ["post_0001", "post_0002"]);
});

test("preserves an existing map entry without replacing it", () => {
  const mixed = new Map([["post_0003", { id: "post_0003", text: "existing", media: { pdf: "kept" } }]]);
  const existing = mixed.get("post_0003");
  assert.equal(mixedPostOf(mixed, "post_0003"), existing);
  assert.equal(mixed.size, 1);
  assert.deepEqual(existing, { id: "post_0003", text: "existing", media: { pdf: "kept" } });
});

test("exports the helper through the frozen backup API", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof mixedPostOf, "function");
});
