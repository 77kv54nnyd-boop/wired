const APP_VERSION = "0.1.226";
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
he.append(hh, hf, ...(hj ? [hj] : []), ...(hz ? [hz] : []), hg);
hb.appendChild(he);
}
const hA = document.createElement("div");
hA.className = "statRule headRule";
gY.append(hb, hA);
return gY;
}
function renderLainScript(hB, hC) {
const hD = hC.split("\n");
for (let hE = 0; hE < hD.length; hE++) {
const hF = hD[hE];
if (hF.trim() === "{{") {
const hG = hD.findIndex((hH, hI) => hI > hE && hH.trim() === "}}");
if (hG > hE) {
const hJ = document.createElement("pre");
hJ.className = "md-code language-arm";
const hK = document.createElement("code");
highlightCode(hK, hD.slice(hE + 1, hG).join("\n"));
hJ.appendChild(hK);
hB.appendChild(codeBox(hJ, hK));
hE = hG;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hF)) {
hB.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hL = document.createElement("div");
hL.className = "md-line";
let hM = hF;
let hN;
if ((hN = /^(#{1,4})\s+(.*)$/.exec(hF))) {
hL.classList.add("md-heading", "md-h" + hN[1].length);
hM = hN[2];
}
else if ((hN = /^((?:>\s?)+)(.*)$/.exec(hF))) {
const hO = Math.min(4, (hN[1].match(/>/g) || []).length);
hL.classList.add("md-quote", "md-quote-" + hO);
hM = hN[2];
}
else {
const hP = /^([ \t]*)(.*)$/.exec(hF);
const hQ = Math.min(4, Math.floor(hP[1].replace(/\t/g, "  ").length / 2));
if (hQ > 0)
hL.classList.add("md-indent-" + hQ);
hM = hP[2];
if ((hN = /^[-*+]\s+(.*)$/.exec(hM))) {
hM = "\u2022 " + hN[1];
hL.classList.add("md-item");
}
}
addInlineLainScript(hL, hM);
hB.appendChild(hL);
}
}
function mailOf(hR) {
const hS = (hR || "").replace(/\r/g, "").split("\n");
const hT = /^\s*[-\u2014]{2,}\s*$/;
if (hS.length < 4 || !hT.test(hS[0]))
return null;
const hU = {};
let hV = 1;
for (; hV < hS.length && !hT.test(hS[hV]); hV++) {
const hW = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hS[hV]);
if (!hW)
return null;
hU[hW[1].toLowerCase()] = hW[2];
}
if (hV >= hS.length)
return null;
const hX = hU.to || "";
const hY = hU.subject || "";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hX) || !hY)
return null;
const hZ = hS.slice(hV + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: hX, subject: hY, body: hZ };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(h_) {
return "mailto:" + encodeURIComponent(h_.to) + "?subject=" + encodeURIComponent(h_.subject) + "&body=" + encodeURIComponent(h_.body);
}
function mailHeaderButton(h$) {
const ia = mailOf(h$);
if (!ia || mailLinkOf(ia).length > MAIL_LIMIT)
return null;
const ib = document.createElement("button");
ib.type = "button";
ib.className = "mailHeaderBtn";
ib.setAttribute("aria-label", t("sendMail"));
ib.innerHTML = MAIL_ICON;
ib.addEventListener("click", (ic) => {
ic.stopPropagation();
window.location.href = mailLinkOf(ia);
});
return ib;
}
function mailWarningFor(ie) {
const ig = mailOf(ie);
if (!ig || mailLinkOf(ig).length <= MAIL_LIMIT)
return null;
const ih = document.createElement("div");
ih.className = "mailWarning";
ih.textContent = t("mailTooLong");
return ih;
}
function webOnlyOf(ii) {
return /^https:\/\/[^\s<>"']+$/.test(String(ii || "").trim());
}
function textEndingOf(ij) {
return mailOf(ij) ? ".lmail" : webOnlyOf(ij) ? ".lweb" : ".ltext";
}
function linkPreviewFor(ik) {
const il = /https:\/\/[^\s<>"']+/.exec(ik || "");
if (!il)
return null;
const im = il[0].replace(/[.,;:!?)]+$/, "");
let io = "";
try {
io = new URL(im).hostname;
}
catch (ip) {
return null;
}
if (!io)
return null;
const iq = document.createElement("div");
iq.className = "linkPreview";
const ir = document.createElement("a");
ir.className = "linkPreviewPic";
ir.href = im;
ir.target = "_blank";
ir.rel = "noopener noreferrer";
ir.setAttribute("aria-label", t("openLink"));
const is = document.createElement("img");
is.src = "link-default.png";
is.alt = "";
is.width = 1200;
is.height = 630;
is.loading = "lazy";
ir.appendChild(is);
const iu = document.createElement("a");
iu.className = "linkPreviewDomain";
iu.href = im;
iu.target = "_blank";
iu.rel = "noopener noreferrer";
iu.textContent = io;
iq.append(ir, iu);
return iq;
}
function renderList(iw) {
stopAudioTrack();
const ix = iw || loadEntries();
nextCapsuleAt = Math.min(...ix.map((iy) => { const iz = capsuleOf(iy.text); return iz && Date.now() < iz.opens.getTime() ? iz.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (ix.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iA = document.createDocumentFragment();
ix.map((iB, iC) => ({ e: iB, i: iC })).forEach(({ e: iD, i: iE }) => {
const iF = document.createElement("div");
iF.className = "entry";
const iG = capsuleOf(iD.text);
if (iG && capsuleLocked(iD.text)) {
const iH = isSealed(iD.text);
iF.classList.add("locked");
iF.appendChild(userPostHeader({ time: iD.time, edited: iD.edited }));
const iI = document.createElement("div");
iI.className = "capsuleNote";
iI.textContent = iH && Date.now() >= iG.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iG.opens);
iF.appendChild(iI);
iA.appendChild(makeSwipeable(iF, () => deleteEntry(iE), () => { if (!iH)
editEntry(iE); }));
return;
}
iF.appendChild(userPostHeader(Object.assign({}, iD, { text: visibleText(iD.text) })));
if (safeMedia(iD.photo, "image")) {
const iJ = document.createElement("img");
iJ.src = safeMedia(iD.photo, "image");
iJ.alt = t("photoInPost");
iJ.className = "postMedia";
iF.classList.add("hasMedia");
iF.appendChild(iJ);
}
if (safeMedia(iD.video, "video")) {
const iK = document.createElement("video");
iK.src = videoSrc(safeMedia(iD.video, "video"));
iK.controls = true;
iK.preload = "metadata";
if (safeMedia(iD.videoThumb, "image"))
iK.poster = safeMedia(iD.videoThumb, "image");
else
queuePoster(iK, safeMedia(iD.video, "video"));
iK.playsInline = true;
iK.className = "postVideo postMedia";
iF.classList.add("hasMedia");
iF.appendChild(iK);
}
const iL = pdfLinkFor(iD);
if (iL) {
iF.appendChild(pdfPreviewFor(iD));
iF.appendChild(iL);
}
const iM = audioCardFor(iD);
if (iM)
iF.appendChild(iM);
const iN = visibleText(iD.text);
if (!safeMedia(iD.photo, "image") && !safeMedia(iD.video, "video")) {
const iO = linkPreviewFor(iN);
if (iO)
iF.appendChild(iO);
}
if (iN) {
const iP = document.createElement("div");
iP.className = "text";
renderLainScript(iP, iN);
iF.appendChild(iP);
const iQ = mailWarningFor(iN);
if (iQ)
iF.appendChild(iQ);
iF.appendChild(userPostFooter(iN));
}
if (iD.emojis && iD.emojis.length) {
const iR = document.createElement("div");
iR.className = "emojis";
iR.textContent = iD.emojis.join(" ");
iF.appendChild(iR);
}
iA.appendChild(makeSwipeable(iF, () => deleteEntry(iE), () => editEntry(iE)));
});
postList.appendChild(iA);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iS) {
editArea.value = iS;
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
function editEntry(iT) {
const iU = loadEntries()[iT];
if (!iU)
return;
editIndex = iT;
const iV = [iU.text || "", ...(iU.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iU.photo || null;
currentVideo = iU.video || null;
currentVideoThumb = safeMedia(iU.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iU.pdf) || null;
currentPdfName = iU.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iU.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iU.audioName || "", title: iU.audioTitle || "", artist: iU.audioArtist || "", album: iU.audioAlbum || "", year: iU.audioYear || "", duration: iU.audioDuration || 0, cover: safeMedia(iU.audioCover, "image") || null } : null;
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
openEditor(iV);
}
function deleteEntry(iW) {
const iX = loadEntries();
const iY = iX[iW];
iX.splice(iW, 1);
const iZ = () => { if (iY && iY.ls)
LainDB.del(iY.ls, "scripts").catch(() => { }); };
saveEntries(iX, () => renderList(), iZ);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const i_ = messageBox.scrollHeight;
const i$ = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(i_, i$) + "px";
messageBox.style.overflowY = i_ > i$ ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const ja = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !ja;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jb) {
const jc = jb || new Date();
const jd = jc.toLocaleDateString("en-GB", { weekday: "short" });
const je = jc.toLocaleDateString("en-GB", { month: "short" });
const jf = jc.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jd + " " + jc.getDate() + ". " + je + " " + jc.getFullYear() + " @ " + jf;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jg) { return jg.charAt(0).toUpperCase() + jg.slice(1); }
function dateTextOnScreen(jh) {
if (isEnglish())
return now(jh);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jh);
}
function timeOnScreen(ji) {
const jj = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(ji || "");
const jk = jj ? MONTHS_EN.indexOf(jj[2]) : -1;
if (!jj || jk < 0 || isEnglish())
return ji;
const jl = (+jj[4] % 12) + (jj[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jj[3], jk, +jj[1], jl, +jj[5]));
}
function monthOnScreen(jm) {
if (isEnglish())
return MONTH_NAMES[jm];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jm, 1)));
}
function dayOnScreen(jn, jo, jp) {
if (isEnglish())
return jp + " " + MONTHS_EN[jo - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jn, jo - 1, jp));
}
function shrinkPhoto(jq) {
return new Promise((jr, js) => {
const jt = URL.createObjectURL(jq);
const ju = new Image();
ju.onload = () => {
const jv = 900;
const jw = Math.min(1, jv / Math.max(ju.width, ju.height));
const jx = document.createElement("canvas");
jx.width = Math.round(ju.width * jw);
jx.height = Math.round(ju.height * jw);
const jy = jx.getContext("2d");
jy.fillStyle = "#ffffff";
jy.fillRect(0, 0, jx.width, jx.height);
jy.drawImage(ju, 0, 0, jx.width, jx.height);
URL.revokeObjectURL(jt);
jr(jx.toDataURL("image/jpeg", 0.8));
};
ju.onerror = () => { URL.revokeObjectURL(jt); js(); };
ju.src = jt;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jz = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jz && !searchOnlyEdited)
return;
const jA = loadEntries().map((jB, jC) => ({ e: jB, i: jC })).filter(({ e: jD }) => {
if (searchOnlyEdited && !jD.edited)
return false;
if (capsuleLocked(jD.text))
return false;
if (!jz)
return true;
const jE = jD.pdf ? " open pdf " + (jD.pdfName || "") : "";
const jF = jD.audio ? " " + [jD.audioTitle, jD.audioArtist, jD.audioAlbum].filter(Boolean).join(" ") : "";
const jG = ((jD.time || "") + " " + visibleText(jD.text) + " " + (jD.emojis || []).join(" ") + jE + jF).toLowerCase();
return jG.includes(jz);
});
if (jA.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jA.forEach(({ e: jH, i: jI }) => {
const jJ = document.createElement("div");
jJ.className = "entry";
jJ.appendChild(userPostHeader(Object.assign({}, jH, { text: visibleText(jH.text) })));
if (safeMedia(jH.photo, "image")) {
const jK = document.createElement("img");
jK.src = safeMedia(jH.photo, "image");
jK.alt = t("photoInPost");
jK.className = "postMedia";
jJ.classList.add("hasMedia");
jJ.appendChild(jK);
}
if (safeMedia(jH.video, "video")) {
const jL = document.createElement("video");
jL.src = videoSrc(safeMedia(jH.video, "video"));
jL.controls = true;
jL.preload = "metadata";
if (safeMedia(jH.videoThumb, "image"))
jL.poster = safeMedia(jH.videoThumb, "image");
else
queuePoster(jL, safeMedia(jH.video, "video"));
jL.playsInline = true;
jL.className = "postVideo postMedia";
jJ.classList.add("hasMedia");
jJ.appendChild(jL);
}
const jM = pdfLinkFor(jH);
if (jM) {
jJ.appendChild(pdfPreviewFor(jH));
jJ.appendChild(jM);
}
const jN = audioCardFor(jH);
if (jN)
jJ.appendChild(jN);
const jO = visibleText(jH.text);
if (!safeMedia(jH.photo, "image") && !safeMedia(jH.video, "video")) {
const jP = linkPreviewFor(jO);
if (jP)
jJ.appendChild(jP);
}
if (jO) {
const jQ = document.createElement("div");
jQ.className = "text";
renderLainScript(jQ, jO);
jJ.appendChild(jQ);
const jR = mailWarningFor(jO);
if (jR)
jJ.appendChild(jR);
jJ.appendChild(userPostFooter(jO));
}
if (jH.emojis && jH.emojis.length) {
const jS = document.createElement("div");
jS.className = "emojis";
jS.textContent = jH.emojis.join(" ");
jJ.appendChild(jS);
}
searchList.appendChild(makeSwipeable(jJ, () => { deleteEntry(jI); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jI); }));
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
const jT = localStorage.getItem(THEME_KEY);
return jT && Object.prototype.hasOwnProperty.call(THEME_LOOK, jT) ? jT : null;
}
catch {
return null;
}
}
function currentMode() {
const jU = document.documentElement.getAttribute("data-theme");
if (jU)
return jU;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jV) {
const jW = document.documentElement;
if (jV)
jW.setAttribute("data-theme", THEME_LOOK[jV]);
else
jW.removeAttribute("data-theme");
try {
if (jV)
localStorage.setItem(THEME_KEY, jV);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jX = currentMode();
themeBtn.innerHTML = jX === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jX === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jX === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jY) { }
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
navBtn.addEventListener("click", (jZ) => {
jZ.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(j_) {
return j_.slice(4, 8) + j_.slice(2, 4) + j_.slice(0, 2) + j_.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(j$, ka) {
const kb = (kc, kd) => kd.every((ke, kf) => j$[kc + kf] === ke);
const kg = (kh, ki) => [...ki].every((kj, kk) => j$[kh + kk] === kj.charCodeAt(0));
if (ka === "image/jpeg")
return kb(0, [0xff, 0xd8, 0xff]);
if (ka === "image/png")
return kb(0, [0x89, 0x50, 0x4e, 0x47]);
if (ka === "image/gif")
return kg(0, "GIF8");
if (ka === "image/webp")
return kg(0, "RIFF") && kg(8, "WEBP");
if (ka === "image/heic")
return kg(4, "ftyp");
if (ka === "application/pdf")
return kg(0, "%PDF");
if (ka === "video/webm")
return kb(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (ka.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kl) => kg(4, kl));
return false;
}
function mediaEndingOf(km) {
if (km === "application/pdf")
return ".lpdf";
if (km.startsWith("image/"))
return ".lpic";
if (km.startsWith("video/"))
return ".lvideo";
if (km.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kn) {
const ko = kn.name.includes(".") ? kn.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(ko))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(ko))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kp = MEDIA_MIME[ko];
if (!kp)
return null;
const kq = kp === "application/pdf" ? MAX_PDF_BYTES : kp.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kp), mime: kp, max: kq, text: false };
}
async function renameLsFiles(kr) {
let ks = false;
const kt = new Map();
for (const ku of kr) {
if (typeof ku.ls !== "string" || !/\.(ls|lt)$/.test(ku.ls))
continue;
const kv = ku.ls.replace(/\.(ls|lt)$/, "") + textEndingOf(ku.text);
if (kv !== ku.ls)
kt.set(ku.ls, kv);
ku.ls = kv;
ks = true;
}
const kw = [];
for (const kx of ["scripts", "LainArchive"]) {
const ky = (await LainDB.keys(kx)).filter((kz) => /\.(ls|lt|lc)$/.test(kz));
for (const kA of ky) {
const kB = (kx === "scripts" && kt.get(kA)) || kA.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kC = await LainDB.get(kA, kx);
if (kC === undefined)
continue;
await LainDB.put(kB, kC, kx);
kw.push([kA, kx]);
ks = true;
}
}
if (ks)
await LainDB.put(POSTS_KEY, kr, "posts");
for (const [kD, kE] of kw)
await LainDB.del(kD, kE).catch(() => { });
}
async function renameMediaFiles() {
const kF = await LainDB.all("lm");
for (const [kG, kH] of kF) {
if (!kG.endsWith(".lm"))
continue;
const kI = mediaEndingOf(String((kH && kH.mime) || ""));
if (!kI)
continue;
const kJ = kG.slice(0, -3) + kI;
await LainDB.put(kJ, kH, "lm");
await LainDB.del(kG, "lm");
lsNames.add(kJ);
}
}
function makeZip(kK) {
const kL = new TextEncoder();
const kM = new Uint32Array(256);
for (let kN = 0; kN < 256; kN++) {
let kO = kN;
for (let kP = 0; kP < 8; kP++)
kO = kO & 1 ? 0xEDB88320 ^ (kO >>> 1) : kO >>> 1;
kM[kN] = kO >>> 0;
}
const kQ = (kR) => {
let kS = 0xFFFFFFFF;
for (let kT = 0; kT < kR.length; kT++)
kS = kM[(kS ^ kR[kT]) & 0xFF] ^ (kS >>> 8);
return (kS ^ 0xFFFFFFFF) >>> 0;
};
const kU = new Date();
const kV = (kU.getHours() << 11) | (kU.getMinutes() << 5) | (kU.getSeconds() >> 1);
const kW = ((kU.getFullYear() - 1980) << 9) | ((kU.getMonth() + 1) << 5) | kU.getDate();
const kX = [];
const kY = [];
let kZ = 0;
for (const k_ of kK) {
const k$ = kL.encode(k_.name);
const la = kQ(k_.data);
const lb = k_.data.length;
const lc = new DataView(new ArrayBuffer(30));
lc.setUint32(0, 0x04034b50, true);
lc.setUint16(4, 20, true);
lc.setUint16(6, 0x0800, true);
lc.setUint16(8, 0, true);
lc.setUint16(10, kV, true);
lc.setUint16(12, kW, true);
lc.setUint32(14, la, true);
lc.setUint32(18, lb, true);
lc.setUint32(22, lb, true);
lc.setUint16(26, k$.length, true);
lc.setUint16(28, 0, true);
kX.push(new Uint8Array(lc.buffer), k$, k_.data);
const ld = new DataView(new ArrayBuffer(46));
ld.setUint32(0, 0x02014b50, true);
ld.setUint16(4, 20, true);
ld.setUint16(6, 20, true);
ld.setUint16(8, 0x0800, true);
ld.setUint16(10, 0, true);
ld.setUint16(12, kV, true);
ld.setUint16(14, kW, true);
ld.setUint32(16, la, true);
ld.setUint32(20, lb, true);
ld.setUint32(24, lb, true);
ld.setUint16(28, k$.length, true);
ld.setUint16(30, 0, true);
ld.setUint16(32, 0, true);
ld.setUint16(34, 0, true);
ld.setUint16(36, 0, true);
ld.setUint32(38, 0, true);
ld.setUint32(42, kZ, true);
kY.push(new Uint8Array(ld.buffer), k$);
kZ += 30 + k$.length + lb;
}
const le = kY.reduce((lf, lg) => lf + lg.length, 0);
const lh = new DataView(new ArrayBuffer(22));
lh.setUint32(0, 0x06054b50, true);
lh.setUint16(8, kK.length, true);
lh.setUint16(10, kK.length, true);
lh.setUint32(12, le, true);
lh.setUint32(16, kZ, true);
return new Blob([...kX, ...kY, new Uint8Array(lh.buffer)], { type: "application/zip" });
}
async function bytesOf(lj) {
if (lj instanceof Blob)
return new Uint8Array(await lj.arrayBuffer());
return new Uint8Array(await (await fetch(lj)).arrayBuffer());
}
function extOf(lk, ll) {
const ln = mimeOf(lk);
if (!ln)
return ll;
const lo = ln.split("/")[1] || "bin";
return "." + lo.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const lp = [];
const lq = new TextEncoder();
const lr = loadEntries();
const lt = new Set(lr.map((lu) => lu.ls).filter(Boolean));
let lv = 0;
let lw = 0;
for (const lx of lr) {
lw += 1;
const ly = "post_" + String(lw).padStart(4, "0");
if (lx.text)
lp.push(["posts/" + (lx.ls || ly + ".ltext"), lq.encode(await sealText(lx.text))]);
if (lx.photo && !safeMedia(lx.photo, "image"))
lv += 1;
else if (lx.photo)
lp.push(["posts/" + ly + "_picture" + extOf(lx.photo, ".jpg"), await bytesOf(lx.photo)]);
if (lx.video && !safeMedia(lx.video, "video"))
lv += 1;
else if (lx.video)
lp.push(["posts/" + ly + "_video" + extOf(lx.video, ".mp4"), await bytesOf(lx.video)]);
if (lx.audio && !safeMedia(lx.audio, "audio"))
lv += 1;
else if (lx.audio)
lp.push(["posts/" + ly + "_sound" + extOf(lx.audio, ".mp3"), await bytesOf(lx.audio)]);
if (lx.pdf && !safePdf(lx.pdf))
lv += 1;
else if (lx.pdf)
lp.push(["posts/" + ly + "_pdf.pdf", await bytesOf(lx.pdf)]);
}
for (const lz of ["scripts", "LainArchive", "lm"]) {
let lA = [];
try {
lA = await LainDB.all(lz);
}
catch {
lA = [];
}
for (const [lB, lC] of lA) {
if (lz === "scripts" && lt.has(lB))
continue;
if (lz === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lB))
continue;
const lD = typeof lC === "string" ? lq.encode(lC) : await bytesOf(lC.data);
lp.push(["ScriptFiles/" + lz + "/" + lB, lD]);
}
}
return { files: lp, missing: lv };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lE) {
if (lE.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lE.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lF, lG, lH, lI) {
const lJ = await crypto.subtle.importKey("raw", new TextEncoder().encode(lF), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lG, iterations: lH, hash: "SHA-256" }, lJ, { name: "AES-GCM", length: 256 }, false, [lI]);
}
async function encryptBackup(lK, lL) {
const lM = new Uint8Array(BACKUP_HEADER);
lM.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lM.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lM.subarray(12, 28));
crypto.getRandomValues(lM.subarray(28, 40));
const lN = await deriveBackupKey(lL, lM.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lO = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lM.subarray(28, 40), additionalData: lM, tagLength: 128 }, lN, lK));
const lP = new Uint8Array(BACKUP_HEADER + lO.length);
lP.set(lM, 0);
lP.set(lO, BACKUP_HEADER);
return lP;
}
async function decryptBackup(lQ, lR) {
if (!isEncryptedBackup(lQ))
throw new Error(t("notEncryptedBackup"));
const lS = new DataView(lQ.buffer, lQ.byteOffset, lQ.byteLength);
const lT = lS.getUint32(8, false);
if (lT < BACKUP_MIN_ITERATIONS || lT > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lU = lQ.subarray(0, BACKUP_HEADER);
const lV = await deriveBackupKey(lR, lQ.subarray(12, 28), lT, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lQ.subarray(28, 40), additionalData: lU, tagLength: 128 }, lV, lQ.subarray(BACKUP_HEADER)));
}
catch {
const lW = new Error(t("wrongPassword"));
lW.wrongPassword = true;
throw lW;
}
}
function askDialog(lX) {
const lY = document.getElementById("dialogWrap");
const lZ = document.getElementById("dialogCheck");
const l_ = document.getElementById("dialogCheckRow");
const l$ = document.getElementById("dialogPass");
const ma = document.getElementById("dialogPass2");
const mb = document.getElementById("dialogPassWrap");
const mc = document.getElementById("dialogPass2Wrap");
const md = [[document.getElementById("dialogEye"), l$], [document.getElementById("dialogEye2"), ma]];
const me = document.getElementById("dialogNote");
const mf = document.getElementById("dialogError");
const mg = document.getElementById("dialogOk");
const mh = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lX.title;
document.getElementById("dialogText").textContent = lX.text;
document.getElementById("dialogCheckLabel").textContent = lX.checkLabel || "";
l_.hidden = !lX.checkLabel;
lZ.checked = !!lX.checkDefault;
mg.textContent = lX.okLabel;
mh.textContent = t("cancel");
const mi = () => (lX.checkLabel ? lZ.checked : true);
const mj = () => {
const mk = mi();
l$.disabled = !mk;
ma.disabled = !mk;
mb.hidden = !mk;
mc.hidden = !mk || !lX.passTwice;
if (!mk) {
l$.value = "";
ma.value = "";
}
me.textContent = lX.checkLabel ? (mk ? lX.noteOn : lX.noteOff) : "";
mf.textContent = "";
};
const ml = () => md.forEach(([mm, mn]) => { mn.type = "password"; mm.setAttribute("aria-pressed", "false"); mm.setAttribute("aria-label", mm === md[0][0] ? t("showPassword") : t("showRepeated")); });
ml();
mj();
mf.textContent = lX.error || "";
return new Promise((mo) => {
const mp = () => mj();
const mq = (mr) => {
const [mt, mu] = md.find(([mv]) => mv === mr.currentTarget);
const mw = mu.type === "password";
mu.type = mw ? "text" : "password";
mt.setAttribute("aria-pressed", mw ? "true" : "false");
mt.setAttribute("aria-label", (mt === md[0][0] ? t(mw ? "hidePassword" : "showPassword") : t(mw ? "hideRepeated" : "showRepeated")));
};
const mx = () => {
if (!mi())
return mB({ password: "", encrypt: false });
if (l$.value.length < lX.minLength) {
mf.textContent = lX.tooShort;
return;
}
if (lX.passTwice && l$.value !== ma.value) {
mf.textContent = t("passwordsDoNotMatch");
return;
}
mB({ password: l$.value, encrypt: true });
};
const my = () => mB(null);
const mz = (mA) => {
if (mA.key === "Escape")
my();
else if (mA.key === "Enter" && mA.target.tagName === "INPUT")
mx();
};
const mB = (mC) => {
lY.hidden = true;
md.forEach(([mD]) => mD.removeEventListener("click", mq));
lZ.removeEventListener("change", mp);
mg.removeEventListener("click", mx);
mh.removeEventListener("click", my);
lY.removeEventListener("keydown", mz);
l$.value = "";
ma.value = "";
ml();
mo(mC);
};
md.forEach(([mE]) => mE.addEventListener("click", mq));
lZ.addEventListener("change", mp);
mg.addEventListener("click", mx);
mh.addEventListener("click", my);
lY.addEventListener("keydown", mz);
lY.hidden = false;
(mi() && !mb.hidden ? l$ : mg).focus();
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
const mF = await askDialog(BACKUP_DIALOG);
if (!mF)
return;
try {
const { files: mG, missing: mH } = await backupFiles();
if (mG.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mH)
alert(t(mH === 1 ? "missingOne" : "missingMany").replace("{n}", mH));
const mI = new Date();
const mJ = (mK) => String(mK).padStart(2, "0");
const mL = mJ(mI.getDate()) + mJ(mI.getMonth() + 1) + mI.getFullYear() + mJ(mI.getHours()) + mJ(mI.getMinutes()) + mJ(mI.getSeconds());
const mM = makeZip(mG.map(([mN, mO]) => ({ name: mN, data: mO })));
let mP;
if (mF.encrypt) {
const mQ = await encryptBackup(new Uint8Array(await mM.arrayBuffer()), mF.password);
mP = new File([mQ], "lainBackup_" + mL + ".enc", { type: "application/octet-stream" });
}
else {
mP = new File([mM], "lainBackup_" + mL + ".zip", { type: "application/zip" });
}
await shareOrDownload(mP);
}
catch (mR) {
alert(t("backupFailed") + (mR && mR.message ? mR.message : mR));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mS) {
const mT = new DataView(mS.buffer, mS.byteOffset, mS.byteLength);
const mU = 1024 * 1024 * 1024;
let mV = mU;
let mW = -1;
for (let mX = mS.length - 22; mX >= Math.max(0, mS.length - 22 - 65557); mX--) {
if (mT.getUint32(mX, true) === 0x06054b50) {
mW = mX;
break;
}
}
if (mW < 0)
throw new Error(t("notBackupZip"));
const mY = mT.getUint16(mW + 10, true);
let mZ = mT.getUint32(mW + 16, true);
const m_ = new TextDecoder();
const m$ = new Map();
const na = (nb, nc) => { if (nb < 0 || nb + nc > mS.length)
throw new Error(t("zipDamaged")); };
for (let nd = 0; nd < mY; nd++) {
na(mZ, 46);
if (mT.getUint32(mZ, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const ne = mT.getUint16(mZ + 10, true);
const nf = mT.getUint32(mZ + 20, true);
const ng = mT.getUint32(mZ + 24, true);
if (ng > mV)
throw new Error(t("backupTooLarge"));
const nh = mT.getUint16(mZ + 28, true);
const ni = mT.getUint16(mZ + 30, true);
const nj = mT.getUint16(mZ + 32, true);
const nk = mT.getUint32(mZ + 42, true);
na(mZ + 46, nh);
const nm = m_.decode(mS.subarray(mZ + 46, mZ + 46 + nh));
mZ += 46 + nh + ni + nj;
na(nk, 30);
if (mT.getUint32(nk, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nn = nk + 30 + mT.getUint16(nk + 26, true) + mT.getUint16(nk + 28, true);
na(nn, nf);
const no = mS.subarray(nn, nn + nf);
if (ne === 0) {
mV -= no.length;
m$.set(nm, no);
}
else if (ne === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const np = new Blob([no]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nq = [];
let nr = 0;
for (;;) {
const { done: ns, value: nt } = await np.read();
if (ns)
break;
nr += nt.length;
if (nr > ng || nr > mV)
throw new Error(t("zipDamagedLarge"));
nq.push(nt);
}
mV -= nr;
const nu = new Uint8Array(nr);
let nv = 0;
for (const nw of nq) {
nu.set(nw, nv);
nv += nw.length;
}
m$.set(nm, nu);
}
else
throw new Error(t("compressionUnsupported"));
}
return m$;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nx) {
const ny = nx.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nz) => signatureMatches(ny, nz)) || null;
}
function backupMime(nA) {
const nB = nA.slice(nA.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nB] || "application/octet-stream";
}
function bytesToDataUrl(nC, nD) {
return new Promise((nE, nF) => {
const nG = new FileReader();
nG.onload = () => nE(nG.result);
nG.onerror = () => nF(nG.error);
nG.readAsDataURL(new Blob([nC], { type: nD }));
});
}
async function restoreBackup(nH) {
try {
let nI = new Uint8Array(await nH.arrayBuffer());
if (isEncryptedBackup(nI)) {
const nJ = new DataView(nI.buffer, nI.byteOffset, nI.byteLength).getUint32(8, false);
if (nJ < BACKUP_MIN_ITERATIONS || nJ > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nK = "";
for (;;) {
const nL = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nK });
if (!nL)
return;
try {
nI = await decryptBackup(nI, nL.password);
break;
}
catch (nM) {
if (!nM.wrongPassword)
throw nM;
nK = nM.message;
}
}
}
const nN = await readZip(nI);
const nO = loadEntries();
const nP = new Set(nO.map((nQ) => nQ.ls).filter(Boolean));
const nR = new TextDecoder();
const nS = [];
const nT = [];
const nU = new Map();
const nV = [];
let nW = 0;
const nX = (nY) => {
if (!nU.has(nY))
nU.set(nY, { id: nY, text: "", media: {} });
return nU.get(nY);
};
for (const [nZ, n_] of nN) {
let n$;
if (nZ.includes("..") || nZ.startsWith("/")) {
nW += 1;
continue;
}
if ((n$ = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb)$/.exec(nZ))) {
const oa = n$[1], ob = n$[2];
const oc = new Date(+oa.slice(4), +oa.slice(2, 4) - 1, +oa.slice(0, 2), +ob.slice(0, 2), +ob.slice(2, 4), +ob.slice(4, 6));
const od = nR.decode(n_);
const oe = await openText(od);
const of = nZ.slice(6).replace(/\.(ltext|lt|lmail|lweb)$/, "") + textEndingOf(oe);
if (nP.has(of))
continue;
nS.push([of, od]);
nT.push({ time: now(oc), text: oe, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: of });
}
else if ((n$ = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(nZ))) {
nX(n$[1]).text = nR.decode(n_);
}
else if ((n$ = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nZ))) {
nX(n$[1]).media[n$[2]] = { bytes: n_, name: nZ.slice(nZ.lastIndexOf("/") + 1) };
}
else if ((n$ = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nZ))) {
nV.push([n$[2], n$[1], n_]);
}
else {
nW += 1;
}
}
const og = [];
for (const oh of [...nU.keys()].sort()) {
const oi = nU.get(oh);
const oj = { time: now(), text: await openText(oi.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const ol = oi.media;
if (ol.picture)
oj.photo = await bytesToDataUrl(ol.picture.bytes, backupMime(ol.picture.name));
if (ol.video)
oj.video = await bytesToDataUrl(ol.video.bytes, backupMime(ol.video.name));
if (ol.sound) {
oj.audio = await bytesToDataUrl(ol.sound.bytes, backupMime(ol.sound.name));
oj.audioName = ol.sound.name;
}
if (ol.pdf) {
oj.pdf = await bytesToDataUrl(ol.pdf.bytes, "application/pdf");
oj.pdfName = "PDF from backup";
}
og.push(oj);
}
let om = 0;
for (const [oo, op] of nS) {
await LainDB.put(oo, op, "scripts");
om += 1;
}
for (const [oq, or, os] of nV) {
let ot = oq;
if (or !== "lm")
ot = oq.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (or === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oq))
continue;
const ou = sniffMime(os) || backupMime(oq);
const ov = mediaEndingOf(ou);
if (!ov)
continue;
ot = oq.slice(0, oq.lastIndexOf(".")) + ov;
}
const ow = await LainDB.get(ot, or).catch(() => undefined);
if (ow !== undefined)
continue;
if (or === "lm") {
const ox = sniffMime(os) || backupMime(oq);
await LainDB.put(ot, { mime: ox, data: new Blob([os], { type: ox }) }, "lm");
}
else
await LainDB.put(ot, nR.decode(os), or);
om += 1;
}
const oy = [...nT, ...og];
if (oy.length > 0) {
if (!saveEntries(nO.concat(oy), () => renderList()))
return;
renderList();
}
const oz = [];
oz.push(t(oy.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oy.length));
oz.push(t(om === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", om));
if (nW)
oz.push(t(nW === 1 ? "skippedOne" : "skippedMany").replace("{n}", nW));
alert(oz.join(", ") + ".");
}
catch (oA) {
alert(t("restoreFailed") + (oA && oA.message ? oA.message : oA));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oB = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oB)
restoreBackup(oB);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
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
function mediaValue(oC, oD) {
return { mime: mimeOf(oC) || oD, data: oC };
}
const lmAddresses = new Map();
function lmAddress(oE, oF) {
if (!lmAddresses.has(oE)) {
const oG = URL.createObjectURL(oF);
lmAddresses.set(oE, oG);
mediaInfo.set(oG, { key: oE, mime: oF.type, blob: oF });
}
return lmAddresses.get(oE);
}
function codeBlocksOf(oH) {
const oI = String(oH || "").split("\n");
const oJ = [];
for (let oK = 0; oK < oI.length; oK++) {
if (oI[oK].trim() !== "{{")
continue;
const oL = oI.findIndex((oM, oN) => oN > oK && oM.trim() === "}}");
if (oL > oK) {
oJ.push(oI.slice(oK + 1, oL).join("\n"));
oK = oL;
}
}
return oJ;
}
async function groupRows(oO) {
const oP = SCRIPT_GROUPS[oO];
let oQ = [];
try {
oQ = await LainDB.all(oP.store);
}
catch {
oQ = [];
}
if (oP.ending)
oQ = oQ.filter(([oR]) => oR.endsWith(oP.ending));
const oS = new Set(loadEntries().filter((oT) => oT.ls && capsuleLocked(oT.text)).map((oU) => oU.ls));
oQ = oQ.filter(([oV]) => !oS.has(oV));
oQ = await Promise.all(oQ.map(async ([oW, oX]) => [oW, typeof oX === "string" ? await openText(oX) : oX]));
oQ = oQ.map(([oY, oZ]) => [oY, oZ && oZ.data instanceof Blob ? { mime: oZ.mime, data: lmAddress(oY, oZ.data) } : oZ]);
oQ.sort((o_, o$) => (lsSortKey(o_[0]) < lsSortKey(o$[0]) ? 1 : -1));
const pa = oP.fromPosts;
if (!pa)
return oQ;
const pb = [];
for (const pc of loadEntries().reverse()) {
if (capsuleLocked(pc.text))
continue;
const pd = pc.time || "";
if (pa === "code") {
codeBlocksOf(pc.text).forEach((pe) => pb.push(["Code in post " + pd + ".lcode", pe]));
continue;
}
if (pa === "picture" && safeMedia(pc.photo, "image"))
pb.push(["Picture in post " + pd + ".lpic", mediaValue(pc.photo, "image/jpeg")]);
if (pa === "video" && safeMedia(pc.video, "video"))
pb.push(["Video in post " + pd + ".lvideo", Object.assign(mediaValue(pc.video, "video/mp4"), { thumb: pc.videoThumb || null })]);
if (pa === "pdf" && safePdf(pc.pdf))
pb.push(["PDF in post " + pd + ".lpdf", mediaValue(pc.pdf, "application/pdf")]);
if (pa === "music" && safeMedia(pc.audio, "audio"))
pb.push(["Music in post " + pd + ".lmusic", Object.assign(mediaValue(pc.audio, "audio/mpeg"), { thumb: pc.audioCover || null })]);
}
return [...pb, ...oQ];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pf, pg) => {
pf.forEach((ph) => {
if (!ph.isIntersecting)
return;
pg.unobserve(ph.target);
ph.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pi, pj) {
return new Promise((pk, pl) => {
const pm = new Image();
pm.onload = () => {
const pn = Math.min(1, pj / Math.max(pm.width, pm.height));
const po = document.createElement("canvas");
po.width = Math.max(1, Math.round(pm.width * pn));
po.height = Math.max(1, Math.round(pm.height * pn));
po.getContext("2d").drawImage(pm, 0, 0, po.width, po.height);
pk(po.toDataURL("image/jpeg", 0.8));
};
pm.onerror = () => pl(new Error("no picture"));
pm.src = pi;
});
}
function thumbOf(pp) {
if (!thumbCache.has(pp.data)) {
const pq = String(pp.mime || "");
let pr;
if (pq.startsWith("image/"))
pr = Promise.resolve(pp.data);
else if (pq.startsWith("video/"))
pr = pp.thumb ? Promise.resolve(pp.thumb) : posterFor(pp.data).catch(() => videoPlaceholder());
else if (pq.startsWith("audio/"))
pr = pp.thumb ? Promise.resolve(pp.thumb) : audioPlaceholder();
else
pr = lainPdfCache.has(pp.data) ? Promise.resolve(lainPdfCache.get(pp.data)) : renderFirstPage(pp.data).then((ps) => { lainPdfCache.set(pp.data, ps); return ps; });
const pu = pr.then((pv) => scaleTo(pv, 120));
pu.catch(() => thumbCache.delete(pp.data));
thumbCache.set(pp.data, pu);
}
return thumbCache.get(pp.data);
}
function makeThumb(pw) {
const py = document.createElement("div");
py.className = "scriptThumb";
py.setAttribute("aria-hidden", "true");
const pz = String(pw.mime || "").startsWith("video/") ? t("kindVideo") : String(pw.mime || "").startsWith("image/") ? t("kindPicture") : String(pw.mime || "").startsWith("audio/") ? t("music") : "PDF";
py.__run = () => {
thumbOf(pw).then((pA) => {
const pB = document.createElement("img");
pB.alt = "";
pB.src = pA;
py.replaceChildren(pB);
}).catch(() => { py.textContent = pz; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(py);
else
py.__run();
return py;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pC) {
let pD = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pC);
if (pD)
return { d: +pD[1], m: +pD[2], y: +pD[3] };
pD = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pC);
if (pD)
return { d: +pD[1], m: MONTHS.indexOf(pD[2]) + 1, y: +pD[3] };
return null;
}
function previewOf(pE, pF) {
if (typeof pF === "object") {
const pG = String(pF.mime || "");
return pG.startsWith("video/") ? t("kindVideo") : pG.startsWith("image/") ? t("kindPicture") : pG.startsWith("audio/") ? t("music") : "PDF";
}
const pH = String(pF).split("\n").map((pI) => pI.trim()).filter((pJ) => pJ && pJ !== "{{" && pJ !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pK = pH || "(empty)";
return pE.endsWith(".lcode") ? t("codeColon") + pK : pK;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pL of Object.keys(SCRIPT_GROUPS)) {
const pM = (await groupRows(pL)).length;
const pN = document.createElement("button");
pN.type = "button";
pN.className = "scriptGroup";
pN.textContent = SCRIPT_GROUPS[pL].title + " (" + pM + ")";
pN.addEventListener("click", () => { scriptsGroup = pL; fillScripts(); });
scriptsList.appendChild(pN);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pO = await groupRows(scriptsGroup);
if (pO.length === 0) {
const pP = document.createElement("div");
pP.className = "scriptsEmpty";
pP.textContent = t("noFilesHere");
scriptsList.appendChild(pP);
}
let pQ = null;
let pR = null;
for (const [pS, pT] of pO) {
const pU = dayOf(pS);
if (pU) {
if (pU.y !== pQ) {
const pV = document.createElement("div");
pV.className = "yearMark";
pV.textContent = String(pU.y);
scriptsList.appendChild(pV);
pQ = pU.y;
pR = null;
}
const pW = pU.y * 10000 + pU.m * 100 + pU.d;
if (pW !== pR) {
const pX = document.createElement("div");
pX.className = "dayMark";
pX.textContent = dayOnScreen(pU.y, pU.m, pU.d);
scriptsList.appendChild(pX);
pR = pW;
}
}
const pY = typeof pT === "object";
const pZ = document.createElement("div");
pZ.className = pY ? "scriptRow mediaRow" : "scriptRow";
const p_ = document.createElement("div");
p_.className = "scriptMain";
p_.addEventListener("click", () => {
if (pY)
openMediaFile(pS, pT);
else
openScriptFile(pS, pT);
});
const p$ = document.createElement("div");
p$.className = "scriptPreview";
p$.textContent = previewOf(pS, pT);
const qa = document.createElement("span");
qa.className = "scriptName";
qa.textContent = pS;
p_.append(p$, qa);
const qb = document.createElement("span");
qb.className = "md-codeTools";
const qc = document.createElement("button");
qc.type = "button";
qc.setAttribute("aria-label", t("downloadWord") + pS);
qc.innerHTML = CODE_ICON_DOWNLOAD;
qc.addEventListener("click", async () => {
if (pY) {
const qd = await (await fetch(pT.data)).blob();
shareOrDownload(new File([qd], pS, { type: pT.mime }));
}
else {
shareOrDownload(new File([pT], pS, { type: "text/plain" }));
}
});
qb.appendChild(qc);
if (pY)
pZ.append(makeThumb(pT));
pZ.append(p_, qb);
scriptsList.appendChild(pZ);
}
}
function openScriptFile(qe, qf) {
const qg = document.createElement("div");
qg.className = "text";
const qh = document.createElement("div");
qh.className = "scriptFileTitle";
qh.textContent = qe;
qg.appendChild(qh);
if (qe.endsWith(".lcode")) {
const qi = document.createElement("code");
qi.textContent = String(qf);
const qj = document.createElement("pre");
qj.className = "md-code language-arm";
qj.appendChild(qi);
qg.appendChild(codeBox(qj, qi));
}
else {
renderLainScript(qg, String(qf));
}
openFullPanel(qg);
}
function openMediaFile(qk, ql) {
const qm = document.createElement("div");
qm.className = "text";
const qn = document.createElement("div");
qn.className = "scriptFileTitle";
qn.textContent = qk;
qm.appendChild(qn);
const qo = safeMedia(ql.data, "image");
const qp = safeMedia(ql.data, "video");
const qq = safeMedia(ql.data, "audio");
const qs = safePdf(ql.data);
if (ql.mime.startsWith("video/") && qp) {
const qt = document.createElement("video");
qt.className = "codeFullMedia";
qt.controls = true;
qt.playsInline = true;
qt.src = videoSrc(qp);
qm.appendChild(qt);
}
else if (ql.mime.startsWith("image/") && qo) {
const qu = document.createElement("img");
qu.className = "codeFullMedia";
qu.alt = qk;
qu.src = qo;
qm.appendChild(qu);
}
else if (ql.mime.startsWith("audio/") && qq) {
const qv = document.createElement("audio");
qv.controls = true;
qv.src = videoSrc(qq);
qm.appendChild(qv);
}
else if (ql.mime === "application/pdf" && qs) {
const qw = document.createElement("iframe");
qw.className = "scriptPdf";
qw.title = qk;
qw.src = qs;
qm.appendChild(qw);
}
else {
const qx = document.createElement("p");
qx.textContent = t("fileNotShown");
qm.appendChild(qx);
}
openFullPanel(qm);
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
const qy = txtInput.files[0];
txtInput.value = "";
if (!qy)
return;
scriptsMsg.textContent = "";
const qz = fileKind(qy);
if (!qz) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qy.size > qz.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qz.max / (1024 * 1024) * 10) / 10);
return;
}
if (qz.text) {
const qA = new Uint8Array(await qy.slice(0, 8192).arrayBuffer());
if (qA.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qy.slice(0, 16).arrayBuffer()), qz.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qz.mime);
return;
}
try {
const qB = lsNameNow(qz.ext);
if (!qz.text) {
await LainDB.put(qB, { mime: qz.mime, data: new Blob([qy], { type: qz.mime }) }, "lm");
}
else {
await LainDB.put(qB, await qy.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qC) => {
qC.stopPropagation();
const qD = plusMenu.hidden;
plusMenu.hidden = !qD;
plusBtn.setAttribute("aria-expanded", String(qD));
closeSettings();
});
plusMenu.addEventListener("click", (qE) => {
if (qE.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qF) => {
if (!plusMenu.contains(qF.target) && qF.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qG = document.getElementById("capsuleWrap");
const qH = document.getElementById("capsuleDate");
const qI = document.getElementById("capsuleTime");
const qJ = document.getElementById("capsuleError");
const qK = document.getElementById("capsuleOk");
const qL = document.getElementById("capsuleRemove");
const qM = document.getElementById("capsuleCancel");
const qN = capsuleOf(messageBox.value);
qH.value = (qN ? qN.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qI.value = qN && qN.hasTime ? qN.opens.toTimeString().slice(0, 5) : "00:00";
qL.hidden = !qN;
qJ.textContent = "";
const qO = () => {
qG.hidden = true;
qK.removeEventListener("click", qP);
qL.removeEventListener("click", qS);
qM.removeEventListener("click", qO);
};
const qP = () => {
const qQ = visibleText(messageBox.value);
if (!qQ.trim()) {
qJ.textContent = t("writeThenTime");
return;
}
const qR = new Date(qH.value + "T" + (qI.value || "00:00"));
if (!qH.value || isNaN(qR.getTime())) {
qJ.textContent = t("chooseDate");
return;
}
if (qR.getTime() <= Date.now()) {
qJ.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qH.value + (qI.value ? " " + qI.value : "") + "]\n" + qQ;
messageBox.dispatchEvent(new Event("input"));
qO();
};
const qS = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qO();
};
qK.addEventListener("click", qP);
qL.addEventListener("click", qS);
qM.addEventListener("click", qO);
qG.hidden = false;
qH.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qT) {
const qU = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qT || "");
if (!qU)
return null;
const qV = MONTH_NAMES.findIndex((qW) => qW.slice(0, 3) === qU[2].slice(0, 3));
return qV < 0 ? null : { year: +qU[3], month: qV };
}
function bookEl(qX, qY, qZ) {
const q_ = document.createElement(qX);
if (qY)
q_.className = qY;
if (qZ !== undefined)
q_.textContent = qZ;
return q_;
}
async function printMonthlyBook(q$) {
const [ra, rb] = q$.split("-").map(Number);
const rc = loadEntries().filter((rd) => {
const rf = monthOfTime(rd.time);
return rf && rf.year === ra && rf.month === rb - 1 && !capsuleLocked(rd.text);
});
const rg = document.getElementById("bookError");
if (!rc.length) {
rg.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rb - 1)).replace("{y}", ra);
return false;
}
const rh = document.getElementById("bookView");
rh.textContent = "";
const ri = bookEl("div", "bookCover");
ri.appendChild(bookEl("h1", "", "Wired"));
ri.appendChild(bookEl("h2", "", monthOnScreen(rb - 1) + " " + ra));
ri.appendChild(bookEl("p", "", rc.length + (rc.length === 1 ? t("postOne") : t("postMany"))));
rh.appendChild(ri);
const rj = [];
for (const rk of rc) {
const rl = bookEl("div", "bookPost");
rl.appendChild(bookEl("div", "bookDate", timeOnScreen(rk.time)));
const rm = visibleText(rk.text);
if (rm)
rl.appendChild(bookEl("div", "bookText", rm));
const rn = safeMedia(rk.photo, "image");
if (rn) {
const ro = document.createElement("img");
ro.src = rn;
ro.alt = t("photoFromPost");
rj.push(ro);
rl.appendChild(ro);
}
const rp = [];
if (safeMedia(rk.video, "video"))
rp.push(t("videoNotPrinted"));
if (safeMedia(rk.audio, "audio"))
rp.push(t("musicNotPrinted"));
if (safePdf(rk.pdf))
rp.push(t("pdfNotPrinted"));
if (rp.length)
rl.appendChild(bookEl("div", "bookNote", rp.join(" \u00B7 ")));
rh.appendChild(rl);
}
await Promise.all(rj.map((rq) => (rq.decode ? rq.decode().catch(() => { }) : Promise.resolve())));
const rr = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rh.textContent = "";
window.removeEventListener("afterprint", rr);
};
window.addEventListener("afterprint", rr);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rs = document.getElementById("bookWrap");
const rt = document.getElementById("bookMonth");
const ru = document.getElementById("bookError");
const rv = document.getElementById("bookOk");
const rw = document.getElementById("bookCancel");
const rx = new Date();
rt.value = rx.getFullYear() + "-" + String(rx.getMonth() + 1).padStart(2, "0");
ru.textContent = "";
rs.hidden = false;
const ry = () => {
rs.hidden = true;
rv.removeEventListener("click", rz);
rw.removeEventListener("click", ry);
};
const rz = async () => {
if (!rt.value) {
ru.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rt.value))
ry();
};
rv.addEventListener("click", rz);
rw.addEventListener("click", ry);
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
function durationText(rA) {
const rB = Math.max(0, Math.round(rA));
if (rB < 60)
return t("lessThanMinute");
const rC = Math.floor(rB / 3600);
const rD = Math.round((rB % 3600) / 60);
const rE = (rF, rG, rH) => (rF === 1 ? t(rG) : t(rH)).replace("{n}", rF);
if (rC === 0)
return rE(rD, "aboutMinuteOne", "aboutMinuteMany");
const rI = rD === 60 ? [rC + 1, 0] : [rC, rD];
return rE(rI[0], "aboutHourOne", "aboutHourMany") + (rI[1] ? " " + rE(rI[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rJ) {
const { files: rK } = await backupFiles();
const rL = makeZip(rK.map(([rM, rN]) => ({ name: rM, data: rN })));
const rO = await encryptBackup(new Uint8Array(await rL.arrayBuffer()), rJ);
const rP = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rQ) => "0123456789abcdefghijklmnopqrstuvwxyz"[rQ % 36]).join("");
return { bytes: rO, session: rP };
}
function buildCodes(rR, rS) {
const { bytes: rT, session: rU } = rR;
const rV = Math.max(1, Math.ceil(rT.length / TRANSFER_CHUNK));
const rW = [];
for (let rX = 0; rX < rV; rX++) {
const rY = rS === null
? "WIRED2|" + rU + "|" + (rX + 1) + "|" + rV + "|"
: "WIRED3|" + rU + "|" + (rX + 1) + "|" + rV + "|" + rS + "|";
const rZ = new TextEncoder().encode(rY);
const r_ = rT.subarray(rX * TRANSFER_CHUNK, (rX + 1) * TRANSFER_CHUNK);
const r$ = new Uint8Array(rZ.length + r_.length);
r$.set(rZ, 0);
r$.set(r_, rZ.length);
rW.push(r$);
}
let sa = 0;
for (const sb of rW)
sa = Math.max(sa, makeQr(sb).getModuleCount());
rW.typeNumber = (sa - 17) / 4;
return rW;
}
function clockText(sc) {
const sd = Math.max(0, Math.round(sc));
const se = Math.floor(sd / 60);
const sf = sd % 60;
if (se === 0)
return t("secOnly").replace("{s}", sf);
return t("minSec").replace("{m}", se).replace("{s}", sf);
}
function makeQr(sg, sh = 0) {
let si = "";
for (const sj of sg)
si += String.fromCharCode(sj);
const sk = qrcode(sh, "L");
sk.addData(si, "Byte");
sk.make();
return sk;
}
function codeImage(sl, sm) {
return makeQr(sl, sm).createDataURL(6, 4);
}
function codePixels(sn, so, sp) {
const sq = sn.getModuleCount();
const sr = new Uint8Array(sp * sp);
const ss = Math.floor((sp - sq * so) / 2);
for (let st = 0; st < sq; st++) {
for (let su = 0; su < sq; su++) {
if (!sn.isDark(st, su))
continue;
for (let sv = 0; sv < so; sv++) {
const sw = (ss + st * so + sv) * sp + ss + su * so;
sr.fill(1, sw, sw + so);
}
}
}
return sr;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sx) => new Promise((sy, sz) => {
const sA = document.createElement("script");
sA.src = sx;
sA.onload = sy;
sA.onerror = () => sz(new Error("Could not load " + sx));
document.head.appendChild(sA);
}))).catch((sB) => { qrLibsReady = null; throw sB; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sC = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sC)
return;
let sD;
let sE;
try {
await loadQrLibs();
sD = await sealBackup(sC.password);
sE = buildCodes(sD, null);
}
catch (sF) {
alert(t("couldNotMakeCodes") + (sF && sF.message ? sF.message : sF));
return;
}
if (sE.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sE.length).replace("{t}", durationText(sE.length / TRANSFER_START_FPS))))
return;
const sG = document.getElementById("transferView");
const sH = document.getElementById("transferImg");
const sI = document.getElementById("transferCount");
const sJ = document.getElementById("transferTestInfo");
const sK = document.getElementById("transferPlay");
const sL = document.getElementById("transferTest");
const sM = document.getElementById("transferGif");
const sN = document.getElementById("transferVideo");
const sO = document.getElementById("transferFps");
const sP = document.getElementById("transferFpsValue");
const sQ = document.getElementById("transferEstimate");
const sR = sE.reduce((sS, sT) => sS + sT.length, 0) / sE.length / 1000;
let sU = TRANSFER_START_FPS;
let sV = 0;
let sW = null;
let sX = -1;
let sY = sE;
let sZ = new Map();
const s_ = (s$) => {
if (!sZ.has(s$))
sZ.set(s$, codeImage(sY[s$], sY.typeNumber));
return sZ.get(s$);
};
const ta = () => {
sI.textContent = t("frameLine").replace("{i}", sV + 1).replace("{n}", sY.length).replace("{kb}", (sU * sR).toFixed(1)).replace("{t}", clockText(sY.length / sU));
sP.textContent = sU + " fps";
sQ.textContent = t(sE.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sE.length / sU)).replace("{n}", sE.length);
if (sX >= 0)
sJ.textContent = t("testStep").replace("{k}", sX + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sU);
};
const tb = (tc) => {
if (tc >= sY.length && sX >= 0) {
th();
return;
}
sV = (tc + sY.length) % sY.length;
sH.src = s_(sV);
if (sV === sY.length - 1) {
sM.hidden = false;
sN.hidden = tt().length === 0;
}
ta();
};
const td = (te) => {
sK.innerHTML = te ? ICON_PAUSE : ICON_PLAY;
sK.setAttribute("aria-label", t(te ? "pause" : "play"));
};
const tf = () => {
clearInterval(sW);
sW = setInterval(() => tb(sV + 1), 1000 / sU);
td(true);
};
const tg = () => {
clearInterval(sW);
sW = null;
td(false);
};
const th = () => {
sX++;
if (sX >= TEST_SPEEDS.length) {
ti(true);
return;
}
sU = TEST_SPEEDS[sX];
sO.value = sU;
sY = buildCodes(sD, sU);
sZ = new Map();
tb(0);
tf();
};
const ti = (tj) => {
sX = -1;
sY = sE;
sZ = new Map();
sU = TRANSFER_START_FPS;
sO.value = sU;
tg();
sL.textContent = t("speedTest");
tb(0);
sJ.hidden = !tj;
sJ.textContent = tj ? t("testDone") : "";
};
const tk = () => {
sJ.hidden = false;
sL.textContent = t("stopTest");
sX = -1;
th();
};
const tl = () => {
tg();
sX = -1;
sG.hidden = true;
sH.removeAttribute("src");
sM.hidden = true;
sN.hidden = true;
sJ.hidden = true;
sL.textContent = t("speedTest");
};
const tm = async () => {
sM.disabled = true;
sM.textContent = t("preparingGif");
try {
await loadQrLibs();
const tn = (makeQr(sE[0], sE.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tp = await encodeGif(tn, tn, sE.length, Math.max(2, Math.round(100 / sU)), (tq) => codePixels(makeQr(sE[tq], sE.typeNumber), TRANSFER_GIF_SCALE, tn));
tU(tp, "wired-" + sD.session + ".gif");
}
catch (tr) {
alert(t("couldNotMakeGif") + (tr && tr.message ? tr.message : tr));
}
finally {
sM.disabled = false;
sM.textContent = t("downloadGif");
}
};
const ts = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tt() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return ts.filter((tu) => MediaRecorder.isTypeSupported(tu));
}
const tv = async () => {
const tw = tt();
if (tw.length === 0) {
alert(t("videoUnsupported"));
return;
}
sN.disabled = true;
sN.textContent = t("preparingVideo");
try {
await loadQrLibs();
const ty = (makeQr(sE[0], sE.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tz = document.createElement("canvas");
tz.width = ty;
tz.height = ty;
const tA = tz.getContext("2d");
const tB = tA.createImageData(ty, ty);
let tC = null;
let tD = null;
for (const tE of tw) {
try {
tC = new MediaRecorder(tz.captureStream(sU), { mimeType: tE, videoBitsPerSecond: 8000000 });
tD = tE;
break;
}
catch { }
}
if (!tC)
throw new Error(t("videoUnsupported"));
const tF = [];
tC.ondataavailable = (tG) => { if (tG.data && tG.data.size)
tF.push(tG.data); };
const tH = new Promise((tI) => { tC.onstop = tI; });
tC.start();
const tJ = 1000 / sU;
const tK = performance.now();
for (let tL = 0; tL < sE.length; tL++) {
await new Promise((tM) => setTimeout(tM, Math.max(0, tK + tL * tJ - performance.now())));
const tN = codePixels(makeQr(sE[tL], sE.typeNumber), TRANSFER_VIDEO_SCALE, ty);
const tO = tB.data;
for (let tP = 0; tP < tN.length; tP++) {
const tQ = tN[tP] ? 0 : 255;
tO[tP * 4] = tQ;
tO[tP * 4 + 1] = tQ;
tO[tP * 4 + 2] = tQ;
tO[tP * 4 + 3] = 255;
}
tA.putImageData(tB, 0, 0);
}
await new Promise((tR) => setTimeout(tR, tJ));
tC.stop();
await tH;
const tS = tD.startsWith("video/mp4") ? "mp4" : "webm";
tU(new Blob(tF, { type: tD.split(";")[0] }), "wired-" + sD.session + "." + tS);
}
catch (tT) {
alert(t("couldNotMakeVideo") + (tT && tT.message ? tT.message : tT));
}
finally {
sN.disabled = false;
sN.textContent = t("downloadVideo");
}
};
const tU = (tV, tW) => {
const tX = URL.createObjectURL(tV);
const tY = document.createElement("a");
tY.href = tX;
tY.download = tW;
document.body.appendChild(tY);
tY.click();
tY.remove();
setTimeout(() => URL.revokeObjectURL(tX), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tb(sV - 1);
document.getElementById("transferNext").onclick = () => tb(sV + 1);
sK.onclick = () => (sW ? tg() : tf());
sL.onclick = () => (sX >= 0 ? ti(false) : tk());
sO.oninput = () => {
if (sX >= 0) {
sO.value = sU;
return;
}
sU = Number(sO.value);
ta();
if (sW)
tf();
};
sM.onclick = tm;
sN.onclick = tv;
document.getElementById("transferClose").onclick = tl;
sG.hidden = false;
sM.hidden = true;
sN.hidden = true;
sJ.hidden = true;
sO.min = TRANSFER_MIN_FPS;
sO.max = TRANSFER_MAX_FPS;
sO.value = TRANSFER_START_FPS;
tb(0);
tf();
}
async function openReceiveDevice() {
closeSettings();
const tZ = document.getElementById("receiveView");
const t_ = document.getElementById("receiveVideo");
const t$ = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (ua) {
alert(t("cannotUseCamera"));
return;
}
let ub;
try {
ub = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uc = document.createElement("canvas");
const ud = uc.getContext("2d", { willReadFrequently: true });
const ue = new Map();
let uf = 0;
let ug = null;
let uh = 0;
let ui = true;
const uj = () => {
ui = false;
ub.getTracks().forEach((uk) => uk.stop());
t_.srcObject = null;
tZ.hidden = true;
};
document.getElementById("receiveClose").onclick = uj;
const ul = async () => {
uj();
let um;
try {
const un = [...ue.keys()].sort((uo, up) => uo - up).map((uq) => ue.get(uq));
um = new Uint8Array(un.reduce((ur, us) => ur + us.length, 0));
let ut = 0;
for (const uu of un) {
um.set(uu, ut);
ut += uu.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([um], "transfer.enc", { type: "application/octet-stream" }));
};
const uv = [];
let uw = null;
const ux = () => {
const uy = document.getElementById("receivePasses");
uy.replaceChildren();
for (const uz of uv) {
if (!uz.ended || uz.firstIndex !== 1)
continue;
const uA = Math.max(0.001, (uz.last - uz.first) / 1000);
const uB = uz.seen.size > 1 ? (uz.seen.size - 1) / uA : 0;
const uC = document.createElement("li");
uC.textContent = t("passStats")
.replace("{f}", uz.fps ? uz.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uz.seen.size)
.replace("{n}", uh)
.replace("{m}", uh - uz.seen.size)
.replace("{s}", uB.toFixed(1));
uy.appendChild(uC);
}
};
const uD = (uE, uF) => {
const uG = Date.now();
if (!uw || uE < uw.lastIndex) {
if (uw)
uw.ended = true;
uw = { fps: uF, seen: new Set(), first: uG, last: uG, lastIndex: 0, firstIndex: uE, ended: false };
uv.push(uw);
ux();
}
if (uF !== null)
uw.fps = uF;
if (uw.seen.has(uE))
return;
uw.seen.add(uE);
uw.lastIndex = uE;
uw.last = uG;
};
const uH = () => {
if (!uw || uw.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uv.length)
.replace("{r}", uw.seen.size)
.replace("{n}", uh)
.replace("{m}", uw.lastIndex - uw.seen.size);
};
const uI = (uJ) => {
const uK = Uint8Array.from(uJ);
const uL = new TextDecoder().decode(uK.subarray(0, 48));
const uM = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(uL);
const uN = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(uL);
const uO = uM || uN;
if (!uO)
return;
const uP = uN ? +uO[4] : null;
const uQ = +uO[2];
const uR = +uO[3];
if (ug === null) {
ug = uO[1];
uh = uR;
}
else if (uO[1] !== ug) {
t$.textContent = t("anotherSet");
return;
}
if (uR !== uh || uQ < 1 || uQ > uh)
return;
uD(uQ, uP);
uH();
if (ue.has(uQ))
return;
ue.set(uQ, Uint8Array.from(uK.subarray(uO[0].length)));
if (ue.size === 1)
uf = Date.now();
const uS = (Date.now() - uf) / 1000;
const uT = ue.size >= 3 && ue.size < uh ? " " + t("aboutLeft").replace("{t}", durationText((uh - ue.size) * uS / ue.size)) : "";
t$.textContent = t("receivedText").replace("{k}", ue.size).replace("{n}", uh) + uT;
if (ue.size === uh && !document.getElementById("receiveMeasure").checked)
ul();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tZ.hidden = false;
t$.textContent = t("lookingForCodes");
t_.srcObject = ub;
try {
await t_.play();
}
catch { }
const uU = () => {
if (!ui)
return;
if (t_.readyState >= 2 && t_.videoWidth) {
const uV = Math.min(1, 640 / t_.videoWidth);
uc.width = Math.round(t_.videoWidth * uV);
uc.height = Math.round(t_.videoHeight * uV);
ud.drawImage(t_, 0, 0, uc.width, uc.height);
const uW = ud.getImageData(0, 0, uc.width, uc.height);
const uX = jsQR(uW.data, uW.width, uW.height);
if (uX && uX.binaryData)
uI(uX.binaryData);
}
setTimeout(uU, SCAN_INTERVAL_MS);
};
uU();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uY) => {
if (uY.target.closest(".langRow"))
return;
if (uY.target.closest("a[download]"))
return;
if (uY.target.closest("a[href$='.html']"))
return;
if (uY.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const uZ = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!uZ)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(uZ);
});
fileInput.addEventListener("change", async () => {
const u_ = fileInput.files && fileInput.files[0];
if (!u_)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (u_.type === "application/pdf") {
if (u_.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(u_);
currentPdfName = u_.name;
previewPdfName.textContent = u_.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(u_)) {
await attachSound(u_);
return;
}
if (u_.type.startsWith("video/")) {
if (u_.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const u$ = await fileToDataUrl(u_);
let va = null;
try {
va = await withTimeout(videoThumbnail(u_), 5000);
}
catch {
va = null;
}
currentVideo = u$;
currentVideoThumb = va;
previewVideo.src = videoSrc(u$);
if (va)
previewVideo.poster = va;
else {
previewVideo.removeAttribute("poster");
posterFor(u$).catch(() => videoPlaceholder()).then((vb) => { if (currentVideo === u$)
previewVideo.poster = vb; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(u_);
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
const vc = messageBox.value.trim();
if (!vc && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vd = loadEntries();
if (editIndex !== null && !vd[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const ve = composerDraft();
const vf = Object.assign({ time: now(), text: vc, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vg = editIndex !== null ? vd[editIndex] : null;
let vh = null;
if (editIndex !== null && vd[editIndex]) {
const vi = vd[editIndex];
const vj = (vi.text || "") !== (vc || "") || (vi.photo || null) !== (currentPhoto || null) || (vi.video || null) !== (currentVideo || null) || (vi.pdf || null) !== (currentPdf || null) || (vi.audio || null) !== (currentAudio || null);
if (vj) {
vf.edited = true;
vd[editIndex] = vf;
vh = vg;
}
}
else {
vd.push(vf);
}
if (vd.includes(vf) && !!vc && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vf.ls = lsNameNow(textEndingOf(vc));
if (!saveEntries(vd, () => { restoreDraft(ve); renderList(); }))
return false;
if (vd.includes(vf) && (vf.ls || vh))
keepTextFile(vf, vh);
clearComposer();
renderList(vd);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vk) {
editIndex = vk.editIndex;
messageBox.value = vk.text;
currentPhoto = vk.photo;
currentVideo = vk.video;
currentVideoThumb = vk.videoThumb;
currentPdf = vk.pdf;
currentPdfName = vk.pdfName;
currentAudio = vk.audio;
currentAudioMeta = vk.audioMeta;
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
openEditor(vk.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vl) => {
for (const vm of vl)
for (const vn of vm)
lsNames.add(vn);
}).catch(() => { });
async function moveMediaToBlobs(vo) {
for (const vp of vo) {
if (typeof vp[1] !== "string" || !vp[1].startsWith("data:"))
continue;
vp[1] = dataUrlToBlob(vp[1]);
await LainDB.put(vp[0], vp[1]).catch(() => { });
}
let vq = [];
try {
vq = await LainDB.all("lm");
}
catch {
vq = [];
}
for (const [vr, vs] of vq) {
if (!vs || typeof vs.data !== "string" || !vs.data.startsWith("data:"))
continue;
await LainDB.put(vr, { mime: vs.mime, data: dataUrlToBlob(vs.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vt) => {
if (vt) {
mediaOk = true;
await moveMediaToBlobs(vt);
for (const [vu, vw] of vt) {
if (vw instanceof Blob)
addMedia(vu, vw);
}
}
try {
await startPosts(vt);
}
catch {
postsBackend = "local";
}
renderList();
});
