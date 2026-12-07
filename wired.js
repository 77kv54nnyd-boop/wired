const APP_VERSION = "0.1.235";
const KEY = "wired_chat";
const messageBox = document.getElementById("messageBox");
document.getElementById("version").textContent = "Layer:01 " + APP_VERSION;
const errorMsg = document.getElementById("errorMsg");
const composerEl = document.getElementById("composer");
const composerBar = document.getElementById("composerBar");
const editPanel = document.getElementById("editPanel");
const editArea = document.getElementById("editArea");
const editSave = document.getElementById("editSave");
const editClose = document.getElementById("editClose");
const editPreviews = document.getElementById("editPreviews");
const sendBtn = document.getElementById("sendBtn");
const postList = document.getElementById("postList");
function fitToViewport() {
const o = window.visualViewport;
const u = o ? o.height : window.innerHeight;
const w = o ? o.offsetTop : 0;
const z = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
const A = document.documentElement.style;
if (A.getPropertyValue("--app-h") !== u + "px")
A.setProperty("--app-h", u + "px");
if (A.getPropertyValue("--app-top") !== w + "px")
A.setProperty("--app-top", w + "px");
if (window.scrollX || window.scrollY)
window.scrollTo(0, 0);
if (z)
postList.scrollTop = postList.scrollHeight;
}
if (window.visualViewport) {
window.visualViewport.addEventListener("resize", fitToViewport);
window.visualViewport.addEventListener("scroll", fitToViewport);
}
window.addEventListener("resize", fitToViewport);
document.addEventListener("focusin", (B) => {
if (B.target.closest && B.target.closest(".dialogBox"))
setTimeout(() => B.target.scrollIntoView({ block: "center" }), 350);
});
let stickToBottom = true;
postList.addEventListener("scroll", () => {
stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
}, { passive: true });
postList.addEventListener("load", (C) => {
if (C.target.tagName === "IMG" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
postList.addEventListener("loadedmetadata", (D) => {
if (D.target.tagName === "VIDEO" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
let tapScrollKeep = null;
postList.addEventListener("pointerdown", (E) => {
tapScrollKeep = E.target.closest && E.target.closest("button") ? postList.scrollTop : null;
}, true);
postList.addEventListener("click", (F) => {
if (tapScrollKeep !== null && F.target.closest && F.target.closest("button"))
postList.scrollTop = tapScrollKeep;
tapScrollKeep = null;
}, true);
messageBox.addEventListener("focus", () => setTimeout(() => { fitToViewport(); postList.scrollTop = postList.scrollHeight; }, 300));
fitToViewport();
const photoBtn = document.getElementById("photoBtn");
const fileInput = document.getElementById("fileInput");
const backupInput = document.getElementById("backupInput");
const preview = document.getElementById("preview");
const previewImage = document.getElementById("previewImage");
const removePhotoBtn = document.getElementById("removePhotoBtn");
const plusBtn = document.getElementById("plusBtn");
const plusMenu = document.getElementById("plusMenu");
let currentPhoto = null;
let currentVideo = null;
let currentPdf = null;
let currentVideoThumb = null;
let currentPdfName = "";
let currentAudio = null;
let currentAudioMeta = null;
const MAX_VIDEO_BYTES = 1.5 * 1024 * 1024;
const MAX_PDF_BYTES = 1 * 1024 * 1024;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const previewVideoBox = document.getElementById("previewVideoBox");
const previewVideo = document.getElementById("previewVideo");
const removeVideoBtn = document.getElementById("removeVideoBtn");
const previewPdfBox = document.getElementById("previewPdfBox");
const previewPdfName = document.getElementById("previewPdfName");
const removePdfBtn = document.getElementById("removePdfBtn");
const previewAudioBox = document.getElementById("previewAudioBox");
const previewAudioName = document.getElementById("previewAudioName");
const previewAudioCover = document.getElementById("previewAudioCover");
const removeAudioBtn = document.getElementById("removeAudioBtn");
function fileToDataUrl(G) {
return new Promise((I, J) => {
const K = new FileReader();
K.onload = () => I(K.result);
K.onerror = J;
K.readAsDataURL(G);
});
}
let editIndex = null;
const LEGACY_KEY = "kurznachrichten_test";
function convertLegacyEntry(L) {
return {
time: L.time,
text: L.text,
emojis: L.emojis || [],
photo: L.photo || null,
video: L.video || null,
edited: !!L.edited
};
}
const LainDB = window.LainDB || { ready: Promise.resolve(null), put: () => Promise.reject(new Error("no LainDB")), del: () => Promise.resolve(), get: () => Promise.resolve(undefined), keys: () => Promise.resolve([]), move: () => Promise.resolve(), all: () => Promise.resolve([]) };
const VIDEO_REF = "lainDB:";
const MEDIA_FIELDS = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
const mediaUrls = new Map();
const mediaInfo = new Map();
const pendingMedia = [];
let mediaOk = false;
function mimeOf(N) {
if (N instanceof Blob)
return N.type;
if (mediaInfo.has(N))
return mediaInfo.get(N).mime;
const O = /^data:([^;,]+)/.exec(String(N));
return O ? O[1] : "";
}
function dataUrlToBlob(P) {
const Q = atob(P.slice(P.indexOf(",") + 1));
const R = new Uint8Array(Q.length);
for (let T = 0; T < Q.length; T++)
R[T] = Q.charCodeAt(T);
return new Blob([R], { type: mimeOf(P) });
}
function addMedia(U, V) {
const X = URL.createObjectURL(V);
mediaUrls.set(U, X);
mediaInfo.set(X, { key: U, mime: V.type, blob: V });
return X;
}
function keyForMedia(Y) {
if (mediaInfo.has(Y))
return mediaInfo.get(Y).key;
const Z = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const _ = dataUrlToBlob(Y);
addMedia(Z, _);
pendingMedia.push(LainDB.put(Z, _).then(() => true, () => false));
return Z;
}
function flushMedia() {
return Promise.all(pendingMedia.splice(0)).then(($) => $.every(Boolean));
}
const lsNames = new Set();
function lsNameNow(aa = ".ltext") {
const ab = new Date();
const ac = (ad) => String(ad).padStart(2, "0");
const ae = ac(ab.getDate()) + ac(ab.getMonth() + 1) + ab.getFullYear() + ac(ab.getHours()) + ac(ab.getMinutes()) + ac(ab.getSeconds());
let af = ae + aa;
for (let ag = 2; lsNames.has(af); ag++)
af = ae + "-" + ag + aa;
lsNames.add(af);
return af;
}
function keepTextFile(ah, ai) {
const aj = ai ? ai.ls : null;
if (aj)
LainDB.move(aj, "scripts", "LainArchive").catch(() => { });
if (ah.ls)
sealText(ah.text).then((ak) => LainDB.put(ah.ls, ak, "scripts")).catch(() => { });
}
function resolveMedia(al) {
for (const am of al) {
for (const an of MEDIA_FIELDS) {
if (typeof am[an] === "string" && am[an].startsWith(VIDEO_REF)) {
const ao = mediaUrls.get(am[an].slice(VIDEO_REF.length));
if (ao)
am[an] = ao;
}
}
}
return al;
}
function mediaRefsOf(ap) {
let aq = ap;
for (const ar of MEDIA_FIELDS) {
const as = ap[ar];
if (typeof as !== "string" || !(as.startsWith("data:") || mediaInfo.has(as)))
continue;
aq = Object.assign({}, aq, { [ar]: VIDEO_REF + keyForMedia(as) });
}
return aq;
}
function mediaKeysIn(au) {
const av = new Set();
for (const aw of au) {
for (const ax of MEDIA_FIELDS) {
if (typeof aw[ax] === "string" && aw[ax].startsWith(VIDEO_REF))
av.add(aw[ax].slice(VIDEO_REF.length));
}
}
return av;
}
function removeUnusedMedia() {
const ay = mediaKeysIn(postsCache);
for (const [az, aA] of [...mediaUrls]) {
if (ay.has(az))
continue;
URL.revokeObjectURL(aA);
mediaInfo.delete(aA);
mediaUrls.delete(az);
LainDB.del(az).catch(() => { });
}
}
let storageUnreadable = false;
const POSTS_KEY = "list";
let postsBackend = "none";
let postsCache = [];
function readLocalPosts() {
const aB = localStorage.getItem(KEY);
if (aB !== null) {
const aC = JSON.parse(aB);
if (!Array.isArray(aC))
throw new Error("posts are not a list");
return aC;
}
const aD = localStorage.getItem(LEGACY_KEY);
if (aD === null)
return [];
return JSON.parse(aD).map(convertLegacyEntry);
}
async function startPosts(aE) {
if (aE === null) {
postsBackend = "local";
return;
}
let aF = await LainDB.get(POSTS_KEY, "posts");
const aG = !Array.isArray(aF);
if (aG)
aF = readLocalPosts();
const aH = aF;
if (mediaOk)
aF = aF.map((aI) => mediaRefsOf(aI));
const aJ = aF.some((aK, aL) => aK !== aH[aL]);
if (aG || aJ) {
const aM = (await flushMedia()) && (await sealPosts(aF).then((aN) => LainDB.put(POSTS_KEY, aN, "posts")).then(() => true, () => false));
if (!aM) {
if (aG)
throw new Error("media");
aF = aH;
errorMsg.textContent = t("errMediaUpdate");
}
else if (aG) {
const aO = await LainDB.get(POSTS_KEY, "posts");
if (Array.isArray(aO) && aO.length === aF.length && localStorage.getItem(KEY) !== null) {
localStorage.removeItem(KEY);
}
}
}
await renameLsFiles(aF).catch(() => { });
await renameMediaFiles().catch(() => { });
postsCache = await openPosts(aF);
postsBackend = "db";
}
function loadEntries() {
if (postsBackend === "db")
return resolveMedia(postsCache.map((aP) => Object.assign({}, aP)));
if (postsBackend === "none")
return [];
try {
return resolveMedia(readLocalPosts());
}
catch {
storageUnreadable = true;
errorMsg.textContent = t("savedUnreadable");
return [];
}
}
function saveEntries(aQ, aR, aS) {
if (storageUnreadable)
return false;
if (postsBackend === "none") {
errorMsg.textContent = t("stillLoading");
return false;
}
const aT = aQ.map((aU) => (mediaOk ? mediaRefsOf(aU) : aU));
if (postsBackend === "db") {
const aV = postsCache;
postsCache = aT;
flushMedia().then((aW) => {
if (!aW)
throw new Error("media");
return sealPosts(aT);
}).then((aX) => LainDB.put(POSTS_KEY, aX, "posts")).then(() => { if (mediaOk)
removeUnusedMedia(); if (aS)
aS(); }).catch((aY) => {
const aZ = postsCache === aT;
if (aZ)
postsCache = aV;
if (aZ && aR)
aR();
errorMsg.textContent = aY.message === "media" ? t("errMedia")
: aY.message === "seal" ? t("errSeal")
: t("errStorage");
});
}
else {
try {
localStorage.setItem(KEY, JSON.stringify(aT));
}
catch {
errorMsg.textContent = t("errStorage");
return false;
}
if (aS)
aS();
}
return true;
}
function safeMedia(a_, a$) {
if (typeof a_ !== "string")
return "";
if (mediaInfo.has(a_))
return mimeOf(a_).startsWith(a$ + "/") ? a_ : "";
return a_.startsWith("data:" + a$ + "/") ? a_ : "";
}
function postToolsFooter(ba) {
const bb = document.createDocumentFragment();
if (!ba)
return bb;
const bc = document.createElement("div");
bc.className = "statRule";
const bd = document.createElement("div");
bd.className = "postToolsFooter";
bd.appendChild(ba);
bb.append(bc, bd);
return bb;
}
function safePdf(be) {
if (typeof be !== "string")
return "";
if (mediaInfo.has(be))
return mimeOf(be) === "application/pdf" ? be : "";
return be.startsWith("data:application/pdf;") ? be : "";
}
const videoAddresses = new Map();
function videoSrc(bf) {
if (mediaInfo.has(bf))
return bf;
if (videoAddresses.has(bf))
return videoAddresses.get(bf);
const bg = atob(bf.slice(bf.indexOf(",") + 1));
const bh = new Uint8Array(bg.length);
for (let bi = 0; bi < bg.length; bi++)
bh[bi] = bg.charCodeAt(bi);
const bj = URL.createObjectURL(new Blob([bh], { type: bf.slice(5, bf.indexOf(";")) }));
videoAddresses.set(bf, bj);
return bj;
}
function withTimeout(bk, bl) {
return new Promise((bm, bn) => {
const bo = setTimeout(() => bn(new Error("timeout")), bl);
bk.then((bp) => { clearTimeout(bo); bm(bp); }, (bq) => { clearTimeout(bo); bn(bq); });
});
}
function videoFrame(br) {
return new Promise((bs, bt) => {
const bu = document.createElement("video");
bu.muted = true;
bu.playsInline = true;
bu.preload = "auto";
bu.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bu);
let bv = null;
const bw = (bx, by) => { clearTimeout(bv); bu.remove(); bx(by); };
bv = setTimeout(() => bw(bt, new Error("timeout")), 8000);
let bz = false;
const bA = () => {
if (bz)
return;
bz = true;
bu.currentTime = 0.1;
};
bu.onloadedmetadata = bA;
bu.onloadeddata = bA;
bu.onseeked = () => {
try {
const bB = Math.min(1, 480 / Math.max(bu.videoWidth, bu.videoHeight, 1));
const bC = document.createElement("canvas");
bC.width = Math.max(1, Math.round(bu.videoWidth * bB));
bC.height = Math.max(1, Math.round(bu.videoHeight * bB));
bC.getContext("2d").drawImage(bu, 0, 0, bC.width, bC.height);
bw(bs, bC.toDataURL("image/jpeg", 0.8));
}
catch (bD) {
bw(bt, bD);
}
};
bu.onerror = () => bw(bt, new Error("no video"));
bu.src = br;
});
}
function videoThumbnail(bE) {
const bF = URL.createObjectURL(bE);
return videoFrame(bF).finally(() => URL.revokeObjectURL(bF));
}
function blankPicture(bG, bH) {
return new Promise((bI) => {
const bJ = document.createElement("canvas");
bJ.width = bG;
bJ.height = bH;
const bK = bJ.getContext("2d");
bK.fillStyle = "#000000";
bK.fillRect(0, 0, bG, bH);
const bL = Math.round(bH * 0.156), bM = Math.round(bH * 0.044);
const bN = new Image();
bN.onload = () => { bK.drawImage(bN, bG - bL - bM, bM, bL, bL); bI(bJ.toDataURL("image/jpeg", 0.85)); };
bN.onerror = () => bI(bJ.toDataURL("image/jpeg", 0.85));
bN.src = "icon-180.png";
});
}
let placeholderPromise = null;
function videoPlaceholder() {
if (!placeholderPromise)
placeholderPromise = blankPicture(640, 360);
return placeholderPromise;
}
let audioPlaceholderPromise = null;
function audioPlaceholder() {
if (!audioPlaceholderPromise)
audioPlaceholderPromise = blankPicture(480, 480);
return audioPlaceholderPromise;
}
const posterSource = new WeakMap();
const posterCache = new Map();
function posterFor(bO) {
if (!posterCache.has(bO))
posterCache.set(bO, videoFrame(videoSrc(bO)));
return posterCache.get(bO);
}
function makePoster(bP) {
const bQ = posterSource.get(bP);
if (!bQ)
return;
posterFor(bQ).catch(() => videoPlaceholder()).then((bR) => { bP.poster = bR; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bS, bT) => {
bS.forEach((bU) => {
if (!bU.isIntersecting)
return;
bT.unobserve(bU.target);
makePoster(bU.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bV, bW) {
if (!bW)
return;
posterSource.set(bV, bW);
if (posterObserver)
posterObserver.observe(bV);
else
makePoster(bV);
}
const lainPdfCache = new Map();
async function renderFirstPage(bX) {
const bY = await import("./lainpdf.mjs");
bY.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const bZ = await bytesOf(bX);
const b_ = await bY.getDocument({ data: bZ }).promise;
const b$ = await b_.getPage(1);
const ca = b$.getViewport({ scale: 1 });
const cb = b$.getViewport({ scale: 900 / ca.width });
const cc = document.createElement("canvas");
cc.width = Math.round(cb.width);
cc.height = Math.round(cb.height);
await b$.render({ canvasContext: cc.getContext("2d"), viewport: cb }).promise;
if (typeof b_.destroy === "function")
b_.destroy();
return cc.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(ce) {
const cf = safePdf(ce.pdf);
const cg = document.createElement("img");
cg.alt = t("firstPdfPage");
cg.className = "postImage";
if (lainPdfCache.has(cf)) {
cg.src = lainPdfCache.get(cf);
}
else {
renderFirstPage(cf).then((ch) => {
lainPdfCache.set(cf, ch);
cg.src = ch;
}).catch(() => {
cg.style.display = "none";
});
}
return cg;
}
function openPdfData(ci) {
try {
if (mediaInfo.has(ci)) {
if (!window.open(ci, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cj = Uint8Array.from(atob(ci.slice(ci.indexOf(",") + 1)), (ck) => ck.charCodeAt(0));
const cl = URL.createObjectURL(new Blob([cj], { type: "application/pdf" }));
if (!window.open(cl, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cl), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cm) {
const cn = safePdf(cm.pdf);
if (!cn)
return null;
const co = document.createElement("a");
co.href = "#";
co.textContent = t("openPdf") + (cm.pdfName ? ": " + cm.pdfName : "");
co.className = "postLink";
co.addEventListener("click", (cp) => {
cp.preventDefault();
openPdfData(cn);
});
return co;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cq) {
return cq.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cq.name);
}
function bytesToDataUrl(cr, cs) {
let ct = "";
for (let cu = 0; cu < cr.length; cu += 0x8000)
ct += String.fromCharCode.apply(null, cr.subarray(cu, cu + 0x8000));
return "data:" + cs + ";base64," + btoa(ct);
}
function id3Text(cv) {
const cw = cv[0];
const cx = cw === 1 ? "utf-16" : cw === 2 ? "utf-16be" : cw === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cx).decode(cv.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cy) {
const cz = cy[0];
const cA = cy.indexOf(0, 1);
if (cA < 0)
return null;
let cB = cA + 2;
if (cz === 1 || cz === 2) {
while (cB + 1 < cy.length && (cy[cB] !== 0 || cy[cB + 1] !== 0))
cB += 2;
cB += 2;
}
else {
while (cB < cy.length && cy[cB] !== 0)
cB++;
cB += 1;
}
const cC = cy.subarray(cB);
const cD = cC[0] === 0xFF && cC[1] === 0xD8 ? "image/jpeg" : cC[0] === 0x89 && cC[1] === 0x50 ? "image/png" : "";
return cD ? { mime: cD, bytes: cC } : null;
}
function readId3(cE) {
const cF = new Uint8Array(cE);
const cG = {};
if (cF.length < 10 || cF[0] !== 0x49 || cF[1] !== 0x44 || cF[2] !== 0x33)
return cG;
const cH = cF[3];
if (cH !== 3 && cH !== 4)
return cG;
const cI = (cJ) => (cF[cJ] << 21) | (cF[cJ + 1] << 14) | (cF[cJ + 2] << 7) | cF[cJ + 3];
const cK = (cL) => ((cF[cL] << 24) >>> 0) + (cF[cL + 1] << 16) + (cF[cL + 2] << 8) + cF[cL + 3];
const cM = cH === 4 ? cI : cK;
const cN = Math.min(cF.length, 10 + cI(6));
let cO = 10;
if (cF[5] & 0x40)
cO += cH === 4 ? cI(10) : 4 + cK(10);
while (cO + 10 <= cN && cF[cO] !== 0) {
const cP = String.fromCharCode(cF[cO], cF[cO + 1], cF[cO + 2], cF[cO + 3]);
const cQ = cM(cO + 4);
const cR = cF[cO + 9];
const cS = cH === 4 ? cR & 0x0C : cR & 0xC0;
const cT = cO + 10;
const cU = cF.subarray(cT, Math.min(cN, cT + cQ));
if (!cS && cU.length) {
if (cP === "TIT2")
cG.title = id3Text(cU);
else if (cP === "TPE1")
cG.artist = id3Text(cU);
else if (cP === "TALB")
cG.album = id3Text(cU);
else if (cP === "TYER" || cP === "TDRC")
cG.year = id3Text(cU).slice(0, 4);
else if (cP === "APIC" && !cG.cover)
cG.cover = id3Picture(cU);
}
cO = cT + cQ;
}
return cG;
}
function audioLength(cV) {
return new Promise((cW) => {
const cX = URL.createObjectURL(cV);
const cY = new Audio();
const cZ = (c_) => { URL.revokeObjectURL(cX); cW(c_); };
cY.preload = "metadata";
cY.onloadedmetadata = () => cZ(isFinite(cY.duration) ? cY.duration : 0);
cY.onerror = () => cZ(0);
setTimeout(() => cZ(0), 5000);
cY.src = cX;
});
}
function durationText(c$) {
if (!c$ || !isFinite(c$))
return "";
return Math.floor(c$ / 60) + ":" + String(Math.floor(c$ % 60)).padStart(2, "0");
}
function audioFieldsOf(da, dc) {
if (!da || !dc)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: da, audioName: dc.name, audioTitle: dc.title, audioArtist: dc.artist, audioAlbum: dc.album, audioYear: dc.year, audioDuration: dc.duration, audioCover: dc.cover };
}
function showAudioPreview(dd) {
previewAudioName.textContent = dd ? [dd.title, dd.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dd ? "block" : "none";
previewAudioCover.hidden = !dd;
if (!dd) {
previewAudioCover.removeAttribute("src");
return;
}
if (dd.cover)
previewAudioCover.src = dd.cover;
else
audioPlaceholder().then((df) => { if (currentAudioMeta === dd)
previewAudioCover.src = df; });
}
async function attachSound(dg) {
if (dg.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dh = await dg.arrayBuffer();
const di = readId3(dh);
const dj = dg.name.includes(".") ? dg.name.split(".").pop().toLowerCase() : "";
const dk = bytesToDataUrl(new Uint8Array(dh), AUDIO_MIME[dj] || dg.type || "audio/mpeg");
const dl = di.cover ? await scaleTo(bytesToDataUrl(di.cover.bytes, di.cover.mime), 480).catch(() => null) : null;
const dm = await audioLength(dg);
currentAudio = dk;
currentAudioMeta = {
name: dg.name,
title: di.title || dg.name.replace(/\.[^.]+$/, ""),
artist: di.artist || "",
album: di.album || "",
year: di.year || "",
duration: dm,
cover: dl
};
showAudioPreview(currentAudioMeta);
errorMsg.textContent = "";
}
catch {
currentAudio = null;
currentAudioMeta = null;
errorMsg.textContent = t("couldNotLoadMusic");
}
updateState();
}
function audioCardFor(dn) {
const dp = safeMedia(dn.audio, "audio");
if (!dp)
return null;
const dq = document.createElement("div");
dq.className = "audioCard";
const dr = document.createElement("div");
dr.className = "audioCover";
const ds = safeMedia(dn.audioCover, "image");
if (ds) {
const du = document.createElement("img");
du.alt = t("coverOf") + (dn.audioTitle || t("thisTrack"));
du.src = ds;
dr.appendChild(du);
}
else {
const dv = document.createElement("img");
dv.alt = t("coverOf") + (dn.audioTitle || t("thisTrack"));
audioPlaceholder().then((dw) => { dv.src = dw; });
dr.appendChild(dv);
}
const dz = document.createElement("button");
dz.type = "button";
dz.className = "send-btn audioPlay";
showAudioState(dz, false);
dz.addEventListener("click", (dA) => {
dA.stopPropagation();
toggleTrack(dp, dz);
});
dr.appendChild(dz);
const dB = document.createElement("div");
dB.className = "audioMeta";
const dC = [dn.audioArtist, dn.audioAlbum, dn.audioYear].filter(Boolean).join(", ");
[[dn.audioTitle || dn.audioName || t("music"), "audioTitle"], [dC, "audioArtist"], [durationText(dn.audioDuration), "audioInfo"]].forEach(([dD, dE]) => {
if (!dD)
return;
const dF = document.createElement("div");
dF.className = dE;
dF.textContent = dD;
dB.appendChild(dF);
});
dq.append(dr, dB);
return dq;
}
let currentTrack = null;
function showAudioState(dG, dH) {
dG.innerHTML = dH ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dG.setAttribute("aria-label", dH ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dI, dJ) {
if (!currentTrack || currentTrack.button !== dJ) {
stopAudioTrack();
const dK = new Audio(videoSrc(dI));
dK.addEventListener("ended", () => showAudioState(dJ, false));
currentTrack = { audio: dK, button: dJ };
}
const dL = currentTrack.audio;
if (dL.paused) {
dL.play().then(() => showAudioState(dJ, true)).catch(() => showAudioState(dJ, false));
}
else {
dL.pause();
showAudioState(dJ, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dM, dN, dO) {
const dP = document.createElement("div");
dP.className = "swipeWrap";
const dQ = document.createElement("button");
dQ.className = "trash-btn";
dQ.setAttribute("aria-label", t("deletePost"));
dQ.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dQ.addEventListener("click", (dR) => { dR.stopPropagation(); dN(); });
dM.classList.add("swipeCard");
dP.appendChild(dQ);
dP.appendChild(dM);
let dS = false, dT = 0, dU = 0, dV = 0, dW = false, dX = 0, dY = false;
const dZ = (d_, d$) => {
dM.style.transition = d$ ? "transform 0.2s ease" : "none";
dM.style.transform = "translateX(" + d_ + "px)";
dX = d_;
};
dM.addEventListener("pointerdown", (ea) => {
dT = ea.clientX;
dU = ea.clientY;
dV = dX;
dW = false;
dY = true;
});
dM.addEventListener("pointermove", (eb) => {
if (!dY)
return;
const ec = eb.clientX - dT;
const ed = eb.clientY - dU;
if (!dW) {
if (Math.abs(ed) > 8 && Math.abs(ed) >= Math.abs(ec)) {
dY = false;
return;
}
if (Math.abs(ec) > 8) {
dW = true;
dM.setPointerCapture(eb.pointerId);
}
}
if (dW)
dZ(Math.max(-SWIPE_REVEAL, Math.min(0, dV + ec)), false);
});
const ee = () => {
dY = false;
if (!dW)
return;
dS = dX < -SWIPE_REVEAL / 2;
dZ(dS ? -SWIPE_REVEAL : 0, true);
};
dM.addEventListener("pointerup", ee);
dM.addEventListener("pointercancel", ee);
dM.addEventListener("click", (ef) => {
if (dW) {
ef.stopPropagation();
dW = false;
return;
}
if (dS) {
ef.stopPropagation();
dS = false;
dZ(0, true);
return;
}
if (ef.target.closest && ef.target.closest("video"))
return;
dO();
});
return dP;
}
function addInlineLainScript(eg, eh) {
const ei = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let ej = 0;
let ek;
while ((ek = ei.exec(eh))) {
const eo = ek[0];
if (/^[@#]/.test(eo) && /[\p{L}\p{N}_.&\/]/u.test(ek.index > 0 ? eh.charAt(ek.index - 1) : ""))
continue;
if (ek.index > ej)
eg.appendChild(document.createTextNode(eh.slice(ej, ek.index)));
let ep;
if (eo.startsWith("||")) {
ep = document.createElement("span");
ep.className = "spoiler";
ep.textContent = eo.slice(2, -2);
ep.addEventListener("click", (eq) => {
eq.stopPropagation();
ep.classList.toggle("revealed");
});
}
else if (eo.startsWith("**")) {
ep = document.createElement("strong");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("~~")) {
ep = document.createElement("s");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("{{")) {
ep = document.createElement("code");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("[")) {
const er = eo.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
ep = document.createElement("a");
ep.href = er[2];
ep.target = "_blank";
ep.rel = "noopener noreferrer";
ep.textContent = er[1];
ep.addEventListener("click", (et) => et.stopPropagation());
}
else if (eo.startsWith("@") || eo.startsWith("#")) {
ep = document.createElement("a");
ep.href = "#";
ep.className = eo.startsWith("@") ? "mention" : "hashtag";
ep.textContent = eo;
ep.addEventListener("click", (eu) => {
eu.preventDefault();
eu.stopPropagation();
openTagPage(eo[0], eo.slice(1));
});
}
else {
ep = document.createElement("em");
ep.textContent = eo.slice(1, -1);
}
eg.appendChild(ep);
ej = ek.index + eo.length;
}
if (ej < eh.length)
eg.appendChild(document.createTextNode(eh.slice(ej)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(ew) {
const ex = CAPSULE_RE.exec(ew || "");
if (!ex)
return null;
const ey = +ex[2], ez = +ex[3];
const eA = new Date(+ex[1], ey - 1, ez, ex[4] ? +ex[4] : 0, ex[5] ? +ex[5] : 0);
if (eA.getMonth() !== ey - 1 || eA.getDate() !== ez)
return null;
return { opens: eA, hasTime: !!ex[4], body: ew.slice(ex[0].length) };
}
function capsuleLocked(eB) {
const eC = capsuleOf(eB);
return !!eC && (Date.now() < eC.opens.getTime() || isSealed(eB));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eD, eE) => {
const eF = indexedDB.open("wiredKeys", 1);
eF.onupgradeneeded = () => eF.result.createObjectStore("keys");
eF.onsuccess = () => eD(eF.result);
eF.onerror = () => eE(eF.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eG = await openKeyDb();
const eH = await new Promise((eI, eJ) => {
const eK = eG.transaction("keys").objectStore("keys").get("capsule");
eK.onsuccess = () => eI(eK.result);
eK.onerror = () => eJ(eK.error);
});
if (eH)
return eH;
const eL = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eM, eN) => {
const eO = eG.transaction("keys", "readwrite");
eO.objectStore("keys").put(eL, "capsule");
eO.oncomplete = () => eM();
eO.onerror = () => eN(eO.error);
});
return eL;
})().catch((eP) => { capsuleKeyPromise = null; throw eP; });
}
return capsuleKeyPromise;
}
function bytesToB64(eQ) {
let eR = "";
for (const eS of eQ)
eR += String.fromCharCode(eS);
return btoa(eR);
}
function b64ToBytes(eT) {
return Uint8Array.from(atob(eT), (eU) => eU.charCodeAt(0));
}
function isSealed(eV) {
const eW = CAPSULE_RE.exec(eV || "");
return !!eW && eW[0].endsWith("\n") && eV.slice(eW[0].length).startsWith(SEAL_MARK);
}
async function sealText(eX) {
const eY = CAPSULE_RE.exec(eX || "");
if (!eY || !eY[0].endsWith("\n") || isSealed(eX))
return eX;
const eZ = eY[0].slice(0, -1);
const e_ = await capsuleKey();
const e$ = crypto.getRandomValues(new Uint8Array(12));
const fa = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: e$, additionalData: new TextEncoder().encode(eZ), tagLength: 128 }, e_, new TextEncoder().encode(eX.slice(eY[0].length))));
const fb = new Uint8Array(12 + fa.length);
fb.set(e$, 0);
fb.set(fa, 12);
return eZ + "\n" + SEAL_MARK + bytesToB64(fb);
}
async function openText(fc) {
if (!isSealed(fc))
return fc;
const fd = CAPSULE_RE.exec(fc);
const fe = fd[0].slice(0, -1);
try {
const ff = await capsuleKey();
const fg = b64ToBytes(fc.slice(fd[0].length + SEAL_MARK.length));
const fh = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fg.subarray(0, 12), additionalData: new TextEncoder().encode(fe), tagLength: 128 }, ff, fg.subarray(12));
return fe + "\n" + new TextDecoder().decode(fh);
}
catch {
return fc;
}
}
async function openPosts(fi) {
return Promise.all(fi.map(async (fj) => (fj.text ? Object.assign({}, fj, { text: await openText(fj.text) }) : fj)));
}
async function sealPosts(fk) {
try {
return await Promise.all(fk.map(async (fl) => (fl.text && capsuleOf(fl.text) ? Object.assign({}, fl, { text: await sealText(fl.text) }) : fl)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fm) {
const fo = capsuleOf(fm);
return fo ? fo.body : (fm || "");
}
function tagsOf(fp, fq) {
const fs = fq === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fp.matchAll(fs)].map((ft) => ft[1].toLowerCase());
}
function openTagPage(fu, fv) {
const fw = fv.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fx) => fx.remove());
const fy = loadEntries().filter((fz) => fz.text && !capsuleLocked(fz.text) && tagsOf(visibleText(fz.text), fu).includes(fw)).reverse();
const fA = document.createElement("div");
fA.className = "mentionPage";
const fB = document.createElement("div");
fB.className = "scriptFileTitle";
fB.textContent = fu + fv + " \u00B7 " + fy.length + (fy.length === 1 ? t("postOne") : t("postMany"));
fA.appendChild(fB);
if (fy.length === 0) {
const fC = document.createElement("div");
fC.className = "scriptsEmpty";
fC.textContent = t("noPostsWith").replace("{x}", fu + fv);
fA.appendChild(fC);
}
for (const fD of fy) {
const fE = document.createElement("div");
fE.className = "mentionPost";
const fF = document.createElement("div");
fF.className = "time";
fF.textContent = timeOnScreen(fD.time) + (fD.edited ? " \u00B7 " + t("editedMark") : "");
const fG = document.createElement("div");
fG.className = "text";
renderLainScript(fG, visibleText(fD.text));
fE.append(fF, fG);
fA.appendChild(fE);
}
openFullPanel(fA);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fH, fI, fJ) {
const fK = document.createElement("span");
fK.className = fI;
fK.textContent = fJ;
fH.appendChild(fK);
}
function highlightCode(fL, fM) {
CODE_TOKEN.lastIndex = 0;
let fN;
while ((fN = CODE_TOKEN.exec(fM)) !== null) {
const fO = fN[0];
const fP = fM.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fO.startsWith("//") || fO.startsWith("/*")) {
addSpan(fL, "token comment", fO);
}
else if (fO[0] === '"' || fO[0] === "'") {
const fQ = fO.split(/(\\.)/);
fQ.forEach(fR => {
if (!fR)
return;
addSpan(fL, fR.startsWith("\\") ? "token regex" : "token string", fR);
});
}
else if (fO[0] === "#" || /^[ \t]+#/.test(fO)) {
const fS = fO.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fL, "token keyword", fS[1]);
fS[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fT => {
if (!fT)
return;
addSpan(fL, /^[<"]/.test(fT) ? "token string" : "", fT);
});
}
else if (/^\d/.test(fO)) {
addSpan(fL, "token number", fO);
}
else if (/^[A-Za-z_]/.test(fO)) {
if (CODE_KEYWORDS.has(fO))
addSpan(fL, "token keyword", fO);
else if (fP && fP[1] === "(")
addSpan(fL, "token function", fO);
else
fL.appendChild(document.createTextNode(fO));
}
else {
fL.appendChild(document.createTextNode(fO));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fU, fV) {
const fW = document.createElement("div");
fW.className = "md-codeBox";
const fX = document.createElement("div");
fX.className = "md-codeHead";
const fY = document.createElement("span");
fY.textContent = t("codeWord");
const fZ = document.createElement("span");
fZ.className = "md-codeTools";
const f_ = document.createElement("button");
f_.type = "button";
f_.setAttribute("aria-label", t("copyCode"));
f_.innerHTML = CODE_ICON_COPY;
const f$ = document.createElement("button");
f$.type = "button";
f$.setAttribute("aria-label", t("showCodeFull"));
f$.innerHTML = CODE_ICON_FULL;
fZ.append(f_, f$);
fX.append(fY, fZ);
fW.append(fX, fU);
f_.addEventListener("click", async (ga) => {
ga.stopPropagation();
try {
await navigator.clipboard.writeText(fV.textContent);
fY.textContent = t("copied");
setTimeout(() => { fY.textContent = t("codeWord"); }, 1500);
}
catch { }
});
f$.addEventListener("click", (gb) => {
gb.stopPropagation();
openCodeFull(fV);
});
return fW;
}
function openCodeFull(gc) {
const gd = document.createElement("div");
gd.className = "md-codeBox";
const ge = document.createElement("div");
ge.className = "md-codeHead";
const gf = document.createElement("span");
gf.textContent = t("codeWord");
const gg = document.createElement("span");
gg.className = "md-codeTools";
const gh = document.createElement("button");
gh.type = "button";
gh.setAttribute("aria-label", t("copyCode"));
gh.innerHTML = CODE_ICON_COPY;
gh.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gc.textContent);
gf.textContent = t("copied");
setTimeout(() => { gf.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gg.appendChild(gh);
ge.append(gf, gg);
const gi = document.createElement("pre");
gi.className = "md-code language-arm codeFullText";
gi.appendChild(gc.cloneNode(true));
gd.append(ge, gi);
openFullPanel(gd);
}
function openFullPanel(gj) {
const gk = document.createElement("div");
gk.className = "codeFull";
const gl = document.createElement("button");
gl.type = "button";
gl.className = "plus-btn";
gl.setAttribute("aria-label", t("close"));
gl.innerHTML = CODE_ICON_BACK;
gk.append(gl, gj);
gl.addEventListener("click", (gm) => { gm.stopPropagation(); gk.remove(); });
document.body.appendChild(gk);
}
function pngBlobOf(gn) {
return new Promise((go, gp) => {
const gq = new Image();
gq.onload = () => {
const gr = document.createElement("canvas");
gr.width = gq.naturalWidth;
gr.height = gq.naturalHeight;
gr.getContext("2d").drawImage(gq, 0, 0);
gr.toBlob((gs) => (gs ? go(gs) : gp(new Error("no image"))), "image/png");
};
gq.onerror = gp;
gq.src = gn;
});
}
async function shareVideo(gt) {
const gu = await (await fetch(gt)).blob();
const gv = new File([gu], "wired-video.mp4", { type: gu.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gv] })) {
await navigator.share({ files: [gv], title: "Wired video" });
}
}
async function shareOrDownload(gw) {
if (navigator.canShare && navigator.canShare({ files: [gw] })) {
try {
await navigator.share({ files: [gw], title: gw.name });
return;
}
catch (gx) {
if (gx && gx.name === "AbortError")
return;
}
}
const gy = URL.createObjectURL(gw);
const gz = document.createElement("a");
gz.href = gy;
gz.download = gw.name;
document.body.appendChild(gz);
gz.click();
gz.remove();
setTimeout(() => URL.revokeObjectURL(gy), 1000);
}
async function downloadTextFile(gA) {
try {
let gB = gA.ls || null;
let gC = gB ? await LainDB.get(gB, "scripts") : undefined;
if (typeof gC === "string") {
gC = await openText(gC);
if (isSealed(gC))
return;
}
else {
gB = lsNameNow();
gC = gA.text;
await LainDB.put(gB, await sealText(gC), "scripts");
const gD = loadEntries();
const gE = gD.findIndex((gF) => gF.time === gA.time && gF.text === gA.text && !gF.photo && !gF.video && !gF.pdf);
if (gE >= 0) {
gD[gE].ls = gB;
saveEntries(gD);
}
}
await shareOrDownload(new File([gC], gB, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gG) {
const gH = safeMedia(gG.photo, "image");
if (gH)
return { src: gH, name: "picture" + extOf(gH, ".jpg"), label: "picture" };
const gI = safeMedia(gG.video, "video");
if (gI)
return { src: gI, name: "video" + extOf(gI, ".mp4"), label: "video" };
const gJ = safePdf(gG.pdf);
if (gJ)
return { src: gJ, name: gG.pdfName || "document.pdf", label: "PDF" };
const gK = safeMedia(gG.audio, "audio");
if (gK)
return { src: gK, name: gG.audioName || "music" + extOf(gK, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gL, gM) {
const gN = mediaInfo.has(gL) ? mediaInfo.get(gL).blob : dataUrlToBlob(gL);
return new File([gN], gM, { type: mimeOf(gL) });
}
function sharePost(gO) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gP = {};
if (gO.text)
gP.text = gO.text;
const gQ = postMediaFile(gO);
if (gQ) {
let gR = null;
try {
gR = fileOfMedia(gQ.src, gQ.name);
}
catch {
gR = null;
}
if (gR && navigator.canShare && navigator.canShare({ files: [gR] }))
gP.files = [gR];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gP.text && !gP.files)
return;
try {
navigator.share(gP).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gS, gT) {
let gU;
try {
gU = fileOfMedia(gS, gT);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gU).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gV) {
const gW = document.createDocumentFragment();
const gX = safeMedia(gV.photo, "image");
const gY = safeMedia(gV.video, "video");
const gZ = safePdf(gV.pdf);
const g_ = safeMedia(gV.audio, "audio");
const g$ = document.createElement("div");
g$.className = "userPostHeader";
const ha = timeOnScreen(gV.time) + (gV.edited ? " \u00B7 " + t("editedMark") : "");
const hb = document.createElement("span");
hb.className = "time";
hb.textContent = ha;
g$.appendChild(hb);
if (gV.text || gX || gY || gZ || g_) {
const hc = document.createElement("span");
hc.className = "md-codeTools";
const hd = document.createElement("button");
hd.type = "button";
hd.setAttribute("aria-label", gV.text ? t("copyPost") : gX ? t("copyPicture") : gY ? t("shareVideo") : g_ ? t("shareMusic") : t("sharePdf"));
hd.innerHTML = CODE_ICON_COPY;
const he = document.createElement("button");
he.type = "button";
he.setAttribute("aria-label", t("showPostFull"));
he.innerHTML = CODE_ICON_FULL;
const hf = document.createElement("button");
hf.type = "button";
hf.setAttribute("aria-label", t("sharePost"));
hf.innerHTML = CODE_ICON_SHARE;
hf.addEventListener("click", (hg) => {
hg.stopPropagation();
sharePost(gV);
});
let hh = null;
const hi = postMediaFile(gV);
if (hi || gV.text) {
hh = document.createElement("button");
hh.type = "button";
hh.setAttribute("aria-label", hi ? t("downloadWord") + hi.label : t("downloadText"));
hh.innerHTML = CODE_ICON_DOWNLOAD;
hh.addEventListener("click", (hj) => {
hj.stopPropagation();
if (hi)
downloadMediaFile(hi.src, hi.name);
else
downloadTextFile(gV);
});
}
const hk = () => {
hb.textContent = t("copied");
setTimeout(() => { hb.textContent = ha; }, 1500);
};
hd.addEventListener("click", async (hl) => {
hl.stopPropagation();
try {
if (gV.text) {
await navigator.clipboard.writeText(gV.text);
hk();
}
else if (gX) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gX) })]);
hk();
}
else if (gY) {
await shareVideo(videoSrc(gY));
}
else if (gZ) {
const hn = await (await fetch(gZ)).blob();
await shareOrDownload(new File([hn], gV.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (g_) {
const ho = await (await fetch(g_)).blob();
await shareOrDownload(new File([ho], gV.audioName || "sound.mp3", { type: ho.type || "audio/mpeg" }));
}
}
catch { }
});
he.addEventListener("click", (hp) => {
hp.stopPropagation();
if (g_) {
const hq = document.createElement("div");
hq.className = "codeFullStack";
hq.appendChild(audioCardFor(gV));
if (gV.text) {
const hr = document.createElement("div");
hr.className = "text";
renderLainScript(hr, visibleText(gV.text));
hq.appendChild(hr);
}
openFullPanel(hq);
return;
}
if (gY || gX) {
const hs = document.createElement("div");
hs.className = "codeFullStack";
if (gY) {
const ht = document.createElement("video");
ht.className = "codeFullMedia";
ht.controls = true;
ht.playsInline = true;
ht.src = videoSrc(gY);
hs.appendChild(ht);
}
else {
const hu = document.createElement("img");
hu.className = "codeFullMedia";
hu.alt = t("photoInPost");
hu.src = gX;
hs.appendChild(hu);
}
if (gV.text) {
const hv = document.createElement("div");
hv.className = "text";
renderLainScript(hv, visibleText(gV.text));
hs.appendChild(hv);
}
openFullPanel(hs);
}
else if (gV.text) {
const hw = document.createElement("div");
hw.className = "text";
renderLainScript(hw, visibleText(gV.text));
openFullPanel(hw);
}
else if (gZ) {
openPdfData(gZ);
}
});
const hx = mailHeaderButton(visibleText(gV.text));
const hy = blogHeaderButton(visibleText(gV.text));
hc.append(hf, hd, ...(hh ? [hh] : []), ...(hx ? [hx] : []), ...(hy ? [hy] : []), he);
gW.toolsRow = hc;
}
const hz = document.createElement("div");
hz.className = "statRule headRule";
gW.append(g$, hz);
return gW;
}
function renderLainScript(hA, hB) {
const hC = hB.split("\n");
for (let hD = 0; hD < hC.length; hD++) {
const hE = hC[hD];
if (hE.trim() === "{{") {
const hF = hC.findIndex((hG, hH) => hH > hD && hG.trim() === "}}");
if (hF > hD) {
const hI = document.createElement("pre");
hI.className = "md-code language-arm";
const hJ = document.createElement("code");
highlightCode(hJ, hC.slice(hD + 1, hF).join("\n"));
hI.appendChild(hJ);
hA.appendChild(codeBox(hI, hJ));
hD = hF;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hE)) {
hA.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hK = document.createElement("div");
hK.className = "md-line";
let hL = hE;
let hM;
if ((hM = /^(#{1,4})\s+(.*)$/.exec(hE))) {
hK.classList.add("md-heading", "md-h" + hM[1].length);
hL = hM[2];
}
else if ((hM = /^((?:>\s?)+)(.*)$/.exec(hE))) {
const hN = Math.min(4, (hM[1].match(/>/g) || []).length);
hK.classList.add("md-quote", "md-quote-" + hN);
hL = hM[2];
}
else {
const hO = /^([ \t]*)(.*)$/.exec(hE);
const hP = Math.min(4, Math.floor(hO[1].replace(/\t/g, "  ").length / 2));
if (hP > 0)
hK.classList.add("md-indent-" + hP);
hL = hO[2];
if ((hM = /^[-*+]\s+(.*)$/.exec(hL))) {
hL = "\u2022 " + hM[1];
hK.classList.add("md-item");
}
}
addInlineLainScript(hK, hL);
hA.appendChild(hK);
}
}
function mailOf(hQ) {
const hR = (hQ || "").replace(/\r/g, "").split("\n");
const hS = /^\s*[-\u2014]{2,}\s*$/;
if (hR.length < 4 || !hS.test(hR[0]))
return null;
const hT = {};
let hU = 1;
for (; hU < hR.length && !hS.test(hR[hU]); hU++) {
const hV = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hR[hU]);
if (!hV)
return null;
hT[hV[1].toLowerCase()] = hV[2];
}
if (hU >= hR.length)
return null;
const hW = hT.to || "";
const hX = hT.subject || "";
if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(hW) || !hX)
return null;
const hY = hR.slice(hU + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: hW, subject: hX, body: hY };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(hZ) {
return "mailto:" + encodeURIComponent(hZ.to) + "?subject=" + encodeURIComponent(hZ.subject) + "&body=" + encodeURIComponent(hZ.body);
}
function mailHeaderButton(h_) {
const h$ = mailOf(h_);
if (!h$ || mailLinkOf(h$).length > MAIL_LIMIT)
return null;
const ia = document.createElement("button");
ia.type = "button";
ia.className = "mailHeaderBtn";
ia.setAttribute("aria-label", t("sendMail"));
ia.innerHTML = MAIL_ICON;
ia.addEventListener("click", (ib) => {
ib.stopPropagation();
window.location.href = mailLinkOf(h$);
});
return ia;
}
function mailWarningFor(ic) {
const ie = mailOf(ic);
if (!ie || mailLinkOf(ie).length <= MAIL_LIMIT)
return null;
const ig = document.createElement("div");
ig.className = "mailWarning";
ig.textContent = t("mailTooLong");
return ig;
}
function webOnlyOf(ih) {
return /^https:\/\/[^\s<>"']+$/.test(String(ih || "").trim());
}
function textEndingOf(ii) {
return mailOf(ii) ? ".lmail" : webOnlyOf(ii) ? ".lweb" : blogOf(ii) ? ".lblog" : ".ltext";
}
function blogOf(ij) {
const ik = (ij || "").replace(/\r/g, "").split("\n");
const il = /^\s*[-\u2014]{2,}\s*$/;
if (ik.length < 5 || !il.test(ik[0]))
return null;
const im = {};
let io = 1;
for (; io < ik.length && !il.test(ik[io]); io++) {
const ip = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(ik[io]);
if (!ip)
return null;
im[ip[1].toLowerCase()] = ip[2];
}
if (io >= ik.length)
return null;
const iq = im.author || "";
const ir = im.title || "";
const is = im.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(iq) || !ir || !/^\d{4}-\d{2}-\d{2}$/.test(is))
return null;
const iu = ik.slice(io + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: iq, title: ir, date: is, body: iu };
}
function blogHeadFor(iw) {
const ix = document.createElement("div");
ix.className = "blogHead";
const iy = document.createElement("div");
iy.className = "blogTitle";
iy.textContent = iw.title;
const iz = document.createElement("div");
iz.className = "blogMeta";
const iA = document.createElement("a");
iA.href = "#";
iA.className = "mention";
iA.textContent = iw.author;
iA.addEventListener("click", (iB) => {
iB.preventDefault();
iB.stopPropagation();
openTagPage("@", iw.author.slice(1));
});
const iC = document.createElement("span");
iC.textContent = " \u00B7 " + iw.date;
iz.append(iA, iC);
ix.append(iy, iz);
return ix;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(iD) {
if (!blogOf(iD))
return null;
const iE = document.createElement("button");
iE.type = "button";
iE.className = "blogHeaderBtn";
iE.setAttribute("aria-label", t("blogPost"));
iE.innerHTML = BLOG_ICON;
return iE;
}
function linkPreviewFor(iF) {
const iG = /https:\/\/[^\s<>"']+/.exec(iF || "");
if (!iG)
return null;
const iH = iG[0].replace(/[.,;:!?)]+$/, "");
let iI = "";
try {
iI = new URL(iH).hostname;
}
catch (iJ) {
return null;
}
if (!iI)
return null;
const iK = document.createElement("div");
iK.className = "linkPreview";
const iL = document.createElement("a");
iL.className = "linkPreviewPic";
iL.href = iH;
iL.target = "_blank";
iL.rel = "noopener noreferrer";
iL.setAttribute("aria-label", t("openLink"));
const iM = document.createElement("img");
iM.src = "link-default.png";
iM.alt = "";
iM.width = 1200;
iM.height = 630;
iM.loading = "lazy";
iL.appendChild(iM);
const iN = document.createElement("a");
iN.className = "linkPreviewDomain";
iN.href = iH;
iN.target = "_blank";
iN.rel = "noopener noreferrer";
iN.textContent = iI;
iK.append(iL, iN);
return iK;
}
function renderList(iO) {
stopAudioTrack();
const iP = iO || loadEntries();
nextCapsuleAt = Math.min(...iP.map((iQ) => { const iR = capsuleOf(iQ.text); return iR && Date.now() < iR.opens.getTime() ? iR.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iP.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iS = document.createDocumentFragment();
iP.map((iT, iU) => ({ e: iT, i: iU })).forEach(({ e: iV, i: iW }) => {
const iX = document.createElement("div");
iX.className = "entry";
const iY = capsuleOf(iV.text);
if (iY && capsuleLocked(iV.text)) {
const iZ = isSealed(iV.text);
iX.classList.add("locked");
iX.appendChild(userPostHeader({ time: iV.time, edited: iV.edited }));
const i_ = document.createElement("div");
i_.className = "capsuleNote";
i_.textContent = iZ && Date.now() >= iY.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iY.opens);
iX.appendChild(i_);
iS.appendChild(makeSwipeable(iX, () => deleteEntry(iW), () => { if (!iZ)
editEntry(iW); }));
return;
}
const i$ = userPostHeader(Object.assign({}, iV, { text: visibleText(iV.text) }));
iX.appendChild(i$);
if (safeMedia(iV.photo, "image")) {
const ja = document.createElement("img");
ja.src = safeMedia(iV.photo, "image");
ja.alt = t("photoInPost");
ja.className = "postMedia";
iX.classList.add("hasMedia");
iX.appendChild(ja);
}
if (safeMedia(iV.video, "video")) {
const jb = document.createElement("video");
jb.src = videoSrc(safeMedia(iV.video, "video"));
jb.controls = true;
jb.preload = "metadata";
if (safeMedia(iV.videoThumb, "image"))
jb.poster = safeMedia(iV.videoThumb, "image");
else
queuePoster(jb, safeMedia(iV.video, "video"));
jb.playsInline = true;
jb.className = "postVideo postMedia";
iX.classList.add("hasMedia");
iX.appendChild(jb);
}
const jc = pdfLinkFor(iV);
if (jc) {
iX.appendChild(pdfPreviewFor(iV));
iX.appendChild(jc);
}
const jd = audioCardFor(iV);
if (jd)
iX.appendChild(jd);
const je = visibleText(iV.text);
if (!safeMedia(iV.photo, "image") && !safeMedia(iV.video, "video")) {
const jf = linkPreviewFor(je);
if (jf)
iX.appendChild(jf);
}
if (je) {
const jg = blogOf(je);
if (jg)
iX.appendChild(blogHeadFor(jg));
const jh = document.createElement("div");
jh.className = "text";
renderLainScript(jh, jg ? jg.body : je);
iX.appendChild(jh);
const ji = mailWarningFor(je);
if (ji)
iX.appendChild(ji);
}
iX.appendChild(postToolsFooter(i$.toolsRow));
if (iV.emojis && iV.emojis.length) {
const jj = document.createElement("div");
jj.className = "emojis";
jj.textContent = iV.emojis.join(" ");
iX.appendChild(jj);
}
iS.appendChild(makeSwipeable(iX, () => deleteEntry(iW), () => editEntry(iW)));
});
postList.appendChild(iS);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(jk) {
editArea.value = jk;
editPreviews.append(previewVideoBox, preview, previewPdfBox, previewAudioBox);
errorMsg.textContent = "";
updateEditSave();
editPanel.hidden = false;
}
function closeEditor() {
editPanel.hidden = true;
composerEl.insertBefore(previewVideoBox, errorMsg);
composerEl.insertBefore(preview, composerBar);
composerEl.insertBefore(previewPdfBox, composerBar);
composerEl.insertBefore(previewAudioBox, composerBar);
}
function updateEditSave() {
editSave.disabled = !editArea.value.trim() && !currentPhoto && !currentVideo && !currentPdf && !currentAudio;
}
editArea.addEventListener("input", updateEditSave);
editSave.addEventListener("click", () => {
messageBox.value = editArea.value;
if (!saveText())
return;
closeEditor();
});
editClose.addEventListener("click", () => {
clearComposer();
closeEditor();
});
function editEntry(jl) {
const jm = loadEntries()[jl];
if (!jm)
return;
editIndex = jl;
const jn = [jm.text || "", ...(jm.emojis || [])].filter(Boolean).join(" ");
currentPhoto = jm.photo || null;
currentVideo = jm.video || null;
currentVideoThumb = safeMedia(jm.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(jm.pdf) || null;
currentPdfName = jm.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(jm.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: jm.audioName || "", title: jm.audioTitle || "", artist: jm.audioArtist || "", album: jm.audioAlbum || "", year: jm.audioYear || "", duration: jm.audioDuration || 0, cover: safeMedia(jm.audioCover, "image") || null } : null;
showAudioPreview(currentAudioMeta);
if (currentVideo) {
previewVideo.src = videoSrc(currentVideo);
previewVideoBox.style.display = "block";
}
else {
previewVideoBox.style.display = "none";
previewVideo.removeAttribute("src");
}
if (currentPhoto) {
previewImage.src = currentPhoto;
preview.style.display = "block";
}
else {
preview.style.display = "none";
previewImage.src = "";
}
updateState();
openEditor(jn);
}
function deleteEntry(jo) {
const jp = loadEntries();
const jq = jp[jo];
jp.splice(jo, 1);
const jr = () => { if (jq && jq.ls)
LainDB.del(jq.ls, "scripts").catch(() => { }); };
saveEntries(jp, () => renderList(), jr);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const js = messageBox.scrollHeight;
const jt = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(js, jt) + "px";
messageBox.style.overflowY = js > jt ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const ju = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !ju;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jv) {
const jw = jv || new Date();
const jx = jw.toLocaleDateString("en-GB", { weekday: "short" });
const jy = jw.toLocaleDateString("en-GB", { month: "short" });
const jz = jw.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jx + " " + jw.getDate() + ". " + jy + " " + jw.getFullYear() + " @ " + jz;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jA) { return jA.charAt(0).toUpperCase() + jA.slice(1); }
function dateTextOnScreen(jB) {
if (isEnglish())
return now(jB);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jB);
}
function timeOnScreen(jC) {
const jD = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jC || "");
const jE = jD ? MONTHS_EN.indexOf(jD[2]) : -1;
if (!jD || jE < 0 || isEnglish())
return jC;
const jF = (+jD[4] % 12) + (jD[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jD[3], jE, +jD[1], jF, +jD[5]));
}
function monthOnScreen(jG) {
if (isEnglish())
return MONTH_NAMES[jG];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jG, 1)));
}
function dayOnScreen(jH, jI, jJ) {
if (isEnglish())
return jJ + " " + MONTHS_EN[jI - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jH, jI - 1, jJ));
}
function shrinkPhoto(jK) {
return new Promise((jL, jM) => {
const jN = URL.createObjectURL(jK);
const jO = new Image();
jO.onload = () => {
const jP = 900;
const jQ = Math.min(1, jP / Math.max(jO.width, jO.height));
const jR = document.createElement("canvas");
jR.width = Math.round(jO.width * jQ);
jR.height = Math.round(jO.height * jQ);
const jS = jR.getContext("2d");
jS.fillStyle = "#ffffff";
jS.fillRect(0, 0, jR.width, jR.height);
jS.drawImage(jO, 0, 0, jR.width, jR.height);
URL.revokeObjectURL(jN);
jL(jR.toDataURL("image/jpeg", 0.8));
};
jO.onerror = () => { URL.revokeObjectURL(jN); jM(); };
jO.src = jN;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jT = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jT && !searchOnlyEdited)
return;
const jU = loadEntries().map((jV, jW) => ({ e: jV, i: jW })).filter(({ e: jX }) => {
if (searchOnlyEdited && !jX.edited)
return false;
if (capsuleLocked(jX.text))
return false;
if (!jT)
return true;
const jY = jX.pdf ? " open pdf " + (jX.pdfName || "") : "";
const jZ = jX.audio ? " " + [jX.audioTitle, jX.audioArtist, jX.audioAlbum].filter(Boolean).join(" ") : "";
const j_ = ((jX.time || "") + " " + visibleText(jX.text) + " " + (jX.emojis || []).join(" ") + jY + jZ).toLowerCase();
return j_.includes(jT);
});
if (jU.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jU.forEach(({ e: j$, i: ka }) => {
const kb = document.createElement("div");
kb.className = "entry";
const kc = userPostHeader(Object.assign({}, j$, { text: visibleText(j$.text) }));
kb.appendChild(kc);
if (safeMedia(j$.photo, "image")) {
const kd = document.createElement("img");
kd.src = safeMedia(j$.photo, "image");
kd.alt = t("photoInPost");
kd.className = "postMedia";
kb.classList.add("hasMedia");
kb.appendChild(kd);
}
if (safeMedia(j$.video, "video")) {
const ke = document.createElement("video");
ke.src = videoSrc(safeMedia(j$.video, "video"));
ke.controls = true;
ke.preload = "metadata";
if (safeMedia(j$.videoThumb, "image"))
ke.poster = safeMedia(j$.videoThumb, "image");
else
queuePoster(ke, safeMedia(j$.video, "video"));
ke.playsInline = true;
ke.className = "postVideo postMedia";
kb.classList.add("hasMedia");
kb.appendChild(ke);
}
const kf = pdfLinkFor(j$);
if (kf) {
kb.appendChild(pdfPreviewFor(j$));
kb.appendChild(kf);
}
const kg = audioCardFor(j$);
if (kg)
kb.appendChild(kg);
const kh = visibleText(j$.text);
if (!safeMedia(j$.photo, "image") && !safeMedia(j$.video, "video")) {
const ki = linkPreviewFor(kh);
if (ki)
kb.appendChild(ki);
}
if (kh) {
const kj = blogOf(kh);
if (kj)
kb.appendChild(blogHeadFor(kj));
const kk = document.createElement("div");
kk.className = "text";
renderLainScript(kk, kj ? kj.body : kh);
kb.appendChild(kk);
const kl = mailWarningFor(kh);
if (kl)
kb.appendChild(kl);
}
kb.appendChild(postToolsFooter(kc.toolsRow));
if (j$.emojis && j$.emojis.length) {
const km = document.createElement("div");
km.className = "emojis";
km.textContent = j$.emojis.join(" ");
kb.appendChild(km);
}
searchList.appendChild(makeSwipeable(kb, () => { deleteEntry(ka); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(ka); }));
});
searchList.scrollTop = searchList.scrollHeight;
}
searchBtn.addEventListener("click", () => {
searchField.value = "";
searchList.innerHTML = "";
searchOverlay.hidden = false;
fitToViewport();
void searchOverlay.offsetHeight;
window.scrollTo(0, 0);
requestAnimationFrame(() => {
fitToViewport();
searchField.focus();
});
});
searchClose.addEventListener("click", () => { searchOverlay.hidden = true; });
searchField.addEventListener("input", renderSearch);
let searchOnlyEdited = false;
const searchFilter = document.getElementById("searchFilter");
searchFilter.addEventListener("click", () => {
searchOnlyEdited = !searchOnlyEdited;
searchFilter.setAttribute("aria-pressed", String(searchOnlyEdited));
renderSearch();
});
const THEME_KEY = "wired_theme";
const THEME_LOOK = { light: "light", dark: "dark" };
const navBtn = document.getElementById("navBtn");
const settingsView = document.getElementById("settingsView");
const themeBtn = document.getElementById("themeBtn");
const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>';
const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
function savedTheme() {
try {
const kn = localStorage.getItem(THEME_KEY);
return kn && Object.prototype.hasOwnProperty.call(THEME_LOOK, kn) ? kn : null;
}
catch {
return null;
}
}
function currentMode() {
const ko = document.documentElement.getAttribute("data-theme");
if (ko)
return ko;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(kp) {
const kq = document.documentElement;
if (kp)
kq.setAttribute("data-theme", THEME_LOOK[kp]);
else
kq.removeAttribute("data-theme");
try {
if (kp)
localStorage.setItem(THEME_KEY, kp);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const kr = currentMode();
themeBtn.innerHTML = kr === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", kr === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = kr === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (ks) { }
}
function closeSettings() {
settingsView.hidden = true;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "false");
}
themeBtn.addEventListener("click", () => {
setTheme(currentMode() === "dark" ? "light" : "dark");
location.reload();
});
navBtn.addEventListener("click", (kt) => {
kt.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(ku) {
return ku.slice(4, 8) + ku.slice(2, 4) + ku.slice(0, 2) + ku.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(kv, kw) {
const kx = (ky, kz) => kz.every((kA, kB) => kv[ky + kB] === kA);
const kC = (kD, kE) => [...kE].every((kF, kG) => kv[kD + kG] === kF.charCodeAt(0));
if (kw === "image/jpeg")
return kx(0, [0xff, 0xd8, 0xff]);
if (kw === "image/png")
return kx(0, [0x89, 0x50, 0x4e, 0x47]);
if (kw === "image/gif")
return kC(0, "GIF8");
if (kw === "image/webp")
return kC(0, "RIFF") && kC(8, "WEBP");
if (kw === "image/heic")
return kC(4, "ftyp");
if (kw === "application/pdf")
return kC(0, "%PDF");
if (kw === "video/webm")
return kx(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kw.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kH) => kC(4, kH));
return false;
}
function mediaEndingOf(kI) {
if (kI === "application/pdf")
return ".lpdf";
if (kI.startsWith("image/"))
return ".lpic";
if (kI.startsWith("video/"))
return ".lvideo";
if (kI.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kJ) {
const kK = kJ.name.includes(".") ? kJ.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kK))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kK))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kL = MEDIA_MIME[kK];
if (!kL)
return null;
const kM = kL === "application/pdf" ? MAX_PDF_BYTES : kL.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kL), mime: kL, max: kM, text: false };
}
async function renameLsFiles(kN) {
let kO = false;
const kP = new Map();
for (const kQ of kN) {
if (typeof kQ.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kQ.ls))
continue;
const kR = kQ.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kQ.text);
if (kR === kQ.ls)
continue;
kP.set(kQ.ls, kR);
kQ.ls = kR;
kO = true;
}
const kS = [];
for (const kT of ["scripts", "LainArchive"]) {
const kU = (await LainDB.keys(kT)).filter((kV) => /\.(ls|lt|lc)$/.test(kV) || (kT === "scripts" && kP.has(kV)));
for (const kW of kU) {
const kX = (kT === "scripts" && kP.get(kW)) || kW.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kY = await LainDB.get(kW, kT);
if (kY === undefined)
continue;
await LainDB.put(kX, kY, kT);
kS.push([kW, kT]);
kO = true;
}
}
if (kO)
await LainDB.put(POSTS_KEY, kN, "posts");
for (const [kZ, k_] of kS)
await LainDB.del(kZ, k_).catch(() => { });
}
async function renameMediaFiles() {
const k$ = await LainDB.all("lm");
for (const [la, lb] of k$) {
if (!la.endsWith(".lm"))
continue;
const lc = mediaEndingOf(String((lb && lb.mime) || ""));
if (!lc)
continue;
const ld = la.slice(0, -3) + lc;
await LainDB.put(ld, lb, "lm");
await LainDB.del(la, "lm");
lsNames.add(ld);
}
}
function makeZip(le) {
const lf = new TextEncoder();
const lg = new Uint32Array(256);
for (let lh = 0; lh < 256; lh++) {
let lj = lh;
for (let lk = 0; lk < 8; lk++)
lj = lj & 1 ? 0xEDB88320 ^ (lj >>> 1) : lj >>> 1;
lg[lh] = lj >>> 0;
}
const ll = (ln) => {
let lo = 0xFFFFFFFF;
for (let lp = 0; lp < ln.length; lp++)
lo = lg[(lo ^ ln[lp]) & 0xFF] ^ (lo >>> 8);
return (lo ^ 0xFFFFFFFF) >>> 0;
};
const lq = new Date();
const lr = (lq.getHours() << 11) | (lq.getMinutes() << 5) | (lq.getSeconds() >> 1);
const lt = ((lq.getFullYear() - 1980) << 9) | ((lq.getMonth() + 1) << 5) | lq.getDate();
const lu = [];
const lv = [];
let lw = 0;
for (const lx of le) {
const ly = lf.encode(lx.name);
const lz = ll(lx.data);
const lA = lx.data.length;
const lB = new DataView(new ArrayBuffer(30));
lB.setUint32(0, 0x04034b50, true);
lB.setUint16(4, 20, true);
lB.setUint16(6, 0x0800, true);
lB.setUint16(8, 0, true);
lB.setUint16(10, lr, true);
lB.setUint16(12, lt, true);
lB.setUint32(14, lz, true);
lB.setUint32(18, lA, true);
lB.setUint32(22, lA, true);
lB.setUint16(26, ly.length, true);
lB.setUint16(28, 0, true);
lu.push(new Uint8Array(lB.buffer), ly, lx.data);
const lC = new DataView(new ArrayBuffer(46));
lC.setUint32(0, 0x02014b50, true);
lC.setUint16(4, 20, true);
lC.setUint16(6, 20, true);
lC.setUint16(8, 0x0800, true);
lC.setUint16(10, 0, true);
lC.setUint16(12, lr, true);
lC.setUint16(14, lt, true);
lC.setUint32(16, lz, true);
lC.setUint32(20, lA, true);
lC.setUint32(24, lA, true);
lC.setUint16(28, ly.length, true);
lC.setUint16(30, 0, true);
lC.setUint16(32, 0, true);
lC.setUint16(34, 0, true);
lC.setUint16(36, 0, true);
lC.setUint32(38, 0, true);
lC.setUint32(42, lw, true);
lv.push(new Uint8Array(lC.buffer), ly);
lw += 30 + ly.length + lA;
}
const lD = lv.reduce((lE, lF) => lE + lF.length, 0);
const lG = new DataView(new ArrayBuffer(22));
lG.setUint32(0, 0x06054b50, true);
lG.setUint16(8, le.length, true);
lG.setUint16(10, le.length, true);
lG.setUint32(12, lD, true);
lG.setUint32(16, lw, true);
return new Blob([...lu, ...lv, new Uint8Array(lG.buffer)], { type: "application/zip" });
}
async function bytesOf(lH) {
if (lH instanceof Blob)
return new Uint8Array(await lH.arrayBuffer());
return new Uint8Array(await (await fetch(lH)).arrayBuffer());
}
function extOf(lI, lJ) {
const lK = mimeOf(lI);
if (!lK)
return lJ;
const lL = lK.split("/")[1] || "bin";
return "." + lL.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const lM = [];
const lN = new TextEncoder();
const lO = loadEntries();
const lP = new Set(lO.map((lQ) => lQ.ls).filter(Boolean));
let lR = 0;
let lS = 0;
for (const lT of lO) {
lS += 1;
const lU = "post_" + String(lS).padStart(4, "0");
if (lT.text)
lM.push(["posts/" + (lT.ls || lU + ".ltext"), lN.encode(await sealText(lT.text))]);
if (lT.photo && !safeMedia(lT.photo, "image"))
lR += 1;
else if (lT.photo)
lM.push(["posts/" + lU + "_picture" + extOf(lT.photo, ".jpg"), await bytesOf(lT.photo)]);
if (lT.video && !safeMedia(lT.video, "video"))
lR += 1;
else if (lT.video)
lM.push(["posts/" + lU + "_video" + extOf(lT.video, ".mp4"), await bytesOf(lT.video)]);
if (lT.audio && !safeMedia(lT.audio, "audio"))
lR += 1;
else if (lT.audio)
lM.push(["posts/" + lU + "_sound" + extOf(lT.audio, ".mp3"), await bytesOf(lT.audio)]);
if (lT.pdf && !safePdf(lT.pdf))
lR += 1;
else if (lT.pdf)
lM.push(["posts/" + lU + "_pdf.pdf", await bytesOf(lT.pdf)]);
}
for (const lV of ["scripts", "LainArchive", "lm"]) {
let lW = [];
try {
lW = await LainDB.all(lV);
}
catch {
lW = [];
}
for (const [lX, lY] of lW) {
if (lV === "scripts" && lP.has(lX))
continue;
if (lV === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lX))
continue;
const lZ = typeof lY === "string" ? lN.encode(lY) : await bytesOf(lY.data);
lM.push(["ScriptFiles/" + lV + "/" + lX, lZ]);
}
}
return { files: lM, missing: lR };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(l_) {
if (l_.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(l_.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(l$, ma, mb, mc) {
const md = await crypto.subtle.importKey("raw", new TextEncoder().encode(l$), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: ma, iterations: mb, hash: "SHA-256" }, md, { name: "AES-GCM", length: 256 }, false, [mc]);
}
async function encryptBackup(me, mf) {
const mg = new Uint8Array(BACKUP_HEADER);
mg.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(mg.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(mg.subarray(12, 28));
crypto.getRandomValues(mg.subarray(28, 40));
const mh = await deriveBackupKey(mf, mg.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const mi = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: mg.subarray(28, 40), additionalData: mg, tagLength: 128 }, mh, me));
const mj = new Uint8Array(BACKUP_HEADER + mi.length);
mj.set(mg, 0);
mj.set(mi, BACKUP_HEADER);
return mj;
}
async function decryptBackup(mk, ml) {
if (!isEncryptedBackup(mk))
throw new Error(t("notEncryptedBackup"));
const mm = new DataView(mk.buffer, mk.byteOffset, mk.byteLength);
const mn = mm.getUint32(8, false);
if (mn < BACKUP_MIN_ITERATIONS || mn > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const mo = mk.subarray(0, BACKUP_HEADER);
const mp = await deriveBackupKey(ml, mk.subarray(12, 28), mn, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: mk.subarray(28, 40), additionalData: mo, tagLength: 128 }, mp, mk.subarray(BACKUP_HEADER)));
}
catch {
const mq = new Error(t("wrongPassword"));
mq.wrongPassword = true;
throw mq;
}
}
function askDialog(mr) {
const mt = document.getElementById("dialogWrap");
const mu = document.getElementById("dialogCheck");
const mv = document.getElementById("dialogCheckRow");
const mw = document.getElementById("dialogPass");
const mx = document.getElementById("dialogPass2");
const my = document.getElementById("dialogPassWrap");
const mz = document.getElementById("dialogPass2Wrap");
const mA = [[document.getElementById("dialogEye"), mw], [document.getElementById("dialogEye2"), mx]];
const mB = document.getElementById("dialogNote");
const mC = document.getElementById("dialogError");
const mD = document.getElementById("dialogOk");
const mE = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = mr.title;
document.getElementById("dialogText").textContent = mr.text;
document.getElementById("dialogCheckLabel").textContent = mr.checkLabel || "";
mv.hidden = !mr.checkLabel;
mu.checked = !!mr.checkDefault;
mD.textContent = mr.okLabel;
mE.textContent = t("cancel");
const mF = () => (mr.checkLabel ? mu.checked : true);
const mG = () => {
const mH = mF();
mw.disabled = !mH;
mx.disabled = !mH;
my.hidden = !mH;
mz.hidden = !mH || !mr.passTwice;
if (!mH) {
mw.value = "";
mx.value = "";
}
mB.textContent = mr.checkLabel ? (mH ? mr.noteOn : mr.noteOff) : "";
mC.textContent = "";
};
const mI = () => mA.forEach(([mJ, mK]) => { mK.type = "password"; mJ.setAttribute("aria-pressed", "false"); mJ.setAttribute("aria-label", mJ === mA[0][0] ? t("showPassword") : t("showRepeated")); });
mI();
mG();
mC.textContent = mr.error || "";
return new Promise((mL) => {
const mM = () => mG();
const mN = (mO) => {
const [mP, mQ] = mA.find(([mR]) => mR === mO.currentTarget);
const mS = mQ.type === "password";
mQ.type = mS ? "text" : "password";
mP.setAttribute("aria-pressed", mS ? "true" : "false");
mP.setAttribute("aria-label", (mP === mA[0][0] ? t(mS ? "hidePassword" : "showPassword") : t(mS ? "hideRepeated" : "showRepeated")));
};
const mT = () => {
if (!mF())
return mX({ password: "", encrypt: false });
if (mw.value.length < mr.minLength) {
mC.textContent = mr.tooShort;
return;
}
if (mr.passTwice && mw.value !== mx.value) {
mC.textContent = t("passwordsDoNotMatch");
return;
}
mX({ password: mw.value, encrypt: true });
};
const mU = () => mX(null);
const mV = (mW) => {
if (mW.key === "Escape")
mU();
else if (mW.key === "Enter" && mW.target.tagName === "INPUT")
mT();
};
const mX = (mY) => {
mt.hidden = true;
mA.forEach(([mZ]) => mZ.removeEventListener("click", mN));
mu.removeEventListener("change", mM);
mD.removeEventListener("click", mT);
mE.removeEventListener("click", mU);
mt.removeEventListener("keydown", mV);
mw.value = "";
mx.value = "";
mI();
mL(mY);
};
mA.forEach(([m_]) => m_.addEventListener("click", mN));
mu.addEventListener("change", mM);
mD.addEventListener("click", mT);
mE.addEventListener("click", mU);
mt.addEventListener("keydown", mV);
mt.hidden = false;
(mF() && !my.hidden ? mw : mD).focus();
});
}
const BACKUP_DIALOG = {
title: t("backup"),
text: t("backupDescription"),
checkLabel: t("encryptBackupCheck"),
checkDefault: false,
passTwice: true,
okLabel: t("createBackup"),
minLength: 12,
tooShort: t("useAtLeast12"),
noteOn: t("keepPasswordSafe"),
noteOff: t("notEncryptedNote")
};
async function backupAll() {
closeSettings();
const m$ = await askDialog(BACKUP_DIALOG);
if (!m$)
return;
try {
const { files: na, missing: nb } = await backupFiles();
if (na.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (nb)
alert(t(nb === 1 ? "missingOne" : "missingMany").replace("{n}", nb));
const nc = new Date();
const nd = (ne) => String(ne).padStart(2, "0");
const nf = nd(nc.getDate()) + nd(nc.getMonth() + 1) + nc.getFullYear() + nd(nc.getHours()) + nd(nc.getMinutes()) + nd(nc.getSeconds());
const ng = makeZip(na.map(([nh, ni]) => ({ name: nh, data: ni })));
let nj;
if (m$.encrypt) {
const nk = await encryptBackup(new Uint8Array(await ng.arrayBuffer()), m$.password);
nj = new File([nk], "lainBackup_" + nf + ".enc", { type: "application/octet-stream" });
}
else {
nj = new File([ng], "lainBackup_" + nf + ".zip", { type: "application/zip" });
}
await shareOrDownload(nj);
}
catch (nm) {
alert(t("backupFailed") + (nm && nm.message ? nm.message : nm));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(nn) {
const no = new DataView(nn.buffer, nn.byteOffset, nn.byteLength);
const np = 1024 * 1024 * 1024;
let nq = np;
let nr = -1;
for (let ns = nn.length - 22; ns >= Math.max(0, nn.length - 22 - 65557); ns--) {
if (no.getUint32(ns, true) === 0x06054b50) {
nr = ns;
break;
}
}
if (nr < 0)
throw new Error(t("notBackupZip"));
const nt = no.getUint16(nr + 10, true);
let nu = no.getUint32(nr + 16, true);
const nv = new TextDecoder();
const nw = new Map();
const nx = (ny, nz) => { if (ny < 0 || ny + nz > nn.length)
throw new Error(t("zipDamaged")); };
for (let nA = 0; nA < nt; nA++) {
nx(nu, 46);
if (no.getUint32(nu, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nB = no.getUint16(nu + 10, true);
const nC = no.getUint32(nu + 20, true);
const nD = no.getUint32(nu + 24, true);
if (nD > nq)
throw new Error(t("backupTooLarge"));
const nE = no.getUint16(nu + 28, true);
const nF = no.getUint16(nu + 30, true);
const nG = no.getUint16(nu + 32, true);
const nH = no.getUint32(nu + 42, true);
nx(nu + 46, nE);
const nI = nv.decode(nn.subarray(nu + 46, nu + 46 + nE));
nu += 46 + nE + nF + nG;
nx(nH, 30);
if (no.getUint32(nH, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nJ = nH + 30 + no.getUint16(nH + 26, true) + no.getUint16(nH + 28, true);
nx(nJ, nC);
const nK = nn.subarray(nJ, nJ + nC);
if (nB === 0) {
nq -= nK.length;
nw.set(nI, nK);
}
else if (nB === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nL = new Blob([nK]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nM = [];
let nN = 0;
for (;;) {
const { done: nO, value: nP } = await nL.read();
if (nO)
break;
nN += nP.length;
if (nN > nD || nN > nq)
throw new Error(t("zipDamagedLarge"));
nM.push(nP);
}
nq -= nN;
const nQ = new Uint8Array(nN);
let nR = 0;
for (const nS of nM) {
nQ.set(nS, nR);
nR += nS.length;
}
nw.set(nI, nQ);
}
else
throw new Error(t("compressionUnsupported"));
}
return nw;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nT) {
const nU = nT.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nV) => signatureMatches(nU, nV)) || null;
}
function backupMime(nW) {
const nX = nW.slice(nW.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nX] || "application/octet-stream";
}
function bytesToDataUrl(nY, nZ) {
return new Promise((n_, n$) => {
const oa = new FileReader();
oa.onload = () => n_(oa.result);
oa.onerror = () => n$(oa.error);
oa.readAsDataURL(new Blob([nY], { type: nZ }));
});
}
async function restoreBackup(ob) {
try {
let oc = new Uint8Array(await ob.arrayBuffer());
if (isEncryptedBackup(oc)) {
const od = new DataView(oc.buffer, oc.byteOffset, oc.byteLength).getUint32(8, false);
if (od < BACKUP_MIN_ITERATIONS || od > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let oe = "";
for (;;) {
const of = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: oe });
if (!of)
return;
try {
oc = await decryptBackup(oc, of.password);
break;
}
catch (og) {
if (!og.wrongPassword)
throw og;
oe = og.message;
}
}
}
const oh = await readZip(oc);
const oi = loadEntries();
const oj = new Set(oi.map((ol) => ol.ls).filter(Boolean));
const om = new TextDecoder();
const oo = [];
const op = [];
const oq = new Map();
const or = [];
let os = 0;
const ot = (ou) => {
if (!oq.has(ou))
oq.set(ou, { id: ou, text: "", media: {} });
return oq.get(ou);
};
for (const [ov, ow] of oh) {
let ox;
if (ov.includes("..") || ov.startsWith("/")) {
os += 1;
continue;
}
if ((ox = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(ov))) {
const oy = ox[1], oz = ox[2];
const oA = new Date(+oy.slice(4), +oy.slice(2, 4) - 1, +oy.slice(0, 2), +oz.slice(0, 2), +oz.slice(2, 4), +oz.slice(4, 6));
const oB = om.decode(ow);
const oC = await openText(oB);
const oD = ov.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(oC);
if (oj.has(oD))
continue;
oo.push([oD, oB]);
op.push({ time: now(oA), text: oC, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oD });
}
else if ((ox = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(ov))) {
ot(ox[1]).text = om.decode(ow);
}
else if ((ox = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(ov))) {
ot(ox[1]).media[ox[2]] = { bytes: ow, name: ov.slice(ov.lastIndexOf("/") + 1) };
}
else if ((ox = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(ov))) {
or.push([ox[2], ox[1], ow]);
}
else {
os += 1;
}
}
const oE = [];
for (const oF of [...oq.keys()].sort()) {
const oG = oq.get(oF);
const oH = { time: now(), text: await openText(oG.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oI = oG.media;
if (oI.picture)
oH.photo = await bytesToDataUrl(oI.picture.bytes, backupMime(oI.picture.name));
if (oI.video)
oH.video = await bytesToDataUrl(oI.video.bytes, backupMime(oI.video.name));
if (oI.sound) {
oH.audio = await bytesToDataUrl(oI.sound.bytes, backupMime(oI.sound.name));
oH.audioName = oI.sound.name;
}
if (oI.pdf) {
oH.pdf = await bytesToDataUrl(oI.pdf.bytes, "application/pdf");
oH.pdfName = "PDF from backup";
}
oE.push(oH);
}
let oJ = 0;
for (const [oK, oL] of oo) {
await LainDB.put(oK, oL, "scripts");
oJ += 1;
}
for (const [oM, oN, oO] of or) {
let oP = oM;
if (oN !== "lm")
oP = oM.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oN === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oM))
continue;
const oQ = sniffMime(oO) || backupMime(oM);
const oR = mediaEndingOf(oQ);
if (!oR)
continue;
oP = oM.slice(0, oM.lastIndexOf(".")) + oR;
}
const oS = await LainDB.get(oP, oN).catch(() => undefined);
if (oS !== undefined)
continue;
if (oN === "lm") {
const oT = sniffMime(oO) || backupMime(oM);
await LainDB.put(oP, { mime: oT, data: new Blob([oO], { type: oT }) }, "lm");
}
else
await LainDB.put(oP, om.decode(oO), oN);
oJ += 1;
}
const oU = [...op, ...oE];
if (oU.length > 0) {
if (!saveEntries(oi.concat(oU), () => renderList()))
return;
renderList();
}
const oV = [];
oV.push(t(oU.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oU.length));
oV.push(t(oJ === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oJ));
if (os)
oV.push(t(os === 1 ? "skippedOne" : "skippedMany").replace("{n}", os));
alert(oV.join(", ") + ".");
}
catch (oW) {
alert(t("restoreFailed") + (oW && oW.message ? oW.message : oW));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oX = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oX)
restoreBackup(oX);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
blog: { title: "LainBlog", store: "scripts", ending: ".lblog" },
codes: { title: "LainCodes", store: "scripts", ending: ".lcode", fromPosts: "code" },
mail: { title: "LainMail", store: "scripts", ending: ".lmail" },
music: { title: "LainMusic", store: "lm", ending: ".lmusic", fromPosts: "music" },
pdf: { title: "LainPDF", store: "lm", ending: ".lpdf", fromPosts: "pdf" },
pictures: { title: "LainPictures", store: "lm", ending: ".lpic", fromPosts: "picture" },
texts: { title: "LainTexts", store: "scripts", ending: ".ltext" },
video: { title: "LainVideo", store: "lm", ending: ".lvideo", fromPosts: "video" },
web: { title: "LainWeb", store: "scripts", ending: ".lweb" }
};
let scriptsGroup = null;
function mediaValue(oY, oZ) {
return { mime: mimeOf(oY) || oZ, data: oY };
}
const lmAddresses = new Map();
function lmAddress(o_, o$) {
if (!lmAddresses.has(o_)) {
const pa = URL.createObjectURL(o$);
lmAddresses.set(o_, pa);
mediaInfo.set(pa, { key: o_, mime: o$.type, blob: o$ });
}
return lmAddresses.get(o_);
}
function codeBlocksOf(pb) {
const pc = String(pb || "").split("\n");
const pd = [];
for (let pe = 0; pe < pc.length; pe++) {
if (pc[pe].trim() !== "{{")
continue;
const pf = pc.findIndex((pg, ph) => ph > pe && pg.trim() === "}}");
if (pf > pe) {
pd.push(pc.slice(pe + 1, pf).join("\n"));
pe = pf;
}
}
return pd;
}
async function backupEntryOf(pi, pj, pk) {
const pl = SCRIPT_GROUPS[pi];
const pm = new TextEncoder();
if (pj.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pj, pm.encode(await sealText(String(pk)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pj))
return ["ScriptFiles/lm/" + pj, await bytesOf(pk.data)];
const pn = await LainDB.get(pj, pl.store).catch(() => undefined);
if (pn === undefined || pn === null)
return null;
if (typeof pn === "string") {
const po = pl.store === "scripts" && loadEntries().some((pp) => pp.ls === pj);
return [(po ? "posts/" : "ScriptFiles/" + pl.store + "/") + pj, pm.encode(pn)];
}
return ["ScriptFiles/" + pl.store + "/" + pj, await bytesOf(pn.data)];
}
async function groupRows(pq) {
const pr = SCRIPT_GROUPS[pq];
let ps = [];
try {
ps = await LainDB.all(pr.store);
}
catch {
ps = [];
}
if (pr.ending)
ps = ps.filter(([pu]) => pu.endsWith(pr.ending));
const pv = new Set(loadEntries().filter((pw) => pw.ls && capsuleLocked(pw.text)).map((py) => py.ls));
ps = ps.filter(([pz]) => !pv.has(pz));
ps = await Promise.all(ps.map(async ([pA, pB]) => [pA, typeof pB === "string" ? await openText(pB) : pB]));
ps = ps.map(([pC, pD]) => [pC, pD && pD.data instanceof Blob ? { mime: pD.mime, data: lmAddress(pC, pD.data) } : pD]);
ps.sort((pE, pF) => (lsSortKey(pE[0]) < lsSortKey(pF[0]) ? 1 : -1));
const pG = pr.fromPosts;
if (!pG)
return ps;
const pH = [];
for (const pI of loadEntries().reverse()) {
if (capsuleLocked(pI.text))
continue;
const pJ = pI.time || "";
if (pG === "code") {
codeBlocksOf(pI.text).forEach((pK) => pH.push(["Code in post " + pJ + ".lcode", pK]));
continue;
}
if (pG === "picture" && safeMedia(pI.photo, "image"))
pH.push(["Picture in post " + pJ + ".lpic", mediaValue(pI.photo, "image/jpeg")]);
if (pG === "video" && safeMedia(pI.video, "video"))
pH.push(["Video in post " + pJ + ".lvideo", Object.assign(mediaValue(pI.video, "video/mp4"), { thumb: pI.videoThumb || null })]);
if (pG === "pdf" && safePdf(pI.pdf))
pH.push(["PDF in post " + pJ + ".lpdf", mediaValue(pI.pdf, "application/pdf")]);
if (pG === "music" && safeMedia(pI.audio, "audio"))
pH.push(["Music in post " + pJ + ".lmusic", Object.assign(mediaValue(pI.audio, "audio/mpeg"), { thumb: pI.audioCover || null })]);
}
return [...pH, ...ps];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pL, pM) => {
pL.forEach((pN) => {
if (!pN.isIntersecting)
return;
pM.unobserve(pN.target);
pN.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pO, pP) {
return new Promise((pQ, pR) => {
const pS = new Image();
pS.onload = () => {
const pT = Math.min(1, pP / Math.max(pS.width, pS.height));
const pU = document.createElement("canvas");
pU.width = Math.max(1, Math.round(pS.width * pT));
pU.height = Math.max(1, Math.round(pS.height * pT));
pU.getContext("2d").drawImage(pS, 0, 0, pU.width, pU.height);
pQ(pU.toDataURL("image/jpeg", 0.8));
};
pS.onerror = () => pR(new Error("no picture"));
pS.src = pO;
});
}
function thumbOf(pV) {
if (!thumbCache.has(pV.data)) {
const pW = String(pV.mime || "");
let pX;
if (pW.startsWith("image/"))
pX = Promise.resolve(pV.data);
else if (pW.startsWith("video/"))
pX = pV.thumb ? Promise.resolve(pV.thumb) : posterFor(pV.data).catch(() => videoPlaceholder());
else if (pW.startsWith("audio/"))
pX = pV.thumb ? Promise.resolve(pV.thumb) : audioPlaceholder();
else
pX = lainPdfCache.has(pV.data) ? Promise.resolve(lainPdfCache.get(pV.data)) : renderFirstPage(pV.data).then((pY) => { lainPdfCache.set(pV.data, pY); return pY; });
const pZ = pX.then((p_) => scaleTo(p_, 120));
pZ.catch(() => thumbCache.delete(pV.data));
thumbCache.set(pV.data, pZ);
}
return thumbCache.get(pV.data);
}
function makeThumb(p$) {
const qa = document.createElement("div");
qa.className = "scriptThumb";
qa.setAttribute("aria-hidden", "true");
const qb = String(p$.mime || "").startsWith("video/") ? t("kindVideo") : String(p$.mime || "").startsWith("image/") ? t("kindPicture") : String(p$.mime || "").startsWith("audio/") ? t("music") : "PDF";
qa.__run = () => {
thumbOf(p$).then((qc) => {
const qd = document.createElement("img");
qd.alt = "";
qd.src = qc;
qa.replaceChildren(qd);
}).catch(() => { qa.textContent = qb; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(qa);
else
qa.__run();
return qa;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(qe) {
let qf = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(qe);
if (qf)
return { d: +qf[1], m: +qf[2], y: +qf[3] };
qf = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(qe);
if (qf)
return { d: +qf[1], m: MONTHS.indexOf(qf[2]) + 1, y: +qf[3] };
return null;
}
function previewOf(qg, qh) {
if (typeof qh === "object") {
const qi = String(qh.mime || "");
return qi.startsWith("video/") ? t("kindVideo") : qi.startsWith("image/") ? t("kindPicture") : qi.startsWith("audio/") ? t("music") : "PDF";
}
const qj = String(qh).split("\n").map((qk) => qk.trim()).filter((ql) => ql && ql !== "{{" && ql !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qm = qj || "(empty)";
return qg.endsWith(".lcode") ? t("codeColon") + qm : qm;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
document.getElementById("scriptsSend").hidden = scriptsGroup === null;
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qn of Object.keys(SCRIPT_GROUPS)) {
const qo = (await groupRows(qn)).length;
const qp = document.createElement("button");
qp.type = "button";
qp.className = "scriptGroup";
qp.textContent = SCRIPT_GROUPS[qn].title + " (" + qo + ")";
qp.addEventListener("click", () => { scriptsGroup = qn; fillScripts(); });
scriptsList.appendChild(qp);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qq = await groupRows(scriptsGroup);
if (qq.length === 0) {
const qs = document.createElement("div");
qs.className = "scriptsEmpty";
qs.textContent = t("noFilesHere");
scriptsList.appendChild(qs);
}
let qt = null;
let qu = null;
for (const [qv, qw] of qq) {
const qx = dayOf(qv);
if (qx) {
if (qx.y !== qt) {
const qy = document.createElement("div");
qy.className = "yearMark";
qy.textContent = String(qx.y);
scriptsList.appendChild(qy);
qt = qx.y;
qu = null;
}
const qz = qx.y * 10000 + qx.m * 100 + qx.d;
if (qz !== qu) {
const qA = document.createElement("div");
qA.className = "dayMark";
qA.textContent = dayOnScreen(qx.y, qx.m, qx.d);
scriptsList.appendChild(qA);
qu = qz;
}
}
const qB = typeof qw === "object";
const qC = document.createElement("div");
qC.className = qB ? "scriptRow mediaRow" : "scriptRow";
const qD = document.createElement("div");
qD.className = "scriptMain";
qD.addEventListener("click", () => {
if (qB)
openMediaFile(qv, qw);
else
openScriptFile(qv, qw);
});
const qE = document.createElement("div");
qE.className = "scriptPreview";
qE.textContent = previewOf(qv, qw);
const qF = document.createElement("span");
qF.className = "scriptName";
qF.textContent = qv;
qD.append(qE, qF);
const qG = document.createElement("span");
qG.className = "md-codeTools";
const qH = document.createElement("button");
qH.type = "button";
qH.setAttribute("aria-label", t("downloadWord") + qv);
qH.innerHTML = CODE_ICON_DOWNLOAD;
qH.addEventListener("click", async () => {
if (qB) {
const qI = await (await fetch(qw.data)).blob();
shareOrDownload(new File([qI], qv, { type: qw.mime }));
}
else {
shareOrDownload(new File([qw], qv, { type: "text/plain" }));
}
});
const qJ = document.createElement("button");
qJ.type = "button";
qJ.setAttribute("aria-label", t("sendToDevice") + " " + qv);
qJ.innerHTML = CODE_ICON_SEND;
qJ.addEventListener("click", () => openSendDevice(async () => {
const qK = await backupEntryOf(scriptsGroup, qv, qw);
return qK ? [qK] : [];
}));
qG.append(qJ, qH);
if (qB)
qC.append(makeThumb(qw));
qC.append(qD, qG);
scriptsList.appendChild(qC);
}
}
function openScriptFile(qL, qM) {
const qN = document.createElement("div");
qN.className = "text";
const qO = document.createElement("div");
qO.className = "scriptFileTitle";
qO.textContent = qL;
qN.appendChild(qO);
if (qL.endsWith(".lcode")) {
const qP = document.createElement("code");
qP.textContent = String(qM);
const qQ = document.createElement("pre");
qQ.className = "md-code language-arm";
qQ.appendChild(qP);
qN.appendChild(codeBox(qQ, qP));
}
else {
renderLainScript(qN, String(qM));
}
openFullPanel(qN);
}
function openMediaFile(qR, qS) {
const qT = document.createElement("div");
qT.className = "text";
const qU = document.createElement("div");
qU.className = "scriptFileTitle";
qU.textContent = qR;
qT.appendChild(qU);
const qV = safeMedia(qS.data, "image");
const qW = safeMedia(qS.data, "video");
const qX = safeMedia(qS.data, "audio");
const qY = safePdf(qS.data);
if (qS.mime.startsWith("video/") && qW) {
const qZ = document.createElement("video");
qZ.className = "codeFullMedia";
qZ.controls = true;
qZ.playsInline = true;
qZ.src = videoSrc(qW);
qT.appendChild(qZ);
}
else if (qS.mime.startsWith("image/") && qV) {
const q_ = document.createElement("img");
q_.className = "codeFullMedia";
q_.alt = qR;
q_.src = qV;
qT.appendChild(q_);
}
else if (qS.mime.startsWith("audio/") && qX) {
const q$ = document.createElement("audio");
q$.controls = true;
q$.src = videoSrc(qX);
qT.appendChild(q$);
}
else if (qS.mime === "application/pdf" && qY) {
const ra = document.createElement("iframe");
ra.className = "scriptPdf";
ra.title = qR;
ra.src = qY;
qT.appendChild(ra);
}
else {
const rb = document.createElement("p");
rb.textContent = t("fileNotShown");
qT.appendChild(rb);
}
openFullPanel(qT);
}
async function openScripts() {
closeSettings();
scriptsGroup = null;
await fillScripts();
scriptsOverlay.hidden = false;
}
document.getElementById("scriptsBtn").addEventListener("click", openScripts);
document.getElementById("scriptsClose").addEventListener("click", () => {
if (scriptsGroup !== null) {
scriptsGroup = null;
scriptsMsg.textContent = "";
fillScripts();
return;
}
scriptsOverlay.hidden = true;
});
const txtInput = document.getElementById("txtInput");
document.getElementById("scriptsUpload").addEventListener("click", () => { txtInput.click(); });
txtInput.addEventListener("change", async () => {
const rc = txtInput.files[0];
txtInput.value = "";
if (!rc)
return;
scriptsMsg.textContent = "";
const rd = fileKind(rc);
if (!rd) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rc.size > rd.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(rd.max / (1024 * 1024) * 10) / 10);
return;
}
if (rd.text) {
const rf = new Uint8Array(await rc.slice(0, 8192).arrayBuffer());
if (rf.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rc.slice(0, 16).arrayBuffer()), rd.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", rd.mime);
return;
}
try {
const rg = lsNameNow(rd.ext);
if (!rd.text) {
await LainDB.put(rg, { mime: rd.mime, data: new Blob([rc], { type: rd.mime }) }, "lm");
}
else {
await LainDB.put(rg, await rc.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rh) => {
rh.stopPropagation();
const ri = plusMenu.hidden;
plusMenu.hidden = !ri;
plusBtn.setAttribute("aria-expanded", String(ri));
closeSettings();
});
plusMenu.addEventListener("click", (rj) => {
if (rj.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (rk) => {
if (!plusMenu.contains(rk.target) && rk.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rl = document.getElementById("capsuleWrap");
const rm = document.getElementById("capsuleDate");
const rn = document.getElementById("capsuleTime");
const ro = document.getElementById("capsuleError");
const rp = document.getElementById("capsuleOk");
const rq = document.getElementById("capsuleRemove");
const rr = document.getElementById("capsuleCancel");
const rs = capsuleOf(messageBox.value);
rm.value = (rs ? rs.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rn.value = rs && rs.hasTime ? rs.opens.toTimeString().slice(0, 5) : "00:00";
rq.hidden = !rs;
ro.textContent = "";
const rt = () => {
rl.hidden = true;
rp.removeEventListener("click", ru);
rq.removeEventListener("click", rx);
rr.removeEventListener("click", rt);
};
const ru = () => {
const rv = visibleText(messageBox.value);
if (!rv.trim()) {
ro.textContent = t("writeThenTime");
return;
}
const rw = new Date(rm.value + "T" + (rn.value || "00:00"));
if (!rm.value || isNaN(rw.getTime())) {
ro.textContent = t("chooseDate");
return;
}
if (rw.getTime() <= Date.now()) {
ro.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rm.value + (rn.value ? " " + rn.value : "") + "]\n" + rv;
messageBox.dispatchEvent(new Event("input"));
rt();
};
const rx = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rt();
};
rp.addEventListener("click", ru);
rq.addEventListener("click", rx);
rr.addEventListener("click", rt);
rl.hidden = false;
rm.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(ry) {
const rz = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(ry || "");
if (!rz)
return null;
const rA = MONTH_NAMES.findIndex((rB) => rB.slice(0, 3) === rz[2].slice(0, 3));
return rA < 0 ? null : { year: +rz[3], month: rA };
}
function bookEl(rC, rD, rE) {
const rF = document.createElement(rC);
if (rD)
rF.className = rD;
if (rE !== undefined)
rF.textContent = rE;
return rF;
}
async function printMonthlyBook(rG) {
const [rH, rI] = rG.split("-").map(Number);
const rJ = loadEntries().filter((rK) => {
const rL = monthOfTime(rK.time);
return rL && rL.year === rH && rL.month === rI - 1 && !capsuleLocked(rK.text);
});
const rM = document.getElementById("bookError");
if (!rJ.length) {
rM.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rI - 1)).replace("{y}", rH);
return false;
}
const rN = document.getElementById("bookView");
rN.textContent = "";
const rO = bookEl("div", "bookCover");
rO.appendChild(bookEl("h1", "", "Wired"));
rO.appendChild(bookEl("h2", "", monthOnScreen(rI - 1) + " " + rH));
rO.appendChild(bookEl("p", "", rJ.length + (rJ.length === 1 ? t("postOne") : t("postMany"))));
rN.appendChild(rO);
const rP = [];
for (const rQ of rJ) {
const rR = bookEl("div", "bookPost");
rR.appendChild(bookEl("div", "bookDate", timeOnScreen(rQ.time)));
const rS = visibleText(rQ.text);
if (rS)
rR.appendChild(bookEl("div", "bookText", rS));
const rT = safeMedia(rQ.photo, "image");
if (rT) {
const rU = document.createElement("img");
rU.src = rT;
rU.alt = t("photoFromPost");
rP.push(rU);
rR.appendChild(rU);
}
const rV = [];
if (safeMedia(rQ.video, "video"))
rV.push(t("videoNotPrinted"));
if (safeMedia(rQ.audio, "audio"))
rV.push(t("musicNotPrinted"));
if (safePdf(rQ.pdf))
rV.push(t("pdfNotPrinted"));
if (rV.length)
rR.appendChild(bookEl("div", "bookNote", rV.join(" \u00B7 ")));
rN.appendChild(rR);
}
await Promise.all(rP.map((rW) => (rW.decode ? rW.decode().catch(() => { }) : Promise.resolve())));
const rX = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rN.textContent = "";
window.removeEventListener("afterprint", rX);
};
window.addEventListener("afterprint", rX);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rY = document.getElementById("bookWrap");
const rZ = document.getElementById("bookMonth");
const r_ = document.getElementById("bookError");
const r$ = document.getElementById("bookOk");
const sa = document.getElementById("bookCancel");
const sb = new Date();
rZ.value = sb.getFullYear() + "-" + String(sb.getMonth() + 1).padStart(2, "0");
r_.textContent = "";
rY.hidden = false;
const sc = () => {
rY.hidden = true;
r$.removeEventListener("click", sd);
sa.removeEventListener("click", sc);
};
const sd = async () => {
if (!rZ.value) {
r_.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rZ.value))
sc();
};
r$.addEventListener("click", sd);
sa.addEventListener("click", sc);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TEST_SPEEDS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
const TRANSFER_VIDEO_SCALE = 6;
const SCAN_INTERVAL_MS = 40;
const TRANSFER_MIN_FPS = 2;
const TRANSFER_MAX_FPS = 20;
const TRANSFER_START_FPS = 2;
const TRANSFER_GIF_SCALE = 4;
const ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
function durationText(se) {
const sf = Math.max(0, Math.round(se));
if (sf < 60)
return t("lessThanMinute");
const sg = Math.floor(sf / 3600);
const sh = Math.round((sf % 3600) / 60);
const si = (sj, sk, sl) => (sj === 1 ? t(sk) : t(sl)).replace("{n}", sj);
if (sg === 0)
return si(sh, "aboutMinuteOne", "aboutMinuteMany");
const sm = sh === 60 ? [sg + 1, 0] : [sg, sh];
return si(sm[0], "aboutHourOne", "aboutHourMany") + (sm[1] ? " " + si(sm[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sn, so) {
const sp = makeZip(so.map(([sq, sr]) => ({ name: sq, data: sr })));
const ss = await encryptBackup(new Uint8Array(await sp.arrayBuffer()), sn);
const st = Array.from(crypto.getRandomValues(new Uint8Array(6)), (su) => "0123456789abcdefghijklmnopqrstuvwxyz"[su % 36]).join("");
return { bytes: ss, session: st };
}
function buildCodes(sv, sw) {
const { bytes: sx, session: sy } = sv;
const sz = Math.max(1, Math.ceil(sx.length / TRANSFER_CHUNK));
const sA = [];
for (let sB = 0; sB < sz; sB++) {
const sC = sw === null
? "WIRED2|" + sy + "|" + (sB + 1) + "|" + sz + "|"
: "WIRED3|" + sy + "|" + (sB + 1) + "|" + sz + "|" + sw + "|";
const sD = new TextEncoder().encode(sC);
const sE = sx.subarray(sB * TRANSFER_CHUNK, (sB + 1) * TRANSFER_CHUNK);
const sF = new Uint8Array(sD.length + sE.length);
sF.set(sD, 0);
sF.set(sE, sD.length);
sA.push(sF);
}
let sG = 0;
for (const sH of sA)
sG = Math.max(sG, makeQr(sH).getModuleCount());
sA.typeNumber = (sG - 17) / 4;
return sA;
}
function clockText(sI) {
const sJ = Math.max(0, Math.round(sI));
const sK = Math.floor(sJ / 60);
const sL = sJ % 60;
if (sK === 0)
return t("secOnly").replace("{s}", sL);
return t("minSec").replace("{m}", sK).replace("{s}", sL);
}
function makeQr(sM, sN = 0) {
let sO = "";
for (const sP of sM)
sO += String.fromCharCode(sP);
const sQ = qrcode(sN, "L");
sQ.addData(sO, "Byte");
sQ.make();
return sQ;
}
function codeImage(sR, sS) {
return makeQr(sR, sS).createDataURL(6, 4);
}
function codePixels(sT, sU, sV) {
const sW = sT.getModuleCount();
const sX = new Uint8Array(sV * sV);
const sY = Math.floor((sV - sW * sU) / 2);
for (let sZ = 0; sZ < sW; sZ++) {
for (let s_ = 0; s_ < sW; s_++) {
if (!sT.isDark(sZ, s_))
continue;
for (let s$ = 0; s$ < sU; s$++) {
const ta = (sY + sZ * sU + s$) * sV + sY + s_ * sU;
sX.fill(1, ta, ta + sU);
}
}
}
return sX;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((tb) => new Promise((tc, td) => {
const te = document.createElement("script");
te.src = tb;
te.onload = tc;
te.onerror = () => td(new Error("Could not load " + tb));
document.head.appendChild(te);
}))).catch((tf) => { qrLibsReady = null; throw tf; });
}
return qrLibsReady;
}
async function openSendDevice(tg) {
const th = typeof tg === "function" ? tg : null;
closeSettings();
const ti = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!ti)
return;
let tj;
let tk;
try {
await loadQrLibs();
const tl = th ? await th() : (await backupFiles()).files;
if (tl.length === 0) {
alert(t("noFilesBackup"));
return;
}
tj = await sealBackup(ti.password, tl);
tk = buildCodes(tj, null);
}
catch (tm) {
alert(t("couldNotMakeCodes") + (tm && tm.message ? tm.message : tm));
return;
}
if (tk.length > 400 && !confirm(t("confirmTransfer").replace("{n}", tk.length).replace("{t}", durationText(tk.length / TRANSFER_START_FPS))))
return;
const tn = document.getElementById("transferView");
const tp = document.getElementById("transferImg");
const tq = document.getElementById("transferCount");
const tr = document.getElementById("transferTestInfo");
const ts = document.getElementById("transferPlay");
const tt = document.getElementById("transferTest");
const tu = document.getElementById("transferGif");
const tv = document.getElementById("transferVideo");
const tw = document.getElementById("transferFps");
const ty = document.getElementById("transferFpsValue");
const tz = document.getElementById("transferEstimate");
const tA = tk.reduce((tB, tC) => tB + tC.length, 0) / tk.length / 1000;
let tD = TRANSFER_START_FPS;
let tE = 0;
let tF = null;
let tG = -1;
let tH = tk;
let tI = new Map();
const tJ = (tK) => {
if (!tI.has(tK))
tI.set(tK, codeImage(tH[tK], tH.typeNumber));
return tI.get(tK);
};
const tL = () => {
tq.textContent = t("frameLine").replace("{i}", tE + 1).replace("{n}", tH.length).replace("{kb}", (tD * tA).toFixed(1)).replace("{t}", clockText(tH.length / tD));
ty.textContent = tD + " fps";
tz.textContent = t(tk.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(tk.length / tD)).replace("{n}", tk.length);
if (tG >= 0)
tr.textContent = t("testStep").replace("{k}", tG + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tD);
};
const tM = (tN) => {
if (tN >= tH.length && tG >= 0) {
tS();
return;
}
tE = (tN + tH.length) % tH.length;
tp.src = tJ(tE);
if (tE === tH.length - 1) {
tu.hidden = false;
tv.hidden = ub().length === 0;
}
tL();
};
const tO = (tP) => {
ts.innerHTML = tP ? ICON_PAUSE : ICON_PLAY;
ts.setAttribute("aria-label", t(tP ? "pause" : "play"));
};
const tQ = () => {
clearInterval(tF);
tF = setInterval(() => tM(tE + 1), 1000 / tD);
tO(true);
};
const tR = () => {
clearInterval(tF);
tF = null;
tO(false);
};
const tS = () => {
tG++;
if (tG >= TEST_SPEEDS.length) {
tT(true);
return;
}
tD = TEST_SPEEDS[tG];
tw.value = tD;
tH = buildCodes(tj, tD);
tI = new Map();
tM(0);
tQ();
};
const tT = (tU) => {
tG = -1;
tH = tk;
tI = new Map();
tD = TRANSFER_START_FPS;
tw.value = tD;
tR();
tt.textContent = t("speedTest");
tM(0);
tr.hidden = !tU;
tr.textContent = tU ? t("testDone") : "";
};
const tV = () => {
tr.hidden = false;
tt.textContent = t("stopTest");
tG = -1;
tS();
};
const tW = () => {
tR();
tG = -1;
tn.hidden = true;
tp.removeAttribute("src");
tu.hidden = true;
tv.hidden = true;
tr.hidden = true;
tt.textContent = t("speedTest");
};
const tX = async () => {
tu.disabled = true;
tu.textContent = t("preparingGif");
try {
await loadQrLibs();
const tY = (makeQr(tk[0], tk.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tZ = await encodeGif(tY, tY, tk.length, Math.max(2, Math.round(100 / tD)), (t_) => codePixels(makeQr(tk[t_], tk.typeNumber), TRANSFER_GIF_SCALE, tY));
uB(tZ, "wired-" + tj.session + ".gif");
}
catch (t$) {
alert(t("couldNotMakeGif") + (t$ && t$.message ? t$.message : t$));
}
finally {
tu.disabled = false;
tu.textContent = t("downloadGif");
}
};
const ua = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function ub() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return ua.filter((uc) => MediaRecorder.isTypeSupported(uc));
}
const ud = async () => {
const ue = ub();
if (ue.length === 0) {
alert(t("videoUnsupported"));
return;
}
tv.disabled = true;
tv.textContent = t("preparingVideo");
try {
await loadQrLibs();
const uf = (makeQr(tk[0], tk.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const ug = document.createElement("canvas");
ug.width = uf;
ug.height = uf;
const uh = ug.getContext("2d");
const ui = uh.createImageData(uf, uf);
let uj = null;
let uk = null;
for (const ul of ue) {
try {
uj = new MediaRecorder(ug.captureStream(tD), { mimeType: ul, videoBitsPerSecond: 8000000 });
uk = ul;
break;
}
catch { }
}
if (!uj)
throw new Error(t("videoUnsupported"));
const um = [];
uj.ondataavailable = (un) => { if (un.data && un.data.size)
um.push(un.data); };
const uo = new Promise((up) => { uj.onstop = up; });
uj.start();
const uq = 1000 / tD;
const ur = performance.now();
for (let us = 0; us < tk.length; us++) {
await new Promise((ut) => setTimeout(ut, Math.max(0, ur + us * uq - performance.now())));
const uu = codePixels(makeQr(tk[us], tk.typeNumber), TRANSFER_VIDEO_SCALE, uf);
const uv = ui.data;
for (let uw = 0; uw < uu.length; uw++) {
const ux = uu[uw] ? 0 : 255;
uv[uw * 4] = ux;
uv[uw * 4 + 1] = ux;
uv[uw * 4 + 2] = ux;
uv[uw * 4 + 3] = 255;
}
uh.putImageData(ui, 0, 0);
}
await new Promise((uy) => setTimeout(uy, uq));
uj.stop();
await uo;
const uz = uk.startsWith("video/mp4") ? "mp4" : "webm";
uB(new Blob(um, { type: uk.split(";")[0] }), "wired-" + tj.session + "." + uz);
}
catch (uA) {
alert(t("couldNotMakeVideo") + (uA && uA.message ? uA.message : uA));
}
finally {
tv.disabled = false;
tv.textContent = t("downloadVideo");
}
};
const uB = (uC, uD) => {
const uE = URL.createObjectURL(uC);
const uF = document.createElement("a");
uF.href = uE;
uF.download = uD;
document.body.appendChild(uF);
uF.click();
uF.remove();
setTimeout(() => URL.revokeObjectURL(uE), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tM(tE - 1);
document.getElementById("transferNext").onclick = () => tM(tE + 1);
ts.onclick = () => (tF ? tR() : tQ());
tt.onclick = () => (tG >= 0 ? tT(false) : tV());
tw.oninput = () => {
if (tG >= 0) {
tw.value = tD;
return;
}
tD = Number(tw.value);
tL();
if (tF)
tQ();
};
tu.onclick = tX;
tv.onclick = ud;
document.getElementById("transferClose").onclick = tW;
tn.hidden = false;
tu.hidden = true;
tv.hidden = true;
tr.hidden = true;
tw.min = TRANSFER_MIN_FPS;
tw.max = TRANSFER_MAX_FPS;
tw.value = TRANSFER_START_FPS;
tM(0);
tQ();
}
async function openReceiveDevice() {
closeSettings();
const uG = document.getElementById("receiveView");
const uH = document.getElementById("receiveVideo");
const uI = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uJ) {
alert(t("cannotUseCamera"));
return;
}
let uK;
try {
uK = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uL = document.createElement("canvas");
const uM = uL.getContext("2d", { willReadFrequently: true });
const uN = new Map();
let uO = 0;
let uP = null;
let uQ = 0;
let uR = true;
const uS = () => {
uR = false;
uK.getTracks().forEach((uT) => uT.stop());
uH.srcObject = null;
uG.hidden = true;
};
document.getElementById("receiveClose").onclick = uS;
const uU = async () => {
uS();
let uV;
try {
const uW = [...uN.keys()].sort((uX, uY) => uX - uY).map((uZ) => uN.get(uZ));
uV = new Uint8Array(uW.reduce((u_, u$) => u_ + u$.length, 0));
let va = 0;
for (const vb of uW) {
uV.set(vb, va);
va += vb.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uV], "transfer.enc", { type: "application/octet-stream" }));
};
const vc = [];
let vd = null;
const ve = () => {
const vf = document.getElementById("receivePasses");
vf.replaceChildren();
for (const vg of vc) {
if (!vg.ended || vg.firstIndex !== 1)
continue;
const vh = Math.max(0.001, (vg.last - vg.first) / 1000);
const vi = vg.seen.size > 1 ? (vg.seen.size - 1) / vh : 0;
const vj = document.createElement("li");
vj.textContent = t("passStats")
.replace("{f}", vg.fps ? vg.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vg.seen.size)
.replace("{n}", uQ)
.replace("{m}", uQ - vg.seen.size)
.replace("{s}", vi.toFixed(1));
vf.appendChild(vj);
}
};
const vk = (vl, vm) => {
const vn = Date.now();
if (!vd || vl < vd.lastIndex) {
if (vd)
vd.ended = true;
vd = { fps: vm, seen: new Set(), first: vn, last: vn, lastIndex: 0, firstIndex: vl, ended: false };
vc.push(vd);
ve();
}
if (vm !== null)
vd.fps = vm;
if (vd.seen.has(vl))
return;
vd.seen.add(vl);
vd.lastIndex = vl;
vd.last = vn;
};
const vo = () => {
if (!vd || vd.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", vc.length)
.replace("{r}", vd.seen.size)
.replace("{n}", uQ)
.replace("{m}", vd.lastIndex - vd.seen.size);
};
const vp = (vq) => {
const vr = Uint8Array.from(vq);
const vs = new TextDecoder().decode(vr.subarray(0, 48));
const vt = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vs);
const vu = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vs);
const vw = vt || vu;
if (!vw)
return;
const vx = vu ? +vw[4] : null;
const vy = +vw[2];
const vz = +vw[3];
if (uP === null) {
uP = vw[1];
uQ = vz;
}
else if (vw[1] !== uP) {
uI.textContent = t("anotherSet");
return;
}
if (vz !== uQ || vy < 1 || vy > uQ)
return;
vk(vy, vx);
vo();
if (uN.has(vy))
return;
uN.set(vy, Uint8Array.from(vr.subarray(vw[0].length)));
if (uN.size === 1)
uO = Date.now();
const vA = (Date.now() - uO) / 1000;
const vB = uN.size >= 3 && uN.size < uQ ? " " + t("aboutLeft").replace("{t}", durationText((uQ - uN.size) * vA / uN.size)) : "";
uI.textContent = t("receivedText").replace("{k}", uN.size).replace("{n}", uQ) + vB;
if (uN.size === uQ && !document.getElementById("receiveMeasure").checked)
uU();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uG.hidden = false;
uI.textContent = t("lookingForCodes");
uH.srcObject = uK;
try {
await uH.play();
}
catch { }
const vC = () => {
if (!uR)
return;
if (uH.readyState >= 2 && uH.videoWidth) {
const vD = Math.min(1, 640 / uH.videoWidth);
uL.width = Math.round(uH.videoWidth * vD);
uL.height = Math.round(uH.videoHeight * vD);
uM.drawImage(uH, 0, 0, uL.width, uL.height);
const vE = uM.getImageData(0, 0, uL.width, uL.height);
const vF = jsQR(vE.data, vE.width, vE.height);
if (vF && vF.binaryData)
vp(vF.binaryData);
}
setTimeout(vC, SCAN_INTERVAL_MS);
};
vC();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("scriptsSend").addEventListener("click", () => openSendDevice(async () => {
const vG = [];
for (const [vH, vI] of await groupRows(scriptsGroup)) {
const vJ = await backupEntryOf(scriptsGroup, vH, vI);
if (vJ)
vG.push(vJ);
}
return vG;
}));
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vK) => {
if (vK.target.closest(".langRow"))
return;
if (vK.target.closest("a[download]"))
return;
if (vK.target.closest("a[href$='.html']"))
return;
if (vK.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vL = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vL)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vL);
});
fileInput.addEventListener("change", async () => {
const vM = fileInput.files && fileInput.files[0];
if (!vM)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vM.type === "application/pdf") {
if (vM.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vM);
currentPdfName = vM.name;
previewPdfName.textContent = vM.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vM)) {
await attachSound(vM);
return;
}
if (vM.type.startsWith("video/")) {
if (vM.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vN = await fileToDataUrl(vM);
let vO = null;
try {
vO = await withTimeout(videoThumbnail(vM), 5000);
}
catch {
vO = null;
}
currentVideo = vN;
currentVideoThumb = vO;
previewVideo.src = videoSrc(vN);
if (vO)
previewVideo.poster = vO;
else {
previewVideo.removeAttribute("poster");
posterFor(vN).catch(() => videoPlaceholder()).then((vP) => { if (currentVideo === vN)
previewVideo.poster = vP; }).catch(() => { });
}
previewVideoBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
currentVideo = null;
currentVideoThumb = null;
errorMsg.textContent = t("couldNotLoadVideo");
}
}
else {
try {
currentPhoto = await shrinkPhoto(vM);
previewImage.src = currentPhoto;
preview.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPhoto");
}
}
updateState();
});
removeVideoBtn.addEventListener("click", () => {
currentVideo = null;
currentVideoThumb = null;
previewVideo.removeAttribute("poster");
previewVideoBox.style.display = "none";
previewVideo.removeAttribute("src");
updateState();
});
removePdfBtn.addEventListener("click", () => {
currentPdf = null;
currentPdfName = "";
previewPdfBox.style.display = "none";
previewPdfName.textContent = "";
updateState();
});
removeAudioBtn.addEventListener("click", () => {
currentAudio = null;
currentAudioMeta = null;
showAudioPreview(null);
updateState();
});
removePhotoBtn.addEventListener("click", () => {
currentPhoto = null;
preview.style.display = "none";
previewImage.src = "";
updateState();
});
messageBox.addEventListener("input", () => {
updateState();
});
function saveText() {
const vQ = messageBox.value.trim();
if (!vQ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vR = loadEntries();
if (editIndex !== null && !vR[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vS = composerDraft();
const vT = Object.assign({ time: now(), text: vQ, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vU = editIndex !== null ? vR[editIndex] : null;
let vV = null;
if (editIndex !== null && vR[editIndex]) {
const vW = vR[editIndex];
const vX = (vW.text || "") !== (vQ || "") || (vW.photo || null) !== (currentPhoto || null) || (vW.video || null) !== (currentVideo || null) || (vW.pdf || null) !== (currentPdf || null) || (vW.audio || null) !== (currentAudio || null);
if (vX) {
vT.edited = true;
vR[editIndex] = vT;
vV = vU;
}
}
else {
vR.push(vT);
}
if (vR.includes(vT) && !!vQ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vT.ls = lsNameNow(textEndingOf(vQ));
if (!saveEntries(vR, () => { restoreDraft(vS); renderList(); }))
return false;
if (vR.includes(vT) && (vT.ls || vV))
keepTextFile(vT, vV);
clearComposer();
renderList(vR);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vY) {
editIndex = vY.editIndex;
messageBox.value = vY.text;
currentPhoto = vY.photo;
currentVideo = vY.video;
currentVideoThumb = vY.videoThumb;
currentPdf = vY.pdf;
currentPdfName = vY.pdfName;
currentAudio = vY.audio;
currentAudioMeta = vY.audioMeta;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
showAudioPreview(currentAudioMeta);
if (currentVideo) {
previewVideo.src = videoSrc(currentVideo);
previewVideoBox.style.display = "block";
}
else {
previewVideoBox.style.display = "none";
previewVideo.removeAttribute("src");
}
if (currentPhoto) {
previewImage.src = currentPhoto;
preview.style.display = "block";
}
else {
preview.style.display = "none";
previewImage.src = "";
}
updateState();
if (editIndex !== null)
openEditor(vY.text);
}
function clearComposer() {
editIndex = null;
messageBox.value = "";
currentPhoto = null;
currentVideo = null;
currentVideoThumb = null;
previewVideo.removeAttribute("poster");
currentPdf = null;
currentPdfName = "";
previewPdfBox.style.display = "none";
previewPdfName.textContent = "";
currentAudio = null;
currentAudioMeta = null;
showAudioPreview(null);
preview.style.display = "none";
previewImage.src = "";
previewVideoBox.style.display = "none";
previewVideo.removeAttribute("src");
updateState();
}
sendBtn.addEventListener("click", () => {
if (editIndex !== null)
return;
saveText();
});
updateState();
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vZ) => {
for (const v_ of vZ)
for (const v$ of v_)
lsNames.add(v$);
}).catch(() => { });
async function moveMediaToBlobs(wa) {
for (const wb of wa) {
if (typeof wb[1] !== "string" || !wb[1].startsWith("data:"))
continue;
wb[1] = dataUrlToBlob(wb[1]);
await LainDB.put(wb[0], wb[1]).catch(() => { });
}
let wc = [];
try {
wc = await LainDB.all("lm");
}
catch {
wc = [];
}
for (const [wd, we] of wc) {
if (!we || typeof we.data !== "string" || !we.data.startsWith("data:"))
continue;
await LainDB.put(wd, { mime: we.mime, data: dataUrlToBlob(we.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (wf) => {
if (wf) {
mediaOk = true;
await moveMediaToBlobs(wf);
for (const [wg, wh] of wf) {
if (wh instanceof Blob)
addMedia(wg, wh);
}
}
try {
await startPosts(wf);
}
catch {
postsBackend = "local";
}
renderList();
});
