/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure QR encoding and raster helpers for device transfers.
(function (root) {
  "use strict";

  function makeQr(bytes, typeNumber = 0, qrcodeFactory = root.qrcode) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError("bytes must be a Uint8Array");
    if (typeof qrcodeFactory !== "function") throw new Error("QR encoder unavailable");
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    const qr = qrcodeFactory(typeNumber, "L");
    qr.addData(text, "Byte");
    qr.make();
    return qr;
  }

  function buildCodes(sealed, fps, options = {}) {
    if (!sealed || !(sealed.bytes instanceof Uint8Array)) throw new TypeError("sealed.bytes must be a Uint8Array");
    const buildTransferFrames = options.buildTransferFrames || (root.LainTransfer && root.LainTransfer.buildTransferFrames);
    const qrcodeFactory = options.qrcode || root.qrcode;
    if (typeof buildTransferFrames !== "function") throw new Error("Transfer framing unavailable");
    if (typeof qrcodeFactory !== "function") throw new Error("QR encoder unavailable");
    const codes = buildTransferFrames(sealed.bytes, sealed.session, fps);
    let largest = 0;
    for (const code of codes) largest = Math.max(largest, makeQr(code, 0, qrcodeFactory).getModuleCount());
    // All frames use the largest QR version so their displayed dimensions remain identical.
    codes.typeNumber = (largest - 17) / 4;
    return codes;
  }

  function codeImage(bytes, typeNumber, qrcodeFactory = root.qrcode) {
    return makeQr(bytes, typeNumber, qrcodeFactory).createDataURL(6, 4);
  }

  // 1 is a black module and 0 is white; the QR is centred in a square pixel buffer.
  function codePixels(qr, scale, size) {
    const moduleCount = qr.getModuleCount();
    const px = new Uint8Array(size * size);
    const start = Math.floor((size - moduleCount * scale) / 2);
    for (let row2 = 0; row2 < moduleCount; row2++) {
      for (let char = 0; char < moduleCount; char++) {
        if (!qr.isDark(row2, char)) continue;
        for (let year = 0; year < scale; year++) {
          const row = (start + row2 * scale + year) * size + start + char * scale;
          px.fill(1, row, row + scale);
        }
      }
    }
    return px;
  }

  const api = Object.freeze({ buildCodes, makeQr, codeImage, codePixels });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainQrTransfer = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
