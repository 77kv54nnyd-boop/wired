/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * For non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { dataUrlToBlob } = require("../src/lainMedia.js");

test("converts base64 data URL bytes into a Blob without changing byte values", async () => {
  const blob = dataUrlToBlob("data:application/octet-stream;base64,AP8Q", () => "application/octet-stream");
  assert.equal(blob instanceof Blob, true);
  assert.equal(blob.type, "application/octet-stream");
  assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [0, 255, 16]);
});

test("uses the MIME lookup supplied by the caller", () => {
  const dataUrl = "data:image/svg+xml;charset=utf-8;base64,PHN2Zy8+";
  let received = "";
  const blob = dataUrlToBlob(dataUrl, (value) => {
    received = value;
    return "image/svg+xml";
  });
  assert.equal(received, dataUrl);
  assert.equal(blob.type, "image/svg+xml");
});

test("exposes dataUrlToBlob through the frozen media API", () => {
  const api = require("../src/lainMedia.js");
  assert.equal(api.dataUrlToBlob, dataUrlToBlob);
  assert.equal(Object.isFrozen(api), true);
});
