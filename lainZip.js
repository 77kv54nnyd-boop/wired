/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure ZIP archive writer used by Wired backups.
(function (root) {
  "use strict";

  // Calculate the exact ZIP32 size before CRC work or Blob construction.
  // QR sending uses this to reject oversized backups before expensive allocations.
  function measureZipSize(files) {
    if (!Array.isArray(files) || files.length > 0xffff) throw new RangeError("too many ZIP entries");
    const enc = new TextEncoder();
    let localSize = 22;
    let centralSize = 0;
    for (const file of files) {
      if (!file || typeof file.name !== "string" || !(file.data instanceof Uint8Array)) {
        throw new TypeError("ZIP entries require a name and Uint8Array data");
      }
      const nameLength = enc.encode(file.name).length;
      const dataLength = file.data.length;
      if (nameLength > 0xffff || dataLength > 0xffffffff) throw new RangeError("ZIP entry is too large");
      localSize += 30 + nameLength + dataLength;
      centralSize += 46 + nameLength;
      if (!Number.isSafeInteger(localSize) || !Number.isSafeInteger(centralSize) ||
          localSize > 0xffffffff || centralSize > 0xffffffff || localSize + centralSize > 0xffffffff) {
        throw new RangeError("ZIP archive exceeds ZIP32 limits");
      }
    }
    return localSize + centralSize;
  }

  function makeZip(files, maxBytes = Infinity) {
    const zipSize = measureZipSize(files);
    if (zipSize > maxBytes) throw new RangeError("ZIP archive exceeds the permitted size");
    const enc = new TextEncoder();
    const table = new Uint32Array(256);
    for (let entry = 0; entry < 256; entry++) {
      let crc2 = entry;
      for (let bit = 0; bit < 8; bit++) crc2 = crc2 & 1 ? 0xEDB88320 ^ (crc2 >>> 1) : crc2 >>> 1;
      table[entry] = crc2 >>> 0;
    }
    const crc32 = (u8) => {
      let crc = 0xFFFFFFFF;
      for (let index = 0; index < u8.length; index++) crc = table[(crc ^ u8[index]) & 0xFF] ^ (crc >>> 8);
      return (crc ^ 0xFFFFFFFF) >>> 0;
    };
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const file of files) {
      const name = enc.encode(file.name);
      const crc = crc32(file.data);
      const size = file.data.length;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true);
      local.setUint16(10, dosTime, true);
      local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);
      local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, file.data);
      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint16(12, dosTime, true);
      cd.setUint16(14, dosDate, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, size, true);
      cd.setUint32(24, size, true);
      cd.setUint16(28, name.length, true);
      cd.setUint16(30, 0, true);
      cd.setUint16(32, 0, true);
      cd.setUint16(34, 0, true);
      cd.setUint16(36, 0, true);
      cd.setUint32(38, 0, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), name);
      offset += 30 + name.length + size;
    }
    const cdSize = central.reduce((count, first) => count + first.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
  }

  // Restore: reads a LainBackup ZIP (stored or deflated entries) and adds its posts and Files.
  // Existing posts are kept; a text post whose file is already here is not added twice.
  // Zip64 archives are not supported.
  async function readZip(bytes, limit, translate) {
    const message = typeof translate === "function" ? translate : (key) => key;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // Keep archive parsing bounded for mobile browsers. The optional limit is used by small imports.
    // Conservative restore limits for mobile Safari: input is capped separately below.
    const MAX_ENTRIES = 5000;
    const MAX_EXPANDED = 96 * 1024 * 1024;
    const MAX_ENTRY = 32 * 1024 * 1024;
    let budget = limit || MAX_EXPANDED;
    const crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
    const crc32 = (data) => {
      let c = 0xffffffff;
      for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    let eocd = -1;
    const need = (at, len, end = bytes.length) => {
      if (!Number.isSafeInteger(at) || !Number.isSafeInteger(len) || at < 0 || len < 0 || at + len > end) throw new Error(message("zipDamaged"));
    };
    if (bytes.length < 22) throw new Error(message("notBackupZip"));
    for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 22 - 65535); index--) {
      if (view.getUint32(index, true) === 0x06054b50) { eocd = index; break; }
    }
    if (eocd < 0) throw new Error(message("notBackupZip"));
    need(eocd, 22);
    const disk = view.getUint16(eocd + 4, true);
    const centralDisk = view.getUint16(eocd + 6, true);
    const diskCount = view.getUint16(eocd + 8, true);
    const count = view.getUint16(eocd + 10, true);
    const centralSize = view.getUint32(eocd + 12, true);
    const centralOffset = view.getUint32(eocd + 16, true);
    const commentLength = view.getUint16(eocd + 20, true);
    need(eocd + 22, commentLength);
    if (disk !== 0 || centralDisk !== 0 || diskCount !== count ||
        count === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff ||
        count > MAX_ENTRIES) throw new Error(message("zipDamaged"));
    need(centralOffset, centralSize, eocd);
    if (centralOffset + centralSize !== eocd) throw new Error(message("zipDamaged"));
    const dec = new TextDecoder("utf-8", { fatal: true });
    const out = new Map();
    let pos = centralOffset;
    for (let index = 0; index < count; index++) {
      need(pos, 46, centralOffset + centralSize);
      if (view.getUint32(pos, true) !== 0x02014b50) throw new Error(message("zipDamaged"));
      const flags = view.getUint16(pos + 8, true);
      const method = view.getUint16(pos + 10, true);
      const expectedCrc = view.getUint32(pos + 16, true);
      const size = view.getUint32(pos + 20, true);
      const declared = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const diskStart = view.getUint16(pos + 34, true);
      const local = view.getUint32(pos + 42, true);
      const recordLength = 46 + nameLen + extraLen + commentLen;
      need(pos, recordLength, centralOffset + centralSize);
      if (!nameLen || nameLen > 1024 || diskStart !== 0 ||
          (flags & 0x2041) !== 0 || (flags & ~(0x0006 | 0x0008 | 0x0800)) !== 0 ||
          (method !== 0 && method !== 8) ||
          size === 0xffffffff || declared === 0xffffffff || local === 0xffffffff ||
          declared > MAX_ENTRY || declared > budget) throw new Error(declared > budget || declared > MAX_ENTRY ? message("backupTooLarge") : message("zipDamaged"));
      let name;
      try { name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen)); }
      catch { throw new Error(message("zipDamaged")); }
      if (/[\\\\\u0000-\u001f\u007f]/.test(name) || name.startsWith("/") ||
          name.split("/").some((part) => !part || part === "." || part === "..") ||
          out.has(name)) throw new Error(message("zipDamaged"));
      pos += recordLength;
      need(local, 30, centralOffset);
      if (view.getUint32(local, true) !== 0x04034b50) throw new Error(message("zipDamaged"));
      const localFlags = view.getUint16(local + 6, true);
      const localMethod = view.getUint16(local + 8, true);
      const localCrc = view.getUint32(local + 14, true);
      const localCompressedSize = view.getUint32(local + 18, true);
      const localExpandedSize = view.getUint32(local + 22, true);
      const localNameLength = view.getUint16(local + 26, true);
      const localExtraLength = view.getUint16(local + 28, true);
      need(local + 30, localNameLength + localExtraLength, centralOffset);
      let localName;
      try { localName = dec.decode(bytes.subarray(local + 30, local + 30 + localNameLength)); }
      catch { throw new Error(message("zipDamaged")); }
      if (localName !== name || localFlags !== flags || localMethod !== method) throw new Error(message("zipDamaged"));
      // Without a data descriptor, local-header CRC and sizes must match the central directory.
      // With bit 3 set, the authoritative values are in the central directory.
      if (!(flags & 0x0008) &&
          (localCrc !== expectedCrc || localCompressedSize !== size || localExpandedSize !== declared)) {
        throw new Error(message("zipDamaged"));
      }
      const start = local + 30 + localNameLength + localExtraLength;
      need(start, size, centralOffset);
      const data = bytes.subarray(start, start + size);
      let expanded;
      if (method === 0) {
        if (size !== declared) throw new Error(message("zipDamaged"));
        expanded = data;
      } else {
        if (typeof DecompressionStream === "undefined") throw new Error(message("browserCannotOpenBackup"));
        const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        const parts = [];
        let got = 0;
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            got += value.length;
            if (got > declared || got > budget || got > MAX_ENTRY) {
              await reader.cancel();
              throw new Error(message("zipDamagedLarge"));
            }
            parts.push(value);
          }
        } catch (err) {
          try { await reader.cancel(); } catch { /* reader already closed */ }
          throw err;
        }
        if (got !== declared) throw new Error(message("zipDamaged"));
        const all = new Uint8Array(got);
        let at = 0;
        for (const part of parts) { all.set(part, at); at += part.length; }
        expanded = all;
      }
      // Verify every entry's CRC against the uncompressed bytes before accepting it.
      if (crc32(expanded) !== expectedCrc) throw new Error(message("zipDamaged"));
      budget -= declared;
      out.set(name, expanded);
    }
    if (pos !== centralOffset + centralSize) throw new Error(message("zipDamaged"));
    return out;
  }

  const api = Object.freeze({ measureZipSize, makeZip, readZip });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainZip = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
