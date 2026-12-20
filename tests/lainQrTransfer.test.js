/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildCodes, makeQr, codeImage, codePixels } = require("../src/lainQrTransfer.js");
const { buildTransferFrames } = require("../src/lainTransfer.js");

function fakeQrFactory(typeNumber, level) {
  let payload = "";
  return {
    addData(value, mode) { payload = value; this.mode = mode; },
    make() { this.count = typeNumber ? 17 + 4 * typeNumber : 21 + 4 * Math.max(0, Math.ceil(payload.length / 30) - 1); },
    getModuleCount() { return this.count; },
    isDark(row, column) { return row === 0 && column === 0 || row === this.count - 1 && column === this.count - 1; },
    createDataURL(scale, margin) { return "data:image/png;payload=" + payload.length + ";scale=" + scale + ";margin=" + margin; }
  };
}

test("exports a frozen QR transfer API", () => {
  const api = require("../src/lainQrTransfer.js");
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["buildCodes", "codeImage", "codePixels", "makeQr"]);
});

test("makeQr preserves byte-mode payloads, including zero and high bytes", () => {
  const qr = makeQr(Uint8Array.from([0, 65, 127, 128, 255]), 3, fakeQrFactory);
  assert.equal(qr.mode, "Byte");
  assert.equal(qr.getModuleCount(), 29);
});

test("buildCodes preserves WIRED2 framing and chooses one common QR version", () => {
  const bytes = Uint8Array.from({ length: 976 + 60 }, (_, i) => i & 255);
  const codes = buildCodes({ bytes, session: "a1b2c3" }, null, { buildTransferFrames, qrcode: fakeQrFactory });
  assert.equal(codes.length, 2);
  assert.equal(codes.typeNumber, 34);
  assert.equal(codes[0].length > 976, true);
  assert.equal(new TextDecoder().decode(codes[0].subarray(0, "WIRED2|a1b2c3|1|2|".length)), "WIRED2|a1b2c3|1|2|");
  assert.equal(new TextDecoder().decode(codes[1].subarray(0, "WIRED2|a1b2c3|2|2|".length)), "WIRED2|a1b2c3|2|2|");
});

test("buildCodes preserves WIRED3 speed-test framing", () => {
  const codes = buildCodes({ bytes: Uint8Array.from([0, 255, 17]), session: "abc123" }, 12,
    { buildTransferFrames, qrcode: fakeQrFactory });
  const header = "WIRED3|abc123|1|1|12|";
  assert.equal(new TextDecoder().decode(codes[0].subarray(0, header.length)), header);
  assert.deepEqual(codes[0].subarray(header.length), Uint8Array.from([0, 255, 17]));
});

test("codeImage keeps the existing 6-pixel modules and four-module margin", () => {
  assert.equal(codeImage(Uint8Array.from([65, 66]), 2, fakeQrFactory),
    "data:image/png;payload=2;scale=6;margin=4");
});

test("codePixels centres and scales dark modules in the square output", () => {
  const qr = {
    getModuleCount: () => 2,
    isDark: (row, column) => row === 0 && column === 1
  };
  const pixels = codePixels(qr, 2, 6);
  assert.equal(pixels.length, 36);
  // A 4x4 QR footprint is centred with a one-pixel border on each side.
  for (let y = 1; y < 3; y++) {
    for (let x = 3; x < 5; x++) assert.equal(pixels[y * 6 + x], 1);
  }
  assert.equal(pixels.reduce((sum, value) => sum + value, 0), 4);
});

test("rejects invalid byte inputs and unavailable QR encoders", () => {
  assert.throws(() => makeQr([1, 2], 0, fakeQrFactory), TypeError);
  assert.throws(() => makeQr(new Uint8Array(), 0, null), /QR encoder unavailable/);
  assert.throws(() => buildCodes({ bytes: [1], session: "abc123" }, null,
    { buildTransferFrames, qrcode: fakeQrFactory }), /sealed.bytes/);
});
