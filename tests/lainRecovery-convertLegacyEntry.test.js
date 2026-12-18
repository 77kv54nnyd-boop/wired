/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainRecovery.js");
const { convertLegacyEntry } = api;

test("exports a frozen API with legacy-entry conversion", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.equal(typeof convertLegacyEntry, "function");
});

test("preserves the legacy post time and text", () => {
  const entry = { time: 123, text: "hello" };
  assert.deepEqual(convertLegacyEntry(entry), {
    time: 123, text: "hello", emojis: [], photo: null, video: null, edited: false
  });
});

test("preserves populated legacy fields", () => {
  const entry = {
    time: "2026-12-18T12:00:00Z",
    text: "legacy post",
    emojis: ["🙂"],
    photo: "data:image/png;base64,AA==",
    video: "data:video/mp4;base64,AA==",
    edited: 1,
    ignored: "not part of the current post format"
  };
  assert.deepEqual(convertLegacyEntry(entry), {
    time: entry.time,
    text: entry.text,
    emojis: entry.emojis,
    photo: entry.photo,
    video: entry.video,
    edited: true
  });
});

test("uses defaults for missing or falsy legacy optional fields", () => {
  assert.deepEqual(convertLegacyEntry({
    time: 0, text: "", emojis: null, photo: "", video: undefined, edited: 0
  }), {
    time: 0, text: "", emojis: [], photo: null, video: null, edited: false
  });
});

test("does not mutate the legacy entry", () => {
  const entry = { time: 1, text: "unchanged", emojis: ["x"] };
  const before = structuredClone(entry);
  convertLegacyEntry(entry);
  assert.deepEqual(entry, before);
});
