/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the real ZIP and encrypted-backup functions from the browser app
// without evaluating its DOM-dependent startup code.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");

const source = fs.readFileSync(path.join(__dirname, "../src/wired.js"), "utf8");

function section(start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert.notEqual(from, -1, "source start marker exists: " + start);
  assert.notEqual(to, -1, "source end marker exists: " + end);
  return source.slice(from, to);
}

const zipSource = section("  function buildZip(entries) {", "  // Text, Word and EPUB exports.");
const readSource = section("  async function readZip(bytes, limit) {", "  const BACKUP_MIME =");
const cryptoSource = section("  const BACKUP_MAGIC = \"LAINENC1\";", "  // A dialog with an optional checkbox and password fields.");

function makeContext(extra = {}) {
  const context = vm.createContext({
    TextEncoder, TextDecoder, DataView, Uint8Array, Uint32Array, ArrayBuffer,
    Map, Blob, DecompressionStream, crypto: webcrypto,
    t: (key) => key,
    ...extra
  });
  vm.runInContext(zipSource + readSource + cryptoSource
    + "\nthis.api = { buildZip, readZip, isEncryptedBackup, encryptBackup, decryptBackup, BACKUP_HEADER, BACKUP_MIN_ITERATIONS, BACKUP_MAX_ITERATIONS };",
    context, { filename: "src/wired.js (ZIP and backup helpers)" });
  return context.api;
}

const api = makeContext();
const enc = (value) => new TextEncoder().encode(value);
const dec = (value) => new TextDecoder().decode(value);
const zipOf = (entries) => api.buildZip(entries.map(([name, value]) => ({ name, bytes: enc(value) })));

test("stored ZIP round-trips UTF-8 names, text and binary data", async () => {
  const zip = api.buildZip([
    { name: "posts/hello.txt", bytes: enc("Hello, 世界") },
    { name: "media/photo.bin", bytes: new Uint8Array([0, 1, 127, 128, 255]) }
  ]);
  const restored = await api.readZip(zip);
  assert.equal(dec(restored.get("posts/hello.txt")), "Hello, 世界");
  assert.deepEqual(Array.from(restored.get("media/photo.bin")), [0, 1, 127, 128, 255]);
  assert.equal(restored.size, 2);
});

test("ZIP reader rejects an invalid signature and a truncated archive", async () => {
  await assert.rejects(api.readZip(new Uint8Array(30)), /notBackupZip/);
  const zip = zipOf([["note.txt", "note"]]);
  await assert.rejects(api.readZip(zip.subarray(0, zip.length - 5)));
});

test("ZIP reader rejects path traversal names", async () => {
  const zip = zipOf([["safe.txt", "payload"]]);
  const changed = zip.slice();
  const needle = enc("safe.txt");
  const replacement = enc("../evil!");
  let hits = 0;
  for (let i = 0; i <= changed.length - needle.length; i++) {
    if (needle.every((byte, j) => changed[i + j] === byte)) {
      changed.set(replacement, i);
      hits++;
      i += needle.length - 1;
    }
  }
  assert.equal(hits, 2, "local and central directory names are both present");
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader rejects duplicate names", async () => {
  const zip = api.buildZip([
    { name: "same.txt", bytes: enc("first") },
    { name: "same.txt", bytes: enc("second") }
  ]);
  await assert.rejects(api.readZip(zip), /zipDamaged/);
});

test("ZIP reader verifies CRC before returning entry data", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const changed = zip.slice();
  const nameLength = new DataView(changed.buffer).getUint16(26, true);
  changed[30 + nameLength] ^= 0x01;
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader rejects inconsistent local-header metadata", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const changed = zip.slice();
  new DataView(changed.buffer).setUint32(14, 0, true);
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader enforces the caller's expanded-size budget", async () => {
  const zip = zipOf([["note.txt", "123456"]]);
  await assert.rejects(api.readZip(zip, 5), /backupTooLarge/);
});

test("ZIP reader rejects ZIP64 and multi-disk archive markers", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const zip64 = zip.slice();
  new DataView(zip64.buffer).setUint16(zip64.length - 22 + 10, 0xffff, true);
  await assert.rejects(api.readZip(zip64), /zipDamaged/);
  const multiDisk = zip.slice();
  new DataView(multiDisk.buffer).setUint16(multiDisk.length - 22 + 4, 1, true);
  await assert.rejects(api.readZip(multiDisk), /zipDamaged/);
});

test("encrypted backup round-trips and rejects a wrong password", async () => {
  const original = zipOf([["posts/one.txt", "secret backup"]]);
  const encrypted = await api.encryptBackup(original, "correct horse");
  assert.equal(api.isEncryptedBackup(encrypted), true);
  const decrypted = await api.decryptBackup(encrypted, "correct horse");
  assert.deepEqual(Array.from(decrypted), Array.from(original));
  await assert.rejects(api.decryptBackup(encrypted, "wrong password"), (error) => {
    assert.equal(error.wrongPassword, true);
    return true;
  });
});

test("encrypted backup rejects a tampered authenticated header and unsafe iteration count", async () => {
  const original = zipOf([["note.txt", "secret"]]);
  const encrypted = await api.encryptBackup(original, "password");
  const tampered = encrypted.slice();
  tampered[12] ^= 0x01;
  await assert.rejects(api.decryptBackup(tampered, "password"), (error) => error.wrongPassword === true);
  const invalidIterations = encrypted.slice();
  new DataView(invalidIterations.buffer).setUint32(8, api.BACKUP_MIN_ITERATIONS - 1, false);
  await assert.rejects(api.decryptBackup(invalidIterations, "password"), /backupDamaged/);
});

test("encrypted backup detection rejects short and unrelated files", () => {
  assert.equal(api.isEncryptedBackup(new Uint8Array(40)), false);
  assert.equal(api.isEncryptedBackup(enc("not an encrypted backup file")), false);
});
