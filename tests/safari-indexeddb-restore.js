/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Run the production restore path and production LainDB wrapper in desktop Safari.
// This deliberately uses Safari's native IndexedDB, not fake-indexeddb or Playwright WebKit.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { Builder, By, until } = require("selenium-webdriver");

const root = path.join(__dirname, "..");
const wired = fs.readFileSync(path.join(root, "src/wired.js"), "utf8");
const lain = fs.readFileSync(path.join(root, "src/lain.js"), "utf8");
const lainZip = fs.readFileSync(path.join(root, "src/lainZip.js"), "utf8");
const lainBackup = fs.readFileSync(path.join(root, "src/lainBackup.js"), "utf8");
function section(source, start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, "source section exists: " + start);
  return source.slice(a, b);
}
const restoreSource = section(wired, "  async function buildMixedPosts(mixed) {", '  document.getElementById("restoreBtn")');

// Safari can occasionally time out while its Web Inspector process starts on a fresh
// macOS runner. Retry session creation before treating that runner hiccup as a test failure.
async function buildSafariDriver(maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await new Builder().forBrowser("safari").build();
    } catch (error) {
      lastError = error;
      console.warn(`Safari WebDriver startup attempt ${attempt}/${maxAttempts} failed: ${error.message}`);
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
      }
    }
  }
  throw lastError;
}

