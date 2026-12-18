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
const { recoveryText, recoveryBytes } = api;

test("exports a frozen API with both recovery-key helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["recoveryBytes", "recoveryText"]);
  assert.equal(typeof recoveryText, "function");
  assert.equal(typeof recoveryBytes, "function");
});

test("formats a 16-byte recovery key in four-character groups", () => {
  const key = Uint8Array.from({ length: 16 }, (_, i) => i);
  assert.equal(recoveryText(key), "AAAQ-EAYE-AUDA-OCAJ-BIFQ-YDIO-B4");
  assert.equal(recoveryText(new Uint8Array()), "");
});

test("encodes all byte values without losing high bits", () => {
  const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
  assert.deepEqual(recoveryBytes(recoveryText(bytes)), bytes);
});

test("round-trips a 16-byte key and preserves the established 26-character encoding", () => {
  const bytes = Uint8Array.from([0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255]);
  const text = recoveryText(bytes);
  assert.equal(text.replace(/-/g, "").length, 26);
  assert.deepEqual(recoveryBytes(text), bytes);
});

test("decoding is case-insensitive and ignores formatting separators", () => {
  const bytes = Uint8Array.from([0, 1, 2, 3, 250, 251, 252, 253, 254, 255]);
  const text = recoveryText(bytes);
  assert.deepEqual(recoveryBytes(text.toLowerCase()), bytes);
  assert.deepEqual(recoveryBytes("  " + text.toLowerCase().split("-").join(" / ") + "  "), bytes);
});

test("retains the existing behavior of filtering characters outside the Base32 alphabet", () => {
  const key = Uint8Array.from([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]);
  const encoded = recoveryText(key);
  assert.deepEqual(recoveryBytes(encoded.replace(/[A-Z2-7]/g, (ch) => ch).replace(/-/g, " ! ")), key);
  assert.deepEqual(recoveryBytes(""), new Uint8Array());
});

test("decoding ignores incomplete trailing Base32 bits as before", () => {
  assert.deepEqual(recoveryBytes("A"), new Uint8Array());
  assert.deepEqual(recoveryBytes("AAA"), Uint8Array.from([0, 0]));
});
