/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
(function () {
"use strict";
const NAME = "LainDB";
const VERSION = 4;
const STORES = ["files", "scripts", "LainArchive", "posts", "lm"];
let dbPromise = null;
function open() {
if (dbPromise)
return dbPromise;
dbPromise = new Promise((resolve, reject) => {
if (typeof indexedDB === "undefined")
return reject(new Error("no IndexedDB"));
const req = indexedDB.open(NAME, VERSION);
req.onupgradeneeded = () => {
for (const name of STORES) {
if (!req.result.objectStoreNames.contains(name))
req.result.createObjectStore(name);
}
};
req.onsuccess = () => resolve(req.result);
req.onerror = () => reject(req.error);
req.onblocked = () => reject(new Error("blocked"));
});
return dbPromise;
}
function run(mode, store, action) {
return open().then((db) => new Promise((resolve, reject) => {
const tx = db.transaction(store, mode);
const req = action(tx.objectStore(store));
tx.oncomplete = () => resolve(req.result);
tx.onerror = () => reject(tx.error);
tx.onabort = () => reject(tx.error);
}));
}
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
ready: open().then(() => all("files")).catch(() => null),
put: (key, value, store = "files") => run("readwrite", store, (s) => s.put(value, key)),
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
if (typeof window !== "undefined")
window.LainDB = LainDB;
})();
