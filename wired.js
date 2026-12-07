const APP_VERSION = "0.1.221";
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
for (const kq of ko) {
if (typeof kq.ls === "string" && kq.ls.endsWith(".ls")) {
kq.ls = kq.ls.slice(0, -3) + ".lt";
kp = true;
}
}
for (const kr of ["scripts", "LainArchive"]) {
const ks = (await LainDB.keys(kr)).filter((kt) => kt.endsWith(".ls"));
for (const ku of ks) {
const kv = await LainDB.get(ku, kr);
await LainDB.put(ku.slice(0, -3) + ".lt", kv, kr);
}
if (ks.length)
kp = true;
}
if (kp)
await LainDB.put(POSTS_KEY, ko, "posts");
for (const kw of ["scripts", "LainArchive"]) {
const kx = (await LainDB.keys(kw)).filter((ky) => ky.endsWith(".ls"));
for (const kz of kx)
await LainDB.del(kz, kw);
}
}
function makeZip(kA) {
const kB = new TextEncoder();
const kC = new Uint32Array(256);
for (let kD = 0; kD < 256; kD++) {
let kE = kD;
for (let kF = 0; kF < 8; kF++)
kE = kE & 1 ? 0xEDB88320 ^ (kE >>> 1) : kE >>> 1;
kC[kD] = kE >>> 0;
}
const kG = (kH) => {
let kI = 0xFFFFFFFF;
for (let kJ = 0; kJ < kH.length; kJ++)
kI = kC[(kI ^ kH[kJ]) & 0xFF] ^ (kI >>> 8);
return (kI ^ 0xFFFFFFFF) >>> 0;
};
const kK = new Date();
const kL = (kK.getHours() << 11) | (kK.getMinutes() << 5) | (kK.getSeconds() >> 1);
const kM = ((kK.getFullYear() - 1980) << 9) | ((kK.getMonth() + 1) << 5) | kK.getDate();
const kN = [];
const kO = [];
let kP = 0;
for (const kQ of kA) {
const kR = kB.encode(kQ.name);
const kS = kG(kQ.data);
const kT = kQ.data.length;
const kU = new DataView(new ArrayBuffer(30));
kU.setUint32(0, 0x04034b50, true);
kU.setUint16(4, 20, true);
kU.setUint16(6, 0x0800, true);
kU.setUint16(8, 0, true);
kU.setUint16(10, kL, true);
kU.setUint16(12, kM, true);
kU.setUint32(14, kS, true);
kU.setUint32(18, kT, true);
kU.setUint32(22, kT, true);
kU.setUint16(26, kR.length, true);
kU.setUint16(28, 0, true);
kN.push(new Uint8Array(kU.buffer), kR, kQ.data);
const kV = new DataView(new ArrayBuffer(46));
kV.setUint32(0, 0x02014b50, true);
kV.setUint16(4, 20, true);
kV.setUint16(6, 20, true);
kV.setUint16(8, 0x0800, true);
kV.setUint16(10, 0, true);
kV.setUint16(12, kL, true);
kV.setUint16(14, kM, true);
kV.setUint32(16, kS, true);
kV.setUint32(20, kT, true);
kV.setUint32(24, kT, true);
kV.setUint16(28, kR.length, true);
kV.setUint16(30, 0, true);
kV.setUint16(32, 0, true);
kV.setUint16(34, 0, true);
kV.setUint16(36, 0, true);
kV.setUint32(38, 0, true);
kV.setUint32(42, kP, true);
kO.push(new Uint8Array(kV.buffer), kR);
kP += 30 + kR.length + kT;
}
const kW = kO.reduce((kX, kY) => kX + kY.length, 0);
const kZ = new DataView(new ArrayBuffer(22));
kZ.setUint32(0, 0x06054b50, true);
kZ.setUint16(8, kA.length, true);
kZ.setUint16(10, kA.length, true);
kZ.setUint32(12, kW, true);
kZ.setUint32(16, kP, true);
return new Blob([...kN, ...kO, new Uint8Array(kZ.buffer)], { type: "application/zip" });
}
async function bytesOf(k_) {
if (k_ instanceof Blob)
return new Uint8Array(await k_.arrayBuffer());
return new Uint8Array(await (await fetch(k_)).arrayBuffer());
}
function extOf(k$, la) {
const lb = mimeOf(k$);
if (!lb)
return la;
const lc = lb.split("/")[1] || "bin";
return "." + lc.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const ld = [];
const le = new TextEncoder();
const lf = loadEntries();
const lg = new Set(lf.map((lh) => lh.ls).filter(Boolean));
let lj = 0;
let lk = 0;
for (const ll of lf) {
lk += 1;
const ln = "post_" + String(lk).padStart(4, "0");
if (ll.text)
ld.push(["posts/" + (ll.ls || ln + ".lt"), le.encode(await sealText(ll.text))]);
if (ll.photo && !safeMedia(ll.photo, "image"))
lj += 1;
else if (ll.photo)
ld.push(["posts/" + ln + "_picture" + extOf(ll.photo, ".jpg"), await bytesOf(ll.photo)]);
if (ll.video && !safeMedia(ll.video, "video"))
lj += 1;
else if (ll.video)
ld.push(["posts/" + ln + "_video" + extOf(ll.video, ".mp4"), await bytesOf(ll.video)]);
if (ll.audio && !safeMedia(ll.audio, "audio"))
lj += 1;
else if (ll.audio)
ld.push(["posts/" + ln + "_sound" + extOf(ll.audio, ".mp3"), await bytesOf(ll.audio)]);
if (ll.pdf && !safePdf(ll.pdf))
lj += 1;
else if (ll.pdf)
ld.push(["posts/" + ln + "_pdf.pdf", await bytesOf(ll.pdf)]);
}
for (const lo of ["scripts", "LainArchive", "lm"]) {
let lp = [];
try {
lp = await LainDB.all(lo);
}
catch {
lp = [];
}
for (const [lq, lr] of lp) {
if (lo === "scripts" && lg.has(lq))
continue;
const lt = typeof lr === "string" ? le.encode(lr) : await bytesOf(lr.data);
ld.push(["ScriptFiles/" + lo + "/" + lq, lt]);
}
}
return { files: ld, missing: lj };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lu) {
if (lu.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lu.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lv, lw, lx, ly) {
const lz = await crypto.subtle.importKey("raw", new TextEncoder().encode(lv), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lw, iterations: lx, hash: "SHA-256" }, lz, { name: "AES-GCM", length: 256 }, false, [ly]);
}
async function encryptBackup(lA, lB) {
const lC = new Uint8Array(BACKUP_HEADER);
lC.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lC.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lC.subarray(12, 28));
crypto.getRandomValues(lC.subarray(28, 40));
const lD = await deriveBackupKey(lB, lC.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lE = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lC.subarray(28, 40), additionalData: lC, tagLength: 128 }, lD, lA));
const lF = new Uint8Array(BACKUP_HEADER + lE.length);
lF.set(lC, 0);
lF.set(lE, BACKUP_HEADER);
return lF;
}
async function decryptBackup(lG, lH) {
if (!isEncryptedBackup(lG))
throw new Error(t("notEncryptedBackup"));
const lI = new DataView(lG.buffer, lG.byteOffset, lG.byteLength);
const lJ = lI.getUint32(8, false);
if (lJ < BACKUP_MIN_ITERATIONS || lJ > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lK = lG.subarray(0, BACKUP_HEADER);
const lL = await deriveBackupKey(lH, lG.subarray(12, 28), lJ, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lG.subarray(28, 40), additionalData: lK, tagLength: 128 }, lL, lG.subarray(BACKUP_HEADER)));
}
catch {
const lM = new Error(t("wrongPassword"));
lM.wrongPassword = true;
throw lM;
}
}
function askDialog(lN) {
const lO = document.getElementById("dialogWrap");
const lP = document.getElementById("dialogCheck");
const lQ = document.getElementById("dialogCheckRow");
const lR = document.getElementById("dialogPass");
const lS = document.getElementById("dialogPass2");
const lT = document.getElementById("dialogPassWrap");
const lU = document.getElementById("dialogPass2Wrap");
const lV = [[document.getElementById("dialogEye"), lR], [document.getElementById("dialogEye2"), lS]];
const lW = document.getElementById("dialogNote");
const lX = document.getElementById("dialogError");
const lY = document.getElementById("dialogOk");
const lZ = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lN.title;
document.getElementById("dialogText").textContent = lN.text;
document.getElementById("dialogCheckLabel").textContent = lN.checkLabel || "";
lQ.hidden = !lN.checkLabel;
lP.checked = !!lN.checkDefault;
lY.textContent = lN.okLabel;
lZ.textContent = t("cancel");
const l_ = () => (lN.checkLabel ? lP.checked : true);
const l$ = () => {
const ma = l_();
lR.disabled = !ma;
lS.disabled = !ma;
lT.hidden = !ma;
lU.hidden = !ma || !lN.passTwice;
if (!ma) {
lR.value = "";
lS.value = "";
}
lW.textContent = lN.checkLabel ? (ma ? lN.noteOn : lN.noteOff) : "";
lX.textContent = "";
};
const mb = () => lV.forEach(([mc, md]) => { md.type = "password"; mc.setAttribute("aria-pressed", "false"); mc.setAttribute("aria-label", mc === lV[0][0] ? t("showPassword") : t("showRepeated")); });
mb();
l$();
lX.textContent = lN.error || "";
return new Promise((me) => {
const mf = () => l$();
const mg = (mh) => {
const [mi, mj] = lV.find(([mk]) => mk === mh.currentTarget);
const ml = mj.type === "password";
mj.type = ml ? "text" : "password";
mi.setAttribute("aria-pressed", ml ? "true" : "false");
mi.setAttribute("aria-label", (mi === lV[0][0] ? t(ml ? "hidePassword" : "showPassword") : t(ml ? "hideRepeated" : "showRepeated")));
};
const mm = () => {
if (!l_())
return mq({ password: "", encrypt: false });
if (lR.value.length < lN.minLength) {
lX.textContent = lN.tooShort;
return;
}
if (lN.passTwice && lR.value !== lS.value) {
lX.textContent = t("passwordsDoNotMatch");
return;
}
mq({ password: lR.value, encrypt: true });
};
const mn = () => mq(null);
const mo = (mp) => {
if (mp.key === "Escape")
mn();
else if (mp.key === "Enter" && mp.target.tagName === "INPUT")
mm();
};
const mq = (mr) => {
lO.hidden = true;
lV.forEach(([mt]) => mt.removeEventListener("click", mg));
lP.removeEventListener("change", mf);
lY.removeEventListener("click", mm);
lZ.removeEventListener("click", mn);
lO.removeEventListener("keydown", mo);
lR.value = "";
lS.value = "";
mb();
me(mr);
};
lV.forEach(([mu]) => mu.addEventListener("click", mg));
lP.addEventListener("change", mf);
lY.addEventListener("click", mm);
lZ.addEventListener("click", mn);
lO.addEventListener("keydown", mo);
lO.hidden = false;
(l_() && !lT.hidden ? lR : lY).focus();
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
const mv = await askDialog(BACKUP_DIALOG);
if (!mv)
return;
try {
const { files: mw, missing: mx } = await backupFiles();
if (mw.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mx)
alert(t(mx === 1 ? "missingOne" : "missingMany").replace("{n}", mx));
const my = new Date();
const mz = (mA) => String(mA).padStart(2, "0");
const mB = mz(my.getDate()) + mz(my.getMonth() + 1) + my.getFullYear() + mz(my.getHours()) + mz(my.getMinutes()) + mz(my.getSeconds());
const mC = makeZip(mw.map(([mD, mE]) => ({ name: mD, data: mE })));
let mF;
if (mv.encrypt) {
const mG = await encryptBackup(new Uint8Array(await mC.arrayBuffer()), mv.password);
mF = new File([mG], "lainBackup_" + mB + ".enc", { type: "application/octet-stream" });
}
else {
mF = new File([mC], "lainBackup_" + mB + ".zip", { type: "application/zip" });
}
await shareOrDownload(mF);
}
catch (mH) {
alert(t("backupFailed") + (mH && mH.message ? mH.message : mH));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mI) {
const mJ = new DataView(mI.buffer, mI.byteOffset, mI.byteLength);
const mK = 1024 * 1024 * 1024;
let mL = mK;
let mM = -1;
for (let mN = mI.length - 22; mN >= Math.max(0, mI.length - 22 - 65557); mN--) {
if (mJ.getUint32(mN, true) === 0x06054b50) {
mM = mN;
break;
}
}
if (mM < 0)
throw new Error(t("notBackupZip"));
const mO = mJ.getUint16(mM + 10, true);
let mP = mJ.getUint32(mM + 16, true);
const mQ = new TextDecoder();
const mR = new Map();
const mS = (mT, mU) => { if (mT < 0 || mT + mU > mI.length)
throw new Error(t("zipDamaged")); };
for (let mV = 0; mV < mO; mV++) {
mS(mP, 46);
if (mJ.getUint32(mP, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mW = mJ.getUint16(mP + 10, true);
const mX = mJ.getUint32(mP + 20, true);
const mY = mJ.getUint32(mP + 24, true);
if (mY > mL)
throw new Error(t("backupTooLarge"));
const mZ = mJ.getUint16(mP + 28, true);
const m_ = mJ.getUint16(mP + 30, true);
const m$ = mJ.getUint16(mP + 32, true);
const na = mJ.getUint32(mP + 42, true);
mS(mP + 46, mZ);
const nb = mQ.decode(mI.subarray(mP + 46, mP + 46 + mZ));
mP += 46 + mZ + m_ + m$;
mS(na, 30);
if (mJ.getUint32(na, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nc = na + 30 + mJ.getUint16(na + 26, true) + mJ.getUint16(na + 28, true);
mS(nc, mX);
const nd = mI.subarray(nc, nc + mX);
if (mW === 0) {
mL -= nd.length;
mR.set(nb, nd);
}
else if (mW === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const ne = new Blob([nd]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nf = [];
let ng = 0;
for (;;) {
const { done: nh, value: ni } = await ne.read();
if (nh)
break;
ng += ni.length;
if (ng > mY || ng > mL)
throw new Error(t("zipDamagedLarge"));
nf.push(ni);
}
mL -= ng;
const nj = new Uint8Array(ng);
let nk = 0;
for (const nm of nf) {
nj.set(nm, nk);
nk += nm.length;
}
mR.set(nb, nj);
}
else
throw new Error(t("compressionUnsupported"));
}
return mR;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(nn) {
const no = nn.slice(nn.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[no] || "application/octet-stream";
}
function bytesToDataUrl(np, nq) {
return new Promise((nr, ns) => {
const nt = new FileReader();
nt.onload = () => nr(nt.result);
nt.onerror = () => ns(nt.error);
nt.readAsDataURL(new Blob([np], { type: nq }));
});
}
async function restoreBackup(nu) {
try {
let nv = new Uint8Array(await nu.arrayBuffer());
if (isEncryptedBackup(nv)) {
const nw = new DataView(nv.buffer, nv.byteOffset, nv.byteLength).getUint32(8, false);
if (nw < BACKUP_MIN_ITERATIONS || nw > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nx = "";
for (;;) {
const ny = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nx });
if (!ny)
return;
try {
nv = await decryptBackup(nv, ny.password);
break;
}
catch (nz) {
if (!nz.wrongPassword)
throw nz;
nx = nz.message;
}
}
}
const nA = await readZip(nv);
const nB = loadEntries();
const nC = new Set(nB.map((nD) => nD.ls).filter(Boolean));
const nE = new TextDecoder();
const nF = [];
const nG = [];
const nH = new Map();
const nI = [];
let nJ = 0;
const nK = (nL) => {
if (!nH.has(nL))
nH.set(nL, { id: nL, text: "", media: {} });
return nH.get(nL);
};
for (const [nM, nN] of nA) {
let nO;
if (nM.includes("..") || nM.startsWith("/")) {
nJ += 1;
continue;
}
if ((nO = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(nM))) {
const nP = nM.slice(6);
if (nC.has(nP))
continue;
const nQ = nO[1], nR = nO[2];
const nS = new Date(+nQ.slice(4), +nQ.slice(2, 4) - 1, +nQ.slice(0, 2), +nR.slice(0, 2), +nR.slice(2, 4), +nR.slice(4, 6));
const nT = nE.decode(nN);
nF.push([nP, nT]);
nG.push({ time: now(nS), text: await openText(nT), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nP });
}
else if ((nO = /^posts\/(post_\d{4})\.lt$/.exec(nM))) {
nK(nO[1]).text = nE.decode(nN);
}
else if ((nO = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nM))) {
nK(nO[1]).media[nO[2]] = { bytes: nN, name: nM.slice(nM.lastIndexOf("/") + 1) };
}
else if ((nO = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nM))) {
nI.push([nO[2], nO[1], nN]);
}
else {
nJ += 1;
}
}
const nU = [];
for (const nV of [...nH.keys()].sort()) {
const nW = nH.get(nV);
const nX = { time: now(), text: await openText(nW.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nY = nW.media;
if (nY.picture)
nX.photo = await bytesToDataUrl(nY.picture.bytes, backupMime(nY.picture.name));
if (nY.video)
nX.video = await bytesToDataUrl(nY.video.bytes, backupMime(nY.video.name));
if (nY.sound) {
nX.audio = await bytesToDataUrl(nY.sound.bytes, backupMime(nY.sound.name));
nX.audioName = nY.sound.name;
}
if (nY.pdf) {
nX.pdf = await bytesToDataUrl(nY.pdf.bytes, "application/pdf");
nX.pdfName = "PDF from backup";
}
nU.push(nX);
}
let nZ = 0;
for (const [n_, n$] of nF) {
await LainDB.put(n_, n$, "scripts");
nZ += 1;
}
for (const [oa, ob, oc] of nI) {
const od = await LainDB.get(oa, ob).catch(() => undefined);
if (od !== undefined)
continue;
if (ob === "lm")
await LainDB.put(oa, { mime: backupMime(oa), data: new Blob([oc], { type: backupMime(oa) }) }, "lm");
else
await LainDB.put(oa, nE.decode(oc), ob);
nZ += 1;
}
const oe = [...nG, ...nU];
if (oe.length > 0) {
if (!saveEntries(nB.concat(oe), () => renderList()))
return;
renderList();
}
const of = [];
of.push(t(oe.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oe.length));
of.push(t(nZ === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nZ));
if (nJ)
of.push(t(nJ === 1 ? "skippedOne" : "skippedMany").replace("{n}", nJ));
alert(of.join(", ") + ".");
}
catch (og) {
alert(t("restoreFailed") + (og && og.message ? og.message : og));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oh = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oh)
restoreBackup(oh);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(oi, oj) {
return { mime: mimeOf(oi) || oj, data: oi };
}
const lmAddresses = new Map();
function lmAddress(ol, om) {
if (!lmAddresses.has(ol)) {
const oo = URL.createObjectURL(om);
lmAddresses.set(ol, oo);
mediaInfo.set(oo, { key: ol, mime: om.type, blob: om });
}
return lmAddresses.get(ol);
}
function codeBlocksOf(op) {
const oq = String(op || "").split("\n");
const or = [];
for (let os = 0; os < oq.length; os++) {
if (oq[os].trim() !== "{{")
continue;
const ot = oq.findIndex((ou, ov) => ov > os && ou.trim() === "}}");
if (ot > os) {
or.push(oq.slice(os + 1, ot).join("\n"));
os = ot;
}
}
return or;
}
async function groupRows(ow) {
const ox = SCRIPT_GROUPS[ow];
let oy = [];
try {
oy = await LainDB.all(ox.store);
}
catch {
oy = [];
}
if (ox.ending)
oy = oy.filter(([oz]) => oz.endsWith(ox.ending));
const oA = new Set(loadEntries().filter((oB) => oB.ls && capsuleLocked(oB.text)).map((oC) => oC.ls));
oy = oy.filter(([oD]) => !oA.has(oD));
oy = await Promise.all(oy.map(async ([oE, oF]) => [oE, typeof oF === "string" ? await openText(oF) : oF]));
oy = oy.map(([oG, oH]) => [oG, oH && oH.data instanceof Blob ? { mime: oH.mime, data: lmAddress(oG, oH.data) } : oH]);
oy.sort((oI, oJ) => (lsSortKey(oI[0]) < lsSortKey(oJ[0]) ? 1 : -1));
if (ow !== "media" && ow !== "codes")
return oy;
const oK = [];
for (const oL of loadEntries().reverse()) {
if (capsuleLocked(oL.text))
continue;
const oM = oL.time || "";
if (ow === "codes") {
codeBlocksOf(oL.text).forEach((oN) => oK.push(["Code in post " + oM + ".lc", oN]));
continue;
}
if (safeMedia(oL.photo, "image"))
oK.push(["Picture in post " + oM, mediaValue(oL.photo, "image/jpeg")]);
if (safeMedia(oL.video, "video"))
oK.push(["Video in post " + oM, Object.assign(mediaValue(oL.video, "video/mp4"), { thumb: oL.videoThumb || null })]);
if (safePdf(oL.pdf))
oK.push(["PDF in post " + oM, mediaValue(oL.pdf, "application/pdf")]);
if (safeMedia(oL.audio, "audio"))
oK.push(["Music in post " + oM, Object.assign(mediaValue(oL.audio, "audio/mpeg"), { thumb: oL.audioCover || null })]);
}
return [...oK, ...oy];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((oO, oP) => {
oO.forEach((oQ) => {
if (!oQ.isIntersecting)
return;
oP.unobserve(oQ.target);
oQ.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(oR, oS) {
return new Promise((oT, oU) => {
const oV = new Image();
oV.onload = () => {
const oW = Math.min(1, oS / Math.max(oV.width, oV.height));
const oX = document.createElement("canvas");
oX.width = Math.max(1, Math.round(oV.width * oW));
oX.height = Math.max(1, Math.round(oV.height * oW));
oX.getContext("2d").drawImage(oV, 0, 0, oX.width, oX.height);
oT(oX.toDataURL("image/jpeg", 0.8));
};
oV.onerror = () => oU(new Error("no picture"));
oV.src = oR;
});
}
function thumbOf(oY) {
if (!thumbCache.has(oY.data)) {
const oZ = String(oY.mime || "");
let o_;
if (oZ.startsWith("image/"))
o_ = Promise.resolve(oY.data);
else if (oZ.startsWith("video/"))
o_ = oY.thumb ? Promise.resolve(oY.thumb) : posterFor(oY.data).catch(() => videoPlaceholder());
else if (oZ.startsWith("audio/"))
o_ = oY.thumb ? Promise.resolve(oY.thumb) : audioPlaceholder();
else
o_ = lainPdfCache.has(oY.data) ? Promise.resolve(lainPdfCache.get(oY.data)) : renderFirstPage(oY.data).then((o$) => { lainPdfCache.set(oY.data, o$); return o$; });
const pa = o_.then((pb) => scaleTo(pb, 120));
pa.catch(() => thumbCache.delete(oY.data));
thumbCache.set(oY.data, pa);
}
return thumbCache.get(oY.data);
}
function makeThumb(pc) {
const pd = document.createElement("div");
pd.className = "scriptThumb";
pd.setAttribute("aria-hidden", "true");
const pe = String(pc.mime || "").startsWith("video/") ? t("kindVideo") : String(pc.mime || "").startsWith("image/") ? t("kindPicture") : String(pc.mime || "").startsWith("audio/") ? t("music") : "PDF";
pd.__run = () => {
thumbOf(pc).then((pf) => {
const pg = document.createElement("img");
pg.alt = "";
pg.src = pf;
pd.replaceChildren(pg);
}).catch(() => { pd.textContent = pe; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pd);
else
pd.__run();
return pd;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(ph) {
let pi = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(ph);
if (pi)
return { d: +pi[1], m: +pi[2], y: +pi[3] };
pi = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(ph);
if (pi)
return { d: +pi[1], m: MONTHS.indexOf(pi[2]) + 1, y: +pi[3] };
return null;
}
function previewOf(pj, pk) {
if (typeof pk === "object") {
const pl = String(pk.mime || "");
return pl.startsWith("video/") ? t("kindVideo") : pl.startsWith("image/") ? t("kindPicture") : pl.startsWith("audio/") ? t("music") : "PDF";
}
const pm = String(pk).split("\n").map((pn) => pn.trim()).filter((po) => po && po !== "{{" && po !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pp = pm || "(empty)";
return pj.endsWith(".lc") ? t("codeColon") + pp : pp;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pq of Object.keys(SCRIPT_GROUPS)) {
const pr = (await groupRows(pq)).length;
const ps = document.createElement("button");
ps.type = "button";
ps.className = "scriptGroup";
ps.textContent = SCRIPT_GROUPS[pq].title + " (" + pr + ")";
ps.addEventListener("click", () => { scriptsGroup = pq; fillScripts(); });
scriptsList.appendChild(ps);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pu = await groupRows(scriptsGroup);
if (pu.length === 0) {
const pv = document.createElement("div");
pv.className = "scriptsEmpty";
pv.textContent = t("noFilesHere");
scriptsList.appendChild(pv);
}
let pw = null;
let py = null;
for (const [pz, pA] of pu) {
const pB = dayOf(pz);
if (pB) {
if (pB.y !== pw) {
const pC = document.createElement("div");
pC.className = "yearMark";
pC.textContent = String(pB.y);
scriptsList.appendChild(pC);
pw = pB.y;
py = null;
}
const pD = pB.y * 10000 + pB.m * 100 + pB.d;
if (pD !== py) {
const pE = document.createElement("div");
pE.className = "dayMark";
pE.textContent = dayOnScreen(pB.y, pB.m, pB.d);
scriptsList.appendChild(pE);
py = pD;
}
}
const pF = typeof pA === "object";
const pG = document.createElement("div");
pG.className = pF ? "scriptRow mediaRow" : "scriptRow";
const pH = document.createElement("div");
pH.className = "scriptMain";
pH.addEventListener("click", () => {
if (pF)
openMediaFile(pz, pA);
else
openScriptFile(pz, pA);
});
const pI = document.createElement("div");
pI.className = "scriptPreview";
pI.textContent = previewOf(pz, pA);
const pJ = document.createElement("span");
pJ.className = "scriptName";
pJ.textContent = pz;
pH.append(pI, pJ);
const pK = document.createElement("span");
pK.className = "md-codeTools";
const pL = document.createElement("button");
pL.type = "button";
pL.setAttribute("aria-label", t("downloadWord") + pz);
pL.innerHTML = CODE_ICON_DOWNLOAD;
pL.addEventListener("click", async () => {
if (pF) {
const pM = await (await fetch(pA.data)).blob();
shareOrDownload(new File([pM], pz, { type: pA.mime }));
}
else {
shareOrDownload(new File([pA], pz, { type: "text/plain" }));
}
});
pK.appendChild(pL);
if (pF)
pG.append(makeThumb(pA));
pG.append(pH, pK);
scriptsList.appendChild(pG);
}
}
function openScriptFile(pN, pO) {
const pP = document.createElement("div");
pP.className = "text";
const pQ = document.createElement("div");
pQ.className = "scriptFileTitle";
pQ.textContent = pN;
pP.appendChild(pQ);
if (pN.endsWith(".lc")) {
const pR = document.createElement("code");
pR.textContent = String(pO);
const pS = document.createElement("pre");
pS.className = "md-code language-arm";
pS.appendChild(pR);
pP.appendChild(codeBox(pS, pR));
}
else {
renderLainScript(pP, String(pO));
}
openFullPanel(pP);
}
function openMediaFile(pT, pU) {
const pV = document.createElement("div");
pV.className = "text";
const pW = document.createElement("div");
pW.className = "scriptFileTitle";
pW.textContent = pT;
pV.appendChild(pW);
const pX = safeMedia(pU.data, "image");
const pY = safeMedia(pU.data, "video");
const pZ = safeMedia(pU.data, "audio");
const p_ = safePdf(pU.data);
if (pU.mime.startsWith("video/") && pY) {
const p$ = document.createElement("video");
p$.className = "codeFullMedia";
p$.controls = true;
p$.playsInline = true;
p$.src = videoSrc(pY);
pV.appendChild(p$);
}
else if (pU.mime.startsWith("image/") && pX) {
const qa = document.createElement("img");
qa.className = "codeFullMedia";
qa.alt = pT;
qa.src = pX;
pV.appendChild(qa);
}
else if (pU.mime.startsWith("audio/") && pZ) {
const qb = document.createElement("audio");
qb.controls = true;
qb.src = videoSrc(pZ);
pV.appendChild(qb);
}
else if (pU.mime === "application/pdf" && p_) {
const qc = document.createElement("iframe");
qc.className = "scriptPdf";
qc.title = pT;
qc.src = p_;
pV.appendChild(qc);
}
else {
const qd = document.createElement("p");
qd.textContent = t("fileNotShown");
pV.appendChild(qd);
}
openFullPanel(pV);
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
const qe = txtInput.files[0];
txtInput.value = "";
if (!qe)
return;
scriptsMsg.textContent = "";
const qf = fileKind(qe);
if (!qf) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qe.size > qf.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qf.max / (1024 * 1024) * 10) / 10);
return;
}
if (qf.text) {
const qg = new Uint8Array(await qe.slice(0, 8192).arrayBuffer());
if (qg.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qe.slice(0, 16).arrayBuffer()), qf.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qf.mime);
return;
}
try {
const qh = lsNameNow(qf.ext);
if (qf.ext === ".lm") {
await LainDB.put(qh, { mime: qf.mime, data: new Blob([qe], { type: qf.mime }) }, "lm");
}
else {
await LainDB.put(qh, await qe.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qi) => {
qi.stopPropagation();
const qj = plusMenu.hidden;
plusMenu.hidden = !qj;
plusBtn.setAttribute("aria-expanded", String(qj));
closeSettings();
});
plusMenu.addEventListener("click", (qk) => {
if (qk.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (ql) => {
if (!plusMenu.contains(ql.target) && ql.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qm = document.getElementById("capsuleWrap");
const qn = document.getElementById("capsuleDate");
const qo = document.getElementById("capsuleTime");
const qp = document.getElementById("capsuleError");
const qq = document.getElementById("capsuleOk");
const qs = document.getElementById("capsuleRemove");
const qt = document.getElementById("capsuleCancel");
const qu = capsuleOf(messageBox.value);
qn.value = (qu ? qu.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qo.value = qu && qu.hasTime ? qu.opens.toTimeString().slice(0, 5) : "00:00";
qs.hidden = !qu;
qp.textContent = "";
const qv = () => {
qm.hidden = true;
qq.removeEventListener("click", qw);
qs.removeEventListener("click", qz);
qt.removeEventListener("click", qv);
};
const qw = () => {
const qx = visibleText(messageBox.value);
if (!qx.trim()) {
qp.textContent = t("writeThenTime");
return;
}
const qy = new Date(qn.value + "T" + (qo.value || "00:00"));
if (!qn.value || isNaN(qy.getTime())) {
qp.textContent = t("chooseDate");
return;
}
if (qy.getTime() <= Date.now()) {
qp.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qn.value + (qo.value ? " " + qo.value : "") + "]\n" + qx;
messageBox.dispatchEvent(new Event("input"));
qv();
};
const qz = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qv();
};
qq.addEventListener("click", qw);
qs.addEventListener("click", qz);
qt.addEventListener("click", qv);
qm.hidden = false;
qn.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qA) {
const qB = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qA || "");
if (!qB)
return null;
const qC = MONTH_NAMES.findIndex((qD) => qD.slice(0, 3) === qB[2].slice(0, 3));
return qC < 0 ? null : { year: +qB[3], month: qC };
}
function bookEl(qE, qF, qG) {
const qH = document.createElement(qE);
if (qF)
qH.className = qF;
if (qG !== undefined)
qH.textContent = qG;
return qH;
}
async function printMonthlyBook(qI) {
const [qJ, qK] = qI.split("-").map(Number);
const qL = loadEntries().filter((qM) => {
const qN = monthOfTime(qM.time);
return qN && qN.year === qJ && qN.month === qK - 1 && !capsuleLocked(qM.text);
});
const qO = document.getElementById("bookError");
if (!qL.length) {
qO.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qK - 1)).replace("{y}", qJ);
return false;
}
const qP = document.getElementById("bookView");
qP.textContent = "";
const qQ = bookEl("div", "bookCover");
qQ.appendChild(bookEl("h1", "", "Wired"));
qQ.appendChild(bookEl("h2", "", monthOnScreen(qK - 1) + " " + qJ));
qQ.appendChild(bookEl("p", "", qL.length + (qL.length === 1 ? t("postOne") : t("postMany"))));
qP.appendChild(qQ);
const qR = [];
for (const qS of qL) {
const qT = bookEl("div", "bookPost");
qT.appendChild(bookEl("div", "bookDate", timeOnScreen(qS.time)));
const qU = visibleText(qS.text);
if (qU)
qT.appendChild(bookEl("div", "bookText", qU));
const qV = safeMedia(qS.photo, "image");
if (qV) {
const qW = document.createElement("img");
qW.src = qV;
qW.alt = t("photoFromPost");
qR.push(qW);
qT.appendChild(qW);
}
const qX = [];
if (safeMedia(qS.video, "video"))
qX.push(t("videoNotPrinted"));
if (safeMedia(qS.audio, "audio"))
qX.push(t("musicNotPrinted"));
if (safePdf(qS.pdf))
qX.push(t("pdfNotPrinted"));
if (qX.length)
qT.appendChild(bookEl("div", "bookNote", qX.join(" \u00B7 ")));
qP.appendChild(qT);
}
await Promise.all(qR.map((qY) => (qY.decode ? qY.decode().catch(() => { }) : Promise.resolve())));
const qZ = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qP.textContent = "";
window.removeEventListener("afterprint", qZ);
};
window.addEventListener("afterprint", qZ);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const q_ = document.getElementById("bookWrap");
const q$ = document.getElementById("bookMonth");
const ra = document.getElementById("bookError");
const rb = document.getElementById("bookOk");
const rc = document.getElementById("bookCancel");
const rd = new Date();
q$.value = rd.getFullYear() + "-" + String(rd.getMonth() + 1).padStart(2, "0");
ra.textContent = "";
q_.hidden = false;
const rf = () => {
q_.hidden = true;
rb.removeEventListener("click", rg);
rc.removeEventListener("click", rf);
};
const rg = async () => {
if (!q$.value) {
ra.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(q$.value))
rf();
};
rb.addEventListener("click", rg);
rc.addEventListener("click", rf);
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
function durationText(rh) {
const ri = Math.max(0, Math.round(rh));
if (ri < 60)
return t("lessThanMinute");
const rj = Math.floor(ri / 3600);
const rk = Math.round((ri % 3600) / 60);
const rl = (rm, rn, ro) => (rm === 1 ? t(rn) : t(ro)).replace("{n}", rm);
if (rj === 0)
return rl(rk, "aboutMinuteOne", "aboutMinuteMany");
const rp = rk === 60 ? [rj + 1, 0] : [rj, rk];
return rl(rp[0], "aboutHourOne", "aboutHourMany") + (rp[1] ? " " + rl(rp[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rq) {
const { files: rr } = await backupFiles();
const rs = makeZip(rr.map(([rt, ru]) => ({ name: rt, data: ru })));
const rv = await encryptBackup(new Uint8Array(await rs.arrayBuffer()), rq);
const rw = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rx) => "0123456789abcdefghijklmnopqrstuvwxyz"[rx % 36]).join("");
return { bytes: rv, session: rw };
}
function buildCodes(ry, rz) {
const { bytes: rA, session: rB } = ry;
const rC = Math.max(1, Math.ceil(rA.length / TRANSFER_CHUNK));
const rD = [];
for (let rE = 0; rE < rC; rE++) {
const rF = rz === null
? "WIRED2|" + rB + "|" + (rE + 1) + "|" + rC + "|"
: "WIRED3|" + rB + "|" + (rE + 1) + "|" + rC + "|" + rz + "|";
const rG = new TextEncoder().encode(rF);
const rH = rA.subarray(rE * TRANSFER_CHUNK, (rE + 1) * TRANSFER_CHUNK);
const rI = new Uint8Array(rG.length + rH.length);
rI.set(rG, 0);
rI.set(rH, rG.length);
rD.push(rI);
}
let rJ = 0;
for (const rK of rD)
rJ = Math.max(rJ, makeQr(rK).getModuleCount());
rD.typeNumber = (rJ - 17) / 4;
return rD;
}
function clockText(rL) {
const rM = Math.max(0, Math.round(rL));
const rN = Math.floor(rM / 60);
const rO = rM % 60;
if (rN === 0)
return t("secOnly").replace("{s}", rO);
return t("minSec").replace("{m}", rN).replace("{s}", rO);
}
function makeQr(rP, rQ = 0) {
let rR = "";
for (const rS of rP)
rR += String.fromCharCode(rS);
const rT = qrcode(rQ, "L");
rT.addData(rR, "Byte");
rT.make();
return rT;
}
function codeImage(rU, rV) {
return makeQr(rU, rV).createDataURL(6, 4);
}
function codePixels(rW, rX, rY) {
const rZ = rW.getModuleCount();
const r_ = new Uint8Array(rY * rY);
const r$ = Math.floor((rY - rZ * rX) / 2);
for (let sa = 0; sa < rZ; sa++) {
for (let sb = 0; sb < rZ; sb++) {
if (!rW.isDark(sa, sb))
continue;
for (let sc = 0; sc < rX; sc++) {
const sd = (r$ + sa * rX + sc) * rY + r$ + sb * rX;
r_.fill(1, sd, sd + rX);
}
}
}
return r_;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((se) => new Promise((sf, sg) => {
const sh = document.createElement("script");
sh.src = se;
sh.onload = sf;
sh.onerror = () => sg(new Error("Could not load " + se));
document.head.appendChild(sh);
}))).catch((si) => { qrLibsReady = null; throw si; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const sj = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sj)
return;
let sk;
let sl;
try {
await loadQrLibs();
sk = await sealBackup(sj.password);
sl = buildCodes(sk, null);
}
catch (sm) {
alert(t("couldNotMakeCodes") + (sm && sm.message ? sm.message : sm));
return;
}
if (sl.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sl.length).replace("{t}", durationText(sl.length / TRANSFER_START_FPS))))
return;
const sn = document.getElementById("transferView");
const so = document.getElementById("transferImg");
const sp = document.getElementById("transferCount");
const sq = document.getElementById("transferTestInfo");
const sr = document.getElementById("transferPlay");
const ss = document.getElementById("transferTest");
const st = document.getElementById("transferGif");
const su = document.getElementById("transferVideo");
const sv = document.getElementById("transferFps");
const sw = document.getElementById("transferFpsValue");
const sx = document.getElementById("transferEstimate");
const sy = sl.reduce((sz, sA) => sz + sA.length, 0) / sl.length / 1000;
let sB = TRANSFER_START_FPS;
let sC = 0;
let sD = null;
let sE = -1;
let sF = sl;
let sG = new Map();
const sH = (sI) => {
if (!sG.has(sI))
sG.set(sI, codeImage(sF[sI], sF.typeNumber));
return sG.get(sI);
};
const sJ = () => {
sp.textContent = t("frameLine").replace("{i}", sC + 1).replace("{n}", sF.length).replace("{kb}", (sB * sy).toFixed(1)).replace("{t}", clockText(sF.length / sB));
sw.textContent = sB + " fps";
sx.textContent = t(sl.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sl.length / sB)).replace("{n}", sl.length);
if (sE >= 0)
sq.textContent = t("testStep").replace("{k}", sE + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sB);
};
const sK = (sL) => {
if (sL >= sF.length && sE >= 0) {
sQ();
return;
}
sC = (sL + sF.length) % sF.length;
so.src = sH(sC);
if (sC === sF.length - 1) {
st.hidden = false;
su.hidden = s$().length === 0;
}
sJ();
};
const sM = (sN) => {
sr.innerHTML = sN ? ICON_PAUSE : ICON_PLAY;
sr.setAttribute("aria-label", t(sN ? "pause" : "play"));
};
const sO = () => {
clearInterval(sD);
sD = setInterval(() => sK(sC + 1), 1000 / sB);
sM(true);
};
const sP = () => {
clearInterval(sD);
sD = null;
sM(false);
};
const sQ = () => {
sE++;
if (sE >= TEST_SPEEDS.length) {
sR(true);
return;
}
sB = TEST_SPEEDS[sE];
sv.value = sB;
sF = buildCodes(sk, sB);
sG = new Map();
sK(0);
sO();
};
const sR = (sS) => {
sE = -1;
sF = sl;
sG = new Map();
sB = TRANSFER_START_FPS;
sv.value = sB;
sP();
ss.textContent = t("speedTest");
sK(0);
sq.hidden = !sS;
sq.textContent = sS ? t("testDone") : "";
};
const sT = () => {
sq.hidden = false;
ss.textContent = t("stopTest");
sE = -1;
sQ();
};
const sU = () => {
sP();
sE = -1;
sn.hidden = true;
so.removeAttribute("src");
st.hidden = true;
su.hidden = true;
sq.hidden = true;
ss.textContent = t("speedTest");
};
const sV = async () => {
st.disabled = true;
st.textContent = t("preparingGif");
try {
await loadQrLibs();
const sW = (makeQr(sl[0], sl.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const sX = await encodeGif(sW, sW, sl.length, Math.max(2, Math.round(100 / sB)), (sY) => codePixels(makeQr(sl[sY], sl.typeNumber), TRANSFER_GIF_SCALE, sW));
tB(sX, "wired-" + sk.session + ".gif");
}
catch (sZ) {
alert(t("couldNotMakeGif") + (sZ && sZ.message ? sZ.message : sZ));
}
finally {
st.disabled = false;
st.textContent = t("downloadGif");
}
};
const s_ = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function s$() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return s_.filter((ta) => MediaRecorder.isTypeSupported(ta));
}
const tb = async () => {
const tc = s$();
if (tc.length === 0) {
alert(t("videoUnsupported"));
return;
}
su.disabled = true;
su.textContent = t("preparingVideo");
try {
await loadQrLibs();
const td = (makeQr(sl[0], sl.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const te = document.createElement("canvas");
te.width = td;
te.height = td;
const tf = te.getContext("2d");
const tg = tf.createImageData(td, td);
let th = null;
let ti = null;
for (const tj of tc) {
try {
th = new MediaRecorder(te.captureStream(sB), { mimeType: tj, videoBitsPerSecond: 8000000 });
ti = tj;
break;
}
catch { }
}
if (!th)
throw new Error(t("videoUnsupported"));
const tk = [];
th.ondataavailable = (tl) => { if (tl.data && tl.data.size)
tk.push(tl.data); };
const tm = new Promise((tn) => { th.onstop = tn; });
th.start();
const tp = 1000 / sB;
const tq = performance.now();
for (let tr = 0; tr < sl.length; tr++) {
await new Promise((ts) => setTimeout(ts, Math.max(0, tq + tr * tp - performance.now())));
const tt = codePixels(makeQr(sl[tr], sl.typeNumber), TRANSFER_VIDEO_SCALE, td);
const tu = tg.data;
for (let tv = 0; tv < tt.length; tv++) {
const tw = tt[tv] ? 0 : 255;
tu[tv * 4] = tw;
tu[tv * 4 + 1] = tw;
tu[tv * 4 + 2] = tw;
tu[tv * 4 + 3] = 255;
}
tf.putImageData(tg, 0, 0);
}
await new Promise((ty) => setTimeout(ty, tp));
th.stop();
await tm;
const tz = ti.startsWith("video/mp4") ? "mp4" : "webm";
tB(new Blob(tk, { type: ti.split(";")[0] }), "wired-" + sk.session + "." + tz);
}
catch (tA) {
alert(t("couldNotMakeVideo") + (tA && tA.message ? tA.message : tA));
}
finally {
su.disabled = false;
su.textContent = t("downloadVideo");
}
};
const tB = (tC, tD) => {
const tE = URL.createObjectURL(tC);
const tF = document.createElement("a");
tF.href = tE;
tF.download = tD;
document.body.appendChild(tF);
tF.click();
tF.remove();
setTimeout(() => URL.revokeObjectURL(tE), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => sK(sC - 1);
document.getElementById("transferNext").onclick = () => sK(sC + 1);
sr.onclick = () => (sD ? sP() : sO());
ss.onclick = () => (sE >= 0 ? sR(false) : sT());
sv.oninput = () => {
if (sE >= 0) {
sv.value = sB;
return;
}
sB = Number(sv.value);
sJ();
if (sD)
sO();
};
st.onclick = sV;
su.onclick = tb;
document.getElementById("transferClose").onclick = sU;
sn.hidden = false;
st.hidden = true;
su.hidden = true;
sq.hidden = true;
sv.min = TRANSFER_MIN_FPS;
sv.max = TRANSFER_MAX_FPS;
sv.value = TRANSFER_START_FPS;
sK(0);
sO();
}
async function openReceiveDevice() {
closeSettings();
const tG = document.getElementById("receiveView");
const tH = document.getElementById("receiveVideo");
const tI = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (tJ) {
alert(t("cannotUseCamera"));
return;
}
let tK;
try {
tK = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const tL = document.createElement("canvas");
const tM = tL.getContext("2d", { willReadFrequently: true });
const tN = new Map();
let tO = 0;
let tP = null;
let tQ = 0;
let tR = true;
const tS = () => {
tR = false;
tK.getTracks().forEach((tT) => tT.stop());
tH.srcObject = null;
tG.hidden = true;
};
document.getElementById("receiveClose").onclick = tS;
const tU = async () => {
tS();
let tV;
try {
const tW = [...tN.keys()].sort((tX, tY) => tX - tY).map((tZ) => tN.get(tZ));
tV = new Uint8Array(tW.reduce((t_, t$) => t_ + t$.length, 0));
let ua = 0;
for (const ub of tW) {
tV.set(ub, ua);
ua += ub.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([tV], "transfer.enc", { type: "application/octet-stream" }));
};
const uc = [];
let ud = null;
const ue = () => {
const uf = document.getElementById("receivePasses");
uf.replaceChildren();
for (const ug of uc) {
if (!ug.ended || ug.firstIndex !== 1)
continue;
const uh = Math.max(0.001, (ug.last - ug.first) / 1000);
const ui = ug.seen.size > 1 ? (ug.seen.size - 1) / uh : 0;
const uj = document.createElement("li");
uj.textContent = t("passStats")
.replace("{f}", ug.fps ? ug.fps + " fps" : t("speedNotMarked"))
.replace("{r}", ug.seen.size)
.replace("{n}", tQ)
.replace("{m}", tQ - ug.seen.size)
.replace("{s}", ui.toFixed(1));
uf.appendChild(uj);
}
};
const uk = (ul, um) => {
const un = Date.now();
if (!ud || ul < ud.lastIndex) {
if (ud)
ud.ended = true;
ud = { fps: um, seen: new Set(), first: un, last: un, lastIndex: 0, firstIndex: ul, ended: false };
uc.push(ud);
ue();
}
if (um !== null)
ud.fps = um;
if (ud.seen.has(ul))
return;
ud.seen.add(ul);
ud.lastIndex = ul;
ud.last = un;
};
const uo = () => {
if (!ud || ud.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uc.length)
.replace("{r}", ud.seen.size)
.replace("{n}", tQ)
.replace("{m}", ud.lastIndex - ud.seen.size);
};
const up = (uq) => {
const ur = Uint8Array.from(uq);
const us = new TextDecoder().decode(ur.subarray(0, 48));
const ut = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(us);
const uu = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(us);
const uv = ut || uu;
if (!uv)
return;
const uw = uu ? +uv[4] : null;
const ux = +uv[2];
const uy = +uv[3];
if (tP === null) {
tP = uv[1];
tQ = uy;
}
else if (uv[1] !== tP) {
tI.textContent = t("anotherSet");
return;
}
if (uy !== tQ || ux < 1 || ux > tQ)
return;
uk(ux, uw);
uo();
if (tN.has(ux))
return;
tN.set(ux, Uint8Array.from(ur.subarray(uv[0].length)));
if (tN.size === 1)
tO = Date.now();
const uz = (Date.now() - tO) / 1000;
const uA = tN.size >= 3 && tN.size < tQ ? " " + t("aboutLeft").replace("{t}", durationText((tQ - tN.size) * uz / tN.size)) : "";
tI.textContent = t("receivedText").replace("{k}", tN.size).replace("{n}", tQ) + uA;
if (tN.size === tQ && !document.getElementById("receiveMeasure").checked)
tU();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tG.hidden = false;
tI.textContent = t("lookingForCodes");
tH.srcObject = tK;
try {
await tH.play();
}
catch { }
const uB = () => {
if (!tR)
return;
if (tH.readyState >= 2 && tH.videoWidth) {
const uC = Math.min(1, 640 / tH.videoWidth);
tL.width = Math.round(tH.videoWidth * uC);
tL.height = Math.round(tH.videoHeight * uC);
tM.drawImage(tH, 0, 0, tL.width, tL.height);
const uD = tM.getImageData(0, 0, tL.width, tL.height);
const uE = jsQR(uD.data, uD.width, uD.height);
if (uE && uE.binaryData)
up(uE.binaryData);
}
setTimeout(uB, SCAN_INTERVAL_MS);
};
uB();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uF) => {
if (uF.target.closest(".langRow"))
return;
if (uF.target.closest("a[download]"))
return;
if (uF.target.closest("a[href$='.html']"))
return;
if (uF.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const uG = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!uG)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(uG);
});
fileInput.addEventListener("change", async () => {
const uH = fileInput.files && fileInput.files[0];
if (!uH)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (uH.type === "application/pdf") {
if (uH.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(uH);
currentPdfName = uH.name;
previewPdfName.textContent = uH.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(uH)) {
await attachSound(uH);
return;
}
if (uH.type.startsWith("video/")) {
if (uH.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const uI = await fileToDataUrl(uH);
let uJ = null;
try {
uJ = await withTimeout(videoThumbnail(uH), 5000);
}
catch {
uJ = null;
}
currentVideo = uI;
currentVideoThumb = uJ;
previewVideo.src = videoSrc(uI);
if (uJ)
previewVideo.poster = uJ;
else {
previewVideo.removeAttribute("poster");
posterFor(uI).catch(() => videoPlaceholder()).then((uK) => { if (currentVideo === uI)
previewVideo.poster = uK; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(uH);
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
const uL = messageBox.value.trim();
if (!uL && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const uM = loadEntries();
if (editIndex !== null && !uM[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const uN = composerDraft();
const uO = Object.assign({ time: now(), text: uL, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const uP = editIndex !== null ? uM[editIndex] : null;
let uQ = null;
if (editIndex !== null && uM[editIndex]) {
const uR = uM[editIndex];
const uS = (uR.text || "") !== (uL || "") || (uR.photo || null) !== (currentPhoto || null) || (uR.video || null) !== (currentVideo || null) || (uR.pdf || null) !== (currentPdf || null) || (uR.audio || null) !== (currentAudio || null);
if (uS) {
uO.edited = true;
uM[editIndex] = uO;
uQ = uP;
}
}
else {
uM.push(uO);
}
if (uM.includes(uO) && !!uL && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
uO.ls = lsNameNow();
if (!saveEntries(uM, () => { restoreDraft(uN); renderList(); }))
return false;
if (uM.includes(uO) && (uO.ls || uQ))
keepTextFile(uO, uQ);
clearComposer();
renderList(uM);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(uT) {
editIndex = uT.editIndex;
messageBox.value = uT.text;
currentPhoto = uT.photo;
currentVideo = uT.video;
currentVideoThumb = uT.videoThumb;
currentPdf = uT.pdf;
currentPdfName = uT.pdfName;
currentAudio = uT.audio;
currentAudioMeta = uT.audioMeta;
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
openEditor(uT.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((uU) => {
for (const uV of uU)
for (const uW of uV)
lsNames.add(uW);
}).catch(() => { });
async function moveMediaToBlobs(uX) {
for (const uY of uX) {
if (typeof uY[1] !== "string" || !uY[1].startsWith("data:"))
continue;
uY[1] = dataUrlToBlob(uY[1]);
await LainDB.put(uY[0], uY[1]).catch(() => { });
}
let uZ = [];
try {
uZ = await LainDB.all("lm");
}
catch {
uZ = [];
}
for (const [u_, u$] of uZ) {
if (!u$ || typeof u$.data !== "string" || !u$.data.startsWith("data:"))
continue;
await LainDB.put(u_, { mime: u$.mime, data: dataUrlToBlob(u$.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (va) => {
if (va) {
mediaOk = true;
await moveMediaToBlobs(va);
for (const [vb, vc] of va) {
if (vc instanceof Blob)
addMedia(vb, vc);
}
}
try {
await startPosts(va);
}
catch {
postsBackend = "local";
}
renderList();
});
