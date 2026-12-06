/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
async function encodeGif(a, d, e, g, h) {
let j = new Uint8Array(1 << 20);
let l = 0;
const m = (o) => {
if (l + o <= j.length)
return;
let q = j.length;
while (l + o > q)
q *= 2;
const r = new Uint8Array(q);
r.set(j.subarray(0, l));
j = r;
};
const s = (...t) => { m(t.length); for (const u of t)
j[l++] = u; };
const w = (x) => s(x & 255, (x >> 8) & 255);
s(71, 73, 70, 56, 57, 97);
w(a);
w(d);
s(0xF1, 0, 0);
s(255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0);
s(0x21, 0xFF, 0x0B);
for (const y of "NETSCAPE2.0")
s(y.charCodeAt(0));
s(3, 1, 0, 0, 0);
for (let z = 0; z < e; z++) {
s(0x21, 0xF9, 0x04, 0x04);
w(g);
s(0, 0);
s(0x2C);
w(0);
w(0);
w(a);
w(d);
s(0);
const A = lzwEncode(h(z), 2);
s(2);
for (let B = 0; B < A.length; B += 255) {
const C = Math.min(255, A.length - B);
m(C + 1);
j[l++] = C;
j.set(A.subarray(B, B + C), l);
l += C;
}
s(0);
if (z % 4 === 3)
await new Promise((D) => setTimeout(D, 0));
}
s(0x3B);
return new Blob([j.subarray(0, l)], { type: "image/gif" });
}
function lzwEncode(E, F) {
let G = new Uint8Array(1 << 16);
let H = 0;
const I = (J) => {
if (H === G.length) {
const K = new Uint8Array(G.length * 2);
K.set(G);
G = K;
}
G[H++] = J;
};
const L = 1 << F;
const M = L + 1;
let N = F + 1;
let O = 0;
let P = 0;
const Q = (R) => {
O |= R << P;
P += N;
while (P >= 8) {
I(O & 255);
O >>>= 8;
P -= 8;
}
};
let S = new Map();
let T = M + 1;
Q(L);
let U = E[0];
for (let V = 1; V < E.length; V++) {
const W = E[V];
const X = (U << 8) | W;
const Y = S.get(X);
if (Y !== undefined) {
U = Y;
continue;
}
Q(U);
S.set(X, T);
T++;
if (T > (1 << N) && N < 12)
N++;
if (T >= 4096) {
Q(L);
S = new Map();
T = M + 1;
N = F + 1;
}
U = W;
}
Q(U);
Q(M);
if (P > 0)
I(O & 255);
return G.subarray(0, H);
}
