const APP_VERSION = "0.1.219";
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
function linkPreviewFor(hQ) {
const hR = /https:\/\/[^\s<>"']+/.exec(hQ || "");
if (!hR)
return null;
const hS = hR[0].replace(/[.,;:!?)]+$/, "");
let hT = "";
try {
hT = new URL(hS).hostname;
}
catch (hU) {
return null;
}
if (!hT)
return null;
const hV = document.createElement("div");
hV.className = "linkPreview";
const hW = document.createElement("a");
hW.className = "linkPreviewPic";
hW.href = hS;
hW.target = "_blank";
hW.rel = "noopener noreferrer";
hW.setAttribute("aria-label", t("openLink"));
const hX = document.createElement("img");
hX.src = "link-default.png";
hX.alt = "";
hX.width = 1200;
hX.height = 630;
hX.loading = "lazy";
hW.appendChild(hX);
const hY = document.createElement("a");
hY.className = "linkPreviewDomain";
hY.href = hS;
hY.target = "_blank";
hY.rel = "noopener noreferrer";
hY.textContent = hT;
hV.append(hW, hY);
return hV;
}
function renderList(hZ) {
stopAudioTrack();
const h_ = hZ || loadEntries();
nextCapsuleAt = Math.min(...h_.map((h$) => { const ia = capsuleOf(h$.text); return ia && Date.now() < ia.opens.getTime() ? ia.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (h_.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const ib = document.createDocumentFragment();
h_.map((ic, ie) => ({ e: ic, i: ie })).forEach(({ e: ig, i: ih }) => {
const ii = document.createElement("div");
ii.className = "entry";
const ij = capsuleOf(ig.text);
if (ij && capsuleLocked(ig.text)) {
const ik = isSealed(ig.text);
ii.classList.add("locked");
ii.appendChild(userPostHeader({ time: ig.time, edited: ig.edited }));
const il = document.createElement("div");
il.className = "capsuleNote";
il.textContent = ik && Date.now() >= ij.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(ij.opens);
ii.appendChild(il);
ib.appendChild(makeSwipeable(ii, () => deleteEntry(ih), () => { if (!ik)
editEntry(ih); }));
return;
}
ii.appendChild(userPostHeader(Object.assign({}, ig, { text: visibleText(ig.text) })));
if (safeMedia(ig.photo, "image")) {
const im = document.createElement("img");
im.src = safeMedia(ig.photo, "image");
im.alt = t("photoInPost");
im.className = "postMedia";
ii.classList.add("hasMedia");
ii.appendChild(im);
}
if (safeMedia(ig.video, "video")) {
const io = document.createElement("video");
io.src = videoSrc(safeMedia(ig.video, "video"));
io.controls = true;
io.preload = "metadata";
if (safeMedia(ig.videoThumb, "image"))
io.poster = safeMedia(ig.videoThumb, "image");
else
queuePoster(io, safeMedia(ig.video, "video"));
io.playsInline = true;
io.className = "postVideo postMedia";
ii.classList.add("hasMedia");
ii.appendChild(io);
}
const ip = pdfLinkFor(ig);
if (ip) {
ii.appendChild(pdfPreviewFor(ig));
ii.appendChild(ip);
}
const iq = audioCardFor(ig);
if (iq)
ii.appendChild(iq);
const ir = visibleText(ig.text);
if (!safeMedia(ig.photo, "image") && !safeMedia(ig.video, "video")) {
const is = linkPreviewFor(ir);
if (is)
ii.appendChild(is);
}
if (ir) {
const iu = document.createElement("div");
iu.className = "text";
renderLainScript(iu, ir);
ii.appendChild(iu);
ii.appendChild(userPostFooter(ir));
}
if (ig.emojis && ig.emojis.length) {
const iw = document.createElement("div");
iw.className = "emojis";
iw.textContent = ig.emojis.join(" ");
ii.appendChild(iw);
}
ib.appendChild(makeSwipeable(ii, () => deleteEntry(ih), () => editEntry(ih)));
});
postList.appendChild(ib);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(ix) {
editArea.value = ix;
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
function editEntry(iy) {
const iz = loadEntries()[iy];
if (!iz)
return;
editIndex = iy;
const iA = [iz.text || "", ...(iz.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iz.photo || null;
currentVideo = iz.video || null;
currentVideoThumb = safeMedia(iz.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iz.pdf) || null;
currentPdfName = iz.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iz.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iz.audioName || "", title: iz.audioTitle || "", artist: iz.audioArtist || "", album: iz.audioAlbum || "", year: iz.audioYear || "", duration: iz.audioDuration || 0, cover: safeMedia(iz.audioCover, "image") || null } : null;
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
openEditor(iA);
}
function deleteEntry(iB) {
const iC = loadEntries();
const iD = iC[iB];
iC.splice(iB, 1);
const iE = () => { if (iD && iD.ls)
LainDB.del(iD.ls, "scripts").catch(() => { }); };
saveEntries(iC, () => renderList(), iE);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iF = messageBox.scrollHeight;
const iG = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iF, iG) + "px";
messageBox.style.overflowY = iF > iG ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iH = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iH;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iI) {
const iJ = iI || new Date();
const iK = iJ.toLocaleDateString("en-GB", { weekday: "short" });
const iL = iJ.toLocaleDateString("en-GB", { month: "short" });
const iM = iJ.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return iK + " " + iJ.getDate() + ". " + iL + " " + iJ.getFullYear() + " @ " + iM;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(iN) { return iN.charAt(0).toUpperCase() + iN.slice(1); }
function dateTextOnScreen(iO) {
if (isEnglish())
return now(iO);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(iO);
}
function timeOnScreen(iP) {
const iQ = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(iP || "");
const iR = iQ ? MONTHS_EN.indexOf(iQ[2]) : -1;
if (!iQ || iR < 0 || isEnglish())
return iP;
const iS = (+iQ[4] % 12) + (iQ[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+iQ[3], iR, +iQ[1], iS, +iQ[5]));
}
function monthOnScreen(iT) {
if (isEnglish())
return MONTH_NAMES[iT];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, iT, 1)));
}
function dayOnScreen(iU, iV, iW) {
if (isEnglish())
return iW + " " + MONTHS_EN[iV - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(iU, iV - 1, iW));
}
function shrinkPhoto(iX) {
return new Promise((iY, iZ) => {
const i_ = URL.createObjectURL(iX);
const i$ = new Image();
i$.onload = () => {
const ja = 900;
const jb = Math.min(1, ja / Math.max(i$.width, i$.height));
const jc = document.createElement("canvas");
jc.width = Math.round(i$.width * jb);
jc.height = Math.round(i$.height * jb);
const jd = jc.getContext("2d");
jd.fillStyle = "#ffffff";
jd.fillRect(0, 0, jc.width, jc.height);
jd.drawImage(i$, 0, 0, jc.width, jc.height);
URL.revokeObjectURL(i_);
iY(jc.toDataURL("image/jpeg", 0.8));
};
i$.onerror = () => { URL.revokeObjectURL(i_); iZ(); };
i$.src = i_;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const je = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!je && !searchOnlyEdited)
return;
const jf = loadEntries().map((jg, jh) => ({ e: jg, i: jh })).filter(({ e: ji }) => {
if (searchOnlyEdited && !ji.edited)
return false;
if (capsuleLocked(ji.text))
return false;
if (!je)
return true;
const jj = ji.pdf ? " open pdf " + (ji.pdfName || "") : "";
const jk = ji.audio ? " " + [ji.audioTitle, ji.audioArtist, ji.audioAlbum].filter(Boolean).join(" ") : "";
const jl = ((ji.time || "") + " " + visibleText(ji.text) + " " + (ji.emojis || []).join(" ") + jj + jk).toLowerCase();
return jl.includes(je);
});
if (jf.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jf.forEach(({ e: jm, i: jn }) => {
const jo = document.createElement("div");
jo.className = "entry";
jo.appendChild(userPostHeader(Object.assign({}, jm, { text: visibleText(jm.text) })));
if (safeMedia(jm.photo, "image")) {
const jp = document.createElement("img");
jp.src = safeMedia(jm.photo, "image");
jp.alt = t("photoInPost");
jp.className = "postMedia";
jo.classList.add("hasMedia");
jo.appendChild(jp);
}
if (safeMedia(jm.video, "video")) {
const jq = document.createElement("video");
jq.src = videoSrc(safeMedia(jm.video, "video"));
jq.controls = true;
jq.preload = "metadata";
if (safeMedia(jm.videoThumb, "image"))
jq.poster = safeMedia(jm.videoThumb, "image");
else
queuePoster(jq, safeMedia(jm.video, "video"));
jq.playsInline = true;
jq.className = "postVideo postMedia";
jo.classList.add("hasMedia");
jo.appendChild(jq);
}
const jr = pdfLinkFor(jm);
if (jr) {
jo.appendChild(pdfPreviewFor(jm));
jo.appendChild(jr);
}
const js = audioCardFor(jm);
if (js)
jo.appendChild(js);
const jt = visibleText(jm.text);
if (!safeMedia(jm.photo, "image") && !safeMedia(jm.video, "video")) {
const ju = linkPreviewFor(jt);
if (ju)
jo.appendChild(ju);
}
if (jt) {
const jv = document.createElement("div");
jv.className = "text";
renderLainScript(jv, jt);
jo.appendChild(jv);
jo.appendChild(userPostFooter(jt));
}
if (jm.emojis && jm.emojis.length) {
const jw = document.createElement("div");
jw.className = "emojis";
jw.textContent = jm.emojis.join(" ");
jo.appendChild(jw);
}
searchList.appendChild(makeSwipeable(jo, () => { deleteEntry(jn); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jn); }));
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
const jx = localStorage.getItem(THEME_KEY);
return jx && Object.prototype.hasOwnProperty.call(THEME_LOOK, jx) ? jx : null;
}
catch {
return null;
}
}
function currentMode() {
const jy = document.documentElement.getAttribute("data-theme");
if (jy)
return jy;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jz) {
const jA = document.documentElement;
if (jz)
jA.setAttribute("data-theme", THEME_LOOK[jz]);
else
jA.removeAttribute("data-theme");
try {
if (jz)
localStorage.setItem(THEME_KEY, jz);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jB = currentMode();
themeBtn.innerHTML = jB === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jB === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jB === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jC) { }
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
navBtn.addEventListener("click", (jD) => {
jD.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jE) {
return jE.slice(4, 8) + jE.slice(2, 4) + jE.slice(0, 2) + jE.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jF, jG) {
const jH = (jI, jJ) => jJ.every((jK, jL) => jF[jI + jL] === jK);
const jM = (jN, jO) => [...jO].every((jP, jQ) => jF[jN + jQ] === jP.charCodeAt(0));
if (jG === "image/jpeg")
return jH(0, [0xff, 0xd8, 0xff]);
if (jG === "image/png")
return jH(0, [0x89, 0x50, 0x4e, 0x47]);
if (jG === "image/gif")
return jM(0, "GIF8");
if (jG === "image/webp")
return jM(0, "RIFF") && jM(8, "WEBP");
if (jG === "image/heic")
return jM(4, "ftyp");
if (jG === "application/pdf")
return jM(0, "%PDF");
if (jG === "video/webm")
return jH(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jG.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jR) => jM(4, jR));
return false;
}
function fileKind(jS) {
const jT = jS.name.includes(".") ? jS.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jT))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jT))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jU = MEDIA_MIME[jT];
if (!jU)
return null;
const jV = jU === "application/pdf" ? MAX_PDF_BYTES : jU.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jU, max: jV, text: false };
}
async function renameLsFiles(jW) {
let jX = false;
for (const jY of jW) {
if (typeof jY.ls === "string" && jY.ls.endsWith(".ls")) {
jY.ls = jY.ls.slice(0, -3) + ".lt";
jX = true;
}
}
for (const jZ of ["scripts", "LainArchive"]) {
const j_ = (await LainDB.keys(jZ)).filter((j$) => j$.endsWith(".ls"));
for (const ka of j_) {
const kb = await LainDB.get(ka, jZ);
await LainDB.put(ka.slice(0, -3) + ".lt", kb, jZ);
}
if (j_.length)
jX = true;
}
if (jX)
await LainDB.put(POSTS_KEY, jW, "posts");
for (const kc of ["scripts", "LainArchive"]) {
const kd = (await LainDB.keys(kc)).filter((ke) => ke.endsWith(".ls"));
for (const kf of kd)
await LainDB.del(kf, kc);
}
}
function makeZip(kg) {
const kh = new TextEncoder();
const ki = new Uint32Array(256);
for (let kj = 0; kj < 256; kj++) {
let kk = kj;
for (let kl = 0; kl < 8; kl++)
kk = kk & 1 ? 0xEDB88320 ^ (kk >>> 1) : kk >>> 1;
ki[kj] = kk >>> 0;
}
const km = (kn) => {
let ko = 0xFFFFFFFF;
for (let kp = 0; kp < kn.length; kp++)
ko = ki[(ko ^ kn[kp]) & 0xFF] ^ (ko >>> 8);
return (ko ^ 0xFFFFFFFF) >>> 0;
};
const kq = new Date();
const kr = (kq.getHours() << 11) | (kq.getMinutes() << 5) | (kq.getSeconds() >> 1);
const ks = ((kq.getFullYear() - 1980) << 9) | ((kq.getMonth() + 1) << 5) | kq.getDate();
const kt = [];
const ku = [];
let kv = 0;
for (const kw of kg) {
const kx = kh.encode(kw.name);
const ky = km(kw.data);
const kz = kw.data.length;
const kA = new DataView(new ArrayBuffer(30));
kA.setUint32(0, 0x04034b50, true);
kA.setUint16(4, 20, true);
kA.setUint16(6, 0x0800, true);
kA.setUint16(8, 0, true);
kA.setUint16(10, kr, true);
kA.setUint16(12, ks, true);
kA.setUint32(14, ky, true);
kA.setUint32(18, kz, true);
kA.setUint32(22, kz, true);
kA.setUint16(26, kx.length, true);
kA.setUint16(28, 0, true);
kt.push(new Uint8Array(kA.buffer), kx, kw.data);
const kB = new DataView(new ArrayBuffer(46));
kB.setUint32(0, 0x02014b50, true);
kB.setUint16(4, 20, true);
kB.setUint16(6, 20, true);
kB.setUint16(8, 0x0800, true);
kB.setUint16(10, 0, true);
kB.setUint16(12, kr, true);
kB.setUint16(14, ks, true);
kB.setUint32(16, ky, true);
kB.setUint32(20, kz, true);
kB.setUint32(24, kz, true);
kB.setUint16(28, kx.length, true);
kB.setUint16(30, 0, true);
kB.setUint16(32, 0, true);
kB.setUint16(34, 0, true);
kB.setUint16(36, 0, true);
kB.setUint32(38, 0, true);
kB.setUint32(42, kv, true);
ku.push(new Uint8Array(kB.buffer), kx);
kv += 30 + kx.length + kz;
}
const kC = ku.reduce((kD, kE) => kD + kE.length, 0);
const kF = new DataView(new ArrayBuffer(22));
kF.setUint32(0, 0x06054b50, true);
kF.setUint16(8, kg.length, true);
kF.setUint16(10, kg.length, true);
kF.setUint32(12, kC, true);
kF.setUint32(16, kv, true);
return new Blob([...kt, ...ku, new Uint8Array(kF.buffer)], { type: "application/zip" });
}
async function bytesOf(kG) {
if (kG instanceof Blob)
return new Uint8Array(await kG.arrayBuffer());
return new Uint8Array(await (await fetch(kG)).arrayBuffer());
}
function extOf(kH, kI) {
const kJ = mimeOf(kH);
if (!kJ)
return kI;
const kK = kJ.split("/")[1] || "bin";
return "." + kK.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const kL = [];
const kM = new TextEncoder();
const kN = loadEntries();
const kO = new Set(kN.map((kP) => kP.ls).filter(Boolean));
let kQ = 0;
let kR = 0;
for (const kS of kN) {
kR += 1;
const kT = "post_" + String(kR).padStart(4, "0");
if (kS.text)
kL.push(["posts/" + (kS.ls || kT + ".lt"), kM.encode(await sealText(kS.text))]);
if (kS.photo && !safeMedia(kS.photo, "image"))
kQ += 1;
else if (kS.photo)
kL.push(["posts/" + kT + "_picture" + extOf(kS.photo, ".jpg"), await bytesOf(kS.photo)]);
if (kS.video && !safeMedia(kS.video, "video"))
kQ += 1;
else if (kS.video)
kL.push(["posts/" + kT + "_video" + extOf(kS.video, ".mp4"), await bytesOf(kS.video)]);
if (kS.audio && !safeMedia(kS.audio, "audio"))
kQ += 1;
else if (kS.audio)
kL.push(["posts/" + kT + "_sound" + extOf(kS.audio, ".mp3"), await bytesOf(kS.audio)]);
if (kS.pdf && !safePdf(kS.pdf))
kQ += 1;
else if (kS.pdf)
kL.push(["posts/" + kT + "_pdf.pdf", await bytesOf(kS.pdf)]);
}
for (const kU of ["scripts", "LainArchive", "lm"]) {
let kV = [];
try {
kV = await LainDB.all(kU);
}
catch {
kV = [];
}
for (const [kW, kX] of kV) {
if (kU === "scripts" && kO.has(kW))
continue;
const kY = typeof kX === "string" ? kM.encode(kX) : await bytesOf(kX.data);
kL.push(["ScriptFiles/" + kU + "/" + kW, kY]);
}
}
return { files: kL, missing: kQ };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kZ) {
if (kZ.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kZ.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(k_, k$, la, lb) {
const lc = await crypto.subtle.importKey("raw", new TextEncoder().encode(k_), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: k$, iterations: la, hash: "SHA-256" }, lc, { name: "AES-GCM", length: 256 }, false, [lb]);
}
async function encryptBackup(ld, le) {
const lf = new Uint8Array(BACKUP_HEADER);
lf.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lf.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lf.subarray(12, 28));
crypto.getRandomValues(lf.subarray(28, 40));
const lg = await deriveBackupKey(le, lf.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lh = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lf.subarray(28, 40), additionalData: lf, tagLength: 128 }, lg, ld));
const lj = new Uint8Array(BACKUP_HEADER + lh.length);
lj.set(lf, 0);
lj.set(lh, BACKUP_HEADER);
return lj;
}
async function decryptBackup(lk, ll) {
if (!isEncryptedBackup(lk))
throw new Error(t("notEncryptedBackup"));
const ln = new DataView(lk.buffer, lk.byteOffset, lk.byteLength);
const lo = ln.getUint32(8, false);
if (lo < BACKUP_MIN_ITERATIONS || lo > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lp = lk.subarray(0, BACKUP_HEADER);
const lq = await deriveBackupKey(ll, lk.subarray(12, 28), lo, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lk.subarray(28, 40), additionalData: lp, tagLength: 128 }, lq, lk.subarray(BACKUP_HEADER)));
}
catch {
const lr = new Error(t("wrongPassword"));
lr.wrongPassword = true;
throw lr;
}
}
function askDialog(lt) {
const lu = document.getElementById("dialogWrap");
const lv = document.getElementById("dialogCheck");
const lw = document.getElementById("dialogCheckRow");
const lx = document.getElementById("dialogPass");
const ly = document.getElementById("dialogPass2");
const lz = document.getElementById("dialogPassWrap");
const lA = document.getElementById("dialogPass2Wrap");
const lB = [[document.getElementById("dialogEye"), lx], [document.getElementById("dialogEye2"), ly]];
const lC = document.getElementById("dialogNote");
const lD = document.getElementById("dialogError");
const lE = document.getElementById("dialogOk");
const lF = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lt.title;
document.getElementById("dialogText").textContent = lt.text;
document.getElementById("dialogCheckLabel").textContent = lt.checkLabel || "";
lw.hidden = !lt.checkLabel;
lv.checked = !!lt.checkDefault;
lE.textContent = lt.okLabel;
lF.textContent = t("cancel");
const lG = () => (lt.checkLabel ? lv.checked : true);
const lH = () => {
const lI = lG();
lx.disabled = !lI;
ly.disabled = !lI;
lz.hidden = !lI;
lA.hidden = !lI || !lt.passTwice;
if (!lI) {
lx.value = "";
ly.value = "";
}
lC.textContent = lt.checkLabel ? (lI ? lt.noteOn : lt.noteOff) : "";
lD.textContent = "";
};
const lJ = () => lB.forEach(([lK, lL]) => { lL.type = "password"; lK.setAttribute("aria-pressed", "false"); lK.setAttribute("aria-label", lK === lB[0][0] ? t("showPassword") : t("showRepeated")); });
lJ();
lH();
lD.textContent = lt.error || "";
return new Promise((lM) => {
const lN = () => lH();
const lO = (lP) => {
const [lQ, lR] = lB.find(([lS]) => lS === lP.currentTarget);
const lT = lR.type === "password";
lR.type = lT ? "text" : "password";
lQ.setAttribute("aria-pressed", lT ? "true" : "false");
lQ.setAttribute("aria-label", (lQ === lB[0][0] ? t(lT ? "hidePassword" : "showPassword") : t(lT ? "hideRepeated" : "showRepeated")));
};
const lU = () => {
if (!lG())
return lY({ password: "", encrypt: false });
if (lx.value.length < lt.minLength) {
lD.textContent = lt.tooShort;
return;
}
if (lt.passTwice && lx.value !== ly.value) {
lD.textContent = t("passwordsDoNotMatch");
return;
}
lY({ password: lx.value, encrypt: true });
};
const lV = () => lY(null);
const lW = (lX) => {
if (lX.key === "Escape")
lV();
else if (lX.key === "Enter" && lX.target.tagName === "INPUT")
lU();
};
const lY = (lZ) => {
lu.hidden = true;
lB.forEach(([l_]) => l_.removeEventListener("click", lO));
lv.removeEventListener("change", lN);
lE.removeEventListener("click", lU);
lF.removeEventListener("click", lV);
lu.removeEventListener("keydown", lW);
lx.value = "";
ly.value = "";
lJ();
lM(lZ);
};
lB.forEach(([l$]) => l$.addEventListener("click", lO));
lv.addEventListener("change", lN);
lE.addEventListener("click", lU);
lF.addEventListener("click", lV);
lu.addEventListener("keydown", lW);
lu.hidden = false;
(lG() && !lz.hidden ? lx : lE).focus();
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
const ma = await askDialog(BACKUP_DIALOG);
if (!ma)
return;
try {
const { files: mb, missing: mc } = await backupFiles();
if (mb.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mc)
alert(t(mc === 1 ? "missingOne" : "missingMany").replace("{n}", mc));
const md = new Date();
const me = (mf) => String(mf).padStart(2, "0");
const mg = me(md.getDate()) + me(md.getMonth() + 1) + md.getFullYear() + me(md.getHours()) + me(md.getMinutes()) + me(md.getSeconds());
const mh = makeZip(mb.map(([mi, mj]) => ({ name: mi, data: mj })));
let mk;
if (ma.encrypt) {
const ml = await encryptBackup(new Uint8Array(await mh.arrayBuffer()), ma.password);
mk = new File([ml], "lainBackup_" + mg + ".enc", { type: "application/octet-stream" });
}
else {
mk = new File([mh], "lainBackup_" + mg + ".zip", { type: "application/zip" });
}
await shareOrDownload(mk);
}
catch (mm) {
alert(t("backupFailed") + (mm && mm.message ? mm.message : mm));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mn) {
const mo = new DataView(mn.buffer, mn.byteOffset, mn.byteLength);
const mp = 1024 * 1024 * 1024;
let mq = mp;
let mr = -1;
for (let mt = mn.length - 22; mt >= Math.max(0, mn.length - 22 - 65557); mt--) {
if (mo.getUint32(mt, true) === 0x06054b50) {
mr = mt;
break;
}
}
if (mr < 0)
throw new Error(t("notBackupZip"));
const mu = mo.getUint16(mr + 10, true);
let mv = mo.getUint32(mr + 16, true);
const mw = new TextDecoder();
const mx = new Map();
const my = (mz, mA) => { if (mz < 0 || mz + mA > mn.length)
throw new Error(t("zipDamaged")); };
for (let mB = 0; mB < mu; mB++) {
my(mv, 46);
if (mo.getUint32(mv, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mC = mo.getUint16(mv + 10, true);
const mD = mo.getUint32(mv + 20, true);
const mE = mo.getUint32(mv + 24, true);
if (mE > mq)
throw new Error(t("backupTooLarge"));
const mF = mo.getUint16(mv + 28, true);
const mG = mo.getUint16(mv + 30, true);
const mH = mo.getUint16(mv + 32, true);
const mI = mo.getUint32(mv + 42, true);
my(mv + 46, mF);
const mJ = mw.decode(mn.subarray(mv + 46, mv + 46 + mF));
mv += 46 + mF + mG + mH;
my(mI, 30);
if (mo.getUint32(mI, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mK = mI + 30 + mo.getUint16(mI + 26, true) + mo.getUint16(mI + 28, true);
my(mK, mD);
const mL = mn.subarray(mK, mK + mD);
if (mC === 0) {
mq -= mL.length;
mx.set(mJ, mL);
}
else if (mC === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mM = new Blob([mL]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mN = [];
let mO = 0;
for (;;) {
const { done: mP, value: mQ } = await mM.read();
if (mP)
break;
mO += mQ.length;
if (mO > mE || mO > mq)
throw new Error(t("zipDamagedLarge"));
mN.push(mQ);
}
mq -= mO;
const mR = new Uint8Array(mO);
let mS = 0;
for (const mT of mN) {
mR.set(mT, mS);
mS += mT.length;
}
mx.set(mJ, mR);
}
else
throw new Error(t("compressionUnsupported"));
}
return mx;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mU) {
const mV = mU.slice(mU.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mV] || "application/octet-stream";
}
function bytesToDataUrl(mW, mX) {
return new Promise((mY, mZ) => {
const m_ = new FileReader();
m_.onload = () => mY(m_.result);
m_.onerror = () => mZ(m_.error);
m_.readAsDataURL(new Blob([mW], { type: mX }));
});
}
async function restoreBackup(m$) {
try {
let na = new Uint8Array(await m$.arrayBuffer());
if (isEncryptedBackup(na)) {
const nb = new DataView(na.buffer, na.byteOffset, na.byteLength).getUint32(8, false);
if (nb < BACKUP_MIN_ITERATIONS || nb > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nc = "";
for (;;) {
const nd = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nc });
if (!nd)
return;
try {
na = await decryptBackup(na, nd.password);
break;
}
catch (ne) {
if (!ne.wrongPassword)
throw ne;
nc = ne.message;
}
}
}
const nf = await readZip(na);
const ng = loadEntries();
const nh = new Set(ng.map((ni) => ni.ls).filter(Boolean));
const nj = new TextDecoder();
const nk = [];
const nm = [];
const nn = new Map();
const no = [];
let np = 0;
const nq = (nr) => {
if (!nn.has(nr))
nn.set(nr, { id: nr, text: "", media: {} });
return nn.get(nr);
};
for (const [ns, nt] of nf) {
let nu;
if (ns.includes("..") || ns.startsWith("/")) {
np += 1;
continue;
}
if ((nu = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(ns))) {
const nv = ns.slice(6);
if (nh.has(nv))
continue;
const nw = nu[1], nx = nu[2];
const ny = new Date(+nw.slice(4), +nw.slice(2, 4) - 1, +nw.slice(0, 2), +nx.slice(0, 2), +nx.slice(2, 4), +nx.slice(4, 6));
const nz = nj.decode(nt);
nk.push([nv, nz]);
nm.push({ time: now(ny), text: await openText(nz), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nv });
}
else if ((nu = /^posts\/(post_\d{4})\.lt$/.exec(ns))) {
nq(nu[1]).text = nj.decode(nt);
}
else if ((nu = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(ns))) {
nq(nu[1]).media[nu[2]] = { bytes: nt, name: ns.slice(ns.lastIndexOf("/") + 1) };
}
else if ((nu = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(ns))) {
no.push([nu[2], nu[1], nt]);
}
else {
np += 1;
}
}
const nA = [];
for (const nB of [...nn.keys()].sort()) {
const nC = nn.get(nB);
const nD = { time: now(), text: await openText(nC.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nE = nC.media;
if (nE.picture)
nD.photo = await bytesToDataUrl(nE.picture.bytes, backupMime(nE.picture.name));
if (nE.video)
nD.video = await bytesToDataUrl(nE.video.bytes, backupMime(nE.video.name));
if (nE.sound) {
nD.audio = await bytesToDataUrl(nE.sound.bytes, backupMime(nE.sound.name));
nD.audioName = nE.sound.name;
}
if (nE.pdf) {
nD.pdf = await bytesToDataUrl(nE.pdf.bytes, "application/pdf");
nD.pdfName = "PDF from backup";
}
nA.push(nD);
}
let nF = 0;
for (const [nG, nH] of nk) {
await LainDB.put(nG, nH, "scripts");
nF += 1;
}
for (const [nI, nJ, nK] of no) {
const nL = await LainDB.get(nI, nJ).catch(() => undefined);
if (nL !== undefined)
continue;
if (nJ === "lm")
await LainDB.put(nI, { mime: backupMime(nI), data: new Blob([nK], { type: backupMime(nI) }) }, "lm");
else
await LainDB.put(nI, nj.decode(nK), nJ);
nF += 1;
}
const nM = [...nm, ...nA];
if (nM.length > 0) {
if (!saveEntries(ng.concat(nM), () => renderList()))
return;
renderList();
}
const nN = [];
nN.push(t(nM.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nM.length));
nN.push(t(nF === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nF));
if (np)
nN.push(t(np === 1 ? "skippedOne" : "skippedMany").replace("{n}", np));
alert(nN.join(", ") + ".");
}
catch (nO) {
alert(t("restoreFailed") + (nO && nO.message ? nO.message : nO));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nP = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nP)
restoreBackup(nP);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nQ, nR) {
return { mime: mimeOf(nQ) || nR, data: nQ };
}
const lmAddresses = new Map();
function lmAddress(nS, nT) {
if (!lmAddresses.has(nS)) {
const nU = URL.createObjectURL(nT);
lmAddresses.set(nS, nU);
mediaInfo.set(nU, { key: nS, mime: nT.type, blob: nT });
}
return lmAddresses.get(nS);
}
function codeBlocksOf(nV) {
const nW = String(nV || "").split("\n");
const nX = [];
for (let nY = 0; nY < nW.length; nY++) {
if (nW[nY].trim() !== "{{")
continue;
const nZ = nW.findIndex((n_, n$) => n$ > nY && n_.trim() === "}}");
if (nZ > nY) {
nX.push(nW.slice(nY + 1, nZ).join("\n"));
nY = nZ;
}
}
return nX;
}
async function groupRows(oa) {
const ob = SCRIPT_GROUPS[oa];
let oc = [];
try {
oc = await LainDB.all(ob.store);
}
catch {
oc = [];
}
if (ob.ending)
oc = oc.filter(([od]) => od.endsWith(ob.ending));
const oe = new Set(loadEntries().filter((of) => of.ls && capsuleLocked(of.text)).map((og) => og.ls));
oc = oc.filter(([oh]) => !oe.has(oh));
oc = await Promise.all(oc.map(async ([oi, oj]) => [oi, typeof oj === "string" ? await openText(oj) : oj]));
oc = oc.map(([ol, om]) => [ol, om && om.data instanceof Blob ? { mime: om.mime, data: lmAddress(ol, om.data) } : om]);
oc.sort((oo, op) => (lsSortKey(oo[0]) < lsSortKey(op[0]) ? 1 : -1));
if (oa !== "media" && oa !== "codes")
return oc;
const oq = [];
for (const or of loadEntries().reverse()) {
if (capsuleLocked(or.text))
continue;
const os = or.time || "";
if (oa === "codes") {
codeBlocksOf(or.text).forEach((ot) => oq.push(["Code in post " + os + ".lc", ot]));
continue;
}
if (safeMedia(or.photo, "image"))
oq.push(["Picture in post " + os, mediaValue(or.photo, "image/jpeg")]);
if (safeMedia(or.video, "video"))
oq.push(["Video in post " + os, Object.assign(mediaValue(or.video, "video/mp4"), { thumb: or.videoThumb || null })]);
if (safePdf(or.pdf))
oq.push(["PDF in post " + os, mediaValue(or.pdf, "application/pdf")]);
if (safeMedia(or.audio, "audio"))
oq.push(["Music in post " + os, Object.assign(mediaValue(or.audio, "audio/mpeg"), { thumb: or.audioCover || null })]);
}
return [...oq, ...oc];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((ou, ov) => {
ou.forEach((ow) => {
if (!ow.isIntersecting)
return;
ov.unobserve(ow.target);
ow.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(ox, oy) {
return new Promise((oz, oA) => {
const oB = new Image();
oB.onload = () => {
const oC = Math.min(1, oy / Math.max(oB.width, oB.height));
const oD = document.createElement("canvas");
oD.width = Math.max(1, Math.round(oB.width * oC));
oD.height = Math.max(1, Math.round(oB.height * oC));
oD.getContext("2d").drawImage(oB, 0, 0, oD.width, oD.height);
oz(oD.toDataURL("image/jpeg", 0.8));
};
oB.onerror = () => oA(new Error("no picture"));
oB.src = ox;
});
}
function thumbOf(oE) {
if (!thumbCache.has(oE.data)) {
const oF = String(oE.mime || "");
let oG;
if (oF.startsWith("image/"))
oG = Promise.resolve(oE.data);
else if (oF.startsWith("video/"))
oG = oE.thumb ? Promise.resolve(oE.thumb) : posterFor(oE.data).catch(() => videoPlaceholder());
else if (oF.startsWith("audio/"))
oG = oE.thumb ? Promise.resolve(oE.thumb) : audioPlaceholder();
else
oG = lainPdfCache.has(oE.data) ? Promise.resolve(lainPdfCache.get(oE.data)) : renderFirstPage(oE.data).then((oH) => { lainPdfCache.set(oE.data, oH); return oH; });
const oI = oG.then((oJ) => scaleTo(oJ, 120));
oI.catch(() => thumbCache.delete(oE.data));
thumbCache.set(oE.data, oI);
}
return thumbCache.get(oE.data);
}
function makeThumb(oK) {
const oL = document.createElement("div");
oL.className = "scriptThumb";
oL.setAttribute("aria-hidden", "true");
const oM = String(oK.mime || "").startsWith("video/") ? t("kindVideo") : String(oK.mime || "").startsWith("image/") ? t("kindPicture") : String(oK.mime || "").startsWith("audio/") ? t("music") : "PDF";
oL.__run = () => {
thumbOf(oK).then((oN) => {
const oO = document.createElement("img");
oO.alt = "";
oO.src = oN;
oL.replaceChildren(oO);
}).catch(() => { oL.textContent = oM; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(oL);
else
oL.__run();
return oL;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(oP) {
let oQ = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(oP);
if (oQ)
return { d: +oQ[1], m: +oQ[2], y: +oQ[3] };
oQ = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(oP);
if (oQ)
return { d: +oQ[1], m: MONTHS.indexOf(oQ[2]) + 1, y: +oQ[3] };
return null;
}
function previewOf(oR, oS) {
if (typeof oS === "object") {
const oT = String(oS.mime || "");
return oT.startsWith("video/") ? t("kindVideo") : oT.startsWith("image/") ? t("kindPicture") : oT.startsWith("audio/") ? t("music") : "PDF";
}
const oU = String(oS).split("\n").map((oV) => oV.trim()).filter((oW) => oW && oW !== "{{" && oW !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oX = oU || "(empty)";
return oR.endsWith(".lc") ? t("codeColon") + oX : oX;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oY of Object.keys(SCRIPT_GROUPS)) {
const oZ = (await groupRows(oY)).length;
const o_ = document.createElement("button");
o_.type = "button";
o_.className = "scriptGroup";
o_.textContent = SCRIPT_GROUPS[oY].title + " (" + oZ + ")";
o_.addEventListener("click", () => { scriptsGroup = oY; fillScripts(); });
scriptsList.appendChild(o_);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const o$ = await groupRows(scriptsGroup);
if (o$.length === 0) {
const pa = document.createElement("div");
pa.className = "scriptsEmpty";
pa.textContent = t("noFilesHere");
scriptsList.appendChild(pa);
}
let pb = null;
let pc = null;
for (const [pd, pe] of o$) {
const pf = dayOf(pd);
if (pf) {
if (pf.y !== pb) {
const pg = document.createElement("div");
pg.className = "yearMark";
pg.textContent = String(pf.y);
scriptsList.appendChild(pg);
pb = pf.y;
pc = null;
}
const ph = pf.y * 10000 + pf.m * 100 + pf.d;
if (ph !== pc) {
const pi = document.createElement("div");
pi.className = "dayMark";
pi.textContent = dayOnScreen(pf.y, pf.m, pf.d);
scriptsList.appendChild(pi);
pc = ph;
}
}
const pj = typeof pe === "object";
const pk = document.createElement("div");
pk.className = pj ? "scriptRow mediaRow" : "scriptRow";
const pl = document.createElement("div");
pl.className = "scriptMain";
pl.addEventListener("click", () => {
if (pj)
openMediaFile(pd, pe);
else
openScriptFile(pd, pe);
});
const pm = document.createElement("div");
pm.className = "scriptPreview";
pm.textContent = previewOf(pd, pe);
const pn = document.createElement("span");
pn.className = "scriptName";
pn.textContent = pd;
pl.append(pm, pn);
const po = document.createElement("span");
po.className = "md-codeTools";
const pp = document.createElement("button");
pp.type = "button";
pp.setAttribute("aria-label", t("downloadWord") + pd);
pp.innerHTML = CODE_ICON_DOWNLOAD;
pp.addEventListener("click", async () => {
if (pj) {
const pq = await (await fetch(pe.data)).blob();
shareOrDownload(new File([pq], pd, { type: pe.mime }));
}
else {
shareOrDownload(new File([pe], pd, { type: "text/plain" }));
}
});
po.appendChild(pp);
if (pj)
pk.append(makeThumb(pe));
pk.append(pl, po);
scriptsList.appendChild(pk);
}
}
function openScriptFile(pr, ps) {
const pu = document.createElement("div");
pu.className = "text";
const pv = document.createElement("div");
pv.className = "scriptFileTitle";
pv.textContent = pr;
pu.appendChild(pv);
if (pr.endsWith(".lc")) {
const pw = document.createElement("code");
pw.textContent = String(ps);
const py = document.createElement("pre");
py.className = "md-code language-arm";
py.appendChild(pw);
pu.appendChild(codeBox(py, pw));
}
else {
renderLainScript(pu, String(ps));
}
openFullPanel(pu);
}
function openMediaFile(pz, pA) {
const pB = document.createElement("div");
pB.className = "text";
const pC = document.createElement("div");
pC.className = "scriptFileTitle";
pC.textContent = pz;
pB.appendChild(pC);
const pD = safeMedia(pA.data, "image");
const pE = safeMedia(pA.data, "video");
const pF = safeMedia(pA.data, "audio");
const pG = safePdf(pA.data);
if (pA.mime.startsWith("video/") && pE) {
const pH = document.createElement("video");
pH.className = "codeFullMedia";
pH.controls = true;
pH.playsInline = true;
pH.src = videoSrc(pE);
pB.appendChild(pH);
}
else if (pA.mime.startsWith("image/") && pD) {
const pI = document.createElement("img");
pI.className = "codeFullMedia";
pI.alt = pz;
pI.src = pD;
pB.appendChild(pI);
}
else if (pA.mime.startsWith("audio/") && pF) {
const pJ = document.createElement("audio");
pJ.controls = true;
pJ.src = videoSrc(pF);
pB.appendChild(pJ);
}
else if (pA.mime === "application/pdf" && pG) {
const pK = document.createElement("iframe");
pK.className = "scriptPdf";
pK.title = pz;
pK.src = pG;
pB.appendChild(pK);
}
else {
const pL = document.createElement("p");
pL.textContent = t("fileNotShown");
pB.appendChild(pL);
}
openFullPanel(pB);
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
const pM = txtInput.files[0];
txtInput.value = "";
if (!pM)
return;
scriptsMsg.textContent = "";
const pN = fileKind(pM);
if (!pN) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pM.size > pN.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pN.max / (1024 * 1024) * 10) / 10);
return;
}
if (pN.text) {
const pO = new Uint8Array(await pM.slice(0, 8192).arrayBuffer());
if (pO.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pM.slice(0, 16).arrayBuffer()), pN.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pN.mime);
return;
}
try {
const pP = lsNameNow(pN.ext);
if (pN.ext === ".lm") {
await LainDB.put(pP, { mime: pN.mime, data: new Blob([pM], { type: pN.mime }) }, "lm");
}
else {
await LainDB.put(pP, await pM.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pQ) => {
pQ.stopPropagation();
const pR = plusMenu.hidden;
plusMenu.hidden = !pR;
plusBtn.setAttribute("aria-expanded", String(pR));
closeSettings();
});
plusMenu.addEventListener("click", (pS) => {
if (pS.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (pT) => {
if (!plusMenu.contains(pT.target) && pT.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const pU = document.getElementById("capsuleWrap");
const pV = document.getElementById("capsuleDate");
const pW = document.getElementById("capsuleTime");
const pX = document.getElementById("capsuleError");
const pY = document.getElementById("capsuleOk");
const pZ = document.getElementById("capsuleRemove");
const p_ = document.getElementById("capsuleCancel");
const p$ = capsuleOf(messageBox.value);
pV.value = (p$ ? p$.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pW.value = p$ && p$.hasTime ? p$.opens.toTimeString().slice(0, 5) : "00:00";
pZ.hidden = !p$;
pX.textContent = "";
const qa = () => {
pU.hidden = true;
pY.removeEventListener("click", qb);
pZ.removeEventListener("click", qe);
p_.removeEventListener("click", qa);
};
const qb = () => {
const qc = visibleText(messageBox.value);
if (!qc.trim()) {
pX.textContent = t("writeThenTime");
return;
}
const qd = new Date(pV.value + "T" + (pW.value || "00:00"));
if (!pV.value || isNaN(qd.getTime())) {
pX.textContent = t("chooseDate");
return;
}
if (qd.getTime() <= Date.now()) {
pX.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pV.value + (pW.value ? " " + pW.value : "") + "]\n" + qc;
messageBox.dispatchEvent(new Event("input"));
qa();
};
const qe = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qa();
};
pY.addEventListener("click", qb);
pZ.addEventListener("click", qe);
p_.addEventListener("click", qa);
pU.hidden = false;
pV.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(qf) {
const qg = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(qf || "");
if (!qg)
return null;
const qh = MONTH_NAMES.findIndex((qi) => qi.slice(0, 3) === qg[2].slice(0, 3));
return qh < 0 ? null : { year: +qg[3], month: qh };
}
function bookEl(qj, qk, ql) {
const qm = document.createElement(qj);
if (qk)
qm.className = qk;
if (ql !== undefined)
qm.textContent = ql;
return qm;
}
async function printMonthlyBook(qn) {
const [qo, qp] = qn.split("-").map(Number);
const qq = loadEntries().filter((qs) => {
const qt = monthOfTime(qs.time);
return qt && qt.year === qo && qt.month === qp - 1 && !capsuleLocked(qs.text);
});
const qu = document.getElementById("bookError");
if (!qq.length) {
qu.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qp - 1)).replace("{y}", qo);
return false;
}
const qv = document.getElementById("bookView");
qv.textContent = "";
const qw = bookEl("div", "bookCover");
qw.appendChild(bookEl("h1", "", "Wired"));
qw.appendChild(bookEl("h2", "", monthOnScreen(qp - 1) + " " + qo));
qw.appendChild(bookEl("p", "", qq.length + (qq.length === 1 ? t("postOne") : t("postMany"))));
qv.appendChild(qw);
const qx = [];
for (const qy of qq) {
const qz = bookEl("div", "bookPost");
qz.appendChild(bookEl("div", "bookDate", timeOnScreen(qy.time)));
const qA = visibleText(qy.text);
if (qA)
qz.appendChild(bookEl("div", "bookText", qA));
const qB = safeMedia(qy.photo, "image");
if (qB) {
const qC = document.createElement("img");
qC.src = qB;
qC.alt = t("photoFromPost");
qx.push(qC);
qz.appendChild(qC);
}
const qD = [];
if (safeMedia(qy.video, "video"))
qD.push(t("videoNotPrinted"));
if (safeMedia(qy.audio, "audio"))
qD.push(t("musicNotPrinted"));
if (safePdf(qy.pdf))
qD.push(t("pdfNotPrinted"));
if (qD.length)
qz.appendChild(bookEl("div", "bookNote", qD.join(" \u00B7 ")));
qv.appendChild(qz);
}
await Promise.all(qx.map((qE) => (qE.decode ? qE.decode().catch(() => { }) : Promise.resolve())));
const qF = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qv.textContent = "";
window.removeEventListener("afterprint", qF);
};
window.addEventListener("afterprint", qF);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qG = document.getElementById("bookWrap");
const qH = document.getElementById("bookMonth");
const qI = document.getElementById("bookError");
const qJ = document.getElementById("bookOk");
const qK = document.getElementById("bookCancel");
const qL = new Date();
qH.value = qL.getFullYear() + "-" + String(qL.getMonth() + 1).padStart(2, "0");
qI.textContent = "";
qG.hidden = false;
const qM = () => {
qG.hidden = true;
qJ.removeEventListener("click", qN);
qK.removeEventListener("click", qM);
};
const qN = async () => {
if (!qH.value) {
qI.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qH.value))
qM();
};
qJ.addEventListener("click", qN);
qK.addEventListener("click", qM);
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
function durationText(qO) {
const qP = Math.max(0, Math.round(qO));
if (qP < 60)
return t("lessThanMinute");
const qQ = Math.floor(qP / 3600);
const qR = Math.round((qP % 3600) / 60);
const qS = (qT, qU, qV) => (qT === 1 ? t(qU) : t(qV)).replace("{n}", qT);
if (qQ === 0)
return qS(qR, "aboutMinuteOne", "aboutMinuteMany");
const qW = qR === 60 ? [qQ + 1, 0] : [qQ, qR];
return qS(qW[0], "aboutHourOne", "aboutHourMany") + (qW[1] ? " " + qS(qW[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(qX) {
const { files: qY } = await backupFiles();
const qZ = makeZip(qY.map(([q_, q$]) => ({ name: q_, data: q$ })));
const ra = await encryptBackup(new Uint8Array(await qZ.arrayBuffer()), qX);
const rb = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rc) => "0123456789abcdefghijklmnopqrstuvwxyz"[rc % 36]).join("");
return { bytes: ra, session: rb };
}
function buildCodes(rd, rf) {
const { bytes: rg, session: rh } = rd;
const ri = Math.max(1, Math.ceil(rg.length / TRANSFER_CHUNK));
const rj = [];
for (let rk = 0; rk < ri; rk++) {
const rl = rf === null
? "WIRED2|" + rh + "|" + (rk + 1) + "|" + ri + "|"
: "WIRED3|" + rh + "|" + (rk + 1) + "|" + ri + "|" + rf + "|";
const rm = new TextEncoder().encode(rl);
const rn = rg.subarray(rk * TRANSFER_CHUNK, (rk + 1) * TRANSFER_CHUNK);
const ro = new Uint8Array(rm.length + rn.length);
ro.set(rm, 0);
ro.set(rn, rm.length);
rj.push(ro);
}
let rp = 0;
for (const rq of rj)
rp = Math.max(rp, makeQr(rq).getModuleCount());
rj.typeNumber = (rp - 17) / 4;
return rj;
}
function clockText(rr) {
const rs = Math.max(0, Math.round(rr));
const rt = Math.floor(rs / 60);
const ru = rs % 60;
if (rt === 0)
return t("secOnly").replace("{s}", ru);
return t("minSec").replace("{m}", rt).replace("{s}", ru);
}
function makeQr(rv, rw = 0) {
let rx = "";
for (const ry of rv)
rx += String.fromCharCode(ry);
const rz = qrcode(rw, "L");
rz.addData(rx, "Byte");
rz.make();
return rz;
}
function codeImage(rA, rB) {
return makeQr(rA, rB).createDataURL(6, 4);
}
function codePixels(rC, rD, rE) {
const rF = rC.getModuleCount();
const rG = new Uint8Array(rE * rE);
const rH = Math.floor((rE - rF * rD) / 2);
for (let rI = 0; rI < rF; rI++) {
for (let rJ = 0; rJ < rF; rJ++) {
if (!rC.isDark(rI, rJ))
continue;
for (let rK = 0; rK < rD; rK++) {
const rL = (rH + rI * rD + rK) * rE + rH + rJ * rD;
rG.fill(1, rL, rL + rD);
}
}
}
return rG;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((rM) => new Promise((rN, rO) => {
const rP = document.createElement("script");
rP.src = rM;
rP.onload = rN;
rP.onerror = () => rO(new Error("Could not load " + rM));
document.head.appendChild(rP);
}))).catch((rQ) => { qrLibsReady = null; throw rQ; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const rR = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!rR)
return;
let rS;
let rT;
try {
await loadQrLibs();
rS = await sealBackup(rR.password);
rT = buildCodes(rS, null);
}
catch (rU) {
alert(t("couldNotMakeCodes") + (rU && rU.message ? rU.message : rU));
return;
}
if (rT.length > 400 && !confirm(t("confirmTransfer").replace("{n}", rT.length).replace("{t}", durationText(rT.length / TRANSFER_START_FPS))))
return;
const rV = document.getElementById("transferView");
const rW = document.getElementById("transferImg");
const rX = document.getElementById("transferCount");
const rY = document.getElementById("transferTestInfo");
const rZ = document.getElementById("transferPlay");
const r_ = document.getElementById("transferTest");
const r$ = document.getElementById("transferGif");
const sa = document.getElementById("transferVideo");
const sb = document.getElementById("transferFps");
const sc = document.getElementById("transferFpsValue");
const sd = document.getElementById("transferEstimate");
const se = rT.reduce((sf, sg) => sf + sg.length, 0) / rT.length / 1000;
let sh = TRANSFER_START_FPS;
let si = 0;
let sj = null;
let sk = -1;
let sl = rT;
let sm = new Map();
const sn = (so) => {
if (!sm.has(so))
sm.set(so, codeImage(sl[so], sl.typeNumber));
return sm.get(so);
};
const sp = () => {
rX.textContent = t("frameLine").replace("{i}", si + 1).replace("{n}", sl.length).replace("{kb}", (sh * se).toFixed(1)).replace("{t}", clockText(sl.length / sh));
sc.textContent = sh + " fps";
sd.textContent = t(rT.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(rT.length / sh)).replace("{n}", rT.length);
if (sk >= 0)
rY.textContent = t("testStep").replace("{k}", sk + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", sh);
};
const sq = (sr) => {
if (sr >= sl.length && sk >= 0) {
sw();
return;
}
si = (sr + sl.length) % sl.length;
rW.src = sn(si);
if (si === sl.length - 1) {
r$.hidden = false;
sa.hidden = sH().length === 0;
}
sp();
};
const ss = (st) => {
rZ.innerHTML = st ? ICON_PAUSE : ICON_PLAY;
rZ.setAttribute("aria-label", t(st ? "pause" : "play"));
};
const su = () => {
clearInterval(sj);
sj = setInterval(() => sq(si + 1), 1000 / sh);
ss(true);
};
const sv = () => {
clearInterval(sj);
sj = null;
ss(false);
};
const sw = () => {
sk++;
if (sk >= TEST_SPEEDS.length) {
sx(true);
return;
}
sh = TEST_SPEEDS[sk];
sb.value = sh;
sl = buildCodes(rS, sh);
sm = new Map();
sq(0);
su();
};
const sx = (sy) => {
sk = -1;
sl = rT;
sm = new Map();
sh = TRANSFER_START_FPS;
sb.value = sh;
sv();
r_.textContent = t("speedTest");
sq(0);
rY.hidden = !sy;
rY.textContent = sy ? t("testDone") : "";
};
const sz = () => {
rY.hidden = false;
r_.textContent = t("stopTest");
sk = -1;
sw();
};
const sA = () => {
sv();
sk = -1;
rV.hidden = true;
rW.removeAttribute("src");
r$.hidden = true;
sa.hidden = true;
rY.hidden = true;
r_.textContent = t("speedTest");
};
const sB = async () => {
r$.disabled = true;
r$.textContent = t("preparingGif");
try {
await loadQrLibs();
const sC = (makeQr(rT[0], rT.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const sD = await encodeGif(sC, sC, rT.length, Math.max(2, Math.round(100 / sh)), (sE) => codePixels(makeQr(rT[sE], rT.typeNumber), TRANSFER_GIF_SCALE, sC));
tf(sD, "wired-" + rS.session + ".gif");
}
catch (sF) {
alert(t("couldNotMakeGif") + (sF && sF.message ? sF.message : sF));
}
finally {
r$.disabled = false;
r$.textContent = t("downloadGif");
}
};
const sG = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function sH() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return sG.filter((sI) => MediaRecorder.isTypeSupported(sI));
}
const sJ = async () => {
const sK = sH();
if (sK.length === 0) {
alert(t("videoUnsupported"));
return;
}
sa.disabled = true;
sa.textContent = t("preparingVideo");
try {
await loadQrLibs();
const sL = (makeQr(rT[0], rT.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const sM = document.createElement("canvas");
sM.width = sL;
sM.height = sL;
const sN = sM.getContext("2d");
const sO = sN.createImageData(sL, sL);
let sP = null;
let sQ = null;
for (const sR of sK) {
try {
sP = new MediaRecorder(sM.captureStream(sh), { mimeType: sR, videoBitsPerSecond: 8000000 });
sQ = sR;
break;
}
catch { }
}
if (!sP)
throw new Error(t("videoUnsupported"));
const sS = [];
sP.ondataavailable = (sT) => { if (sT.data && sT.data.size)
sS.push(sT.data); };
const sU = new Promise((sV) => { sP.onstop = sV; });
sP.start();
const sW = 1000 / sh;
const sX = performance.now();
for (let sY = 0; sY < rT.length; sY++) {
await new Promise((sZ) => setTimeout(sZ, Math.max(0, sX + sY * sW - performance.now())));
const s_ = codePixels(makeQr(rT[sY], rT.typeNumber), TRANSFER_VIDEO_SCALE, sL);
const s$ = sO.data;
for (let ta = 0; ta < s_.length; ta++) {
const tb = s_[ta] ? 0 : 255;
s$[ta * 4] = tb;
s$[ta * 4 + 1] = tb;
s$[ta * 4 + 2] = tb;
s$[ta * 4 + 3] = 255;
}
sN.putImageData(sO, 0, 0);
}
await new Promise((tc) => setTimeout(tc, sW));
sP.stop();
await sU;
const td = sQ.startsWith("video/mp4") ? "mp4" : "webm";
tf(new Blob(sS, { type: sQ.split(";")[0] }), "wired-" + rS.session + "." + td);
}
catch (te) {
alert(t("couldNotMakeVideo") + (te && te.message ? te.message : te));
}
finally {
sa.disabled = false;
sa.textContent = t("downloadVideo");
}
};
const tf = (tg, th) => {
const ti = URL.createObjectURL(tg);
const tj = document.createElement("a");
tj.href = ti;
tj.download = th;
document.body.appendChild(tj);
tj.click();
tj.remove();
setTimeout(() => URL.revokeObjectURL(ti), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => sq(si - 1);
document.getElementById("transferNext").onclick = () => sq(si + 1);
rZ.onclick = () => (sj ? sv() : su());
r_.onclick = () => (sk >= 0 ? sx(false) : sz());
sb.oninput = () => {
if (sk >= 0) {
sb.value = sh;
return;
}
sh = Number(sb.value);
sp();
if (sj)
su();
};
r$.onclick = sB;
sa.onclick = sJ;
document.getElementById("transferClose").onclick = sA;
rV.hidden = false;
r$.hidden = true;
sa.hidden = true;
rY.hidden = true;
sb.min = TRANSFER_MIN_FPS;
sb.max = TRANSFER_MAX_FPS;
sb.value = TRANSFER_START_FPS;
sq(0);
su();
}
async function openReceiveDevice() {
closeSettings();
const tk = document.getElementById("receiveView");
const tl = document.getElementById("receiveVideo");
const tm = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (tn) {
alert(t("cannotUseCamera"));
return;
}
let to;
try {
to = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const tp = document.createElement("canvas");
const tq = tp.getContext("2d", { willReadFrequently: true });
const tr = new Map();
let ts = 0;
let tt = null;
let tu = 0;
let tv = true;
const tw = () => {
tv = false;
to.getTracks().forEach((ty) => ty.stop());
tl.srcObject = null;
tk.hidden = true;
};
document.getElementById("receiveClose").onclick = tw;
const tz = async () => {
tw();
let tA;
try {
const tB = [...tr.keys()].sort((tC, tD) => tC - tD).map((tE) => tr.get(tE));
tA = new Uint8Array(tB.reduce((tF, tG) => tF + tG.length, 0));
let tH = 0;
for (const tI of tB) {
tA.set(tI, tH);
tH += tI.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([tA], "transfer.enc", { type: "application/octet-stream" }));
};
const tJ = [];
let tK = null;
const tL = () => {
const tM = document.getElementById("receivePasses");
tM.replaceChildren();
for (const tN of tJ) {
if (!tN.ended || tN.firstIndex !== 1)
continue;
const tO = Math.max(0.001, (tN.last - tN.first) / 1000);
const tP = tN.seen.size > 1 ? (tN.seen.size - 1) / tO : 0;
const tQ = document.createElement("li");
tQ.textContent = t("passStats")
.replace("{f}", tN.fps ? tN.fps + " fps" : t("speedNotMarked"))
.replace("{r}", tN.seen.size)
.replace("{n}", tu)
.replace("{m}", tu - tN.seen.size)
.replace("{s}", tP.toFixed(1));
tM.appendChild(tQ);
}
};
const tR = (tS, tT) => {
const tU = Date.now();
if (!tK || tS < tK.lastIndex) {
if (tK)
tK.ended = true;
tK = { fps: tT, seen: new Set(), first: tU, last: tU, lastIndex: 0, firstIndex: tS, ended: false };
tJ.push(tK);
tL();
}
if (tT !== null)
tK.fps = tT;
if (tK.seen.has(tS))
return;
tK.seen.add(tS);
tK.lastIndex = tS;
tK.last = tU;
};
const tV = () => {
if (!tK || tK.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", tJ.length)
.replace("{r}", tK.seen.size)
.replace("{n}", tu)
.replace("{m}", tK.lastIndex - tK.seen.size);
};
const tW = (tX) => {
const tY = Uint8Array.from(tX);
const tZ = new TextDecoder().decode(tY.subarray(0, 48));
const t_ = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(tZ);
const t$ = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(tZ);
const ua = t_ || t$;
if (!ua)
return;
const ub = t$ ? +ua[4] : null;
const uc = +ua[2];
const ud = +ua[3];
if (tt === null) {
tt = ua[1];
tu = ud;
}
else if (ua[1] !== tt) {
tm.textContent = t("anotherSet");
return;
}
if (ud !== tu || uc < 1 || uc > tu)
return;
tR(uc, ub);
tV();
if (tr.has(uc))
return;
tr.set(uc, Uint8Array.from(tY.subarray(ua[0].length)));
if (tr.size === 1)
ts = Date.now();
const ue = (Date.now() - ts) / 1000;
const uf = tr.size >= 3 && tr.size < tu ? " " + t("aboutLeft").replace("{t}", durationText((tu - tr.size) * ue / tr.size)) : "";
tm.textContent = t("receivedText").replace("{k}", tr.size).replace("{n}", tu) + uf;
if (tr.size === tu && !document.getElementById("receiveMeasure").checked)
tz();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tk.hidden = false;
tm.textContent = t("lookingForCodes");
tl.srcObject = to;
try {
await tl.play();
}
catch { }
const ug = () => {
if (!tv)
return;
if (tl.readyState >= 2 && tl.videoWidth) {
const uh = Math.min(1, 640 / tl.videoWidth);
tp.width = Math.round(tl.videoWidth * uh);
tp.height = Math.round(tl.videoHeight * uh);
tq.drawImage(tl, 0, 0, tp.width, tp.height);
const ui = tq.getImageData(0, 0, tp.width, tp.height);
const uj = jsQR(ui.data, ui.width, ui.height);
if (uj && uj.binaryData)
tW(uj.binaryData);
}
setTimeout(ug, SCAN_INTERVAL_MS);
};
ug();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uk) => {
if (uk.target.closest(".langRow"))
return;
if (uk.target.closest("a[download]"))
return;
if (uk.target.closest("a[href$='.html']"))
return;
if (uk.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const ul = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!ul)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(ul);
});
fileInput.addEventListener("change", async () => {
const um = fileInput.files && fileInput.files[0];
if (!um)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (um.type === "application/pdf") {
if (um.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(um);
currentPdfName = um.name;
previewPdfName.textContent = um.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(um)) {
await attachSound(um);
return;
}
if (um.type.startsWith("video/")) {
if (um.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const un = await fileToDataUrl(um);
let uo = null;
try {
uo = await withTimeout(videoThumbnail(um), 5000);
}
catch {
uo = null;
}
currentVideo = un;
currentVideoThumb = uo;
previewVideo.src = videoSrc(un);
if (uo)
previewVideo.poster = uo;
else {
previewVideo.removeAttribute("poster");
posterFor(un).catch(() => videoPlaceholder()).then((up) => { if (currentVideo === un)
previewVideo.poster = up; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(um);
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
const uq = messageBox.value.trim();
if (!uq && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const ur = loadEntries();
if (editIndex !== null && !ur[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const us = composerDraft();
const ut = Object.assign({ time: now(), text: uq, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const uu = editIndex !== null ? ur[editIndex] : null;
let uv = null;
if (editIndex !== null && ur[editIndex]) {
const uw = ur[editIndex];
const ux = (uw.text || "") !== (uq || "") || (uw.photo || null) !== (currentPhoto || null) || (uw.video || null) !== (currentVideo || null) || (uw.pdf || null) !== (currentPdf || null) || (uw.audio || null) !== (currentAudio || null);
if (ux) {
ut.edited = true;
ur[editIndex] = ut;
uv = uu;
}
}
else {
ur.push(ut);
}
if (ur.includes(ut) && !!uq && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
ut.ls = lsNameNow();
if (!saveEntries(ur, () => { restoreDraft(us); renderList(); }))
return false;
if (ur.includes(ut) && (ut.ls || uv))
keepTextFile(ut, uv);
clearComposer();
renderList(ur);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(uy) {
editIndex = uy.editIndex;
messageBox.value = uy.text;
currentPhoto = uy.photo;
currentVideo = uy.video;
currentVideoThumb = uy.videoThumb;
currentPdf = uy.pdf;
currentPdfName = uy.pdfName;
currentAudio = uy.audio;
currentAudioMeta = uy.audioMeta;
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
openEditor(uy.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((uz) => {
for (const uA of uz)
for (const uB of uA)
lsNames.add(uB);
}).catch(() => { });
async function moveMediaToBlobs(uC) {
for (const uD of uC) {
if (typeof uD[1] !== "string" || !uD[1].startsWith("data:"))
continue;
uD[1] = dataUrlToBlob(uD[1]);
await LainDB.put(uD[0], uD[1]).catch(() => { });
}
let uE = [];
try {
uE = await LainDB.all("lm");
}
catch {
uE = [];
}
for (const [uF, uG] of uE) {
if (!uG || typeof uG.data !== "string" || !uG.data.startsWith("data:"))
continue;
await LainDB.put(uF, { mime: uG.mime, data: dataUrlToBlob(uG.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (uH) => {
if (uH) {
mediaOk = true;
await moveMediaToBlobs(uH);
for (const [uI, uJ] of uH) {
if (uJ instanceof Blob)
addMedia(uI, uJ);
}
}
try {
await startPosts(uH);
}
catch {
postsBackend = "local";
}
renderList();
});
