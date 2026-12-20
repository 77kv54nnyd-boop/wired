/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveMediaRefs } = require("../src/lainMedia.js");

test("replaces references when their media URL is available", () => {
  const entries = [{ photo: "lainDB:photo-1", video: "lainDB:video-1" }];
  const urls = new Map([["photo-1", "blob:photo"], ["video-1", "blob:video"]]);
  assert.equal(resolveMediaRefs(entries, urls), entries);
  assert.deepEqual(entries, [{ photo: "blob:photo", video: "blob:video" }]);
});

test("keeps references whose media keys are unavailable", () => {
  const entries = [{ photo: "lainDB:missing", audio: "lainDB:audio-1" }];
  const urls = new Map([["audio-1", "blob:audio"]]);
  resolveMediaRefs(entries, urls);
  assert.deepEqual(entries, [{ photo: "lainDB:missing", audio: "blob:audio" }]);
});

test("ignores ordinary strings and non-string media values", () => {
  const entries = [{ photo: "https://example.com/photo.jpg", video: null, audio: 42 }];
  resolveMediaRefs(entries, new Map([["photo.jpg", "blob:photo"]]));
  assert.deepEqual(entries, [{ photo: "https://example.com/photo.jpg", video: null, audio: 42 }]);
});

test("resolves every supported media field", () => {
  const fields = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
  const urls = new Map(fields.map((field) => [field, "blob:" + field]));
  const entry = Object.fromEntries(fields.map((field) => [field, "lainDB:" + field]));
  resolveMediaRefs([entry], urls);
  assert.deepEqual(entry, Object.fromEntries(fields.map((field) => [field, "blob:" + field])));
});

test("does not alter the supplied URL map", () => {
  const urls = new Map([["photo", "blob:photo"]]);
  resolveMediaRefs([{ photo: "lainDB:photo" }], urls);
  assert.deepEqual([...urls], [["photo", "blob:photo"]]);
});
