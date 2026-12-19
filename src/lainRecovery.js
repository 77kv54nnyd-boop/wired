/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure recovery-key encoding and decoding, shared by Wired and Node tests.
(function (root) {
  "use strict";
  const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const DB_MARK = "⁣db1:";

  function isDbSealed(text) {
    return typeof text === "string" && text.startsWith(DB_MARK);
  }

  // A 16-byte recovery key, written as 26 letters and digits in groups of four.
  function recoveryText(bytes) {
    let bits = 0, value = 0, out = "";
    for (const byte of bytes) {
      value = (value << 8) | byte; bits += 8;
      while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits > 0) out += B32[(value << (5 - bits)) & 31];
    const groups = out.match(/.{1,4}/g);
    return groups ? groups.join("-") : "";
  }

  function recoveryBytes(text) {
    const text2 = String(text).toUpperCase().replace(/[^A-Z2-7]/g, "");
    const out = [];
    let bits = 0, value = 0;
    for (const ch of text2) {
      value = (value << 5) | B32.indexOf(ch); bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }


  // Builds the one-line summary of a restore using the caller's translation function.
  function restoreSummaryText(translate, posts, files, skipped) {
    const parts = [];
    parts.push(translate(posts === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", posts));
    parts.push(translate(files === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", files));
    if (skipped) parts.push(translate(skipped === 1 ? "skippedOne" : "skippedMany").replace("{n}", skipped));
    return parts.join(", ") + ".";
  }

    // Converts a post saved under the legacy key into the current format.
  function convertLegacyEntry(entry) {
    return {
      time: entry.time,
      text: entry.text,
      emojis: entry.emojis || [],
      photo: entry.photo || null,
      video: entry.video || null,
      edited: !!entry.edited
    };
  }

  const api = Object.freeze({ DB_MARK, recoveryText, recoveryBytes, restoreSummaryText, convertLegacyEntry, isDbSealed });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainRecovery = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
