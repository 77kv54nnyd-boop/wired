/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * For non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { mimeOf } = require("../src/lainMedia.js");

test("returns the MIME type of a Blob", () => {
  assert.equal(mimeOf(new Blob(["image"], { type: "image/png" })), "image/png");
});

test("returns the MIME type recorded for a known Blob URL", () => {
  const mediaInfo = new Map([["blob:known", { mime: "audio/mpeg" }]]);
  assert.equal(mimeOf("blob:known", mediaInfo), "audio/mpeg");
});

test("reads the MIME type from a data URL", () => {
  assert.equal(mimeOf("data:application/pdf;base64,JVBERi0="), "application/pdf");
  assert.equal(mimeOf("data:image/svg+xml;charset=utf-8,abc"), "image/svg+xml");
});

test("returns an empty string for unknown URLs and values without a media type", () => {
  assert.equal(mimeOf("blob:unknown", new Map()), "");
  assert.equal(mimeOf("https://example.test/file.png", new Map()), "");
  assert.equal(mimeOf(null, new Map()), "");
});

test("preserves string conversion fallback for non-string values", () => {
  assert.equal(mimeOf({ toString: () => "data:text/plain,hello" }), "text/plain");
});

test("exposes mimeOf through the frozen media API", () => {
  const api = require("../src/lainMedia.js");
  assert.equal(api.mimeOf, mimeOf);
  assert.equal(Object.isFrozen(api), true);
});
