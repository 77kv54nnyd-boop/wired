/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure helpers for Wired's encrypted-backup file format and cryptography.
(function (root) {
  "use strict";

  const BACKUP_MAGIC = "LAINENC1";
  const BACKUP_HEADER = 40;
  const BACKUP_ITERATIONS = 600000;
  const BACKUP_MIN_ITERATIONS = 100000;
  const BACKUP_MAX_ITERATIONS = 2000000;

  function isEncryptedBackup(bytes) {
    if (!bytes || bytes.length < BACKUP_HEADER + 16) return false;
    return new TextDecoder().decode(bytes.subarray(0, 8)) === BACKUP_MAGIC;
  }

  function backupMessage(options, key) {
    return options && options.messages && options.messages[key] !== undefined
      ? options.messages[key]
      : key;
  }

  function deriveBackupKey(password, salt, iterations, usage, cryptoApi = root.crypto) {
    if (!cryptoApi || !cryptoApi.subtle) throw new Error("WebCrypto unavailable");
    return cryptoApi.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"])
      .then((base) => cryptoApi.subtle.deriveKey(
        { name: "PBKDF2", salt: salt, iterations: iterations, hash: "SHA-256" },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        [usage]
      ));
  }

  // options.crypto and options.randomBytes are injectable for deterministic, browser-free tests.
  async function encryptBackup(bytes, password, options = {}) {
    const cryptoApi = options.crypto || root.crypto;
    const iterations = options.iterations === undefined ? BACKUP_ITERATIONS : options.iterations;
    if (!Number.isInteger(iterations) || iterations < BACKUP_MIN_ITERATIONS || iterations > BACKUP_MAX_ITERATIONS) {
      throw new Error(backupMessage(options, "backupDamaged"));
    }
    if (!cryptoApi || !cryptoApi.subtle || typeof cryptoApi.getRandomValues !== "function") {
      throw new Error("WebCrypto unavailable");
    }
    const randomBytes = options.randomBytes || ((target) => cryptoApi.getRandomValues(target));
    const header = new Uint8Array(BACKUP_HEADER);
    header.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
    new DataView(header.buffer).setUint32(8, iterations, false);
    randomBytes(header.subarray(12, 28));
    randomBytes(header.subarray(28, 40));
    const key = await deriveBackupKey(password, header.subarray(12, 28), iterations, "encrypt", cryptoApi);
    const cipher = new Uint8Array(await cryptoApi.subtle.encrypt(
      { name: "AES-GCM", iv: header.subarray(28, 40), additionalData: header, tagLength: 128 },
      key,
      bytes
    ));
    const out = new Uint8Array(BACKUP_HEADER + cipher.length);
    out.set(header, 0);
    out.set(cipher, BACKUP_HEADER);
    return out;
  }

  async function decryptBackup(bytes, password, options = {}) {
    if (!isEncryptedBackup(bytes)) throw new Error(backupMessage(options, "notEncryptedBackup"));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const iterations = view.getUint32(8, false);
    if (iterations < BACKUP_MIN_ITERATIONS || iterations > BACKUP_MAX_ITERATIONS) {
      throw new Error(backupMessage(options, "backupDamaged"));
    }
    const cryptoApi = options.crypto || root.crypto;
    if (!cryptoApi || !cryptoApi.subtle) throw new Error("WebCrypto unavailable");
    const header = bytes.subarray(0, BACKUP_HEADER);
    const key = await deriveBackupKey(password, bytes.subarray(12, 28), iterations, "decrypt", cryptoApi);
    try {
      return new Uint8Array(await cryptoApi.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.subarray(28, 40), additionalData: header, tagLength: 128 },
        key,
        bytes.subarray(BACKUP_HEADER)
      ));
    } catch {
      const err = new Error(backupMessage(options, "wrongPassword"));
      err.wrongPassword = true;
      throw err;
    }
  }

  // Encode binary bytes as base64 without changing their byte values.
  function bytesToB64(bytes) {
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    return btoa(text);
  }

  // Decode base64 into a byte array.
  function b64ToBytes(text) {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  }

  // Get or create the grouped mixed-media post for one backup entry ID.
  function mixedPostOf(mixed, id) {
    if (!mixed.has(id)) mixed.set(id, { id: id, text: "", media: {} });
    return mixed.get(id);
  }

  const api = Object.freeze({
    BACKUP_MAGIC, BACKUP_HEADER, BACKUP_ITERATIONS, BACKUP_MIN_ITERATIONS, BACKUP_MAX_ITERATIONS,
    isEncryptedBackup, deriveBackupKey, encryptBackup, decryptBackup, bytesToB64, b64ToBytes, mixedPostOf
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainBackup = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
