/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure QR device-transfer framing and parsing, shared by Wired and Node tests.
(function (root) {
  "use strict";
  const TRANSFER_CHUNK = 976;

  function buildTransferFrames(bytes, session, fps = null) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError("bytes must be a Uint8Array");
    if (!/^[a-z0-9]{6}$/.test(session)) throw new TypeError("session must be six lowercase letters or digits");
    if (fps !== null && (!Number.isInteger(fps) || fps < 2 || fps > 20)) {
      throw new RangeError("fps must be null or an integer from 2 to 20");
    }
    const count = Math.max(1, Math.ceil(bytes.length / TRANSFER_CHUNK));
    const frames = [];
    for (let index = 0; index < count; index++) {
      const header = fps === null
        ? "WIRED2|" + session + "|" + (index + 1) + "|" + count + "|"
        : "WIRED3|" + session + "|" + (index + 1) + "|" + count + "|" + fps + "|";
      const head = new TextEncoder().encode(header);
      const part = bytes.subarray(index * TRANSFER_CHUNK, (index + 1) * TRANSFER_CHUNK);
      const frame = new Uint8Array(head.length + part.length);
      frame.set(head, 0);
      frame.set(part, head.length);
      frames.push(frame);
    }
    return frames;
  }

  function joinCodeParts(parts) {
    const pieces = [...parts.keys()].sort((first, second) => first - second).map((index) => parts.get(index));
    const bytes = new Uint8Array(pieces.reduce((count, part) => count + part.length, 0));
    let at = 0;
    for (const part of pieces) { bytes.set(part, at); at += part.length; }
    return bytes;
  }

  function parseCodeHeader(frame) {
    const head = new TextDecoder().decode(frame.subarray(0, 48));
    const wired2 = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(head);
    const wired3 = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(head);
    const match = wired2 || wired3;
    if (!match) return null;
    const index = Number(match[2]), total = Number(match[3]);
    const fps = wired3 ? Number(match[4]) : null;
    if (!Number.isSafeInteger(index) || !Number.isSafeInteger(total) ||
        index < 1 || total < 1 || index > total ||
        (wired3 && (!Number.isSafeInteger(fps) || fps < 2 || fps > 20))) return null;
    return { header: match[0], session: match[1], index, total, fps };
  }

  const api = Object.freeze({ TRANSFER_CHUNK, buildTransferFrames, joinCodeParts, parseCodeHeader });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainTransfer = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
