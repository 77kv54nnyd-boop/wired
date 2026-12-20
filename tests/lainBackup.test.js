/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the real ZIP and encrypted-backup functions from the browser app
// without evaluating its DOM-dependent startup code.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const LainBackup = require("../src/lainBackup.js");
const LainZip = require("../src/lainZip.js");
const LainExport = require("../src/lainExport.js");

const source = fs.readFileSync(path.join(__dirname, "../src/wired.js"), "utf8");

function section(start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  assert.notEqual(from, -1, "source start marker exists: " + start);
  assert.notEqual(to, -1, "source end marker exists: " + end);
  return source.slice(from, to);
}



function makeContext(extra = {}) {
  const context = vm.createContext({
    TextEncoder, TextDecoder, DataView, Uint8Array, Uint32Array, ArrayBuffer,
    Map, Blob, DecompressionStream, crypto: webcrypto,
    t: (key) => key,
    ...LainBackup,
    buildZip: LainExport.buildZip,
    readZip: (bytes, limit) => LainZip.readZip(bytes, limit, (key) => key),
    ...extra
  });
  return Object.assign({}, context, { buildZip: LainExport.buildZip, readZip: (bytes, limit) => LainZip.readZip(bytes, limit, (key) => key) });
}

const api = makeContext();
const enc = (value) => new TextEncoder().encode(value);
const dec = (value) => new TextDecoder().decode(value);
const zipOf = (entries) => api.buildZip(entries.map(([name, value]) => ({ name, bytes: enc(value) })));

test("stored ZIP round-trips UTF-8 names, text and binary data", async () => {
  const zip = api.buildZip([
    { name: "posts/hello.txt", bytes: enc("Hello, 世界") },
    { name: "media/photo.bin", bytes: new Uint8Array([0, 1, 127, 128, 255]) }
  ]);
  const restored = await api.readZip(zip);
  assert.equal(dec(restored.get("posts/hello.txt")), "Hello, 世界");
  assert.deepEqual(Array.from(restored.get("media/photo.bin")), [0, 1, 127, 128, 255]);
  assert.equal(restored.size, 2);
});

test("ZIP reader rejects an invalid signature and a truncated archive", async () => {
  await assert.rejects(api.readZip(new Uint8Array(30)), /notBackupZip/);
  const zip = zipOf([["note.txt", "note"]]);
  await assert.rejects(api.readZip(zip.subarray(0, zip.length - 5)));
});

test("ZIP reader rejects path traversal names", async () => {
  const zip = zipOf([["safe.txt", "payload"]]);
  const changed = zip.slice();
  const needle = enc("safe.txt");
  const replacement = enc("../evil!");
  let hits = 0;
  for (let i = 0; i <= changed.length - needle.length; i++) {
    if (needle.every((byte, j) => changed[i + j] === byte)) {
      changed.set(replacement, i);
      hits++;
      i += needle.length - 1;
    }
  }
  assert.equal(hits, 2, "local and central directory names are both present");
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader rejects duplicate names", async () => {
  const zip = api.buildZip([
    { name: "same.txt", bytes: enc("first") },
    { name: "same.txt", bytes: enc("second") }
  ]);
  await assert.rejects(api.readZip(zip), /zipDamaged/);
});

test("ZIP reader verifies CRC before returning entry data", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const changed = zip.slice();
  const nameLength = new DataView(changed.buffer).getUint16(26, true);
  changed[30 + nameLength] ^= 0x01;
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader rejects inconsistent local-header metadata", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const changed = zip.slice();
  new DataView(changed.buffer).setUint32(14, 0, true);
  await assert.rejects(api.readZip(changed), /zipDamaged/);
});

test("ZIP reader enforces the caller's expanded-size budget", async () => {
  const zip = zipOf([["note.txt", "123456"]]);
  await assert.rejects(api.readZip(zip, 5), /backupTooLarge/);
});

