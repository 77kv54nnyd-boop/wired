/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the actual GIF encoder and LZW compressor from src/lainGif.js in Node.
// No DOM, canvas, image decoder, or browser is required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../src/lainGif.js"), "utf8");
const context = vm.createContext({
  Blob, Uint8Array, Map, Promise,
  setTimeout: callback => setImmediate(callback)
});
vm.runInContext(source + "\nglobalThis.__gifTest = { encodeGif, lzwEncode };\n", context, {
  filename: "src/lainGif.js"
});
const { encodeGif, lzwEncode } = context.__gifTest;

function u16(bytes, offset) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readSubBlocks(bytes, state) {
  const chunks = [];
  let total = 0;
  while (true) {
    assert.ok(state.offset < bytes.length, "GIF ended before a sub-block terminator");
    const size = bytes[state.offset++];
    if (size === 0) break;
    assert.ok(state.offset + size <= bytes.length, "GIF sub-block extends beyond file");
    chunks.push(bytes.subarray(state.offset, state.offset + size));
    total += size;
    state.offset += size;
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.length;
  }
  return joined;
}

function decodeLzw(data, minimumCodeSize, expectedLength) {
  const clear = 1 << minimumCodeSize;
  const end = clear + 1;
  let bitOffset = 0;
  let codeSize = minimumCodeSize + 1;
  let nextCode = end + 1;
  let dictionary;

  function reset() {
    dictionary = Array.from({ length: clear }, (_, value) => [value]);
    dictionary[clear] = null;
    dictionary[end] = null;
    codeSize = minimumCodeSize + 1;
    nextCode = end + 1;
  }
  function readCode() {
    if (bitOffset + codeSize > data.length * 8) return null;
    let value = 0;
    for (let bit = 0; bit < codeSize; bit++) {
      const position = bitOffset + bit;
      value |= ((data[position >> 3] >> (position & 7)) & 1) << bit;
    }
    bitOffset += codeSize;
    return value;
  }

  reset();
  let previous = null;
  const pixels = [];
  let sawEnd = false;
  while (true) {
    const code = readCode();
    if (code === null) break;
    if (code === clear) {
      reset();
      previous = null;
      continue;
    }
    if (code === end) {
      sawEnd = true;
      break;
    }

    let entry;
    if (code < nextCode && dictionary[code]) {
      entry = dictionary[code];
    } else if (code === nextCode && previous) {
      entry = previous.concat(previous[0]);
    } else {
      assert.fail("Invalid LZW code " + code + " (next code " + nextCode + ")");
    }
    for (const pixel of entry) pixels.push(pixel);

    if (previous && nextCode < 4096) {
      dictionary[nextCode++] = previous.concat(entry[0]);
      if (nextCode === (1 << codeSize) && codeSize < 12) codeSize++;
    }
    previous = entry;
  }
  assert.ok(sawEnd, "LZW stream must contain an end code");
  assert.equal(pixels.length, expectedLength, "decoded pixel count");
  return Uint8Array.from(pixels);
}

function parseGif(bytes) {
  assert.ok(bytes.length >= 14, "GIF must contain a header and trailer");
  assert.equal(String.fromCharCode(...bytes.subarray(0, 6)), "GIF89a");
  const width = u16(bytes, 6);
  const height = u16(bytes, 8);
  const packed = bytes[10];
  const globalTableSize = 1 << ((packed & 7) + 1);
  let offset = 13;
  const globalPalette = bytes.slice(offset, offset + globalTableSize * 3);
  offset += globalTableSize * 3;
  const frames = [];
  let loopForever = false;
  let delayCs = null;

  while (offset < bytes.length) {
    const marker = bytes[offset++];
    if (marker === 0x3B) {
      assert.equal(offset, bytes.length, "trailer must be the final byte");
      return { width, height, globalPalette, frames, loopForever, trailer: marker };
    }
    if (marker === 0x21) {
      const label = bytes[offset++];
      if (label === 0xF9) {
        assert.equal(bytes[offset++], 4, "graphic control extension size");
        const controlPacked = bytes[offset++];
        delayCs = u16(bytes, offset);
        offset += 2;
        offset++; // transparent colour index
        assert.equal(bytes[offset++], 0, "graphic control terminator");
        assert.equal(controlPacked & 1, 0, "frames must not use transparency");
      } else {
        const state = { offset };
        const blocks = readSubBlocks(bytes, state);
        offset = state.offset;
        if (label === 0xFF && String.fromCharCode(...blocks.subarray(0, 11)) === "NETSCAPE2.0") {
          loopForever = blocks[11] === 1 && blocks[12] === 0 && blocks[13] === 0;
        }
      }
      continue;
    }
    assert.equal(marker, 0x2C, "expected an extension, image descriptor, or trailer");
    const left = u16(bytes, offset); offset += 2;
    const top = u16(bytes, offset); offset += 2;
    const frameWidth = u16(bytes, offset); offset += 2;
    const frameHeight = u16(bytes, offset); offset += 2;
    const imagePacked = bytes[offset++];
    assert.equal(imagePacked & 0x80, 0, "test frames use the global palette");
    assert.deepEqual([left, top, frameWidth, frameHeight], [0, 0, width, height]);
    const minimumCodeSize = bytes[offset++];
    const state = { offset };
    const compressed = readSubBlocks(bytes, state);
    offset = state.offset;
    frames.push({
      delayCs,
      pixels: decodeLzw(compressed, minimumCodeSize, width * height),
      compressedLength: compressed.length
    });
    delayCs = null;
  }
  assert.fail("GIF has no trailer");
}

