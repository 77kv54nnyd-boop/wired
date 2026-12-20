/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the production LainDB wrapper against isolated IndexedDB databases.
// fake-indexeddb supplies IndexedDB in Node; no DOM or browser is required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { IDBFactory } = require("fake-indexeddb");

const source = fs.readFileSync(path.join(__dirname, "../src/lain.js"), "utf8");
const stores = ["files", "scripts", "LainArchive", "posts", "lm"];

function makeLainDB(options = {}) {
  const context = vm.createContext({
    Promise,
    indexedDB: options.withoutIndexedDB ? undefined : new IDBFactory(),
    window: {}
  });
  if (options.withoutIndexedDB) delete context.indexedDB;
  vm.runInContext(source, context, { filename: "src/lain.js" });
  return context.window.LainDB;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test("ready opens LainDB and resolves the initial files list", async () => {
  const db = makeLainDB();
  assert.deepEqual(plain(await db.ready), []);
  assert.equal(db.version, "2");
});

test("all five object stores support independent CRUD operations", async () => {
  const db = makeLainDB();
  await db.ready;
  for (const store of stores) {
    await db.put("record", { store, value: 1 }, store);
    assert.deepEqual(plain(await db.get("record", store)), { store, value: 1 });
    await db.put("record", { store, value: 2 }, store);
    assert.deepEqual(plain(await db.get("record", store)), { store, value: 2 });
    await db.del("record", store);
    assert.equal(await db.get("record", store), undefined);
  }
});

test("put, get, keys and all use the files store by default", async () => {
  const db = makeLainDB();
  await db.ready;
  await db.put("alpha", "first");
  await db.put("beta", "second");
  assert.equal(await db.get("alpha"), "first");
  assert.deepEqual(plain(await db.keys("files")), ["alpha", "beta"]);
  assert.deepEqual(plain(await db.all("files")), [["alpha", "first"], ["beta", "second"]]);
  assert.deepEqual(plain(await db.ready), []);
});

test("all returns matching key/value pairs for a named store", async () => {
  const db = makeLainDB();
  await db.ready;
  await db.put("old-script.ls", "old", "LainArchive");
  await db.put("new-script.ls", "new", "scripts");
  assert.deepEqual(plain(await db.all("LainArchive")), [["old-script.ls", "old"]]);
  assert.deepEqual(plain(await db.all("scripts")), [["new-script.ls", "new"]]);
});

test("move transfers a record between stores and leaves a missing source untouched", async () => {
  const db = makeLainDB();
  await db.ready;
  await db.put("clip.mp4", "video-data", "files");
  await db.move("clip.mp4", "files", "lm");
  assert.equal(await db.get("clip.mp4", "files"), undefined);
  assert.equal(await db.get("clip.mp4", "lm"), "video-data");
  await db.move("missing", "files", "lm");
  assert.equal(await db.get("missing", "lm"), undefined);
});

test("compareAndPut creates and advances versions and rejects stale versions", async () => {
  const db = makeLainDB();
  await db.ready;
  assert.equal(await db.compareAndPut("document", "first", "scripts", 0), 1);
  assert.equal(await db.compareAndPut("document", "stale", "scripts", 0), null);
  assert.equal(await db.get("document", "scripts"), "first");
  assert.equal(await db.get("document.v", "scripts"), 1);
  assert.equal(await db.compareAndPut("document", "second", "scripts", 1), 2);
  assert.equal(await db.get("document", "scripts"), "second");
  assert.equal(await db.get("document.v", "scripts"), 2);
});

test("concurrent compareAndPut calls with the same expected version allow only one writer", async () => {
  const db = makeLainDB();
  await db.ready;
  const results = await Promise.all([
    db.compareAndPut("shared", "writer-a", "posts", 0),
    db.compareAndPut("shared", "writer-b", "posts", 0)
  ]);
  assert.equal(results.filter((value) => value === 1).length, 1);
  assert.equal(results.filter((value) => value === null).length, 1);
  assert.equal(await db.get("shared.v", "posts"), 1);
  assert.ok(["writer-a", "writer-b"].includes(await db.get("shared", "posts")));
});

test("invalid store names reject instead of silently succeeding", async () => {
  const db = makeLainDB();
  await db.ready;
  await assert.rejects(db.get("anything", "not-a-store"));
});

test("ready resolves null when IndexedDB is unavailable", async () => {
  const db = makeLainDB({ withoutIndexedDB: true });
  assert.equal(await db.ready, null);
  await assert.rejects(db.get("anything"));
});