test("ZIP reader rejects ZIP64 and multi-disk archive markers", async () => {
  const zip = zipOf([["note.txt", "payload"]]);
  const zip64 = zip.slice();
  new DataView(zip64.buffer).setUint16(zip64.length - 22 + 10, 0xffff, true);
  await assert.rejects(api.readZip(zip64), /zipDamaged/);
  const multiDisk = zip.slice();
  new DataView(multiDisk.buffer).setUint16(multiDisk.length - 22 + 4, 1, true);
  await assert.rejects(api.readZip(multiDisk), /zipDamaged/);
});

test("encrypted backup round-trips and rejects a wrong password", async () => {
  const original = zipOf([["posts/one.txt", "secret backup"]]);
  const encrypted = await api.encryptBackup(original, "correct horse", { crypto: webcrypto });
  assert.equal(api.isEncryptedBackup(encrypted), true);
  const decrypted = await api.decryptBackup(encrypted, "correct horse", { crypto: webcrypto });
  assert.deepEqual(Array.from(decrypted), Array.from(original));
  await assert.rejects(api.decryptBackup(encrypted, "wrong password", { crypto: webcrypto }), (error) => {
    assert.equal(error.wrongPassword, true);
    return true;
  });
});

test("encrypted backup rejects a tampered authenticated header and unsafe iteration count", async () => {
  const original = zipOf([["note.txt", "secret"]]);
  const encrypted = await api.encryptBackup(original, "password", { crypto: webcrypto });
  const tampered = encrypted.slice();
  tampered[12] ^= 0x01;
  await assert.rejects(api.decryptBackup(tampered, "password", { crypto: webcrypto }), (error) => error.wrongPassword === true);
  const invalidIterations = encrypted.slice();
  new DataView(invalidIterations.buffer).setUint32(8, api.BACKUP_MIN_ITERATIONS - 1, false);
  await assert.rejects(api.decryptBackup(invalidIterations, "password", { crypto: webcrypto }), /backupDamaged/);
});


