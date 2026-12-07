const APP_VERSION = "0.1.223";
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
function lsNameNow(aa = ".lt") {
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
function linkPreviewFor(ii) {
const ij = /https:\/\/[^\s<>"']+/.exec(ii || "");
if (!ij)
return null;
const ik = ij[0].replace(/[.,;:!?)]+$/, "");
let il = "";
try {
il = new URL(ik).hostname;
}
catch (im) {
return null;
}
if (!il)
return null;
const io = document.createElement("div");
io.className = "linkPreview";
const ip = document.createElement("a");
ip.className = "linkPreviewPic";
ip.href = ik;
ip.target = "_blank";
ip.rel = "noopener noreferrer";
ip.setAttribute("aria-label", t("openLink"));
const iq = document.createElement("img");
iq.src = "link-default.png";
iq.alt = "";
iq.width = 1200;
iq.height = 630;
iq.loading = "lazy";
ip.appendChild(iq);
const ir = document.createElement("a");
ir.className = "linkPreviewDomain";
ir.href = ik;
ir.target = "_blank";
ir.rel = "noopener noreferrer";
ir.textContent = il;
io.append(ip, ir);
return io;
}
function renderList(is) {
stopAudioTrack();
const iu = is || loadEntries();
nextCapsuleAt = Math.min(...iu.map((iw) => { const ix = capsuleOf(iw.text); return ix && Date.now() < ix.opens.getTime() ? ix.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iu.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iy = document.createDocumentFragment();
iu.map((iz, iA) => ({ e: iz, i: iA })).forEach(({ e: iB, i: iC }) => {
const iD = document.createElement("div");
iD.className = "entry";
const iE = capsuleOf(iB.text);
if (iE && capsuleLocked(iB.text)) {
const iF = isSealed(iB.text);
iD.classList.add("locked");
iD.appendChild(userPostHeader({ time: iB.time, edited: iB.edited }));
const iG = document.createElement("div");
iG.className = "capsuleNote";
iG.textContent = iF && Date.now() >= iE.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iE.opens);
iD.appendChild(iG);
iy.appendChild(makeSwipeable(iD, () => deleteEntry(iC), () => { if (!iF)
editEntry(iC); }));
return;
}
iD.appendChild(userPostHeader(Object.assign({}, iB, { text: visibleText(iB.text) })));
if (safeMedia(iB.photo, "image")) {
const iH = document.createElement("img");
iH.src = safeMedia(iB.photo, "image");
iH.alt = t("photoInPost");
iH.className = "postMedia";
iD.classList.add("hasMedia");
iD.appendChild(iH);
}
if (safeMedia(iB.video, "video")) {
const iI = document.createElement("video");
iI.src = videoSrc(safeMedia(iB.video, "video"));
iI.controls = true;
iI.preload = "metadata";
if (safeMedia(iB.videoThumb, "image"))
iI.poster = safeMedia(iB.videoThumb, "image");
else
queuePoster(iI, safeMedia(iB.video, "video"));
iI.playsInline = true;
iI.className = "postVideo postMedia";
iD.classList.add("hasMedia");
iD.appendChild(iI);
}
const iJ = pdfLinkFor(iB);
if (iJ) {
iD.appendChild(pdfPreviewFor(iB));
iD.appendChild(iJ);
}
const iK = audioCardFor(iB);
if (iK)
iD.appendChild(iK);
const iL = visibleText(iB.text);
if (!safeMedia(iB.photo, "image") && !safeMedia(iB.video, "video")) {
const iM = linkPreviewFor(iL);
if (iM)
iD.appendChild(iM);
}
if (iL) {
const iN = document.createElement("div");
iN.className = "text";
renderLainScript(iN, iL);
iD.appendChild(iN);
const iO = mailWarningFor(iL);
if (iO)
iD.appendChild(iO);
iD.appendChild(userPostFooter(iL));
}
if (iB.emojis && iB.emojis.length) {
const iP = document.createElement("div");
iP.className = "emojis";
iP.textContent = iB.emojis.join(" ");
iD.appendChild(iP);
}
iy.appendChild(makeSwipeable(iD, () => deleteEntry(iC), () => editEntry(iC)));
});
postList.appendChild(iy);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iQ) {
editArea.value = iQ;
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
function editEntry(iR) {
const iS = loadEntries()[iR];
if (!iS)
return;
editIndex = iR;
const iT = [iS.text || "", ...(iS.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iS.photo || null;
currentVideo = iS.video || null;
currentVideoThumb = safeMedia(iS.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iS.pdf) || null;
currentPdfName = iS.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iS.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iS.audioName || "", title: iS.audioTitle || "", artist: iS.audioArtist || "", album: iS.audioAlbum || "", year: iS.audioYear || "", duration: iS.audioDuration || 0, cover: safeMedia(iS.audioCover, "image") || null } : null;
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
openEditor(iT);
}
function deleteEntry(iU) {
const iV = loadEntries();
const iW = iV[iU];
iV.splice(iU, 1);
const iX = () => { if (iW && iW.ls)
LainDB.del(iW.ls, "scripts").catch(() => { }); };
saveEntries(iV, () => renderList(), iX);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iY = messageBox.scrollHeight;
const iZ = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iY, iZ) + "px";
messageBox.style.overflowY = iY > iZ ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const i_ = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !i_;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(i$) {
const ja = i$ || new Date();
const jb = ja.toLocaleDateString("en-GB", { weekday: "short" });
const jc = ja.toLocaleDateString("en-GB", { month: "short" });
const jd = ja.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jb + " " + ja.getDate() + ". " + jc + " " + ja.getFullYear() + " @ " + jd;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(je) { return je.charAt(0).toUpperCase() + je.slice(1); }
function dateTextOnScreen(jf) {
if (isEnglish())
return now(jf);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jf);
}
function timeOnScreen(jg) {
const jh = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jg || "");
const ji = jh ? MONTHS_EN.indexOf(jh[2]) : -1;
if (!jh || ji < 0 || isEnglish())
return jg;
const jj = (+jh[4] % 12) + (jh[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jh[3], ji, +jh[1], jj, +jh[5]));
}
function monthOnScreen(jk) {
if (isEnglish())
return MONTH_NAMES[jk];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jk, 1)));
}
function dayOnScreen(jl, jm, jn) {
if (isEnglish())
return jn + " " + MONTHS_EN[jm - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jl, jm - 1, jn));
}
function shrinkPhoto(jo) {
return new Promise((jp, jq) => {
const jr = URL.createObjectURL(jo);
const js = new Image();
js.onload = () => {
const jt = 900;
const ju = Math.min(1, jt / Math.max(js.width, js.height));
const jv = document.createElement("canvas");
jv.width = Math.round(js.width * ju);
jv.height = Math.round(js.height * ju);
const jw = jv.getContext("2d");
jw.fillStyle = "#ffffff";
jw.fillRect(0, 0, jv.width, jv.height);
jw.drawImage(js, 0, 0, jv.width, jv.height);
URL.revokeObjectURL(jr);
jp(jv.toDataURL("image/jpeg", 0.8));
};
js.onerror = () => { URL.revokeObjectURL(jr); jq(); };
js.src = jr;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jx = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jx && !searchOnlyEdited)
return;
const jy = loadEntries().map((jz, jA) => ({ e: jz, i: jA })).filter(({ e: jB }) => {
if (searchOnlyEdited && !jB.edited)
return false;
if (capsuleLocked(jB.text))
return false;
if (!jx)
return true;
const jC = jB.pdf ? " open pdf " + (jB.pdfName || "") : "";
const jD = jB.audio ? " " + [jB.audioTitle, jB.audioArtist, jB.audioAlbum].filter(Boolean).join(" ") : "";
const jE = ((jB.time || "") + " " + visibleText(jB.text) + " " + (jB.emojis || []).join(" ") + jC + jD).toLowerCase();
return jE.includes(jx);
});
if (jy.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jy.forEach(({ e: jF, i: jG }) => {
const jH = document.createElement("div");
jH.className = "entry";
jH.appendChild(userPostHeader(Object.assign({}, jF, { text: visibleText(jF.text) })));
if (safeMedia(jF.photo, "image")) {
const jI = document.createElement("img");
jI.src = safeMedia(jF.photo, "image");
jI.alt = t("photoInPost");
jI.className = "postMedia";
jH.classList.add("hasMedia");
jH.appendChild(jI);
}
if (safeMedia(jF.video, "video")) {
const jJ = document.createElement("video");
jJ.src = videoSrc(safeMedia(jF.video, "video"));
jJ.controls = true;
jJ.preload = "metadata";
if (safeMedia(jF.videoThumb, "image"))
jJ.poster = safeMedia(jF.videoThumb, "image");
else
queuePoster(jJ, safeMedia(jF.video, "video"));
jJ.playsInline = true;
jJ.className = "postVideo postMedia";
jH.classList.add("hasMedia");
jH.appendChild(jJ);
}
const jK = pdfLinkFor(jF);
if (jK) {
jH.appendChild(pdfPreviewFor(jF));
jH.appendChild(jK);
}
const jL = audioCardFor(jF);
if (jL)
jH.appendChild(jL);
const jM = visibleText(jF.text);
if (!safeMedia(jF.photo, "image") && !safeMedia(jF.video, "video")) {
const jN = linkPreviewFor(jM);
if (jN)
jH.appendChild(jN);
}
if (jM) {
const jO = document.createElement("div");
jO.className = "text";
renderLainScript(jO, jM);
jH.appendChild(jO);
const jP = mailWarningFor(jM);
if (jP)
jH.appendChild(jP);
jH.appendChild(userPostFooter(jM));
}
if (jF.emojis && jF.emojis.length) {
const jQ = document.createElement("div");
jQ.className = "emojis";
jQ.textContent = jF.emojis.join(" ");
jH.appendChild(jQ);
}
searchList.appendChild(makeSwipeable(jH, () => { deleteEntry(jG); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jG); }));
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
const jR = localStorage.getItem(THEME_KEY);
return jR && Object.prototype.hasOwnProperty.call(THEME_LOOK, jR) ? jR : null;
}
catch {
return null;
}
}
function currentMode() {
const jS = document.documentElement.getAttribute("data-theme");
if (jS)
return jS;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jT) {
const jU = document.documentElement;
if (jT)
jU.setAttribute("data-theme", THEME_LOOK[jT]);
else
jU.removeAttribute("data-theme");
try {
if (jT)
localStorage.setItem(THEME_KEY, jT);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jV = currentMode();
themeBtn.innerHTML = jV === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jV === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jV === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jW) { }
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
navBtn.addEventListener("click", (jX) => {
jX.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jY) {
return jY.slice(4, 8) + jY.slice(2, 4) + jY.slice(0, 2) + jY.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jZ, j_) {
const j$ = (ka, kb) => kb.every((kc, kd) => jZ[ka + kd] === kc);
const ke = (kf, kg) => [...kg].every((kh, ki) => jZ[kf + ki] === kh.charCodeAt(0));
if (j_ === "image/jpeg")
return j$(0, [0xff, 0xd8, 0xff]);
if (j_ === "image/png")
return j$(0, [0x89, 0x50, 0x4e, 0x47]);
if (j_ === "image/gif")
return ke(0, "GIF8");
if (j_ === "image/webp")
return ke(0, "RIFF") && ke(8, "WEBP");
if (j_ === "image/heic")
return ke(4, "ftyp");
if (j_ === "application/pdf")
return ke(0, "%PDF");
if (j_ === "video/webm")
return j$(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (j_.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kj) => ke(4, kj));
return false;
}
function fileKind(kk) {
const kl = kk.name.includes(".") ? kk.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kl))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kl))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const km = MEDIA_MIME[kl];
if (!km)
return null;
const kn = km === "application/pdf" ? MAX_PDF_BYTES : km.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: km, max: kn, text: false };
}
async function renameLsFiles(ko) {
let kp = false;
const kq = [];
for (const kr of ko) {
if (typeof kr.ls === "string" && kr.ls.endsWith(".ls")) {
kr.ls = kr.ls.slice(0, -3) + ".lt";
kp = true;
}
if (typeof kr.ls === "string" && kr.ls.endsWith(".lt") && mailOf(kr.text)) {
const ks = kr.ls.slice(0, -3) + ".lmail";
kq.push([kr.ls, ks]);
kr.ls = ks;
kp = true;
}
}
for (const [kt, ku] of kq) {
const kv = await LainDB.get(kt, "scripts").catch(() => null);
if (kv !== null && kv !== undefined)
await LainDB.put(ku, kv, "scripts");
}
for (const kw of ["scripts", "LainArchive"]) {
const kx = (await LainDB.keys(kw)).filter((ky) => ky.endsWith(".ls"));
for (const kz of kx) {
const kA = await LainDB.get(kz, kw);
await LainDB.put(kz.slice(0, -3) + ".lt", kA, kw);
}
if (kx.length)
kp = true;
}
if (kp)
await LainDB.put(POSTS_KEY, ko, "posts");
for (const [kB] of kq)
await LainDB.del(kB, "scripts").catch(() => { });
for (const kC of ["scripts", "LainArchive"]) {
const kD = (await LainDB.keys(kC)).filter((kE) => kE.endsWith(".ls"));
for (const kF of kD)
await LainDB.del(kF, kC);
}
}
function makeZip(kG) {
const kH = new TextEncoder();
const kI = new Uint32Array(256);
for (let kJ = 0; kJ < 256; kJ++) {
let kK = kJ;
for (let kL = 0; kL < 8; kL++)
kK = kK & 1 ? 0xEDB88320 ^ (kK >>> 1) : kK >>> 1;
kI[kJ] = kK >>> 0;
}
const kM = (kN) => {
let kO = 0xFFFFFFFF;
for (let kP = 0; kP < kN.length; kP++)
kO = kI[(kO ^ kN[kP]) & 0xFF] ^ (kO >>> 8);
return (kO ^ 0xFFFFFFFF) >>> 0;
};
const kQ = new Date();
const kR = (kQ.getHours() << 11) | (kQ.getMinutes() << 5) | (kQ.getSeconds() >> 1);
const kS = ((kQ.getFullYear() - 1980) << 9) | ((kQ.getMonth() + 1) << 5) | kQ.getDate();
const kT = [];
const kU = [];
let kV = 0;
for (const kW of kG) {
const kX = kH.encode(kW.name);
const kY = kM(kW.data);
const kZ = kW.data.length;
const k_ = new DataView(new ArrayBuffer(30));
k_.setUint32(0, 0x04034b50, true);
k_.setUint16(4, 20, true);
k_.setUint16(6, 0x0800, true);
k_.setUint16(8, 0, true);
k_.setUint16(10, kR, true);
k_.setUint16(12, kS, true);
k_.setUint32(14, kY, true);
k_.setUint32(18, kZ, true);
k_.setUint32(22, kZ, true);
k_.setUint16(26, kX.length, true);
k_.setUint16(28, 0, true);
kT.push(new Uint8Array(k_.buffer), kX, kW.data);
const k$ = new DataView(new ArrayBuffer(46));
k$.setUint32(0, 0x02014b50, true);
k$.setUint16(4, 20, true);
k$.setUint16(6, 20, true);
k$.setUint16(8, 0x0800, true);
k$.setUint16(10, 0, true);
k$.setUint16(12, kR, true);
k$.setUint16(14, kS, true);
k$.setUint32(16, kY, true);
k$.setUint32(20, kZ, true);
k$.setUint32(24, kZ, true);
k$.setUint16(28, kX.length, true);
k$.setUint16(30, 0, true);
k$.setUint16(32, 0, true);
k$.setUint16(34, 0, true);
k$.setUint16(36, 0, true);
k$.setUint32(38, 0, true);
k$.setUint32(42, kV, true);
kU.push(new Uint8Array(k$.buffer), kX);
kV += 30 + kX.length + kZ;
}
const la = kU.reduce((lb, lc) => lb + lc.length, 0);
const ld = new DataView(new ArrayBuffer(22));
ld.setUint32(0, 0x06054b50, true);
ld.setUint16(8, kG.length, true);
ld.setUint16(10, kG.length, true);
ld.setUint32(12, la, true);
ld.setUint32(16, kV, true);
return new Blob([...kT, ...kU, new Uint8Array(ld.buffer)], { type: "application/zip" });
}
async function bytesOf(le) {
if (le instanceof Blob)
return new Uint8Array(await le.arrayBuffer());
return new Uint8Array(await (await fetch(le)).arrayBuffer());
}
function extOf(lf, lg) {
const lh = mimeOf(lf);
if (!lh)
return lg;
const lj = lh.split("/")[1] || "bin";
return "." + lj.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const lk = [];
const ll = new TextEncoder();
const ln = loadEntries();
const lo = new Set(ln.map((lp) => lp.ls).filter(Boolean));
let lq = 0;
let lr = 0;
for (const lt of ln) {
lr += 1;
const lu = "post_" + String(lr).padStart(4, "0");
if (lt.text)
lk.push(["posts/" + (lt.ls || lu + ".lt"), ll.encode(await sealText(lt.text))]);
if (lt.photo && !safeMedia(lt.photo, "image"))
lq += 1;
else if (lt.photo)
lk.push(["posts/" + lu + "_picture" + extOf(lt.photo, ".jpg"), await bytesOf(lt.photo)]);
if (lt.video && !safeMedia(lt.video, "video"))
lq += 1;
else if (lt.video)
lk.push(["posts/" + lu + "_video" + extOf(lt.video, ".mp4"), await bytesOf(lt.video)]);
if (lt.audio && !safeMedia(lt.audio, "audio"))
lq += 1;
else if (lt.audio)
lk.push(["posts/" + lu + "_sound" + extOf(lt.audio, ".mp3"), await bytesOf(lt.audio)]);
if (lt.pdf && !safePdf(lt.pdf))
lq += 1;
else if (lt.pdf)
lk.push(["posts/" + lu + "_pdf.pdf", await bytesOf(lt.pdf)]);
}
for (const lv of ["scripts", "LainArchive", "lm"]) {
let lw = [];
try {
lw = await LainDB.all(lv);
}
catch {
lw = [];
}
for (const [lx, ly] of lw) {
if (lv === "scripts" && lo.has(lx))
continue;
const lz = typeof ly === "string" ? ll.encode(ly) : await bytesOf(ly.data);
lk.push(["ScriptFiles/" + lv + "/" + lx, lz]);
}
}
return { files: lk, missing: lq };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lA) {
if (lA.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lA.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lB, lC, lD, lE) {
const lF = await crypto.subtle.importKey("raw", new TextEncoder().encode(lB), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lC, iterations: lD, hash: "SHA-256" }, lF, { name: "AES-GCM", length: 256 }, false, [lE]);
}
async function encryptBackup(lG, lH) {
const lI = new Uint8Array(BACKUP_HEADER);
lI.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lI.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lI.subarray(12, 28));
crypto.getRandomValues(lI.subarray(28, 40));
const lJ = await deriveBackupKey(lH, lI.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lK = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lI.subarray(28, 40), additionalData: lI, tagLength: 128 }, lJ, lG));
const lL = new Uint8Array(BACKUP_HEADER + lK.length);
lL.set(lI, 0);
lL.set(lK, BACKUP_HEADER);
return lL;
}
async function decryptBackup(lM, lN) {
if (!isEncryptedBackup(lM))
throw new Error(t("notEncryptedBackup"));
const lO = new DataView(lM.buffer, lM.byteOffset, lM.byteLength);
const lP = lO.getUint32(8, false);
if (lP < BACKUP_MIN_ITERATIONS || lP > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lQ = lM.subarray(0, BACKUP_HEADER);
const lR = await deriveBackupKey(lN, lM.subarray(12, 28), lP, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lM.subarray(28, 40), additionalData: lQ, tagLength: 128 }, lR, lM.subarray(BACKUP_HEADER)));
}
catch {
const lS = new Error(t("wrongPassword"));
lS.wrongPassword = true;
throw lS;
}
}
function askDialog(lT) {
const lU = document.getElementById("dialogWrap");
const lV = document.getElementById("dialogCheck");
const lW = document.getElementById("dialogCheckRow");
const lX = document.getElementById("dialogPass");
const lY = document.getElementById("dialogPass2");
const lZ = document.getElementById("dialogPassWrap");
const l_ = document.getElementById("dialogPass2Wrap");
const l$ = [[document.getElementById("dialogEye"), lX], [document.getElementById("dialogEye2"), lY]];
const ma = document.getElementById("dialogNote");
const mb = document.getElementById("dialogError");
const mc = document.getElementById("dialogOk");
const md = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lT.title;
document.getElementById("dialogText").textContent = lT.text;
document.getElementById("dialogCheckLabel").textContent = lT.checkLabel || "";
lW.hidden = !lT.checkLabel;
lV.checked = !!lT.checkDefault;
mc.textContent = lT.okLabel;
md.textContent = t("cancel");
const me = () => (lT.checkLabel ? lV.checked : true);
const mf = () => {
const mg = me();
lX.disabled = !mg;
lY.disabled = !mg;
lZ.hidden = !mg;
l_.hidden = !mg || !lT.passTwice;
if (!mg) {
lX.value = "";
lY.value = "";
}
ma.textContent = lT.checkLabel ? (mg ? lT.noteOn : lT.noteOff) : "";
mb.textContent = "";
};
const mh = () => l$.forEach(([mi, mj]) => { mj.type = "password"; mi.setAttribute("aria-pressed", "false"); mi.setAttribute("aria-label", mi === l$[0][0] ? t("showPassword") : t("showRepeated")); });
mh();
mf();
mb.textContent = lT.error || "";
return new Promise((mk) => {
const ml = () => mf();
const mm = (mn) => {
const [mo, mp] = l$.find(([mq]) => mq === mn.currentTarget);
const mr = mp.type === "password";
mp.type = mr ? "text" : "password";
mo.setAttribute("aria-pressed", mr ? "true" : "false");
mo.setAttribute("aria-label", (mo === l$[0][0] ? t(mr ? "hidePassword" : "showPassword") : t(mr ? "hideRepeated" : "showRepeated")));
};
const mt = () => {
if (!me())
return mx({ password: "", encrypt: false });
if (lX.value.length < lT.minLength) {
mb.textContent = lT.tooShort;
return;
}
if (lT.passTwice && lX.value !== lY.value) {
mb.textContent = t("passwordsDoNotMatch");
return;
}
mx({ password: lX.value, encrypt: true });
};
const mu = () => mx(null);
const mv = (mw) => {
if (mw.key === "Escape")
mu();
else if (mw.key === "Enter" && mw.target.tagName === "INPUT")
mt();
};
const mx = (my) => {
lU.hidden = true;
l$.forEach(([mz]) => mz.removeEventListener("click", mm));
lV.removeEventListener("change", ml);
mc.removeEventListener("click", mt);
md.removeEventListener("click", mu);
lU.removeEventListener("keydown", mv);
lX.value = "";
lY.value = "";
mh();
mk(my);
};
l$.forEach(([mA]) => mA.addEventListener("click", mm));
lV.addEventListener("change", ml);
mc.addEventListener("click", mt);
md.addEventListener("click", mu);
lU.addEventListener("keydown", mv);
lU.hidden = false;
(me() && !lZ.hidden ? lX : mc).focus();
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
const mB = await askDialog(BACKUP_DIALOG);
if (!mB)
return;
try {
const { files: mC, missing: mD } = await backupFiles();
if (mC.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mD)
alert(t(mD === 1 ? "missingOne" : "missingMany").replace("{n}", mD));
const mE = new Date();
const mF = (mG) => String(mG).padStart(2, "0");
const mH = mF(mE.getDate()) + mF(mE.getMonth() + 1) + mE.getFullYear() + mF(mE.getHours()) + mF(mE.getMinutes()) + mF(mE.getSeconds());
const mI = makeZip(mC.map(([mJ, mK]) => ({ name: mJ, data: mK })));
let mL;
if (mB.encrypt) {
const mM = await encryptBackup(new Uint8Array(await mI.arrayBuffer()), mB.password);
mL = new File([mM], "lainBackup_" + mH + ".enc", { type: "application/octet-stream" });
}
else {
mL = new File([mI], "lainBackup_" + mH + ".zip", { type: "application/zip" });
}
await shareOrDownload(mL);
}
catch (mN) {
alert(t("backupFailed") + (mN && mN.message ? mN.message : mN));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mO) {
const mP = new DataView(mO.buffer, mO.byteOffset, mO.byteLength);
const mQ = 1024 * 1024 * 1024;
let mR = mQ;
let mS = -1;
for (let mT = mO.length - 22; mT >= Math.max(0, mO.length - 22 - 65557); mT--) {
if (mP.getUint32(mT, true) === 0x06054b50) {
mS = mT;
break;
}
}
if (mS < 0)
throw new Error(t("notBackupZip"));
const mU = mP.getUint16(mS + 10, true);
let mV = mP.getUint32(mS + 16, true);
const mW = new TextDecoder();
const mX = new Map();
const mY = (mZ, m_) => { if (mZ < 0 || mZ + m_ > mO.length)
throw new Error(t("zipDamaged")); };
for (let m$ = 0; m$ < mU; m$++) {
mY(mV, 46);
if (mP.getUint32(mV, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const na = mP.getUint16(mV + 10, true);
const nb = mP.getUint32(mV + 20, true);
const nc = mP.getUint32(mV + 24, true);
if (nc > mR)
throw new Error(t("backupTooLarge"));
const nd = mP.getUint16(mV + 28, true);
const ne = mP.getUint16(mV + 30, true);
const nf = mP.getUint16(mV + 32, true);
const ng = mP.getUint32(mV + 42, true);
mY(mV + 46, nd);
const nh = mW.decode(mO.subarray(mV + 46, mV + 46 + nd));
mV += 46 + nd + ne + nf;
mY(ng, 30);
if (mP.getUint32(ng, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const ni = ng + 30 + mP.getUint16(ng + 26, true) + mP.getUint16(ng + 28, true);
mY(ni, nb);
const nj = mO.subarray(ni, ni + nb);
if (na === 0) {
mR -= nj.length;
mX.set(nh, nj);
}
else if (na === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nk = new Blob([nj]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nm = [];
let nn = 0;
for (;;) {
const { done: no, value: np } = await nk.read();
if (no)
break;
nn += np.length;
if (nn > nc || nn > mR)
throw new Error(t("zipDamagedLarge"));
nm.push(np);
}
mR -= nn;
const nq = new Uint8Array(nn);
let nr = 0;
for (const ns of nm) {
nq.set(ns, nr);
nr += ns.length;
}
mX.set(nh, nq);
}
else
throw new Error(t("compressionUnsupported"));
}
return mX;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(nt) {
const nu = nt.slice(nt.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nu] || "application/octet-stream";
}
function bytesToDataUrl(nv, nw) {
return new Promise((nx, ny) => {
const nz = new FileReader();
nz.onload = () => nx(nz.result);
nz.onerror = () => ny(nz.error);
nz.readAsDataURL(new Blob([nv], { type: nw }));
});
}
async function restoreBackup(nA) {
try {
let nB = new Uint8Array(await nA.arrayBuffer());
if (isEncryptedBackup(nB)) {
const nC = new DataView(nB.buffer, nB.byteOffset, nB.byteLength).getUint32(8, false);
if (nC < BACKUP_MIN_ITERATIONS || nC > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nD = "";
for (;;) {
const nE = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nD });
if (!nE)
return;
try {
nB = await decryptBackup(nB, nE.password);
break;
}
catch (nF) {
if (!nF.wrongPassword)
throw nF;
nD = nF.message;
}
}
}
const nG = await readZip(nB);
const nH = loadEntries();
const nI = new Set(nH.map((nJ) => nJ.ls).filter(Boolean));
const nK = new TextDecoder();
const nL = [];
const nM = [];
const nN = new Map();
const nO = [];
let nP = 0;
const nQ = (nR) => {
if (!nN.has(nR))
nN.set(nR, { id: nR, text: "", media: {} });
return nN.get(nR);
};
for (const [nS, nT] of nG) {
let nU;
if (nS.includes("..") || nS.startsWith("/")) {
nP += 1;
continue;
}
if ((nU = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(lt|lmail)$/.exec(nS))) {
const nV = nS.slice(6);
if (nI.has(nV))
continue;
const nW = nU[1], nX = nU[2];
const nY = new Date(+nW.slice(4), +nW.slice(2, 4) - 1, +nW.slice(0, 2), +nX.slice(0, 2), +nX.slice(2, 4), +nX.slice(4, 6));
const nZ = nK.decode(nT);
nL.push([nV, nZ]);
nM.push({ time: now(nY), text: await openText(nZ), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nV });
}
else if ((nU = /^posts\/(post_\d{4})\.lt$/.exec(nS))) {
nQ(nU[1]).text = nK.decode(nT);
}
else if ((nU = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nS))) {
nQ(nU[1]).media[nU[2]] = { bytes: nT, name: nS.slice(nS.lastIndexOf("/") + 1) };
}
else if ((nU = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nS))) {
nO.push([nU[2], nU[1], nT]);
}
else {
nP += 1;
}
}
const n_ = [];
for (const n$ of [...nN.keys()].sort()) {
const oa = nN.get(n$);
const ob = { time: now(), text: await openText(oa.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oc = oa.media;
if (oc.picture)
ob.photo = await bytesToDataUrl(oc.picture.bytes, backupMime(oc.picture.name));
if (oc.video)
ob.video = await bytesToDataUrl(oc.video.bytes, backupMime(oc.video.name));
if (oc.sound) {
ob.audio = await bytesToDataUrl(oc.sound.bytes, backupMime(oc.sound.name));
ob.audioName = oc.sound.name;
}
if (oc.pdf) {
ob.pdf = await bytesToDataUrl(oc.pdf.bytes, "application/pdf");
ob.pdfName = "PDF from backup";
}
n_.push(ob);
}
let od = 0;
for (const [oe, of] of nL) {
await LainDB.put(oe, of, "scripts");
od += 1;
}
for (const [og, oh, oi] of nO) {
const oj = await LainDB.get(og, oh).catch(() => undefined);
if (oj !== undefined)
continue;
if (oh === "lm")
await LainDB.put(og, { mime: backupMime(og), data: new Blob([oi], { type: backupMime(og) }) }, "lm");
else
await LainDB.put(og, nK.decode(oi), oh);
od += 1;
}
const ol = [...nM, ...n_];
if (ol.length > 0) {
if (!saveEntries(nH.concat(ol), () => renderList()))
return;
renderList();
}
const om = [];
om.push(t(ol.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", ol.length));
om.push(t(od === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", od));
if (nP)
om.push(t(nP === 1 ? "skippedOne" : "skippedMany").replace("{n}", nP));
alert(om.join(", ") + ".");
}
catch (oo) {
alert(t("restoreFailed") + (oo && oo.message ? oo.message : oo));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const op = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (op)
restoreBackup(op);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
mail: { title: "LainMail", store: "scripts", ending: ".lmail" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(oq, or) {
return { mime: mimeOf(oq) || or, data: oq };
}
const lmAddresses = new Map();
function lmAddress(os, ot) {
if (!lmAddresses.has(os)) {
const ou = URL.createObjectURL(ot);
lmAddresses.set(os, ou);
mediaInfo.set(ou, { key: os, mime: ot.type, blob: ot });
}
return lmAddresses.get(os);
}
function codeBlocksOf(ov) {
const ow = String(ov || "").split("\n");
const ox = [];
for (let oy = 0; oy < ow.length; oy++) {
if (ow[oy].trim() !== "{{")
continue;
const oz = ow.findIndex((oA, oB) => oB > oy && oA.trim() === "}}");
if (oz > oy) {
ox.push(ow.slice(oy + 1, oz).join("\n"));
oy = oz;
}
}
return ox;
}
async function groupRows(oC) {
const oD = SCRIPT_GROUPS[oC];
let oE = [];
try {
oE = await LainDB.all(oD.store);
}
catch {
oE = [];
}
if (oD.ending)
oE = oE.filter(([oF]) => oF.endsWith(oD.ending));
const oG = new Set(loadEntries().filter((oH) => oH.ls && capsuleLocked(oH.text)).map((oI) => oI.ls));
oE = oE.filter(([oJ]) => !oG.has(oJ));
oE = await Promise.all(oE.map(async ([oK, oL]) => [oK, typeof oL === "string" ? await openText(oL) : oL]));
oE = oE.map(([oM, oN]) => [oM, oN && oN.data instanceof Blob ? { mime: oN.mime, data: lmAddress(oM, oN.data) } : oN]);
oE.sort((oO, oP) => (lsSortKey(oO[0]) < lsSortKey(oP[0]) ? 1 : -1));
if (oC !== "media" && oC !== "codes")
return oE;
const oQ = [];
for (const oR of loadEntries().reverse()) {
if (capsuleLocked(oR.text))
continue;
const oS = oR.time || "";
if (oC === "codes") {
codeBlocksOf(oR.text).forEach((oT) => oQ.push(["Code in post " + oS + ".lc", oT]));
continue;
}
if (safeMedia(oR.photo, "image"))
oQ.push(["Picture in post " + oS, mediaValue(oR.photo, "image/jpeg")]);
if (safeMedia(oR.video, "video"))
oQ.push(["Video in post " + oS, Object.assign(mediaValue(oR.video, "video/mp4"), { thumb: oR.videoThumb || null })]);
if (safePdf(oR.pdf))
oQ.push(["PDF in post " + oS, mediaValue(oR.pdf, "application/pdf")]);
if (safeMedia(oR.audio, "audio"))
oQ.push(["Music in post " + oS, Object.assign(mediaValue(oR.audio, "audio/mpeg"), { thumb: oR.audioCover || null })]);
}
return [...oQ, ...oE];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((oU, oV) => {
oU.forEach((oW) => {
if (!oW.isIntersecting)
return;
oV.unobserve(oW.target);
oW.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(oX, oY) {
return new Promise((oZ, o_) => {
const o$ = new Image();
o$.onload = () => {
const pa = Math.min(1, oY / Math.max(o$.width, o$.height));
const pb = document.createElement("canvas");
pb.width = Math.max(1, Math.round(o$.width * pa));
pb.height = Math.max(1, Math.round(o$.height * pa));
pb.getContext("2d").drawImage(o$, 0, 0, pb.width, pb.height);
oZ(pb.toDataURL("image/jpeg", 0.8));
};
o$.onerror = () => o_(new Error("no picture"));
o$.src = oX;
});
}
function thumbOf(pc) {
if (!thumbCache.has(pc.data)) {
const pd = String(pc.mime || "");
let pe;
if (pd.startsWith("image/"))
pe = Promise.resolve(pc.data);
else if (pd.startsWith("video/"))
pe = pc.thumb ? Promise.resolve(pc.thumb) : posterFor(pc.data).catch(() => videoPlaceholder());
else if (pd.startsWith("audio/"))
pe = pc.thumb ? Promise.resolve(pc.thumb) : audioPlaceholder();
else
pe = lainPdfCache.has(pc.data) ? Promise.resolve(lainPdfCache.get(pc.data)) : renderFirstPage(pc.data).then((pf) => { lainPdfCache.set(pc.data, pf); return pf; });
const pg = pe.then((ph) => scaleTo(ph, 120));
pg.catch(() => thumbCache.delete(pc.data));
thumbCache.set(pc.data, pg);
}
return thumbCache.get(pc.data);
}
function makeThumb(pi) {
const pj = document.createElement("div");
pj.className = "scriptThumb";
pj.setAttribute("aria-hidden", "true");
const pk = String(pi.mime || "").startsWith("video/") ? t("kindVideo") : String(pi.mime || "").startsWith("image/") ? t("kindPicture") : String(pi.mime || "").startsWith("audio/") ? t("music") : "PDF";
pj.__run = () => {
thumbOf(pi).then((pl) => {
const pm = document.createElement("img");
pm.alt = "";
pm.src = pl;
pj.replaceChildren(pm);
}).catch(() => { pj.textContent = pk; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pj);
else
pj.__run();
return pj;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pn) {
let po = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pn);
if (po)
return { d: +po[1], m: +po[2], y: +po[3] };
po = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pn);
if (po)
return { d: +po[1], m: MONTHS.indexOf(po[2]) + 1, y: +po[3] };
return null;
}
function previewOf(pp, pq) {
if (typeof pq === "object") {
const pr = String(pq.mime || "");
return pr.startsWith("video/") ? t("kindVideo") : pr.startsWith("image/") ? t("kindPicture") : pr.startsWith("audio/") ? t("music") : "PDF";
}
const ps = String(pq).split("\n").map((pu) => pu.trim()).filter((pv) => pv && pv !== "{{" && pv !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pw = ps || "(empty)";
return pp.endsWith(".lc") ? t("codeColon") + pw : pw;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const py of Object.keys(SCRIPT_GROUPS)) {
const pz = (await groupRows(py)).length;
const pA = document.createElement("button");
pA.type = "button";
pA.className = "scriptGroup";
pA.textContent = SCRIPT_GROUPS[py].title + " (" + pz + ")";
pA.addEventListener("click", () => { scriptsGroup = py; fillScripts(); });
scriptsList.appendChild(pA);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pB = await groupRows(scriptsGroup);
if (pB.length === 0) {
const pC = document.createElement("div");
pC.className = "scriptsEmpty";
pC.textContent = t("noFilesHere");
scriptsList.appendChild(pC);
}
let pD = null;
let pE = null;
for (const [pF, pG] of pB) {
const pH = dayOf(pF);
if (pH) {
if (pH.y !== pD) {
const pI = document.createElement("div");
pI.className = "yearMark";
pI.textContent = String(pH.y);
scriptsList.appendChild(pI);
pD = pH.y;
pE = null;
}
const pJ = pH.y * 10000 + pH.m * 100 + pH.d;
if (pJ !== pE) {
const pK = document.createElement("div");
pK.className = "dayMark";
pK.textContent = dayOnScreen(pH.y, pH.m, pH.d);
scriptsList.appendChild(pK);
pE = pJ;
}
}
const pL = typeof pG === "object";
const pM = document.createElement("div");
pM.className = pL ? "scriptRow mediaRow" : "scriptRow";
const pN = document.createElement("div");
pN.className = "scriptMain";
pN.addEventListener("click", () => {
if (pL)
openMediaFile(pF, pG);
else
openScriptFile(pF, pG);
});
const pO = document.createElement("div");
pO.className = "scriptPreview";
pO.textContent = previewOf(pF, pG);
const pP = document.createElement("span");
pP.className = "scriptName";
pP.textContent = pF;
pN.append(pO, pP);
const pQ = document.createElement("span");
pQ.className = "md-codeTools";
const pR = document.createElement("button");
pR.type = "button";
pR.setAttribute("aria-label", t("downloadWord") + pF);
pR.innerHTML = CODE_ICON_DOWNLOAD;
pR.addEventListener("click", async () => {
if (pL) {
const pS = await (await fetch(pG.data)).blob();
shareOrDownload(new File([pS], pF, { type: pG.mime }));
}
else {
shareOrDownload(new File([pG], pF, { type: "text/plain" }));
}
});
pQ.appendChild(pR);
if (pL)
pM.append(makeThumb(pG));
pM.append(pN, pQ);
scriptsList.appendChild(pM);
}
}
function openScriptFile(pT, pU) {
const pV = document.createElement("div");
pV.className = "text";
const pW = document.createElement("div");
pW.className = "scriptFileTitle";
pW.textContent = pT;
pV.appendChild(pW);
if (pT.endsWith(".lc")) {
const pX = document.createElement("code");
pX.textContent = String(pU);
const pY = document.createElement("pre");
pY.className = "md-code language-arm";
pY.appendChild(pX);
pV.appendChild(codeBox(pY, pX));
}
else {
renderLainScript(pV, String(pU));
}
openFullPanel(pV);
}
function openMediaFile(pZ, p_) {
const p$ = document.createElement("div");
p$.className = "text";
const qa = document.createElement("div");
qa.className = "scriptFileTitle";
qa.textContent = pZ;
p$.appendChild(qa);
const qb = safeMedia(p_.data, "image");
const qc = safeMedia(p_.data, "video");
const qd = safeMedia(p_.data, "audio");
const qe = safePdf(p_.data);
if (p_.mime.startsWith("video/") && qc) {
const qf = document.createElement("video");
qf.className = "codeFullMedia";
qf.controls = true;
qf.playsInline = true;
qf.src = videoSrc(qc);
p$.appendChild(qf);
}
else if (p_.mime.startsWith("image/") && qb) {
const qg = document.createElement("img");
qg.className = "codeFullMedia";
qg.alt = pZ;
qg.src = qb;
p$.appendChild(qg);
}
else if (p_.mime.startsWith("audio/") && qd) {
const qh = document.createElement("audio");
qh.controls = true;
qh.src = videoSrc(qd);
p$.appendChild(qh);
}
else if (p_.mime === "application/pdf" && qe) {
const qi = document.createElement("iframe");
qi.className = "scriptPdf";
qi.title = pZ;
qi.src = qe;
p$.appendChild(qi);
}
else {
const qj = document.createElement("p");
qj.textContent = t("fileNotShown");
p$.appendChild(qj);
}
openFullPanel(p$);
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
const qk = txtInput.files[0];
txtInput.value = "";
if (!qk)
return;
scriptsMsg.textContent = "";
const ql = fileKind(qk);
if (!ql) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qk.size > ql.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(ql.max / (1024 * 1024) * 10) / 10);
return;
}
if (ql.text) {
const qm = new Uint8Array(await qk.slice(0, 8192).arrayBuffer());
if (qm.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qk.slice(0, 16).arrayBuffer()), ql.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", ql.mime);
return;
}
try {
const qn = lsNameNow(ql.ext);
if (ql.ext === ".lm") {
await LainDB.put(qn, { mime: ql.mime, data: new Blob([qk], { type: ql.mime }) }, "lm");
}
else {
await LainDB.put(qn, await qk.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qo) => {
qo.stopPropagation();
const qp = plusMenu.hidden;
plusMenu.hidden = !qp;
plusBtn.setAttribute("aria-expanded", String(qp));
closeSettings();
});
plusMenu.addEventListener("click", (qq) => {
if (qq.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qs) => {
if (!plusMenu.contains(qs.target) && qs.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qt = document.getElementById("capsuleWrap");
const qu = document.getElementById("capsuleDate");
const qv = document.getElementById("capsuleTime");
const qw = document.getElementById("capsuleError");
const qx = document.getElementById("capsuleOk");
const qy = document.getElementById("capsuleRemove");
const qz = document.getElementById("capsuleCancel");
const qA = capsuleOf(messageBox.value);
qu.value = (qA ? qA.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qv.value = qA && qA.hasTime ? qA.opens.toTimeString().slice(0, 5) : "00:00";
qy.hidden = !qA;
qw.textContent = "";
const qB = () => {
qt.hidden = true;
qx.removeEventListener("click", qC);
qy.removeEventListener("click", qF);
qz.removeEventListener("click", qB);
};
const qC = () => {
const qD = visibleText(messageBox.value);
if (!qD.trim()) {
qw.textContent = t("writeThenTime");
return;
}
const qE = new Date(qu.value + "T" + (qv.value || "00:00"));
if (!qu.value || isNaN(qE.getTime())) {
qw.textContent = t("chooseDate");
return;
}
if (qE.getTime() <= Date.now()) {
qw.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qu.value + (qv.value ? " " + qv.value : "") + "]\n" + qD;
messageBox.dispatchEvent(new Event("input"));
qB();
};
const qF = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qB();
};
qx.addEventListener("click", qC);
qy.addEventListener("click", qF);
qz.addEventListener("click", qB);
qt.hidden = false;
qu.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qG) {
const qH = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qG || "");
if (!qH)
return null;
const qI = MONTH_NAMES.findIndex((qJ) => qJ.slice(0, 3) === qH[2].slice(0, 3));
return qI < 0 ? null : { year: +qH[3], month: qI };
}
function bookEl(qK, qL, qM) {
const qN = document.createElement(qK);
if (qL)
qN.className = qL;
if (qM !== undefined)
qN.textContent = qM;
return qN;
}
async function printMonthlyBook(qO) {
const [qP, qQ] = qO.split("-").map(Number);
const qR = loadEntries().filter((qS) => {
const qT = monthOfTime(qS.time);
return qT && qT.year === qP && qT.month === qQ - 1 && !capsuleLocked(qS.text);
});
const qU = document.getElementById("bookError");
if (!qR.length) {
qU.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qQ - 1)).replace("{y}", qP);
return false;
}
const qV = document.getElementById("bookView");
qV.textContent = "";
const qW = bookEl("div", "bookCover");
qW.appendChild(bookEl("h1", "", "Wired"));
qW.appendChild(bookEl("h2", "", monthOnScreen(qQ - 1) + " " + qP));
qW.appendChild(bookEl("p", "", qR.length + (qR.length === 1 ? t("postOne") : t("postMany"))));
qV.appendChild(qW);
const qX = [];
for (const qY of qR) {
const qZ = bookEl("div", "bookPost");
qZ.appendChild(bookEl("div", "bookDate", timeOnScreen(qY.time)));
const q_ = visibleText(qY.text);
if (q_)
qZ.appendChild(bookEl("div", "bookText", q_));
const q$ = safeMedia(qY.photo, "image");
if (q$) {
const ra = document.createElement("img");
ra.src = q$;
ra.alt = t("photoFromPost");
qX.push(ra);
qZ.appendChild(ra);
}
const rb = [];
if (safeMedia(qY.video, "video"))
rb.push(t("videoNotPrinted"));
if (safeMedia(qY.audio, "audio"))
rb.push(t("musicNotPrinted"));
if (safePdf(qY.pdf))
rb.push(t("pdfNotPrinted"));
if (rb.length)
qZ.appendChild(bookEl("div", "bookNote", rb.join(" \u00B7 ")));
qV.appendChild(qZ);
}
await Promise.all(qX.map((rc) => (rc.decode ? rc.decode().catch(() => { }) : Promise.resolve())));
const rd = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qV.textContent = "";
window.removeEventListener("afterprint", rd);
};
window.addEventListener("afterprint", rd);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rf = document.getElementById("bookWrap");
const rg = document.getElementById("bookMonth");
const rh = document.getElementById("bookError");
const ri = document.getElementById("bookOk");
const rj = document.getElementById("bookCancel");
const rk = new Date();
rg.value = rk.getFullYear() + "-" + String(rk.getMonth() + 1).padStart(2, "0");
rh.textContent = "";
rf.hidden = false;
const rl = () => {
rf.hidden = true;
ri.removeEventListener("click", rm);
rj.removeEventListener("click", rl);
};
const rm = async () => {
if (!rg.value) {
rh.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rg.value))
rl();
};
ri.addEventListener("click", rm);
rj.addEventListener("click", rl);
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
function durationText(rn) {
const ro = Math.max(0, Math.round(rn));
if (ro < 60)
return t("lessThanMinute");
const rp = Math.floor(ro / 3600);
const rq = Math.round((ro % 3600) / 60);
const rr = (rs, rt, ru) => (rs === 1 ? t(rt) : t(ru)).replace("{n}", rs);
if (rp === 0)
return rr(rq, "aboutMinuteOne", "aboutMinuteMany");
const rv = rq === 60 ? [rp + 1, 0] : [rp, rq];
return rr(rv[0], "aboutHourOne", "aboutHourMany") + (rv[1] ? " " + rr(rv[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rw) {
const { files: rx } = await backupFiles();
const ry = makeZip(rx.map(([rz, rA]) => ({ name: rz, data: rA })));
const rB = await encryptBackup(new Uint8Array(await ry.arrayBuffer()), rw);
const rC = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rD) => "0123456789abcdefghijklmnopqrstuvwxyz"[rD % 36]).join("");
return { bytes: rB, session: rC };
}
function buildCodes(rE, rF) {
const { bytes: rG, session: rH } = rE;
const rI = Math.max(1, Math.ceil(rG.length / TRANSFER_CHUNK));
const rJ = [];
for (let rK = 0; rK < rI; rK++) {
const rL = rF === null
? "WIRED2|" + rH + "|" + (rK + 1) + "|" + rI + "|"
: "WIRED3|" + rH + "|" + (rK + 1) + "|" + rI + "|" + rF + "|";
const rM = new TextEncoder().encode(rL);
const rN = rG.subarray(rK * TRANSFER_CHUNK, (rK + 1) * TRANSFER_CHUNK);
const rO = new Uint8Array(rM.length + rN.length);
rO.set(rM, 0);
rO.set(rN, rM.length);
rJ.push(rO);
}
let rP = 0;
for (const rQ of rJ)
rP = Math.max(rP, makeQr(rQ).getModuleCount());
rJ.typeNumber = (rP - 17) / 4;
return rJ;
}
function clockText(rR) {
const rS = Math.max(0, Math.round(rR));
const rT = Math.floor(rS / 60);
const rU = rS % 60;
if (rT === 0)
return t("secOnly").replace("{s}", rU);
return t("minSec").replace("{m}", rT).replace("{s}", rU);
}
function makeQr(rV, rW = 0) {
let rX = "";
for (const rY of rV)
rX += String.fromCharCode(rY);
const rZ = qrcode(rW, "L");
rZ.addData(rX, "Byte");
rZ.make();
return rZ;
}
function codeImage(r_, r$) {
return makeQr(r_, r$).createDataURL(6, 4);
}
function codePixels(sa, sb, sc) {
const sd = sa.getModuleCount();
const se = new Uint8Array(sc * sc);
const sf = Math.floor((sc - sd * sb) / 2);
for (let sg = 0; sg < sd; sg++) {
for (let sh = 0; sh < sd; sh++) {
if (!sa.isDark(sg, sh))
continue;
for (let si = 0; si < sb; si++) {
const sj = (sf + sg * sb + si) * sc + sf + sh * sb;
se.fill(1, sj, sj + sb);
}
}
}
return se;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sk) => new Promise((sl, sm) => {
const sn = document.createElement("script");
sn.src = sk;
sn.onload = sl;
sn.onerror = () => sm(new Error("Could not load " + sk));
document.head.appendChild(sn);
}))).catch((so) => { qrLibsReady = null; throw so; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sp = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sp)
return;
let sq;
let sr;
try {
await loadQrLibs();
sq = await sealBackup(sp.password);
sr = buildCodes(sq, null);
}
catch (ss) {
alert(t("couldNotMakeCodes") + (ss && ss.message ? ss.message : ss));
return;
}
if (sr.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sr.length).replace("{t}", durationText(sr.length / TRANSFER_START_FPS))))
return;
const st = document.getElementById("transferView");
const su = document.getElementById("transferImg");
const sv = document.getElementById("transferCount");
const sw = document.getElementById("transferTestInfo");
const sx = document.getElementById("transferPlay");
const sy = document.getElementById("transferTest");
const sz = document.getElementById("transferGif");
const sA = document.getElementById("transferVideo");
const sB = document.getElementById("transferFps");
const sC = document.getElementById("transferFpsValue");
const sD = document.getElementById("transferEstimate");
const sE = sr.reduce((sF, sG) => sF + sG.length, 0) / sr.length / 1000;
let sH = TRANSFER_START_FPS;
let sI = 0;
let sJ = null;
let sK = -1;
let sL = sr;
let sM = new Map();
const sN = (sO) => {
if (!sM.has(sO))
sM.set(sO, codeImage(sL[sO], sL.typeNumber));
return sM.get(sO);
};
const sP = () => {
sv.textContent = t("frameLine").replace("{i}", sI + 1).replace("{n}", sL.length).replace("{kb}", (sH * sE).toFixed(1)).replace("{t}", clockText(sL.length / sH));
sC.textContent = sH + " fps";
sD.textContent = t(sr.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sr.length / sH)).replace("{n}", sr.length);
if (sK >= 0)
sw.textContent = t("testStep").replace("{k}", sK + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sH);
};
const sQ = (sR) => {
if (sR >= sL.length && sK >= 0) {
sW();
return;
}
sI = (sR + sL.length) % sL.length;
su.src = sN(sI);
if (sI === sL.length - 1) {
sz.hidden = false;
sA.hidden = tf().length === 0;
}
sP();
};
const sS = (sT) => {
sx.innerHTML = sT ? ICON_PAUSE : ICON_PLAY;
sx.setAttribute("aria-label", t(sT ? "pause" : "play"));
};
const sU = () => {
clearInterval(sJ);
sJ = setInterval(() => sQ(sI + 1), 1000 / sH);
sS(true);
};
const sV = () => {
clearInterval(sJ);
sJ = null;
sS(false);
};
const sW = () => {
sK++;
if (sK >= TEST_SPEEDS.length) {
sX(true);
return;
}
sH = TEST_SPEEDS[sK];
sB.value = sH;
sL = buildCodes(sq, sH);
sM = new Map();
sQ(0);
sU();
};
const sX = (sY) => {
sK = -1;
sL = sr;
sM = new Map();
sH = TRANSFER_START_FPS;
sB.value = sH;
sV();
sy.textContent = t("speedTest");
sQ(0);
sw.hidden = !sY;
sw.textContent = sY ? t("testDone") : "";
};
const sZ = () => {
sw.hidden = false;
sy.textContent = t("stopTest");
sK = -1;
sW();
};
const s_ = () => {
sV();
sK = -1;
st.hidden = true;
su.removeAttribute("src");
sz.hidden = true;
sA.hidden = true;
sw.hidden = true;
sy.textContent = t("speedTest");
};
const s$ = async () => {
sz.disabled = true;
sz.textContent = t("preparingGif");
try {
await loadQrLibs();
const ta = (makeQr(sr[0], sr.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tb = await encodeGif(ta, ta, sr.length, Math.max(2, Math.round(100 / sH)), (tc) => codePixels(makeQr(sr[tc], sr.typeNumber), TRANSFER_GIF_SCALE, ta));
tH(tb, "wired-" + sq.session + ".gif");
}
catch (td) {
alert(t("couldNotMakeGif") + (td && td.message ? td.message : td));
}
finally {
sz.disabled = false;
sz.textContent = t("downloadGif");
}
};
const te = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tf() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return te.filter((tg) => MediaRecorder.isTypeSupported(tg));
}
const th = async () => {
const ti = tf();
if (ti.length === 0) {
alert(t("videoUnsupported"));
return;
}
sA.disabled = true;
sA.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tj = (makeQr(sr[0], sr.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tk = document.createElement("canvas");
tk.width = tj;
tk.height = tj;
const tl = tk.getContext("2d");
const tm = tl.createImageData(tj, tj);
let tn = null;
let tp = null;
for (const tq of ti) {
try {
tn = new MediaRecorder(tk.captureStream(sH), { mimeType: tq, videoBitsPerSecond: 8000000 });
tp = tq;
break;
}
catch { }
}
if (!tn)
throw new Error(t("videoUnsupported"));
const tr = [];
tn.ondataavailable = (ts) => { if (ts.data && ts.data.size)
tr.push(ts.data); };
const tt = new Promise((tu) => { tn.onstop = tu; });
tn.start();
const tv = 1000 / sH;
const tw = performance.now();
for (let ty = 0; ty < sr.length; ty++) {
await new Promise((tz) => setTimeout(tz, Math.max(0, tw + ty * tv - performance.now())));
const tA = codePixels(makeQr(sr[ty], sr.typeNumber), TRANSFER_VIDEO_SCALE, tj);
const tB = tm.data;
for (let tC = 0; tC < tA.length; tC++) {
const tD = tA[tC] ? 0 : 255;
tB[tC * 4] = tD;
tB[tC * 4 + 1] = tD;
tB[tC * 4 + 2] = tD;
tB[tC * 4 + 3] = 255;
}
tl.putImageData(tm, 0, 0);
}
await new Promise((tE) => setTimeout(tE, tv));
tn.stop();
await tt;
const tF = tp.startsWith("video/mp4") ? "mp4" : "webm";
tH(new Blob(tr, { type: tp.split(";")[0] }), "wired-" + sq.session + "." + tF);
}
catch (tG) {
alert(t("couldNotMakeVideo") + (tG && tG.message ? tG.message : tG));
}
finally {
sA.disabled = false;
sA.textContent = t("downloadVideo");
}
};
const tH = (tI, tJ) => {
const tK = URL.createObjectURL(tI);
const tL = document.createElement("a");
tL.href = tK;
tL.download = tJ;
document.body.appendChild(tL);
tL.click();
tL.remove();
setTimeout(() => URL.revokeObjectURL(tK), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => sQ(sI - 1);
document.getElementById("transferNext").onclick = () => sQ(sI + 1);
sx.onclick = () => (sJ ? sV() : sU());
sy.onclick = () => (sK >= 0 ? sX(false) : sZ());
sB.oninput = () => {
if (sK >= 0) {
sB.value = sH;
return;
}
sH = Number(sB.value);
sP();
if (sJ)
sU();
};
sz.onclick = s$;
sA.onclick = th;
document.getElementById("transferClose").onclick = s_;
st.hidden = false;
sz.hidden = true;
sA.hidden = true;
sw.hidden = true;
sB.min = TRANSFER_MIN_FPS;
sB.max = TRANSFER_MAX_FPS;
sB.value = TRANSFER_START_FPS;
sQ(0);
sU();
}
async function openReceiveDevice() {
closeSettings();
const tM = document.getElementById("receiveView");
const tN = document.getElementById("receiveVideo");
const tO = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (tP) {
alert(t("cannotUseCamera"));
return;
}
let tQ;
try {
tQ = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const tR = document.createElement("canvas");
const tS = tR.getContext("2d", { willReadFrequently: true });
const tT = new Map();
let tU = 0;
let tV = null;
let tW = 0;
let tX = true;
const tY = () => {
tX = false;
tQ.getTracks().forEach((tZ) => tZ.stop());
tN.srcObject = null;
tM.hidden = true;
};
document.getElementById("receiveClose").onclick = tY;
const t_ = async () => {
tY();
let t$;
try {
const ua = [...tT.keys()].sort((ub, uc) => ub - uc).map((ud) => tT.get(ud));
t$ = new Uint8Array(ua.reduce((ue, uf) => ue + uf.length, 0));
let ug = 0;
for (const uh of ua) {
t$.set(uh, ug);
ug += uh.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([t$], "transfer.enc", { type: "application/octet-stream" }));
};
const ui = [];
let uj = null;
const uk = () => {
const ul = document.getElementById("receivePasses");
ul.replaceChildren();
for (const um of ui) {
if (!um.ended || um.firstIndex !== 1)
continue;
const un = Math.max(0.001, (um.last - um.first) / 1000);
const uo = um.seen.size > 1 ? (um.seen.size - 1) / un : 0;
const up = document.createElement("li");
up.textContent = t("passStats")
.replace("{f}", um.fps ? um.fps + " fps" : t("speedNotMarked"))
.replace("{r}", um.seen.size)
.replace("{n}", tW)
.replace("{m}", tW - um.seen.size)
.replace("{s}", uo.toFixed(1));
ul.appendChild(up);
}
};
const uq = (ur, us) => {
const ut = Date.now();
if (!uj || ur < uj.lastIndex) {
if (uj)
uj.ended = true;
uj = { fps: us, seen: new Set(), first: ut, last: ut, lastIndex: 0, firstIndex: ur, ended: false };
ui.push(uj);
uk();
}
if (us !== null)
uj.fps = us;
if (uj.seen.has(ur))
return;
uj.seen.add(ur);
uj.lastIndex = ur;
uj.last = ut;
};
const uu = () => {
if (!uj || uj.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", ui.length)
.replace("{r}", uj.seen.size)
.replace("{n}", tW)
.replace("{m}", uj.lastIndex - uj.seen.size);
};
const uv = (uw) => {
const ux = Uint8Array.from(uw);
const uy = new TextDecoder().decode(ux.subarray(0, 48));
const uz = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(uy);
const uA = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(uy);
const uB = uz || uA;
if (!uB)
return;
const uC = uA ? +uB[4] : null;
const uD = +uB[2];
const uE = +uB[3];
if (tV === null) {
tV = uB[1];
tW = uE;
}
else if (uB[1] !== tV) {
tO.textContent = t("anotherSet");
return;
}
if (uE !== tW || uD < 1 || uD > tW)
return;
uq(uD, uC);
uu();
if (tT.has(uD))
return;
tT.set(uD, Uint8Array.from(ux.subarray(uB[0].length)));
if (tT.size === 1)
tU = Date.now();
const uF = (Date.now() - tU) / 1000;
const uG = tT.size >= 3 && tT.size < tW ? " " + t("aboutLeft").replace("{t}", durationText((tW - tT.size) * uF / tT.size)) : "";
tO.textContent = t("receivedText").replace("{k}", tT.size).replace("{n}", tW) + uG;
if (tT.size === tW && !document.getElementById("receiveMeasure").checked)
t_();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tM.hidden = false;
tO.textContent = t("lookingForCodes");
tN.srcObject = tQ;
try {
await tN.play();
}
catch { }
const uH = () => {
if (!tX)
return;
if (tN.readyState >= 2 && tN.videoWidth) {
const uI = Math.min(1, 640 / tN.videoWidth);
tR.width = Math.round(tN.videoWidth * uI);
tR.height = Math.round(tN.videoHeight * uI);
tS.drawImage(tN, 0, 0, tR.width, tR.height);
const uJ = tS.getImageData(0, 0, tR.width, tR.height);
const uK = jsQR(uJ.data, uJ.width, uJ.height);
if (uK && uK.binaryData)
uv(uK.binaryData);
}
setTimeout(uH, SCAN_INTERVAL_MS);
};
uH();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uL) => {
if (uL.target.closest(".langRow"))
return;
if (uL.target.closest("a[download]"))
return;
if (uL.target.closest("a[href$='.html']"))
return;
if (uL.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const uM = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!uM)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(uM);
});
fileInput.addEventListener("change", async () => {
const uN = fileInput.files && fileInput.files[0];
if (!uN)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (uN.type === "application/pdf") {
if (uN.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(uN);
currentPdfName = uN.name;
previewPdfName.textContent = uN.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(uN)) {
await attachSound(uN);
return;
}
if (uN.type.startsWith("video/")) {
if (uN.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const uO = await fileToDataUrl(uN);
let uP = null;
try {
uP = await withTimeout(videoThumbnail(uN), 5000);
}
catch {
uP = null;
}
currentVideo = uO;
currentVideoThumb = uP;
previewVideo.src = videoSrc(uO);
if (uP)
previewVideo.poster = uP;
else {
previewVideo.removeAttribute("poster");
posterFor(uO).catch(() => videoPlaceholder()).then((uQ) => { if (currentVideo === uO)
previewVideo.poster = uQ; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(uN);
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
const uR = messageBox.value.trim();
if (!uR && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const uS = loadEntries();
if (editIndex !== null && !uS[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const uT = composerDraft();
const uU = Object.assign({ time: now(), text: uR, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const uV = editIndex !== null ? uS[editIndex] : null;
let uW = null;
if (editIndex !== null && uS[editIndex]) {
const uX = uS[editIndex];
const uY = (uX.text || "") !== (uR || "") || (uX.photo || null) !== (currentPhoto || null) || (uX.video || null) !== (currentVideo || null) || (uX.pdf || null) !== (currentPdf || null) || (uX.audio || null) !== (currentAudio || null);
if (uY) {
uU.edited = true;
uS[editIndex] = uU;
uW = uV;
}
}
else {
uS.push(uU);
}
if (uS.includes(uU) && !!uR && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
uU.ls = lsNameNow(mailOf(uR) ? ".lmail" : ".lt");
if (!saveEntries(uS, () => { restoreDraft(uT); renderList(); }))
return false;
if (uS.includes(uU) && (uU.ls || uW))
keepTextFile(uU, uW);
clearComposer();
renderList(uS);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(uZ) {
editIndex = uZ.editIndex;
messageBox.value = uZ.text;
currentPhoto = uZ.photo;
currentVideo = uZ.video;
currentVideoThumb = uZ.videoThumb;
currentPdf = uZ.pdf;
currentPdfName = uZ.pdfName;
currentAudio = uZ.audio;
currentAudioMeta = uZ.audioMeta;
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
openEditor(uZ.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((u_) => {
for (const u$ of u_)
for (const va of u$)
lsNames.add(va);
}).catch(() => { });
async function moveMediaToBlobs(vb) {
for (const vc of vb) {
if (typeof vc[1] !== "string" || !vc[1].startsWith("data:"))
continue;
vc[1] = dataUrlToBlob(vc[1]);
await LainDB.put(vc[0], vc[1]).catch(() => { });
}
let vd = [];
try {
vd = await LainDB.all("lm");
}
catch {
vd = [];
}
for (const [ve, vf] of vd) {
if (!vf || typeof vf.data !== "string" || !vf.data.startsWith("data:"))
continue;
await LainDB.put(ve, { mime: vf.mime, data: dataUrlToBlob(vf.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vg) => {
if (vg) {
mediaOk = true;
await moveMediaToBlobs(vg);
for (const [vh, vi] of vg) {
if (vi instanceof Blob)
addMedia(vh, vi);
}
}
try {
await startPosts(vg);
}
catch {
postsBackend = "local";
}
renderList();
});
