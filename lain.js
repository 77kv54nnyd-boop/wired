/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
(function () {
"use strict";
const a = "LainDB";
const b = 4;
const c = ["files", "scripts", "LainArchive", "posts", "lm"];
let d = null;
function e() {
if (d)
return d;
d = new Promise((f, g) => {
if (typeof indexedDB === "undefined")
return g(new Error("no IndexedDB"));
const h = indexedDB.open(a, b);
h.onupgradeneeded = () => {
for (const j of c) {
if (!h.result.objectStoreNames.contains(j))
h.result.createObjectStore(j);
}
};
h.onsuccess = () => f(h.result);
h.onerror = () => g(h.error);
h.onblocked = () => g(new Error("blocked"));
});
return d;
}
function l(m, n, o) {
return e().then((p) => new Promise((q, r) => {
const t = p.transaction(n, m);
const u = o(t.objectStore(n));
t.oncomplete = () => q(u.result);
t.onerror = () => r(t.error);
t.onabort = () => r(t.error);
}));
}
function v(w) {
return e().then((x) => new Promise((y, z) => {
const A = x.transaction(w, "readonly");
const B = A.objectStore(w);
const C = B.getAllKeys();
const D = B.getAll();
A.oncomplete = () => y(C.result.map((E, F) => [E, D.result[F]]));
A.onerror = () => z(A.error);
A.onabort = () => z(A.error);
}));
}
function G(H, I, J) {
return e().then((K) => new Promise((L, M) => {
const N = K.transaction([I, J], "readwrite");
const O = N.objectStore(I).get(H);
O.onsuccess = () => {
if (O.result !== undefined) {
N.objectStore(J).put(O.result, H);
N.objectStore(I).delete(H);
}
};
N.oncomplete = () => L();
N.onerror = () => M(N.error);
N.onabort = () => M(N.error);
}));
}
const P = {
ready: e().then(() => v("files")).catch(() => null),
put: (Q, R, S = "files") => l("readwrite", S, (T) => T.put(R, Q)),
del: (U, V = "files") => l("readwrite", V, (W) => W.delete(U)),
get: (X, Y = "files") => l("readonly", Y, (Z) => Z.get(X)),
keys: (_) => e().then(($) => new Promise((aa, ab) => {
const ac = $.transaction(_, "readonly");
const ad = ac.objectStore(_).getAllKeys();
ac.oncomplete = () => aa(ad.result);
ac.onerror = () => ab(ac.error);
})),
move: G,
all: v,
version: "2"
};
if (typeof window !== "undefined")
window.LainDB = P;
})();
