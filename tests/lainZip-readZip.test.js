/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { makeZip, readZip } = require("../src/lainZip.js");
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const translate = (key) => key;
async function read(blob, limit) { return readZip(new Uint8Array(await blob.arrayBuffer()), limit, translate); }

test("readZip round-trips stored entries and UTF-8 filenames", async () => {
  const blob = makeZip([{ name: "posts/hello_日本語.txt", data: encoder.encode("Hello, 世界") }, { name: "media/empty.bin", data: new Uint8Array() }]);
  const files = await read(blob);
  assert.equal(decoder.decode(files.get("posts/hello_日本語.txt")), "Hello, 世界");
  assert.deepEqual(Array.from(files.get("media/empty.bin")), []);
  assert.equal(files.size, 2);
});

test("readZip accepts an empty archive", async () => { assert.equal((await read(makeZip([]))).size, 0); });

test("readZip rejects a missing ZIP signature and truncated data", async () => {
  await assert.rejects(read(new Blob([new Uint8Array(30)])), /notBackupZip/);
  const bytes = new Uint8Array(await makeZip([{ name: "note.txt", data: encoder.encode("note") }]).arrayBuffer());
  await assert.rejects(read(new Blob([bytes.subarray(0, bytes.length - 5)])));
});

test("readZip rejects path traversal and duplicate entry names", async () => {
  const bytes = new Uint8Array(await makeZip([{ name: "safe.txt", data: encoder.encode("payload") }]).arrayBuffer());
  const needle = encoder.encode("safe.txt"), replacement = encoder.encode("../evil!"), changed = bytes.slice();
  let hits = 0;
  for (let i = 0; i <= changed.length - needle.length; i++) if (needle.every((v,j)=>changed[i+j]===v)) { changed.set(replacement,i); hits++; i += needle.length-1; }
  assert.equal(hits, 2);
  await assert.rejects(read(new Blob([changed])), /zipDamaged/);
  const duplicate = makeZip([{name:"same.txt",data:encoder.encode("first")},{name:"same.txt",data:encoder.encode("second")}]);
  await assert.rejects(read(duplicate), /zipDamaged/);
});

test("readZip verifies CRC and local-header metadata", async () => {
  const original = new Uint8Array(await makeZip([{name:"note.txt",data:encoder.encode("payload")}]).arrayBuffer());
  const corrupted = original.slice(), nameLength = new DataView(corrupted.buffer).getUint16(26,true);
  corrupted[30+nameLength] ^= 1;
  await assert.rejects(read(new Blob([corrupted])), /zipDamaged/);
  const badHeader = original.slice(); new DataView(badHeader.buffer).setUint32(14,0,true);
  await assert.rejects(read(new Blob([badHeader])), /zipDamaged/);
});

test("readZip enforces expanded-size budgets and rejects ZIP64 markers", async () => {
  const blob = makeZip([{name:"note.txt",data:encoder.encode("123456")}]);
  await assert.rejects(read(blob,5), /backupTooLarge/);
  const bytes = new Uint8Array(await blob.arrayBuffer()); new DataView(bytes.buffer).setUint16(bytes.length-22+10,0xffff,true);
  await assert.rejects(read(new Blob([bytes])), /zipDamaged/);
});