function deterministicPixels(length, seed = 1) {
  const pixels = new Uint8Array(length);
  let value = seed >>> 0;
  for (let i = 0; i < length; i++) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    pixels[i] = value >>> 30;
  }
  return pixels;
}

test("writes a GIF89a header, dimensions and four-entry global palette", async () => {
  const blob = await encodeGif(3, 2, 1, 8, () => Uint8Array.from([0, 1, 2, 3, 0, 1]));
  assert.equal(blob.type, "image/gif");
  const gif = parseGif(new Uint8Array(await blob.arrayBuffer()));
  assert.deepEqual([gif.width, gif.height], [3, 2]);
  assert.equal(gif.globalPalette.length, 12);
  assert.deepEqual(Array.from(gif.globalPalette), [
    255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0
  ]);
  assert.equal(gif.trailer, 0x3B);
});

test("round-trips empty-pattern, alternating and varied pixel sequences through LZW", () => {
  const patterns = [
    new Uint8Array(128),
    Uint8Array.from({ length: 257 }, (_, i) => i % 2),
    Uint8Array.from({ length: 512 }, (_, i) => (i >> 3) % 4),
    deterministicPixels(4097, 123)
  ];
  for (const pixels of patterns) {
    const compressed = lzwEncode(pixels, 2);
    assert.deepEqual(decodeLzw(compressed, 2, pixels.length), pixels);
  }
});

test("encodes multiple full-size frames with independent pixel data and frame delays", async () => {
  const frames = [
    Uint8Array.from([0, 0, 1, 1, 2, 2]),
    Uint8Array.from([3, 2, 1, 0, 3, 2]),
    Uint8Array.from([1, 3, 1, 3, 1, 3])
  ];
  let calls = 0;
  const blob = await encodeGif(3, 2, frames.length, 17, index => {
    calls++;
    return frames[index];
  });
  const gif = parseGif(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(calls, 3);
  assert.equal(gif.frames.length, 3);
  assert.deepEqual(gif.frames.map(frame => frame.delayCs), [17, 17, 17]);
  for (let i = 0; i < frames.length; i++) {
    assert.deepEqual(gif.frames[i].pixels, frames[i]);
  }
  assert.equal(gif.loopForever, true);
});

test("writes the infinite-loop extension and preserves the requested delay", async () => {
  const blob = await encodeGif(2, 2, 1, 125, () => Uint8Array.from([0, 1, 2, 3]));
  const gif = parseGif(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(gif.loopForever, true);
  assert.equal(gif.frames[0].delayCs, 125);
});

test("splits compressed image data into legal sub-blocks of at most 255 bytes", async () => {
  const pixels = deterministicPixels(12_000, 88);
  const blob = await encodeGif(120, 100, 1, 4, () => pixels);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const gif = parseGif(bytes);
  assert.ok(gif.frames[0].compressedLength > 255);
  assert.deepEqual(gif.frames[0].pixels, pixels);
});

test("grows the output buffer beyond its initial one-megabyte capacity", async () => {
  // One 1.5-million-pixel four-colour frame compresses below 1 MiB.
  // Multiple frames force the encoder's shared output buffer to grow.
  const pixels = deterministicPixels(1_500_000, 2026);
  const frameCount = 4;
  const blob = await encodeGif(1500, 1000, frameCount, 6, () => pixels);
  assert.ok(blob.size > (1 << 20), "encoded output should exceed the initial 1 MiB buffer");

  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.subarray(0, 6)), "GIF89a");
  assert.deepEqual([u16(bytes, 6), u16(bytes, 8)], [1500, 1000]);
  assert.equal(bytes[bytes.length - 1], 0x3B, "GIF trailer must remain intact after buffer growth");
});

test("handles LZW dictionary growth and clear-code resets on long varied frames", async () => {
  const pixels = deterministicPixels(180_000, 314159);
  const blob = await encodeGif(600, 300, 1, 3, () => pixels);
  const gif = parseGif(new Uint8Array(await blob.arrayBuffer()));
  assert.deepEqual(gif.frames[0].pixels, pixels);
});
