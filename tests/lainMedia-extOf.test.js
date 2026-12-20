/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * For non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { extOf } = require("../src/lainMedia.js");

test("derives backup extensions from MIME subtypes", () => {
  const mime = (src) => ({ photo: "image/jpeg", video: "video/quicktime", audio: "audio/mpeg", pdf: "application/pdf" })[src] || "";
  assert.equal(extOf("photo", ".bin", mime), ".jpg");
  assert.equal(extOf("video", ".bin", mime), ".mov");
  assert.equal(extOf("audio", ".bin", mime), ".mp3");
  assert.equal(extOf("pdf", ".bin", mime), ".pdf");
});

test("uses the supplied fallback when MIME lookup is empty", () => {
  let received = null;
  assert.equal(extOf("missing", ".fallback", (src) => { received = src; return ""; }), ".fallback");
  assert.equal(received, "missing");
});

test("preserves the existing bin subtype fallback and frozen API export", () => {
  assert.equal(extOf("unknown", ".fallback", () => "application/"), ".bin");
  const api = require("../src/lainMedia.js");
  assert.equal(api.extOf, extOf);
  assert.equal(Object.isFrozen(api), true);
});
