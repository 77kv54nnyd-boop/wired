/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// GIF maker for the device transfer. Each frame is an array of pixels, one byte each: 0 is white, 1 is black.
// The animation loops forever. The delay of a frame is in hundredths of a second.
// The data is compressed with LZW, the way the GIF format asks for it.
async function encodeGif(width, height, count, delayCs, frameOf) {
  let buf = new Uint8Array(1 << 20);
  let len = 0;
  const ensure = (n) => {
    if (len + n <= buf.length) return;
    let size = buf.length;
    while (len + n > size) size *= 2;
    const next = new Uint8Array(size);
    next.set(buf.subarray(0, len));
    buf = next;
  };
  const put = (...bytes) => { ensure(bytes.length); for (const b of bytes) buf[len++] = b; };
  const put16 = (v) => put(v & 255, (v >> 8) & 255);

  put(71, 73, 70, 56, 57, 97); // "GIF89a"
  put16(width);
  put16(height);
  put(0xF1, 0, 0); // a global colour table of 4 colours
  put(255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0); // 0 white, 1 black
  put(0x21, 0xFF, 0x0B); // application extension: NETSCAPE2.0, loop forever
  for (const c of "NETSCAPE2.0") put(c.charCodeAt(0));
  put(3, 1, 0, 0, 0);

  for (let f = 0; f < count; f++) {
    put(0x21, 0xF9, 0x04, 0x04); // graphic control: keep the frame, no transparent colour
    put16(delayCs);
    put(0, 0);
    put(0x2C); // image descriptor for the whole frame
    put16(0);
    put16(0);
    put16(width);
    put16(height);
    put(0);
    const packed = lzwEncode(frameOf(f), 2);
    put(2); // minimum code size
    for (let p = 0; p < packed.length; p += 255) {
      const n = Math.min(255, packed.length - p);
      ensure(n + 1);
      buf[len++] = n;
      buf.set(packed.subarray(p, p + n), len);
      len += n;
    }
    put(0);
    if (f % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 0)); // keep the page responsive
  }
  put(0x3B);
  return new Blob([buf.subarray(0, len)], { type: "image/gif" });
}

// LZW compression of pixel values 0 to 3 (the minimum code size is 2).
function lzwEncode(pixels, minCodeSize) {
  let out = new Uint8Array(1 << 16);
  let outLen = 0;
  const push = (b) => {
    if (outLen === out.length) { const next = new Uint8Array(out.length * 2); next.set(out); out = next; }
    out[outLen++] = b;
  };
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let acc = 0;
  let bits = 0;
  const emit = (code) => {
    acc |= code << bits;
    bits += codeSize;
    while (bits >= 8) { push(acc & 255); acc >>>= 8; bits -= 8; }
  };
  let dict = new Map();
  let next = eoi + 1;
  emit(clear);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) { prefix = found; continue; }
    emit(prefix);
    dict.set(key, next);
    next++;
    if (next > (1 << codeSize) && codeSize < 12) codeSize++;
    if (next >= 4096) {
      emit(clear);
      dict = new Map();
      next = eoi + 1;
      codeSize = minCodeSize + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) push(acc & 255);
  return out.subarray(0, outLen);
}
