/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure ID3 v2.3/v2.4 metadata parsing, shared by Wired and browser-independent Node tests.
(function (root) {
  "use strict";

  // The text of an ID3 frame; its first byte is the encoding (0 Latin-1, 1 and 2 UTF-16, 3 UTF-8)
  function id3Text(bytes) {
    const enc = bytes[0];
    const label = enc === 1 ? "utf-16" : enc === 2 ? "utf-16be" : enc === 3 ? "utf-8" : "iso-8859-1";
    return new TextDecoder(label).decode(bytes.subarray(1)).split("\u0000")[0].trim();
  }
  // The cover picture of an APIC frame: encoding, MIME type, picture type, description, then the image
  function id3Picture(bytes) {
    const enc = bytes[0];
    const index = bytes.indexOf(0, 1); // the MIME type ends with a zero byte
    if (index < 0) return null;
    let position = index + 2; // after the picture type byte
    if (enc === 1 || enc === 2) {
      while (position + 1 < bytes.length && (bytes[position] !== 0 || bytes[position + 1] !== 0)) position += 2;
      position += 2;
    } else {
      while (position < bytes.length && bytes[position] !== 0) position++;
      position += 1;
    }
    const image = bytes.subarray(position);
    const mime = image[0] === 0xFF && image[1] === 0xD8 ? "image/jpeg" : image[0] === 0x89 && image[1] === 0x50 ? "image/png" : "";
    return mime ? { mime: mime, bytes: image } : null;
  }
  // Reads the ID3 tags (versions 2.3 and 2.4) at the start of a file. Missing tags are left out.
  function readId3(buf) {
    const bytes = new Uint8Array(buf);
    const tags = {};
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return tags; // "ID3"
    const major = bytes[3];
    if (major !== 3 && major !== 4) return tags;
    const syncsafe = (index) => (bytes[index] << 21) | (bytes[index + 1] << 14) | (bytes[index + 2] << 7) | bytes[index + 3];
    const plain = (index) => ((bytes[index] << 24) >>> 0) + (bytes[index + 1] << 16) + (bytes[index + 2] << 8) + bytes[index + 3];
    const sizeOf = major === 4 ? syncsafe : plain;
    const end = Math.min(bytes.length, 10 + syncsafe(6));
    let pos = 10;
    if (bytes[5] & 0x40) pos += major === 4 ? syncsafe(10) : 4 + plain(10); // extended header
    while (pos + 10 <= end && bytes[pos] !== 0) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const size = sizeOf(pos + 4);
      const flags = bytes[pos + 9];
      const packed = major === 4 ? flags & 0x0C : flags & 0xC0; // compressed or encrypted frames are skipped
      const dataStart = pos + 10;
      const data = bytes.subarray(dataStart, Math.min(end, dataStart + size));
      if (!packed && data.length) {
        if (id === "TIT2") tags.title = id3Text(data);
        else if (id === "TPE1") tags.artist = id3Text(data);
        else if (id === "TALB") tags.album = id3Text(data);
        else if (id === "TYER" || id === "TDRC") tags.year = id3Text(data).slice(0, 4);
        else if (id === "APIC" && !tags.cover) tags.cover = id3Picture(data);
      }
      pos = dataStart + size;
    }
    return tags;
  }

  const api = Object.freeze({ id3Text, id3Picture, readId3 });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainID3 = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