test("encrypted backup format uses the documented header and supports deterministic randomness", async () => {
  let next = 1;
  const encrypted = await api.encryptBackup(enc("fixture payload"), "password", {
    crypto: webcrypto,
    randomBytes(target) { for (let i = 0; i < target.length; i++) target[i] = next++; }
  });
  assert.equal(dec(encrypted.subarray(0, 8)), "LAINENC1");
  assert.equal(new DataView(encrypted.buffer).getUint32(8, false), api.BACKUP_ITERATIONS);
  assert.deepEqual(Array.from(encrypted.subarray(12, 28)), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.deepEqual(Array.from(encrypted.subarray(28, 40)), Array.from({ length: 12 }, (_, i) => i + 17));
  assert.equal(dec(await api.decryptBackup(encrypted, "password", { crypto: webcrypto })), "fixture payload");
});

test("encrypted backup decrypts typed-array views with non-zero offsets", async () => {
  const original = enc("offset-safe backup");
  const encrypted = await api.encryptBackup(original, "password", { crypto: webcrypto });
  const wrapped = new Uint8Array(encrypted.length + 9);
  wrapped.set(encrypted, 5);
  const view = wrapped.subarray(5, 5 + encrypted.length);
  assert.deepEqual(Array.from(await api.decryptBackup(view, "password", { crypto: webcrypto })), Array.from(original));
});

test("encrypted backup rejects tampering in salt, IV, ciphertext and authentication tag", async () => {
  const encrypted = await api.encryptBackup(enc("tamper check"), "password", { crypto: webcrypto });
  for (const offset of [12, 28, 40, encrypted.length - 1]) {
    const changed = encrypted.slice();
    changed[offset] ^= 0x80;
    await assert.rejects(api.decryptBackup(changed, "password", { crypto: webcrypto }), (error) => error.wrongPassword === true);
  }
});

test("encrypted backup enforces the iteration range when encrypting and decrypting", async () => {
  await assert.rejects(api.encryptBackup(enc("x"), "password", { crypto: webcrypto, iterations: api.BACKUP_MIN_ITERATIONS - 1 }), /backupDamaged/);
  await assert.rejects(api.encryptBackup(enc("x"), "password", { crypto: webcrypto, iterations: api.BACKUP_MAX_ITERATIONS + 1 }), /backupDamaged/);
  const encrypted = await api.encryptBackup(enc("x"), "password", { crypto: webcrypto });
  for (const count of [api.BACKUP_MIN_ITERATIONS - 1, api.BACKUP_MAX_ITERATIONS + 1]) {
    const changed = encrypted.slice();
    new DataView(changed.buffer).setUint32(8, count, false);
    await assert.rejects(api.decryptBackup(changed, "password", { crypto: webcrypto }), /backupDamaged/);
  }
});

test("encrypted backup maps malformed input and authentication failures to caller messages", async () => {
  await assert.rejects(api.decryptBackup(new Uint8Array(4), "password", {
    crypto: webcrypto, messages: { notEncryptedBackup: "localized-format" }
  }), /localized-format/);
  const encrypted = await api.encryptBackup(enc("x"), "password", { crypto: webcrypto });
  await assert.rejects(api.decryptBackup(encrypted, "wrong", {
    crypto: webcrypto, messages: { wrongPassword: "localized-password" }
  }), (error) => error.message === "localized-password" && error.wrongPassword === true);
});

test("encrypted backup detection rejects short and unrelated files", () => {
  assert.equal(api.isEncryptedBackup(new Uint8Array(40)), false);
  assert.equal(api.isEncryptedBackup(enc("not an encrypted backup file")), false);
});


// Restore-path regression tests execute the real restore functions with an isolated
// in-memory LainDB. This verifies ordering and rollback without a browser or IndexedDB.
const restoreSection = section("  async function buildMixedPosts(mixed) {", "  document.getElementById(\"restoreBtn\")");
function makeRestoreHarness(options = {}) {
  const stores = new Map(["scripts", "LainArchive", "lm", "posts"].map((name) => [name, new Map()]));
  const initial = options.initial || {};
  for (const [store, rows] of Object.entries(initial)) {
    for (const [key, value] of Object.entries(rows)) stores.get(store).set(key, value);
  }
  const posts = (options.posts || []).slice();
  const notices = [];
  let putCount = 0;
  const db = {
    async get(key, store = "files") { return stores.get(store).get(key); },
    async put(key, value, store = "files") {
      putCount++;
      if (options.failPutAt === putCount) throw new Error("simulated-write-failure");
      stores.get(store).set(key, value);
    },
    async del(key, store = "files") { stores.get(store).delete(key); }
  };
  const mediaUrls = new Map();
  const mediaInfo = new Map();
  const context = vm.createContext({
    TextEncoder, TextDecoder, DataView, Uint8Array, Uint32Array, ArrayBuffer,
    Map, Set, Date, Blob, Promise, DecompressionStream, URL: { revokeObjectURL() {} },
    FileReader: class {
      readAsDataURL(blob) {
        blob.arrayBuffer().then((bytes) => {
          this.result = "data:" + blob.type + ";base64," + Buffer.from(bytes).toString("base64");
          this.onload();
        }, (error) => { this.error = error; this.onerror(); });
      }
    },
    LainDB: db, mediaUrls, mediaInfo, buildZip: LainExport.buildZip,
    readZip: (bytes, limit) => LainZip.readZip(bytes, limit, (key) => key),
    t: (key) => key,
    loadEntries: () => posts.slice(),
    openText: async (value) => value,
    textEndingOf: () => ".ltext",
    now: (value) => value || new Date("2026-12-18T12:00:00Z"),
    bytesToDataUrl: async (bytes, mime) => "data:" + mime + ";base64," + Array.from(bytes).join("."),
    backupMime: (name) => ({ jpg: "image/jpeg", pdf: "application/pdf" }[name.split(".").pop()] || "application/octet-stream"),
    sniffMime: () => null,
    mediaEndingOf: () => ".bin",
    sealedMedia: async (blob) => ({ mime: blob.type, data: await blob.arrayBuffer() }),
    sealStored: async (value) => value,
    isEncryptedBackup: () => false,
    mixedPostOf: LainBackup.mixedPostOf,
    askPasswordAndDecrypt: async () => null,
    showNotice: async (...args) => notices.push(args),
    renderList() {},
    restoreSummaryText: (postCount, fileCount, skipped) => [postCount, fileCount, skipped].join("/"),
    saveEntries(entries, onFail, onDone) {
      if (options.failPosts) { onFail(); return true; }
      posts.splice(0, posts.length, ...entries);
      onDone();
      return true;
    }
  });
  vm.runInContext(restoreSection
    + "\nthis.restoreApi = { buildZip, restoreBackup };", context, { filename: "src/wired.js (restore path)" });
  return { api: context.restoreApi, stores, posts, notices };
}
function backupFile(zip) {
  const bytes = zip instanceof Uint8Array ? zip : new Uint8Array(zip);
  return { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}
function restoreZip(entries) {
  return makeRestoreHarness().api.buildZip(entries.map(([name, value]) => ({
    name, bytes: typeof value === "string" ? enc(value) : new Uint8Array(value)
  })));
}

test("restore rebuilds a mixed post with its media before saving the post list", async () => {
  const harness = makeRestoreHarness();
  const zip = restoreZip([
    ["posts/post_0001.ltext", "A post with a photo"],
    ["posts/post_0001_picture.jpg", [0xff, 0xd8, 0xff, 0x00]]
  ]);
  await harness.api.restoreBackup(backupFile(zip));
  assert.equal(harness.posts.length, 1, "restore notice: " + JSON.stringify(harness.notices));
  assert.equal(harness.posts[0].text, "A post with a photo");
  assert.ok(harness.posts[0].photo.startsWith("data:image/jpeg;base64,"));
  assert.equal(harness.notices.at(-1)[0], "done");
});

test("restore keeps an existing text post and does not add a duplicate", async () => {
  const existing = { time: new Date("2026-01-01T00:00:00Z"), text: "Keep this version", ls: "01012026000000.ltext" };
  const harness = makeRestoreHarness({ posts: [existing] });
  const zip = restoreZip([["posts/01012026000000.ltext", "Backup's duplicate version"]]);
  await harness.api.restoreBackup(backupFile(zip));
  assert.equal(harness.posts.length, 1);
  assert.equal(harness.posts[0].text, "Keep this version");
  assert.equal(harness.notices.at(-1)[0], "done");
});

test("a failed later file write rolls back earlier restore writes", async () => {
  const harness = makeRestoreHarness({ failPutAt: 2 });
  const zip = restoreZip([
    ["posts/01012026000000.ltext", "New text post"],
    ["ScriptFiles/scripts/notes.ltext", "New script"]
  ]);
  await harness.api.restoreBackup(backupFile(zip));
  assert.equal(harness.stores.get("scripts").size, 0);
  assert.equal(harness.posts.length, 0);
  assert.equal(harness.notices.at(-1)[0], "failure");
});


test("a failed post-list commit rolls back files staged by the restore", async () => {
  const existing = { time: new Date("2026-01-01T00:00:00Z"), text: "Existing post", ls: "01012026000000.ltext" };
  const harness = makeRestoreHarness({ posts: [existing], failPosts: true });
  const zip = restoreZip([
    ["posts/post_0001.ltext", "New mixed post"],
    ["ScriptFiles/scripts/notes.ltext", "New script"]
  ]);
  await harness.api.restoreBackup(backupFile(zip));
  assert.equal(harness.stores.get("scripts").size, 0);
  assert.equal(harness.posts.length, 1);
  assert.equal(harness.posts[0].text, "Existing post");
  assert.equal(harness.notices.at(-1)[0], "failure");
});

 
// These integration tests use fake-indexeddb's IndexedDB implementation and the
// production LainDB wrapper. Failpoints abort actual readwrite transactions.
const { IDBFactory, IDBObjectStore } = require("fake-indexeddb");
const lainDBSource = "/*\n * Lain License 1.0\n * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.\n * Free for non-commercial use and sharing. Modified versions for private use only.\n * Commercial use requires written permission. See LICENSE.\n * Provided AS IS, without warranty.\n */\n// “the philosophy of firing the experts and YOLOing AI into everything while hoping shit doesn’t break is now the explicit strategy of our entire economy and our entire government.”\n/*\n * LainDB: a small wrapper around the browser's IndexedDB.\n * Stores in the database \"LainDB\":\n *   files       videos (data URLs), kept by key\n *   scripts     LainFiles (name like 30112026101907.ls -> text)\n *   LainArchive old versions of scripts, kept for later\n *   posts       the saved post list (one record, key \"list\")\n *   lm          LainMedia files (.lm): { mime, data } records (videos, PDFs, pictures)\n * window.LainDB.ready resolves to the video records as [key, value] pairs, to null when IndexedDB does not exist,\n *   or to { error } with the browser error name when IndexedDB exists but cannot be used.\n */\n(function () {\n  \"use strict\";\n  const NAME = \"LainDB\";\n  const VERSION = 4;\n  const STORES = [\"files\", \"scripts\", \"LainArchive\", \"posts\", \"lm\"];\n  let dbPromise = null;\n\n  function open() {\n    if (dbPromise) return dbPromise;\n    dbPromise = new Promise((resolve, reject) => {\n      if (typeof indexedDB === \"undefined\") return reject(new Error(\"no IndexedDB\"));\n      const req = indexedDB.open(NAME, VERSION);\n      req.onupgradeneeded = () => {\n        for (const name of STORES) {\n          if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);\n        }\n      };\n      req.onsuccess = () => resolve(req.result);\n      req.onerror = () => reject(req.error);\n      req.onblocked = () => reject(new Error(\"blocked\"));\n    });\n    return dbPromise;\n  }\n\n  // Runs one request in one store and resolves with its result\n  function run(mode, store, action) {\n    return open().then((db) => new Promise((resolve, reject) => {\n      const tx = db.transaction(store, mode);\n      const req = action(tx.objectStore(store));\n      tx.oncomplete = () => resolve(req.result);\n      tx.onerror = () => reject(tx.error || req.error || new Error(\"IndexedDB transaction error\"));\n      tx.onabort = () => reject(tx.error || req.error || new Error(\"IndexedDB transaction aborted\"));\n    }));\n  }\n\n  // All records of a store as [key, value] pairs\n  function all(store) {\n    return open().then((db) => new Promise((resolve, reject) => {\n      const tx = db.transaction(store, \"readonly\");\n      const s = tx.objectStore(store);\n      const keysReq = s.getAllKeys();\n      const valsReq = s.getAll();\n      tx.oncomplete = () => resolve(keysReq.result.map((k, i) => [k, valsReq.result[i]]));\n      tx.onerror = () => reject(tx.error);\n      tx.onabort = () => reject(tx.error);\n    }));\n  }\n\n  // Moves one record from one store to another in one transaction\n  function move(key, from, to) {\n    return open().then((db) => new Promise((resolve, reject) => {\n      const tx = db.transaction([from, to], \"readwrite\");\n      const get = tx.objectStore(from).get(key);\n      get.onsuccess = () => {\n        if (get.result !== undefined) {\n          tx.objectStore(to).put(get.result, key);\n          tx.objectStore(from).delete(key);\n        }\n      };\n      tx.oncomplete = () => resolve();\n      tx.onerror = () => reject(tx.error);\n      tx.onabort = () => reject(tx.error);\n    }));\n  }\n\n  const LainDB = {\n    // Errors are not hidden as \"no IndexedDB\": a broken database returns \"error\", so posts are never kept in another place\n    ready: open().then(() => all(\"files\")).catch((error) => (typeof indexedDB === \"undefined\" ? null : { error: (error && error.name) || \"Error\" })),\n    put: (key, value, store = \"files\") => run(\"readwrite\", store, (s) => s.put(value, key)),\n    // Writes value only when the record's version is still expected; the check and the write are one transaction.\n    // Resolves with the new version, or null when another tab changed the record first.\n    compareAndPut: (key, value, store, expected) => open().then((db) => new Promise((resolve, reject) => {\n      const tx = db.transaction(store, \"readwrite\");\n      const s = tx.objectStore(store);\n      const vKey = key + \".v\";\n      let next = null;\n      const get = s.get(vKey);\n      get.onsuccess = () => {\n        const current = get.result === undefined ? 0 : get.result;\n        if (current !== expected) return;\n        next = current + 1;\n        s.put(value, key);\n        s.put(next, vKey);\n      };\n      tx.oncomplete = () => resolve(next);\n      tx.onerror = () => reject(tx.error);\n      tx.onabort = () => reject(tx.error);\n    })),\n    del: (key, store = \"files\") => run(\"readwrite\", store, (s) => s.delete(key)),\n    get: (key, store = \"files\") => run(\"readonly\", store, (s) => s.get(key)),\n    keys: (store) => open().then((db) => new Promise((resolve, reject) => {\n      const tx = db.transaction(store, \"readonly\");\n      const req = tx.objectStore(store).getAllKeys();\n      tx.oncomplete = () => resolve(req.result);\n      tx.onerror = () => reject(tx.error);\n    })),\n    move: move,\n    all: all,\n    version: \"2\"\n  };\n  if (typeof window !== \"undefined\") window.LainDB = LainDB;\n})();\n";
const realRestoreSection = section("  async function buildMixedPosts(mixed) {", "  document.getElementById(\"restoreBtn\")");
const dbZipApi = makeContext();

async function makeIndexedDBRestoreHarness(options = {}) {
  const factory = new IDBFactory();
  const context = vm.createContext({
    indexedDB: factory,
    window: {},
    Promise, Map, Set, Date, TextEncoder, TextDecoder, DataView,
    Uint8Array, Uint32Array, ArrayBuffer, Blob, DecompressionStream,
    URL: { revokeObjectURL() {} },
    crypto: webcrypto
  });
  vm.runInContext(lainDBSource, context, { filename: "src/lain.js (IndexedDB)" });
  const LainDB = context.window.LainDB;
  await LainDB.ready;
  await LainDB.put("list", [], "posts");
  await LainDB.put("list.v", 0, "posts");
  const mediaUrls = new Map();
  const mediaInfo = new Map();
  const notices = [];
  const posts = [];
  const testContext = vm.createContext({
    TextEncoder, TextDecoder, DataView, Uint8Array, Uint32Array, ArrayBuffer,
    Map, Set, Date, Blob, Promise, DecompressionStream, URL: { revokeObjectURL() {} },
    FileReader: class {
      readAsDataURL(blob) {
        blob.arrayBuffer().then((bytes) => {
          this.result = "data:" + blob.type + ";base64," + Buffer.from(bytes).toString("base64");
          this.onload();
        }, (error) => { this.error = error; this.onerror(); });
      }
    },
    LainDB, mediaUrls, mediaInfo, buildZip: LainExport.buildZip,
    readZip: (bytes, limit) => LainZip.readZip(bytes, limit, (key) => key),
    t: (key) => key,
    loadEntries: () => posts.slice(),
    openText: async (value) => value,
    textEndingOf: () => ".ltext",
    now: (value) => value || new Date("2026-12-18T12:00:00Z"),
    bytesToDataUrl: async (bytes, mime) => "data:" + mime + ";base64," + Array.from(bytes).join("."),
    backupMime: (name) => ({ jpg: "image/jpeg", pdf: "application/pdf" }[name.split(".").pop()] || "application/octet-stream"),
    sniffMime: () => null,
    mediaEndingOf: () => ".bin",
    sealedMedia: async (blob) => ({ mime: blob.type, data: await blob.arrayBuffer() }),
    sealStored: async (value) => value,
    isEncryptedBackup: () => false,
    mixedPostOf: LainBackup.mixedPostOf,
    askPasswordAndDecrypt: async () => null,
    showNotice: async (...args) => notices.push(args),
    renderList() {},
    restoreSummaryText: (postCount, fileCount, skipped) => [postCount, fileCount, skipped].join("/"),
    // Same optimistic post-list transaction used by saveEntries, backed by the real
    // LainDB.compareAndPut implementation and a real IndexedDB readwrite transaction.
    saveEntries(entries, onFail, onDone) {
      LainDB.get("list.v", "posts").then((versionNow) => LainDB.compareAndPut("list", entries, "posts", versionNow || 0)).then((version) => {
        if (version === null) { if (onFail) onFail(); return; }
        posts.splice(0, posts.length, ...entries);
        if (onDone) onDone();
      }).catch(() => { if (onFail) onFail(); });
      return true;
    }
  });
  vm.runInContext(realRestoreSection
    + "\nthis.restoreApi = { buildZip, restoreBackup };", testContext, { filename: "src/wired.js (IndexedDB restore)" });
  return { api: testContext.restoreApi, db: LainDB, factory, posts, notices };
}

function indexedDBBackup(entries) {
  return dbZipApi.buildZip(entries.map(([name, value]) => ({
    name, bytes: typeof value === "string" ? enc(value) : new Uint8Array(value)
  })));
}
async function readAll(db, store) {
  return db.all(store);
}

test("real IndexedDB: mixed post media and post list commit successfully", async () => {
  const h = await makeIndexedDBRestoreHarness();
  const zip = indexedDBBackup([
    ["posts/post_0001.ltext", "Mixed post"],
    ["posts/post_0001_picture.jpg", [0xff, 0xd8, 0xff, 0x01]]
  ]);
  await h.api.restoreBackup(backupFile(zip));
  assert.equal((await h.db.get("list", "posts")).length, 1);
  assert.equal((await readAll(h.db, "lm")).length, 0, "inline post image is embedded as data URL");
  assert.equal(h.posts.length, 1);
  assert.equal(h.notices.at(-1)[0], "done");
});

test("real IndexedDB: a failed later file transaction rolls back prior writes", async () => {
  const h = await makeIndexedDBRestoreHarness();
  const originalPut = IDBObjectStore.prototype.put;
  let failed = false;
  IDBObjectStore.prototype.put = function (...args) {
    if (!failed && this.name === "LainArchive") {
      failed = true;
      throw new DOMException("simulated quota failure", "QuotaExceededError");
    }
    return originalPut.apply(this, args);
  };
  try {
    const zip = indexedDBBackup([
      ["posts/01012026000000.ltext", "A post"],
      ["ScriptFiles/scripts/note.ltext", "script body"],
      ["ScriptFiles/LainArchive/old.ltext", "archive body"]
    ]);
    await h.api.restoreBackup(backupFile(zip));
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }
  assert.equal((await readAll(h.db, "scripts")).length, 0, "earlier committed script write was removed");
  assert.equal((await readAll(h.db, "LainArchive")).length, 0);
  assert.equal((await h.db.get("list", "posts")).length, 0);
  assert.equal(h.notices.at(-1)[0], "failure");
});

test("real IndexedDB: a failed post-list transaction rolls back staged files and preserves existing data", async () => {
  const h = await makeIndexedDBRestoreHarness();
  const existing = { time: new Date("2026-01-01T00:00:00Z"), text: "Keep me", ls: "01012026000000.ltext" };
  await h.db.put("existing.ltext", "old script", "scripts");
  // Prime the current post list before enabling the transaction failpoint.
  await h.db.compareAndPut("list", [existing], "posts", 0);
  h.posts.push(existing);
  const originalPut = IDBObjectStore.prototype.put;
  let failed = false;
  IDBObjectStore.prototype.put = function (value, key) {
    if (!failed && this.name === "posts" && key === "list.v") {
      failed = true;
      throw new DOMException("simulated transaction failure", "QuotaExceededError");
    }
    return originalPut.call(this, value, key);
  };
  try {
    const zip = indexedDBBackup([
      ["posts/post_0001.ltext", "New post"],
      ["ScriptFiles/scripts/new.ltext", "new script"]
    ]);
    await h.api.restoreBackup(backupFile(zip));
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }
  assert.equal((await h.db.get("existing.ltext", "scripts")), "old script");
  assert.equal((await h.db.get("new.ltext", "scripts")), undefined);
  const storedPosts = await h.db.get("list", "posts");
  assert.equal(storedPosts.length, 1);
  assert.equal(storedPosts[0].text, "Keep me");
  assert.equal(h.notices.at(-1)[0], "failure");
});
