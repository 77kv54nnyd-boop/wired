"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const LainCapsule = require("../src/lainCapsule.js");

const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
const SEAL_MARK = "\u2063sealed1:";
const DB_MARK = "\u2063db1:";
const bytesToB64 = (bytes) => Buffer.from(bytes).toString("base64");
const b64ToBytes = (text) => Uint8Array.from(Buffer.from(text, "base64"));

async function fixture() {
  const key = await webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const codec = LainCapsule.create({
    capsuleRe: CAPSULE_RE, sealMark: SEAL_MARK, dbMark: DB_MARK,
    getKey: async () => key,
    decrypt: (params, data) => webcrypto.subtle.decrypt(params, key, data),
    bytesToB64, b64ToBytes, crypto: webcrypto
  });
  return { key, codec };
}
function splitPayload(value, marker) {
  const start = value.indexOf(marker) + marker.length;
  return { prefix: value.slice(0, start), bytes: b64ToBytes(value.slice(start)) };
}
function joinPayload(prefix, bytes) { return prefix + bytesToB64(bytes); }

test("public API and codec are frozen", async () => {
  assert.ok(Object.isFrozen(LainCapsule));
  const { codec } = await fixture();
  assert.ok(Object.isFrozen(codec));
  assert.deepEqual(Object.keys(codec).sort(), ["isSealed", "openAny", "openText", "sealAny", "sealText"].sort());
});

test("opens deterministic legacy-format fixtures from the pre-extraction codec", async () => {
  const raw = new Uint8Array(32).fill(0x42);
  const key = await webcrypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const codec = LainCapsule.create({
    capsuleRe: CAPSULE_RE, sealMark: SEAL_MARK, dbMark: DB_MARK,
    getKey: async () => key,
    decrypt: (params, data) => webcrypto.subtle.decrypt(params, key, data),
    bytesToB64, b64ToBytes, crypto: webcrypto
  });
  const encoder = new TextEncoder();
  const capsuleHead = "[capsule 2030-01-02 03:04]";
  const capsuleIv = new Uint8Array(12).fill(0x11);
  const capsuleCipher = new Uint8Array(await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv: capsuleIv, additionalData: encoder.encode(capsuleHead), tagLength: 128 },
    key, encoder.encode("legacy capsule body")
  ));
  const capsulePayload = new Uint8Array(12 + capsuleCipher.length);
  capsulePayload.set(capsuleIv); capsulePayload.set(capsuleCipher, 12);
  const oldCapsule = capsuleHead + "\\n" + SEAL_MARK + bytesToB64(capsulePayload);
  assert.equal(await codec.openText(oldCapsule), capsuleHead + "\\nlegacy capsule body");

  const postIv = new Uint8Array(12).fill(0x22);
  const postCipher = new Uint8Array(await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv: postIv, additionalData: encoder.encode("post"), tagLength: 128 },
    key, encoder.encode("legacy database post")
  ));
  const postPayload = new Uint8Array(12 + postCipher.length);
  postPayload.set(postIv); postPayload.set(postCipher, 12);
  const oldPost = DB_MARK + bytesToB64(postPayload);
  assert.equal(await codec.openAny(oldPost), "legacy database post");
});

test("capsule format round-trips and preserves its readable date line", async () => {
  const { codec } = await fixture();
  const plain = "[capsule 2031-04-05 09:30]\nprivate body\nwith Unicode 🧪";
  const sealed = await codec.sealText(plain);
  assert.match(sealed, /^\[capsule 2031-04-05 09:30\]\n\u2063sealed1:/);
  assert.equal(codec.isSealed(sealed), true);
  assert.equal(await codec.openText(sealed), plain);
  assert.equal(await codec.sealText(sealed), sealed);
});

test("capsule header is authenticated and tampering fails closed", async () => {
  const { codec } = await fixture();
  const sealed = await codec.sealText("[capsule 2031-04-05]\nsecret");
  const changedHeader = sealed.replace("2031-04-05", "2031-04-06");
  assert.equal(await codec.openText(changedHeader), changedHeader);
  const { prefix, bytes } = splitPayload(sealed, SEAL_MARK);
  for (const index of [0, 12, bytes.length - 1]) {
    const altered = bytes.slice();
    altered[index] ^= 1;
    const candidate = joinPayload(prefix, altered);
    assert.equal(await codec.openText(candidate), candidate);
  }
});

test("malformed capsule payloads and non-capsules remain unchanged", async () => {
  const { codec } = await fixture();
  for (const value of [
    "ordinary text", "[capsule 2031-04-05] without newline",
    "[capsule 2031-04-05]\n" + SEAL_MARK,
    "[capsule 2031-04-05]\n" + SEAL_MARK + "not base64",
    "[capsule 2031-04-05]\n" + SEAL_MARK + bytesToB64(new Uint8Array(5))
  ]) assert.equal(await codec.openText(value), value);
  assert.equal(codec.isSealed("[capsule 2031-04-05] ordinary"), false);
});

test("ordinary post format round-trips with the legacy db1 marker and AAD", async () => {
  const { codec } = await fixture();
  const plain = "ordinary post\nUnicode: Łódź 🧪";
  const sealed = await codec.sealAny(plain);
  assert.ok(sealed.startsWith(DB_MARK));
  assert.equal(await codec.openAny(sealed), plain);
  assert.equal(await codec.sealAny(sealed), sealed);
  assert.equal(await codec.openAny(plain), plain);
});

test("db1 ciphertext tampering and wrong keys fail closed", async () => {
  const { codec } = await fixture();
  const sealed = await codec.sealAny("secret post");
  const { prefix, bytes } = splitPayload(sealed, DB_MARK);
  const changed = bytes.slice(); changed[changed.length - 1] ^= 0x80;
  const tampered = joinPayload(prefix, changed);
  assert.equal(await codec.openAny(tampered), tampered);
  const wrong = LainCapsule.create({
    capsuleRe: CAPSULE_RE, sealMark: SEAL_MARK, dbMark: DB_MARK,
    getKey: async () => webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]),
    decrypt: async (params, data) => {
      const key = await webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      return webcrypto.subtle.decrypt(params, key, data);
    },
    bytesToB64, b64ToBytes, crypto: webcrypto
  });
  assert.equal(await wrong.openAny(sealed), sealed);
});

test("invalid construction dependencies are rejected", () => {
  assert.throws(() => LainCapsule.create({}), /Invalid|capsuleRe/);
});
