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
  // Match the encrypted-backup file limit enforced by the restore flow.
  const MAX_TRANSFER_BYTES = 64 * 1024 * 1024;
  const MAX_TRANSFER_FRAMES = Math.ceil(MAX_TRANSFER_BYTES / TRANSFER_CHUNK);
  const MAX_RECEIVE_PASSES = 20;

  function buildTransferFrames(bytes, session, fps = null) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError("bytes must be a Uint8Array");
    if (!/^[a-z0-9]{6}$/.test(session)) throw new TypeError("session must be six lowercase letters or digits");
    if (fps !== null && (!Number.isInteger(fps) || fps < 2 || fps > 20)) {
      throw new RangeError("fps must be null or an integer from 2 to 20");
    }
    if (bytes.length > MAX_TRANSFER_BYTES) throw new RangeError("transfer exceeds the 64 MiB limit");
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
    if (!(parts instanceof Map)) throw new TypeError("parts must be a Map");
    if (parts.size > MAX_TRANSFER_FRAMES) throw new RangeError("too many transfer frames");
    let totalBytes = 0;
    for (const [index, part] of parts) {
      if (!Number.isSafeInteger(index) || index < 1 || index > MAX_TRANSFER_FRAMES) throw new RangeError("invalid transfer frame index");
      if (!(part instanceof Uint8Array)) throw new TypeError("transfer chunks must be Uint8Arrays");
      if (part.length > TRANSFER_CHUNK) throw new RangeError("transfer chunk is too large");
      totalBytes += part.length;
      if (totalBytes > MAX_TRANSFER_BYTES) throw new RangeError("transfer exceeds the 64 MiB limit");
    }
    const pieces = [...parts.keys()].sort((first, second) => first - second).map((index) => parts.get(index));
    const bytes = new Uint8Array(totalBytes);
    let at = 0;
    for (const part of pieces) { bytes.set(part, at); at += part.length; }
    return bytes;
  }

  function parseCodeHeader(frame) {
    if (!(frame instanceof Uint8Array)) return null;
    const head = new TextDecoder().decode(frame.subarray(0, 48));
    const wired2 = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(head);
    const wired3 = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(head);
    const match = wired2 || wired3;
    if (!match) return null;
    const index = Number(match[2]), total = Number(match[3]);
    const fps = wired3 ? Number(match[4]) : null;
    if (!Number.isSafeInteger(index) || !Number.isSafeInteger(total) ||
        index < 1 || total < 1 || total > MAX_TRANSFER_FRAMES || index > total ||
        frame.length > match[0].length + TRANSFER_CHUNK ||
        (wired3 && (!Number.isSafeInteger(fps) || fps < 2 || fps > 20))) return null;
    return { header: match[0], session: match[1], index, total, fps };
  }

  // Build a bounded Blob directly from validated chunks. This avoids the extra contiguous
  // Uint8Array allocation previously made before restoreBackup read the payload again.
  function joinCodeBlob(parts, total) {
    if (!(parts instanceof Map)) throw new TypeError("parts must be a Map");
    if (!Number.isSafeInteger(total) || total < 1 || total > MAX_TRANSFER_FRAMES || parts.size !== total) {
      throw new RangeError("incomplete transfer frame collection");
    }
    const chunks = [];
    let totalBytes = 0;
    for (let index = 1; index <= total; index++) {
      const part = parts.get(index);
      if (!(part instanceof Uint8Array)) throw new TypeError("transfer chunks must be Uint8Arrays");
      if (!part.length || part.length > TRANSFER_CHUNK || (index < total && part.length !== TRANSFER_CHUNK)) {
        throw new RangeError("invalid transfer chunk length");
      }
      totalBytes += part.length;
      if (totalBytes > MAX_TRANSFER_BYTES) throw new RangeError("transfer exceeds the 64 MiB limit");
      chunks.push(part);
    }
    return new Blob(chunks, { type: "application/octet-stream" });
  }

  // Keep only the active pass's frame-index Set. Completed passes retain a small summary,
  // and the total history is capped so repeated QR patterns cannot grow memory or DOM work.
  function createReceivePassTracker(total, maxPasses = MAX_RECEIVE_PASSES) {
    if (!Number.isSafeInteger(total) || total < 1 || total > MAX_TRANSFER_FRAMES) throw new RangeError("invalid transfer frame count");
    if (!Number.isSafeInteger(maxPasses) || maxPasses < 1 || maxPasses > MAX_RECEIVE_PASSES) throw new RangeError("invalid pass limit");
    const passes = [];
    let current = null;
    function note(index, fps, now = Date.now()) {
      if (!Number.isSafeInteger(index) || index < 1 || index > total ||
          (fps !== null && (!Number.isSafeInteger(fps) || fps < 2 || fps > 20))) return false;
      if (!current || index < current.lastIndex) {
        if (current) {
          current.ended = true;
          current.received = current.seen.size;
          current.seen = null;
        }
        if (passes.length >= maxPasses) { current = null; return false; }
        current = { fps, seen: new Set(), first: now, last: now, lastIndex: 0, firstIndex: index, ended: false, received: 0 };
        passes.push(current);
      }
      if (!current) return false;
      if (fps !== null) current.fps = fps;
      if (current.seen.has(index)) return false;
      current.seen.add(index);
      current.lastIndex = index;
      current.last = now;
      current.received = current.seen.size;
      return true;
    }
    return Object.freeze({ note, get passes() { return passes; }, get current() { return current; }, get count() { return passes.length; } });
  }

  const api = Object.freeze({
    TRANSFER_CHUNK, MAX_TRANSFER_BYTES, MAX_TRANSFER_FRAMES, MAX_RECEIVE_PASSES,
    buildTransferFrames, joinCodeParts, joinCodeBlob, parseCodeHeader, createReceivePassTracker
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainTransfer = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
