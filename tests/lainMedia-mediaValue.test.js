/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainMedia.js");
const { mediaValue } = api;

test("builds a media value with the detected MIME type", () => {
  const calls = [];
  const mimeOf = (src) => { calls.push(src); return "image/webp"; };
  assert.deepEqual(mediaValue("data:image/webp;base64,AA==", "image/jpeg", mimeOf), {
    mime: "image/webp",
    data: "data:image/webp;base64,AA=="
  });
  assert.deepEqual(calls, ["data:image/webp;base64,AA=="]);
});

test("uses the supplied fallback when MIME lookup is empty", () => {
  assert.deepEqual(mediaValue("unknown", "application/pdf", () => ""), {
    mime: "application/pdf",
    data: "unknown"
  });
});

test("preserves an empty fallback and exports mediaValue in the frozen API", () => {
  assert.deepEqual(mediaValue("unknown", "", () => ""), { mime: "", data: "unknown" });
  assert.equal(typeof mediaValue, "function");
  assert.equal(api.mediaValue, mediaValue);
  assert.equal(Object.isFrozen(api), true);
});
