/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure detection of Wired's encrypted-backup file format.
(function (root) {
  "use strict";

  const BACKUP_MAGIC = "LAINENC1";
  const BACKUP_HEADER = 40;

  function isEncryptedBackup(bytes) {
    if (bytes.length < BACKUP_HEADER + 16) return false;
    return new TextDecoder().decode(bytes.subarray(0, 8)) === BACKUP_MAGIC;
  }

  const api = Object.freeze({ BACKUP_MAGIC, BACKUP_HEADER, isEncryptedBackup });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainBackup = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
