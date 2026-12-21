const test = require("node:test");
const assert = require("node:assert/strict");
const { makeZip } = require("../src/lainZip.js");

const decoder = new TextDecoder();

async function zipBytes(files) {
  const blob = makeZip(files);
  assert.equal(blob.type, "application/zip");
  return new Uint8Array(await blob.arrayBuffer());
}

function viewOf(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function findEnd(bytes) {
  const view = viewOf(bytes);
  const offset = bytes.length - 22;
  assert.equal(view.getUint32(offset, true), 0x06054b50);
  return { view, offset };
}

test("makeZip creates a valid empty ZIP archive", async () => {
  const bytes = await zipBytes([]);
  assert.equal(bytes.length, 22);
  const { view, offset } = findEnd(bytes);
  assert.equal(view.getUint16(offset + 8, true), 0);
  assert.equal(view.getUint16(offset + 10, true), 0);
  assert.equal(view.getUint32(offset + 12, true), 0);
  assert.equal(view.getUint32(offset + 16, true), 0);
});

test("makeZip writes stored entries with matching local and central headers", async () => {
  const files = [
    { name: "posts/one.ltext", data: new TextEncoder().encode("hello") },
    { name: "assets/empty.bin", data: new Uint8Array() }
  ];
  const bytes = await zipBytes(files);
  const { view, offset: endOffset } = findEnd(bytes);
  const centralOffset = view.getUint32(endOffset + 16, true);
  const centralSize = view.getUint32(endOffset + 12, true);
  assert.equal(view.getUint16(endOffset + 8, true), files.length);
  assert.equal(view.getUint16(endOffset + 10, true), files.length);
  assert.equal(centralOffset + centralSize, endOffset);

  let cursor = centralOffset;
  for (const file of files) {
    assert.equal(view.getUint32(cursor, true), 0x02014b50);
    assert.equal(view.getUint16(cursor + 8, true), 0x0800, "UTF-8 filename flag");
    assert.equal(view.getUint16(cursor + 10, true), 0, "stored, not compressed");
    const crc = view.getUint32(cursor + 16, true);
    const size = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    assert.equal(name, file.name);
    assert.equal(size, file.data.length);
    assert.equal(view.getUint32(localOffset, true), 0x04034b50);
    assert.equal(view.getUint16(localOffset + 6, true), 0x0800);
    assert.equal(view.getUint16(localOffset + 8, true), 0);
    assert.equal(view.getUint32(localOffset + 14, true), crc);
    assert.equal(view.getUint32(localOffset + 18, true), size);
    assert.equal(view.getUint32(localOffset + 22, true), size);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    assert.equal(decoder.decode(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLength)), file.name);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    assert.deepEqual(bytes.subarray(dataOffset, dataOffset + size), file.data);
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  assert.equal(cursor, centralOffset + centralSize);
});

test("makeZip encodes non-ASCII filenames as UTF-8", async () => {
  const file = { name: "posts/Grüße_日本語.ltext", data: new TextEncoder().encode("content") };
  const bytes = await zipBytes([file]);
  const { view, offset: endOffset } = findEnd(bytes);
  const centralOffset = view.getUint32(endOffset + 16, true);
  const nameLength = view.getUint16(centralOffset + 28, true);
  assert.equal(view.getUint16(centralOffset + 8, true) & 0x0800, 0x0800);
  assert.equal(decoder.decode(bytes.subarray(centralOffset + 46, centralOffset + 46 + nameLength)), file.name);
});

test("makeZip records the standard CRC-32 for entry data", async () => {
  const bytes = await zipBytes([{ name: "hello.txt", data: new TextEncoder().encode("hello") }]);
  const view = viewOf(bytes);
  assert.equal(view.getUint32(14, true), 0x3610a686);
  const endOffset = bytes.length - 22;
  const centralOffset = view.getUint32(endOffset + 16, true);
  assert.equal(view.getUint32(centralOffset + 16, true), 0x3610a686);
});

test("measures exact ZIP size and rejects oversized archives before construction", async () => {
  const { measureZipSize, makeZip } = require("../src/lainZip.js");
  const files = [
    { name: "posts/one.ltext", data: new Uint8Array(10) },
    { name: "assets/é.bin", data: new Uint8Array(5) }
  ];
  const expected = 22 + files.reduce((sum, file) => sum + 30 + new TextEncoder().encode(file.name).length + file.data.length, 0)
    + files.reduce((sum, file) => sum + 46 + new TextEncoder().encode(file.name).length, 0);
  assert.equal(measureZipSize(files), expected);
  assert.equal((await makeZip(files, expected)).size, expected);
  assert.throws(() => makeZip(files, expected - 1), /permitted size/);
});

test("rejects invalid ZIP entry collections during preflight", () => {
  const { measureZipSize } = require("../src/lainZip.js");
  assert.throws(() => measureZipSize({}), RangeError);
  assert.throws(() => measureZipSize([{ name: "bad", data: [1, 2] }]), TypeError);
});
