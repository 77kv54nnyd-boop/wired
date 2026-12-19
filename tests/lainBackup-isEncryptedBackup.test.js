/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainBackup.js");
const { BACKUP_MAGIC, BACKUP_HEADER, isEncryptedBackup } = api;

test("exports a frozen API with encrypted-backup format constants and detector", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["BACKUP_HEADER", "BACKUP_ITERATIONS", "BACKUP_MAGIC", "BACKUP_MAX_ITERATIONS", "BACKUP_MIN_ITERATIONS", "b64ToBytes", "bytesToB64", "decryptBackup", "deriveBackupKey", "encryptBackup", "isEncryptedBackup", "mixedPostOf"]);
  assert.equal(BACKUP_MAGIC, "LAINENC1");
  assert.equal(BACKUP_HEADER, 40);
  assert.equal(api.BACKUP_ITERATIONS, 600000);
  assert.equal(api.BACKUP_MIN_ITERATIONS, 100000);
  assert.equal(api.BACKUP_MAX_ITERATIONS, 2000000);
  assert.equal(typeof isEncryptedBackup, "function");
});

test("recognizes an encrypted backup with a complete header and authentication tag", () => {
  const bytes = new Uint8Array(BACKUP_HEADER + 16);
  bytes.set(new TextEncoder().encode(BACKUP_MAGIC));
  assert.equal(isEncryptedBackup(bytes), true);
});

test("rejects files shorter than the minimum encrypted-backup length", () => {
  const bytes = new Uint8Array(BACKUP_HEADER + 15);
  bytes.set(new TextEncoder().encode(BACKUP_MAGIC));
  assert.equal(isEncryptedBackup(bytes), false);
  assert.equal(isEncryptedBackup(new Uint8Array(0)), false);
});

test("rejects files with an unrelated magic header", () => {
  const bytes = new Uint8Array(BACKUP_HEADER + 16);
  bytes.set(new TextEncoder().encode("NOTENC01"));
  assert.equal(isEncryptedBackup(bytes), false);
});

test("checks only the eight-byte magic prefix and accepts typed-array views", () => {
  const backing = new Uint8Array(BACKUP_HEADER + 20);
  backing.set(new TextEncoder().encode(BACKUP_MAGIC), 3);
  assert.equal(isEncryptedBackup(backing.subarray(3, 3 + BACKUP_HEADER + 16)), true);
});
