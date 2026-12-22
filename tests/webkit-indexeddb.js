/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Browser-engine regression test for IndexedDB transaction rollback in Playwright WebKit.
// This is WebKit engine coverage on Linux, not native Safari or iOS Safari.
const assert = require("node:assert/strict");
const http = require("node:http");
const { webkit } = require("playwright");

(async () => {
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    response.end("<!doctype html><meta charset=utf-8><title>WebKit IndexedDB test</title>");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/`);
    const result = await page.evaluate(async () => {
      const dbName = "WiredWebKitIndexedDBRegression";
      await new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase(dbName);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("database deletion blocked"));
      });
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore("records", { keyPath: "id" });
          request.result.createObjectStore("metadata");
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      const commit = await new Promise((resolve, reject) => {
        const tx = db.transaction(["records", "metadata"], "readwrite");
        tx.objectStore("records").put({ id: "committed", value: "kept" });
        tx.objectStore("metadata").put("v1", "version");
        tx.oncomplete = () => resolve(true);
        tx.onabort = () => reject(tx.error || new Error("initial transaction aborted"));
        tx.onerror = () => reject(tx.error || new Error("initial transaction failed"));
      });
      if (!commit) throw new Error("initial transaction did not commit");

      let aborted = false;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(["records", "metadata"], "readwrite");
        tx.objectStore("records").put({ id: "must-roll-back", value: "temporary" });
        tx.objectStore("metadata").put("v2", "version");
        tx.abort();
        tx.onabort = () => { aborted = true; resolve(); };
        tx.onerror = () => {};
        tx.oncomplete = () => reject(new Error("aborted transaction unexpectedly committed"));
      });

      const values = await new Promise((resolve, reject) => {
        const tx = db.transaction(["records", "metadata"], "readonly");
        const records = tx.objectStore("records").getAll();
        const version = tx.objectStore("metadata").get("version");
        tx.oncomplete = () => resolve({ records: records.result, version: version.result });
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      await new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase(dbName);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
      });
      return { aborted, values };
    });

    assert.equal(result.aborted, true, "WebKit did not report the transaction abort");
    assert.deepEqual(result.values.records, [{ id: "committed", value: "kept" }], "aborted record leaked into committed data");
    assert.equal(result.values.version, "v1", "aborted metadata write was not rolled back");
    console.log("PASS WebKit IndexedDB: committed writes remain intact");
    console.log("PASS WebKit IndexedDB: aborted multi-store transaction rolls back every write");
    console.log("Verified engine: Playwright WebKit (not native Safari)");
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
