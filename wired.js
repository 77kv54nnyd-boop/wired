const APP_VERSION = "0.1.225";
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
function webOnlyOf(ii) {
return /^https:\/\/[^\s<>"']+$/.test(String(ii || "").trim());
}
function textEndingOf(ij) {
return mailOf(ij) ? ".lmail" : webOnlyOf(ij) ? ".lweb" : ".lt";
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
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(ko))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kp = MEDIA_MIME[ko];
if (!kp)
return null;
const kq = kp === "application/pdf" ? MAX_PDF_BYTES : kp.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kp), mime: kp, max: kq, text: false };
}
async function renameLsFiles(kr) {
let ks = false;
const kt = [];
for (const ku of kr) {
if (typeof ku.ls === "string" && ku.ls.endsWith(".ls")) {
ku.ls = ku.ls.slice(0, -3) + ".lt";
ks = true;
}
if (typeof ku.ls === "string" && ku.ls.endsWith(".lt") && textEndingOf(ku.text) !== ".lt") {
const kv = ku.ls.slice(0, -3) + textEndingOf(ku.text);
kt.push([ku.ls, kv]);
ku.ls = kv;
ks = true;
}
}
for (const [kw, kx] of kt) {
const ky = await LainDB.get(kw, "scripts").catch(() => null);
if (ky !== null && ky !== undefined)
await LainDB.put(kx, ky, "scripts");
}
for (const kz of ["scripts", "LainArchive"]) {
const kA = (await LainDB.keys(kz)).filter((kB) => kB.endsWith(".ls"));
for (const kC of kA) {
const kD = await LainDB.get(kC, kz);
await LainDB.put(kC.slice(0, -3) + ".lt", kD, kz);
}
if (kA.length)
ks = true;
}
if (ks)
await LainDB.put(POSTS_KEY, kr, "posts");
for (const [kE] of kt)
await LainDB.del(kE, "scripts").catch(() => { });
for (const kF of ["scripts", "LainArchive"]) {
const kG = (await LainDB.keys(kF)).filter((kH) => kH.endsWith(".ls"));
for (const kI of kG)
await LainDB.del(kI, kF);
}
}
async function renameMediaFiles() {
const kJ = await LainDB.all("lm");
for (const [kK, kL] of kJ) {
if (!kK.endsWith(".lm"))
continue;
const kM = mediaEndingOf(String((kL && kL.mime) || ""));
if (!kM)
continue;
const kN = kK.slice(0, -3) + kM;
await LainDB.put(kN, kL, "lm");
await LainDB.del(kK, "lm");
lsNames.add(kN);
}
}
function makeZip(kO) {
const kP = new TextEncoder();
const kQ = new Uint32Array(256);
for (let kR = 0; kR < 256; kR++) {
let kS = kR;
for (let kT = 0; kT < 8; kT++)
kS = kS & 1 ? 0xEDB88320 ^ (kS >>> 1) : kS >>> 1;
kQ[kR] = kS >>> 0;
}
const kU = (kV) => {
let kW = 0xFFFFFFFF;
for (let kX = 0; kX < kV.length; kX++)
kW = kQ[(kW ^ kV[kX]) & 0xFF] ^ (kW >>> 8);
return (kW ^ 0xFFFFFFFF) >>> 0;
};
const kY = new Date();
const kZ = (kY.getHours() << 11) | (kY.getMinutes() << 5) | (kY.getSeconds() >> 1);
const k_ = ((kY.getFullYear() - 1980) << 9) | ((kY.getMonth() + 1) << 5) | kY.getDate();
const k$ = [];
const la = [];
let lb = 0;
for (const lc of kO) {
const ld = kP.encode(lc.name);
const le = kU(lc.data);
const lf = lc.data.length;
const lg = new DataView(new ArrayBuffer(30));
lg.setUint32(0, 0x04034b50, true);
lg.setUint16(4, 20, true);
lg.setUint16(6, 0x0800, true);
lg.setUint16(8, 0, true);
lg.setUint16(10, kZ, true);
lg.setUint16(12, k_, true);
lg.setUint32(14, le, true);
lg.setUint32(18, lf, true);
lg.setUint32(22, lf, true);
lg.setUint16(26, ld.length, true);
lg.setUint16(28, 0, true);
k$.push(new Uint8Array(lg.buffer), ld, lc.data);
const lh = new DataView(new ArrayBuffer(46));
lh.setUint32(0, 0x02014b50, true);
lh.setUint16(4, 20, true);
lh.setUint16(6, 20, true);
lh.setUint16(8, 0x0800, true);
lh.setUint16(10, 0, true);
lh.setUint16(12, kZ, true);
lh.setUint16(14, k_, true);
lh.setUint32(16, le, true);
lh.setUint32(20, lf, true);
lh.setUint32(24, lf, true);
lh.setUint16(28, ld.length, true);
lh.setUint16(30, 0, true);
lh.setUint16(32, 0, true);
lh.setUint16(34, 0, true);
lh.setUint16(36, 0, true);
lh.setUint32(38, 0, true);
lh.setUint32(42, lb, true);
la.push(new Uint8Array(lh.buffer), ld);
lb += 30 + ld.length + lf;
}
const lj = la.reduce((lk, ll) => lk + ll.length, 0);
const ln = new DataView(new ArrayBuffer(22));
ln.setUint32(0, 0x06054b50, true);
ln.setUint16(8, kO.length, true);
ln.setUint16(10, kO.length, true);
ln.setUint32(12, lj, true);
ln.setUint32(16, lb, true);
return new Blob([...k$, ...la, new Uint8Array(ln.buffer)], { type: "application/zip" });
}
async function bytesOf(lo) {
if (lo instanceof Blob)
return new Uint8Array(await lo.arrayBuffer());
return new Uint8Array(await (await fetch(lo)).arrayBuffer());
}
function extOf(lp, lq) {
const lr = mimeOf(lp);
if (!lr)
return lq;
const lt = lr.split("/")[1] || "bin";
return "." + lt.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const lu = [];
const lv = new TextEncoder();
const lw = loadEntries();
const lx = new Set(lw.map((ly) => ly.ls).filter(Boolean));
let lz = 0;
let lA = 0;
for (const lB of lw) {
lA += 1;
const lC = "post_" + String(lA).padStart(4, "0");
if (lB.text)
lu.push(["posts/" + (lB.ls || lC + ".lt"), lv.encode(await sealText(lB.text))]);
if (lB.photo && !safeMedia(lB.photo, "image"))
lz += 1;
else if (lB.photo)
lu.push(["posts/" + lC + "_picture" + extOf(lB.photo, ".jpg"), await bytesOf(lB.photo)]);
if (lB.video && !safeMedia(lB.video, "video"))
lz += 1;
else if (lB.video)
lu.push(["posts/" + lC + "_video" + extOf(lB.video, ".mp4"), await bytesOf(lB.video)]);
if (lB.audio && !safeMedia(lB.audio, "audio"))
lz += 1;
else if (lB.audio)
lu.push(["posts/" + lC + "_sound" + extOf(lB.audio, ".mp3"), await bytesOf(lB.audio)]);
if (lB.pdf && !safePdf(lB.pdf))
lz += 1;
else if (lB.pdf)
lu.push(["posts/" + lC + "_pdf.pdf", await bytesOf(lB.pdf)]);
}
for (const lD of ["scripts", "LainArchive", "lm"]) {
let lE = [];
try {
lE = await LainDB.all(lD);
}
catch {
lE = [];
}
for (const [lF, lG] of lE) {
if (lD === "scripts" && lx.has(lF))
continue;
if (lD === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lF))
continue;
const lH = typeof lG === "string" ? lv.encode(lG) : await bytesOf(lG.data);
lu.push(["ScriptFiles/" + lD + "/" + lF, lH]);
}
}
return { files: lu, missing: lz };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lI) {
if (lI.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lI.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lJ, lK, lL, lM) {
const lN = await crypto.subtle.importKey("raw", new TextEncoder().encode(lJ), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lK, iterations: lL, hash: "SHA-256" }, lN, { name: "AES-GCM", length: 256 }, false, [lM]);
}
async function encryptBackup(lO, lP) {
const lQ = new Uint8Array(BACKUP_HEADER);
lQ.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lQ.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lQ.subarray(12, 28));
crypto.getRandomValues(lQ.subarray(28, 40));
const lR = await deriveBackupKey(lP, lQ.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lS = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lQ.subarray(28, 40), additionalData: lQ, tagLength: 128 }, lR, lO));
const lT = new Uint8Array(BACKUP_HEADER + lS.length);
lT.set(lQ, 0);
lT.set(lS, BACKUP_HEADER);
return lT;
}
async function decryptBackup(lU, lV) {
if (!isEncryptedBackup(lU))
throw new Error(t("notEncryptedBackup"));
const lW = new DataView(lU.buffer, lU.byteOffset, lU.byteLength);
const lX = lW.getUint32(8, false);
if (lX < BACKUP_MIN_ITERATIONS || lX > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lY = lU.subarray(0, BACKUP_HEADER);
const lZ = await deriveBackupKey(lV, lU.subarray(12, 28), lX, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lU.subarray(28, 40), additionalData: lY, tagLength: 128 }, lZ, lU.subarray(BACKUP_HEADER)));
}
catch {
const l_ = new Error(t("wrongPassword"));
l_.wrongPassword = true;
throw l_;
}
}
function askDialog(l$) {
const ma = document.getElementById("dialogWrap");
const mb = document.getElementById("dialogCheck");
const mc = document.getElementById("dialogCheckRow");
const md = document.getElementById("dialogPass");
const me = document.getElementById("dialogPass2");
const mf = document.getElementById("dialogPassWrap");
const mg = document.getElementById("dialogPass2Wrap");
const mh = [[document.getElementById("dialogEye"), md], [document.getElementById("dialogEye2"), me]];
const mi = document.getElementById("dialogNote");
const mj = document.getElementById("dialogError");
const mk = document.getElementById("dialogOk");
const ml = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = l$.title;
document.getElementById("dialogText").textContent = l$.text;
document.getElementById("dialogCheckLabel").textContent = l$.checkLabel || "";
mc.hidden = !l$.checkLabel;
mb.checked = !!l$.checkDefault;
mk.textContent = l$.okLabel;
ml.textContent = t("cancel");
const mm = () => (l$.checkLabel ? mb.checked : true);
const mn = () => {
const mo = mm();
md.disabled = !mo;
me.disabled = !mo;
mf.hidden = !mo;
mg.hidden = !mo || !l$.passTwice;
if (!mo) {
md.value = "";
me.value = "";
}
mi.textContent = l$.checkLabel ? (mo ? l$.noteOn : l$.noteOff) : "";
mj.textContent = "";
};
const mp = () => mh.forEach(([mq, mr]) => { mr.type = "password"; mq.setAttribute("aria-pressed", "false"); mq.setAttribute("aria-label", mq === mh[0][0] ? t("showPassword") : t("showRepeated")); });
mp();
mn();
mj.textContent = l$.error || "";
return new Promise((mt) => {
const mu = () => mn();
const mv = (mw) => {
const [mx, my] = mh.find(([mz]) => mz === mw.currentTarget);
const mA = my.type === "password";
my.type = mA ? "text" : "password";
mx.setAttribute("aria-pressed", mA ? "true" : "false");
mx.setAttribute("aria-label", (mx === mh[0][0] ? t(mA ? "hidePassword" : "showPassword") : t(mA ? "hideRepeated" : "showRepeated")));
};
const mB = () => {
if (!mm())
return mF({ password: "", encrypt: false });
if (md.value.length < l$.minLength) {
mj.textContent = l$.tooShort;
return;
}
if (l$.passTwice && md.value !== me.value) {
mj.textContent = t("passwordsDoNotMatch");
return;
}
mF({ password: md.value, encrypt: true });
};
const mC = () => mF(null);
const mD = (mE) => {
if (mE.key === "Escape")
mC();
else if (mE.key === "Enter" && mE.target.tagName === "INPUT")
mB();
};
const mF = (mG) => {
ma.hidden = true;
mh.forEach(([mH]) => mH.removeEventListener("click", mv));
mb.removeEventListener("change", mu);
mk.removeEventListener("click", mB);
ml.removeEventListener("click", mC);
ma.removeEventListener("keydown", mD);
md.value = "";
me.value = "";
mp();
mt(mG);
};
mh.forEach(([mI]) => mI.addEventListener("click", mv));
mb.addEventListener("change", mu);
mk.addEventListener("click", mB);
ml.addEventListener("click", mC);
ma.addEventListener("keydown", mD);
ma.hidden = false;
(mm() && !mf.hidden ? md : mk).focus();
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
const mJ = await askDialog(BACKUP_DIALOG);
if (!mJ)
return;
try {
const { files: mK, missing: mL } = await backupFiles();
if (mK.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mL)
alert(t(mL === 1 ? "missingOne" : "missingMany").replace("{n}", mL));
const mM = new Date();
const mN = (mO) => String(mO).padStart(2, "0");
const mP = mN(mM.getDate()) + mN(mM.getMonth() + 1) + mM.getFullYear() + mN(mM.getHours()) + mN(mM.getMinutes()) + mN(mM.getSeconds());
const mQ = makeZip(mK.map(([mR, mS]) => ({ name: mR, data: mS })));
let mT;
if (mJ.encrypt) {
const mU = await encryptBackup(new Uint8Array(await mQ.arrayBuffer()), mJ.password);
mT = new File([mU], "lainBackup_" + mP + ".enc", { type: "application/octet-stream" });
}
else {
mT = new File([mQ], "lainBackup_" + mP + ".zip", { type: "application/zip" });
}
await shareOrDownload(mT);
}
catch (mV) {
alert(t("backupFailed") + (mV && mV.message ? mV.message : mV));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mW) {
const mX = new DataView(mW.buffer, mW.byteOffset, mW.byteLength);
const mY = 1024 * 1024 * 1024;
let mZ = mY;
let m_ = -1;
for (let m$ = mW.length - 22; m$ >= Math.max(0, mW.length - 22 - 65557); m$--) {
if (mX.getUint32(m$, true) === 0x06054b50) {
m_ = m$;
break;
}
}
if (m_ < 0)
throw new Error(t("notBackupZip"));
const na = mX.getUint16(m_ + 10, true);
let nb = mX.getUint32(m_ + 16, true);
const nc = new TextDecoder();
const nd = new Map();
const ne = (nf, ng) => { if (nf < 0 || nf + ng > mW.length)
throw new Error(t("zipDamaged")); };
for (let nh = 0; nh < na; nh++) {
ne(nb, 46);
if (mX.getUint32(nb, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const ni = mX.getUint16(nb + 10, true);
const nj = mX.getUint32(nb + 20, true);
const nk = mX.getUint32(nb + 24, true);
if (nk > mZ)
throw new Error(t("backupTooLarge"));
const nm = mX.getUint16(nb + 28, true);
const nn = mX.getUint16(nb + 30, true);
const no = mX.getUint16(nb + 32, true);
const np = mX.getUint32(nb + 42, true);
ne(nb + 46, nm);
const nq = nc.decode(mW.subarray(nb + 46, nb + 46 + nm));
nb += 46 + nm + nn + no;
ne(np, 30);
if (mX.getUint32(np, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nr = np + 30 + mX.getUint16(np + 26, true) + mX.getUint16(np + 28, true);
ne(nr, nj);
const ns = mW.subarray(nr, nr + nj);
if (ni === 0) {
mZ -= ns.length;
nd.set(nq, ns);
}
else if (ni === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nt = new Blob([ns]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nu = [];
let nv = 0;
for (;;) {
const { done: nw, value: nx } = await nt.read();
if (nw)
break;
nv += nx.length;
if (nv > nk || nv > mZ)
throw new Error(t("zipDamagedLarge"));
nu.push(nx);
}
mZ -= nv;
const ny = new Uint8Array(nv);
let nz = 0;
for (const nA of nu) {
ny.set(nA, nz);
nz += nA.length;
}
nd.set(nq, ny);
}
else
throw new Error(t("compressionUnsupported"));
}
return nd;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nB) {
const nC = nB.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nD) => signatureMatches(nC, nD)) || null;
}
function backupMime(nE) {
const nF = nE.slice(nE.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nF] || "application/octet-stream";
}
function bytesToDataUrl(nG, nH) {
return new Promise((nI, nJ) => {
const nK = new FileReader();
nK.onload = () => nI(nK.result);
nK.onerror = () => nJ(nK.error);
nK.readAsDataURL(new Blob([nG], { type: nH }));
});
}
async function restoreBackup(nL) {
try {
let nM = new Uint8Array(await nL.arrayBuffer());
if (isEncryptedBackup(nM)) {
const nN = new DataView(nM.buffer, nM.byteOffset, nM.byteLength).getUint32(8, false);
if (nN < BACKUP_MIN_ITERATIONS || nN > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nO = "";
for (;;) {
const nP = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nO });
if (!nP)
return;
try {
nM = await decryptBackup(nM, nP.password);
break;
}
catch (nQ) {
if (!nQ.wrongPassword)
throw nQ;
nO = nQ.message;
}
}
}
const nR = await readZip(nM);
const nS = loadEntries();
const nT = new Set(nS.map((nU) => nU.ls).filter(Boolean));
const nV = new TextDecoder();
const nW = [];
const nX = [];
const nY = new Map();
const nZ = [];
let n_ = 0;
const n$ = (oa) => {
if (!nY.has(oa))
nY.set(oa, { id: oa, text: "", media: {} });
return nY.get(oa);
};
for (const [ob, oc] of nR) {
let od;
if (ob.includes("..") || ob.startsWith("/")) {
n_ += 1;
continue;
}
if ((od = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(lt|lmail|lweb)$/.exec(ob))) {
const oe = ob.slice(6);
if (nT.has(oe))
continue;
const of = od[1], og = od[2];
const oh = new Date(+of.slice(4), +of.slice(2, 4) - 1, +of.slice(0, 2), +og.slice(0, 2), +og.slice(2, 4), +og.slice(4, 6));
const oi = nV.decode(oc);
nW.push([oe, oi]);
nX.push({ time: now(oh), text: await openText(oi), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oe });
}
else if ((od = /^posts\/(post_\d{4})\.lt$/.exec(ob))) {
n$(od[1]).text = nV.decode(oc);
}
else if ((od = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(ob))) {
n$(od[1]).media[od[2]] = { bytes: oc, name: ob.slice(ob.lastIndexOf("/") + 1) };
}
else if ((od = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(ob))) {
nZ.push([od[2], od[1], oc]);
}
else {
n_ += 1;
}
}
const oj = [];
for (const ol of [...nY.keys()].sort()) {
const om = nY.get(ol);
const oo = { time: now(), text: await openText(om.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const op = om.media;
if (op.picture)
oo.photo = await bytesToDataUrl(op.picture.bytes, backupMime(op.picture.name));
if (op.video)
oo.video = await bytesToDataUrl(op.video.bytes, backupMime(op.video.name));
if (op.sound) {
oo.audio = await bytesToDataUrl(op.sound.bytes, backupMime(op.sound.name));
oo.audioName = op.sound.name;
}
if (op.pdf) {
oo.pdf = await bytesToDataUrl(op.pdf.bytes, "application/pdf");
oo.pdfName = "PDF from backup";
}
oj.push(oo);
}
let oq = 0;
for (const [or, os] of nW) {
await LainDB.put(or, os, "scripts");
oq += 1;
}
for (const [ot, ou, ov] of nZ) {
let ow = ot;
if (ou === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(ot))
continue;
const ox = sniffMime(ov) || backupMime(ot);
const oy = mediaEndingOf(ox);
if (!oy)
continue;
ow = ot.slice(0, ot.lastIndexOf(".")) + oy;
}
const oz = await LainDB.get(ow, ou).catch(() => undefined);
if (oz !== undefined)
continue;
if (ou === "lm") {
const oA = sniffMime(ov) || backupMime(ot);
await LainDB.put(ow, { mime: oA, data: new Blob([ov], { type: oA }) }, "lm");
}
else
await LainDB.put(ow, nV.decode(ov), ou);
oq += 1;
}
const oB = [...nX, ...oj];
if (oB.length > 0) {
if (!saveEntries(nS.concat(oB), () => renderList()))
return;
renderList();
}
const oC = [];
oC.push(t(oB.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oB.length));
oC.push(t(oq === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oq));
if (n_)
oC.push(t(n_ === 1 ? "skippedOne" : "skippedMany").replace("{n}", n_));
alert(oC.join(", ") + ".");
}
catch (oD) {
alert(t("restoreFailed") + (oD && oD.message ? oD.message : oD));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oE = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oE)
restoreBackup(oE);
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
video: { title: "LainVideo", store: "lm", ending: ".lvideo", fromPosts: "video" },
web: { title: "LainWeb", store: "scripts", ending: ".lweb" }
};
let scriptsGroup = null;
function mediaValue(oF, oG) {
return { mime: mimeOf(oF) || oG, data: oF };
}
const lmAddresses = new Map();
function lmAddress(oH, oI) {
if (!lmAddresses.has(oH)) {
const oJ = URL.createObjectURL(oI);
lmAddresses.set(oH, oJ);
mediaInfo.set(oJ, { key: oH, mime: oI.type, blob: oI });
}
return lmAddresses.get(oH);
}
function codeBlocksOf(oK) {
const oL = String(oK || "").split("\n");
const oM = [];
for (let oN = 0; oN < oL.length; oN++) {
if (oL[oN].trim() !== "{{")
continue;
const oO = oL.findIndex((oP, oQ) => oQ > oN && oP.trim() === "}}");
if (oO > oN) {
oM.push(oL.slice(oN + 1, oO).join("\n"));
oN = oO;
}
}
return oM;
}
async function groupRows(oR) {
const oS = SCRIPT_GROUPS[oR];
let oT = [];
try {
oT = await LainDB.all(oS.store);
}
catch {
oT = [];
}
if (oS.ending)
oT = oT.filter(([oU]) => oU.endsWith(oS.ending));
const oV = new Set(loadEntries().filter((oW) => oW.ls && capsuleLocked(oW.text)).map((oX) => oX.ls));
oT = oT.filter(([oY]) => !oV.has(oY));
oT = await Promise.all(oT.map(async ([oZ, o_]) => [oZ, typeof o_ === "string" ? await openText(o_) : o_]));
oT = oT.map(([o$, pa]) => [o$, pa && pa.data instanceof Blob ? { mime: pa.mime, data: lmAddress(o$, pa.data) } : pa]);
oT.sort((pb, pc) => (lsSortKey(pb[0]) < lsSortKey(pc[0]) ? 1 : -1));
const pd = oS.fromPosts;
if (!pd)
return oT;
const pe = [];
for (const pf of loadEntries().reverse()) {
if (capsuleLocked(pf.text))
continue;
const pg = pf.time || "";
if (pd === "code") {
codeBlocksOf(pf.text).forEach((ph) => pe.push(["Code in post " + pg + ".lc", ph]));
continue;
}
if (pd === "picture" && safeMedia(pf.photo, "image"))
pe.push(["Picture in post " + pg + ".lpic", mediaValue(pf.photo, "image/jpeg")]);
if (pd === "video" && safeMedia(pf.video, "video"))
pe.push(["Video in post " + pg + ".lvideo", Object.assign(mediaValue(pf.video, "video/mp4"), { thumb: pf.videoThumb || null })]);
if (pd === "pdf" && safePdf(pf.pdf))
pe.push(["PDF in post " + pg + ".lpdf", mediaValue(pf.pdf, "application/pdf")]);
if (pd === "music" && safeMedia(pf.audio, "audio"))
pe.push(["Music in post " + pg + ".lmusic", Object.assign(mediaValue(pf.audio, "audio/mpeg"), { thumb: pf.audioCover || null })]);
}
return [...pe, ...oT];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pi, pj) => {
pi.forEach((pk) => {
if (!pk.isIntersecting)
return;
pj.unobserve(pk.target);
pk.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pl, pm) {
return new Promise((pn, po) => {
const pp = new Image();
pp.onload = () => {
const pq = Math.min(1, pm / Math.max(pp.width, pp.height));
const pr = document.createElement("canvas");
pr.width = Math.max(1, Math.round(pp.width * pq));
pr.height = Math.max(1, Math.round(pp.height * pq));
pr.getContext("2d").drawImage(pp, 0, 0, pr.width, pr.height);
pn(pr.toDataURL("image/jpeg", 0.8));
};
pp.onerror = () => po(new Error("no picture"));
pp.src = pl;
});
}
function thumbOf(ps) {
if (!thumbCache.has(ps.data)) {
const pu = String(ps.mime || "");
let pv;
if (pu.startsWith("image/"))
pv = Promise.resolve(ps.data);
else if (pu.startsWith("video/"))
pv = ps.thumb ? Promise.resolve(ps.thumb) : posterFor(ps.data).catch(() => videoPlaceholder());
else if (pu.startsWith("audio/"))
pv = ps.thumb ? Promise.resolve(ps.thumb) : audioPlaceholder();
else
pv = lainPdfCache.has(ps.data) ? Promise.resolve(lainPdfCache.get(ps.data)) : renderFirstPage(ps.data).then((pw) => { lainPdfCache.set(ps.data, pw); return pw; });
const py = pv.then((pz) => scaleTo(pz, 120));
py.catch(() => thumbCache.delete(ps.data));
thumbCache.set(ps.data, py);
}
return thumbCache.get(ps.data);
}
function makeThumb(pA) {
const pB = document.createElement("div");
pB.className = "scriptThumb";
pB.setAttribute("aria-hidden", "true");
const pC = String(pA.mime || "").startsWith("video/") ? t("kindVideo") : String(pA.mime || "").startsWith("image/") ? t("kindPicture") : String(pA.mime || "").startsWith("audio/") ? t("music") : "PDF";
pB.__run = () => {
thumbOf(pA).then((pD) => {
const pE = document.createElement("img");
pE.alt = "";
pE.src = pD;
pB.replaceChildren(pE);
}).catch(() => { pB.textContent = pC; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pB);
else
pB.__run();
return pB;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pF) {
let pG = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pF);
if (pG)
return { d: +pG[1], m: +pG[2], y: +pG[3] };
pG = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pF);
if (pG)
return { d: +pG[1], m: MONTHS.indexOf(pG[2]) + 1, y: +pG[3] };
return null;
}
function previewOf(pH, pI) {
if (typeof pI === "object") {
const pJ = String(pI.mime || "");
return pJ.startsWith("video/") ? t("kindVideo") : pJ.startsWith("image/") ? t("kindPicture") : pJ.startsWith("audio/") ? t("music") : "PDF";
}
const pK = String(pI).split("\n").map((pL) => pL.trim()).filter((pM) => pM && pM !== "{{" && pM !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pN = pK || "(empty)";
return pH.endsWith(".lc") ? t("codeColon") + pN : pN;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pO of Object.keys(SCRIPT_GROUPS)) {
const pP = (await groupRows(pO)).length;
const pQ = document.createElement("button");
pQ.type = "button";
pQ.className = "scriptGroup";
pQ.textContent = SCRIPT_GROUPS[pO].title + " (" + pP + ")";
pQ.addEventListener("click", () => { scriptsGroup = pO; fillScripts(); });
scriptsList.appendChild(pQ);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pR = await groupRows(scriptsGroup);
if (pR.length === 0) {
const pS = document.createElement("div");
pS.className = "scriptsEmpty";
pS.textContent = t("noFilesHere");
scriptsList.appendChild(pS);
}
let pT = null;
let pU = null;
for (const [pV, pW] of pR) {
const pX = dayOf(pV);
if (pX) {
if (pX.y !== pT) {
const pY = document.createElement("div");
pY.className = "yearMark";
pY.textContent = String(pX.y);
scriptsList.appendChild(pY);
pT = pX.y;
pU = null;
}
const pZ = pX.y * 10000 + pX.m * 100 + pX.d;
if (pZ !== pU) {
const p_ = document.createElement("div");
p_.className = "dayMark";
p_.textContent = dayOnScreen(pX.y, pX.m, pX.d);
scriptsList.appendChild(p_);
pU = pZ;
}
}
const p$ = typeof pW === "object";
const qa = document.createElement("div");
qa.className = p$ ? "scriptRow mediaRow" : "scriptRow";
const qb = document.createElement("div");
qb.className = "scriptMain";
qb.addEventListener("click", () => {
if (p$)
openMediaFile(pV, pW);
else
openScriptFile(pV, pW);
});
const qc = document.createElement("div");
qc.className = "scriptPreview";
qc.textContent = previewOf(pV, pW);
const qd = document.createElement("span");
qd.className = "scriptName";
qd.textContent = pV;
qb.append(qc, qd);
const qe = document.createElement("span");
qe.className = "md-codeTools";
const qf = document.createElement("button");
qf.type = "button";
qf.setAttribute("aria-label", t("downloadWord") + pV);
qf.innerHTML = CODE_ICON_DOWNLOAD;
qf.addEventListener("click", async () => {
if (p$) {
const qg = await (await fetch(pW.data)).blob();
shareOrDownload(new File([qg], pV, { type: pW.mime }));
}
else {
shareOrDownload(new File([pW], pV, { type: "text/plain" }));
}
});
qe.appendChild(qf);
if (p$)
qa.append(makeThumb(pW));
qa.append(qb, qe);
scriptsList.appendChild(qa);
}
}
function openScriptFile(qh, qi) {
const qj = document.createElement("div");
qj.className = "text";
const qk = document.createElement("div");
qk.className = "scriptFileTitle";
qk.textContent = qh;
qj.appendChild(qk);
if (qh.endsWith(".lc")) {
const ql = document.createElement("code");
ql.textContent = String(qi);
const qm = document.createElement("pre");
qm.className = "md-code language-arm";
qm.appendChild(ql);
qj.appendChild(codeBox(qm, ql));
}
else {
renderLainScript(qj, String(qi));
}
openFullPanel(qj);
}
function openMediaFile(qn, qo) {
const qp = document.createElement("div");
qp.className = "text";
const qq = document.createElement("div");
qq.className = "scriptFileTitle";
qq.textContent = qn;
qp.appendChild(qq);
const qs = safeMedia(qo.data, "image");
const qt = safeMedia(qo.data, "video");
const qu = safeMedia(qo.data, "audio");
const qv = safePdf(qo.data);
if (qo.mime.startsWith("video/") && qt) {
const qw = document.createElement("video");
qw.className = "codeFullMedia";
qw.controls = true;
qw.playsInline = true;
qw.src = videoSrc(qt);
qp.appendChild(qw);
}
else if (qo.mime.startsWith("image/") && qs) {
const qx = document.createElement("img");
qx.className = "codeFullMedia";
qx.alt = qn;
qx.src = qs;
qp.appendChild(qx);
}
else if (qo.mime.startsWith("audio/") && qu) {
const qy = document.createElement("audio");
qy.controls = true;
qy.src = videoSrc(qu);
qp.appendChild(qy);
}
else if (qo.mime === "application/pdf" && qv) {
const qz = document.createElement("iframe");
qz.className = "scriptPdf";
qz.title = qn;
qz.src = qv;
qp.appendChild(qz);
}
else {
const qA = document.createElement("p");
qA.textContent = t("fileNotShown");
qp.appendChild(qA);
}
openFullPanel(qp);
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
const qB = txtInput.files[0];
txtInput.value = "";
if (!qB)
return;
scriptsMsg.textContent = "";
const qC = fileKind(qB);
if (!qC) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qB.size > qC.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qC.max / (1024 * 1024) * 10) / 10);
return;
}
if (qC.text) {
const qD = new Uint8Array(await qB.slice(0, 8192).arrayBuffer());
if (qD.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qB.slice(0, 16).arrayBuffer()), qC.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qC.mime);
return;
}
try {
const qE = lsNameNow(qC.ext);
if (!qC.text) {
await LainDB.put(qE, { mime: qC.mime, data: new Blob([qB], { type: qC.mime }) }, "lm");
}
else {
await LainDB.put(qE, await qB.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qF) => {
qF.stopPropagation();
const qG = plusMenu.hidden;
plusMenu.hidden = !qG;
plusBtn.setAttribute("aria-expanded", String(qG));
closeSettings();
});
plusMenu.addEventListener("click", (qH) => {
if (qH.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qI) => {
if (!plusMenu.contains(qI.target) && qI.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qJ = document.getElementById("capsuleWrap");
const qK = document.getElementById("capsuleDate");
const qL = document.getElementById("capsuleTime");
const qM = document.getElementById("capsuleError");
const qN = document.getElementById("capsuleOk");
const qO = document.getElementById("capsuleRemove");
const qP = document.getElementById("capsuleCancel");
const qQ = capsuleOf(messageBox.value);
qK.value = (qQ ? qQ.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qL.value = qQ && qQ.hasTime ? qQ.opens.toTimeString().slice(0, 5) : "00:00";
qO.hidden = !qQ;
qM.textContent = "";
const qR = () => {
qJ.hidden = true;
qN.removeEventListener("click", qS);
qO.removeEventListener("click", qV);
qP.removeEventListener("click", qR);
};
const qS = () => {
const qT = visibleText(messageBox.value);
if (!qT.trim()) {
qM.textContent = t("writeThenTime");
return;
}
const qU = new Date(qK.value + "T" + (qL.value || "00:00"));
if (!qK.value || isNaN(qU.getTime())) {
qM.textContent = t("chooseDate");
return;
}
if (qU.getTime() <= Date.now()) {
qM.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qK.value + (qL.value ? " " + qL.value : "") + "]\n" + qT;
messageBox.dispatchEvent(new Event("input"));
qR();
};
const qV = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qR();
};
qN.addEventListener("click", qS);
qO.addEventListener("click", qV);
qP.addEventListener("click", qR);
qJ.hidden = false;
qK.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qW) {
const qX = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qW || "");
if (!qX)
return null;
const qY = MONTH_NAMES.findIndex((qZ) => qZ.slice(0, 3) === qX[2].slice(0, 3));
return qY < 0 ? null : { year: +qX[3], month: qY };
}
function bookEl(q_, q$, ra) {
const rb = document.createElement(q_);
if (q$)
rb.className = q$;
if (ra !== undefined)
rb.textContent = ra;
return rb;
}
async function printMonthlyBook(rc) {
const [rd, rf] = rc.split("-").map(Number);
const rg = loadEntries().filter((rh) => {
const ri = monthOfTime(rh.time);
return ri && ri.year === rd && ri.month === rf - 1 && !capsuleLocked(rh.text);
});
const rj = document.getElementById("bookError");
if (!rg.length) {
rj.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rf - 1)).replace("{y}", rd);
return false;
}
const rk = document.getElementById("bookView");
rk.textContent = "";
const rl = bookEl("div", "bookCover");
rl.appendChild(bookEl("h1", "", "Wired"));
rl.appendChild(bookEl("h2", "", monthOnScreen(rf - 1) + " " + rd));
rl.appendChild(bookEl("p", "", rg.length + (rg.length === 1 ? t("postOne") : t("postMany"))));
rk.appendChild(rl);
const rm = [];
for (const rn of rg) {
const ro = bookEl("div", "bookPost");
ro.appendChild(bookEl("div", "bookDate", timeOnScreen(rn.time)));
const rp = visibleText(rn.text);
if (rp)
ro.appendChild(bookEl("div", "bookText", rp));
const rq = safeMedia(rn.photo, "image");
if (rq) {
const rr = document.createElement("img");
rr.src = rq;
rr.alt = t("photoFromPost");
rm.push(rr);
ro.appendChild(rr);
}
const rs = [];
if (safeMedia(rn.video, "video"))
rs.push(t("videoNotPrinted"));
if (safeMedia(rn.audio, "audio"))
rs.push(t("musicNotPrinted"));
if (safePdf(rn.pdf))
rs.push(t("pdfNotPrinted"));
if (rs.length)
ro.appendChild(bookEl("div", "bookNote", rs.join(" \u00B7 ")));
rk.appendChild(ro);
}
await Promise.all(rm.map((rt) => (rt.decode ? rt.decode().catch(() => { }) : Promise.resolve())));
const ru = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rk.textContent = "";
window.removeEventListener("afterprint", ru);
};
window.addEventListener("afterprint", ru);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rv = document.getElementById("bookWrap");
const rw = document.getElementById("bookMonth");
const rx = document.getElementById("bookError");
const ry = document.getElementById("bookOk");
const rz = document.getElementById("bookCancel");
const rA = new Date();
rw.value = rA.getFullYear() + "-" + String(rA.getMonth() + 1).padStart(2, "0");
rx.textContent = "";
rv.hidden = false;
const rB = () => {
rv.hidden = true;
ry.removeEventListener("click", rC);
rz.removeEventListener("click", rB);
};
const rC = async () => {
if (!rw.value) {
rx.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rw.value))
rB();
};
ry.addEventListener("click", rC);
rz.addEventListener("click", rB);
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
function durationText(rD) {
const rE = Math.max(0, Math.round(rD));
if (rE < 60)
return t("lessThanMinute");
const rF = Math.floor(rE / 3600);
const rG = Math.round((rE % 3600) / 60);
const rH = (rI, rJ, rK) => (rI === 1 ? t(rJ) : t(rK)).replace("{n}", rI);
if (rF === 0)
return rH(rG, "aboutMinuteOne", "aboutMinuteMany");
const rL = rG === 60 ? [rF + 1, 0] : [rF, rG];
return rH(rL[0], "aboutHourOne", "aboutHourMany") + (rL[1] ? " " + rH(rL[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rM) {
const { files: rN } = await backupFiles();
const rO = makeZip(rN.map(([rP, rQ]) => ({ name: rP, data: rQ })));
const rR = await encryptBackup(new Uint8Array(await rO.arrayBuffer()), rM);
const rS = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rT) => "0123456789abcdefghijklmnopqrstuvwxyz"[rT % 36]).join("");
return { bytes: rR, session: rS };
}
function buildCodes(rU, rV) {
const { bytes: rW, session: rX } = rU;
const rY = Math.max(1, Math.ceil(rW.length / TRANSFER_CHUNK));
const rZ = [];
for (let r_ = 0; r_ < rY; r_++) {
const r$ = rV === null
? "WIRED2|" + rX + "|" + (r_ + 1) + "|" + rY + "|"
: "WIRED3|" + rX + "|" + (r_ + 1) + "|" + rY + "|" + rV + "|";
const sa = new TextEncoder().encode(r$);
const sb = rW.subarray(r_ * TRANSFER_CHUNK, (r_ + 1) * TRANSFER_CHUNK);
const sc = new Uint8Array(sa.length + sb.length);
sc.set(sa, 0);
sc.set(sb, sa.length);
rZ.push(sc);
}
let sd = 0;
for (const se of rZ)
sd = Math.max(sd, makeQr(se).getModuleCount());
rZ.typeNumber = (sd - 17) / 4;
return rZ;
}
function clockText(sf) {
const sg = Math.max(0, Math.round(sf));
const sh = Math.floor(sg / 60);
const si = sg % 60;
if (sh === 0)
return t("secOnly").replace("{s}", si);
return t("minSec").replace("{m}", sh).replace("{s}", si);
}
function makeQr(sj, sk = 0) {
let sl = "";
for (const sm of sj)
sl += String.fromCharCode(sm);
const sn = qrcode(sk, "L");
sn.addData(sl, "Byte");
sn.make();
return sn;
}
function codeImage(so, sp) {
return makeQr(so, sp).createDataURL(6, 4);
}
function codePixels(sq, sr, ss) {
const st = sq.getModuleCount();
const su = new Uint8Array(ss * ss);
const sv = Math.floor((ss - st * sr) / 2);
for (let sw = 0; sw < st; sw++) {
for (let sx = 0; sx < st; sx++) {
if (!sq.isDark(sw, sx))
continue;
for (let sy = 0; sy < sr; sy++) {
const sz = (sv + sw * sr + sy) * ss + sv + sx * sr;
su.fill(1, sz, sz + sr);
}
}
}
return su;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sA) => new Promise((sB, sC) => {
const sD = document.createElement("script");
sD.src = sA;
sD.onload = sB;
sD.onerror = () => sC(new Error("Could not load " + sA));
document.head.appendChild(sD);
}))).catch((sE) => { qrLibsReady = null; throw sE; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sF = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sF)
return;
let sG;
let sH;
try {
await loadQrLibs();
sG = await sealBackup(sF.password);
sH = buildCodes(sG, null);
}
catch (sI) {
alert(t("couldNotMakeCodes") + (sI && sI.message ? sI.message : sI));
return;
}
if (sH.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sH.length).replace("{t}", durationText(sH.length / TRANSFER_START_FPS))))
return;
const sJ = document.getElementById("transferView");
const sK = document.getElementById("transferImg");
const sL = document.getElementById("transferCount");
const sM = document.getElementById("transferTestInfo");
const sN = document.getElementById("transferPlay");
const sO = document.getElementById("transferTest");
const sP = document.getElementById("transferGif");
const sQ = document.getElementById("transferVideo");
const sR = document.getElementById("transferFps");
const sS = document.getElementById("transferFpsValue");
const sT = document.getElementById("transferEstimate");
const sU = sH.reduce((sV, sW) => sV + sW.length, 0) / sH.length / 1000;
let sX = TRANSFER_START_FPS;
let sY = 0;
let sZ = null;
let s_ = -1;
let s$ = sH;
let ta = new Map();
const tb = (tc) => {
if (!ta.has(tc))
ta.set(tc, codeImage(s$[tc], s$.typeNumber));
return ta.get(tc);
};
const td = () => {
sL.textContent = t("frameLine").replace("{i}", sY + 1).replace("{n}", s$.length).replace("{kb}", (sX * sU).toFixed(1)).replace("{t}", clockText(s$.length / sX));
sS.textContent = sX + " fps";
sT.textContent = t(sH.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sH.length / sX)).replace("{n}", sH.length);
if (s_ >= 0)
sM.textContent = t("testStep").replace("{k}", s_ + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sX);
};
const te = (tf) => {
if (tf >= s$.length && s_ >= 0) {
tk();
return;
}
sY = (tf + s$.length) % s$.length;
sK.src = tb(sY);
if (sY === s$.length - 1) {
sP.hidden = false;
sQ.hidden = tw().length === 0;
}
td();
};
const tg = (th) => {
sN.innerHTML = th ? ICON_PAUSE : ICON_PLAY;
sN.setAttribute("aria-label", t(th ? "pause" : "play"));
};
const ti = () => {
clearInterval(sZ);
sZ = setInterval(() => te(sY + 1), 1000 / sX);
tg(true);
};
const tj = () => {
clearInterval(sZ);
sZ = null;
tg(false);
};
const tk = () => {
s_++;
if (s_ >= TEST_SPEEDS.length) {
tl(true);
return;
}
sX = TEST_SPEEDS[s_];
sR.value = sX;
s$ = buildCodes(sG, sX);
ta = new Map();
te(0);
ti();
};
const tl = (tm) => {
s_ = -1;
s$ = sH;
ta = new Map();
sX = TRANSFER_START_FPS;
sR.value = sX;
tj();
sO.textContent = t("speedTest");
te(0);
sM.hidden = !tm;
sM.textContent = tm ? t("testDone") : "";
};
const tn = () => {
sM.hidden = false;
sO.textContent = t("stopTest");
s_ = -1;
tk();
};
const tp = () => {
tj();
s_ = -1;
sJ.hidden = true;
sK.removeAttribute("src");
sP.hidden = true;
sQ.hidden = true;
sM.hidden = true;
sO.textContent = t("speedTest");
};
const tq = async () => {
sP.disabled = true;
sP.textContent = t("preparingGif");
try {
await loadQrLibs();
const tr = (makeQr(sH[0], sH.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const ts = await encodeGif(tr, tr, sH.length, Math.max(2, Math.round(100 / sX)), (tt) => codePixels(makeQr(sH[tt], sH.typeNumber), TRANSFER_GIF_SCALE, tr));
tX(ts, "wired-" + sG.session + ".gif");
}
catch (tu) {
alert(t("couldNotMakeGif") + (tu && tu.message ? tu.message : tu));
}
finally {
sP.disabled = false;
sP.textContent = t("downloadGif");
}
};
const tv = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tw() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tv.filter((ty) => MediaRecorder.isTypeSupported(ty));
}
const tz = async () => {
const tA = tw();
if (tA.length === 0) {
alert(t("videoUnsupported"));
return;
}
sQ.disabled = true;
sQ.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tB = (makeQr(sH[0], sH.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tC = document.createElement("canvas");
tC.width = tB;
tC.height = tB;
const tD = tC.getContext("2d");
const tE = tD.createImageData(tB, tB);
let tF = null;
let tG = null;
for (const tH of tA) {
try {
tF = new MediaRecorder(tC.captureStream(sX), { mimeType: tH, videoBitsPerSecond: 8000000 });
tG = tH;
break;
}
catch { }
}
if (!tF)
throw new Error(t("videoUnsupported"));
const tI = [];
tF.ondataavailable = (tJ) => { if (tJ.data && tJ.data.size)
tI.push(tJ.data); };
const tK = new Promise((tL) => { tF.onstop = tL; });
tF.start();
const tM = 1000 / sX;
const tN = performance.now();
for (let tO = 0; tO < sH.length; tO++) {
await new Promise((tP) => setTimeout(tP, Math.max(0, tN + tO * tM - performance.now())));
const tQ = codePixels(makeQr(sH[tO], sH.typeNumber), TRANSFER_VIDEO_SCALE, tB);
const tR = tE.data;
for (let tS = 0; tS < tQ.length; tS++) {
const tT = tQ[tS] ? 0 : 255;
tR[tS * 4] = tT;
tR[tS * 4 + 1] = tT;
tR[tS * 4 + 2] = tT;
tR[tS * 4 + 3] = 255;
}
tD.putImageData(tE, 0, 0);
}
await new Promise((tU) => setTimeout(tU, tM));
tF.stop();
await tK;
const tV = tG.startsWith("video/mp4") ? "mp4" : "webm";
tX(new Blob(tI, { type: tG.split(";")[0] }), "wired-" + sG.session + "." + tV);
}
catch (tW) {
alert(t("couldNotMakeVideo") + (tW && tW.message ? tW.message : tW));
}
finally {
sQ.disabled = false;
sQ.textContent = t("downloadVideo");
}
};
const tX = (tY, tZ) => {
const t_ = URL.createObjectURL(tY);
const t$ = document.createElement("a");
t$.href = t_;
t$.download = tZ;
document.body.appendChild(t$);
t$.click();
t$.remove();
setTimeout(() => URL.revokeObjectURL(t_), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => te(sY - 1);
document.getElementById("transferNext").onclick = () => te(sY + 1);
sN.onclick = () => (sZ ? tj() : ti());
sO.onclick = () => (s_ >= 0 ? tl(false) : tn());
sR.oninput = () => {
if (s_ >= 0) {
sR.value = sX;
return;
}
sX = Number(sR.value);
td();
if (sZ)
ti();
};
sP.onclick = tq;
sQ.onclick = tz;
document.getElementById("transferClose").onclick = tp;
sJ.hidden = false;
sP.hidden = true;
sQ.hidden = true;
sM.hidden = true;
sR.min = TRANSFER_MIN_FPS;
sR.max = TRANSFER_MAX_FPS;
sR.value = TRANSFER_START_FPS;
te(0);
ti();
}
async function openReceiveDevice() {
closeSettings();
const ua = document.getElementById("receiveView");
const ub = document.getElementById("receiveVideo");
const uc = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (ud) {
alert(t("cannotUseCamera"));
return;
}
let ue;
try {
ue = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uf = document.createElement("canvas");
const ug = uf.getContext("2d", { willReadFrequently: true });
const uh = new Map();
let ui = 0;
let uj = null;
let uk = 0;
let ul = true;
const um = () => {
ul = false;
ue.getTracks().forEach((un) => un.stop());
ub.srcObject = null;
ua.hidden = true;
};
document.getElementById("receiveClose").onclick = um;
const uo = async () => {
um();
let up;
try {
const uq = [...uh.keys()].sort((ur, us) => ur - us).map((ut) => uh.get(ut));
up = new Uint8Array(uq.reduce((uu, uv) => uu + uv.length, 0));
let uw = 0;
for (const ux of uq) {
up.set(ux, uw);
uw += ux.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([up], "transfer.enc", { type: "application/octet-stream" }));
};
const uy = [];
let uz = null;
const uA = () => {
const uB = document.getElementById("receivePasses");
uB.replaceChildren();
for (const uC of uy) {
if (!uC.ended || uC.firstIndex !== 1)
continue;
const uD = Math.max(0.001, (uC.last - uC.first) / 1000);
const uE = uC.seen.size > 1 ? (uC.seen.size - 1) / uD : 0;
const uF = document.createElement("li");
uF.textContent = t("passStats")
.replace("{f}", uC.fps ? uC.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uC.seen.size)
.replace("{n}", uk)
.replace("{m}", uk - uC.seen.size)
.replace("{s}", uE.toFixed(1));
uB.appendChild(uF);
}
};
const uG = (uH, uI) => {
const uJ = Date.now();
if (!uz || uH < uz.lastIndex) {
if (uz)
uz.ended = true;
uz = { fps: uI, seen: new Set(), first: uJ, last: uJ, lastIndex: 0, firstIndex: uH, ended: false };
uy.push(uz);
uA();
}
if (uI !== null)
uz.fps = uI;
if (uz.seen.has(uH))
return;
uz.seen.add(uH);
uz.lastIndex = uH;
uz.last = uJ;
};
const uK = () => {
if (!uz || uz.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uy.length)
.replace("{r}", uz.seen.size)
.replace("{n}", uk)
.replace("{m}", uz.lastIndex - uz.seen.size);
};
const uL = (uM) => {
const uN = Uint8Array.from(uM);
const uO = new TextDecoder().decode(uN.subarray(0, 48));
const uP = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(uO);
const uQ = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(uO);
const uR = uP || uQ;
if (!uR)
return;
const uS = uQ ? +uR[4] : null;
const uT = +uR[2];
const uU = +uR[3];
if (uj === null) {
uj = uR[1];
uk = uU;
}
else if (uR[1] !== uj) {
uc.textContent = t("anotherSet");
return;
}
if (uU !== uk || uT < 1 || uT > uk)
return;
uG(uT, uS);
uK();
if (uh.has(uT))
return;
uh.set(uT, Uint8Array.from(uN.subarray(uR[0].length)));
if (uh.size === 1)
ui = Date.now();
const uV = (Date.now() - ui) / 1000;
const uW = uh.size >= 3 && uh.size < uk ? " " + t("aboutLeft").replace("{t}", durationText((uk - uh.size) * uV / uh.size)) : "";
uc.textContent = t("receivedText").replace("{k}", uh.size).replace("{n}", uk) + uW;
if (uh.size === uk && !document.getElementById("receiveMeasure").checked)
uo();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
ua.hidden = false;
uc.textContent = t("lookingForCodes");
ub.srcObject = ue;
try {
await ub.play();
}
catch { }
const uX = () => {
if (!ul)
return;
if (ub.readyState >= 2 && ub.videoWidth) {
const uY = Math.min(1, 640 / ub.videoWidth);
uf.width = Math.round(ub.videoWidth * uY);
uf.height = Math.round(ub.videoHeight * uY);
ug.drawImage(ub, 0, 0, uf.width, uf.height);
const uZ = ug.getImageData(0, 0, uf.width, uf.height);
const u_ = jsQR(uZ.data, uZ.width, uZ.height);
if (u_ && u_.binaryData)
uL(u_.binaryData);
}
setTimeout(uX, SCAN_INTERVAL_MS);
};
uX();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (u$) => {
if (u$.target.closest(".langRow"))
return;
if (u$.target.closest("a[download]"))
return;
if (u$.target.closest("a[href$='.html']"))
return;
if (u$.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const va = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!va)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(va);
});
fileInput.addEventListener("change", async () => {
const vb = fileInput.files && fileInput.files[0];
if (!vb)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vb.type === "application/pdf") {
if (vb.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vb);
currentPdfName = vb.name;
previewPdfName.textContent = vb.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vb)) {
await attachSound(vb);
return;
}
if (vb.type.startsWith("video/")) {
if (vb.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vc = await fileToDataUrl(vb);
let vd = null;
try {
vd = await withTimeout(videoThumbnail(vb), 5000);
}
catch {
vd = null;
}
currentVideo = vc;
currentVideoThumb = vd;
previewVideo.src = videoSrc(vc);
if (vd)
previewVideo.poster = vd;
else {
previewVideo.removeAttribute("poster");
posterFor(vc).catch(() => videoPlaceholder()).then((ve) => { if (currentVideo === vc)
previewVideo.poster = ve; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vb);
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
const vf = messageBox.value.trim();
if (!vf && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vg = loadEntries();
if (editIndex !== null && !vg[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vh = composerDraft();
const vi = Object.assign({ time: now(), text: vf, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vj = editIndex !== null ? vg[editIndex] : null;
let vk = null;
if (editIndex !== null && vg[editIndex]) {
const vl = vg[editIndex];
const vm = (vl.text || "") !== (vf || "") || (vl.photo || null) !== (currentPhoto || null) || (vl.video || null) !== (currentVideo || null) || (vl.pdf || null) !== (currentPdf || null) || (vl.audio || null) !== (currentAudio || null);
if (vm) {
vi.edited = true;
vg[editIndex] = vi;
vk = vj;
}
}
else {
vg.push(vi);
}
if (vg.includes(vi) && !!vf && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vi.ls = lsNameNow(textEndingOf(vf));
if (!saveEntries(vg, () => { restoreDraft(vh); renderList(); }))
return false;
if (vg.includes(vi) && (vi.ls || vk))
keepTextFile(vi, vk);
clearComposer();
renderList(vg);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vn) {
editIndex = vn.editIndex;
messageBox.value = vn.text;
currentPhoto = vn.photo;
currentVideo = vn.video;
currentVideoThumb = vn.videoThumb;
currentPdf = vn.pdf;
currentPdfName = vn.pdfName;
currentAudio = vn.audio;
currentAudioMeta = vn.audioMeta;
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
openEditor(vn.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vo) => {
for (const vp of vo)
for (const vq of vp)
lsNames.add(vq);
}).catch(() => { });
async function moveMediaToBlobs(vr) {
for (const vs of vr) {
if (typeof vs[1] !== "string" || !vs[1].startsWith("data:"))
continue;
vs[1] = dataUrlToBlob(vs[1]);
await LainDB.put(vs[0], vs[1]).catch(() => { });
}
let vt = [];
try {
vt = await LainDB.all("lm");
}
catch {
vt = [];
}
for (const [vu, vw] of vt) {
if (!vw || typeof vw.data !== "string" || !vw.data.startsWith("data:"))
continue;
await LainDB.put(vu, { mime: vw.mime, data: dataUrlToBlob(vw.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vx) => {
if (vx) {
mediaOk = true;
await moveMediaToBlobs(vx);
for (const [vy, vz] of vx) {
if (vz instanceof Blob)
addMedia(vy, vz);
}
}
try {
await startPosts(vx);
}
catch {
postsBackend = "local";
}
renderList();
});
