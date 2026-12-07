const APP_VERSION = "0.1.227";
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
function userPostFooter(ba) {
const bb = [...ba].length;
const bc = Math.ceil(bb / 4);
const bd = document.createDocumentFragment();
const be = document.createElement("div");
be.className = "statRule";
const bf = document.createElement("div");
bf.className = "time userPostFooter";
bf.textContent = t("tokensText").replace("{t}", bc).replace("{c}", bb);
bd.append(be, bf);
return bd;
}
function safePdf(bg) {
if (typeof bg !== "string")
return "";
if (mediaInfo.has(bg))
return mimeOf(bg) === "application/pdf" ? bg : "";
return bg.startsWith("data:application/pdf;") ? bg : "";
}
const videoAddresses = new Map();
function videoSrc(bh) {
if (mediaInfo.has(bh))
return bh;
if (videoAddresses.has(bh))
return videoAddresses.get(bh);
const bi = atob(bh.slice(bh.indexOf(",") + 1));
const bj = new Uint8Array(bi.length);
for (let bk = 0; bk < bi.length; bk++)
bj[bk] = bi.charCodeAt(bk);
const bl = URL.createObjectURL(new Blob([bj], { type: bh.slice(5, bh.indexOf(";")) }));
videoAddresses.set(bh, bl);
return bl;
}
function withTimeout(bm, bn) {
return new Promise((bo, bp) => {
const bq = setTimeout(() => bp(new Error("timeout")), bn);
bm.then((br) => { clearTimeout(bq); bo(br); }, (bs) => { clearTimeout(bq); bp(bs); });
});
}
function videoFrame(bt) {
return new Promise((bu, bv) => {
const bw = document.createElement("video");
bw.muted = true;
bw.playsInline = true;
bw.preload = "auto";
bw.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bw);
let bx = null;
const by = (bz, bA) => { clearTimeout(bx); bw.remove(); bz(bA); };
bx = setTimeout(() => by(bv, new Error("timeout")), 8000);
let bB = false;
const bC = () => {
if (bB)
return;
bB = true;
bw.currentTime = 0.1;
};
bw.onloadedmetadata = bC;
bw.onloadeddata = bC;
bw.onseeked = () => {
try {
const bD = Math.min(1, 480 / Math.max(bw.videoWidth, bw.videoHeight, 1));
const bE = document.createElement("canvas");
bE.width = Math.max(1, Math.round(bw.videoWidth * bD));
bE.height = Math.max(1, Math.round(bw.videoHeight * bD));
bE.getContext("2d").drawImage(bw, 0, 0, bE.width, bE.height);
by(bu, bE.toDataURL("image/jpeg", 0.8));
}
catch (bF) {
by(bv, bF);
}
};
bw.onerror = () => by(bv, new Error("no video"));
bw.src = bt;
});
}
function videoThumbnail(bG) {
const bH = URL.createObjectURL(bG);
return videoFrame(bH).finally(() => URL.revokeObjectURL(bH));
}
function blankPicture(bI, bJ) {
return new Promise((bK) => {
const bL = document.createElement("canvas");
bL.width = bI;
bL.height = bJ;
const bM = bL.getContext("2d");
bM.fillStyle = "#000000";
bM.fillRect(0, 0, bI, bJ);
const bN = Math.round(bJ * 0.156), bO = Math.round(bJ * 0.044);
const bP = new Image();
bP.onload = () => { bM.drawImage(bP, bI - bN - bO, bO, bN, bN); bK(bL.toDataURL("image/jpeg", 0.85)); };
bP.onerror = () => bK(bL.toDataURL("image/jpeg", 0.85));
bP.src = "icon-180.png";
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
function posterFor(bQ) {
if (!posterCache.has(bQ))
posterCache.set(bQ, videoFrame(videoSrc(bQ)));
return posterCache.get(bQ);
}
function makePoster(bR) {
const bS = posterSource.get(bR);
if (!bS)
return;
posterFor(bS).catch(() => videoPlaceholder()).then((bT) => { bR.poster = bT; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bU, bV) => {
bU.forEach((bW) => {
if (!bW.isIntersecting)
return;
bV.unobserve(bW.target);
makePoster(bW.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bX, bY) {
if (!bY)
return;
posterSource.set(bX, bY);
if (posterObserver)
posterObserver.observe(bX);
else
makePoster(bX);
}
const lainPdfCache = new Map();
async function renderFirstPage(bZ) {
const b_ = await import("./lainpdf.mjs");
b_.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const b$ = await bytesOf(bZ);
const ca = await b_.getDocument({ data: b$ }).promise;
const cb = await ca.getPage(1);
const cc = cb.getViewport({ scale: 1 });
const ce = cb.getViewport({ scale: 900 / cc.width });
const cf = document.createElement("canvas");
cf.width = Math.round(ce.width);
cf.height = Math.round(ce.height);
await cb.render({ canvasContext: cf.getContext("2d"), viewport: ce }).promise;
if (typeof ca.destroy === "function")
ca.destroy();
return cf.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(cg) {
const ch = safePdf(cg.pdf);
const ci = document.createElement("img");
ci.alt = t("firstPdfPage");
ci.className = "postImage";
if (lainPdfCache.has(ch)) {
ci.src = lainPdfCache.get(ch);
}
else {
renderFirstPage(ch).then((cj) => {
lainPdfCache.set(ch, cj);
ci.src = cj;
}).catch(() => {
ci.style.display = "none";
});
}
return ci;
}
function openPdfData(ck) {
try {
if (mediaInfo.has(ck)) {
if (!window.open(ck, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cl = Uint8Array.from(atob(ck.slice(ck.indexOf(",") + 1)), (cm) => cm.charCodeAt(0));
const cn = URL.createObjectURL(new Blob([cl], { type: "application/pdf" }));
if (!window.open(cn, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cn), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(co) {
const cp = safePdf(co.pdf);
if (!cp)
return null;
const cq = document.createElement("a");
cq.href = "#";
cq.textContent = t("openPdf") + (co.pdfName ? ": " + co.pdfName : "");
cq.className = "postLink";
cq.addEventListener("click", (cr) => {
cr.preventDefault();
openPdfData(cp);
});
return cq;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cs) {
return cs.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cs.name);
}
function bytesToDataUrl(ct, cu) {
let cv = "";
for (let cw = 0; cw < ct.length; cw += 0x8000)
cv += String.fromCharCode.apply(null, ct.subarray(cw, cw + 0x8000));
return "data:" + cu + ";base64," + btoa(cv);
}
function id3Text(cx) {
const cy = cx[0];
const cz = cy === 1 ? "utf-16" : cy === 2 ? "utf-16be" : cy === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cz).decode(cx.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cA) {
const cB = cA[0];
const cC = cA.indexOf(0, 1);
if (cC < 0)
return null;
let cD = cC + 2;
if (cB === 1 || cB === 2) {
while (cD + 1 < cA.length && (cA[cD] !== 0 || cA[cD + 1] !== 0))
cD += 2;
cD += 2;
}
else {
while (cD < cA.length && cA[cD] !== 0)
cD++;
cD += 1;
}
const cE = cA.subarray(cD);
const cF = cE[0] === 0xFF && cE[1] === 0xD8 ? "image/jpeg" : cE[0] === 0x89 && cE[1] === 0x50 ? "image/png" : "";
return cF ? { mime: cF, bytes: cE } : null;
}
function readId3(cG) {
const cH = new Uint8Array(cG);
const cI = {};
if (cH.length < 10 || cH[0] !== 0x49 || cH[1] !== 0x44 || cH[2] !== 0x33)
return cI;
const cJ = cH[3];
if (cJ !== 3 && cJ !== 4)
return cI;
const cK = (cL) => (cH[cL] << 21) | (cH[cL + 1] << 14) | (cH[cL + 2] << 7) | cH[cL + 3];
const cM = (cN) => ((cH[cN] << 24) >>> 0) + (cH[cN + 1] << 16) + (cH[cN + 2] << 8) + cH[cN + 3];
const cO = cJ === 4 ? cK : cM;
const cP = Math.min(cH.length, 10 + cK(6));
let cQ = 10;
if (cH[5] & 0x40)
cQ += cJ === 4 ? cK(10) : 4 + cM(10);
while (cQ + 10 <= cP && cH[cQ] !== 0) {
const cR = String.fromCharCode(cH[cQ], cH[cQ + 1], cH[cQ + 2], cH[cQ + 3]);
const cS = cO(cQ + 4);
const cT = cH[cQ + 9];
const cU = cJ === 4 ? cT & 0x0C : cT & 0xC0;
const cV = cQ + 10;
const cW = cH.subarray(cV, Math.min(cP, cV + cS));
if (!cU && cW.length) {
if (cR === "TIT2")
cI.title = id3Text(cW);
else if (cR === "TPE1")
cI.artist = id3Text(cW);
else if (cR === "TALB")
cI.album = id3Text(cW);
else if (cR === "TYER" || cR === "TDRC")
cI.year = id3Text(cW).slice(0, 4);
else if (cR === "APIC" && !cI.cover)
cI.cover = id3Picture(cW);
}
cQ = cV + cS;
}
return cI;
}
function audioLength(cX) {
return new Promise((cY) => {
const cZ = URL.createObjectURL(cX);
const c_ = new Audio();
const c$ = (da) => { URL.revokeObjectURL(cZ); cY(da); };
c_.preload = "metadata";
c_.onloadedmetadata = () => c$(isFinite(c_.duration) ? c_.duration : 0);
c_.onerror = () => c$(0);
setTimeout(() => c$(0), 5000);
c_.src = cZ;
});
}
function durationText(dc) {
if (!dc || !isFinite(dc))
return "";
return Math.floor(dc / 60) + ":" + String(Math.floor(dc % 60)).padStart(2, "0");
}
function audioFieldsOf(dd, df) {
if (!dd || !df)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dd, audioName: df.name, audioTitle: df.title, audioArtist: df.artist, audioAlbum: df.album, audioYear: df.year, audioDuration: df.duration, audioCover: df.cover };
}
function showAudioPreview(dg) {
previewAudioName.textContent = dg ? [dg.title, dg.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dg ? "block" : "none";
previewAudioCover.hidden = !dg;
if (!dg) {
previewAudioCover.removeAttribute("src");
return;
}
if (dg.cover)
previewAudioCover.src = dg.cover;
else
audioPlaceholder().then((dh) => { if (currentAudioMeta === dg)
previewAudioCover.src = dh; });
}
async function attachSound(di) {
if (di.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dj = await di.arrayBuffer();
const dk = readId3(dj);
const dl = di.name.includes(".") ? di.name.split(".").pop().toLowerCase() : "";
const dm = bytesToDataUrl(new Uint8Array(dj), AUDIO_MIME[dl] || di.type || "audio/mpeg");
const dn = dk.cover ? await scaleTo(bytesToDataUrl(dk.cover.bytes, dk.cover.mime), 480).catch(() => null) : null;
const dp = await audioLength(di);
currentAudio = dm;
currentAudioMeta = {
name: di.name,
title: dk.title || di.name.replace(/\.[^.]+$/, ""),
artist: dk.artist || "",
album: dk.album || "",
year: dk.year || "",
duration: dp,
cover: dn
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
function audioCardFor(dq) {
const dr = safeMedia(dq.audio, "audio");
if (!dr)
return null;
const ds = document.createElement("div");
ds.className = "audioCard";
const du = document.createElement("div");
du.className = "audioCover";
const dv = safeMedia(dq.audioCover, "image");
if (dv) {
const dw = document.createElement("img");
dw.alt = t("coverOf") + (dq.audioTitle || t("thisTrack"));
dw.src = dv;
du.appendChild(dw);
}
else {
const dz = document.createElement("img");
dz.alt = t("coverOf") + (dq.audioTitle || t("thisTrack"));
audioPlaceholder().then((dA) => { dz.src = dA; });
du.appendChild(dz);
}
const dB = document.createElement("button");
dB.type = "button";
dB.className = "send-btn audioPlay";
showAudioState(dB, false);
dB.addEventListener("click", (dC) => {
dC.stopPropagation();
toggleTrack(dr, dB);
});
du.appendChild(dB);
const dD = document.createElement("div");
dD.className = "audioMeta";
const dE = [dq.audioArtist, dq.audioAlbum, dq.audioYear].filter(Boolean).join(", ");
[[dq.audioTitle || dq.audioName || t("music"), "audioTitle"], [dE, "audioArtist"], [durationText(dq.audioDuration), "audioInfo"]].forEach(([dF, dG]) => {
if (!dF)
return;
const dH = document.createElement("div");
dH.className = dG;
dH.textContent = dF;
dD.appendChild(dH);
});
ds.append(du, dD);
return ds;
}
let currentTrack = null;
function showAudioState(dI, dJ) {
dI.innerHTML = dJ ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dI.setAttribute("aria-label", dJ ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dK, dL) {
if (!currentTrack || currentTrack.button !== dL) {
stopAudioTrack();
const dM = new Audio(videoSrc(dK));
dM.addEventListener("ended", () => showAudioState(dL, false));
currentTrack = { audio: dM, button: dL };
}
const dN = currentTrack.audio;
if (dN.paused) {
dN.play().then(() => showAudioState(dL, true)).catch(() => showAudioState(dL, false));
}
else {
dN.pause();
showAudioState(dL, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dO, dP, dQ) {
const dR = document.createElement("div");
dR.className = "swipeWrap";
const dS = document.createElement("button");
dS.className = "trash-btn";
dS.setAttribute("aria-label", t("deletePost"));
dS.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dS.addEventListener("click", (dT) => { dT.stopPropagation(); dP(); });
dO.classList.add("swipeCard");
dR.appendChild(dS);
dR.appendChild(dO);
let dU = false, dV = 0, dW = 0, dX = 0, dY = false, dZ = 0, d_ = false;
const d$ = (ea, eb) => {
dO.style.transition = eb ? "transform 0.2s ease" : "none";
dO.style.transform = "translateX(" + ea + "px)";
dZ = ea;
};
dO.addEventListener("pointerdown", (ec) => {
dV = ec.clientX;
dW = ec.clientY;
dX = dZ;
dY = false;
d_ = true;
});
dO.addEventListener("pointermove", (ed) => {
if (!d_)
return;
const ee = ed.clientX - dV;
const ef = ed.clientY - dW;
if (!dY) {
if (Math.abs(ef) > 8 && Math.abs(ef) >= Math.abs(ee)) {
d_ = false;
return;
}
if (Math.abs(ee) > 8) {
dY = true;
dO.setPointerCapture(ed.pointerId);
}
}
if (dY)
d$(Math.max(-SWIPE_REVEAL, Math.min(0, dX + ee)), false);
});
const eg = () => {
d_ = false;
if (!dY)
return;
dU = dZ < -SWIPE_REVEAL / 2;
d$(dU ? -SWIPE_REVEAL : 0, true);
};
dO.addEventListener("pointerup", eg);
dO.addEventListener("pointercancel", eg);
dO.addEventListener("click", (eh) => {
if (dY) {
eh.stopPropagation();
dY = false;
return;
}
if (dU) {
eh.stopPropagation();
dU = false;
d$(0, true);
return;
}
if (eh.target.closest && eh.target.closest("video"))
return;
dQ();
});
return dR;
}
function addInlineLainScript(ei, ej) {
const ek = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let eo = 0;
let ep;
while ((ep = ek.exec(ej))) {
const eq = ep[0];
if (/^[@#]/.test(eq) && /[\p{L}\p{N}_.&\/]/u.test(ep.index > 0 ? ej.charAt(ep.index - 1) : ""))
continue;
if (ep.index > eo)
ei.appendChild(document.createTextNode(ej.slice(eo, ep.index)));
let er;
if (eq.startsWith("||")) {
er = document.createElement("span");
er.className = "spoiler";
er.textContent = eq.slice(2, -2);
er.addEventListener("click", (et) => {
et.stopPropagation();
er.classList.toggle("revealed");
});
}
else if (eq.startsWith("**")) {
er = document.createElement("strong");
er.textContent = eq.slice(2, -2);
}
else if (eq.startsWith("~~")) {
er = document.createElement("s");
er.textContent = eq.slice(2, -2);
}
else if (eq.startsWith("{{")) {
er = document.createElement("code");
er.textContent = eq.slice(2, -2);
}
else if (eq.startsWith("[")) {
const eu = eq.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
er = document.createElement("a");
er.href = eu[2];
er.target = "_blank";
er.rel = "noopener noreferrer";
er.textContent = eu[1];
er.addEventListener("click", (ew) => ew.stopPropagation());
}
else if (eq.startsWith("@") || eq.startsWith("#")) {
er = document.createElement("a");
er.href = "#";
er.className = eq.startsWith("@") ? "mention" : "hashtag";
er.textContent = eq;
er.addEventListener("click", (ex) => {
ex.preventDefault();
ex.stopPropagation();
openTagPage(eq[0], eq.slice(1));
});
}
else {
er = document.createElement("em");
er.textContent = eq.slice(1, -1);
}
ei.appendChild(er);
eo = ep.index + eq.length;
}
if (eo < ej.length)
ei.appendChild(document.createTextNode(ej.slice(eo)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(ey) {
const ez = CAPSULE_RE.exec(ey || "");
if (!ez)
return null;
const eA = +ez[2], eB = +ez[3];
const eC = new Date(+ez[1], eA - 1, eB, ez[4] ? +ez[4] : 0, ez[5] ? +ez[5] : 0);
if (eC.getMonth() !== eA - 1 || eC.getDate() !== eB)
return null;
return { opens: eC, hasTime: !!ez[4], body: ey.slice(ez[0].length) };
}
function capsuleLocked(eD) {
const eE = capsuleOf(eD);
return !!eE && (Date.now() < eE.opens.getTime() || isSealed(eD));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eF, eG) => {
const eH = indexedDB.open("wiredKeys", 1);
eH.onupgradeneeded = () => eH.result.createObjectStore("keys");
eH.onsuccess = () => eF(eH.result);
eH.onerror = () => eG(eH.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eI = await openKeyDb();
const eJ = await new Promise((eK, eL) => {
const eM = eI.transaction("keys").objectStore("keys").get("capsule");
eM.onsuccess = () => eK(eM.result);
eM.onerror = () => eL(eM.error);
});
if (eJ)
return eJ;
const eN = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eO, eP) => {
const eQ = eI.transaction("keys", "readwrite");
eQ.objectStore("keys").put(eN, "capsule");
eQ.oncomplete = () => eO();
eQ.onerror = () => eP(eQ.error);
});
return eN;
})().catch((eR) => { capsuleKeyPromise = null; throw eR; });
}
return capsuleKeyPromise;
}
function bytesToB64(eS) {
let eT = "";
for (const eU of eS)
eT += String.fromCharCode(eU);
return btoa(eT);
}
function b64ToBytes(eV) {
return Uint8Array.from(atob(eV), (eW) => eW.charCodeAt(0));
}
function isSealed(eX) {
const eY = CAPSULE_RE.exec(eX || "");
return !!eY && eY[0].endsWith("\n") && eX.slice(eY[0].length).startsWith(SEAL_MARK);
}
async function sealText(eZ) {
const e_ = CAPSULE_RE.exec(eZ || "");
if (!e_ || !e_[0].endsWith("\n") || isSealed(eZ))
return eZ;
const e$ = e_[0].slice(0, -1);
const fa = await capsuleKey();
const fb = crypto.getRandomValues(new Uint8Array(12));
const fc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fb, additionalData: new TextEncoder().encode(e$), tagLength: 128 }, fa, new TextEncoder().encode(eZ.slice(e_[0].length))));
const fd = new Uint8Array(12 + fc.length);
fd.set(fb, 0);
fd.set(fc, 12);
return e$ + "\n" + SEAL_MARK + bytesToB64(fd);
}
async function openText(fe) {
if (!isSealed(fe))
return fe;
const ff = CAPSULE_RE.exec(fe);
const fg = ff[0].slice(0, -1);
try {
const fh = await capsuleKey();
const fi = b64ToBytes(fe.slice(ff[0].length + SEAL_MARK.length));
const fj = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fi.subarray(0, 12), additionalData: new TextEncoder().encode(fg), tagLength: 128 }, fh, fi.subarray(12));
return fg + "\n" + new TextDecoder().decode(fj);
}
catch {
return fe;
}
}
async function openPosts(fk) {
return Promise.all(fk.map(async (fl) => (fl.text ? Object.assign({}, fl, { text: await openText(fl.text) }) : fl)));
}
async function sealPosts(fm) {
try {
return await Promise.all(fm.map(async (fo) => (fo.text && capsuleOf(fo.text) ? Object.assign({}, fo, { text: await sealText(fo.text) }) : fo)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fp) {
const fq = capsuleOf(fp);
return fq ? fq.body : (fp || "");
}
function tagsOf(fs, ft) {
const fu = ft === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fs.matchAll(fu)].map((fv) => fv[1].toLowerCase());
}
function openTagPage(fw, fx) {
const fy = fx.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fz) => fz.remove());
const fA = loadEntries().filter((fB) => fB.text && !capsuleLocked(fB.text) && tagsOf(visibleText(fB.text), fw).includes(fy)).reverse();
const fC = document.createElement("div");
fC.className = "mentionPage";
const fD = document.createElement("div");
fD.className = "scriptFileTitle";
fD.textContent = fw + fx + " \u00B7 " + fA.length + (fA.length === 1 ? t("postOne") : t("postMany"));
fC.appendChild(fD);
if (fA.length === 0) {
const fE = document.createElement("div");
fE.className = "scriptsEmpty";
fE.textContent = t("noPostsWith").replace("{x}", fw + fx);
fC.appendChild(fE);
}
for (const fF of fA) {
const fG = document.createElement("div");
fG.className = "mentionPost";
const fH = document.createElement("div");
fH.className = "time";
fH.textContent = timeOnScreen(fF.time) + (fF.edited ? " \u00B7 " + t("editedMark") : "");
const fI = document.createElement("div");
fI.className = "text";
renderLainScript(fI, visibleText(fF.text));
fG.append(fH, fI);
fC.appendChild(fG);
}
openFullPanel(fC);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fJ, fK, fL) {
const fM = document.createElement("span");
fM.className = fK;
fM.textContent = fL;
fJ.appendChild(fM);
}
function highlightCode(fN, fO) {
CODE_TOKEN.lastIndex = 0;
let fP;
while ((fP = CODE_TOKEN.exec(fO)) !== null) {
const fQ = fP[0];
const fR = fO.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fQ.startsWith("//") || fQ.startsWith("/*")) {
addSpan(fN, "token comment", fQ);
}
else if (fQ[0] === '"' || fQ[0] === "'") {
const fS = fQ.split(/(\\.)/);
fS.forEach(fT => {
if (!fT)
return;
addSpan(fN, fT.startsWith("\\") ? "token regex" : "token string", fT);
});
}
else if (fQ[0] === "#" || /^[ \t]+#/.test(fQ)) {
const fU = fQ.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fN, "token keyword", fU[1]);
fU[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fV => {
if (!fV)
return;
addSpan(fN, /^[<"]/.test(fV) ? "token string" : "", fV);
});
}
else if (/^\d/.test(fQ)) {
addSpan(fN, "token number", fQ);
}
else if (/^[A-Za-z_]/.test(fQ)) {
if (CODE_KEYWORDS.has(fQ))
addSpan(fN, "token keyword", fQ);
else if (fR && fR[1] === "(")
addSpan(fN, "token function", fQ);
else
fN.appendChild(document.createTextNode(fQ));
}
else {
fN.appendChild(document.createTextNode(fQ));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fW, fX) {
const fY = document.createElement("div");
fY.className = "md-codeBox";
const fZ = document.createElement("div");
fZ.className = "md-codeHead";
const f_ = document.createElement("span");
f_.textContent = t("codeWord");
const f$ = document.createElement("span");
f$.className = "md-codeTools";
const ga = document.createElement("button");
ga.type = "button";
ga.setAttribute("aria-label", t("copyCode"));
ga.innerHTML = CODE_ICON_COPY;
const gb = document.createElement("button");
gb.type = "button";
gb.setAttribute("aria-label", t("showCodeFull"));
gb.innerHTML = CODE_ICON_FULL;
f$.append(ga, gb);
fZ.append(f_, f$);
fY.append(fZ, fW);
ga.addEventListener("click", async (gc) => {
gc.stopPropagation();
try {
await navigator.clipboard.writeText(fX.textContent);
f_.textContent = t("copied");
setTimeout(() => { f_.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gb.addEventListener("click", (gd) => {
gd.stopPropagation();
openCodeFull(fX);
});
return fY;
}
function openCodeFull(ge) {
const gf = document.createElement("div");
gf.className = "md-codeBox";
const gg = document.createElement("div");
gg.className = "md-codeHead";
const gh = document.createElement("span");
gh.textContent = t("codeWord");
const gi = document.createElement("span");
gi.className = "md-codeTools";
const gj = document.createElement("button");
gj.type = "button";
gj.setAttribute("aria-label", t("copyCode"));
gj.innerHTML = CODE_ICON_COPY;
gj.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(ge.textContent);
gh.textContent = t("copied");
setTimeout(() => { gh.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gi.appendChild(gj);
gg.append(gh, gi);
const gk = document.createElement("pre");
gk.className = "md-code language-arm codeFullText";
gk.appendChild(ge.cloneNode(true));
gf.append(gg, gk);
openFullPanel(gf);
}
function openFullPanel(gl) {
const gm = document.createElement("div");
gm.className = "codeFull";
const gn = document.createElement("button");
gn.type = "button";
gn.className = "plus-btn";
gn.setAttribute("aria-label", t("close"));
gn.innerHTML = CODE_ICON_BACK;
gm.append(gn, gl);
gn.addEventListener("click", (go) => { go.stopPropagation(); gm.remove(); });
document.body.appendChild(gm);
}
function pngBlobOf(gp) {
return new Promise((gq, gr) => {
const gs = new Image();
gs.onload = () => {
const gt = document.createElement("canvas");
gt.width = gs.naturalWidth;
gt.height = gs.naturalHeight;
gt.getContext("2d").drawImage(gs, 0, 0);
gt.toBlob((gu) => (gu ? gq(gu) : gr(new Error("no image"))), "image/png");
};
gs.onerror = gr;
gs.src = gp;
});
}
async function shareVideo(gv) {
const gw = await (await fetch(gv)).blob();
const gx = new File([gw], "wired-video.mp4", { type: gw.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gx] })) {
await navigator.share({ files: [gx], title: "Wired video" });
}
}
async function shareOrDownload(gy) {
if (navigator.canShare && navigator.canShare({ files: [gy] })) {
try {
await navigator.share({ files: [gy], title: gy.name });
return;
}
catch (gz) {
if (gz && gz.name === "AbortError")
return;
}
}
const gA = URL.createObjectURL(gy);
const gB = document.createElement("a");
gB.href = gA;
gB.download = gy.name;
document.body.appendChild(gB);
gB.click();
gB.remove();
setTimeout(() => URL.revokeObjectURL(gA), 1000);
}
async function downloadTextFile(gC) {
try {
let gD = gC.ls || null;
let gE = gD ? await LainDB.get(gD, "scripts") : undefined;
if (typeof gE === "string") {
gE = await openText(gE);
if (isSealed(gE))
return;
}
else {
gD = lsNameNow();
gE = gC.text;
await LainDB.put(gD, await sealText(gE), "scripts");
const gF = loadEntries();
const gG = gF.findIndex((gH) => gH.time === gC.time && gH.text === gC.text && !gH.photo && !gH.video && !gH.pdf);
if (gG >= 0) {
gF[gG].ls = gD;
saveEntries(gF);
}
}
await shareOrDownload(new File([gE], gD, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gI) {
const gJ = safeMedia(gI.photo, "image");
if (gJ)
return { src: gJ, name: "picture" + extOf(gJ, ".jpg"), label: "picture" };
const gK = safeMedia(gI.video, "video");
if (gK)
return { src: gK, name: "video" + extOf(gK, ".mp4"), label: "video" };
const gL = safePdf(gI.pdf);
if (gL)
return { src: gL, name: gI.pdfName || "document.pdf", label: "PDF" };
const gM = safeMedia(gI.audio, "audio");
if (gM)
return { src: gM, name: gI.audioName || "music" + extOf(gM, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gN, gO) {
const gP = mediaInfo.has(gN) ? mediaInfo.get(gN).blob : dataUrlToBlob(gN);
return new File([gP], gO, { type: mimeOf(gN) });
}
function sharePost(gQ) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gR = {};
if (gQ.text)
gR.text = gQ.text;
const gS = postMediaFile(gQ);
if (gS) {
let gT = null;
try {
gT = fileOfMedia(gS.src, gS.name);
}
catch {
gT = null;
}
if (gT && navigator.canShare && navigator.canShare({ files: [gT] }))
gR.files = [gT];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gR.text && !gR.files)
return;
try {
navigator.share(gR).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gU, gV) {
let gW;
try {
gW = fileOfMedia(gU, gV);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gW).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gX) {
const gY = document.createDocumentFragment();
const gZ = safeMedia(gX.photo, "image");
const g_ = safeMedia(gX.video, "video");
const g$ = safePdf(gX.pdf);
const ha = safeMedia(gX.audio, "audio");
const hb = document.createElement("div");
hb.className = "userPostHeader";
const hc = timeOnScreen(gX.time) + (gX.edited ? " \u00B7 " + t("editedMark") : "");
const hd = document.createElement("span");
hd.className = "time";
hd.textContent = hc;
hb.appendChild(hd);
if (gX.text || gZ || g_ || g$ || ha) {
const he = document.createElement("span");
he.className = "md-codeTools";
const hf = document.createElement("button");
hf.type = "button";
hf.setAttribute("aria-label", gX.text ? t("copyPost") : gZ ? t("copyPicture") : g_ ? t("shareVideo") : ha ? t("shareMusic") : t("sharePdf"));
hf.innerHTML = CODE_ICON_COPY;
const hg = document.createElement("button");
hg.type = "button";
hg.setAttribute("aria-label", t("showPostFull"));
hg.innerHTML = CODE_ICON_FULL;
const hh = document.createElement("button");
hh.type = "button";
hh.setAttribute("aria-label", t("sharePost"));
hh.innerHTML = CODE_ICON_SHARE;
hh.addEventListener("click", (hi) => {
hi.stopPropagation();
sharePost(gX);
});
let hj = null;
const hk = postMediaFile(gX);
if (hk || gX.text) {
hj = document.createElement("button");
hj.type = "button";
hj.setAttribute("aria-label", hk ? t("downloadWord") + hk.label : t("downloadText"));
hj.innerHTML = CODE_ICON_DOWNLOAD;
hj.addEventListener("click", (hl) => {
hl.stopPropagation();
if (hk)
downloadMediaFile(hk.src, hk.name);
else
downloadTextFile(gX);
});
}
const hn = () => {
hd.textContent = t("copied");
setTimeout(() => { hd.textContent = hc; }, 1500);
};
hf.addEventListener("click", async (ho) => {
ho.stopPropagation();
try {
if (gX.text) {
await navigator.clipboard.writeText(gX.text);
hn();
}
else if (gZ) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gZ) })]);
hn();
}
else if (g_) {
await shareVideo(videoSrc(g_));
}
else if (g$) {
const hp = await (await fetch(g$)).blob();
await shareOrDownload(new File([hp], gX.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (ha) {
const hq = await (await fetch(ha)).blob();
await shareOrDownload(new File([hq], gX.audioName || "sound.mp3", { type: hq.type || "audio/mpeg" }));
}
}
catch { }
});
hg.addEventListener("click", (hr) => {
hr.stopPropagation();
if (ha) {
const hs = document.createElement("div");
hs.className = "codeFullStack";
hs.appendChild(audioCardFor(gX));
if (gX.text) {
const ht = document.createElement("div");
ht.className = "text";
renderLainScript(ht, visibleText(gX.text));
hs.appendChild(ht);
}
openFullPanel(hs);
return;
}
if (g_ || gZ) {
const hu = document.createElement("div");
hu.className = "codeFullStack";
if (g_) {
const hv = document.createElement("video");
hv.className = "codeFullMedia";
hv.controls = true;
hv.playsInline = true;
hv.src = videoSrc(g_);
hu.appendChild(hv);
}
else {
const hw = document.createElement("img");
hw.className = "codeFullMedia";
hw.alt = t("photoInPost");
hw.src = gZ;
hu.appendChild(hw);
}
if (gX.text) {
const hx = document.createElement("div");
hx.className = "text";
renderLainScript(hx, visibleText(gX.text));
hu.appendChild(hx);
}
openFullPanel(hu);
}
else if (gX.text) {
const hy = document.createElement("div");
hy.className = "text";
renderLainScript(hy, visibleText(gX.text));
openFullPanel(hy);
}
else if (g$) {
openPdfData(g$);
}
});
const hz = mailHeaderButton(visibleText(gX.text));
const hA = blogHeaderButton(visibleText(gX.text));
he.append(hh, hf, ...(hj ? [hj] : []), ...(hz ? [hz] : []), ...(hA ? [hA] : []), hg);
hb.appendChild(he);
}
const hB = document.createElement("div");
hB.className = "statRule headRule";
gY.append(hb, hB);
return gY;
}
function renderLainScript(hC, hD) {
const hE = hD.split("\n");
for (let hF = 0; hF < hE.length; hF++) {
const hG = hE[hF];
if (hG.trim() === "{{") {
const hH = hE.findIndex((hI, hJ) => hJ > hF && hI.trim() === "}}");
if (hH > hF) {
const hK = document.createElement("pre");
hK.className = "md-code language-arm";
const hL = document.createElement("code");
highlightCode(hL, hE.slice(hF + 1, hH).join("\n"));
hK.appendChild(hL);
hC.appendChild(codeBox(hK, hL));
hF = hH;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hG)) {
hC.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hM = document.createElement("div");
hM.className = "md-line";
let hN = hG;
let hO;
if ((hO = /^(#{1,4})\s+(.*)$/.exec(hG))) {
hM.classList.add("md-heading", "md-h" + hO[1].length);
hN = hO[2];
}
else if ((hO = /^((?:>\s?)+)(.*)$/.exec(hG))) {
const hP = Math.min(4, (hO[1].match(/>/g) || []).length);
hM.classList.add("md-quote", "md-quote-" + hP);
hN = hO[2];
}
else {
const hQ = /^([ \t]*)(.*)$/.exec(hG);
const hR = Math.min(4, Math.floor(hQ[1].replace(/\t/g, "  ").length / 2));
if (hR > 0)
hM.classList.add("md-indent-" + hR);
hN = hQ[2];
if ((hO = /^[-*+]\s+(.*)$/.exec(hN))) {
hN = "\u2022 " + hO[1];
hM.classList.add("md-item");
}
}
addInlineLainScript(hM, hN);
hC.appendChild(hM);
}
}
function mailOf(hS) {
const hT = (hS || "").replace(/\r/g, "").split("\n");
const hU = /^\s*[-\u2014]{2,}\s*$/;
if (hT.length < 4 || !hU.test(hT[0]))
return null;
const hV = {};
let hW = 1;
for (; hW < hT.length && !hU.test(hT[hW]); hW++) {
const hX = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hT[hW]);
if (!hX)
return null;
hV[hX[1].toLowerCase()] = hX[2];
}
if (hW >= hT.length)
return null;
const hY = hV.to || "";
const hZ = hV.subject || "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hY) || !hZ)
return null;
const h_ = hT.slice(hW + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: hY, subject: hZ, body: h_ };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(h$) {
return "mailto:" + encodeURIComponent(h$.to) + "?subject=" + encodeURIComponent(h$.subject) + "&body=" + encodeURIComponent(h$.body);
}
function mailHeaderButton(ia) {
const ib = mailOf(ia);
if (!ib || mailLinkOf(ib).length > MAIL_LIMIT)
return null;
const ic = document.createElement("button");
ic.type = "button";
ic.className = "mailHeaderBtn";
ic.setAttribute("aria-label", t("sendMail"));
ic.innerHTML = MAIL_ICON;
ic.addEventListener("click", (ie) => {
ie.stopPropagation();
window.location.href = mailLinkOf(ib);
});
return ic;
}
function mailWarningFor(ig) {
const ih = mailOf(ig);
if (!ih || mailLinkOf(ih).length <= MAIL_LIMIT)
return null;
const ii = document.createElement("div");
ii.className = "mailWarning";
ii.textContent = t("mailTooLong");
return ii;
}
function webOnlyOf(ij) {
return /^https:\/\/[^\s<>"']+$/.test(String(ij || "").trim());
}
function textEndingOf(ik) {
return mailOf(ik) ? ".lmail" : webOnlyOf(ik) ? ".lweb" : blogOf(ik) ? ".lblog" : ".ltext";
}
function blogOf(il) {
const im = (il || "").replace(/\r/g, "").split("\n");
const io = /^\s*[-\u2014]{2,}\s*$/;
if (im.length < 5 || !io.test(im[0]))
return null;
const ip = {};
let iq = 1;
for (; iq < im.length && !io.test(im[iq]); iq++) {
const ir = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(im[iq]);
if (!ir)
return null;
ip[ir[1].toLowerCase()] = ir[2];
}
if (iq >= im.length)
return null;
const is = ip.author || "";
const iu = ip.title || "";
const iw = ip.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(is) || !iu || !/^\d{4}-\d{2}-\d{2}$/.test(iw))
return null;
const ix = im.slice(iq + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: is, title: iu, date: iw, body: ix };
}
function blogHeadFor(iy) {
const iz = document.createElement("div");
iz.className = "blogHead";
const iA = document.createElement("div");
iA.className = "blogTitle";
iA.textContent = iy.title;
const iB = document.createElement("div");
iB.className = "blogMeta";
const iC = document.createElement("a");
iC.href = "#";
iC.className = "mention";
iC.textContent = iy.author;
iC.addEventListener("click", (iD) => {
iD.preventDefault();
iD.stopPropagation();
openTagPage("@", iy.author.slice(1));
});
const iE = document.createElement("span");
iE.textContent = " \u00B7 " + iy.date;
iB.append(iC, iE);
iz.append(iA, iB);
return iz;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1-1 4 1-4z"/></svg>';
function blogHeaderButton(iF) {
if (!blogOf(iF))
return null;
const iG = document.createElement("button");
iG.type = "button";
iG.className = "blogHeaderBtn";
iG.setAttribute("aria-label", t("blogPost"));
iG.innerHTML = BLOG_ICON;
return iG;
}
function linkPreviewFor(iH) {
const iI = /https:\/\/[^\s<>"']+/.exec(iH || "");
if (!iI)
return null;
const iJ = iI[0].replace(/[.,;:!?)]+$/, "");
let iK = "";
try {
iK = new URL(iJ).hostname;
}
catch (iL) {
return null;
}
if (!iK)
return null;
const iM = document.createElement("div");
iM.className = "linkPreview";
const iN = document.createElement("a");
iN.className = "linkPreviewPic";
iN.href = iJ;
iN.target = "_blank";
iN.rel = "noopener noreferrer";
iN.setAttribute("aria-label", t("openLink"));
const iO = document.createElement("img");
iO.src = "link-default.png";
iO.alt = "";
iO.width = 1200;
iO.height = 630;
iO.loading = "lazy";
iN.appendChild(iO);
const iP = document.createElement("a");
iP.className = "linkPreviewDomain";
iP.href = iJ;
iP.target = "_blank";
iP.rel = "noopener noreferrer";
iP.textContent = iK;
iM.append(iN, iP);
return iM;
}
function renderList(iQ) {
stopAudioTrack();
const iR = iQ || loadEntries();
nextCapsuleAt = Math.min(...iR.map((iS) => { const iT = capsuleOf(iS.text); return iT && Date.now() < iT.opens.getTime() ? iT.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iR.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iU = document.createDocumentFragment();
iR.map((iV, iW) => ({ e: iV, i: iW })).forEach(({ e: iX, i: iY }) => {
const iZ = document.createElement("div");
iZ.className = "entry";
const i_ = capsuleOf(iX.text);
if (i_ && capsuleLocked(iX.text)) {
const i$ = isSealed(iX.text);
iZ.classList.add("locked");
iZ.appendChild(userPostHeader({ time: iX.time, edited: iX.edited }));
const ja = document.createElement("div");
ja.className = "capsuleNote";
ja.textContent = i$ && Date.now() >= i_.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(i_.opens);
iZ.appendChild(ja);
iU.appendChild(makeSwipeable(iZ, () => deleteEntry(iY), () => { if (!i$)
editEntry(iY); }));
return;
}
iZ.appendChild(userPostHeader(Object.assign({}, iX, { text: visibleText(iX.text) })));
if (safeMedia(iX.photo, "image")) {
const jb = document.createElement("img");
jb.src = safeMedia(iX.photo, "image");
jb.alt = t("photoInPost");
jb.className = "postMedia";
iZ.classList.add("hasMedia");
iZ.appendChild(jb);
}
if (safeMedia(iX.video, "video")) {
const jc = document.createElement("video");
jc.src = videoSrc(safeMedia(iX.video, "video"));
jc.controls = true;
jc.preload = "metadata";
if (safeMedia(iX.videoThumb, "image"))
jc.poster = safeMedia(iX.videoThumb, "image");
else
queuePoster(jc, safeMedia(iX.video, "video"));
jc.playsInline = true;
jc.className = "postVideo postMedia";
iZ.classList.add("hasMedia");
iZ.appendChild(jc);
}
const jd = pdfLinkFor(iX);
if (jd) {
iZ.appendChild(pdfPreviewFor(iX));
iZ.appendChild(jd);
}
const je = audioCardFor(iX);
if (je)
iZ.appendChild(je);
const jf = visibleText(iX.text);
if (!safeMedia(iX.photo, "image") && !safeMedia(iX.video, "video")) {
const jg = linkPreviewFor(jf);
if (jg)
iZ.appendChild(jg);
}
if (jf) {
const jh = blogOf(jf);
if (jh)
iZ.appendChild(blogHeadFor(jh));
const ji = document.createElement("div");
ji.className = "text";
renderLainScript(ji, jh ? jh.body : jf);
iZ.appendChild(ji);
const jj = mailWarningFor(jf);
if (jj)
iZ.appendChild(jj);
iZ.appendChild(userPostFooter(jf));
}
if (iX.emojis && iX.emojis.length) {
const jk = document.createElement("div");
jk.className = "emojis";
jk.textContent = iX.emojis.join(" ");
iZ.appendChild(jk);
}
iU.appendChild(makeSwipeable(iZ, () => deleteEntry(iY), () => editEntry(iY)));
});
postList.appendChild(iU);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(jl) {
editArea.value = jl;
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
function editEntry(jm) {
const jn = loadEntries()[jm];
if (!jn)
return;
editIndex = jm;
const jo = [jn.text || "", ...(jn.emojis || [])].filter(Boolean).join(" ");
currentPhoto = jn.photo || null;
currentVideo = jn.video || null;
currentVideoThumb = safeMedia(jn.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(jn.pdf) || null;
currentPdfName = jn.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(jn.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: jn.audioName || "", title: jn.audioTitle || "", artist: jn.audioArtist || "", album: jn.audioAlbum || "", year: jn.audioYear || "", duration: jn.audioDuration || 0, cover: safeMedia(jn.audioCover, "image") || null } : null;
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
openEditor(jo);
}
function deleteEntry(jp) {
const jq = loadEntries();
const jr = jq[jp];
jq.splice(jp, 1);
const js = () => { if (jr && jr.ls)
LainDB.del(jr.ls, "scripts").catch(() => { }); };
saveEntries(jq, () => renderList(), js);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const jt = messageBox.scrollHeight;
const ju = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(jt, ju) + "px";
messageBox.style.overflowY = jt > ju ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jv = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jv;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jw) {
const jx = jw || new Date();
const jy = jx.toLocaleDateString("en-GB", { weekday: "short" });
const jz = jx.toLocaleDateString("en-GB", { month: "short" });
const jA = jx.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jy + " " + jx.getDate() + ". " + jz + " " + jx.getFullYear() + " @ " + jA;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jB) { return jB.charAt(0).toUpperCase() + jB.slice(1); }
function dateTextOnScreen(jC) {
if (isEnglish())
return now(jC);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jC);
}
function timeOnScreen(jD) {
const jE = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jD || "");
const jF = jE ? MONTHS_EN.indexOf(jE[2]) : -1;
if (!jE || jF < 0 || isEnglish())
return jD;
const jG = (+jE[4] % 12) + (jE[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jE[3], jF, +jE[1], jG, +jE[5]));
}
function monthOnScreen(jH) {
if (isEnglish())
return MONTH_NAMES[jH];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jH, 1)));
}
function dayOnScreen(jI, jJ, jK) {
if (isEnglish())
return jK + " " + MONTHS_EN[jJ - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jI, jJ - 1, jK));
}
function shrinkPhoto(jL) {
return new Promise((jM, jN) => {
const jO = URL.createObjectURL(jL);
const jP = new Image();
jP.onload = () => {
const jQ = 900;
const jR = Math.min(1, jQ / Math.max(jP.width, jP.height));
const jS = document.createElement("canvas");
jS.width = Math.round(jP.width * jR);
jS.height = Math.round(jP.height * jR);
const jT = jS.getContext("2d");
jT.fillStyle = "#ffffff";
jT.fillRect(0, 0, jS.width, jS.height);
jT.drawImage(jP, 0, 0, jS.width, jS.height);
URL.revokeObjectURL(jO);
jM(jS.toDataURL("image/jpeg", 0.8));
};
jP.onerror = () => { URL.revokeObjectURL(jO); jN(); };
jP.src = jO;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jU = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jU && !searchOnlyEdited)
return;
const jV = loadEntries().map((jW, jX) => ({ e: jW, i: jX })).filter(({ e: jY }) => {
if (searchOnlyEdited && !jY.edited)
return false;
if (capsuleLocked(jY.text))
return false;
if (!jU)
return true;
const jZ = jY.pdf ? " open pdf " + (jY.pdfName || "") : "";
const j_ = jY.audio ? " " + [jY.audioTitle, jY.audioArtist, jY.audioAlbum].filter(Boolean).join(" ") : "";
const j$ = ((jY.time || "") + " " + visibleText(jY.text) + " " + (jY.emojis || []).join(" ") + jZ + j_).toLowerCase();
return j$.includes(jU);
});
if (jV.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jV.forEach(({ e: ka, i: kb }) => {
const kc = document.createElement("div");
kc.className = "entry";
kc.appendChild(userPostHeader(Object.assign({}, ka, { text: visibleText(ka.text) })));
if (safeMedia(ka.photo, "image")) {
const kd = document.createElement("img");
kd.src = safeMedia(ka.photo, "image");
kd.alt = t("photoInPost");
kd.className = "postMedia";
kc.classList.add("hasMedia");
kc.appendChild(kd);
}
if (safeMedia(ka.video, "video")) {
const ke = document.createElement("video");
ke.src = videoSrc(safeMedia(ka.video, "video"));
ke.controls = true;
ke.preload = "metadata";
if (safeMedia(ka.videoThumb, "image"))
ke.poster = safeMedia(ka.videoThumb, "image");
else
queuePoster(ke, safeMedia(ka.video, "video"));
ke.playsInline = true;
ke.className = "postVideo postMedia";
kc.classList.add("hasMedia");
kc.appendChild(ke);
}
const kf = pdfLinkFor(ka);
if (kf) {
kc.appendChild(pdfPreviewFor(ka));
kc.appendChild(kf);
}
const kg = audioCardFor(ka);
if (kg)
kc.appendChild(kg);
const kh = visibleText(ka.text);
if (!safeMedia(ka.photo, "image") && !safeMedia(ka.video, "video")) {
const ki = linkPreviewFor(kh);
if (ki)
kc.appendChild(ki);
}
if (kh) {
const kj = blogOf(kh);
if (kj)
kc.appendChild(blogHeadFor(kj));
const kk = document.createElement("div");
kk.className = "text";
renderLainScript(kk, kj ? kj.body : kh);
kc.appendChild(kk);
const kl = mailWarningFor(kh);
if (kl)
kc.appendChild(kl);
kc.appendChild(userPostFooter(kh));
}
if (ka.emojis && ka.emojis.length) {
const km = document.createElement("div");
km.className = "emojis";
km.textContent = ka.emojis.join(" ");
kc.appendChild(km);
}
searchList.appendChild(makeSwipeable(kc, () => { deleteEntry(kb); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(kb); }));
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
if (kR !== kQ.ls)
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
async function groupRows(pi) {
const pj = SCRIPT_GROUPS[pi];
let pk = [];
try {
pk = await LainDB.all(pj.store);
}
catch {
pk = [];
}
if (pj.ending)
pk = pk.filter(([pl]) => pl.endsWith(pj.ending));
const pm = new Set(loadEntries().filter((pn) => pn.ls && capsuleLocked(pn.text)).map((po) => po.ls));
pk = pk.filter(([pp]) => !pm.has(pp));
pk = await Promise.all(pk.map(async ([pq, pr]) => [pq, typeof pr === "string" ? await openText(pr) : pr]));
pk = pk.map(([ps, pu]) => [ps, pu && pu.data instanceof Blob ? { mime: pu.mime, data: lmAddress(ps, pu.data) } : pu]);
pk.sort((pv, pw) => (lsSortKey(pv[0]) < lsSortKey(pw[0]) ? 1 : -1));
const py = pj.fromPosts;
if (!py)
return pk;
const pz = [];
for (const pA of loadEntries().reverse()) {
if (capsuleLocked(pA.text))
continue;
const pB = pA.time || "";
if (py === "code") {
codeBlocksOf(pA.text).forEach((pC) => pz.push(["Code in post " + pB + ".lcode", pC]));
continue;
}
if (py === "picture" && safeMedia(pA.photo, "image"))
pz.push(["Picture in post " + pB + ".lpic", mediaValue(pA.photo, "image/jpeg")]);
if (py === "video" && safeMedia(pA.video, "video"))
pz.push(["Video in post " + pB + ".lvideo", Object.assign(mediaValue(pA.video, "video/mp4"), { thumb: pA.videoThumb || null })]);
if (py === "pdf" && safePdf(pA.pdf))
pz.push(["PDF in post " + pB + ".lpdf", mediaValue(pA.pdf, "application/pdf")]);
if (py === "music" && safeMedia(pA.audio, "audio"))
pz.push(["Music in post " + pB + ".lmusic", Object.assign(mediaValue(pA.audio, "audio/mpeg"), { thumb: pA.audioCover || null })]);
}
return [...pz, ...pk];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pD, pE) => {
pD.forEach((pF) => {
if (!pF.isIntersecting)
return;
pE.unobserve(pF.target);
pF.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pG, pH) {
return new Promise((pI, pJ) => {
const pK = new Image();
pK.onload = () => {
const pL = Math.min(1, pH / Math.max(pK.width, pK.height));
const pM = document.createElement("canvas");
pM.width = Math.max(1, Math.round(pK.width * pL));
pM.height = Math.max(1, Math.round(pK.height * pL));
pM.getContext("2d").drawImage(pK, 0, 0, pM.width, pM.height);
pI(pM.toDataURL("image/jpeg", 0.8));
};
pK.onerror = () => pJ(new Error("no picture"));
pK.src = pG;
});
}
function thumbOf(pN) {
if (!thumbCache.has(pN.data)) {
const pO = String(pN.mime || "");
let pP;
if (pO.startsWith("image/"))
pP = Promise.resolve(pN.data);
else if (pO.startsWith("video/"))
pP = pN.thumb ? Promise.resolve(pN.thumb) : posterFor(pN.data).catch(() => videoPlaceholder());
else if (pO.startsWith("audio/"))
pP = pN.thumb ? Promise.resolve(pN.thumb) : audioPlaceholder();
else
pP = lainPdfCache.has(pN.data) ? Promise.resolve(lainPdfCache.get(pN.data)) : renderFirstPage(pN.data).then((pQ) => { lainPdfCache.set(pN.data, pQ); return pQ; });
const pR = pP.then((pS) => scaleTo(pS, 120));
pR.catch(() => thumbCache.delete(pN.data));
thumbCache.set(pN.data, pR);
}
return thumbCache.get(pN.data);
}
function makeThumb(pT) {
const pU = document.createElement("div");
pU.className = "scriptThumb";
pU.setAttribute("aria-hidden", "true");
const pV = String(pT.mime || "").startsWith("video/") ? t("kindVideo") : String(pT.mime || "").startsWith("image/") ? t("kindPicture") : String(pT.mime || "").startsWith("audio/") ? t("music") : "PDF";
pU.__run = () => {
thumbOf(pT).then((pW) => {
const pX = document.createElement("img");
pX.alt = "";
pX.src = pW;
pU.replaceChildren(pX);
}).catch(() => { pU.textContent = pV; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pU);
else
pU.__run();
return pU;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pY) {
let pZ = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pY);
if (pZ)
return { d: +pZ[1], m: +pZ[2], y: +pZ[3] };
pZ = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pY);
if (pZ)
return { d: +pZ[1], m: MONTHS.indexOf(pZ[2]) + 1, y: +pZ[3] };
return null;
}
function previewOf(p_, p$) {
if (typeof p$ === "object") {
const qa = String(p$.mime || "");
return qa.startsWith("video/") ? t("kindVideo") : qa.startsWith("image/") ? t("kindPicture") : qa.startsWith("audio/") ? t("music") : "PDF";
}
const qb = String(p$).split("\n").map((qc) => qc.trim()).filter((qd) => qd && qd !== "{{" && qd !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qe = qb || "(empty)";
return p_.endsWith(".lcode") ? t("codeColon") + qe : qe;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qf of Object.keys(SCRIPT_GROUPS)) {
const qg = (await groupRows(qf)).length;
const qh = document.createElement("button");
qh.type = "button";
qh.className = "scriptGroup";
qh.textContent = SCRIPT_GROUPS[qf].title + " (" + qg + ")";
qh.addEventListener("click", () => { scriptsGroup = qf; fillScripts(); });
scriptsList.appendChild(qh);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qi = await groupRows(scriptsGroup);
if (qi.length === 0) {
const qj = document.createElement("div");
qj.className = "scriptsEmpty";
qj.textContent = t("noFilesHere");
scriptsList.appendChild(qj);
}
let qk = null;
let ql = null;
for (const [qm, qn] of qi) {
const qo = dayOf(qm);
if (qo) {
if (qo.y !== qk) {
const qp = document.createElement("div");
qp.className = "yearMark";
qp.textContent = String(qo.y);
scriptsList.appendChild(qp);
qk = qo.y;
ql = null;
}
const qq = qo.y * 10000 + qo.m * 100 + qo.d;
if (qq !== ql) {
const qs = document.createElement("div");
qs.className = "dayMark";
qs.textContent = dayOnScreen(qo.y, qo.m, qo.d);
scriptsList.appendChild(qs);
ql = qq;
}
}
const qt = typeof qn === "object";
const qu = document.createElement("div");
qu.className = qt ? "scriptRow mediaRow" : "scriptRow";
const qv = document.createElement("div");
qv.className = "scriptMain";
qv.addEventListener("click", () => {
if (qt)
openMediaFile(qm, qn);
else
openScriptFile(qm, qn);
});
const qw = document.createElement("div");
qw.className = "scriptPreview";
qw.textContent = previewOf(qm, qn);
const qx = document.createElement("span");
qx.className = "scriptName";
qx.textContent = qm;
qv.append(qw, qx);
const qy = document.createElement("span");
qy.className = "md-codeTools";
const qz = document.createElement("button");
qz.type = "button";
qz.setAttribute("aria-label", t("downloadWord") + qm);
qz.innerHTML = CODE_ICON_DOWNLOAD;
qz.addEventListener("click", async () => {
if (qt) {
const qA = await (await fetch(qn.data)).blob();
shareOrDownload(new File([qA], qm, { type: qn.mime }));
}
else {
shareOrDownload(new File([qn], qm, { type: "text/plain" }));
}
});
qy.appendChild(qz);
if (qt)
qu.append(makeThumb(qn));
qu.append(qv, qy);
scriptsList.appendChild(qu);
}
}
function openScriptFile(qB, qC) {
const qD = document.createElement("div");
qD.className = "text";
const qE = document.createElement("div");
qE.className = "scriptFileTitle";
qE.textContent = qB;
qD.appendChild(qE);
if (qB.endsWith(".lcode")) {
const qF = document.createElement("code");
qF.textContent = String(qC);
const qG = document.createElement("pre");
qG.className = "md-code language-arm";
qG.appendChild(qF);
qD.appendChild(codeBox(qG, qF));
}
else {
renderLainScript(qD, String(qC));
}
openFullPanel(qD);
}
function openMediaFile(qH, qI) {
const qJ = document.createElement("div");
qJ.className = "text";
const qK = document.createElement("div");
qK.className = "scriptFileTitle";
qK.textContent = qH;
qJ.appendChild(qK);
const qL = safeMedia(qI.data, "image");
const qM = safeMedia(qI.data, "video");
const qN = safeMedia(qI.data, "audio");
const qO = safePdf(qI.data);
if (qI.mime.startsWith("video/") && qM) {
const qP = document.createElement("video");
qP.className = "codeFullMedia";
qP.controls = true;
qP.playsInline = true;
qP.src = videoSrc(qM);
qJ.appendChild(qP);
}
else if (qI.mime.startsWith("image/") && qL) {
const qQ = document.createElement("img");
qQ.className = "codeFullMedia";
qQ.alt = qH;
qQ.src = qL;
qJ.appendChild(qQ);
}
else if (qI.mime.startsWith("audio/") && qN) {
const qR = document.createElement("audio");
qR.controls = true;
qR.src = videoSrc(qN);
qJ.appendChild(qR);
}
else if (qI.mime === "application/pdf" && qO) {
const qS = document.createElement("iframe");
qS.className = "scriptPdf";
qS.title = qH;
qS.src = qO;
qJ.appendChild(qS);
}
else {
const qT = document.createElement("p");
qT.textContent = t("fileNotShown");
qJ.appendChild(qT);
}
openFullPanel(qJ);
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
const qU = txtInput.files[0];
txtInput.value = "";
if (!qU)
return;
scriptsMsg.textContent = "";
const qV = fileKind(qU);
if (!qV) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qU.size > qV.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qV.max / (1024 * 1024) * 10) / 10);
return;
}
if (qV.text) {
const qW = new Uint8Array(await qU.slice(0, 8192).arrayBuffer());
if (qW.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qU.slice(0, 16).arrayBuffer()), qV.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qV.mime);
return;
}
try {
const qX = lsNameNow(qV.ext);
if (!qV.text) {
await LainDB.put(qX, { mime: qV.mime, data: new Blob([qU], { type: qV.mime }) }, "lm");
}
else {
await LainDB.put(qX, await qU.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qY) => {
qY.stopPropagation();
const qZ = plusMenu.hidden;
plusMenu.hidden = !qZ;
plusBtn.setAttribute("aria-expanded", String(qZ));
closeSettings();
});
plusMenu.addEventListener("click", (q_) => {
if (q_.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (q$) => {
if (!plusMenu.contains(q$.target) && q$.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const ra = document.getElementById("capsuleWrap");
const rb = document.getElementById("capsuleDate");
const rc = document.getElementById("capsuleTime");
const rd = document.getElementById("capsuleError");
const rf = document.getElementById("capsuleOk");
const rg = document.getElementById("capsuleRemove");
const rh = document.getElementById("capsuleCancel");
const ri = capsuleOf(messageBox.value);
rb.value = (ri ? ri.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rc.value = ri && ri.hasTime ? ri.opens.toTimeString().slice(0, 5) : "00:00";
rg.hidden = !ri;
rd.textContent = "";
const rj = () => {
ra.hidden = true;
rf.removeEventListener("click", rk);
rg.removeEventListener("click", rn);
rh.removeEventListener("click", rj);
};
const rk = () => {
const rl = visibleText(messageBox.value);
if (!rl.trim()) {
rd.textContent = t("writeThenTime");
return;
}
const rm = new Date(rb.value + "T" + (rc.value || "00:00"));
if (!rb.value || isNaN(rm.getTime())) {
rd.textContent = t("chooseDate");
return;
}
if (rm.getTime() <= Date.now()) {
rd.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rb.value + (rc.value ? " " + rc.value : "") + "]\n" + rl;
messageBox.dispatchEvent(new Event("input"));
rj();
};
const rn = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rj();
};
rf.addEventListener("click", rk);
rg.addEventListener("click", rn);
rh.addEventListener("click", rj);
ra.hidden = false;
rb.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(ro) {
const rp = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(ro || "");
if (!rp)
return null;
const rq = MONTH_NAMES.findIndex((rr) => rr.slice(0, 3) === rp[2].slice(0, 3));
return rq < 0 ? null : { year: +rp[3], month: rq };
}
function bookEl(rs, rt, ru) {
const rv = document.createElement(rs);
if (rt)
rv.className = rt;
if (ru !== undefined)
rv.textContent = ru;
return rv;
}
async function printMonthlyBook(rw) {
const [rx, ry] = rw.split("-").map(Number);
const rz = loadEntries().filter((rA) => {
const rB = monthOfTime(rA.time);
return rB && rB.year === rx && rB.month === ry - 1 && !capsuleLocked(rA.text);
});
const rC = document.getElementById("bookError");
if (!rz.length) {
rC.textContent = t("noPostsIn").replace("{m}", monthOnScreen(ry - 1)).replace("{y}", rx);
return false;
}
const rD = document.getElementById("bookView");
rD.textContent = "";
const rE = bookEl("div", "bookCover");
rE.appendChild(bookEl("h1", "", "Wired"));
rE.appendChild(bookEl("h2", "", monthOnScreen(ry - 1) + " " + rx));
rE.appendChild(bookEl("p", "", rz.length + (rz.length === 1 ? t("postOne") : t("postMany"))));
rD.appendChild(rE);
const rF = [];
for (const rG of rz) {
const rH = bookEl("div", "bookPost");
rH.appendChild(bookEl("div", "bookDate", timeOnScreen(rG.time)));
const rI = visibleText(rG.text);
if (rI)
rH.appendChild(bookEl("div", "bookText", rI));
const rJ = safeMedia(rG.photo, "image");
if (rJ) {
const rK = document.createElement("img");
rK.src = rJ;
rK.alt = t("photoFromPost");
rF.push(rK);
rH.appendChild(rK);
}
const rL = [];
if (safeMedia(rG.video, "video"))
rL.push(t("videoNotPrinted"));
if (safeMedia(rG.audio, "audio"))
rL.push(t("musicNotPrinted"));
if (safePdf(rG.pdf))
rL.push(t("pdfNotPrinted"));
if (rL.length)
rH.appendChild(bookEl("div", "bookNote", rL.join(" \u00B7 ")));
rD.appendChild(rH);
}
await Promise.all(rF.map((rM) => (rM.decode ? rM.decode().catch(() => { }) : Promise.resolve())));
const rN = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rD.textContent = "";
window.removeEventListener("afterprint", rN);
};
window.addEventListener("afterprint", rN);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rO = document.getElementById("bookWrap");
const rP = document.getElementById("bookMonth");
const rQ = document.getElementById("bookError");
const rR = document.getElementById("bookOk");
const rS = document.getElementById("bookCancel");
const rT = new Date();
rP.value = rT.getFullYear() + "-" + String(rT.getMonth() + 1).padStart(2, "0");
rQ.textContent = "";
rO.hidden = false;
const rU = () => {
rO.hidden = true;
rR.removeEventListener("click", rV);
rS.removeEventListener("click", rU);
};
const rV = async () => {
if (!rP.value) {
rQ.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rP.value))
rU();
};
rR.addEventListener("click", rV);
rS.addEventListener("click", rU);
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
function durationText(rW) {
const rX = Math.max(0, Math.round(rW));
if (rX < 60)
return t("lessThanMinute");
const rY = Math.floor(rX / 3600);
const rZ = Math.round((rX % 3600) / 60);
const r_ = (r$, sa, sb) => (r$ === 1 ? t(sa) : t(sb)).replace("{n}", r$);
if (rY === 0)
return r_(rZ, "aboutMinuteOne", "aboutMinuteMany");
const sc = rZ === 60 ? [rY + 1, 0] : [rY, rZ];
return r_(sc[0], "aboutHourOne", "aboutHourMany") + (sc[1] ? " " + r_(sc[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sd) {
const { files: se } = await backupFiles();
const sf = makeZip(se.map(([sg, sh]) => ({ name: sg, data: sh })));
const si = await encryptBackup(new Uint8Array(await sf.arrayBuffer()), sd);
const sj = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sk) => "0123456789abcdefghijklmnopqrstuvwxyz"[sk % 36]).join("");
return { bytes: si, session: sj };
}
function buildCodes(sl, sm) {
const { bytes: sn, session: so } = sl;
const sp = Math.max(1, Math.ceil(sn.length / TRANSFER_CHUNK));
const sq = [];
for (let sr = 0; sr < sp; sr++) {
const ss = sm === null
? "WIRED2|" + so + "|" + (sr + 1) + "|" + sp + "|"
: "WIRED3|" + so + "|" + (sr + 1) + "|" + sp + "|" + sm + "|";
const st = new TextEncoder().encode(ss);
const su = sn.subarray(sr * TRANSFER_CHUNK, (sr + 1) * TRANSFER_CHUNK);
const sv = new Uint8Array(st.length + su.length);
sv.set(st, 0);
sv.set(su, st.length);
sq.push(sv);
}
let sw = 0;
for (const sx of sq)
sw = Math.max(sw, makeQr(sx).getModuleCount());
sq.typeNumber = (sw - 17) / 4;
return sq;
}
function clockText(sy) {
const sz = Math.max(0, Math.round(sy));
const sA = Math.floor(sz / 60);
const sB = sz % 60;
if (sA === 0)
return t("secOnly").replace("{s}", sB);
return t("minSec").replace("{m}", sA).replace("{s}", sB);
}
function makeQr(sC, sD = 0) {
let sE = "";
for (const sF of sC)
sE += String.fromCharCode(sF);
const sG = qrcode(sD, "L");
sG.addData(sE, "Byte");
sG.make();
return sG;
}
function codeImage(sH, sI) {
return makeQr(sH, sI).createDataURL(6, 4);
}
function codePixels(sJ, sK, sL) {
const sM = sJ.getModuleCount();
const sN = new Uint8Array(sL * sL);
const sO = Math.floor((sL - sM * sK) / 2);
for (let sP = 0; sP < sM; sP++) {
for (let sQ = 0; sQ < sM; sQ++) {
if (!sJ.isDark(sP, sQ))
continue;
for (let sR = 0; sR < sK; sR++) {
const sS = (sO + sP * sK + sR) * sL + sO + sQ * sK;
sN.fill(1, sS, sS + sK);
}
}
}
return sN;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sT) => new Promise((sU, sV) => {
const sW = document.createElement("script");
sW.src = sT;
sW.onload = sU;
sW.onerror = () => sV(new Error("Could not load " + sT));
document.head.appendChild(sW);
}))).catch((sX) => { qrLibsReady = null; throw sX; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sY = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sY)
return;
let sZ;
let s_;
try {
await loadQrLibs();
sZ = await sealBackup(sY.password);
s_ = buildCodes(sZ, null);
}
catch (s$) {
alert(t("couldNotMakeCodes") + (s$ && s$.message ? s$.message : s$));
return;
}
if (s_.length > 400 && !confirm(t("confirmTransfer").replace("{n}", s_.length).replace("{t}", durationText(s_.length / TRANSFER_START_FPS))))
return;
const ta = document.getElementById("transferView");
const tb = document.getElementById("transferImg");
const tc = document.getElementById("transferCount");
const td = document.getElementById("transferTestInfo");
const te = document.getElementById("transferPlay");
const tf = document.getElementById("transferTest");
const tg = document.getElementById("transferGif");
const th = document.getElementById("transferVideo");
const ti = document.getElementById("transferFps");
const tj = document.getElementById("transferFpsValue");
const tk = document.getElementById("transferEstimate");
const tl = s_.reduce((tm, tn) => tm + tn.length, 0) / s_.length / 1000;
let tp = TRANSFER_START_FPS;
let tq = 0;
let tr = null;
let ts = -1;
let tt = s_;
let tu = new Map();
const tv = (tw) => {
if (!tu.has(tw))
tu.set(tw, codeImage(tt[tw], tt.typeNumber));
return tu.get(tw);
};
const ty = () => {
tc.textContent = t("frameLine").replace("{i}", tq + 1).replace("{n}", tt.length).replace("{kb}", (tp * tl).toFixed(1)).replace("{t}", clockText(tt.length / tp));
tj.textContent = tp + " fps";
tk.textContent = t(s_.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(s_.length / tp)).replace("{n}", s_.length);
if (ts >= 0)
td.textContent = t("testStep").replace("{k}", ts + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tp);
};
const tz = (tA) => {
if (tA >= tt.length && ts >= 0) {
tF();
return;
}
tq = (tA + tt.length) % tt.length;
tb.src = tv(tq);
if (tq === tt.length - 1) {
tg.hidden = false;
th.hidden = tQ().length === 0;
}
ty();
};
const tB = (tC) => {
te.innerHTML = tC ? ICON_PAUSE : ICON_PLAY;
te.setAttribute("aria-label", t(tC ? "pause" : "play"));
};
const tD = () => {
clearInterval(tr);
tr = setInterval(() => tz(tq + 1), 1000 / tp);
tB(true);
};
const tE = () => {
clearInterval(tr);
tr = null;
tB(false);
};
const tF = () => {
ts++;
if (ts >= TEST_SPEEDS.length) {
tG(true);
return;
}
tp = TEST_SPEEDS[ts];
ti.value = tp;
tt = buildCodes(sZ, tp);
tu = new Map();
tz(0);
tD();
};
const tG = (tH) => {
ts = -1;
tt = s_;
tu = new Map();
tp = TRANSFER_START_FPS;
ti.value = tp;
tE();
tf.textContent = t("speedTest");
tz(0);
td.hidden = !tH;
td.textContent = tH ? t("testDone") : "";
};
const tI = () => {
td.hidden = false;
tf.textContent = t("stopTest");
ts = -1;
tF();
};
const tJ = () => {
tE();
ts = -1;
ta.hidden = true;
tb.removeAttribute("src");
tg.hidden = true;
th.hidden = true;
td.hidden = true;
tf.textContent = t("speedTest");
};
const tK = async () => {
tg.disabled = true;
tg.textContent = t("preparingGif");
try {
await loadQrLibs();
const tL = (makeQr(s_[0], s_.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tM = await encodeGif(tL, tL, s_.length, Math.max(2, Math.round(100 / tp)), (tN) => codePixels(makeQr(s_[tN], s_.typeNumber), TRANSFER_GIF_SCALE, tL));
uo(tM, "wired-" + sZ.session + ".gif");
}
catch (tO) {
alert(t("couldNotMakeGif") + (tO && tO.message ? tO.message : tO));
}
finally {
tg.disabled = false;
tg.textContent = t("downloadGif");
}
};
const tP = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tQ() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tP.filter((tR) => MediaRecorder.isTypeSupported(tR));
}
const tS = async () => {
const tT = tQ();
if (tT.length === 0) {
alert(t("videoUnsupported"));
return;
}
th.disabled = true;
th.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tU = (makeQr(s_[0], s_.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tV = document.createElement("canvas");
tV.width = tU;
tV.height = tU;
const tW = tV.getContext("2d");
const tX = tW.createImageData(tU, tU);
let tY = null;
let tZ = null;
for (const t_ of tT) {
try {
tY = new MediaRecorder(tV.captureStream(tp), { mimeType: t_, videoBitsPerSecond: 8000000 });
tZ = t_;
break;
}
catch { }
}
if (!tY)
throw new Error(t("videoUnsupported"));
const t$ = [];
tY.ondataavailable = (ua) => { if (ua.data && ua.data.size)
t$.push(ua.data); };
const ub = new Promise((uc) => { tY.onstop = uc; });
tY.start();
const ud = 1000 / tp;
const ue = performance.now();
for (let uf = 0; uf < s_.length; uf++) {
await new Promise((ug) => setTimeout(ug, Math.max(0, ue + uf * ud - performance.now())));
const uh = codePixels(makeQr(s_[uf], s_.typeNumber), TRANSFER_VIDEO_SCALE, tU);
const ui = tX.data;
for (let uj = 0; uj < uh.length; uj++) {
const uk = uh[uj] ? 0 : 255;
ui[uj * 4] = uk;
ui[uj * 4 + 1] = uk;
ui[uj * 4 + 2] = uk;
ui[uj * 4 + 3] = 255;
}
tW.putImageData(tX, 0, 0);
}
await new Promise((ul) => setTimeout(ul, ud));
tY.stop();
await ub;
const um = tZ.startsWith("video/mp4") ? "mp4" : "webm";
uo(new Blob(t$, { type: tZ.split(";")[0] }), "wired-" + sZ.session + "." + um);
}
catch (un) {
alert(t("couldNotMakeVideo") + (un && un.message ? un.message : un));
}
finally {
th.disabled = false;
th.textContent = t("downloadVideo");
}
};
const uo = (up, uq) => {
const ur = URL.createObjectURL(up);
const us = document.createElement("a");
us.href = ur;
us.download = uq;
document.body.appendChild(us);
us.click();
us.remove();
setTimeout(() => URL.revokeObjectURL(ur), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tz(tq - 1);
document.getElementById("transferNext").onclick = () => tz(tq + 1);
te.onclick = () => (tr ? tE() : tD());
tf.onclick = () => (ts >= 0 ? tG(false) : tI());
ti.oninput = () => {
if (ts >= 0) {
ti.value = tp;
return;
}
tp = Number(ti.value);
ty();
if (tr)
tD();
};
tg.onclick = tK;
th.onclick = tS;
document.getElementById("transferClose").onclick = tJ;
ta.hidden = false;
tg.hidden = true;
th.hidden = true;
td.hidden = true;
ti.min = TRANSFER_MIN_FPS;
ti.max = TRANSFER_MAX_FPS;
ti.value = TRANSFER_START_FPS;
tz(0);
tD();
}
async function openReceiveDevice() {
closeSettings();
const ut = document.getElementById("receiveView");
const uu = document.getElementById("receiveVideo");
const uv = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uw) {
alert(t("cannotUseCamera"));
return;
}
let ux;
try {
ux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uy = document.createElement("canvas");
const uz = uy.getContext("2d", { willReadFrequently: true });
const uA = new Map();
let uB = 0;
let uC = null;
let uD = 0;
let uE = true;
const uF = () => {
uE = false;
ux.getTracks().forEach((uG) => uG.stop());
uu.srcObject = null;
ut.hidden = true;
};
document.getElementById("receiveClose").onclick = uF;
const uH = async () => {
uF();
let uI;
try {
const uJ = [...uA.keys()].sort((uK, uL) => uK - uL).map((uM) => uA.get(uM));
uI = new Uint8Array(uJ.reduce((uN, uO) => uN + uO.length, 0));
let uP = 0;
for (const uQ of uJ) {
uI.set(uQ, uP);
uP += uQ.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uI], "transfer.enc", { type: "application/octet-stream" }));
};
const uR = [];
let uS = null;
const uT = () => {
const uU = document.getElementById("receivePasses");
uU.replaceChildren();
for (const uV of uR) {
if (!uV.ended || uV.firstIndex !== 1)
continue;
const uW = Math.max(0.001, (uV.last - uV.first) / 1000);
const uX = uV.seen.size > 1 ? (uV.seen.size - 1) / uW : 0;
const uY = document.createElement("li");
uY.textContent = t("passStats")
.replace("{f}", uV.fps ? uV.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uV.seen.size)
.replace("{n}", uD)
.replace("{m}", uD - uV.seen.size)
.replace("{s}", uX.toFixed(1));
uU.appendChild(uY);
}
};
const uZ = (u_, u$) => {
const va = Date.now();
if (!uS || u_ < uS.lastIndex) {
if (uS)
uS.ended = true;
uS = { fps: u$, seen: new Set(), first: va, last: va, lastIndex: 0, firstIndex: u_, ended: false };
uR.push(uS);
uT();
}
if (u$ !== null)
uS.fps = u$;
if (uS.seen.has(u_))
return;
uS.seen.add(u_);
uS.lastIndex = u_;
uS.last = va;
};
const vb = () => {
if (!uS || uS.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uR.length)
.replace("{r}", uS.seen.size)
.replace("{n}", uD)
.replace("{m}", uS.lastIndex - uS.seen.size);
};
const vc = (vd) => {
const ve = Uint8Array.from(vd);
const vf = new TextDecoder().decode(ve.subarray(0, 48));
const vg = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vf);
const vh = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vf);
const vi = vg || vh;
if (!vi)
return;
const vj = vh ? +vi[4] : null;
const vk = +vi[2];
const vl = +vi[3];
if (uC === null) {
uC = vi[1];
uD = vl;
}
else if (vi[1] !== uC) {
uv.textContent = t("anotherSet");
return;
}
if (vl !== uD || vk < 1 || vk > uD)
return;
uZ(vk, vj);
vb();
if (uA.has(vk))
return;
uA.set(vk, Uint8Array.from(ve.subarray(vi[0].length)));
if (uA.size === 1)
uB = Date.now();
const vm = (Date.now() - uB) / 1000;
const vn = uA.size >= 3 && uA.size < uD ? " " + t("aboutLeft").replace("{t}", durationText((uD - uA.size) * vm / uA.size)) : "";
uv.textContent = t("receivedText").replace("{k}", uA.size).replace("{n}", uD) + vn;
if (uA.size === uD && !document.getElementById("receiveMeasure").checked)
uH();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
ut.hidden = false;
uv.textContent = t("lookingForCodes");
uu.srcObject = ux;
try {
await uu.play();
}
catch { }
const vo = () => {
if (!uE)
return;
if (uu.readyState >= 2 && uu.videoWidth) {
const vp = Math.min(1, 640 / uu.videoWidth);
uy.width = Math.round(uu.videoWidth * vp);
uy.height = Math.round(uu.videoHeight * vp);
uz.drawImage(uu, 0, 0, uy.width, uy.height);
const vq = uz.getImageData(0, 0, uy.width, uy.height);
const vr = jsQR(vq.data, vq.width, vq.height);
if (vr && vr.binaryData)
vc(vr.binaryData);
}
setTimeout(vo, SCAN_INTERVAL_MS);
};
vo();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vs) => {
if (vs.target.closest(".langRow"))
return;
if (vs.target.closest("a[download]"))
return;
if (vs.target.closest("a[href$='.html']"))
return;
if (vs.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vt = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vt)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vt);
});
fileInput.addEventListener("change", async () => {
const vu = fileInput.files && fileInput.files[0];
if (!vu)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vu.type === "application/pdf") {
if (vu.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vu);
currentPdfName = vu.name;
previewPdfName.textContent = vu.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vu)) {
await attachSound(vu);
return;
}
if (vu.type.startsWith("video/")) {
if (vu.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vw = await fileToDataUrl(vu);
let vx = null;
try {
vx = await withTimeout(videoThumbnail(vu), 5000);
}
catch {
vx = null;
}
currentVideo = vw;
currentVideoThumb = vx;
previewVideo.src = videoSrc(vw);
if (vx)
previewVideo.poster = vx;
else {
previewVideo.removeAttribute("poster");
posterFor(vw).catch(() => videoPlaceholder()).then((vy) => { if (currentVideo === vw)
previewVideo.poster = vy; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vu);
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
const vz = messageBox.value.trim();
if (!vz && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vA = loadEntries();
if (editIndex !== null && !vA[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vB = composerDraft();
const vC = Object.assign({ time: now(), text: vz, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vD = editIndex !== null ? vA[editIndex] : null;
let vE = null;
if (editIndex !== null && vA[editIndex]) {
const vF = vA[editIndex];
const vG = (vF.text || "") !== (vz || "") || (vF.photo || null) !== (currentPhoto || null) || (vF.video || null) !== (currentVideo || null) || (vF.pdf || null) !== (currentPdf || null) || (vF.audio || null) !== (currentAudio || null);
if (vG) {
vC.edited = true;
vA[editIndex] = vC;
vE = vD;
}
}
else {
vA.push(vC);
}
if (vA.includes(vC) && !!vz && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vC.ls = lsNameNow(textEndingOf(vz));
if (!saveEntries(vA, () => { restoreDraft(vB); renderList(); }))
return false;
if (vA.includes(vC) && (vC.ls || vE))
keepTextFile(vC, vE);
clearComposer();
renderList(vA);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vH) {
editIndex = vH.editIndex;
messageBox.value = vH.text;
currentPhoto = vH.photo;
currentVideo = vH.video;
currentVideoThumb = vH.videoThumb;
currentPdf = vH.pdf;
currentPdfName = vH.pdfName;
currentAudio = vH.audio;
currentAudioMeta = vH.audioMeta;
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
openEditor(vH.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vI) => {
for (const vJ of vI)
for (const vK of vJ)
lsNames.add(vK);
}).catch(() => { });
async function moveMediaToBlobs(vL) {
for (const vM of vL) {
if (typeof vM[1] !== "string" || !vM[1].startsWith("data:"))
continue;
vM[1] = dataUrlToBlob(vM[1]);
await LainDB.put(vM[0], vM[1]).catch(() => { });
}
let vN = [];
try {
vN = await LainDB.all("lm");
}
catch {
vN = [];
}
for (const [vO, vP] of vN) {
if (!vP || typeof vP.data !== "string" || !vP.data.startsWith("data:"))
continue;
await LainDB.put(vO, { mime: vP.mime, data: dataUrlToBlob(vP.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vQ) => {
if (vQ) {
mediaOk = true;
await moveMediaToBlobs(vQ);
for (const [vR, vS] of vQ) {
if (vS instanceof Blob)
addMedia(vR, vS);
}
}
try {
await startPosts(vQ);
}
catch {
postsBackend = "local";
}
renderList();
});
