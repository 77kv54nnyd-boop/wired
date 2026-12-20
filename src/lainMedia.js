/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure helpers for references to media stored in LainDB.
(function (root) {
  "use strict";

  const MEDIA_FIELDS = Object.freeze(["photo", "videoThumb", "video", "pdf", "audio", "audioCover"]);
  const VIDEO_REF = "lainDB:";

  // Collect the distinct LainDB keys referenced by posts.
  function mediaKeysIn(list) {
    const keys = new Set();
    for (const entry of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof entry[field] === "string" && entry[field].startsWith(VIDEO_REF)) keys.add(entry[field].slice(VIDEO_REF.length));
      }
    }
    return keys;
  }

  // Return stored media keys that are not referenced by any post.
  function unusedMediaKeys(keys, usedKeys) {
    return [...keys].filter((key) => !usedKeys.has(key));
  }


  // Replace known LainDB media references with their current browser media addresses.
  // Missing keys remain references so they are preserved if the post is saved.
  function resolveMediaRefs(list, mediaUrls) {
    for (const entry of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof entry[field] === "string" && entry[field].startsWith(VIDEO_REF)) {
          const url = mediaUrls.get(entry[field].slice(VIDEO_REF.length));
          if (url) entry[field] = url;
        }
      }
    }
    return list;
  }

  // Return the MIME type of a Blob, known Blob URL, or data URL.
  function mimeOf(src, mediaInfo) {
    if (typeof Blob !== "undefined" && src instanceof Blob) return src.type;
    if (mediaInfo && mediaInfo.has(src)) return mediaInfo.get(src).mime;
    const match = /^data:([^;,]+)/.exec(String(src));
    return match ? match[1] : "";
  }

  // Decode the base64 payload of a data URL into its original bytes.
  function dataUrlBytes(url) {
    const raw = atob(url.slice(url.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
    return bytes;
  }

  // Convert a data URL into a Blob, keeping MIME lookup supplied by the caller.
  function dataUrlToBlob(dataUrl, mimeOf) {
    return new Blob([dataUrlBytes(dataUrl)], { type: mimeOf(dataUrl) });
  }

  // Derive a backup filename extension from a media value's MIME type.
  // The caller supplies MIME lookup so browser-owned media metadata stays outside this module.
  function extOf(src, fallback, mimeOf) {
    const mime = mimeOf(src);
    if (!mime) return fallback;
    const sub = mime.split("/")[1] || "bin";
    return "." + sub.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
  }

  // Build a LainMedia value while keeping MIME lookup supplied by the caller.
  function mediaValue(src, fallbackMime, mimeOf) {
    return { mime: mimeOf(src) || fallbackMime, data: src };
  }

  // Replace inline media values and known Blob URLs with LainDB references.
  // The callbacks keep browser-owned URL/key handling outside this module.
  function mediaRefsOf(entry, isMediaInfo, keyForMedia) {
    let out = entry;
    for (const field of MEDIA_FIELDS) {
      const src = entry[field];
      if (typeof src !== "string" || !(src.startsWith("data:") || isMediaInfo(src))) continue;
      out = Object.assign({}, out, { [field]: VIDEO_REF + keyForMedia(src) });
    }
    return out;
  }

  const api = Object.freeze({ MEDIA_FIELDS, mediaKeysIn, unusedMediaKeys, resolveMediaRefs, dataUrlBytes, dataUrlToBlob, extOf, mediaRefsOf, mimeOf, mediaValue });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainMedia = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
