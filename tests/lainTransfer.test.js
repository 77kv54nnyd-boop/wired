/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainTransfer.js");
const { TRANSFER_CHUNK, buildTransferFrames, joinCodeParts, parseCodeHeader } = api;
const decoder = new TextDecoder();

test("exports a frozen API and preserves the 976-byte transfer chunk size", () => {
  assert.equal(TRANSFER_CHUNK, 976);
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["TRANSFER_CHUNK", "buildTransferFrames", "joinCodeParts", "parseCodeHeader"]);
});

test("builds and parses a single empty WIRED2 transfer frame", () => {
  const [frame] = buildTransferFrames(new Uint8Array(), "a1b2c3");
  assert.equal(decoder.decode(frame), "WIRED2|a1b2c3|1|1|");
  assert.deepEqual(parseCodeHeader(frame), {
    header: "WIRED2|a1b2c3|1|1|", session: "a1b2c3", index: 1, total: 1, fps: null
  });
});

test("splits WIRED2 backup bytes at the existing chunk boundary", () => {
  const bytes = Uint8Array.from({ length: TRANSFER_CHUNK + 17 }, (_, i) => i & 255);
  const frames = buildTransferFrames(bytes, "9z8y7x");
  assert.equal(frames.length, 2);
  assert.deepEqual(parseCodeHeader(frames[0]), {
    header: "WIRED2|9z8y7x|1|2|", session: "9z8y7x", index: 1, total: 2, fps: null
  });
  assert.deepEqual(parseCodeHeader(frames[1]), {
    header: "WIRED2|9z8y7x|2|2|", session: "9z8y7x", index: 2, total: 2, fps: null
  });
  assert.deepEqual(frames[0].subarray("WIRED2|9z8y7x|1|2|".length), bytes.subarray(0, TRANSFER_CHUNK));
  assert.deepEqual(frames[1].subarray("WIRED2|9z8y7x|2|2|".length), bytes.subarray(TRANSFER_CHUNK));
});

test("builds WIRED3 speed-test frames with supported FPS values", () => {
  for (const fps of [2, 8, 20]) {
    const [frame] = buildTransferFrames(Uint8Array.from([0, 255, 17]), "abc123", fps);
    assert.deepEqual(parseCodeHeader(frame), {
      header: `WIRED3|abc123|1|1|${fps}|`, session: "abc123", index: 1, total: 1, fps
    });
    assert.deepEqual(frame.subarray(`WIRED3|abc123|1|1|${fps}|`.length), Uint8Array.from([0, 255, 17]));
  }
});

test("rejects unrelated, malformed, out-of-range and unsafe headers", () => {
  const invalid = [
    "hello", "WIRED1|abc123|1|1|", "WIRED2|ABC123|1|1|", "WIRED2|abc12|1|1|",
    "WIRED2|abc123|0|1|", "WIRED2|abc123|2|1|", "WIRED2|abc123|1|0|",
    "WIRED2|abc123|9007199254740992|9007199254740992|",
    "WIRED3|abc123|1|1|1|", "WIRED3|abc123|1|1|21|",
    "WIRED3|abc123|1|1|999999999999999999999|"
  ];
  for (const value of invalid) assert.equal(parseCodeHeader(new TextEncoder().encode(value)), null, value);
});

test("validates frame bytes, session identifiers and speed values", () => {
  assert.throws(() => buildTransferFrames([1, 2], "abc123"), TypeError);
  assert.throws(() => buildTransferFrames(new Uint8Array(), "abc12"), TypeError);
  assert.throws(() => buildTransferFrames(new Uint8Array(), "ABC123"), TypeError);
  for (const fps of [1, 21, 2.5]) assert.throws(() => buildTransferFrames(new Uint8Array(), "abc123", fps), RangeError);
});

test("joins binary chunks in numeric order regardless of arrival order", () => {
  const original = Uint8Array.from([0, 255, 1, 128, 17, 42]);
  const parts = new Map([[3, original.slice(4)], [1, original.slice(0, 2)], [2, original.slice(2, 4)]]);
  assert.deepEqual(joinCodeParts(parts), original);
});

test("joining no received chunks returns an empty byte array", () => {
  assert.deepEqual(joinCodeParts(new Map()), new Uint8Array());
});

test("build/parse/join round-trip a multi-frame binary transfer", () => {
  const original = Uint8Array.from({ length: TRANSFER_CHUNK * 2 + 31 }, (_, i) => (i * 37) & 255);
  const frames = buildTransferFrames(original, "q1w2e3");
  const received = new Map();
  for (const frame of [...frames].reverse()) {
    const parsed = parseCodeHeader(frame);
    assert.ok(parsed);
    received.set(parsed.index, frame.slice(parsed.header.length));
  }
  assert.deepEqual(joinCodeParts(received), original);
});
