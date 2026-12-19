/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Browser-independent codec for Wired's existing sealed-text formats.
(function (root) {
  "use strict";

  function create(options = {}) {
    const {
      capsuleRe, sealMark = "\\u2063sealed1:", dbMark,
      getKey, decrypt, bytesToB64, b64ToBytes,
      crypto = root.crypto,
      TextEncoderCtor = root.TextEncoder,
      TextDecoderCtor = root.TextDecoder
    } = options;
    if (!(capsuleRe instanceof RegExp) || !capsuleRe.source.startsWith("^\\[capsule ")) throw new TypeError("capsuleRe must be the Wired capsule expression");
    if (typeof dbMark !== "string" || !dbMark || typeof getKey !== "function" ||
        typeof decrypt !== "function" || typeof bytesToB64 !== "function" ||
        typeof b64ToBytes !== "function" || !crypto?.subtle ||
        typeof TextEncoderCtor !== "function" || typeof TextDecoderCtor !== "function") {
      throw new TypeError("Invalid LainCapsule dependencies");
    }
    const encoder = new TextEncoderCtor();
    const decoder = new TextDecoderCtor();

    function isSealed(text) {
      const match = capsuleRe.exec(text || "");
      return !!match && match[0].endsWith("\n") &&
        text.slice(match[0].length).startsWith(sealMark);
    }

    async function sealText(text) {
      const match = capsuleRe.exec(text || "");
      if (!match || !match[0].endsWith("\n") || isSealed(text)) return text;
      const head = match[0].slice(0, -1);
      const key = await getKey();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = new Uint8Array(await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(head), tagLength: 128 },
        key, encoder.encode(text.slice(match[0].length))
      ));
      const payload = new Uint8Array(12 + cipher.length);
      payload.set(iv, 0);
      payload.set(cipher, 12);
      return head + "\n" + sealMark + bytesToB64(payload);
    }

    async function openText(text) {
      if (!isSealed(text)) return text;
      const match = capsuleRe.exec(text);
      const head = match[0].slice(0, -1);
      try {
        const payload = b64ToBytes(text.slice(match[0].length + sealMark.length));
        const plain = await decrypt(
          { name: "AES-GCM", iv: payload.subarray(0, 12), additionalData: encoder.encode(head), tagLength: 128 },
          payload.subarray(12)
        );
        return head + "\n" + decoder.decode(plain);
      } catch {
        return text;
      }
    }

    async function sealAny(text) {
      if (typeof text !== "string" || text.startsWith(dbMark)) return text;
      const key = await getKey();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = new Uint8Array(await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode("post"), tagLength: 128 },
        key, encoder.encode(text)
      ));
      const payload = new Uint8Array(12 + cipher.length);
      payload.set(iv, 0);
      payload.set(cipher, 12);
      return dbMark + bytesToB64(payload);
    }

    async function openAny(text) {
      if (typeof text !== "string" || !text.startsWith(dbMark)) return text;
      try {
        const payload = b64ToBytes(text.slice(dbMark.length));
        const plain = await decrypt(
          { name: "AES-GCM", iv: payload.subarray(0, 12), additionalData: encoder.encode("post"), tagLength: 128 },
          payload.subarray(12)
        );
        return decoder.decode(plain);
      } catch {
        return text;
      }
    }

    return Object.freeze({ isSealed, sealText, openText, sealAny, openAny });
  }

  const api = Object.freeze({ create });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainCapsule = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
