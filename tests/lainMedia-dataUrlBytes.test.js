/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { dataUrlBytes } = require("../src/lainMedia.js");

test("decodes base64 data URL payloads into bytes", () => {
  const bytes = dataUrlBytes("data:application/octet-stream;base64,AAEC/f7/");
  assert.deepEqual([...bytes], [0, 1, 2, 253, 254, 255]);
  assert.ok(bytes instanceof Uint8Array);
});

test("decodes an empty data URL payload", () => {
  assert.deepEqual([...dataUrlBytes("data:text/plain;base64,")], []);
});

test("uses only the payload after the first comma", () => {
  assert.deepEqual([...dataUrlBytes("data:text/plain;charset=utf-8;base64,SGVsbG8=")], [72, 101, 108, 108, 111]);
});

test("preserves the original invalid-base64 error behavior", () => {
  assert.throws(() => dataUrlBytes("data:text/plain;base64,%%%"), { name: "InvalidCharacterError" });
});
