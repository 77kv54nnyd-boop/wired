/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
// “the philosophy of firing the experts and YOLOing AI into everything while hoping shit doesn’t break is now the explicit strategy of our entire economy and our entire government.”
/*
 * LainDB: a small wrapper around the browser's IndexedDB.
 * Stores in the database "LainDB":
 *   files       videos (data URLs), kept by key
 *   scripts     LainFiles (name like 30112026101907.ls -> text)
 *   LainArchive old versions of scripts, kept for later
 *   posts       the saved post list (one record, key "list")
 *   lm          LainMedia files (.lm): { mime, data } records (videos, PDFs, pictures)
 * window.LainDB.ready resolves to the video records as [key, value] pairs, to null when IndexedDB does not exist,
 *   or to { error } with the browser error name when IndexedDB exists but cannot be used.
 */
(function () {
  "use strict";
  const NAME = "LainDB";
  const VERSION = 4;
  const STORES = ["files", "scripts", "LainArchive", "posts", "lm"];
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("no IndexedDB"));
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        for (const name of STORES) {
          if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("blocked"));
    });
    return dbPromise;
  }

  // Runs one request in one store and resolves with its result
  function run(mode, store, action) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error || req.error || new Error("IndexedDB transaction error"));
      tx.onabort = () => reject(tx.error || req.error || new Error("IndexedDB transaction aborted"));
    }));
  }

  // All records of a store as [key, value] pairs
  function all(store) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readonly");
      const s = tx.objectStore(store);
      const keysReq = s.getAllKeys();
      const valsReq = s.getAll();
      tx.oncomplete = () => resolve(keysReq.result.map((k, i) => [k, valsReq.result[i]]));
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  // Moves one record from one store to another in one transaction
  function move(key, from, to) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction([from, to], "readwrite");
      const get = tx.objectStore(from).get(key);
      get.onsuccess = () => {
        if (get.result !== undefined) {
          tx.objectStore(to).put(get.result, key);
          tx.objectStore(from).delete(key);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  const LainDB = {
    // Errors are not hidden as "no IndexedDB": a broken database returns "error", so posts are never kept in another place
    ready: open().then(() => all("files")).catch((error) => (typeof indexedDB === "undefined" ? null : { error: (error && error.name) || "Error" })),
    put: (key, value, store = "files") => run("readwrite", store, (s) => s.put(value, key)),
    // Writes value only when the record's version is still expected; the check and the write are one transaction.
    // Resolves with the new version, or null when another tab changed the record first.
    compareAndPut: (key, value, store, expected) => open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      const s = tx.objectStore(store);
      const vKey = key + ".v";
      let next = null;
      const get = s.get(vKey);
      get.onsuccess = () => {
        const current = get.result === undefined ? 0 : get.result;
        if (current !== expected) return;
        next = current + 1;
        s.put(value, key);
        s.put(next, vKey);
      };
      tx.oncomplete = () => resolve(next);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    })),
    del: (key, store = "files") => run("readwrite", store, (s) => s.delete(key)),
    get: (key, store = "files") => run("readonly", store, (s) => s.get(key)),
    keys: (store) => open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readonly");
      const req = tx.objectStore(store).getAllKeys();
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    })),
    move: move,
    all: all,
    version: "2"
  };
  if (typeof window !== "undefined") window.LainDB = LainDB;
})();
