/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { MEDIA_FIELDS, mediaKeysIn } = require("../src/lainMedia.js");

test("examines every supported media field", () => {
  const posts = MEDIA_FIELDS.map((field, index) => ({ [field]: "lainDB:key-" + index }));
  assert.deepEqual([...mediaKeysIn(posts)], MEDIA_FIELDS.map((_, index) => "key-" + index));
});

test("collects distinct keys across posts and fields", () => {
  const posts = [
    { photo: "lainDB:shared", video: "lainDB:video-1", audio: "lainDB:audio-1" },
    { pdf: "lainDB:shared", audioCover: "lainDB:audio-1", videoThumb: "lainDB:thumb-1" }
  ];
  assert.deepEqual([...mediaKeysIn(posts)], ["shared", "video-1", "audio-1", "thumb-1"]);
});

test("ignores inline data, blob URLs, ordinary strings and non-string values", () => {
  const posts = [{
    photo: "data:image/png;base64,abc",
    video: "blob:https://example.test/id",
    pdf: "document.pdf",
    audio: 42,
    audioCover: null,
    videoThumb: undefined
  }];
  assert.deepEqual([...mediaKeysIn(posts)], []);
});

test("matches only the exact LainDB reference prefix", () => {
  const posts = [{
    photo: "LAINDB:upper",
    video: "lainDBX:wrong",
    pdf: "prefix-lainDB:wrong",
    audio: "lainDB:valid"
  }];
  assert.deepEqual([...mediaKeysIn(posts)], ["valid"]);
});

test("deduplicates repeated references and preserves an empty suffix", () => {
  const posts = [
    { photo: "lainDB:", video: "lainDB:same" },
    { pdf: "lainDB:same" }
  ];
  assert.deepEqual([...mediaKeysIn(posts)], ["", "same"]);
});

test("returns an empty Set for an empty post list", () => {
  const result = mediaKeysIn([]);
  assert.ok(result instanceof Set);
  assert.equal(result.size, 0);
});

test("exposes an immutable field list and frozen API", () => {
  const api = require("../src/lainMedia.js");
  assert.equal(Object.isFrozen(api), true);
  assert.equal(Object.isFrozen(MEDIA_FIELDS), true);
  assert.deepEqual(MEDIA_FIELDS, ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"]);
});