const server = http.createServer((req, res) => {
  if (req.url === "/lain.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
    res.end(lain);
    return;
  }
  if (req.url === "/lainZip.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
    res.end(lainZip);
    return;
  }
  if (req.url === "/lainBackup.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
    res.end(lainBackup);
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end('<!doctype html><meta charset="utf-8"><title>Wired Safari IndexedDB tests</title><script src="/lain.js"></script><script src="/lainZip.js"></script><script src="/lainBackup.js"></script><main id="result">ready</main>');
});

(async () => {
  let driver;
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    driver = await buildSafariDriver();
    await driver.get(`http://127.0.0.1:${address.port}/`);
    await driver.wait(async () => driver.executeScript("return !!(window.LainDB && window.LainDB.ready)"), 10000);
    const results = await driver.executeAsyncScript(function (restoreCode, done) {
      (async () => {
        const check = (condition, message) => { if (!condition) throw new Error(message); };
        const db = window.LainDB;
        const ready = await db.ready;
        check(!ready || !ready.error, "production LainDB failed to open in Safari: " + JSON.stringify(ready));
        const nativeIndexedDB = window.indexedDB;
        check(!!nativeIndexedDB && typeof IDBFactory !== "undefined", "Safari native IndexedDB is unavailable");

        const clear = async () => {
          const request = nativeIndexedDB.open("LainDB", 4);
          const database = await new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          await new Promise((resolve, reject) => {
            const tx = database.transaction(["files", "scripts", "LainArchive", "posts", "lm"], "readwrite");
            for (const name of ["files", "scripts", "LainArchive", "posts", "lm"]) tx.objectStore(name).clear();
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error || new Error("clear aborted"));
            tx.onerror = () => reject(tx.error || new Error("clear failed"));
          });
          database.close();
          await db.put("list", [], "posts");
          await db.put("list.v", 0, "posts");
        };
        const rows = async (store) => db.all(store);
        const makeZip = window.LainZip.makeZip;
        const readZip = window.LainZip.readZip;
        const enc = (value) => new TextEncoder().encode(value);
        const zip = (items) => makeZip(items.map(([name, value]) => ({
          name, data: typeof value === "string" ? enc(value) : new Uint8Array(value)
        })));
        const notices = [];
        const posts = [];
        const mediaUrls = new Map();
        const mediaInfo = new Map();
        const restoreFactory = new Function(
          "makeZip", "readZip", "LainDB", "mediaUrls", "mediaInfo", "t", "loadEntries", "openText",
          "textEndingOf", "now", "bytesToDataUrl", "backupMime", "sniffMime",
          "mediaEndingOf", "sealedMedia", "sealStored", "isEncryptedBackup",
          "askPasswordAndDecrypt", "showNotice", "renderList", "restoreSummaryText",
          "saveEntries", "mixedPostOf",
          restoreCode + "return { buildZip: makeZip, restoreBackup };"
        );
        const saveEntries = (entries, onFail, onDone) => {
          db.get("list.v", "posts")
            .then((version) => db.compareAndPut("list", entries, "posts", version || 0))
            .then((version) => {
              if (version === null) { if (onFail) onFail(); return; }
              posts.splice(0, posts.length, ...entries);
              if (onDone) onDone();
            }, () => { if (onFail) onFail(); });
          return true;
        };
        const restore = restoreFactory(
          makeZip, readZip, db, mediaUrls, mediaInfo, (key) => key, () => posts.slice(),
          async (value) => value, () => ".ltext", (value) => value || new Date("2026-12-18T12:00:00Z"),
          async (bytes, mime) => "data:" + mime + ";base64," + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")),
          (name) => ({ jpg: "image/jpeg", pdf: "application/pdf" }[name.split(".").pop()] || "application/octet-stream"),
          () => null, () => ".bin", async (blob) => ({ mime: blob.type, data: await blob.arrayBuffer() }),
          async (value) => value, () => false, async () => null,
          async (...args) => notices.push(args), () => {},
          (postCount, fileCount, skipped) => [postCount, fileCount, skipped].join("/"),
          saveEntries, window.LainBackup.mixedPostOf
        );
        const backupFile = (blob) => ({ size: blob.size, arrayBuffer: async () => blob.arrayBuffer() });
        const resetMemory = () => { posts.length = 0; notices.length = 0; mediaUrls.clear(); mediaInfo.clear(); };

        // 1. Successful mixed post: native Safari IndexedDB commits the post list.
        await clear(); resetMemory();
        await restore.restoreBackup(backupFile(zip([
          ["posts/post_0001.ltext", "Safari mixed post"],
          ["posts/post_0001_picture.jpg", [255, 216, 255, 1]]
        ])));
        const saved = await db.get("list", "posts");
        check(saved && saved.length === 1 && saved[0].text === "Safari mixed post", "mixed post was not committed to native IndexedDB; saved=" + JSON.stringify(saved) + "; memoryPosts=" + JSON.stringify(posts) + "; notices=" + JSON.stringify(notices));
        check(saved[0].photo.startsWith("data:image/jpeg;base64,"), "mixed image was not restored");
        check(notices.at(-1)[0] === "done", "successful restore did not report done");

        // 2. Abort a real Safari readwrite transaction on a later store write.
        await clear(); resetMemory();
        const originalPut = IDBObjectStore.prototype.put;
        let tripped = false;
        IDBObjectStore.prototype.put = function (...args) {
          if (!tripped && this.name === "LainArchive") {
            tripped = true;
            this.transaction.abort();
            throw new DOMException("injected Safari IndexedDB transaction failure", "QuotaExceededError");
          }
          return originalPut.apply(this, args);
        };
        try {
          await restore.restoreBackup(backupFile(zip([
            ["posts/01012026000000.ltext", "A post"],
            ["ScriptFiles/scripts/note.ltext", "script body"],
            ["ScriptFiles/LainArchive/old.ltext", "archive body"]
          ])));
        } finally { IDBObjectStore.prototype.put = originalPut; }
        check(tripped, "later-store failure injection did not run");
        check((await rows("scripts")).length === 0, "earlier committed script write was not rolled back");
        check((await rows("LainArchive")).length === 0, "failed archive transaction left a record");
        check((await db.get("list", "posts")).length === 0, "failed restore changed the post list");
        check(notices.at(-1)[0] === "failure", "failed restore did not report failure");

        // 3. Abort the actual native post-list transaction and preserve prior data.
        await clear(); resetMemory();
        const existing = { time: new Date("2026-01-01T00:00:00Z"), text: "Keep me", ls: "01012026000000.ltext" };
        await db.put("existing.ltext", "old script", "scripts");
        await db.compareAndPut("list", [existing], "posts", 0);
        posts.push(existing);
        tripped = false;
        IDBObjectStore.prototype.put = function (value, key) {
          if (!tripped && this.name === "posts" && key === "list.v") {
            tripped = true;
            this.transaction.abort();
            throw new DOMException("injected Safari post-list transaction failure", "QuotaExceededError");
          }
          return originalPut.call(this, value, key);
        };
        try {
          await restore.restoreBackup(backupFile(zip([
            ["posts/post_0001.ltext", "New post"],
            ["ScriptFiles/scripts/new.ltext", "new script"]
          ])));
        } finally { IDBObjectStore.prototype.put = originalPut; }
        check(tripped, "post-list failure injection did not run");
        check(await db.get("existing.ltext", "scripts") === "old script", "existing content was modified");
        check(await db.get("new.ltext", "scripts") === undefined, "staged file was not rolled back");
        const preserved = await db.get("list", "posts");
        check(preserved.length === 1 && preserved[0].text === "Keep me", "existing post list was not preserved");
        check(notices.at(-1)[0] === "failure", "post-list failure did not report failure");

        return {
          browser: "Safari",
          indexedDB: "native Safari IndexedDB",
          tests: [
            "mixed post and image restore commits successfully",
            "later native readwrite transaction abort rolls back earlier writes",
            "post-list transaction abort rolls back staged files and preserves existing data"
          ]
        };
      })().then(
        (value) => done({ ok: true, value }),
        (error) => done({
          ok: false,
          error: {
            name: error && error.name || "Error",
            message: error && error.message || String(error),
            stack: error && error.stack || ""
          }
        })
      );
    }, restoreSource);
    if (!results.ok) {
      const failure = results.error || {};
      throw new Error(
        "Safari browser test failed [" + (failure.name || "Error") + "]: " +
        (failure.message || "Unknown browser-side failure") +
        (failure.stack ? "\nBrowser stack:\n" + failure.stack : "")
      );
    }
    for (const name of results.value.tests) console.log("PASS Safari IndexedDB: " + name);
    console.log("Verified browser: " + results.value.browser + " (" + results.value.indexedDB + ")");
  } finally {
    if (driver) await driver.quit();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
