const APP_VERSION = "0.1.224";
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
function mediaEndingOf(kk) {
if (kk === "application/pdf")
return ".lpdf";
if (kk.startsWith("image/"))
return ".lpic";
if (kk.startsWith("video/"))
return ".lvideo";
if (kk.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kl) {
const km = kl.name.includes(".") ? kl.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(km))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(km))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kn = MEDIA_MIME[km];
if (!kn)
return null;
const ko = kn === "application/pdf" ? MAX_PDF_BYTES : kn.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kn), mime: kn, max: ko, text: false };
}
async function renameLsFiles(kp) {
let kq = false;
const kr = [];
for (const ks of kp) {
if (typeof ks.ls === "string" && ks.ls.endsWith(".ls")) {
ks.ls = ks.ls.slice(0, -3) + ".lt";
kq = true;
}
if (typeof ks.ls === "string" && ks.ls.endsWith(".lt") && mailOf(ks.text)) {
const kt = ks.ls.slice(0, -3) + ".lmail";
kr.push([ks.ls, kt]);
ks.ls = kt;
kq = true;
}
}
for (const [ku, kv] of kr) {
const kw = await LainDB.get(ku, "scripts").catch(() => null);
if (kw !== null && kw !== undefined)
await LainDB.put(kv, kw, "scripts");
}
for (const kx of ["scripts", "LainArchive"]) {
const ky = (await LainDB.keys(kx)).filter((kz) => kz.endsWith(".ls"));
for (const kA of ky) {
const kB = await LainDB.get(kA, kx);
await LainDB.put(kA.slice(0, -3) + ".lt", kB, kx);
}
if (ky.length)
kq = true;
}
if (kq)
await LainDB.put(POSTS_KEY, kp, "posts");
for (const [kC] of kr)
await LainDB.del(kC, "scripts").catch(() => { });
for (const kD of ["scripts", "LainArchive"]) {
const kE = (await LainDB.keys(kD)).filter((kF) => kF.endsWith(".ls"));
for (const kG of kE)
await LainDB.del(kG, kD);
}
}
async function renameMediaFiles() {
const kH = await LainDB.all("lm");
for (const [kI, kJ] of kH) {
if (!kI.endsWith(".lm"))
continue;
const kK = mediaEndingOf(String((kJ && kJ.mime) || ""));
if (!kK)
continue;
const kL = kI.slice(0, -3) + kK;
await LainDB.put(kL, kJ, "lm");
await LainDB.del(kI, "lm");
lsNames.add(kL);
}
}
function makeZip(kM) {
const kN = new TextEncoder();
const kO = new Uint32Array(256);
for (let kP = 0; kP < 256; kP++) {
let kQ = kP;
for (let kR = 0; kR < 8; kR++)
kQ = kQ & 1 ? 0xEDB88320 ^ (kQ >>> 1) : kQ >>> 1;
kO[kP] = kQ >>> 0;
}
const kS = (kT) => {
let kU = 0xFFFFFFFF;
for (let kV = 0; kV < kT.length; kV++)
kU = kO[(kU ^ kT[kV]) & 0xFF] ^ (kU >>> 8);
return (kU ^ 0xFFFFFFFF) >>> 0;
};
const kW = new Date();
const kX = (kW.getHours() << 11) | (kW.getMinutes() << 5) | (kW.getSeconds() >> 1);
const kY = ((kW.getFullYear() - 1980) << 9) | ((kW.getMonth() + 1) << 5) | kW.getDate();
const kZ = [];
const k_ = [];
let k$ = 0;
for (const la of kM) {
const lb = kN.encode(la.name);
const lc = kS(la.data);
const ld = la.data.length;
const le = new DataView(new ArrayBuffer(30));
le.setUint32(0, 0x04034b50, true);
le.setUint16(4, 20, true);
le.setUint16(6, 0x0800, true);
le.setUint16(8, 0, true);
le.setUint16(10, kX, true);
le.setUint16(12, kY, true);
le.setUint32(14, lc, true);
le.setUint32(18, ld, true);
le.setUint32(22, ld, true);
le.setUint16(26, lb.length, true);
le.setUint16(28, 0, true);
kZ.push(new Uint8Array(le.buffer), lb, la.data);
const lf = new DataView(new ArrayBuffer(46));
lf.setUint32(0, 0x02014b50, true);
lf.setUint16(4, 20, true);
lf.setUint16(6, 20, true);
lf.setUint16(8, 0x0800, true);
lf.setUint16(10, 0, true);
lf.setUint16(12, kX, true);
lf.setUint16(14, kY, true);
lf.setUint32(16, lc, true);
lf.setUint32(20, ld, true);
lf.setUint32(24, ld, true);
lf.setUint16(28, lb.length, true);
lf.setUint16(30, 0, true);
lf.setUint16(32, 0, true);
lf.setUint16(34, 0, true);
lf.setUint16(36, 0, true);
lf.setUint32(38, 0, true);
lf.setUint32(42, k$, true);
k_.push(new Uint8Array(lf.buffer), lb);
k$ += 30 + lb.length + ld;
}
const lg = k_.reduce((lh, lj) => lh + lj.length, 0);
const lk = new DataView(new ArrayBuffer(22));
lk.setUint32(0, 0x06054b50, true);
lk.setUint16(8, kM.length, true);
lk.setUint16(10, kM.length, true);
lk.setUint32(12, lg, true);
lk.setUint32(16, k$, true);
return new Blob([...kZ, ...k_, new Uint8Array(lk.buffer)], { type: "application/zip" });
}
async function bytesOf(ll) {
if (ll instanceof Blob)
return new Uint8Array(await ll.arrayBuffer());
return new Uint8Array(await (await fetch(ll)).arrayBuffer());
}
function extOf(ln, lo) {
const lp = mimeOf(ln);
if (!lp)
return lo;
const lq = lp.split("/")[1] || "bin";
return "." + lq.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const lr = [];
const lt = new TextEncoder();
const lu = loadEntries();
const lv = new Set(lu.map((lw) => lw.ls).filter(Boolean));
let lx = 0;
let ly = 0;
for (const lz of lu) {
ly += 1;
const lA = "post_" + String(ly).padStart(4, "0");
if (lz.text)
lr.push(["posts/" + (lz.ls || lA + ".lt"), lt.encode(await sealText(lz.text))]);
if (lz.photo && !safeMedia(lz.photo, "image"))
lx += 1;
else if (lz.photo)
lr.push(["posts/" + lA + "_picture" + extOf(lz.photo, ".jpg"), await bytesOf(lz.photo)]);
if (lz.video && !safeMedia(lz.video, "video"))
lx += 1;
else if (lz.video)
lr.push(["posts/" + lA + "_video" + extOf(lz.video, ".mp4"), await bytesOf(lz.video)]);
if (lz.audio && !safeMedia(lz.audio, "audio"))
lx += 1;
else if (lz.audio)
lr.push(["posts/" + lA + "_sound" + extOf(lz.audio, ".mp3"), await bytesOf(lz.audio)]);
if (lz.pdf && !safePdf(lz.pdf))
lx += 1;
else if (lz.pdf)
lr.push(["posts/" + lA + "_pdf.pdf", await bytesOf(lz.pdf)]);
}
for (const lB of ["scripts", "LainArchive", "lm"]) {
let lC = [];
try {
lC = await LainDB.all(lB);
}
catch {
lC = [];
}
for (const [lD, lE] of lC) {
if (lB === "scripts" && lv.has(lD))
continue;
if (lB === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lD))
continue;
const lF = typeof lE === "string" ? lt.encode(lE) : await bytesOf(lE.data);
lr.push(["ScriptFiles/" + lB + "/" + lD, lF]);
}
}
return { files: lr, missing: lx };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lG) {
if (lG.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lG.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lH, lI, lJ, lK) {
const lL = await crypto.subtle.importKey("raw", new TextEncoder().encode(lH), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lI, iterations: lJ, hash: "SHA-256" }, lL, { name: "AES-GCM", length: 256 }, false, [lK]);
}
async function encryptBackup(lM, lN) {
const lO = new Uint8Array(BACKUP_HEADER);
lO.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lO.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lO.subarray(12, 28));
crypto.getRandomValues(lO.subarray(28, 40));
const lP = await deriveBackupKey(lN, lO.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lQ = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lO.subarray(28, 40), additionalData: lO, tagLength: 128 }, lP, lM));
const lR = new Uint8Array(BACKUP_HEADER + lQ.length);
lR.set(lO, 0);
lR.set(lQ, BACKUP_HEADER);
return lR;
}
async function decryptBackup(lS, lT) {
if (!isEncryptedBackup(lS))
throw new Error(t("notEncryptedBackup"));
const lU = new DataView(lS.buffer, lS.byteOffset, lS.byteLength);
const lV = lU.getUint32(8, false);
if (lV < BACKUP_MIN_ITERATIONS || lV > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lW = lS.subarray(0, BACKUP_HEADER);
const lX = await deriveBackupKey(lT, lS.subarray(12, 28), lV, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lS.subarray(28, 40), additionalData: lW, tagLength: 128 }, lX, lS.subarray(BACKUP_HEADER)));
}
catch {
const lY = new Error(t("wrongPassword"));
lY.wrongPassword = true;
throw lY;
}
}
function askDialog(lZ) {
const l_ = document.getElementById("dialogWrap");
const l$ = document.getElementById("dialogCheck");
const ma = document.getElementById("dialogCheckRow");
const mb = document.getElementById("dialogPass");
const mc = document.getElementById("dialogPass2");
const md = document.getElementById("dialogPassWrap");
const me = document.getElementById("dialogPass2Wrap");
const mf = [[document.getElementById("dialogEye"), mb], [document.getElementById("dialogEye2"), mc]];
const mg = document.getElementById("dialogNote");
const mh = document.getElementById("dialogError");
const mi = document.getElementById("dialogOk");
const mj = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lZ.title;
document.getElementById("dialogText").textContent = lZ.text;
document.getElementById("dialogCheckLabel").textContent = lZ.checkLabel || "";
ma.hidden = !lZ.checkLabel;
l$.checked = !!lZ.checkDefault;
mi.textContent = lZ.okLabel;
mj.textContent = t("cancel");
const mk = () => (lZ.checkLabel ? l$.checked : true);
const ml = () => {
const mm = mk();
mb.disabled = !mm;
mc.disabled = !mm;
md.hidden = !mm;
me.hidden = !mm || !lZ.passTwice;
if (!mm) {
mb.value = "";
mc.value = "";
}
mg.textContent = lZ.checkLabel ? (mm ? lZ.noteOn : lZ.noteOff) : "";
mh.textContent = "";
};
const mn = () => mf.forEach(([mo, mp]) => { mp.type = "password"; mo.setAttribute("aria-pressed", "false"); mo.setAttribute("aria-label", mo === mf[0][0] ? t("showPassword") : t("showRepeated")); });
mn();
ml();
mh.textContent = lZ.error || "";
return new Promise((mq) => {
const mr = () => ml();
const mt = (mu) => {
const [mv, mw] = mf.find(([mx]) => mx === mu.currentTarget);
const my = mw.type === "password";
mw.type = my ? "text" : "password";
mv.setAttribute("aria-pressed", my ? "true" : "false");
mv.setAttribute("aria-label", (mv === mf[0][0] ? t(my ? "hidePassword" : "showPassword") : t(my ? "hideRepeated" : "showRepeated")));
};
const mz = () => {
if (!mk())
return mD({ password: "", encrypt: false });
if (mb.value.length < lZ.minLength) {
mh.textContent = lZ.tooShort;
return;
}
if (lZ.passTwice && mb.value !== mc.value) {
mh.textContent = t("passwordsDoNotMatch");
return;
}
mD({ password: mb.value, encrypt: true });
};
const mA = () => mD(null);
const mB = (mC) => {
if (mC.key === "Escape")
mA();
else if (mC.key === "Enter" && mC.target.tagName === "INPUT")
mz();
};
const mD = (mE) => {
l_.hidden = true;
mf.forEach(([mF]) => mF.removeEventListener("click", mt));
l$.removeEventListener("change", mr);
mi.removeEventListener("click", mz);
mj.removeEventListener("click", mA);
l_.removeEventListener("keydown", mB);
mb.value = "";
mc.value = "";
mn();
mq(mE);
};
mf.forEach(([mG]) => mG.addEventListener("click", mt));
l$.addEventListener("change", mr);
mi.addEventListener("click", mz);
mj.addEventListener("click", mA);
l_.addEventListener("keydown", mB);
l_.hidden = false;
(mk() && !md.hidden ? mb : mi).focus();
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
const mH = await askDialog(BACKUP_DIALOG);
if (!mH)
return;
try {
const { files: mI, missing: mJ } = await backupFiles();
if (mI.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mJ)
alert(t(mJ === 1 ? "missingOne" : "missingMany").replace("{n}", mJ));
const mK = new Date();
const mL = (mM) => String(mM).padStart(2, "0");
const mN = mL(mK.getDate()) + mL(mK.getMonth() + 1) + mK.getFullYear() + mL(mK.getHours()) + mL(mK.getMinutes()) + mL(mK.getSeconds());
const mO = makeZip(mI.map(([mP, mQ]) => ({ name: mP, data: mQ })));
let mR;
if (mH.encrypt) {
const mS = await encryptBackup(new Uint8Array(await mO.arrayBuffer()), mH.password);
mR = new File([mS], "lainBackup_" + mN + ".enc", { type: "application/octet-stream" });
}
else {
mR = new File([mO], "lainBackup_" + mN + ".zip", { type: "application/zip" });
}
await shareOrDownload(mR);
}
catch (mT) {
alert(t("backupFailed") + (mT && mT.message ? mT.message : mT));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mU) {
const mV = new DataView(mU.buffer, mU.byteOffset, mU.byteLength);
const mW = 1024 * 1024 * 1024;
let mX = mW;
let mY = -1;
for (let mZ = mU.length - 22; mZ >= Math.max(0, mU.length - 22 - 65557); mZ--) {
if (mV.getUint32(mZ, true) === 0x06054b50) {
mY = mZ;
break;
}
}
if (mY < 0)
throw new Error(t("notBackupZip"));
const m_ = mV.getUint16(mY + 10, true);
let m$ = mV.getUint32(mY + 16, true);
const na = new TextDecoder();
const nb = new Map();
const nc = (nd, ne) => { if (nd < 0 || nd + ne > mU.length)
throw new Error(t("zipDamaged")); };
for (let nf = 0; nf < m_; nf++) {
nc(m$, 46);
if (mV.getUint32(m$, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const ng = mV.getUint16(m$ + 10, true);
const nh = mV.getUint32(m$ + 20, true);
const ni = mV.getUint32(m$ + 24, true);
if (ni > mX)
throw new Error(t("backupTooLarge"));
const nj = mV.getUint16(m$ + 28, true);
const nk = mV.getUint16(m$ + 30, true);
const nm = mV.getUint16(m$ + 32, true);
const nn = mV.getUint32(m$ + 42, true);
nc(m$ + 46, nj);
const no = na.decode(mU.subarray(m$ + 46, m$ + 46 + nj));
m$ += 46 + nj + nk + nm;
nc(nn, 30);
if (mV.getUint32(nn, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const np = nn + 30 + mV.getUint16(nn + 26, true) + mV.getUint16(nn + 28, true);
nc(np, nh);
const nq = mU.subarray(np, np + nh);
if (ng === 0) {
mX -= nq.length;
nb.set(no, nq);
}
else if (ng === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nr = new Blob([nq]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const ns = [];
let nt = 0;
for (;;) {
const { done: nu, value: nv } = await nr.read();
if (nu)
break;
nt += nv.length;
if (nt > ni || nt > mX)
throw new Error(t("zipDamagedLarge"));
ns.push(nv);
}
mX -= nt;
const nw = new Uint8Array(nt);
let nx = 0;
for (const ny of ns) {
nw.set(ny, nx);
nx += ny.length;
}
nb.set(no, nw);
}
else
throw new Error(t("compressionUnsupported"));
}
return nb;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nz) {
const nA = nz.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nB) => signatureMatches(nA, nB)) || null;
}
function backupMime(nC) {
const nD = nC.slice(nC.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nD] || "application/octet-stream";
}
function bytesToDataUrl(nE, nF) {
return new Promise((nG, nH) => {
const nI = new FileReader();
nI.onload = () => nG(nI.result);
nI.onerror = () => nH(nI.error);
nI.readAsDataURL(new Blob([nE], { type: nF }));
});
}
async function restoreBackup(nJ) {
try {
let nK = new Uint8Array(await nJ.arrayBuffer());
if (isEncryptedBackup(nK)) {
const nL = new DataView(nK.buffer, nK.byteOffset, nK.byteLength).getUint32(8, false);
if (nL < BACKUP_MIN_ITERATIONS || nL > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nM = "";
for (;;) {
const nN = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nM });
if (!nN)
return;
try {
nK = await decryptBackup(nK, nN.password);
break;
}
catch (nO) {
if (!nO.wrongPassword)
throw nO;
nM = nO.message;
}
}
}
const nP = await readZip(nK);
const nQ = loadEntries();
const nR = new Set(nQ.map((nS) => nS.ls).filter(Boolean));
const nT = new TextDecoder();
const nU = [];
const nV = [];
const nW = new Map();
const nX = [];
let nY = 0;
const nZ = (n_) => {
if (!nW.has(n_))
nW.set(n_, { id: n_, text: "", media: {} });
return nW.get(n_);
};
for (const [n$, oa] of nP) {
let ob;
if (n$.includes("..") || n$.startsWith("/")) {
nY += 1;
continue;
}
if ((ob = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(lt|lmail)$/.exec(n$))) {
const oc = n$.slice(6);
if (nR.has(oc))
continue;
const od = ob[1], oe = ob[2];
const of = new Date(+od.slice(4), +od.slice(2, 4) - 1, +od.slice(0, 2), +oe.slice(0, 2), +oe.slice(2, 4), +oe.slice(4, 6));
const og = nT.decode(oa);
nU.push([oc, og]);
nV.push({ time: now(of), text: await openText(og), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oc });
}
else if ((ob = /^posts\/(post_\d{4})\.lt$/.exec(n$))) {
nZ(ob[1]).text = nT.decode(oa);
}
else if ((ob = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(n$))) {
nZ(ob[1]).media[ob[2]] = { bytes: oa, name: n$.slice(n$.lastIndexOf("/") + 1) };
}
else if ((ob = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(n$))) {
nX.push([ob[2], ob[1], oa]);
}
else {
nY += 1;
}
}
const oh = [];
for (const oi of [...nW.keys()].sort()) {
const oj = nW.get(oi);
const ol = { time: now(), text: await openText(oj.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const om = oj.media;
if (om.picture)
ol.photo = await bytesToDataUrl(om.picture.bytes, backupMime(om.picture.name));
if (om.video)
ol.video = await bytesToDataUrl(om.video.bytes, backupMime(om.video.name));
if (om.sound) {
ol.audio = await bytesToDataUrl(om.sound.bytes, backupMime(om.sound.name));
ol.audioName = om.sound.name;
}
if (om.pdf) {
ol.pdf = await bytesToDataUrl(om.pdf.bytes, "application/pdf");
ol.pdfName = "PDF from backup";
}
oh.push(ol);
}
let oo = 0;
for (const [op, oq] of nU) {
await LainDB.put(op, oq, "scripts");
oo += 1;
}
for (const [or, os, ot] of nX) {
let ou = or;
if (os === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(or))
continue;
const ov = sniffMime(ot) || backupMime(or);
const ow = mediaEndingOf(ov);
if (!ow)
continue;
ou = or.slice(0, or.lastIndexOf(".")) + ow;
}
const ox = await LainDB.get(ou, os).catch(() => undefined);
if (ox !== undefined)
continue;
if (os === "lm") {
const oy = sniffMime(ot) || backupMime(or);
await LainDB.put(ou, { mime: oy, data: new Blob([ot], { type: oy }) }, "lm");
}
else
await LainDB.put(ou, nT.decode(ot), os);
oo += 1;
}
const oz = [...nV, ...oh];
if (oz.length > 0) {
if (!saveEntries(nQ.concat(oz), () => renderList()))
return;
renderList();
}
const oA = [];
oA.push(t(oz.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oz.length));
oA.push(t(oo === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oo));
if (nY)
oA.push(t(nY === 1 ? "skippedOne" : "skippedMany").replace("{n}", nY));
alert(oA.join(", ") + ".");
}
catch (oB) {
alert(t("restoreFailed") + (oB && oB.message ? oB.message : oB));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oC = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oC)
restoreBackup(oC);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc", fromPosts: "code" },
mail: { title: "LainMail", store: "scripts", ending: ".lmail" },
music: { title: "LainMusic", store: "lm", ending: ".lmusic", fromPosts: "music" },
pdf: { title: "LainPDF", store: "lm", ending: ".lpdf", fromPosts: "pdf" },
pictures: { title: "LainPictures", store: "lm", ending: ".lpic", fromPosts: "picture" },
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
video: { title: "LainVideo", store: "lm", ending: ".lvideo", fromPosts: "video" }
};
let scriptsGroup = null;
function mediaValue(oD, oE) {
return { mime: mimeOf(oD) || oE, data: oD };
}
const lmAddresses = new Map();
function lmAddress(oF, oG) {
if (!lmAddresses.has(oF)) {
const oH = URL.createObjectURL(oG);
lmAddresses.set(oF, oH);
mediaInfo.set(oH, { key: oF, mime: oG.type, blob: oG });
}
return lmAddresses.get(oF);
}
function codeBlocksOf(oI) {
const oJ = String(oI || "").split("\n");
const oK = [];
for (let oL = 0; oL < oJ.length; oL++) {
if (oJ[oL].trim() !== "{{")
continue;
const oM = oJ.findIndex((oN, oO) => oO > oL && oN.trim() === "}}");
if (oM > oL) {
oK.push(oJ.slice(oL + 1, oM).join("\n"));
oL = oM;
}
}
return oK;
}
async function groupRows(oP) {
const oQ = SCRIPT_GROUPS[oP];
let oR = [];
try {
oR = await LainDB.all(oQ.store);
}
catch {
oR = [];
}
if (oQ.ending)
oR = oR.filter(([oS]) => oS.endsWith(oQ.ending));
const oT = new Set(loadEntries().filter((oU) => oU.ls && capsuleLocked(oU.text)).map((oV) => oV.ls));
oR = oR.filter(([oW]) => !oT.has(oW));
oR = await Promise.all(oR.map(async ([oX, oY]) => [oX, typeof oY === "string" ? await openText(oY) : oY]));
oR = oR.map(([oZ, o_]) => [oZ, o_ && o_.data instanceof Blob ? { mime: o_.mime, data: lmAddress(oZ, o_.data) } : o_]);
oR.sort((o$, pa) => (lsSortKey(o$[0]) < lsSortKey(pa[0]) ? 1 : -1));
const pb = oQ.fromPosts;
if (!pb)
return oR;
const pc = [];
for (const pd of loadEntries().reverse()) {
if (capsuleLocked(pd.text))
continue;
const pe = pd.time || "";
if (pb === "code") {
codeBlocksOf(pd.text).forEach((pf) => pc.push(["Code in post " + pe + ".lc", pf]));
continue;
}
if (pb === "picture" && safeMedia(pd.photo, "image"))
pc.push(["Picture in post " + pe + ".lpic", mediaValue(pd.photo, "image/jpeg")]);
if (pb === "video" && safeMedia(pd.video, "video"))
pc.push(["Video in post " + pe + ".lvideo", Object.assign(mediaValue(pd.video, "video/mp4"), { thumb: pd.videoThumb || null })]);
if (pb === "pdf" && safePdf(pd.pdf))
pc.push(["PDF in post " + pe + ".lpdf", mediaValue(pd.pdf, "application/pdf")]);
if (pb === "music" && safeMedia(pd.audio, "audio"))
pc.push(["Music in post " + pe + ".lmusic", Object.assign(mediaValue(pd.audio, "audio/mpeg"), { thumb: pd.audioCover || null })]);
}
return [...pc, ...oR];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pg, ph) => {
pg.forEach((pi) => {
if (!pi.isIntersecting)
return;
ph.unobserve(pi.target);
pi.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pj, pk) {
return new Promise((pl, pm) => {
const pn = new Image();
pn.onload = () => {
const po = Math.min(1, pk / Math.max(pn.width, pn.height));
const pp = document.createElement("canvas");
pp.width = Math.max(1, Math.round(pn.width * po));
pp.height = Math.max(1, Math.round(pn.height * po));
pp.getContext("2d").drawImage(pn, 0, 0, pp.width, pp.height);
pl(pp.toDataURL("image/jpeg", 0.8));
};
pn.onerror = () => pm(new Error("no picture"));
pn.src = pj;
});
}
function thumbOf(pq) {
if (!thumbCache.has(pq.data)) {
const pr = String(pq.mime || "");
let ps;
if (pr.startsWith("image/"))
ps = Promise.resolve(pq.data);
else if (pr.startsWith("video/"))
ps = pq.thumb ? Promise.resolve(pq.thumb) : posterFor(pq.data).catch(() => videoPlaceholder());
else if (pr.startsWith("audio/"))
ps = pq.thumb ? Promise.resolve(pq.thumb) : audioPlaceholder();
else
ps = lainPdfCache.has(pq.data) ? Promise.resolve(lainPdfCache.get(pq.data)) : renderFirstPage(pq.data).then((pu) => { lainPdfCache.set(pq.data, pu); return pu; });
const pv = ps.then((pw) => scaleTo(pw, 120));
pv.catch(() => thumbCache.delete(pq.data));
thumbCache.set(pq.data, pv);
}
return thumbCache.get(pq.data);
}
function makeThumb(py) {
const pz = document.createElement("div");
pz.className = "scriptThumb";
pz.setAttribute("aria-hidden", "true");
const pA = String(py.mime || "").startsWith("video/") ? t("kindVideo") : String(py.mime || "").startsWith("image/") ? t("kindPicture") : String(py.mime || "").startsWith("audio/") ? t("music") : "PDF";
pz.__run = () => {
thumbOf(py).then((pB) => {
const pC = document.createElement("img");
pC.alt = "";
pC.src = pB;
pz.replaceChildren(pC);
}).catch(() => { pz.textContent = pA; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pz);
else
pz.__run();
return pz;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pD) {
let pE = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pD);
if (pE)
return { d: +pE[1], m: +pE[2], y: +pE[3] };
pE = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pD);
if (pE)
return { d: +pE[1], m: MONTHS.indexOf(pE[2]) + 1, y: +pE[3] };
return null;
}
function previewOf(pF, pG) {
if (typeof pG === "object") {
const pH = String(pG.mime || "");
return pH.startsWith("video/") ? t("kindVideo") : pH.startsWith("image/") ? t("kindPicture") : pH.startsWith("audio/") ? t("music") : "PDF";
}
const pI = String(pG).split("\n").map((pJ) => pJ.trim()).filter((pK) => pK && pK !== "{{" && pK !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pL = pI || "(empty)";
return pF.endsWith(".lc") ? t("codeColon") + pL : pL;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pM of Object.keys(SCRIPT_GROUPS)) {
const pN = (await groupRows(pM)).length;
const pO = document.createElement("button");
pO.type = "button";
pO.className = "scriptGroup";
pO.textContent = SCRIPT_GROUPS[pM].title + " (" + pN + ")";
pO.addEventListener("click", () => { scriptsGroup = pM; fillScripts(); });
scriptsList.appendChild(pO);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pP = await groupRows(scriptsGroup);
if (pP.length === 0) {
const pQ = document.createElement("div");
pQ.className = "scriptsEmpty";
pQ.textContent = t("noFilesHere");
scriptsList.appendChild(pQ);
}
let pR = null;
let pS = null;
for (const [pT, pU] of pP) {
const pV = dayOf(pT);
if (pV) {
if (pV.y !== pR) {
const pW = document.createElement("div");
pW.className = "yearMark";
pW.textContent = String(pV.y);
scriptsList.appendChild(pW);
pR = pV.y;
pS = null;
}
const pX = pV.y * 10000 + pV.m * 100 + pV.d;
if (pX !== pS) {
const pY = document.createElement("div");
pY.className = "dayMark";
pY.textContent = dayOnScreen(pV.y, pV.m, pV.d);
scriptsList.appendChild(pY);
pS = pX;
}
}
const pZ = typeof pU === "object";
const p_ = document.createElement("div");
p_.className = pZ ? "scriptRow mediaRow" : "scriptRow";
const p$ = document.createElement("div");
p$.className = "scriptMain";
p$.addEventListener("click", () => {
if (pZ)
openMediaFile(pT, pU);
else
openScriptFile(pT, pU);
});
const qa = document.createElement("div");
qa.className = "scriptPreview";
qa.textContent = previewOf(pT, pU);
const qb = document.createElement("span");
qb.className = "scriptName";
qb.textContent = pT;
p$.append(qa, qb);
const qc = document.createElement("span");
qc.className = "md-codeTools";
const qd = document.createElement("button");
qd.type = "button";
qd.setAttribute("aria-label", t("downloadWord") + pT);
qd.innerHTML = CODE_ICON_DOWNLOAD;
qd.addEventListener("click", async () => {
if (pZ) {
const qe = await (await fetch(pU.data)).blob();
shareOrDownload(new File([qe], pT, { type: pU.mime }));
}
else {
shareOrDownload(new File([pU], pT, { type: "text/plain" }));
}
});
qc.appendChild(qd);
if (pZ)
p_.append(makeThumb(pU));
p_.append(p$, qc);
scriptsList.appendChild(p_);
}
}
function openScriptFile(qf, qg) {
const qh = document.createElement("div");
qh.className = "text";
const qi = document.createElement("div");
qi.className = "scriptFileTitle";
qi.textContent = qf;
qh.appendChild(qi);
if (qf.endsWith(".lc")) {
const qj = document.createElement("code");
qj.textContent = String(qg);
const qk = document.createElement("pre");
qk.className = "md-code language-arm";
qk.appendChild(qj);
qh.appendChild(codeBox(qk, qj));
}
else {
renderLainScript(qh, String(qg));
}
openFullPanel(qh);
}
function openMediaFile(ql, qm) {
const qn = document.createElement("div");
qn.className = "text";
const qo = document.createElement("div");
qo.className = "scriptFileTitle";
qo.textContent = ql;
qn.appendChild(qo);
const qp = safeMedia(qm.data, "image");
const qq = safeMedia(qm.data, "video");
const qs = safeMedia(qm.data, "audio");
const qt = safePdf(qm.data);
if (qm.mime.startsWith("video/") && qq) {
const qu = document.createElement("video");
qu.className = "codeFullMedia";
qu.controls = true;
qu.playsInline = true;
qu.src = videoSrc(qq);
qn.appendChild(qu);
}
else if (qm.mime.startsWith("image/") && qp) {
const qv = document.createElement("img");
qv.className = "codeFullMedia";
qv.alt = ql;
qv.src = qp;
qn.appendChild(qv);
}
else if (qm.mime.startsWith("audio/") && qs) {
const qw = document.createElement("audio");
qw.controls = true;
qw.src = videoSrc(qs);
qn.appendChild(qw);
}
else if (qm.mime === "application/pdf" && qt) {
const qx = document.createElement("iframe");
qx.className = "scriptPdf";
qx.title = ql;
qx.src = qt;
qn.appendChild(qx);
}
else {
const qy = document.createElement("p");
qy.textContent = t("fileNotShown");
qn.appendChild(qy);
}
openFullPanel(qn);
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
const qz = txtInput.files[0];
txtInput.value = "";
if (!qz)
return;
scriptsMsg.textContent = "";
const qA = fileKind(qz);
if (!qA) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qz.size > qA.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qA.max / (1024 * 1024) * 10) / 10);
return;
}
if (qA.text) {
const qB = new Uint8Array(await qz.slice(0, 8192).arrayBuffer());
if (qB.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qz.slice(0, 16).arrayBuffer()), qA.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qA.mime);
return;
}
try {
const qC = lsNameNow(qA.ext);
if (!qA.text) {
await LainDB.put(qC, { mime: qA.mime, data: new Blob([qz], { type: qA.mime }) }, "lm");
}
else {
await LainDB.put(qC, await qz.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qD) => {
qD.stopPropagation();
const qE = plusMenu.hidden;
plusMenu.hidden = !qE;
plusBtn.setAttribute("aria-expanded", String(qE));
closeSettings();
});
plusMenu.addEventListener("click", (qF) => {
if (qF.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qG) => {
if (!plusMenu.contains(qG.target) && qG.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qH = document.getElementById("capsuleWrap");
const qI = document.getElementById("capsuleDate");
const qJ = document.getElementById("capsuleTime");
const qK = document.getElementById("capsuleError");
const qL = document.getElementById("capsuleOk");
const qM = document.getElementById("capsuleRemove");
const qN = document.getElementById("capsuleCancel");
const qO = capsuleOf(messageBox.value);
qI.value = (qO ? qO.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qJ.value = qO && qO.hasTime ? qO.opens.toTimeString().slice(0, 5) : "00:00";
qM.hidden = !qO;
qK.textContent = "";
const qP = () => {
qH.hidden = true;
qL.removeEventListener("click", qQ);
qM.removeEventListener("click", qT);
qN.removeEventListener("click", qP);
};
const qQ = () => {
const qR = visibleText(messageBox.value);
if (!qR.trim()) {
qK.textContent = t("writeThenTime");
return;
}
const qS = new Date(qI.value + "T" + (qJ.value || "00:00"));
if (!qI.value || isNaN(qS.getTime())) {
qK.textContent = t("chooseDate");
return;
}
if (qS.getTime() <= Date.now()) {
qK.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qI.value + (qJ.value ? " " + qJ.value : "") + "]\n" + qR;
messageBox.dispatchEvent(new Event("input"));
qP();
};
const qT = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qP();
};
qL.addEventListener("click", qQ);
qM.addEventListener("click", qT);
qN.addEventListener("click", qP);
qH.hidden = false;
qI.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qU) {
const qV = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qU || "");
if (!qV)
return null;
const qW = MONTH_NAMES.findIndex((qX) => qX.slice(0, 3) === qV[2].slice(0, 3));
return qW < 0 ? null : { year: +qV[3], month: qW };
}
function bookEl(qY, qZ, q_) {
const q$ = document.createElement(qY);
if (qZ)
q$.className = qZ;
if (q_ !== undefined)
q$.textContent = q_;
return q$;
}
async function printMonthlyBook(ra) {
const [rb, rc] = ra.split("-").map(Number);
const rd = loadEntries().filter((rf) => {
const rg = monthOfTime(rf.time);
return rg && rg.year === rb && rg.month === rc - 1 && !capsuleLocked(rf.text);
});
const rh = document.getElementById("bookError");
if (!rd.length) {
rh.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rc - 1)).replace("{y}", rb);
return false;
}
const ri = document.getElementById("bookView");
ri.textContent = "";
const rj = bookEl("div", "bookCover");
rj.appendChild(bookEl("h1", "", "Wired"));
rj.appendChild(bookEl("h2", "", monthOnScreen(rc - 1) + " " + rb));
rj.appendChild(bookEl("p", "", rd.length + (rd.length === 1 ? t("postOne") : t("postMany"))));
ri.appendChild(rj);
const rk = [];
for (const rl of rd) {
const rm = bookEl("div", "bookPost");
rm.appendChild(bookEl("div", "bookDate", timeOnScreen(rl.time)));
const rn = visibleText(rl.text);
if (rn)
rm.appendChild(bookEl("div", "bookText", rn));
const ro = safeMedia(rl.photo, "image");
if (ro) {
const rp = document.createElement("img");
rp.src = ro;
rp.alt = t("photoFromPost");
rk.push(rp);
rm.appendChild(rp);
}
const rq = [];
if (safeMedia(rl.video, "video"))
rq.push(t("videoNotPrinted"));
if (safeMedia(rl.audio, "audio"))
rq.push(t("musicNotPrinted"));
if (safePdf(rl.pdf))
rq.push(t("pdfNotPrinted"));
if (rq.length)
rm.appendChild(bookEl("div", "bookNote", rq.join(" \u00B7 ")));
ri.appendChild(rm);
}
await Promise.all(rk.map((rr) => (rr.decode ? rr.decode().catch(() => { }) : Promise.resolve())));
const rs = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
ri.textContent = "";
window.removeEventListener("afterprint", rs);
};
window.addEventListener("afterprint", rs);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rt = document.getElementById("bookWrap");
const ru = document.getElementById("bookMonth");
const rv = document.getElementById("bookError");
const rw = document.getElementById("bookOk");
const rx = document.getElementById("bookCancel");
const ry = new Date();
ru.value = ry.getFullYear() + "-" + String(ry.getMonth() + 1).padStart(2, "0");
rv.textContent = "";
rt.hidden = false;
const rz = () => {
rt.hidden = true;
rw.removeEventListener("click", rA);
rx.removeEventListener("click", rz);
};
const rA = async () => {
if (!ru.value) {
rv.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(ru.value))
rz();
};
rw.addEventListener("click", rA);
rx.addEventListener("click", rz);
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
function durationText(rB) {
const rC = Math.max(0, Math.round(rB));
if (rC < 60)
return t("lessThanMinute");
const rD = Math.floor(rC / 3600);
const rE = Math.round((rC % 3600) / 60);
const rF = (rG, rH, rI) => (rG === 1 ? t(rH) : t(rI)).replace("{n}", rG);
if (rD === 0)
return rF(rE, "aboutMinuteOne", "aboutMinuteMany");
const rJ = rE === 60 ? [rD + 1, 0] : [rD, rE];
return rF(rJ[0], "aboutHourOne", "aboutHourMany") + (rJ[1] ? " " + rF(rJ[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rK) {
const { files: rL } = await backupFiles();
const rM = makeZip(rL.map(([rN, rO]) => ({ name: rN, data: rO })));
const rP = await encryptBackup(new Uint8Array(await rM.arrayBuffer()), rK);
const rQ = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rR) => "0123456789abcdefghijklmnopqrstuvwxyz"[rR % 36]).join("");
return { bytes: rP, session: rQ };
}
function buildCodes(rS, rT) {
const { bytes: rU, session: rV } = rS;
const rW = Math.max(1, Math.ceil(rU.length / TRANSFER_CHUNK));
const rX = [];
for (let rY = 0; rY < rW; rY++) {
const rZ = rT === null
? "WIRED2|" + rV + "|" + (rY + 1) + "|" + rW + "|"
: "WIRED3|" + rV + "|" + (rY + 1) + "|" + rW + "|" + rT + "|";
const r_ = new TextEncoder().encode(rZ);
const r$ = rU.subarray(rY * TRANSFER_CHUNK, (rY + 1) * TRANSFER_CHUNK);
const sa = new Uint8Array(r_.length + r$.length);
sa.set(r_, 0);
sa.set(r$, r_.length);
rX.push(sa);
}
let sb = 0;
for (const sc of rX)
sb = Math.max(sb, makeQr(sc).getModuleCount());
rX.typeNumber = (sb - 17) / 4;
return rX;
}
function clockText(sd) {
const se = Math.max(0, Math.round(sd));
const sf = Math.floor(se / 60);
const sg = se % 60;
if (sf === 0)
return t("secOnly").replace("{s}", sg);
return t("minSec").replace("{m}", sf).replace("{s}", sg);
}
function makeQr(sh, si = 0) {
let sj = "";
for (const sk of sh)
sj += String.fromCharCode(sk);
const sl = qrcode(si, "L");
sl.addData(sj, "Byte");
sl.make();
return sl;
}
function codeImage(sm, sn) {
return makeQr(sm, sn).createDataURL(6, 4);
}
function codePixels(so, sp, sq) {
const sr = so.getModuleCount();
const ss = new Uint8Array(sq * sq);
const st = Math.floor((sq - sr * sp) / 2);
for (let su = 0; su < sr; su++) {
for (let sv = 0; sv < sr; sv++) {
if (!so.isDark(su, sv))
continue;
for (let sw = 0; sw < sp; sw++) {
const sx = (st + su * sp + sw) * sq + st + sv * sp;
ss.fill(1, sx, sx + sp);
}
}
}
return ss;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sy) => new Promise((sz, sA) => {
const sB = document.createElement("script");
sB.src = sy;
sB.onload = sz;
sB.onerror = () => sA(new Error("Could not load " + sy));
document.head.appendChild(sB);
}))).catch((sC) => { qrLibsReady = null; throw sC; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sD = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sD)
return;
let sE;
let sF;
try {
await loadQrLibs();
sE = await sealBackup(sD.password);
sF = buildCodes(sE, null);
}
catch (sG) {
alert(t("couldNotMakeCodes") + (sG && sG.message ? sG.message : sG));
return;
}
if (sF.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sF.length).replace("{t}", durationText(sF.length / TRANSFER_START_FPS))))
return;
const sH = document.getElementById("transferView");
const sI = document.getElementById("transferImg");
const sJ = document.getElementById("transferCount");
const sK = document.getElementById("transferTestInfo");
const sL = document.getElementById("transferPlay");
const sM = document.getElementById("transferTest");
const sN = document.getElementById("transferGif");
const sO = document.getElementById("transferVideo");
const sP = document.getElementById("transferFps");
const sQ = document.getElementById("transferFpsValue");
const sR = document.getElementById("transferEstimate");
const sS = sF.reduce((sT, sU) => sT + sU.length, 0) / sF.length / 1000;
let sV = TRANSFER_START_FPS;
let sW = 0;
let sX = null;
let sY = -1;
let sZ = sF;
let s_ = new Map();
const s$ = (ta) => {
if (!s_.has(ta))
s_.set(ta, codeImage(sZ[ta], sZ.typeNumber));
return s_.get(ta);
};
const tb = () => {
sJ.textContent = t("frameLine").replace("{i}", sW + 1).replace("{n}", sZ.length).replace("{kb}", (sV * sS).toFixed(1)).replace("{t}", clockText(sZ.length / sV));
sQ.textContent = sV + " fps";
sR.textContent = t(sF.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sF.length / sV)).replace("{n}", sF.length);
if (sY >= 0)
sK.textContent = t("testStep").replace("{k}", sY + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sV);
};
const tc = (td) => {
if (td >= sZ.length && sY >= 0) {
ti();
return;
}
sW = (td + sZ.length) % sZ.length;
sI.src = s$(sW);
if (sW === sZ.length - 1) {
sN.hidden = false;
sO.hidden = tu().length === 0;
}
tb();
};
const te = (tf) => {
sL.innerHTML = tf ? ICON_PAUSE : ICON_PLAY;
sL.setAttribute("aria-label", t(tf ? "pause" : "play"));
};
const tg = () => {
clearInterval(sX);
sX = setInterval(() => tc(sW + 1), 1000 / sV);
te(true);
};
const th = () => {
clearInterval(sX);
sX = null;
te(false);
};
const ti = () => {
sY++;
if (sY >= TEST_SPEEDS.length) {
tj(true);
return;
}
sV = TEST_SPEEDS[sY];
sP.value = sV;
sZ = buildCodes(sE, sV);
s_ = new Map();
tc(0);
tg();
};
const tj = (tk) => {
sY = -1;
sZ = sF;
s_ = new Map();
sV = TRANSFER_START_FPS;
sP.value = sV;
th();
sM.textContent = t("speedTest");
tc(0);
sK.hidden = !tk;
sK.textContent = tk ? t("testDone") : "";
};
const tl = () => {
sK.hidden = false;
sM.textContent = t("stopTest");
sY = -1;
ti();
};
const tm = () => {
th();
sY = -1;
sH.hidden = true;
sI.removeAttribute("src");
sN.hidden = true;
sO.hidden = true;
sK.hidden = true;
sM.textContent = t("speedTest");
};
const tn = async () => {
sN.disabled = true;
sN.textContent = t("preparingGif");
try {
await loadQrLibs();
const tp = (makeQr(sF[0], sF.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tq = await encodeGif(tp, tp, sF.length, Math.max(2, Math.round(100 / sV)), (tr) => codePixels(makeQr(sF[tr], sF.typeNumber), TRANSFER_GIF_SCALE, tp));
tV(tq, "wired-" + sE.session + ".gif");
}
catch (ts) {
alert(t("couldNotMakeGif") + (ts && ts.message ? ts.message : ts));
}
finally {
sN.disabled = false;
sN.textContent = t("downloadGif");
}
};
const tt = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tu() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tt.filter((tv) => MediaRecorder.isTypeSupported(tv));
}
const tw = async () => {
const ty = tu();
if (ty.length === 0) {
alert(t("videoUnsupported"));
return;
}
sO.disabled = true;
sO.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tz = (makeQr(sF[0], sF.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tA = document.createElement("canvas");
tA.width = tz;
tA.height = tz;
const tB = tA.getContext("2d");
const tC = tB.createImageData(tz, tz);
let tD = null;
let tE = null;
for (const tF of ty) {
try {
tD = new MediaRecorder(tA.captureStream(sV), { mimeType: tF, videoBitsPerSecond: 8000000 });
tE = tF;
break;
}
catch { }
}
if (!tD)
throw new Error(t("videoUnsupported"));
const tG = [];
tD.ondataavailable = (tH) => { if (tH.data && tH.data.size)
tG.push(tH.data); };
const tI = new Promise((tJ) => { tD.onstop = tJ; });
tD.start();
const tK = 1000 / sV;
const tL = performance.now();
for (let tM = 0; tM < sF.length; tM++) {
await new Promise((tN) => setTimeout(tN, Math.max(0, tL + tM * tK - performance.now())));
const tO = codePixels(makeQr(sF[tM], sF.typeNumber), TRANSFER_VIDEO_SCALE, tz);
const tP = tC.data;
for (let tQ = 0; tQ < tO.length; tQ++) {
const tR = tO[tQ] ? 0 : 255;
tP[tQ * 4] = tR;
tP[tQ * 4 + 1] = tR;
tP[tQ * 4 + 2] = tR;
tP[tQ * 4 + 3] = 255;
}
tB.putImageData(tC, 0, 0);
}
await new Promise((tS) => setTimeout(tS, tK));
tD.stop();
await tI;
const tT = tE.startsWith("video/mp4") ? "mp4" : "webm";
tV(new Blob(tG, { type: tE.split(";")[0] }), "wired-" + sE.session + "." + tT);
}
catch (tU) {
alert(t("couldNotMakeVideo") + (tU && tU.message ? tU.message : tU));
}
finally {
sO.disabled = false;
sO.textContent = t("downloadVideo");
}
};
const tV = (tW, tX) => {
const tY = URL.createObjectURL(tW);
const tZ = document.createElement("a");
tZ.href = tY;
tZ.download = tX;
document.body.appendChild(tZ);
tZ.click();
tZ.remove();
setTimeout(() => URL.revokeObjectURL(tY), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tc(sW - 1);
document.getElementById("transferNext").onclick = () => tc(sW + 1);
sL.onclick = () => (sX ? th() : tg());
sM.onclick = () => (sY >= 0 ? tj(false) : tl());
sP.oninput = () => {
if (sY >= 0) {
sP.value = sV;
return;
}
sV = Number(sP.value);
tb();
if (sX)
tg();
};
sN.onclick = tn;
sO.onclick = tw;
document.getElementById("transferClose").onclick = tm;
sH.hidden = false;
sN.hidden = true;
sO.hidden = true;
sK.hidden = true;
sP.min = TRANSFER_MIN_FPS;
sP.max = TRANSFER_MAX_FPS;
sP.value = TRANSFER_START_FPS;
tc(0);
tg();
}
async function openReceiveDevice() {
closeSettings();
const t_ = document.getElementById("receiveView");
const t$ = document.getElementById("receiveVideo");
const ua = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (ub) {
alert(t("cannotUseCamera"));
return;
}
let uc;
try {
uc = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const ud = document.createElement("canvas");
const ue = ud.getContext("2d", { willReadFrequently: true });
const uf = new Map();
let ug = 0;
let uh = null;
let ui = 0;
let uj = true;
const uk = () => {
uj = false;
uc.getTracks().forEach((ul) => ul.stop());
t$.srcObject = null;
t_.hidden = true;
};
document.getElementById("receiveClose").onclick = uk;
const um = async () => {
uk();
let un;
try {
const uo = [...uf.keys()].sort((up, uq) => up - uq).map((ur) => uf.get(ur));
un = new Uint8Array(uo.reduce((us, ut) => us + ut.length, 0));
let uu = 0;
for (const uv of uo) {
un.set(uv, uu);
uu += uv.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([un], "transfer.enc", { type: "application/octet-stream" }));
};
const uw = [];
let ux = null;
const uy = () => {
const uz = document.getElementById("receivePasses");
uz.replaceChildren();
for (const uA of uw) {
if (!uA.ended || uA.firstIndex !== 1)
continue;
const uB = Math.max(0.001, (uA.last - uA.first) / 1000);
const uC = uA.seen.size > 1 ? (uA.seen.size - 1) / uB : 0;
const uD = document.createElement("li");
uD.textContent = t("passStats")
.replace("{f}", uA.fps ? uA.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uA.seen.size)
.replace("{n}", ui)
.replace("{m}", ui - uA.seen.size)
.replace("{s}", uC.toFixed(1));
uz.appendChild(uD);
}
};
const uE = (uF, uG) => {
const uH = Date.now();
if (!ux || uF < ux.lastIndex) {
if (ux)
ux.ended = true;
ux = { fps: uG, seen: new Set(), first: uH, last: uH, lastIndex: 0, firstIndex: uF, ended: false };
uw.push(ux);
uy();
}
if (uG !== null)
ux.fps = uG;
if (ux.seen.has(uF))
return;
ux.seen.add(uF);
ux.lastIndex = uF;
ux.last = uH;
};
const uI = () => {
if (!ux || ux.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uw.length)
.replace("{r}", ux.seen.size)
.replace("{n}", ui)
.replace("{m}", ux.lastIndex - ux.seen.size);
};
const uJ = (uK) => {
const uL = Uint8Array.from(uK);
const uM = new TextDecoder().decode(uL.subarray(0, 48));
const uN = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(uM);
const uO = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(uM);
const uP = uN || uO;
if (!uP)
return;
const uQ = uO ? +uP[4] : null;
const uR = +uP[2];
const uS = +uP[3];
if (uh === null) {
uh = uP[1];
ui = uS;
}
else if (uP[1] !== uh) {
ua.textContent = t("anotherSet");
return;
}
if (uS !== ui || uR < 1 || uR > ui)
return;
uE(uR, uQ);
uI();
if (uf.has(uR))
return;
uf.set(uR, Uint8Array.from(uL.subarray(uP[0].length)));
if (uf.size === 1)
ug = Date.now();
const uT = (Date.now() - ug) / 1000;
const uU = uf.size >= 3 && uf.size < ui ? " " + t("aboutLeft").replace("{t}", durationText((ui - uf.size) * uT / uf.size)) : "";
ua.textContent = t("receivedText").replace("{k}", uf.size).replace("{n}", ui) + uU;
if (uf.size === ui && !document.getElementById("receiveMeasure").checked)
um();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
t_.hidden = false;
ua.textContent = t("lookingForCodes");
t$.srcObject = uc;
try {
await t$.play();
}
catch { }
const uV = () => {
if (!uj)
return;
if (t$.readyState >= 2 && t$.videoWidth) {
const uW = Math.min(1, 640 / t$.videoWidth);
ud.width = Math.round(t$.videoWidth * uW);
ud.height = Math.round(t$.videoHeight * uW);
ue.drawImage(t$, 0, 0, ud.width, ud.height);
const uX = ue.getImageData(0, 0, ud.width, ud.height);
const uY = jsQR(uX.data, uX.width, uX.height);
if (uY && uY.binaryData)
uJ(uY.binaryData);
}
setTimeout(uV, SCAN_INTERVAL_MS);
};
uV();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uZ) => {
if (uZ.target.closest(".langRow"))
return;
if (uZ.target.closest("a[download]"))
return;
if (uZ.target.closest("a[href$='.html']"))
return;
if (uZ.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const u_ = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!u_)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(u_);
});
fileInput.addEventListener("change", async () => {
const u$ = fileInput.files && fileInput.files[0];
if (!u$)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (u$.type === "application/pdf") {
if (u$.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(u$);
currentPdfName = u$.name;
previewPdfName.textContent = u$.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(u$)) {
await attachSound(u$);
return;
}
if (u$.type.startsWith("video/")) {
if (u$.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const va = await fileToDataUrl(u$);
let vb = null;
try {
vb = await withTimeout(videoThumbnail(u$), 5000);
}
catch {
vb = null;
}
currentVideo = va;
currentVideoThumb = vb;
previewVideo.src = videoSrc(va);
if (vb)
previewVideo.poster = vb;
else {
previewVideo.removeAttribute("poster");
posterFor(va).catch(() => videoPlaceholder()).then((vc) => { if (currentVideo === va)
previewVideo.poster = vc; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(u$);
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
const vd = messageBox.value.trim();
if (!vd && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const ve = loadEntries();
if (editIndex !== null && !ve[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vf = composerDraft();
const vg = Object.assign({ time: now(), text: vd, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vh = editIndex !== null ? ve[editIndex] : null;
let vi = null;
if (editIndex !== null && ve[editIndex]) {
const vj = ve[editIndex];
const vk = (vj.text || "") !== (vd || "") || (vj.photo || null) !== (currentPhoto || null) || (vj.video || null) !== (currentVideo || null) || (vj.pdf || null) !== (currentPdf || null) || (vj.audio || null) !== (currentAudio || null);
if (vk) {
vg.edited = true;
ve[editIndex] = vg;
vi = vh;
}
}
else {
ve.push(vg);
}
if (ve.includes(vg) && !!vd && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vg.ls = lsNameNow(mailOf(vd) ? ".lmail" : ".lt");
if (!saveEntries(ve, () => { restoreDraft(vf); renderList(); }))
return false;
if (ve.includes(vg) && (vg.ls || vi))
keepTextFile(vg, vi);
clearComposer();
renderList(ve);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vl) {
editIndex = vl.editIndex;
messageBox.value = vl.text;
currentPhoto = vl.photo;
currentVideo = vl.video;
currentVideoThumb = vl.videoThumb;
currentPdf = vl.pdf;
currentPdfName = vl.pdfName;
currentAudio = vl.audio;
currentAudioMeta = vl.audioMeta;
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
openEditor(vl.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vm) => {
for (const vn of vm)
for (const vo of vn)
lsNames.add(vo);
}).catch(() => { });
async function moveMediaToBlobs(vp) {
for (const vq of vp) {
if (typeof vq[1] !== "string" || !vq[1].startsWith("data:"))
continue;
vq[1] = dataUrlToBlob(vq[1]);
await LainDB.put(vq[0], vq[1]).catch(() => { });
}
let vr = [];
try {
vr = await LainDB.all("lm");
}
catch {
vr = [];
}
for (const [vs, vt] of vr) {
if (!vt || typeof vt.data !== "string" || !vt.data.startsWith("data:"))
continue;
await LainDB.put(vs, { mime: vt.mime, data: dataUrlToBlob(vt.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vu) => {
if (vu) {
mediaOk = true;
await moveMediaToBlobs(vu);
for (const [vw, vx] of vu) {
if (vx instanceof Blob)
addMedia(vw, vx);
}
}
try {
await startPosts(vu);
}
catch {
postsBackend = "local";
}
renderList();
});
