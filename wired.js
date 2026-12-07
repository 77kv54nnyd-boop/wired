const APP_VERSION = "0.1.220";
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
he.append(hh, hf, ...(hj ? [hj] : []), hg);
hb.appendChild(he);
}
const hz = document.createElement("div");
hz.className = "statRule headRule";
gY.append(hb, hz);
return gY;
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
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hW) || !hX)
return null;
const hY = hR.slice(hU + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: hW, subject: hX, body: hY };
}
function mailButtonFor(hZ) {
const h_ = mailOf(hZ);
if (!h_)
return null;
const h$ = document.createElement("button");
h$.type = "button";
h$.className = "mailBtn";
h$.textContent = t("sendMail");
h$.addEventListener("click", (ia) => {
ia.stopPropagation();
window.location.href = "mailto:" + encodeURIComponent(h_.to) + "?subject=" + encodeURIComponent(h_.subject) + "&body=" + encodeURIComponent(h_.body);
});
return h$;
}
function linkPreviewFor(ib) {
const ic = /https:\/\/[^\s<>"']+/.exec(ib || "");
if (!ic)
return null;
const ie = ic[0].replace(/[.,;:!?)]+$/, "");
let ig = "";
try {
ig = new URL(ie).hostname;
}
catch (ih) {
return null;
}
if (!ig)
return null;
const ii = document.createElement("div");
ii.className = "linkPreview";
const ij = document.createElement("a");
ij.className = "linkPreviewPic";
ij.href = ie;
ij.target = "_blank";
ij.rel = "noopener noreferrer";
ij.setAttribute("aria-label", t("openLink"));
const ik = document.createElement("img");
ik.src = "link-default.png";
ik.alt = "";
ik.width = 1200;
ik.height = 630;
ik.loading = "lazy";
ij.appendChild(ik);
const il = document.createElement("a");
il.className = "linkPreviewDomain";
il.href = ie;
il.target = "_blank";
il.rel = "noopener noreferrer";
il.textContent = ig;
ii.append(ij, il);
return ii;
}
function renderList(im) {
stopAudioTrack();
const io = im || loadEntries();
nextCapsuleAt = Math.min(...io.map((ip) => { const iq = capsuleOf(ip.text); return iq && Date.now() < iq.opens.getTime() ? iq.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (io.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const ir = document.createDocumentFragment();
io.map((is, iu) => ({ e: is, i: iu })).forEach(({ e: iw, i: ix }) => {
const iy = document.createElement("div");
iy.className = "entry";
const iz = capsuleOf(iw.text);
if (iz && capsuleLocked(iw.text)) {
const iA = isSealed(iw.text);
iy.classList.add("locked");
iy.appendChild(userPostHeader({ time: iw.time, edited: iw.edited }));
const iB = document.createElement("div");
iB.className = "capsuleNote";
iB.textContent = iA && Date.now() >= iz.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iz.opens);
iy.appendChild(iB);
ir.appendChild(makeSwipeable(iy, () => deleteEntry(ix), () => { if (!iA)
editEntry(ix); }));
return;
}
iy.appendChild(userPostHeader(Object.assign({}, iw, { text: visibleText(iw.text) })));
if (safeMedia(iw.photo, "image")) {
const iC = document.createElement("img");
iC.src = safeMedia(iw.photo, "image");
iC.alt = t("photoInPost");
iC.className = "postMedia";
iy.classList.add("hasMedia");
iy.appendChild(iC);
}
if (safeMedia(iw.video, "video")) {
const iD = document.createElement("video");
iD.src = videoSrc(safeMedia(iw.video, "video"));
iD.controls = true;
iD.preload = "metadata";
if (safeMedia(iw.videoThumb, "image"))
iD.poster = safeMedia(iw.videoThumb, "image");
else
queuePoster(iD, safeMedia(iw.video, "video"));
iD.playsInline = true;
iD.className = "postVideo postMedia";
iy.classList.add("hasMedia");
iy.appendChild(iD);
}
const iE = pdfLinkFor(iw);
if (iE) {
iy.appendChild(pdfPreviewFor(iw));
iy.appendChild(iE);
}
const iF = audioCardFor(iw);
if (iF)
iy.appendChild(iF);
const iG = visibleText(iw.text);
if (!safeMedia(iw.photo, "image") && !safeMedia(iw.video, "video")) {
const iH = linkPreviewFor(iG);
if (iH)
iy.appendChild(iH);
}
if (iG) {
const iI = document.createElement("div");
iI.className = "text";
renderLainScript(iI, iG);
iy.appendChild(iI);
const iJ = mailButtonFor(iG);
if (iJ)
iy.appendChild(iJ);
iy.appendChild(userPostFooter(iG));
}
if (iw.emojis && iw.emojis.length) {
const iK = document.createElement("div");
iK.className = "emojis";
iK.textContent = iw.emojis.join(" ");
iy.appendChild(iK);
}
ir.appendChild(makeSwipeable(iy, () => deleteEntry(ix), () => editEntry(ix)));
});
postList.appendChild(ir);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iL) {
editArea.value = iL;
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
function editEntry(iM) {
const iN = loadEntries()[iM];
if (!iN)
return;
editIndex = iM;
const iO = [iN.text || "", ...(iN.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iN.photo || null;
currentVideo = iN.video || null;
currentVideoThumb = safeMedia(iN.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iN.pdf) || null;
currentPdfName = iN.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iN.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iN.audioName || "", title: iN.audioTitle || "", artist: iN.audioArtist || "", album: iN.audioAlbum || "", year: iN.audioYear || "", duration: iN.audioDuration || 0, cover: safeMedia(iN.audioCover, "image") || null } : null;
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
openEditor(iO);
}
function deleteEntry(iP) {
const iQ = loadEntries();
const iR = iQ[iP];
iQ.splice(iP, 1);
const iS = () => { if (iR && iR.ls)
LainDB.del(iR.ls, "scripts").catch(() => { }); };
saveEntries(iQ, () => renderList(), iS);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iT = messageBox.scrollHeight;
const iU = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iT, iU) + "px";
messageBox.style.overflowY = iT > iU ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iV = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iV;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iW) {
const iX = iW || new Date();
const iY = iX.toLocaleDateString("en-GB", { weekday: "short" });
const iZ = iX.toLocaleDateString("en-GB", { month: "short" });
const i_ = iX.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return iY + " " + iX.getDate() + ". " + iZ + " " + iX.getFullYear() + " @ " + i_;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(i$) { return i$.charAt(0).toUpperCase() + i$.slice(1); }
function dateTextOnScreen(ja) {
if (isEnglish())
return now(ja);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(ja);
}
function timeOnScreen(jb) {
const jc = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jb || "");
const jd = jc ? MONTHS_EN.indexOf(jc[2]) : -1;
if (!jc || jd < 0 || isEnglish())
return jb;
const je = (+jc[4] % 12) + (jc[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jc[3], jd, +jc[1], je, +jc[5]));
}
function monthOnScreen(jf) {
if (isEnglish())
return MONTH_NAMES[jf];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jf, 1)));
}
function dayOnScreen(jg, jh, ji) {
if (isEnglish())
return ji + " " + MONTHS_EN[jh - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jg, jh - 1, ji));
}
function shrinkPhoto(jj) {
return new Promise((jk, jl) => {
const jm = URL.createObjectURL(jj);
const jn = new Image();
jn.onload = () => {
const jo = 900;
const jp = Math.min(1, jo / Math.max(jn.width, jn.height));
const jq = document.createElement("canvas");
jq.width = Math.round(jn.width * jp);
jq.height = Math.round(jn.height * jp);
const jr = jq.getContext("2d");
jr.fillStyle = "#ffffff";
jr.fillRect(0, 0, jq.width, jq.height);
jr.drawImage(jn, 0, 0, jq.width, jq.height);
URL.revokeObjectURL(jm);
jk(jq.toDataURL("image/jpeg", 0.8));
};
jn.onerror = () => { URL.revokeObjectURL(jm); jl(); };
jn.src = jm;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const js = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!js && !searchOnlyEdited)
return;
const jt = loadEntries().map((ju, jv) => ({ e: ju, i: jv })).filter(({ e: jw }) => {
if (searchOnlyEdited && !jw.edited)
return false;
if (capsuleLocked(jw.text))
return false;
if (!js)
return true;
const jx = jw.pdf ? " open pdf " + (jw.pdfName || "") : "";
const jy = jw.audio ? " " + [jw.audioTitle, jw.audioArtist, jw.audioAlbum].filter(Boolean).join(" ") : "";
const jz = ((jw.time || "") + " " + visibleText(jw.text) + " " + (jw.emojis || []).join(" ") + jx + jy).toLowerCase();
return jz.includes(js);
});
if (jt.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jt.forEach(({ e: jA, i: jB }) => {
const jC = document.createElement("div");
jC.className = "entry";
jC.appendChild(userPostHeader(Object.assign({}, jA, { text: visibleText(jA.text) })));
if (safeMedia(jA.photo, "image")) {
const jD = document.createElement("img");
jD.src = safeMedia(jA.photo, "image");
jD.alt = t("photoInPost");
jD.className = "postMedia";
jC.classList.add("hasMedia");
jC.appendChild(jD);
}
if (safeMedia(jA.video, "video")) {
const jE = document.createElement("video");
jE.src = videoSrc(safeMedia(jA.video, "video"));
jE.controls = true;
jE.preload = "metadata";
if (safeMedia(jA.videoThumb, "image"))
jE.poster = safeMedia(jA.videoThumb, "image");
else
queuePoster(jE, safeMedia(jA.video, "video"));
jE.playsInline = true;
jE.className = "postVideo postMedia";
jC.classList.add("hasMedia");
jC.appendChild(jE);
}
const jF = pdfLinkFor(jA);
if (jF) {
jC.appendChild(pdfPreviewFor(jA));
jC.appendChild(jF);
}
const jG = audioCardFor(jA);
if (jG)
jC.appendChild(jG);
const jH = visibleText(jA.text);
if (!safeMedia(jA.photo, "image") && !safeMedia(jA.video, "video")) {
const jI = linkPreviewFor(jH);
if (jI)
jC.appendChild(jI);
}
if (jH) {
const jJ = document.createElement("div");
jJ.className = "text";
renderLainScript(jJ, jH);
jC.appendChild(jJ);
const jK = mailButtonFor(jH);
if (jK)
jC.appendChild(jK);
jC.appendChild(userPostFooter(jH));
}
if (jA.emojis && jA.emojis.length) {
const jL = document.createElement("div");
jL.className = "emojis";
jL.textContent = jA.emojis.join(" ");
jC.appendChild(jL);
}
searchList.appendChild(makeSwipeable(jC, () => { deleteEntry(jB); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jB); }));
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
const jM = localStorage.getItem(THEME_KEY);
return jM && Object.prototype.hasOwnProperty.call(THEME_LOOK, jM) ? jM : null;
}
catch {
return null;
}
}
function currentMode() {
const jN = document.documentElement.getAttribute("data-theme");
if (jN)
return jN;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jO) {
const jP = document.documentElement;
if (jO)
jP.setAttribute("data-theme", THEME_LOOK[jO]);
else
jP.removeAttribute("data-theme");
try {
if (jO)
localStorage.setItem(THEME_KEY, jO);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jQ = currentMode();
themeBtn.innerHTML = jQ === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jQ === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jQ === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jR) { }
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
navBtn.addEventListener("click", (jS) => {
jS.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jT) {
return jT.slice(4, 8) + jT.slice(2, 4) + jT.slice(0, 2) + jT.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jU, jV) {
const jW = (jX, jY) => jY.every((jZ, j_) => jU[jX + j_] === jZ);
const j$ = (ka, kb) => [...kb].every((kc, kd) => jU[ka + kd] === kc.charCodeAt(0));
if (jV === "image/jpeg")
return jW(0, [0xff, 0xd8, 0xff]);
if (jV === "image/png")
return jW(0, [0x89, 0x50, 0x4e, 0x47]);
if (jV === "image/gif")
return j$(0, "GIF8");
if (jV === "image/webp")
return j$(0, "RIFF") && j$(8, "WEBP");
if (jV === "image/heic")
return j$(4, "ftyp");
if (jV === "application/pdf")
return j$(0, "%PDF");
if (jV === "video/webm")
return jW(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jV.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((ke) => j$(4, ke));
return false;
}
function fileKind(kf) {
const kg = kf.name.includes(".") ? kf.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kg))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kg))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kh = MEDIA_MIME[kg];
if (!kh)
return null;
const ki = kh === "application/pdf" ? MAX_PDF_BYTES : kh.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: kh, max: ki, text: false };
}
async function renameLsFiles(kj) {
let kk = false;
for (const kl of kj) {
if (typeof kl.ls === "string" && kl.ls.endsWith(".ls")) {
kl.ls = kl.ls.slice(0, -3) + ".lt";
kk = true;
}
}
for (const km of ["scripts", "LainArchive"]) {
const kn = (await LainDB.keys(km)).filter((ko) => ko.endsWith(".ls"));
for (const kp of kn) {
const kq = await LainDB.get(kp, km);
await LainDB.put(kp.slice(0, -3) + ".lt", kq, km);
}
if (kn.length)
kk = true;
}
if (kk)
await LainDB.put(POSTS_KEY, kj, "posts");
for (const kr of ["scripts", "LainArchive"]) {
const ks = (await LainDB.keys(kr)).filter((kt) => kt.endsWith(".ls"));
for (const ku of ks)
await LainDB.del(ku, kr);
}
}
function makeZip(kv) {
const kw = new TextEncoder();
const kx = new Uint32Array(256);
for (let ky = 0; ky < 256; ky++) {
let kz = ky;
for (let kA = 0; kA < 8; kA++)
kz = kz & 1 ? 0xEDB88320 ^ (kz >>> 1) : kz >>> 1;
kx[ky] = kz >>> 0;
}
const kB = (kC) => {
let kD = 0xFFFFFFFF;
for (let kE = 0; kE < kC.length; kE++)
kD = kx[(kD ^ kC[kE]) & 0xFF] ^ (kD >>> 8);
return (kD ^ 0xFFFFFFFF) >>> 0;
};
const kF = new Date();
const kG = (kF.getHours() << 11) | (kF.getMinutes() << 5) | (kF.getSeconds() >> 1);
const kH = ((kF.getFullYear() - 1980) << 9) | ((kF.getMonth() + 1) << 5) | kF.getDate();
const kI = [];
const kJ = [];
let kK = 0;
for (const kL of kv) {
const kM = kw.encode(kL.name);
const kN = kB(kL.data);
const kO = kL.data.length;
const kP = new DataView(new ArrayBuffer(30));
kP.setUint32(0, 0x04034b50, true);
kP.setUint16(4, 20, true);
kP.setUint16(6, 0x0800, true);
kP.setUint16(8, 0, true);
kP.setUint16(10, kG, true);
kP.setUint16(12, kH, true);
kP.setUint32(14, kN, true);
kP.setUint32(18, kO, true);
kP.setUint32(22, kO, true);
kP.setUint16(26, kM.length, true);
kP.setUint16(28, 0, true);
kI.push(new Uint8Array(kP.buffer), kM, kL.data);
const kQ = new DataView(new ArrayBuffer(46));
kQ.setUint32(0, 0x02014b50, true);
kQ.setUint16(4, 20, true);
kQ.setUint16(6, 20, true);
kQ.setUint16(8, 0x0800, true);
kQ.setUint16(10, 0, true);
kQ.setUint16(12, kG, true);
kQ.setUint16(14, kH, true);
kQ.setUint32(16, kN, true);
kQ.setUint32(20, kO, true);
kQ.setUint32(24, kO, true);
kQ.setUint16(28, kM.length, true);
kQ.setUint16(30, 0, true);
kQ.setUint16(32, 0, true);
kQ.setUint16(34, 0, true);
kQ.setUint16(36, 0, true);
kQ.setUint32(38, 0, true);
kQ.setUint32(42, kK, true);
kJ.push(new Uint8Array(kQ.buffer), kM);
kK += 30 + kM.length + kO;
}
const kR = kJ.reduce((kS, kT) => kS + kT.length, 0);
const kU = new DataView(new ArrayBuffer(22));
kU.setUint32(0, 0x06054b50, true);
kU.setUint16(8, kv.length, true);
kU.setUint16(10, kv.length, true);
kU.setUint32(12, kR, true);
kU.setUint32(16, kK, true);
return new Blob([...kI, ...kJ, new Uint8Array(kU.buffer)], { type: "application/zip" });
}
async function bytesOf(kV) {
if (kV instanceof Blob)
return new Uint8Array(await kV.arrayBuffer());
return new Uint8Array(await (await fetch(kV)).arrayBuffer());
}
function extOf(kW, kX) {
const kY = mimeOf(kW);
if (!kY)
return kX;
const kZ = kY.split("/")[1] || "bin";
return "." + kZ.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const k_ = [];
const k$ = new TextEncoder();
const la = loadEntries();
const lb = new Set(la.map((lc) => lc.ls).filter(Boolean));
let ld = 0;
let le = 0;
for (const lf of la) {
le += 1;
const lg = "post_" + String(le).padStart(4, "0");
if (lf.text)
k_.push(["posts/" + (lf.ls || lg + ".lt"), k$.encode(await sealText(lf.text))]);
if (lf.photo && !safeMedia(lf.photo, "image"))
ld += 1;
else if (lf.photo)
k_.push(["posts/" + lg + "_picture" + extOf(lf.photo, ".jpg"), await bytesOf(lf.photo)]);
if (lf.video && !safeMedia(lf.video, "video"))
ld += 1;
else if (lf.video)
k_.push(["posts/" + lg + "_video" + extOf(lf.video, ".mp4"), await bytesOf(lf.video)]);
if (lf.audio && !safeMedia(lf.audio, "audio"))
ld += 1;
else if (lf.audio)
k_.push(["posts/" + lg + "_sound" + extOf(lf.audio, ".mp3"), await bytesOf(lf.audio)]);
if (lf.pdf && !safePdf(lf.pdf))
ld += 1;
else if (lf.pdf)
k_.push(["posts/" + lg + "_pdf.pdf", await bytesOf(lf.pdf)]);
}
for (const lh of ["scripts", "LainArchive", "lm"]) {
let lj = [];
try {
lj = await LainDB.all(lh);
}
catch {
lj = [];
}
for (const [lk, ll] of lj) {
if (lh === "scripts" && lb.has(lk))
continue;
const ln = typeof ll === "string" ? k$.encode(ll) : await bytesOf(ll.data);
k_.push(["ScriptFiles/" + lh + "/" + lk, ln]);
}
}
return { files: k_, missing: ld };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lo) {
if (lo.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lo.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lp, lq, lr, lt) {
const lu = await crypto.subtle.importKey("raw", new TextEncoder().encode(lp), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lq, iterations: lr, hash: "SHA-256" }, lu, { name: "AES-GCM", length: 256 }, false, [lt]);
}
async function encryptBackup(lv, lw) {
const lx = new Uint8Array(BACKUP_HEADER);
lx.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lx.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lx.subarray(12, 28));
crypto.getRandomValues(lx.subarray(28, 40));
const ly = await deriveBackupKey(lw, lx.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lz = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lx.subarray(28, 40), additionalData: lx, tagLength: 128 }, ly, lv));
const lA = new Uint8Array(BACKUP_HEADER + lz.length);
lA.set(lx, 0);
lA.set(lz, BACKUP_HEADER);
return lA;
}
async function decryptBackup(lB, lC) {
if (!isEncryptedBackup(lB))
throw new Error(t("notEncryptedBackup"));
const lD = new DataView(lB.buffer, lB.byteOffset, lB.byteLength);
const lE = lD.getUint32(8, false);
if (lE < BACKUP_MIN_ITERATIONS || lE > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lF = lB.subarray(0, BACKUP_HEADER);
const lG = await deriveBackupKey(lC, lB.subarray(12, 28), lE, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lB.subarray(28, 40), additionalData: lF, tagLength: 128 }, lG, lB.subarray(BACKUP_HEADER)));
}
catch {
const lH = new Error(t("wrongPassword"));
lH.wrongPassword = true;
throw lH;
}
}
function askDialog(lI) {
const lJ = document.getElementById("dialogWrap");
const lK = document.getElementById("dialogCheck");
const lL = document.getElementById("dialogCheckRow");
const lM = document.getElementById("dialogPass");
const lN = document.getElementById("dialogPass2");
const lO = document.getElementById("dialogPassWrap");
const lP = document.getElementById("dialogPass2Wrap");
const lQ = [[document.getElementById("dialogEye"), lM], [document.getElementById("dialogEye2"), lN]];
const lR = document.getElementById("dialogNote");
const lS = document.getElementById("dialogError");
const lT = document.getElementById("dialogOk");
const lU = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lI.title;
document.getElementById("dialogText").textContent = lI.text;
document.getElementById("dialogCheckLabel").textContent = lI.checkLabel || "";
lL.hidden = !lI.checkLabel;
lK.checked = !!lI.checkDefault;
lT.textContent = lI.okLabel;
lU.textContent = t("cancel");
const lV = () => (lI.checkLabel ? lK.checked : true);
const lW = () => {
const lX = lV();
lM.disabled = !lX;
lN.disabled = !lX;
lO.hidden = !lX;
lP.hidden = !lX || !lI.passTwice;
if (!lX) {
lM.value = "";
lN.value = "";
}
lR.textContent = lI.checkLabel ? (lX ? lI.noteOn : lI.noteOff) : "";
lS.textContent = "";
};
const lY = () => lQ.forEach(([lZ, l_]) => { l_.type = "password"; lZ.setAttribute("aria-pressed", "false"); lZ.setAttribute("aria-label", lZ === lQ[0][0] ? t("showPassword") : t("showRepeated")); });
lY();
lW();
lS.textContent = lI.error || "";
return new Promise((l$) => {
const ma = () => lW();
const mb = (mc) => {
const [md, me] = lQ.find(([mf]) => mf === mc.currentTarget);
const mg = me.type === "password";
me.type = mg ? "text" : "password";
md.setAttribute("aria-pressed", mg ? "true" : "false");
md.setAttribute("aria-label", (md === lQ[0][0] ? t(mg ? "hidePassword" : "showPassword") : t(mg ? "hideRepeated" : "showRepeated")));
};
const mh = () => {
if (!lV())
return ml({ password: "", encrypt: false });
if (lM.value.length < lI.minLength) {
lS.textContent = lI.tooShort;
return;
}
if (lI.passTwice && lM.value !== lN.value) {
lS.textContent = t("passwordsDoNotMatch");
return;
}
ml({ password: lM.value, encrypt: true });
};
const mi = () => ml(null);
const mj = (mk) => {
if (mk.key === "Escape")
mi();
else if (mk.key === "Enter" && mk.target.tagName === "INPUT")
mh();
};
const ml = (mm) => {
lJ.hidden = true;
lQ.forEach(([mn]) => mn.removeEventListener("click", mb));
lK.removeEventListener("change", ma);
lT.removeEventListener("click", mh);
lU.removeEventListener("click", mi);
lJ.removeEventListener("keydown", mj);
lM.value = "";
lN.value = "";
lY();
l$(mm);
};
lQ.forEach(([mo]) => mo.addEventListener("click", mb));
lK.addEventListener("change", ma);
lT.addEventListener("click", mh);
lU.addEventListener("click", mi);
lJ.addEventListener("keydown", mj);
lJ.hidden = false;
(lV() && !lO.hidden ? lM : lT).focus();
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
const mp = await askDialog(BACKUP_DIALOG);
if (!mp)
return;
try {
const { files: mq, missing: mr } = await backupFiles();
if (mq.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mr)
alert(t(mr === 1 ? "missingOne" : "missingMany").replace("{n}", mr));
const mt = new Date();
const mu = (mv) => String(mv).padStart(2, "0");
const mw = mu(mt.getDate()) + mu(mt.getMonth() + 1) + mt.getFullYear() + mu(mt.getHours()) + mu(mt.getMinutes()) + mu(mt.getSeconds());
const mx = makeZip(mq.map(([my, mz]) => ({ name: my, data: mz })));
let mA;
if (mp.encrypt) {
const mB = await encryptBackup(new Uint8Array(await mx.arrayBuffer()), mp.password);
mA = new File([mB], "lainBackup_" + mw + ".enc", { type: "application/octet-stream" });
}
else {
mA = new File([mx], "lainBackup_" + mw + ".zip", { type: "application/zip" });
}
await shareOrDownload(mA);
}
catch (mC) {
alert(t("backupFailed") + (mC && mC.message ? mC.message : mC));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mD) {
const mE = new DataView(mD.buffer, mD.byteOffset, mD.byteLength);
const mF = 1024 * 1024 * 1024;
let mG = mF;
let mH = -1;
for (let mI = mD.length - 22; mI >= Math.max(0, mD.length - 22 - 65557); mI--) {
if (mE.getUint32(mI, true) === 0x06054b50) {
mH = mI;
break;
}
}
if (mH < 0)
throw new Error(t("notBackupZip"));
const mJ = mE.getUint16(mH + 10, true);
let mK = mE.getUint32(mH + 16, true);
const mL = new TextDecoder();
const mM = new Map();
const mN = (mO, mP) => { if (mO < 0 || mO + mP > mD.length)
throw new Error(t("zipDamaged")); };
for (let mQ = 0; mQ < mJ; mQ++) {
mN(mK, 46);
if (mE.getUint32(mK, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mR = mE.getUint16(mK + 10, true);
const mS = mE.getUint32(mK + 20, true);
const mT = mE.getUint32(mK + 24, true);
if (mT > mG)
throw new Error(t("backupTooLarge"));
const mU = mE.getUint16(mK + 28, true);
const mV = mE.getUint16(mK + 30, true);
const mW = mE.getUint16(mK + 32, true);
const mX = mE.getUint32(mK + 42, true);
mN(mK + 46, mU);
const mY = mL.decode(mD.subarray(mK + 46, mK + 46 + mU));
mK += 46 + mU + mV + mW;
mN(mX, 30);
if (mE.getUint32(mX, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mZ = mX + 30 + mE.getUint16(mX + 26, true) + mE.getUint16(mX + 28, true);
mN(mZ, mS);
const m_ = mD.subarray(mZ, mZ + mS);
if (mR === 0) {
mG -= m_.length;
mM.set(mY, m_);
}
else if (mR === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const m$ = new Blob([m_]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const na = [];
let nb = 0;
for (;;) {
const { done: nc, value: nd } = await m$.read();
if (nc)
break;
nb += nd.length;
if (nb > mT || nb > mG)
throw new Error(t("zipDamagedLarge"));
na.push(nd);
}
mG -= nb;
const ne = new Uint8Array(nb);
let nf = 0;
for (const ng of na) {
ne.set(ng, nf);
nf += ng.length;
}
mM.set(mY, ne);
}
else
throw new Error(t("compressionUnsupported"));
}
return mM;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(nh) {
const ni = nh.slice(nh.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[ni] || "application/octet-stream";
}
function bytesToDataUrl(nj, nk) {
return new Promise((nm, nn) => {
const no = new FileReader();
no.onload = () => nm(no.result);
no.onerror = () => nn(no.error);
no.readAsDataURL(new Blob([nj], { type: nk }));
});
}
async function restoreBackup(np) {
try {
let nq = new Uint8Array(await np.arrayBuffer());
if (isEncryptedBackup(nq)) {
const nr = new DataView(nq.buffer, nq.byteOffset, nq.byteLength).getUint32(8, false);
if (nr < BACKUP_MIN_ITERATIONS || nr > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let ns = "";
for (;;) {
const nt = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: ns });
if (!nt)
return;
try {
nq = await decryptBackup(nq, nt.password);
break;
}
catch (nu) {
if (!nu.wrongPassword)
throw nu;
ns = nu.message;
}
}
}
const nv = await readZip(nq);
const nw = loadEntries();
const nx = new Set(nw.map((ny) => ny.ls).filter(Boolean));
const nz = new TextDecoder();
const nA = [];
const nB = [];
const nC = new Map();
const nD = [];
let nE = 0;
const nF = (nG) => {
if (!nC.has(nG))
nC.set(nG, { id: nG, text: "", media: {} });
return nC.get(nG);
};
for (const [nH, nI] of nv) {
let nJ;
if (nH.includes("..") || nH.startsWith("/")) {
nE += 1;
continue;
}
if ((nJ = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(nH))) {
const nK = nH.slice(6);
if (nx.has(nK))
continue;
const nL = nJ[1], nM = nJ[2];
const nN = new Date(+nL.slice(4), +nL.slice(2, 4) - 1, +nL.slice(0, 2), +nM.slice(0, 2), +nM.slice(2, 4), +nM.slice(4, 6));
const nO = nz.decode(nI);
nA.push([nK, nO]);
nB.push({ time: now(nN), text: await openText(nO), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nK });
}
else if ((nJ = /^posts\/(post_\d{4})\.lt$/.exec(nH))) {
nF(nJ[1]).text = nz.decode(nI);
}
else if ((nJ = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nH))) {
nF(nJ[1]).media[nJ[2]] = { bytes: nI, name: nH.slice(nH.lastIndexOf("/") + 1) };
}
else if ((nJ = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nH))) {
nD.push([nJ[2], nJ[1], nI]);
}
else {
nE += 1;
}
}
const nP = [];
for (const nQ of [...nC.keys()].sort()) {
const nR = nC.get(nQ);
const nS = { time: now(), text: await openText(nR.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nT = nR.media;
if (nT.picture)
nS.photo = await bytesToDataUrl(nT.picture.bytes, backupMime(nT.picture.name));
if (nT.video)
nS.video = await bytesToDataUrl(nT.video.bytes, backupMime(nT.video.name));
if (nT.sound) {
nS.audio = await bytesToDataUrl(nT.sound.bytes, backupMime(nT.sound.name));
nS.audioName = nT.sound.name;
}
if (nT.pdf) {
nS.pdf = await bytesToDataUrl(nT.pdf.bytes, "application/pdf");
nS.pdfName = "PDF from backup";
}
nP.push(nS);
}
let nU = 0;
for (const [nV, nW] of nA) {
await LainDB.put(nV, nW, "scripts");
nU += 1;
}
for (const [nX, nY, nZ] of nD) {
const n_ = await LainDB.get(nX, nY).catch(() => undefined);
if (n_ !== undefined)
continue;
if (nY === "lm")
await LainDB.put(nX, { mime: backupMime(nX), data: new Blob([nZ], { type: backupMime(nX) }) }, "lm");
else
await LainDB.put(nX, nz.decode(nZ), nY);
nU += 1;
}
const n$ = [...nB, ...nP];
if (n$.length > 0) {
if (!saveEntries(nw.concat(n$), () => renderList()))
return;
renderList();
}
const oa = [];
oa.push(t(n$.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", n$.length));
oa.push(t(nU === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nU));
if (nE)
oa.push(t(nE === 1 ? "skippedOne" : "skippedMany").replace("{n}", nE));
alert(oa.join(", ") + ".");
}
catch (ob) {
alert(t("restoreFailed") + (ob && ob.message ? ob.message : ob));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oc = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oc)
restoreBackup(oc);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(od, oe) {
return { mime: mimeOf(od) || oe, data: od };
}
const lmAddresses = new Map();
function lmAddress(of, og) {
if (!lmAddresses.has(of)) {
const oh = URL.createObjectURL(og);
lmAddresses.set(of, oh);
mediaInfo.set(oh, { key: of, mime: og.type, blob: og });
}
return lmAddresses.get(of);
}
function codeBlocksOf(oi) {
const oj = String(oi || "").split("\n");
const ol = [];
for (let om = 0; om < oj.length; om++) {
if (oj[om].trim() !== "{{")
continue;
const oo = oj.findIndex((op, oq) => oq > om && op.trim() === "}}");
if (oo > om) {
ol.push(oj.slice(om + 1, oo).join("\n"));
om = oo;
}
}
return ol;
}
async function groupRows(or) {
const os = SCRIPT_GROUPS[or];
let ot = [];
try {
ot = await LainDB.all(os.store);
}
catch {
ot = [];
}
if (os.ending)
ot = ot.filter(([ou]) => ou.endsWith(os.ending));
const ov = new Set(loadEntries().filter((ow) => ow.ls && capsuleLocked(ow.text)).map((ox) => ox.ls));
ot = ot.filter(([oy]) => !ov.has(oy));
ot = await Promise.all(ot.map(async ([oz, oA]) => [oz, typeof oA === "string" ? await openText(oA) : oA]));
ot = ot.map(([oB, oC]) => [oB, oC && oC.data instanceof Blob ? { mime: oC.mime, data: lmAddress(oB, oC.data) } : oC]);
ot.sort((oD, oE) => (lsSortKey(oD[0]) < lsSortKey(oE[0]) ? 1 : -1));
if (or !== "media" && or !== "codes")
return ot;
const oF = [];
for (const oG of loadEntries().reverse()) {
if (capsuleLocked(oG.text))
continue;
const oH = oG.time || "";
if (or === "codes") {
codeBlocksOf(oG.text).forEach((oI) => oF.push(["Code in post " + oH + ".lc", oI]));
continue;
}
if (safeMedia(oG.photo, "image"))
oF.push(["Picture in post " + oH, mediaValue(oG.photo, "image/jpeg")]);
if (safeMedia(oG.video, "video"))
oF.push(["Video in post " + oH, Object.assign(mediaValue(oG.video, "video/mp4"), { thumb: oG.videoThumb || null })]);
if (safePdf(oG.pdf))
oF.push(["PDF in post " + oH, mediaValue(oG.pdf, "application/pdf")]);
if (safeMedia(oG.audio, "audio"))
oF.push(["Music in post " + oH, Object.assign(mediaValue(oG.audio, "audio/mpeg"), { thumb: oG.audioCover || null })]);
}
return [...oF, ...ot];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((oJ, oK) => {
oJ.forEach((oL) => {
if (!oL.isIntersecting)
return;
oK.unobserve(oL.target);
oL.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(oM, oN) {
return new Promise((oO, oP) => {
const oQ = new Image();
oQ.onload = () => {
const oR = Math.min(1, oN / Math.max(oQ.width, oQ.height));
const oS = document.createElement("canvas");
oS.width = Math.max(1, Math.round(oQ.width * oR));
oS.height = Math.max(1, Math.round(oQ.height * oR));
oS.getContext("2d").drawImage(oQ, 0, 0, oS.width, oS.height);
oO(oS.toDataURL("image/jpeg", 0.8));
};
oQ.onerror = () => oP(new Error("no picture"));
oQ.src = oM;
});
}
function thumbOf(oT) {
if (!thumbCache.has(oT.data)) {
const oU = String(oT.mime || "");
let oV;
if (oU.startsWith("image/"))
oV = Promise.resolve(oT.data);
else if (oU.startsWith("video/"))
oV = oT.thumb ? Promise.resolve(oT.thumb) : posterFor(oT.data).catch(() => videoPlaceholder());
else if (oU.startsWith("audio/"))
oV = oT.thumb ? Promise.resolve(oT.thumb) : audioPlaceholder();
else
oV = lainPdfCache.has(oT.data) ? Promise.resolve(lainPdfCache.get(oT.data)) : renderFirstPage(oT.data).then((oW) => { lainPdfCache.set(oT.data, oW); return oW; });
const oX = oV.then((oY) => scaleTo(oY, 120));
oX.catch(() => thumbCache.delete(oT.data));
thumbCache.set(oT.data, oX);
}
return thumbCache.get(oT.data);
}
function makeThumb(oZ) {
const o_ = document.createElement("div");
o_.className = "scriptThumb";
o_.setAttribute("aria-hidden", "true");
const o$ = String(oZ.mime || "").startsWith("video/") ? t("kindVideo") : String(oZ.mime || "").startsWith("image/") ? t("kindPicture") : String(oZ.mime || "").startsWith("audio/") ? t("music") : "PDF";
o_.__run = () => {
thumbOf(oZ).then((pa) => {
const pb = document.createElement("img");
pb.alt = "";
pb.src = pa;
o_.replaceChildren(pb);
}).catch(() => { o_.textContent = o$; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(o_);
else
o_.__run();
return o_;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(pc) {
let pd = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(pc);
if (pd)
return { d: +pd[1], m: +pd[2], y: +pd[3] };
pd = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(pc);
if (pd)
return { d: +pd[1], m: MONTHS.indexOf(pd[2]) + 1, y: +pd[3] };
return null;
}
function previewOf(pe, pf) {
if (typeof pf === "object") {
const pg = String(pf.mime || "");
return pg.startsWith("video/") ? t("kindVideo") : pg.startsWith("image/") ? t("kindPicture") : pg.startsWith("audio/") ? t("music") : "PDF";
}
const ph = String(pf).split("\n").map((pi) => pi.trim()).filter((pj) => pj && pj !== "{{" && pj !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pk = ph || "(empty)";
return pe.endsWith(".lc") ? t("codeColon") + pk : pk;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pl of Object.keys(SCRIPT_GROUPS)) {
const pm = (await groupRows(pl)).length;
const pn = document.createElement("button");
pn.type = "button";
pn.className = "scriptGroup";
pn.textContent = SCRIPT_GROUPS[pl].title + " (" + pm + ")";
pn.addEventListener("click", () => { scriptsGroup = pl; fillScripts(); });
scriptsList.appendChild(pn);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const po = await groupRows(scriptsGroup);
if (po.length === 0) {
const pp = document.createElement("div");
pp.className = "scriptsEmpty";
pp.textContent = t("noFilesHere");
scriptsList.appendChild(pp);
}
let pq = null;
let pr = null;
for (const [ps, pu] of po) {
const pv = dayOf(ps);
if (pv) {
if (pv.y !== pq) {
const pw = document.createElement("div");
pw.className = "yearMark";
pw.textContent = String(pv.y);
scriptsList.appendChild(pw);
pq = pv.y;
pr = null;
}
const py = pv.y * 10000 + pv.m * 100 + pv.d;
if (py !== pr) {
const pz = document.createElement("div");
pz.className = "dayMark";
pz.textContent = dayOnScreen(pv.y, pv.m, pv.d);
scriptsList.appendChild(pz);
pr = py;
}
}
const pA = typeof pu === "object";
const pB = document.createElement("div");
pB.className = pA ? "scriptRow mediaRow" : "scriptRow";
const pC = document.createElement("div");
pC.className = "scriptMain";
pC.addEventListener("click", () => {
if (pA)
openMediaFile(ps, pu);
else
openScriptFile(ps, pu);
});
const pD = document.createElement("div");
pD.className = "scriptPreview";
pD.textContent = previewOf(ps, pu);
const pE = document.createElement("span");
pE.className = "scriptName";
pE.textContent = ps;
pC.append(pD, pE);
const pF = document.createElement("span");
pF.className = "md-codeTools";
const pG = document.createElement("button");
pG.type = "button";
pG.setAttribute("aria-label", t("downloadWord") + ps);
pG.innerHTML = CODE_ICON_DOWNLOAD;
pG.addEventListener("click", async () => {
if (pA) {
const pH = await (await fetch(pu.data)).blob();
shareOrDownload(new File([pH], ps, { type: pu.mime }));
}
else {
shareOrDownload(new File([pu], ps, { type: "text/plain" }));
}
});
pF.appendChild(pG);
if (pA)
pB.append(makeThumb(pu));
pB.append(pC, pF);
scriptsList.appendChild(pB);
}
}
function openScriptFile(pI, pJ) {
const pK = document.createElement("div");
pK.className = "text";
const pL = document.createElement("div");
pL.className = "scriptFileTitle";
pL.textContent = pI;
pK.appendChild(pL);
if (pI.endsWith(".lc")) {
const pM = document.createElement("code");
pM.textContent = String(pJ);
const pN = document.createElement("pre");
pN.className = "md-code language-arm";
pN.appendChild(pM);
pK.appendChild(codeBox(pN, pM));
}
else {
renderLainScript(pK, String(pJ));
}
openFullPanel(pK);
}
function openMediaFile(pO, pP) {
const pQ = document.createElement("div");
pQ.className = "text";
const pR = document.createElement("div");
pR.className = "scriptFileTitle";
pR.textContent = pO;
pQ.appendChild(pR);
const pS = safeMedia(pP.data, "image");
const pT = safeMedia(pP.data, "video");
const pU = safeMedia(pP.data, "audio");
const pV = safePdf(pP.data);
if (pP.mime.startsWith("video/") && pT) {
const pW = document.createElement("video");
pW.className = "codeFullMedia";
pW.controls = true;
pW.playsInline = true;
pW.src = videoSrc(pT);
pQ.appendChild(pW);
}
else if (pP.mime.startsWith("image/") && pS) {
const pX = document.createElement("img");
pX.className = "codeFullMedia";
pX.alt = pO;
pX.src = pS;
pQ.appendChild(pX);
}
else if (pP.mime.startsWith("audio/") && pU) {
const pY = document.createElement("audio");
pY.controls = true;
pY.src = videoSrc(pU);
pQ.appendChild(pY);
}
else if (pP.mime === "application/pdf" && pV) {
const pZ = document.createElement("iframe");
pZ.className = "scriptPdf";
pZ.title = pO;
pZ.src = pV;
pQ.appendChild(pZ);
}
else {
const p_ = document.createElement("p");
p_.textContent = t("fileNotShown");
pQ.appendChild(p_);
}
openFullPanel(pQ);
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
const p$ = txtInput.files[0];
txtInput.value = "";
if (!p$)
return;
scriptsMsg.textContent = "";
const qa = fileKind(p$);
if (!qa) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (p$.size > qa.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qa.max / (1024 * 1024) * 10) / 10);
return;
}
if (qa.text) {
const qb = new Uint8Array(await p$.slice(0, 8192).arrayBuffer());
if (qb.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await p$.slice(0, 16).arrayBuffer()), qa.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qa.mime);
return;
}
try {
const qc = lsNameNow(qa.ext);
if (qa.ext === ".lm") {
await LainDB.put(qc, { mime: qa.mime, data: new Blob([p$], { type: qa.mime }) }, "lm");
}
else {
await LainDB.put(qc, await p$.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qd) => {
qd.stopPropagation();
const qe = plusMenu.hidden;
plusMenu.hidden = !qe;
plusBtn.setAttribute("aria-expanded", String(qe));
closeSettings();
});
plusMenu.addEventListener("click", (qf) => {
if (qf.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qg) => {
if (!plusMenu.contains(qg.target) && qg.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qh = document.getElementById("capsuleWrap");
const qi = document.getElementById("capsuleDate");
const qj = document.getElementById("capsuleTime");
const qk = document.getElementById("capsuleError");
const ql = document.getElementById("capsuleOk");
const qm = document.getElementById("capsuleRemove");
const qn = document.getElementById("capsuleCancel");
const qo = capsuleOf(messageBox.value);
qi.value = (qo ? qo.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qj.value = qo && qo.hasTime ? qo.opens.toTimeString().slice(0, 5) : "00:00";
qm.hidden = !qo;
qk.textContent = "";
const qp = () => {
qh.hidden = true;
ql.removeEventListener("click", qq);
qm.removeEventListener("click", qu);
qn.removeEventListener("click", qp);
};
const qq = () => {
const qs = visibleText(messageBox.value);
if (!qs.trim()) {
qk.textContent = t("writeThenTime");
return;
}
const qt = new Date(qi.value + "T" + (qj.value || "00:00"));
if (!qi.value || isNaN(qt.getTime())) {
qk.textContent = t("chooseDate");
return;
}
if (qt.getTime() <= Date.now()) {
qk.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qi.value + (qj.value ? " " + qj.value : "") + "]\n" + qs;
messageBox.dispatchEvent(new Event("input"));
qp();
};
const qu = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qp();
};
ql.addEventListener("click", qq);
qm.addEventListener("click", qu);
qn.addEventListener("click", qp);
qh.hidden = false;
qi.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qv) {
const qw = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qv || "");
if (!qw)
return null;
const qx = MONTH_NAMES.findIndex((qy) => qy.slice(0, 3) === qw[2].slice(0, 3));
return qx < 0 ? null : { year: +qw[3], month: qx };
}
function bookEl(qz, qA, qB) {
const qC = document.createElement(qz);
if (qA)
qC.className = qA;
if (qB !== undefined)
qC.textContent = qB;
return qC;
}
async function printMonthlyBook(qD) {
const [qE, qF] = qD.split("-").map(Number);
const qG = loadEntries().filter((qH) => {
const qI = monthOfTime(qH.time);
return qI && qI.year === qE && qI.month === qF - 1 && !capsuleLocked(qH.text);
});
const qJ = document.getElementById("bookError");
if (!qG.length) {
qJ.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qF - 1)).replace("{y}", qE);
return false;
}
const qK = document.getElementById("bookView");
qK.textContent = "";
const qL = bookEl("div", "bookCover");
qL.appendChild(bookEl("h1", "", "Wired"));
qL.appendChild(bookEl("h2", "", monthOnScreen(qF - 1) + " " + qE));
qL.appendChild(bookEl("p", "", qG.length + (qG.length === 1 ? t("postOne") : t("postMany"))));
qK.appendChild(qL);
const qM = [];
for (const qN of qG) {
const qO = bookEl("div", "bookPost");
qO.appendChild(bookEl("div", "bookDate", timeOnScreen(qN.time)));
const qP = visibleText(qN.text);
if (qP)
qO.appendChild(bookEl("div", "bookText", qP));
const qQ = safeMedia(qN.photo, "image");
if (qQ) {
const qR = document.createElement("img");
qR.src = qQ;
qR.alt = t("photoFromPost");
qM.push(qR);
qO.appendChild(qR);
}
const qS = [];
if (safeMedia(qN.video, "video"))
qS.push(t("videoNotPrinted"));
if (safeMedia(qN.audio, "audio"))
qS.push(t("musicNotPrinted"));
if (safePdf(qN.pdf))
qS.push(t("pdfNotPrinted"));
if (qS.length)
qO.appendChild(bookEl("div", "bookNote", qS.join(" \u00B7 ")));
qK.appendChild(qO);
}
await Promise.all(qM.map((qT) => (qT.decode ? qT.decode().catch(() => { }) : Promise.resolve())));
const qU = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qK.textContent = "";
window.removeEventListener("afterprint", qU);
};
window.addEventListener("afterprint", qU);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qV = document.getElementById("bookWrap");
const qW = document.getElementById("bookMonth");
const qX = document.getElementById("bookError");
const qY = document.getElementById("bookOk");
const qZ = document.getElementById("bookCancel");
const q_ = new Date();
qW.value = q_.getFullYear() + "-" + String(q_.getMonth() + 1).padStart(2, "0");
qX.textContent = "";
qV.hidden = false;
const q$ = () => {
qV.hidden = true;
qY.removeEventListener("click", ra);
qZ.removeEventListener("click", q$);
};
const ra = async () => {
if (!qW.value) {
qX.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qW.value))
q$();
};
qY.addEventListener("click", ra);
qZ.addEventListener("click", q$);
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
function durationText(rb) {
const rc = Math.max(0, Math.round(rb));
if (rc < 60)
return t("lessThanMinute");
const rd = Math.floor(rc / 3600);
const rf = Math.round((rc % 3600) / 60);
const rg = (rh, ri, rj) => (rh === 1 ? t(ri) : t(rj)).replace("{n}", rh);
if (rd === 0)
return rg(rf, "aboutMinuteOne", "aboutMinuteMany");
const rk = rf === 60 ? [rd + 1, 0] : [rd, rf];
return rg(rk[0], "aboutHourOne", "aboutHourMany") + (rk[1] ? " " + rg(rk[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rl) {
const { files: rm } = await backupFiles();
const rn = makeZip(rm.map(([ro, rp]) => ({ name: ro, data: rp })));
const rq = await encryptBackup(new Uint8Array(await rn.arrayBuffer()), rl);
const rr = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rs) => "0123456789abcdefghijklmnopqrstuvwxyz"[rs % 36]).join("");
return { bytes: rq, session: rr };
}
function buildCodes(rt, ru) {
const { bytes: rv, session: rw } = rt;
const rx = Math.max(1, Math.ceil(rv.length / TRANSFER_CHUNK));
const ry = [];
for (let rz = 0; rz < rx; rz++) {
const rA = ru === null
? "WIRED2|" + rw + "|" + (rz + 1) + "|" + rx + "|"
: "WIRED3|" + rw + "|" + (rz + 1) + "|" + rx + "|" + ru + "|";
const rB = new TextEncoder().encode(rA);
const rC = rv.subarray(rz * TRANSFER_CHUNK, (rz + 1) * TRANSFER_CHUNK);
const rD = new Uint8Array(rB.length + rC.length);
rD.set(rB, 0);
rD.set(rC, rB.length);
ry.push(rD);
}
let rE = 0;
for (const rF of ry)
rE = Math.max(rE, makeQr(rF).getModuleCount());
ry.typeNumber = (rE - 17) / 4;
return ry;
}
function clockText(rG) {
const rH = Math.max(0, Math.round(rG));
const rI = Math.floor(rH / 60);
const rJ = rH % 60;
if (rI === 0)
return t("secOnly").replace("{s}", rJ);
return t("minSec").replace("{m}", rI).replace("{s}", rJ);
}
function makeQr(rK, rL = 0) {
let rM = "";
for (const rN of rK)
rM += String.fromCharCode(rN);
const rO = qrcode(rL, "L");
rO.addData(rM, "Byte");
rO.make();
return rO;
}
function codeImage(rP, rQ) {
return makeQr(rP, rQ).createDataURL(6, 4);
}
function codePixels(rR, rS, rT) {
const rU = rR.getModuleCount();
const rV = new Uint8Array(rT * rT);
const rW = Math.floor((rT - rU * rS) / 2);
for (let rX = 0; rX < rU; rX++) {
for (let rY = 0; rY < rU; rY++) {
if (!rR.isDark(rX, rY))
continue;
for (let rZ = 0; rZ < rS; rZ++) {
const r_ = (rW + rX * rS + rZ) * rT + rW + rY * rS;
rV.fill(1, r_, r_ + rS);
}
}
}
return rV;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((r$) => new Promise((sa, sb) => {
const sc = document.createElement("script");
sc.src = r$;
sc.onload = sa;
sc.onerror = () => sb(new Error("Could not load " + r$));
document.head.appendChild(sc);
}))).catch((sd) => { qrLibsReady = null; throw sd; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const se = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!se)
return;
let sf;
let sg;
try {
await loadQrLibs();
sf = await sealBackup(se.password);
sg = buildCodes(sf, null);
}
catch (sh) {
alert(t("couldNotMakeCodes") + (sh && sh.message ? sh.message : sh));
return;
}
if (sg.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sg.length).replace("{t}", durationText(sg.length / TRANSFER_START_FPS))))
return;
const si = document.getElementById("transferView");
const sj = document.getElementById("transferImg");
const sk = document.getElementById("transferCount");
const sl = document.getElementById("transferTestInfo");
const sm = document.getElementById("transferPlay");
const sn = document.getElementById("transferTest");
const so = document.getElementById("transferGif");
const sp = document.getElementById("transferVideo");
const sq = document.getElementById("transferFps");
const sr = document.getElementById("transferFpsValue");
const ss = document.getElementById("transferEstimate");
const st = sg.reduce((su, sv) => su + sv.length, 0) / sg.length / 1000;
let sw = TRANSFER_START_FPS;
let sx = 0;
let sy = null;
let sz = -1;
let sA = sg;
let sB = new Map();
const sC = (sD) => {
if (!sB.has(sD))
sB.set(sD, codeImage(sA[sD], sA.typeNumber));
return sB.get(sD);
};
const sE = () => {
sk.textContent = t("frameLine").replace("{i}", sx + 1).replace("{n}", sA.length).replace("{kb}", (sw * st).toFixed(1)).replace("{t}", clockText(sA.length / sw));
sr.textContent = sw + " fps";
ss.textContent = t(sg.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sg.length / sw)).replace("{n}", sg.length);
if (sz >= 0)
sl.textContent = t("testStep").replace("{k}", sz + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sw);
};
const sF = (sG) => {
if (sG >= sA.length && sz >= 0) {
sL();
return;
}
sx = (sG + sA.length) % sA.length;
sj.src = sC(sx);
if (sx === sA.length - 1) {
so.hidden = false;
sp.hidden = sW().length === 0;
}
sE();
};
const sH = (sI) => {
sm.innerHTML = sI ? ICON_PAUSE : ICON_PLAY;
sm.setAttribute("aria-label", t(sI ? "pause" : "play"));
};
const sJ = () => {
clearInterval(sy);
sy = setInterval(() => sF(sx + 1), 1000 / sw);
sH(true);
};
const sK = () => {
clearInterval(sy);
sy = null;
sH(false);
};
const sL = () => {
sz++;
if (sz >= TEST_SPEEDS.length) {
sM(true);
return;
}
sw = TEST_SPEEDS[sz];
sq.value = sw;
sA = buildCodes(sf, sw);
sB = new Map();
sF(0);
sJ();
};
const sM = (sN) => {
sz = -1;
sA = sg;
sB = new Map();
sw = TRANSFER_START_FPS;
sq.value = sw;
sK();
sn.textContent = t("speedTest");
sF(0);
sl.hidden = !sN;
sl.textContent = sN ? t("testDone") : "";
};
const sO = () => {
sl.hidden = false;
sn.textContent = t("stopTest");
sz = -1;
sL();
};
const sP = () => {
sK();
sz = -1;
si.hidden = true;
sj.removeAttribute("src");
so.hidden = true;
sp.hidden = true;
sl.hidden = true;
sn.textContent = t("speedTest");
};
const sQ = async () => {
so.disabled = true;
so.textContent = t("preparingGif");
try {
await loadQrLibs();
const sR = (makeQr(sg[0], sg.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const sS = await encodeGif(sR, sR, sg.length, Math.max(2, Math.round(100 / sw)), (sT) => codePixels(makeQr(sg[sT], sg.typeNumber), TRANSFER_GIF_SCALE, sR));
tv(sS, "wired-" + sf.session + ".gif");
}
catch (sU) {
alert(t("couldNotMakeGif") + (sU && sU.message ? sU.message : sU));
}
finally {
so.disabled = false;
so.textContent = t("downloadGif");
}
};
const sV = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function sW() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return sV.filter((sX) => MediaRecorder.isTypeSupported(sX));
}
const sY = async () => {
const sZ = sW();
if (sZ.length === 0) {
alert(t("videoUnsupported"));
return;
}
sp.disabled = true;
sp.textContent = t("preparingVideo");
try {
await loadQrLibs();
const s_ = (makeQr(sg[0], sg.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const s$ = document.createElement("canvas");
s$.width = s_;
s$.height = s_;
const ta = s$.getContext("2d");
const tb = ta.createImageData(s_, s_);
let tc = null;
let td = null;
for (const te of sZ) {
try {
tc = new MediaRecorder(s$.captureStream(sw), { mimeType: te, videoBitsPerSecond: 8000000 });
td = te;
break;
}
catch { }
}
if (!tc)
throw new Error(t("videoUnsupported"));
const tf = [];
tc.ondataavailable = (tg) => { if (tg.data && tg.data.size)
tf.push(tg.data); };
const th = new Promise((ti) => { tc.onstop = ti; });
tc.start();
const tj = 1000 / sw;
const tk = performance.now();
for (let tl = 0; tl < sg.length; tl++) {
await new Promise((tm) => setTimeout(tm, Math.max(0, tk + tl * tj - performance.now())));
const tn = codePixels(makeQr(sg[tl], sg.typeNumber), TRANSFER_VIDEO_SCALE, s_);
const tp = tb.data;
for (let tq = 0; tq < tn.length; tq++) {
const tr = tn[tq] ? 0 : 255;
tp[tq * 4] = tr;
tp[tq * 4 + 1] = tr;
tp[tq * 4 + 2] = tr;
tp[tq * 4 + 3] = 255;
}
ta.putImageData(tb, 0, 0);
}
await new Promise((ts) => setTimeout(ts, tj));
tc.stop();
await th;
const tt = td.startsWith("video/mp4") ? "mp4" : "webm";
tv(new Blob(tf, { type: td.split(";")[0] }), "wired-" + sf.session + "." + tt);
}
catch (tu) {
alert(t("couldNotMakeVideo") + (tu && tu.message ? tu.message : tu));
}
finally {
sp.disabled = false;
sp.textContent = t("downloadVideo");
}
};
const tv = (tw, ty) => {
const tz = URL.createObjectURL(tw);
const tA = document.createElement("a");
tA.href = tz;
tA.download = ty;
document.body.appendChild(tA);
tA.click();
tA.remove();
setTimeout(() => URL.revokeObjectURL(tz), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => sF(sx - 1);
document.getElementById("transferNext").onclick = () => sF(sx + 1);
sm.onclick = () => (sy ? sK() : sJ());
sn.onclick = () => (sz >= 0 ? sM(false) : sO());
sq.oninput = () => {
if (sz >= 0) {
sq.value = sw;
return;
}
sw = Number(sq.value);
sE();
if (sy)
sJ();
};
so.onclick = sQ;
sp.onclick = sY;
document.getElementById("transferClose").onclick = sP;
si.hidden = false;
so.hidden = true;
sp.hidden = true;
sl.hidden = true;
sq.min = TRANSFER_MIN_FPS;
sq.max = TRANSFER_MAX_FPS;
sq.value = TRANSFER_START_FPS;
sF(0);
sJ();
}
async function openReceiveDevice() {
closeSettings();
const tB = document.getElementById("receiveView");
const tC = document.getElementById("receiveVideo");
const tD = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (tE) {
alert(t("cannotUseCamera"));
return;
}
let tF;
try {
tF = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const tG = document.createElement("canvas");
const tH = tG.getContext("2d", { willReadFrequently: true });
const tI = new Map();
let tJ = 0;
let tK = null;
let tL = 0;
let tM = true;
const tN = () => {
tM = false;
tF.getTracks().forEach((tO) => tO.stop());
tC.srcObject = null;
tB.hidden = true;
};
document.getElementById("receiveClose").onclick = tN;
const tP = async () => {
tN();
let tQ;
try {
const tR = [...tI.keys()].sort((tS, tT) => tS - tT).map((tU) => tI.get(tU));
tQ = new Uint8Array(tR.reduce((tV, tW) => tV + tW.length, 0));
let tX = 0;
for (const tY of tR) {
tQ.set(tY, tX);
tX += tY.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([tQ], "transfer.enc", { type: "application/octet-stream" }));
};
const tZ = [];
let t_ = null;
const t$ = () => {
const ua = document.getElementById("receivePasses");
ua.replaceChildren();
for (const ub of tZ) {
if (!ub.ended || ub.firstIndex !== 1)
continue;
const uc = Math.max(0.001, (ub.last - ub.first) / 1000);
const ud = ub.seen.size > 1 ? (ub.seen.size - 1) / uc : 0;
const ue = document.createElement("li");
ue.textContent = t("passStats")
.replace("{f}", ub.fps ? ub.fps + " fps" : t("speedNotMarked"))
.replace("{r}", ub.seen.size)
.replace("{n}", tL)
.replace("{m}", tL - ub.seen.size)
.replace("{s}", ud.toFixed(1));
ua.appendChild(ue);
}
};
const uf = (ug, uh) => {
const ui = Date.now();
if (!t_ || ug < t_.lastIndex) {
if (t_)
t_.ended = true;
t_ = { fps: uh, seen: new Set(), first: ui, last: ui, lastIndex: 0, firstIndex: ug, ended: false };
tZ.push(t_);
t$();
}
if (uh !== null)
t_.fps = uh;
if (t_.seen.has(ug))
return;
t_.seen.add(ug);
t_.lastIndex = ug;
t_.last = ui;
};
const uj = () => {
if (!t_ || t_.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", tZ.length)
.replace("{r}", t_.seen.size)
.replace("{n}", tL)
.replace("{m}", t_.lastIndex - t_.seen.size);
};
const uk = (ul) => {
const um = Uint8Array.from(ul);
const un = new TextDecoder().decode(um.subarray(0, 48));
const uo = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(un);
const up = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(un);
const uq = uo || up;
if (!uq)
return;
const ur = up ? +uq[4] : null;
const us = +uq[2];
const ut = +uq[3];
if (tK === null) {
tK = uq[1];
tL = ut;
}
else if (uq[1] !== tK) {
tD.textContent = t("anotherSet");
return;
}
if (ut !== tL || us < 1 || us > tL)
return;
uf(us, ur);
uj();
if (tI.has(us))
return;
tI.set(us, Uint8Array.from(um.subarray(uq[0].length)));
if (tI.size === 1)
tJ = Date.now();
const uu = (Date.now() - tJ) / 1000;
const uv = tI.size >= 3 && tI.size < tL ? " " + t("aboutLeft").replace("{t}", durationText((tL - tI.size) * uu / tI.size)) : "";
tD.textContent = t("receivedText").replace("{k}", tI.size).replace("{n}", tL) + uv;
if (tI.size === tL && !document.getElementById("receiveMeasure").checked)
tP();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tB.hidden = false;
tD.textContent = t("lookingForCodes");
tC.srcObject = tF;
try {
await tC.play();
}
catch { }
const uw = () => {
if (!tM)
return;
if (tC.readyState >= 2 && tC.videoWidth) {
const ux = Math.min(1, 640 / tC.videoWidth);
tG.width = Math.round(tC.videoWidth * ux);
tG.height = Math.round(tC.videoHeight * ux);
tH.drawImage(tC, 0, 0, tG.width, tG.height);
const uy = tH.getImageData(0, 0, tG.width, tG.height);
const uz = jsQR(uy.data, uy.width, uy.height);
if (uz && uz.binaryData)
uk(uz.binaryData);
}
setTimeout(uw, SCAN_INTERVAL_MS);
};
uw();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uA) => {
if (uA.target.closest(".langRow"))
return;
if (uA.target.closest("a[download]"))
return;
if (uA.target.closest("a[href$='.html']"))
return;
if (uA.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const uB = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!uB)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(uB);
});
fileInput.addEventListener("change", async () => {
const uC = fileInput.files && fileInput.files[0];
if (!uC)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (uC.type === "application/pdf") {
if (uC.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(uC);
currentPdfName = uC.name;
previewPdfName.textContent = uC.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(uC)) {
await attachSound(uC);
return;
}
if (uC.type.startsWith("video/")) {
if (uC.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const uD = await fileToDataUrl(uC);
let uE = null;
try {
uE = await withTimeout(videoThumbnail(uC), 5000);
}
catch {
uE = null;
}
currentVideo = uD;
currentVideoThumb = uE;
previewVideo.src = videoSrc(uD);
if (uE)
previewVideo.poster = uE;
else {
previewVideo.removeAttribute("poster");
posterFor(uD).catch(() => videoPlaceholder()).then((uF) => { if (currentVideo === uD)
previewVideo.poster = uF; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(uC);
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
const uG = messageBox.value.trim();
if (!uG && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const uH = loadEntries();
if (editIndex !== null && !uH[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const uI = composerDraft();
const uJ = Object.assign({ time: now(), text: uG, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const uK = editIndex !== null ? uH[editIndex] : null;
let uL = null;
if (editIndex !== null && uH[editIndex]) {
const uM = uH[editIndex];
const uN = (uM.text || "") !== (uG || "") || (uM.photo || null) !== (currentPhoto || null) || (uM.video || null) !== (currentVideo || null) || (uM.pdf || null) !== (currentPdf || null) || (uM.audio || null) !== (currentAudio || null);
if (uN) {
uJ.edited = true;
uH[editIndex] = uJ;
uL = uK;
}
}
else {
uH.push(uJ);
}
if (uH.includes(uJ) && !!uG && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
uJ.ls = lsNameNow();
if (!saveEntries(uH, () => { restoreDraft(uI); renderList(); }))
return false;
if (uH.includes(uJ) && (uJ.ls || uL))
keepTextFile(uJ, uL);
clearComposer();
renderList(uH);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(uO) {
editIndex = uO.editIndex;
messageBox.value = uO.text;
currentPhoto = uO.photo;
currentVideo = uO.video;
currentVideoThumb = uO.videoThumb;
currentPdf = uO.pdf;
currentPdfName = uO.pdfName;
currentAudio = uO.audio;
currentAudioMeta = uO.audioMeta;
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
openEditor(uO.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((uP) => {
for (const uQ of uP)
for (const uR of uQ)
lsNames.add(uR);
}).catch(() => { });
async function moveMediaToBlobs(uS) {
for (const uT of uS) {
if (typeof uT[1] !== "string" || !uT[1].startsWith("data:"))
continue;
uT[1] = dataUrlToBlob(uT[1]);
await LainDB.put(uT[0], uT[1]).catch(() => { });
}
let uU = [];
try {
uU = await LainDB.all("lm");
}
catch {
uU = [];
}
for (const [uV, uW] of uU) {
if (!uW || typeof uW.data !== "string" || !uW.data.startsWith("data:"))
continue;
await LainDB.put(uV, { mime: uW.mime, data: dataUrlToBlob(uW.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (uX) => {
if (uX) {
mediaOk = true;
await moveMediaToBlobs(uX);
for (const [uY, uZ] of uX) {
if (uZ instanceof Blob)
addMedia(uY, uZ);
}
}
try {
await startPosts(uX);
}
catch {
postsBackend = "local";
}
renderList();
});
