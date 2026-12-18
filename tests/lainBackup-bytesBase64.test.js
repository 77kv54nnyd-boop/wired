/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { bytesToB64, b64ToBytes } = require("../src/lainBackup.js");

test("backup base64 helpers round-trip empty bytes", () => {
  const bytes = new Uint8Array();
  assert.equal(bytesToB64(bytes), "");
  assert.deepEqual(b64ToBytes(""), bytes);
});

test("backup base64 helpers round-trip every byte value", () => {
  const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
  const encoded = bytesToB64(bytes);
  assert.equal(encoded, Buffer.from(bytes).toString("base64"));
  assert.deepEqual(b64ToBytes(encoded), bytes);
});

test("backup base64 helpers preserve arbitrary binary payloads", () => {
  const bytes = new Uint8Array([0, 0, 1, 2, 127, 128, 254, 255, 0, 42]);
  const encoded = bytesToB64(bytes);
  assert.deepEqual(b64ToBytes(encoded), bytes);
});
