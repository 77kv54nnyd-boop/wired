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
const { TRANSFER_CHUNK, MAX_TRANSFER_BYTES, MAX_TRANSFER_FRAMES, MAX_RECEIVE_PASSES, buildTransferFrames, joinCodeParts, joinCodeBlob, parseCodeHeader, createReceivePassTracker } = api;
const decoder = new TextDecoder();

test("exports a frozen API and preserves the 976-byte transfer chunk size", () => {
  assert.equal(TRANSFER_CHUNK, 976);
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["MAX_RECEIVE_PASSES", "MAX_TRANSFER_BYTES", "MAX_TRANSFER_FRAMES", "TRANSFER_CHUNK", "buildTransferFrames", "createReceivePassTracker", "joinCodeBlob", "joinCodeBlob", "joinCodeParts", "parseCodeHeader"]);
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

test("caps declared frame counts and individual QR payload sizes", () => {
  const tooMany = new TextEncoder().encode(`WIRED2|abc123|1|${MAX_TRANSFER_FRAMES + 1}|`);
  assert.equal(parseCodeHeader(tooMany), null);
  const header = "WIRED2|abc123|1|1|";
  const oversized = new Uint8Array(header.length + TRANSFER_CHUNK + 1);
  oversized.set(new TextEncoder().encode(header));
  assert.equal(parseCodeHeader(oversized), null);
  assert.equal(MAX_TRANSFER_BYTES, 64 * 1024 * 1024);
  assert.equal(MAX_RECEIVE_PASSES, 20);
});

test("rejects malformed or oversized chunk collections before joining", () => {
  assert.throws(() => joinCodeParts([]), TypeError);
  assert.throws(() => joinCodeParts(new Map([[1, [1, 2]]])), TypeError);
  assert.throws(() => joinCodeParts(new Map([[MAX_TRANSFER_FRAMES + 1, new Uint8Array()]])), RangeError);
  assert.throws(() => joinCodeParts(new Map([[1, new Uint8Array(TRANSFER_CHUNK + 1)]])), RangeError);
  const tooMany = new Map(Array.from({ length: MAX_TRANSFER_FRAMES + 1 }, (_, index) => [index + 1, new Uint8Array()]));
  assert.throws(() => joinCodeParts(tooMany), RangeError);
});

test("caps aggregate received bytes at the encrypted-backup limit", () => {
  const chunk = new Uint8Array(TRANSFER_CHUNK);
  const parts = new Map(Array.from({ length: MAX_TRANSFER_FRAMES }, (_, index) => [index + 1, chunk]));
  assert.throws(() => joinCodeParts(parts), /64 MiB limit/);
});

test("bounds QR receive pass history and releases completed pass Sets", () => {
  const tracker = createReceivePassTracker(4, 3);
  for (let index = 0; index < 10000; index++) tracker.note(index % 2 === 0 ? 1 : 2, null, index);
  assert.equal(tracker.count, 3);
  assert.equal(tracker.passes.length, 3);
  assert.equal(tracker.passes[0].ended, true);
  assert.equal(tracker.passes[0].seen, null);
  assert.equal(tracker.passes[1].seen, null);
  assert.equal(tracker.current, null);
  assert.equal(tracker.note(1, null, 10001), false);
  assert.equal(tracker.count, 3);
});

test("does not count duplicate frames twice within a receive pass", () => {
  const tracker = createReceivePassTracker(3, 3);
  assert.equal(tracker.note(1, 8, 10), true);
  assert.equal(tracker.note(1, 8, 11), false);
  assert.equal(tracker.note(2, 8, 12), true);
  assert.equal(tracker.count, 1);
  assert.equal(tracker.current.seen.size, 2);
  assert.equal(tracker.current.received, 2);
});

test("builds a Blob from complete ordered chunks without a joined Uint8Array", async () => {
  const original = Uint8Array.from({ length: TRANSFER_CHUNK * 2 + 7 }, (_, index) => index & 255);
  const parts = new Map([
    [3, original.slice(TRANSFER_CHUNK * 2)],
    [1, original.slice(0, TRANSFER_CHUNK)],
    [2, original.slice(TRANSFER_CHUNK, TRANSFER_CHUNK * 2)]
  ]);
  const blob = joinCodeBlob(parts, 3);
  assert.equal(blob.size, original.length);
  assert.equal(blob.type, "application/octet-stream");
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), original);
});

test("rejects incomplete, sparse, short-intermediate and oversized Blob transfers", () => {
  assert.throws(() => joinCodeBlob(new Map(), 1), RangeError);
  assert.throws(() => joinCodeBlob(new Map([[2, new Uint8Array([1])]]), 1), TypeError);
  assert.throws(() => joinCodeBlob(new Map([[1, new Uint8Array([1])], [2, new Uint8Array([2])]]), 2), RangeError);
  assert.throws(() => joinCodeBlob(new Map([[1, new Uint8Array(TRANSFER_CHUNK + 1)]]), 1), RangeError);
});

test("builds a Blob from complete ordered chunks without a joined Uint8Array", async () => {
  const original = Uint8Array.from({ length: TRANSFER_CHUNK * 2 + 7 }, (_, index) => index & 255);
  const parts = new Map([
    [3, original.slice(TRANSFER_CHUNK * 2)],
    [1, original.slice(0, TRANSFER_CHUNK)],
    [2, original.slice(TRANSFER_CHUNK, TRANSFER_CHUNK * 2)]
  ]);
  const blob = joinCodeBlob(parts, 3);
  assert.equal(blob.size, original.length);
  assert.equal(blob.type, "application/octet-stream");
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), original);
});

test("rejects incomplete, sparse, short-intermediate and oversized Blob transfers", () => {
  assert.throws(() => joinCodeBlob(new Map(), 1), RangeError);
  assert.throws(() => joinCodeBlob(new Map([[2, new Uint8Array([1])]]), 1), TypeError);
  assert.throws(() => joinCodeBlob(new Map([[1, new Uint8Array([1])], [2, new Uint8Array([2])]]), 2), RangeError);
  assert.throws(() => joinCodeBlob(new Map([[1, new Uint8Array(TRANSFER_CHUNK + 1)]]), 1), RangeError);
});
