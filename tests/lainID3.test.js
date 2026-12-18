/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the reusable, browser-independent ID3 parser module directly.
const test = require("node:test");
const assert = require("node:assert/strict");
const { id3Text, id3Picture, readId3 } = require("../src/lainID3");

function syncsafe(value) {
  return [(value >> 21) & 0x7F, (value >> 14) & 0x7F, (value >> 7) & 0x7F, value & 0x7F];
}

function frame(id, payload, major = 4, flags = 0) {
  const size = major === 4
    ? syncsafe(payload.length)
    : [(payload.length >>> 24) & 0xFF, (payload.length >>> 16) & 0xFF, (payload.length >>> 8) & 0xFF, payload.length & 0xFF];
  return Uint8Array.from([...Buffer.from(id, "ascii"), ...size, 0, flags, ...payload]);
}

function tag(frames, major = 4) {
  const body = Buffer.concat(frames.map(frameBytes => Buffer.from(frameBytes)));
  return Uint8Array.from([0x49, 0x44, 0x33, major, 0, 0, ...syncsafe(body.length), ...body]).buffer;
}

function textFrame(id, value, encoding = 3, major = 4, flags = 0) {
  let payload;
  if (encoding === 0) payload = Buffer.from([0, ...Buffer.from(value, "latin1")]);
  else if (encoding === 1) payload = Buffer.concat([Buffer.from([1, 0xFF, 0xFE]), Buffer.from(value, "utf16le")]);
  else if (encoding === 2) {
    const little = Buffer.from(value, "utf16le");
    const big = Buffer.alloc(little.length);
    for (let i = 0; i < little.length; i += 2) {
      big[i] = little[i + 1];
      big[i + 1] = little[i];
    }
    payload = Buffer.concat([Buffer.from([2]), big]);
  } else payload = Buffer.from([3, ...Buffer.from(value, "utf8")]);
  return frame(id, payload, major, flags);
}

test("exports the three parser functions as a reusable module", () => {
  assert.equal(typeof id3Text, "function");
  assert.equal(typeof id3Picture, "function");
  assert.equal(typeof readId3, "function");
});

test("decodes Latin-1, UTF-16, UTF-16BE and UTF-8 text", () => {
  assert.equal(id3Text(Uint8Array.from([0, 0x63, 0x61, 0x66, 0xE9])), "café");
  assert.equal(id3Text(Uint8Array.from([1, 0xFF, 0xFE, 0x63, 0, 0x61, 0, 0x66, 0, 0xE9, 0])), "café");
  assert.equal(id3Text(Uint8Array.from([2, 0, 0x63, 0, 0x61, 0, 0x66, 0, 0xE9])), "café");
  assert.equal(id3Text(Uint8Array.from([3, ...Buffer.from("東京 🎵", "utf8")])), "東京 🎵");
});

test("reads ID3 v2.3 title, artist, album and TYER year", () => {
  assert.deepEqual(readId3(tag([
    textFrame("TIT2", "Café", 0, 3),
    textFrame("TPE1", "Björk", 1, 3),
    textFrame("TALB", "Début", 3, 3),
    textFrame("TYER", "1997", 0, 3)
  ], 3)), { title: "Café", artist: "Björk", album: "Début", year: "1997" });
});

test("reads ID3 v2.4 syncsafe frame sizes and TDRC year", () => {
  assert.deepEqual(readId3(tag([
    textFrame("TIT2", "東京", 3, 4),
    textFrame("TDRC", "2024-06-18", 3, 4)
  ])), { title: "東京", year: "2024" });
});

test("extracts JPEG and PNG APIC cover art", () => {
  const jpeg = Uint8Array.from([3, ...Buffer.from("image/jpeg"), 0, 3, ...Buffer.from("Front"), 0, 0xFF, 0xD8, 0xFF, 0xD9]);
  const png = Uint8Array.from([0, ...Buffer.from("image/png"), 0, 3, 0, 0x89, 0x50, 0x4E, 0x47]);
  const jpegCover = id3Picture(jpeg);
  const pngCover = id3Picture(png);
  assert.equal(jpegCover.mime, "image/jpeg");
  assert.deepEqual(Array.from(jpegCover.bytes), [0xFF, 0xD8, 0xFF, 0xD9]);
  assert.equal(pngCover.mime, "image/png");
  assert.deepEqual(Array.from(pngCover.bytes), [0x89, 0x50, 0x4E, 0x47]);
});

test("parses UTF-16 APIC descriptions and rejects unsupported image formats", () => {
  const payload = Buffer.concat([
    Buffer.from([1]), Buffer.from("image/jpeg"), Buffer.from([0, 3, 0xFF, 0xFE]),
    Buffer.from("Front", "utf16le"), Buffer.from([0, 0, 0xFF, 0xD8])
  ]);
  const cover = id3Picture(payload);
  assert.equal(cover.mime, "image/jpeg");
  assert.deepEqual(Array.from(cover.bytes), [0xFF, 0xD8]);
  assert.equal(id3Picture(Uint8Array.from([3, ...Buffer.from("image/gif"), 0, 3, 0, 0x47, 0x49])), null);
  assert.equal(id3Picture(Uint8Array.from([3, 0x69, 0x6D])), null);
});

test("uses the first valid APIC cover and omits missing metadata", () => {
  const first = [3, ...Buffer.from("image/jpeg"), 0, 3, 0, 0xFF, 0xD8, 1];
  const second = [3, ...Buffer.from("image/png"), 0, 3, 0, 0x89, 0x50, 2];
  const result = readId3(tag([frame("APIC", first), frame("APIC", second)]));
  assert.equal(result.cover.mime, "image/jpeg");
  assert.deepEqual(Array.from(result.cover.bytes), [0xFF, 0xD8, 1]);
  assert.equal(Object.hasOwn(result, "title"), false);
});

test("skips compressed and encrypted frames in ID3 v2.3 and v2.4", () => {
  const v23 = tag([
    textFrame("TIT2", "compressed", 3, 3, 0x80),
    textFrame("TPE1", "encrypted", 3, 3, 0x40),
    textFrame("TALB", "kept", 3, 3)
  ], 3);
  const v24 = tag([
    textFrame("TIT2", "compressed", 3, 4, 0x08),
    textFrame("TPE1", "encrypted", 3, 4, 0x04),
    textFrame("TALB", "kept", 3, 4)
  ], 4);
  assert.deepEqual(readId3(v23), { album: "kept" });
  assert.deepEqual(readId3(v24), { album: "kept" });
});

test("returns empty metadata for absent, truncated-header and unsupported-version tags", () => {
  assert.deepEqual(readId3(new ArrayBuffer(0)), {});
  assert.deepEqual(readId3(Uint8Array.from([0x49, 0x44, 0x33, 4]).buffer), {});
  assert.deepEqual(readId3(tag([], 2)), {});
  assert.deepEqual(readId3(new TextEncoder().encode("not an ID3 file").buffer), {});
});

test("bounds frame data to the declared tag length when a frame is truncated", () => {
  const bytes = Uint8Array.from([
    0x49, 0x44, 0x33, 4, 0, 0, ...syncsafe(12),
    ...Buffer.from("TIT2"), ...syncsafe(20), 0, 0, 3, 0x48, 0x69
  ]);
  assert.deepEqual(readId3(bytes.buffer), { title: "Hi" });
});
