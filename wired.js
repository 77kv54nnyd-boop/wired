const APP_VERSION = "0.1.238";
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
function postToolsFooter(ba, bb, bc) {
const bd = document.createDocumentFragment();
if (!ba)
return bd;
if (bb) {
const be = document.createElement("button");
be.type = "button";
be.setAttribute("aria-label", t("sendToDevice"));
be.innerHTML = CODE_ICON_SEND;
for (const bf of ["pointerdown", "pointerup", "touchstart", "touchend"])
be.addEventListener(bf, (bg) => bg.stopPropagation());
be.addEventListener("click", (bh) => {
bh.stopPropagation();
openSendDevice(async () => (await postEntriesOf(bb, bc + 1)).files);
});
ba.appendChild(be);
}
const bi = document.createElement("div");
bi.className = "statRule";
const bj = document.createElement("div");
bj.className = "postToolsFooter";
bj.appendChild(ba);
bd.append(bi, bj);
return bd;
}
function safePdf(bk) {
if (typeof bk !== "string")
return "";
if (mediaInfo.has(bk))
return mimeOf(bk) === "application/pdf" ? bk : "";
return bk.startsWith("data:application/pdf;") ? bk : "";
}
const videoAddresses = new Map();
function videoSrc(bl) {
if (mediaInfo.has(bl))
return bl;
if (videoAddresses.has(bl))
return videoAddresses.get(bl);
const bm = atob(bl.slice(bl.indexOf(",") + 1));
const bn = new Uint8Array(bm.length);
for (let bo = 0; bo < bm.length; bo++)
bn[bo] = bm.charCodeAt(bo);
const bp = URL.createObjectURL(new Blob([bn], { type: bl.slice(5, bl.indexOf(";")) }));
videoAddresses.set(bl, bp);
return bp;
}
function withTimeout(bq, br) {
return new Promise((bs, bt) => {
const bu = setTimeout(() => bt(new Error("timeout")), br);
bq.then((bv) => { clearTimeout(bu); bs(bv); }, (bw) => { clearTimeout(bu); bt(bw); });
});
}
function videoFrame(bx) {
return new Promise((by, bz) => {
const bA = document.createElement("video");
bA.muted = true;
bA.playsInline = true;
bA.preload = "auto";
bA.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bA);
let bB = null;
const bC = (bD, bE) => { clearTimeout(bB); bA.remove(); bD(bE); };
bB = setTimeout(() => bC(bz, new Error("timeout")), 8000);
let bF = false;
const bG = () => {
if (bF)
return;
bF = true;
bA.currentTime = 0.1;
};
bA.onloadedmetadata = bG;
bA.onloadeddata = bG;
bA.onseeked = () => {
try {
const bH = Math.min(1, 480 / Math.max(bA.videoWidth, bA.videoHeight, 1));
const bI = document.createElement("canvas");
bI.width = Math.max(1, Math.round(bA.videoWidth * bH));
bI.height = Math.max(1, Math.round(bA.videoHeight * bH));
bI.getContext("2d").drawImage(bA, 0, 0, bI.width, bI.height);
bC(by, bI.toDataURL("image/jpeg", 0.8));
}
catch (bJ) {
bC(bz, bJ);
}
};
bA.onerror = () => bC(bz, new Error("no video"));
bA.src = bx;
});
}
function videoThumbnail(bK) {
const bL = URL.createObjectURL(bK);
return videoFrame(bL).finally(() => URL.revokeObjectURL(bL));
}
function blankPicture(bM, bN) {
return new Promise((bO) => {
const bP = document.createElement("canvas");
bP.width = bM;
bP.height = bN;
const bQ = bP.getContext("2d");
bQ.fillStyle = "#000000";
bQ.fillRect(0, 0, bM, bN);
const bR = Math.round(bN * 0.156), bS = Math.round(bN * 0.044);
const bT = new Image();
bT.onload = () => { bQ.drawImage(bT, bM - bR - bS, bS, bR, bR); bO(bP.toDataURL("image/jpeg", 0.85)); };
bT.onerror = () => bO(bP.toDataURL("image/jpeg", 0.85));
bT.src = "icon-180.png";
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
function posterFor(bU) {
if (!posterCache.has(bU))
posterCache.set(bU, videoFrame(videoSrc(bU)));
return posterCache.get(bU);
}
function makePoster(bV) {
const bW = posterSource.get(bV);
if (!bW)
return;
posterFor(bW).catch(() => videoPlaceholder()).then((bX) => { bV.poster = bX; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bY, bZ) => {
bY.forEach((b_) => {
if (!b_.isIntersecting)
return;
bZ.unobserve(b_.target);
makePoster(b_.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(b$, ca) {
if (!ca)
return;
posterSource.set(b$, ca);
if (posterObserver)
posterObserver.observe(b$);
else
makePoster(b$);
}
const lainPdfCache = new Map();
async function renderFirstPage(cb) {
const cc = await import("./lainpdf.mjs");
cc.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const ce = await bytesOf(cb);
const cf = await cc.getDocument({ data: ce }).promise;
const cg = await cf.getPage(1);
const ch = cg.getViewport({ scale: 1 });
const ci = cg.getViewport({ scale: 900 / ch.width });
const cj = document.createElement("canvas");
cj.width = Math.round(ci.width);
cj.height = Math.round(ci.height);
await cg.render({ canvasContext: cj.getContext("2d"), viewport: ci }).promise;
if (typeof cf.destroy === "function")
cf.destroy();
return cj.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(ck) {
const cl = safePdf(ck.pdf);
const cm = document.createElement("img");
cm.alt = t("firstPdfPage");
cm.className = "postImage";
if (lainPdfCache.has(cl)) {
cm.src = lainPdfCache.get(cl);
}
else {
renderFirstPage(cl).then((cn) => {
lainPdfCache.set(cl, cn);
cm.src = cn;
}).catch(() => {
cm.style.display = "none";
});
}
return cm;
}
function openPdfData(co) {
try {
if (mediaInfo.has(co)) {
if (!window.open(co, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cp = Uint8Array.from(atob(co.slice(co.indexOf(",") + 1)), (cq) => cq.charCodeAt(0));
const cr = URL.createObjectURL(new Blob([cp], { type: "application/pdf" }));
if (!window.open(cr, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cr), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cs) {
const ct = safePdf(cs.pdf);
if (!ct)
return null;
const cu = document.createElement("a");
cu.href = "#";
cu.textContent = t("openPdf") + (cs.pdfName ? ": " + cs.pdfName : "");
cu.className = "postLink";
cu.addEventListener("click", (cv) => {
cv.preventDefault();
openPdfData(ct);
});
return cu;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cw) {
return cw.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cw.name);
}
function bytesToDataUrl(cx, cy) {
let cz = "";
for (let cA = 0; cA < cx.length; cA += 0x8000)
cz += String.fromCharCode.apply(null, cx.subarray(cA, cA + 0x8000));
return "data:" + cy + ";base64," + btoa(cz);
}
function id3Text(cB) {
const cC = cB[0];
const cD = cC === 1 ? "utf-16" : cC === 2 ? "utf-16be" : cC === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cD).decode(cB.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cE) {
const cF = cE[0];
const cG = cE.indexOf(0, 1);
if (cG < 0)
return null;
let cH = cG + 2;
if (cF === 1 || cF === 2) {
while (cH + 1 < cE.length && (cE[cH] !== 0 || cE[cH + 1] !== 0))
cH += 2;
cH += 2;
}
else {
while (cH < cE.length && cE[cH] !== 0)
cH++;
cH += 1;
}
const cI = cE.subarray(cH);
const cJ = cI[0] === 0xFF && cI[1] === 0xD8 ? "image/jpeg" : cI[0] === 0x89 && cI[1] === 0x50 ? "image/png" : "";
return cJ ? { mime: cJ, bytes: cI } : null;
}
function readId3(cK) {
const cL = new Uint8Array(cK);
const cM = {};
if (cL.length < 10 || cL[0] !== 0x49 || cL[1] !== 0x44 || cL[2] !== 0x33)
return cM;
const cN = cL[3];
if (cN !== 3 && cN !== 4)
return cM;
const cO = (cP) => (cL[cP] << 21) | (cL[cP + 1] << 14) | (cL[cP + 2] << 7) | cL[cP + 3];
const cQ = (cR) => ((cL[cR] << 24) >>> 0) + (cL[cR + 1] << 16) + (cL[cR + 2] << 8) + cL[cR + 3];
const cS = cN === 4 ? cO : cQ;
const cT = Math.min(cL.length, 10 + cO(6));
let cU = 10;
if (cL[5] & 0x40)
cU += cN === 4 ? cO(10) : 4 + cQ(10);
while (cU + 10 <= cT && cL[cU] !== 0) {
const cV = String.fromCharCode(cL[cU], cL[cU + 1], cL[cU + 2], cL[cU + 3]);
const cW = cS(cU + 4);
const cX = cL[cU + 9];
const cY = cN === 4 ? cX & 0x0C : cX & 0xC0;
const cZ = cU + 10;
const c_ = cL.subarray(cZ, Math.min(cT, cZ + cW));
if (!cY && c_.length) {
if (cV === "TIT2")
cM.title = id3Text(c_);
else if (cV === "TPE1")
cM.artist = id3Text(c_);
else if (cV === "TALB")
cM.album = id3Text(c_);
else if (cV === "TYER" || cV === "TDRC")
cM.year = id3Text(c_).slice(0, 4);
else if (cV === "APIC" && !cM.cover)
cM.cover = id3Picture(c_);
}
cU = cZ + cW;
}
return cM;
}
function audioLength(c$) {
return new Promise((da) => {
const dc = URL.createObjectURL(c$);
const dd = new Audio();
const df = (dg) => { URL.revokeObjectURL(dc); da(dg); };
dd.preload = "metadata";
dd.onloadedmetadata = () => df(isFinite(dd.duration) ? dd.duration : 0);
dd.onerror = () => df(0);
setTimeout(() => df(0), 5000);
dd.src = dc;
});
}
function durationText(dh) {
if (!dh || !isFinite(dh))
return "";
return Math.floor(dh / 60) + ":" + String(Math.floor(dh % 60)).padStart(2, "0");
}
function audioFieldsOf(di, dj) {
if (!di || !dj)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: di, audioName: dj.name, audioTitle: dj.title, audioArtist: dj.artist, audioAlbum: dj.album, audioYear: dj.year, audioDuration: dj.duration, audioCover: dj.cover };
}
function showAudioPreview(dk) {
previewAudioName.textContent = dk ? [dk.title, dk.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dk ? "block" : "none";
previewAudioCover.hidden = !dk;
if (!dk) {
previewAudioCover.removeAttribute("src");
return;
}
if (dk.cover)
previewAudioCover.src = dk.cover;
else
audioPlaceholder().then((dl) => { if (currentAudioMeta === dk)
previewAudioCover.src = dl; });
}
async function attachSound(dm) {
if (dm.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dn = await dm.arrayBuffer();
const dp = readId3(dn);
const dq = dm.name.includes(".") ? dm.name.split(".").pop().toLowerCase() : "";
const dr = bytesToDataUrl(new Uint8Array(dn), AUDIO_MIME[dq] || dm.type || "audio/mpeg");
const ds = dp.cover ? await scaleTo(bytesToDataUrl(dp.cover.bytes, dp.cover.mime), 480).catch(() => null) : null;
const du = await audioLength(dm);
currentAudio = dr;
currentAudioMeta = {
name: dm.name,
title: dp.title || dm.name.replace(/\.[^.]+$/, ""),
artist: dp.artist || "",
album: dp.album || "",
year: dp.year || "",
duration: du,
cover: ds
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
function audioCardFor(dv) {
const dw = safeMedia(dv.audio, "audio");
if (!dw)
return null;
const dz = document.createElement("div");
dz.className = "audioCard";
const dA = document.createElement("div");
dA.className = "audioCover";
const dB = safeMedia(dv.audioCover, "image");
if (dB) {
const dC = document.createElement("img");
dC.alt = t("coverOf") + (dv.audioTitle || t("thisTrack"));
dC.src = dB;
dA.appendChild(dC);
}
else {
const dD = document.createElement("img");
dD.alt = t("coverOf") + (dv.audioTitle || t("thisTrack"));
audioPlaceholder().then((dE) => { dD.src = dE; });
dA.appendChild(dD);
}
const dF = document.createElement("button");
dF.type = "button";
dF.className = "send-btn audioPlay";
showAudioState(dF, false);
dF.addEventListener("click", (dG) => {
dG.stopPropagation();
toggleTrack(dw, dF);
});
dA.appendChild(dF);
const dH = document.createElement("div");
dH.className = "audioMeta";
const dI = [dv.audioArtist, dv.audioAlbum, dv.audioYear].filter(Boolean).join(", ");
[[dv.audioTitle || dv.audioName || t("music"), "audioTitle"], [dI, "audioArtist"], [durationText(dv.audioDuration), "audioInfo"]].forEach(([dJ, dK]) => {
if (!dJ)
return;
const dL = document.createElement("div");
dL.className = dK;
dL.textContent = dJ;
dH.appendChild(dL);
});
dz.append(dA, dH);
return dz;
}
let currentTrack = null;
function showAudioState(dM, dN) {
dM.innerHTML = dN ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dM.setAttribute("aria-label", dN ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dO, dP) {
if (!currentTrack || currentTrack.button !== dP) {
stopAudioTrack();
const dQ = new Audio(videoSrc(dO));
dQ.addEventListener("ended", () => showAudioState(dP, false));
currentTrack = { audio: dQ, button: dP };
}
const dR = currentTrack.audio;
if (dR.paused) {
dR.play().then(() => showAudioState(dP, true)).catch(() => showAudioState(dP, false));
}
else {
dR.pause();
showAudioState(dP, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dS, dT, dU) {
const dV = document.createElement("div");
dV.className = "swipeWrap";
const dW = document.createElement("button");
dW.className = "trash-btn";
dW.setAttribute("aria-label", t("deletePost"));
dW.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dW.addEventListener("click", (dX) => { dX.stopPropagation(); dT(); });
dS.classList.add("swipeCard");
dV.appendChild(dW);
dV.appendChild(dS);
let dY = false, dZ = 0, d_ = 0, d$ = 0, ea = false, eb = 0, ec = false;
const ed = (ee, ef) => {
dS.style.transition = ef ? "transform 0.2s ease" : "none";
dS.style.transform = "translateX(" + ee + "px)";
eb = ee;
};
dS.addEventListener("pointerdown", (eg) => {
dZ = eg.clientX;
d_ = eg.clientY;
d$ = eb;
ea = false;
ec = true;
});
dS.addEventListener("pointermove", (eh) => {
if (!ec)
return;
const ei = eh.clientX - dZ;
const ej = eh.clientY - d_;
if (!ea) {
if (Math.abs(ej) > 8 && Math.abs(ej) >= Math.abs(ei)) {
ec = false;
return;
}
if (Math.abs(ei) > 8) {
ea = true;
dS.setPointerCapture(eh.pointerId);
}
}
if (ea)
ed(Math.max(-SWIPE_REVEAL, Math.min(0, d$ + ei)), false);
});
const ek = () => {
ec = false;
if (!ea)
return;
dY = eb < -SWIPE_REVEAL / 2;
ed(dY ? -SWIPE_REVEAL : 0, true);
};
dS.addEventListener("pointerup", ek);
dS.addEventListener("pointercancel", ek);
dS.addEventListener("click", (eo) => {
if (ea) {
eo.stopPropagation();
ea = false;
return;
}
if (dY) {
eo.stopPropagation();
dY = false;
ed(0, true);
return;
}
if (eo.target.closest && eo.target.closest("video"))
return;
dU();
});
return dV;
}
function addInlineLainScript(ep, eq) {
const er = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let et = 0;
let eu;
while ((eu = er.exec(eq))) {
const ew = eu[0];
if (/^[@#]/.test(ew) && /[\p{L}\p{N}_.&\/]/u.test(eu.index > 0 ? eq.charAt(eu.index - 1) : ""))
continue;
if (eu.index > et)
ep.appendChild(document.createTextNode(eq.slice(et, eu.index)));
let ex;
if (ew.startsWith("||")) {
ex = document.createElement("span");
ex.className = "spoiler";
ex.textContent = ew.slice(2, -2);
ex.addEventListener("click", (ey) => {
ey.stopPropagation();
ex.classList.toggle("revealed");
});
}
else if (ew.startsWith("**")) {
ex = document.createElement("strong");
ex.textContent = ew.slice(2, -2);
}
else if (ew.startsWith("~~")) {
ex = document.createElement("s");
ex.textContent = ew.slice(2, -2);
}
else if (ew.startsWith("{{")) {
ex = document.createElement("code");
ex.textContent = ew.slice(2, -2);
}
else if (ew.startsWith("[")) {
const ez = ew.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
ex = document.createElement("a");
ex.href = ez[2];
ex.target = "_blank";
ex.rel = "noopener noreferrer";
ex.textContent = ez[1];
ex.addEventListener("click", (eA) => eA.stopPropagation());
}
else if (ew.startsWith("@") || ew.startsWith("#")) {
ex = document.createElement("a");
ex.href = "#";
ex.className = ew.startsWith("@") ? "mention" : "hashtag";
ex.textContent = ew;
ex.addEventListener("click", (eB) => {
eB.preventDefault();
eB.stopPropagation();
openTagPage(ew[0], ew.slice(1));
});
}
else {
ex = document.createElement("em");
ex.textContent = ew.slice(1, -1);
}
ep.appendChild(ex);
et = eu.index + ew.length;
}
if (et < eq.length)
ep.appendChild(document.createTextNode(eq.slice(et)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(eC) {
const eD = CAPSULE_RE.exec(eC || "");
if (!eD)
return null;
const eE = +eD[2], eF = +eD[3];
const eG = new Date(+eD[1], eE - 1, eF, eD[4] ? +eD[4] : 0, eD[5] ? +eD[5] : 0);
if (eG.getMonth() !== eE - 1 || eG.getDate() !== eF)
return null;
return { opens: eG, hasTime: !!eD[4], body: eC.slice(eD[0].length) };
}
function capsuleLocked(eH) {
const eI = capsuleOf(eH);
return !!eI && (Date.now() < eI.opens.getTime() || isSealed(eH));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eJ, eK) => {
const eL = indexedDB.open("wiredKeys", 1);
eL.onupgradeneeded = () => eL.result.createObjectStore("keys");
eL.onsuccess = () => eJ(eL.result);
eL.onerror = () => eK(eL.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eM = await openKeyDb();
const eN = await new Promise((eO, eP) => {
const eQ = eM.transaction("keys").objectStore("keys").get("capsule");
eQ.onsuccess = () => eO(eQ.result);
eQ.onerror = () => eP(eQ.error);
});
if (eN)
return eN;
const eR = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eS, eT) => {
const eU = eM.transaction("keys", "readwrite");
eU.objectStore("keys").put(eR, "capsule");
eU.oncomplete = () => eS();
eU.onerror = () => eT(eU.error);
});
return eR;
})().catch((eV) => { capsuleKeyPromise = null; throw eV; });
}
return capsuleKeyPromise;
}
function bytesToB64(eW) {
let eX = "";
for (const eY of eW)
eX += String.fromCharCode(eY);
return btoa(eX);
}
function b64ToBytes(eZ) {
return Uint8Array.from(atob(eZ), (e_) => e_.charCodeAt(0));
}
function isSealed(e$) {
const fa = CAPSULE_RE.exec(e$ || "");
return !!fa && fa[0].endsWith("\n") && e$.slice(fa[0].length).startsWith(SEAL_MARK);
}
async function sealText(fb) {
const fc = CAPSULE_RE.exec(fb || "");
if (!fc || !fc[0].endsWith("\n") || isSealed(fb))
return fb;
const fd = fc[0].slice(0, -1);
const fe = await capsuleKey();
const ff = crypto.getRandomValues(new Uint8Array(12));
const fg = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: ff, additionalData: new TextEncoder().encode(fd), tagLength: 128 }, fe, new TextEncoder().encode(fb.slice(fc[0].length))));
const fh = new Uint8Array(12 + fg.length);
fh.set(ff, 0);
fh.set(fg, 12);
return fd + "\n" + SEAL_MARK + bytesToB64(fh);
}
async function openText(fi) {
if (!isSealed(fi))
return fi;
const fj = CAPSULE_RE.exec(fi);
const fk = fj[0].slice(0, -1);
try {
const fl = await capsuleKey();
const fm = b64ToBytes(fi.slice(fj[0].length + SEAL_MARK.length));
const fo = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fm.subarray(0, 12), additionalData: new TextEncoder().encode(fk), tagLength: 128 }, fl, fm.subarray(12));
return fk + "\n" + new TextDecoder().decode(fo);
}
catch {
return fi;
}
}
async function openPosts(fp) {
return Promise.all(fp.map(async (fq) => (fq.text ? Object.assign({}, fq, { text: await openText(fq.text) }) : fq)));
}
async function sealPosts(fs) {
try {
return await Promise.all(fs.map(async (ft) => (ft.text && capsuleOf(ft.text) ? Object.assign({}, ft, { text: await sealText(ft.text) }) : ft)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fu) {
const fv = capsuleOf(fu);
return fv ? fv.body : (fu || "");
}
function tagsOf(fw, fx) {
const fy = fx === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fw.matchAll(fy)].map((fz) => fz[1].toLowerCase());
}
function openTagPage(fA, fB) {
const fC = fB.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fD) => fD.remove());
const fE = loadEntries().filter((fF) => fF.text && !capsuleLocked(fF.text) && tagsOf(visibleText(fF.text), fA).includes(fC)).reverse();
const fG = document.createElement("div");
fG.className = "mentionPage";
const fH = document.createElement("div");
fH.className = "scriptFileTitle";
fH.textContent = fA + fB + " \u00B7 " + fE.length + (fE.length === 1 ? t("postOne") : t("postMany"));
fG.appendChild(fH);
if (fE.length === 0) {
const fI = document.createElement("div");
fI.className = "scriptsEmpty";
fI.textContent = t("noPostsWith").replace("{x}", fA + fB);
fG.appendChild(fI);
}
for (const fJ of fE) {
const fK = document.createElement("div");
fK.className = "mentionPost";
const fL = document.createElement("div");
fL.className = "time";
fL.textContent = timeOnScreen(fJ.time) + (fJ.edited ? " \u00B7 " + t("editedMark") : "");
const fM = document.createElement("div");
fM.className = "text";
renderLainScript(fM, visibleText(fJ.text));
fK.append(fL, fM);
fG.appendChild(fK);
}
openFullPanel(fG);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fN, fO, fP) {
const fQ = document.createElement("span");
fQ.className = fO;
fQ.textContent = fP;
fN.appendChild(fQ);
}
function highlightCode(fR, fS) {
CODE_TOKEN.lastIndex = 0;
let fT;
while ((fT = CODE_TOKEN.exec(fS)) !== null) {
const fU = fT[0];
const fV = fS.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fU.startsWith("//") || fU.startsWith("/*")) {
addSpan(fR, "token comment", fU);
}
else if (fU[0] === '"' || fU[0] === "'") {
const fW = fU.split(/(\\.)/);
fW.forEach(fX => {
if (!fX)
return;
addSpan(fR, fX.startsWith("\\") ? "token regex" : "token string", fX);
});
}
else if (fU[0] === "#" || /^[ \t]+#/.test(fU)) {
const fY = fU.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fR, "token keyword", fY[1]);
fY[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fZ => {
if (!fZ)
return;
addSpan(fR, /^[<"]/.test(fZ) ? "token string" : "", fZ);
});
}
else if (/^\d/.test(fU)) {
addSpan(fR, "token number", fU);
}
else if (/^[A-Za-z_]/.test(fU)) {
if (CODE_KEYWORDS.has(fU))
addSpan(fR, "token keyword", fU);
else if (fV && fV[1] === "(")
addSpan(fR, "token function", fU);
else
fR.appendChild(document.createTextNode(fU));
}
else {
fR.appendChild(document.createTextNode(fU));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(f_, f$) {
const ga = document.createElement("div");
ga.className = "md-codeBox";
const gb = document.createElement("div");
gb.className = "md-codeHead";
const gc = document.createElement("span");
gc.textContent = t("codeWord");
const gd = document.createElement("span");
gd.className = "md-codeTools";
const ge = document.createElement("button");
ge.type = "button";
ge.setAttribute("aria-label", t("copyCode"));
ge.innerHTML = CODE_ICON_COPY;
const gf = document.createElement("button");
gf.type = "button";
gf.setAttribute("aria-label", t("showCodeFull"));
gf.innerHTML = CODE_ICON_FULL;
gd.append(ge, gf);
gb.append(gc, gd);
ga.append(gb, f_);
ge.addEventListener("click", async (gg) => {
gg.stopPropagation();
try {
await navigator.clipboard.writeText(f$.textContent);
gc.textContent = t("copied");
setTimeout(() => { gc.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gf.addEventListener("click", (gh) => {
gh.stopPropagation();
openCodeFull(f$);
});
return ga;
}
function openCodeFull(gi) {
const gj = document.createElement("div");
gj.className = "md-codeBox";
const gk = document.createElement("div");
gk.className = "md-codeHead";
const gl = document.createElement("span");
gl.textContent = t("codeWord");
const gm = document.createElement("span");
gm.className = "md-codeTools";
const gn = document.createElement("button");
gn.type = "button";
gn.setAttribute("aria-label", t("copyCode"));
gn.innerHTML = CODE_ICON_COPY;
gn.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gi.textContent);
gl.textContent = t("copied");
setTimeout(() => { gl.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gm.appendChild(gn);
gk.append(gl, gm);
const go = document.createElement("pre");
go.className = "md-code language-arm codeFullText";
go.appendChild(gi.cloneNode(true));
gj.append(gk, go);
openFullPanel(gj);
}
function openFullPanel(gp) {
const gq = document.createElement("div");
gq.className = "codeFull";
const gr = document.createElement("button");
gr.type = "button";
gr.className = "plus-btn";
gr.setAttribute("aria-label", t("close"));
gr.innerHTML = CODE_ICON_BACK;
gq.append(gr, gp);
gr.addEventListener("click", (gs) => { gs.stopPropagation(); gq.remove(); });
document.body.appendChild(gq);
}
function pngBlobOf(gt) {
return new Promise((gu, gv) => {
const gw = new Image();
gw.onload = () => {
const gx = document.createElement("canvas");
gx.width = gw.naturalWidth;
gx.height = gw.naturalHeight;
gx.getContext("2d").drawImage(gw, 0, 0);
gx.toBlob((gy) => (gy ? gu(gy) : gv(new Error("no image"))), "image/png");
};
gw.onerror = gv;
gw.src = gt;
});
}
async function shareVideo(gz) {
const gA = await (await fetch(gz)).blob();
const gB = new File([gA], "wired-video.mp4", { type: gA.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gB] })) {
await navigator.share({ files: [gB], title: "Wired video" });
}
}
async function shareOrDownload(gC) {
if (navigator.canShare && navigator.canShare({ files: [gC] })) {
try {
await navigator.share({ files: [gC], title: gC.name });
return;
}
catch (gD) {
if (gD && gD.name === "AbortError")
return;
}
}
const gE = URL.createObjectURL(gC);
const gF = document.createElement("a");
gF.href = gE;
gF.download = gC.name;
document.body.appendChild(gF);
gF.click();
gF.remove();
setTimeout(() => URL.revokeObjectURL(gE), 1000);
}
async function downloadTextFile(gG) {
try {
let gH = gG.ls || null;
let gI = gH ? await LainDB.get(gH, "scripts") : undefined;
if (typeof gI === "string") {
gI = await openText(gI);
if (isSealed(gI))
return;
}
else {
gH = lsNameNow();
gI = gG.text;
await LainDB.put(gH, await sealText(gI), "scripts");
const gJ = loadEntries();
const gK = gJ.findIndex((gL) => gL.time === gG.time && gL.text === gG.text && !gL.photo && !gL.video && !gL.pdf);
if (gK >= 0) {
gJ[gK].ls = gH;
saveEntries(gJ);
}
}
await shareOrDownload(new File([gI], gH, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gM) {
const gN = safeMedia(gM.photo, "image");
if (gN)
return { src: gN, name: "picture" + extOf(gN, ".jpg"), label: "picture" };
const gO = safeMedia(gM.video, "video");
if (gO)
return { src: gO, name: "video" + extOf(gO, ".mp4"), label: "video" };
const gP = safePdf(gM.pdf);
if (gP)
return { src: gP, name: gM.pdfName || "document.pdf", label: "PDF" };
const gQ = safeMedia(gM.audio, "audio");
if (gQ)
return { src: gQ, name: gM.audioName || "music" + extOf(gQ, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gR, gS) {
const gT = mediaInfo.has(gR) ? mediaInfo.get(gR).blob : dataUrlToBlob(gR);
return new File([gT], gS, { type: mimeOf(gR) });
}
function sharePost(gU) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gV = {};
if (gU.text)
gV.text = gU.text;
const gW = postMediaFile(gU);
if (gW) {
let gX = null;
try {
gX = fileOfMedia(gW.src, gW.name);
}
catch {
gX = null;
}
if (gX && navigator.canShare && navigator.canShare({ files: [gX] }))
gV.files = [gX];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gV.text && !gV.files)
return;
try {
navigator.share(gV).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gY, gZ) {
let g_;
try {
g_ = fileOfMedia(gY, gZ);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(g_).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(g$) {
const ha = document.createDocumentFragment();
const hb = safeMedia(g$.photo, "image");
const hc = safeMedia(g$.video, "video");
const hd = safePdf(g$.pdf);
const he = safeMedia(g$.audio, "audio");
const hf = document.createElement("div");
hf.className = "userPostHeader";
const hg = timeOnScreen(g$.time) + (g$.edited ? " \u00B7 " + t("editedMark") : "");
const hh = document.createElement("span");
hh.className = "time";
hh.textContent = hg;
hf.appendChild(hh);
if (g$.text || hb || hc || hd || he) {
const hi = document.createElement("span");
hi.className = "md-codeTools";
const hj = document.createElement("button");
hj.type = "button";
hj.setAttribute("aria-label", g$.text ? t("copyPost") : hb ? t("copyPicture") : hc ? t("shareVideo") : he ? t("shareMusic") : t("sharePdf"));
hj.innerHTML = CODE_ICON_COPY;
const hk = document.createElement("button");
hk.type = "button";
hk.setAttribute("aria-label", t("showPostFull"));
hk.innerHTML = CODE_ICON_FULL;
const hl = document.createElement("button");
hl.type = "button";
hl.setAttribute("aria-label", t("sharePost"));
hl.innerHTML = CODE_ICON_SHARE;
hl.addEventListener("click", (hn) => {
hn.stopPropagation();
sharePost(g$);
});
let ho = null;
const hp = postMediaFile(g$);
if (hp || g$.text) {
ho = document.createElement("button");
ho.type = "button";
ho.setAttribute("aria-label", hp ? t("downloadWord") + hp.label : t("downloadText"));
ho.innerHTML = CODE_ICON_DOWNLOAD;
ho.addEventListener("click", (hq) => {
hq.stopPropagation();
if (hp)
downloadMediaFile(hp.src, hp.name);
else
downloadTextFile(g$);
});
}
const hr = () => {
hh.textContent = t("copied");
setTimeout(() => { hh.textContent = hg; }, 1500);
};
hj.addEventListener("click", async (hs) => {
hs.stopPropagation();
try {
if (g$.text) {
await navigator.clipboard.writeText(g$.text);
hr();
}
else if (hb) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(hb) })]);
hr();
}
else if (hc) {
await shareVideo(videoSrc(hc));
}
else if (hd) {
const ht = await (await fetch(hd)).blob();
await shareOrDownload(new File([ht], g$.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (he) {
const hu = await (await fetch(he)).blob();
await shareOrDownload(new File([hu], g$.audioName || "sound.mp3", { type: hu.type || "audio/mpeg" }));
}
}
catch { }
});
hk.addEventListener("click", (hv) => {
hv.stopPropagation();
if (he) {
const hw = document.createElement("div");
hw.className = "codeFullStack";
hw.appendChild(audioCardFor(g$));
if (g$.text) {
const hx = document.createElement("div");
hx.className = "text";
renderLainScript(hx, visibleText(g$.text));
hw.appendChild(hx);
}
openFullPanel(hw);
return;
}
if (hc || hb) {
const hy = document.createElement("div");
hy.className = "codeFullStack";
if (hc) {
const hz = document.createElement("video");
hz.className = "codeFullMedia";
hz.controls = true;
hz.playsInline = true;
hz.src = videoSrc(hc);
hy.appendChild(hz);
}
else {
const hA = document.createElement("img");
hA.className = "codeFullMedia";
hA.alt = t("photoInPost");
hA.src = hb;
hy.appendChild(hA);
}
if (g$.text) {
const hB = document.createElement("div");
hB.className = "text";
renderLainScript(hB, visibleText(g$.text));
hy.appendChild(hB);
}
openFullPanel(hy);
}
else if (g$.text) {
const hC = document.createElement("div");
hC.className = "text";
renderLainScript(hC, visibleText(g$.text));
openFullPanel(hC);
}
else if (hd) {
openPdfData(hd);
}
});
const hD = mailHeaderButton(visibleText(g$.text));
const hE = blogHeaderButton(visibleText(g$.text));
hi.append(hl, hj, ...(ho ? [ho] : []), ...(hD ? [hD] : []), ...(hE ? [hE] : []), hk);
ha.toolsRow = hi;
}
const hF = document.createElement("div");
hF.className = "statRule headRule";
ha.append(hf, hF);
return ha;
}
function renderLainScript(hG, hH) {
const hI = hH.split("\n");
for (let hJ = 0; hJ < hI.length; hJ++) {
const hK = hI[hJ];
if (hK.trim() === "{{") {
const hL = hI.findIndex((hM, hN) => hN > hJ && hM.trim() === "}}");
if (hL > hJ) {
const hO = document.createElement("pre");
hO.className = "md-code language-arm";
const hP = document.createElement("code");
highlightCode(hP, hI.slice(hJ + 1, hL).join("\n"));
hO.appendChild(hP);
hG.appendChild(codeBox(hO, hP));
hJ = hL;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hK)) {
hG.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hQ = document.createElement("div");
hQ.className = "md-line";
let hR = hK;
let hS;
if ((hS = /^(#{1,4})\s+(.*)$/.exec(hK))) {
hQ.classList.add("md-heading", "md-h" + hS[1].length);
hR = hS[2];
}
else if ((hS = /^((?:>\s?)+)(.*)$/.exec(hK))) {
const hT = Math.min(4, (hS[1].match(/>/g) || []).length);
hQ.classList.add("md-quote", "md-quote-" + hT);
hR = hS[2];
}
else {
const hU = /^([ \t]*)(.*)$/.exec(hK);
const hV = Math.min(4, Math.floor(hU[1].replace(/\t/g, "  ").length / 2));
if (hV > 0)
hQ.classList.add("md-indent-" + hV);
hR = hU[2];
if ((hS = /^[-*+]\s+(.*)$/.exec(hR))) {
hR = "\u2022 " + hS[1];
hQ.classList.add("md-item");
}
}
addInlineLainScript(hQ, hR);
hG.appendChild(hQ);
}
}
function mailOf(hW) {
const hX = (hW || "").replace(/\r/g, "").split("\n");
const hY = /^\s*[-\u2014]{2,}\s*$/;
if (hX.length < 4 || !hY.test(hX[0]))
return null;
const hZ = {};
let h_ = 1;
for (; h_ < hX.length && !hY.test(hX[h_]); h_++) {
const h$ = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hX[h_]);
if (!h$)
return null;
hZ[h$[1].toLowerCase()] = h$[2];
}
if (h_ >= hX.length)
return null;
const ia = hZ.to || "";
const ib = hZ.subject || "";
if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(ia) || !ib)
return null;
const ic = hX.slice(h_ + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: ia, subject: ib, body: ic };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(ie) {
return "mailto:" + encodeURIComponent(ie.to) + "?subject=" + encodeURIComponent(ie.subject) + "&body=" + encodeURIComponent(ie.body);
}
function mailHeaderButton(ig) {
const ih = mailOf(ig);
if (!ih || mailLinkOf(ih).length > MAIL_LIMIT)
return null;
const ii = document.createElement("button");
ii.type = "button";
ii.className = "mailHeaderBtn";
ii.setAttribute("aria-label", t("sendMail"));
ii.innerHTML = MAIL_ICON;
ii.addEventListener("click", (ij) => {
ij.stopPropagation();
window.location.href = mailLinkOf(ih);
});
return ii;
}
function mailWarningFor(ik) {
const il = mailOf(ik);
if (!il || mailLinkOf(il).length <= MAIL_LIMIT)
return null;
const im = document.createElement("div");
im.className = "mailWarning";
im.textContent = t("mailTooLong");
return im;
}
function webOnlyOf(io) {
return /^https:\/\/[^\s<>"']+$/.test(String(io || "").trim());
}
function textEndingOf(ip) {
return mailOf(ip) ? ".lmail" : webOnlyOf(ip) ? ".lweb" : blogOf(ip) ? ".lblog" : ".ltext";
}
function blogOf(iq) {
const ir = (iq || "").replace(/\r/g, "").split("\n");
const is = /^\s*[-\u2014]{2,}\s*$/;
if (ir.length < 5 || !is.test(ir[0]))
return null;
const iu = {};
let iw = 1;
for (; iw < ir.length && !is.test(ir[iw]); iw++) {
const ix = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(ir[iw]);
if (!ix)
return null;
iu[ix[1].toLowerCase()] = ix[2];
}
if (iw >= ir.length)
return null;
const iy = iu.author || "";
const iz = iu.title || "";
const iA = iu.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(iy) || !iz || !/^\d{4}-\d{2}-\d{2}$/.test(iA))
return null;
const iB = ir.slice(iw + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: iy, title: iz, date: iA, body: iB };
}
function blogHeadFor(iC) {
const iD = document.createElement("div");
iD.className = "blogHead";
const iE = document.createElement("div");
iE.className = "blogTitle";
iE.textContent = iC.title;
const iF = document.createElement("div");
iF.className = "blogMeta";
const iG = document.createElement("a");
iG.href = "#";
iG.className = "mention";
iG.textContent = iC.author;
iG.addEventListener("click", (iH) => {
iH.preventDefault();
iH.stopPropagation();
openTagPage("@", iC.author.slice(1));
});
const iI = document.createElement("span");
iI.textContent = " \u00B7 " + iC.date;
iF.append(iG, iI);
iD.append(iE, iF);
return iD;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(iJ) {
if (!blogOf(iJ))
return null;
const iK = document.createElement("button");
iK.type = "button";
iK.className = "blogHeaderBtn";
iK.setAttribute("aria-label", t("blogPost"));
iK.innerHTML = BLOG_ICON;
return iK;
}
function linkPreviewFor(iL) {
const iM = /https:\/\/[^\s<>"']+/.exec(iL || "");
if (!iM)
return null;
const iN = iM[0].replace(/[.,;:!?)]+$/, "");
let iO = "";
try {
iO = new URL(iN).hostname;
}
catch (iP) {
return null;
}
if (!iO)
return null;
const iQ = document.createElement("div");
iQ.className = "linkPreview";
const iR = document.createElement("a");
iR.className = "linkPreviewPic";
iR.href = iN;
iR.target = "_blank";
iR.rel = "noopener noreferrer";
iR.setAttribute("aria-label", t("openLink"));
const iS = document.createElement("img");
iS.src = "link-default.png";
iS.alt = "";
iS.width = 1200;
iS.height = 630;
iS.loading = "lazy";
iR.appendChild(iS);
const iT = document.createElement("a");
iT.className = "linkPreviewDomain";
iT.href = iN;
iT.target = "_blank";
iT.rel = "noopener noreferrer";
iT.textContent = iO;
iQ.append(iR, iT);
return iQ;
}
function renderList(iU) {
stopAudioTrack();
const iV = iU || loadEntries();
nextCapsuleAt = Math.min(...iV.map((iW) => { const iX = capsuleOf(iW.text); return iX && Date.now() < iX.opens.getTime() ? iX.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iV.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iY = document.createDocumentFragment();
iV.map((iZ, i_) => ({ e: iZ, i: i_ })).forEach(({ e: i$, i: ja }) => {
const jb = document.createElement("div");
jb.className = "entry";
const jc = capsuleOf(i$.text);
if (jc && capsuleLocked(i$.text)) {
const jd = isSealed(i$.text);
jb.classList.add("locked");
jb.appendChild(userPostHeader({ time: i$.time, edited: i$.edited }));
const je = document.createElement("div");
je.className = "capsuleNote";
je.textContent = jd && Date.now() >= jc.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(jc.opens);
jb.appendChild(je);
iY.appendChild(makeSwipeable(jb, () => deleteEntry(ja), () => { if (!jd)
editEntry(ja); }));
return;
}
const jf = userPostHeader(Object.assign({}, i$, { text: visibleText(i$.text) }));
jb.appendChild(jf);
if (safeMedia(i$.photo, "image")) {
const jg = document.createElement("img");
jg.src = safeMedia(i$.photo, "image");
jg.alt = t("photoInPost");
jg.className = "postMedia";
jb.classList.add("hasMedia");
jb.appendChild(jg);
}
if (safeMedia(i$.video, "video")) {
const jh = document.createElement("video");
jh.src = videoSrc(safeMedia(i$.video, "video"));
jh.controls = true;
jh.preload = "metadata";
if (safeMedia(i$.videoThumb, "image"))
jh.poster = safeMedia(i$.videoThumb, "image");
else
queuePoster(jh, safeMedia(i$.video, "video"));
jh.playsInline = true;
jh.className = "postVideo postMedia";
jb.classList.add("hasMedia");
jb.appendChild(jh);
}
const ji = pdfLinkFor(i$);
if (ji) {
jb.appendChild(pdfPreviewFor(i$));
jb.appendChild(ji);
}
const jj = audioCardFor(i$);
if (jj)
jb.appendChild(jj);
const jk = visibleText(i$.text);
if (!safeMedia(i$.photo, "image") && !safeMedia(i$.video, "video")) {
const jl = linkPreviewFor(jk);
if (jl)
jb.appendChild(jl);
}
if (jk) {
const jm = blogOf(jk);
if (jm)
jb.appendChild(blogHeadFor(jm));
const jn = document.createElement("div");
jn.className = "text";
renderLainScript(jn, jm ? jm.body : jk);
jb.appendChild(jn);
const jo = mailWarningFor(jk);
if (jo)
jb.appendChild(jo);
}
jb.appendChild(postToolsFooter(jf.toolsRow, i$, ja));
if (i$.emojis && i$.emojis.length) {
const jp = document.createElement("div");
jp.className = "emojis";
jp.textContent = i$.emojis.join(" ");
jb.appendChild(jp);
}
iY.appendChild(makeSwipeable(jb, () => deleteEntry(ja), () => editEntry(ja)));
});
postList.appendChild(iY);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(jq) {
editArea.value = jq;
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
function editEntry(jr) {
const js = loadEntries()[jr];
if (!js)
return;
editIndex = jr;
const jt = [js.text || "", ...(js.emojis || [])].filter(Boolean).join(" ");
currentPhoto = js.photo || null;
currentVideo = js.video || null;
currentVideoThumb = safeMedia(js.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(js.pdf) || null;
currentPdfName = js.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(js.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: js.audioName || "", title: js.audioTitle || "", artist: js.audioArtist || "", album: js.audioAlbum || "", year: js.audioYear || "", duration: js.audioDuration || 0, cover: safeMedia(js.audioCover, "image") || null } : null;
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
openEditor(jt);
}
function deleteEntry(ju) {
const jv = loadEntries();
const jw = jv[ju];
jv.splice(ju, 1);
const jx = () => { if (jw && jw.ls)
LainDB.del(jw.ls, "scripts").catch(() => { }); };
saveEntries(jv, () => renderList(), jx);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const jy = messageBox.scrollHeight;
const jz = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(jy, jz) + "px";
messageBox.style.overflowY = jy > jz ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jA = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jA;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jB) {
const jC = jB || new Date();
const jD = jC.toLocaleDateString("en-GB", { weekday: "short" });
const jE = jC.toLocaleDateString("en-GB", { month: "short" });
const jF = jC.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jD + " " + jC.getDate() + ". " + jE + " " + jC.getFullYear() + " @ " + jF;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jG) { return jG.charAt(0).toUpperCase() + jG.slice(1); }
function dateTextOnScreen(jH) {
if (isEnglish())
return now(jH);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jH);
}
function timeOnScreen(jI) {
const jJ = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jI || "");
const jK = jJ ? MONTHS_EN.indexOf(jJ[2]) : -1;
if (!jJ || jK < 0 || isEnglish())
return jI;
const jL = (+jJ[4] % 12) + (jJ[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jJ[3], jK, +jJ[1], jL, +jJ[5]));
}
function monthOnScreen(jM) {
if (isEnglish())
return MONTH_NAMES[jM];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jM, 1)));
}
function dayOnScreen(jN, jO, jP) {
if (isEnglish())
return jP + " " + MONTHS_EN[jO - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jN, jO - 1, jP));
}
function shrinkPhoto(jQ) {
return new Promise((jR, jS) => {
const jT = URL.createObjectURL(jQ);
const jU = new Image();
jU.onload = () => {
const jV = 900;
const jW = Math.min(1, jV / Math.max(jU.width, jU.height));
const jX = document.createElement("canvas");
jX.width = Math.round(jU.width * jW);
jX.height = Math.round(jU.height * jW);
const jY = jX.getContext("2d");
jY.fillStyle = "#ffffff";
jY.fillRect(0, 0, jX.width, jX.height);
jY.drawImage(jU, 0, 0, jX.width, jX.height);
URL.revokeObjectURL(jT);
jR(jX.toDataURL("image/jpeg", 0.8));
};
jU.onerror = () => { URL.revokeObjectURL(jT); jS(); };
jU.src = jT;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jZ = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jZ && !searchOnlyEdited)
return;
const j_ = loadEntries().map((j$, ka) => ({ e: j$, i: ka })).filter(({ e: kb }) => {
if (searchOnlyEdited && !kb.edited)
return false;
if (capsuleLocked(kb.text))
return false;
if (!jZ)
return true;
const kc = kb.pdf ? " open pdf " + (kb.pdfName || "") : "";
const kd = kb.audio ? " " + [kb.audioTitle, kb.audioArtist, kb.audioAlbum].filter(Boolean).join(" ") : "";
const ke = ((kb.time || "") + " " + visibleText(kb.text) + " " + (kb.emojis || []).join(" ") + kc + kd).toLowerCase();
return ke.includes(jZ);
});
if (j_.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
j_.forEach(({ e: kf, i: kg }) => {
const kh = document.createElement("div");
kh.className = "entry";
const ki = userPostHeader(Object.assign({}, kf, { text: visibleText(kf.text) }));
kh.appendChild(ki);
if (safeMedia(kf.photo, "image")) {
const kj = document.createElement("img");
kj.src = safeMedia(kf.photo, "image");
kj.alt = t("photoInPost");
kj.className = "postMedia";
kh.classList.add("hasMedia");
kh.appendChild(kj);
}
if (safeMedia(kf.video, "video")) {
const kk = document.createElement("video");
kk.src = videoSrc(safeMedia(kf.video, "video"));
kk.controls = true;
kk.preload = "metadata";
if (safeMedia(kf.videoThumb, "image"))
kk.poster = safeMedia(kf.videoThumb, "image");
else
queuePoster(kk, safeMedia(kf.video, "video"));
kk.playsInline = true;
kk.className = "postVideo postMedia";
kh.classList.add("hasMedia");
kh.appendChild(kk);
}
const kl = pdfLinkFor(kf);
if (kl) {
kh.appendChild(pdfPreviewFor(kf));
kh.appendChild(kl);
}
const km = audioCardFor(kf);
if (km)
kh.appendChild(km);
const kn = visibleText(kf.text);
if (!safeMedia(kf.photo, "image") && !safeMedia(kf.video, "video")) {
const ko = linkPreviewFor(kn);
if (ko)
kh.appendChild(ko);
}
if (kn) {
const kp = blogOf(kn);
if (kp)
kh.appendChild(blogHeadFor(kp));
const kq = document.createElement("div");
kq.className = "text";
renderLainScript(kq, kp ? kp.body : kn);
kh.appendChild(kq);
const kr = mailWarningFor(kn);
if (kr)
kh.appendChild(kr);
}
kh.appendChild(postToolsFooter(ki.toolsRow, kf, kg));
if (kf.emojis && kf.emojis.length) {
const ks = document.createElement("div");
ks.className = "emojis";
ks.textContent = kf.emojis.join(" ");
kh.appendChild(ks);
}
searchList.appendChild(makeSwipeable(kh, () => { deleteEntry(kg); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(kg); }));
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
const kt = localStorage.getItem(THEME_KEY);
return kt && Object.prototype.hasOwnProperty.call(THEME_LOOK, kt) ? kt : null;
}
catch {
return null;
}
}
function currentMode() {
const ku = document.documentElement.getAttribute("data-theme");
if (ku)
return ku;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(kv) {
const kw = document.documentElement;
if (kv)
kw.setAttribute("data-theme", THEME_LOOK[kv]);
else
kw.removeAttribute("data-theme");
try {
if (kv)
localStorage.setItem(THEME_KEY, kv);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const kx = currentMode();
themeBtn.innerHTML = kx === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", kx === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = kx === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (ky) { }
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
navBtn.addEventListener("click", (kz) => {
kz.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(kA) {
return kA.slice(4, 8) + kA.slice(2, 4) + kA.slice(0, 2) + kA.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(kB, kC) {
const kD = (kE, kF) => kF.every((kG, kH) => kB[kE + kH] === kG);
const kI = (kJ, kK) => [...kK].every((kL, kM) => kB[kJ + kM] === kL.charCodeAt(0));
if (kC === "image/jpeg")
return kD(0, [0xff, 0xd8, 0xff]);
if (kC === "image/png")
return kD(0, [0x89, 0x50, 0x4e, 0x47]);
if (kC === "image/gif")
return kI(0, "GIF8");
if (kC === "image/webp")
return kI(0, "RIFF") && kI(8, "WEBP");
if (kC === "image/heic")
return kI(4, "ftyp");
if (kC === "application/pdf")
return kI(0, "%PDF");
if (kC === "video/webm")
return kD(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kC.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kN) => kI(4, kN));
return false;
}
function mediaEndingOf(kO) {
if (kO === "application/pdf")
return ".lpdf";
if (kO.startsWith("image/"))
return ".lpic";
if (kO.startsWith("video/"))
return ".lvideo";
if (kO.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kP) {
const kQ = kP.name.includes(".") ? kP.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kQ))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kQ))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kR = MEDIA_MIME[kQ];
if (!kR)
return null;
const kS = kR === "application/pdf" ? MAX_PDF_BYTES : kR.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kR), mime: kR, max: kS, text: false };
}
async function renameLsFiles(kT) {
let kU = false;
const kV = new Map();
for (const kW of kT) {
if (typeof kW.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kW.ls))
continue;
const kX = kW.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kW.text);
if (kX === kW.ls)
continue;
kV.set(kW.ls, kX);
kW.ls = kX;
kU = true;
}
const kY = [];
for (const kZ of ["scripts", "LainArchive"]) {
const k_ = (await LainDB.keys(kZ)).filter((k$) => /\.(ls|lt|lc)$/.test(k$) || (kZ === "scripts" && kV.has(k$)));
for (const la of k_) {
const lb = (kZ === "scripts" && kV.get(la)) || la.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const lc = await LainDB.get(la, kZ);
if (lc === undefined)
continue;
await LainDB.put(lb, lc, kZ);
kY.push([la, kZ]);
kU = true;
}
}
if (kU)
await LainDB.put(POSTS_KEY, kT, "posts");
for (const [ld, le] of kY)
await LainDB.del(ld, le).catch(() => { });
}
async function renameMediaFiles() {
const lf = await LainDB.all("lm");
for (const [lg, lh] of lf) {
if (!lg.endsWith(".lm"))
continue;
const lj = mediaEndingOf(String((lh && lh.mime) || ""));
if (!lj)
continue;
const lk = lg.slice(0, -3) + lj;
await LainDB.put(lk, lh, "lm");
await LainDB.del(lg, "lm");
lsNames.add(lk);
}
}
function makeZip(ll) {
const ln = new TextEncoder();
const lo = new Uint32Array(256);
for (let lp = 0; lp < 256; lp++) {
let lq = lp;
for (let lr = 0; lr < 8; lr++)
lq = lq & 1 ? 0xEDB88320 ^ (lq >>> 1) : lq >>> 1;
lo[lp] = lq >>> 0;
}
const lt = (lu) => {
let lv = 0xFFFFFFFF;
for (let lw = 0; lw < lu.length; lw++)
lv = lo[(lv ^ lu[lw]) & 0xFF] ^ (lv >>> 8);
return (lv ^ 0xFFFFFFFF) >>> 0;
};
const lx = new Date();
const ly = (lx.getHours() << 11) | (lx.getMinutes() << 5) | (lx.getSeconds() >> 1);
const lz = ((lx.getFullYear() - 1980) << 9) | ((lx.getMonth() + 1) << 5) | lx.getDate();
const lA = [];
const lB = [];
let lC = 0;
for (const lD of ll) {
const lE = ln.encode(lD.name);
const lF = lt(lD.data);
const lG = lD.data.length;
const lH = new DataView(new ArrayBuffer(30));
lH.setUint32(0, 0x04034b50, true);
lH.setUint16(4, 20, true);
lH.setUint16(6, 0x0800, true);
lH.setUint16(8, 0, true);
lH.setUint16(10, ly, true);
lH.setUint16(12, lz, true);
lH.setUint32(14, lF, true);
lH.setUint32(18, lG, true);
lH.setUint32(22, lG, true);
lH.setUint16(26, lE.length, true);
lH.setUint16(28, 0, true);
lA.push(new Uint8Array(lH.buffer), lE, lD.data);
const lI = new DataView(new ArrayBuffer(46));
lI.setUint32(0, 0x02014b50, true);
lI.setUint16(4, 20, true);
lI.setUint16(6, 20, true);
lI.setUint16(8, 0x0800, true);
lI.setUint16(10, 0, true);
lI.setUint16(12, ly, true);
lI.setUint16(14, lz, true);
lI.setUint32(16, lF, true);
lI.setUint32(20, lG, true);
lI.setUint32(24, lG, true);
lI.setUint16(28, lE.length, true);
lI.setUint16(30, 0, true);
lI.setUint16(32, 0, true);
lI.setUint16(34, 0, true);
lI.setUint16(36, 0, true);
lI.setUint32(38, 0, true);
lI.setUint32(42, lC, true);
lB.push(new Uint8Array(lI.buffer), lE);
lC += 30 + lE.length + lG;
}
const lJ = lB.reduce((lK, lL) => lK + lL.length, 0);
const lM = new DataView(new ArrayBuffer(22));
lM.setUint32(0, 0x06054b50, true);
lM.setUint16(8, ll.length, true);
lM.setUint16(10, ll.length, true);
lM.setUint32(12, lJ, true);
lM.setUint32(16, lC, true);
return new Blob([...lA, ...lB, new Uint8Array(lM.buffer)], { type: "application/zip" });
}
async function bytesOf(lN) {
if (lN instanceof Blob)
return new Uint8Array(await lN.arrayBuffer());
return new Uint8Array(await (await fetch(lN)).arrayBuffer());
}
function extOf(lO, lP) {
const lQ = mimeOf(lO);
if (!lQ)
return lP;
const lR = lQ.split("/")[1] || "bin";
return "." + lR.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lS, lT) {
const lU = [];
let lV = 0;
const lW = new TextEncoder();
const lX = "post_" + String(lT).padStart(4, "0");
if (lS.text)
lU.push(["posts/" + (lS.ls || lX + ".ltext"), lW.encode(await sealText(lS.text))]);
if (lS.photo && !safeMedia(lS.photo, "image"))
lV += 1;
else if (lS.photo)
lU.push(["posts/" + lX + "_picture" + extOf(lS.photo, ".jpg"), await bytesOf(lS.photo)]);
if (lS.video && !safeMedia(lS.video, "video"))
lV += 1;
else if (lS.video)
lU.push(["posts/" + lX + "_video" + extOf(lS.video, ".mp4"), await bytesOf(lS.video)]);
if (lS.audio && !safeMedia(lS.audio, "audio"))
lV += 1;
else if (lS.audio)
lU.push(["posts/" + lX + "_sound" + extOf(lS.audio, ".mp3"), await bytesOf(lS.audio)]);
if (lS.pdf && !safePdf(lS.pdf))
lV += 1;
else if (lS.pdf)
lU.push(["posts/" + lX + "_pdf.pdf", await bytesOf(lS.pdf)]);
return { files: lU, missing: lV };
}
async function backupFiles() {
const lY = [];
const lZ = new TextEncoder();
const l_ = loadEntries();
const l$ = new Set(l_.map((ma) => ma.ls).filter(Boolean));
let mb = 0;
let mc = 0;
for (const md of l_) {
mc += 1;
const me = await postEntriesOf(md, mc);
lY.push(...me.files);
mb += me.missing;
}
for (const mf of ["scripts", "LainArchive", "lm"]) {
let mg = [];
try {
mg = await LainDB.all(mf);
}
catch {
mg = [];
}
for (const [mh, mi] of mg) {
if (mf === "scripts" && l$.has(mh))
continue;
if (mf === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(mh))
continue;
const mj = typeof mi === "string" ? lZ.encode(mi) : await bytesOf(mi.data);
lY.push(["ScriptFiles/" + mf + "/" + mh, mj]);
}
}
return { files: lY, missing: mb };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(mk) {
if (mk.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(mk.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(ml, mm, mn, mo) {
const mp = await crypto.subtle.importKey("raw", new TextEncoder().encode(ml), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: mm, iterations: mn, hash: "SHA-256" }, mp, { name: "AES-GCM", length: 256 }, false, [mo]);
}
async function encryptBackup(mq, mr) {
const mt = new Uint8Array(BACKUP_HEADER);
mt.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(mt.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(mt.subarray(12, 28));
crypto.getRandomValues(mt.subarray(28, 40));
const mu = await deriveBackupKey(mr, mt.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const mv = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: mt.subarray(28, 40), additionalData: mt, tagLength: 128 }, mu, mq));
const mw = new Uint8Array(BACKUP_HEADER + mv.length);
mw.set(mt, 0);
mw.set(mv, BACKUP_HEADER);
return mw;
}
async function decryptBackup(mx, my) {
if (!isEncryptedBackup(mx))
throw new Error(t("notEncryptedBackup"));
const mz = new DataView(mx.buffer, mx.byteOffset, mx.byteLength);
const mA = mz.getUint32(8, false);
if (mA < BACKUP_MIN_ITERATIONS || mA > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const mB = mx.subarray(0, BACKUP_HEADER);
const mC = await deriveBackupKey(my, mx.subarray(12, 28), mA, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: mx.subarray(28, 40), additionalData: mB, tagLength: 128 }, mC, mx.subarray(BACKUP_HEADER)));
}
catch {
const mD = new Error(t("wrongPassword"));
mD.wrongPassword = true;
throw mD;
}
}
function askDialog(mE) {
const mF = document.getElementById("dialogWrap");
const mG = document.getElementById("dialogCheck");
const mH = document.getElementById("dialogCheckRow");
const mI = document.getElementById("dialogPass");
const mJ = document.getElementById("dialogPass2");
const mK = document.getElementById("dialogPassWrap");
const mL = document.getElementById("dialogPass2Wrap");
const mM = [[document.getElementById("dialogEye"), mI], [document.getElementById("dialogEye2"), mJ]];
const mN = document.getElementById("dialogNote");
const mO = document.getElementById("dialogError");
const mP = document.getElementById("dialogOk");
const mQ = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = mE.title;
document.getElementById("dialogText").textContent = mE.text;
document.getElementById("dialogCheckLabel").textContent = mE.checkLabel || "";
mH.hidden = !mE.checkLabel;
mG.checked = !!mE.checkDefault;
mP.textContent = mE.okLabel;
mQ.textContent = t("cancel");
const mR = () => (mE.checkLabel ? mG.checked : true);
const mS = () => {
const mT = mR();
mI.disabled = !mT;
mJ.disabled = !mT;
mK.hidden = !mT;
mL.hidden = !mT || !mE.passTwice;
if (!mT) {
mI.value = "";
mJ.value = "";
}
mN.textContent = mE.checkLabel ? (mT ? mE.noteOn : mE.noteOff) : "";
mO.textContent = "";
};
const mU = () => mM.forEach(([mV, mW]) => { mW.type = "password"; mV.setAttribute("aria-pressed", "false"); mV.setAttribute("aria-label", mV === mM[0][0] ? t("showPassword") : t("showRepeated")); });
mU();
mS();
mO.textContent = mE.error || "";
return new Promise((mX) => {
const mY = () => mS();
const mZ = (m_) => {
const [m$, na] = mM.find(([nb]) => nb === m_.currentTarget);
const nc = na.type === "password";
na.type = nc ? "text" : "password";
m$.setAttribute("aria-pressed", nc ? "true" : "false");
m$.setAttribute("aria-label", (m$ === mM[0][0] ? t(nc ? "hidePassword" : "showPassword") : t(nc ? "hideRepeated" : "showRepeated")));
};
const nd = () => {
if (!mR())
return nh({ password: "", encrypt: false });
if (mI.value.length < mE.minLength) {
mO.textContent = mE.tooShort;
return;
}
if (mE.passTwice && mI.value !== mJ.value) {
mO.textContent = t("passwordsDoNotMatch");
return;
}
nh({ password: mI.value, encrypt: true });
};
const ne = () => nh(null);
const nf = (ng) => {
if (ng.key === "Escape")
ne();
else if (ng.key === "Enter" && ng.target.tagName === "INPUT")
nd();
};
const nh = (ni) => {
mF.hidden = true;
mM.forEach(([nj]) => nj.removeEventListener("click", mZ));
mG.removeEventListener("change", mY);
mP.removeEventListener("click", nd);
mQ.removeEventListener("click", ne);
mF.removeEventListener("keydown", nf);
mI.value = "";
mJ.value = "";
mU();
mX(ni);
};
mM.forEach(([nk]) => nk.addEventListener("click", mZ));
mG.addEventListener("change", mY);
mP.addEventListener("click", nd);
mQ.addEventListener("click", ne);
mF.addEventListener("keydown", nf);
mF.hidden = false;
(mR() && !mK.hidden ? mI : mP).focus();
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
const nm = await askDialog(BACKUP_DIALOG);
if (!nm)
return;
try {
const { files: nn, missing: no } = await backupFiles();
if (nn.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (no)
alert(t(no === 1 ? "missingOne" : "missingMany").replace("{n}", no));
const np = new Date();
const nq = (nr) => String(nr).padStart(2, "0");
const ns = nq(np.getDate()) + nq(np.getMonth() + 1) + np.getFullYear() + nq(np.getHours()) + nq(np.getMinutes()) + nq(np.getSeconds());
const nt = makeZip(nn.map(([nu, nv]) => ({ name: nu, data: nv })));
let nw;
if (nm.encrypt) {
const nx = await encryptBackup(new Uint8Array(await nt.arrayBuffer()), nm.password);
nw = new File([nx], "lainBackup_" + ns + ".enc", { type: "application/octet-stream" });
}
else {
nw = new File([nt], "lainBackup_" + ns + ".zip", { type: "application/zip" });
}
await shareOrDownload(nw);
}
catch (ny) {
alert(t("backupFailed") + (ny && ny.message ? ny.message : ny));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(nz) {
const nA = new DataView(nz.buffer, nz.byteOffset, nz.byteLength);
const nB = 1024 * 1024 * 1024;
let nC = nB;
let nD = -1;
for (let nE = nz.length - 22; nE >= Math.max(0, nz.length - 22 - 65557); nE--) {
if (nA.getUint32(nE, true) === 0x06054b50) {
nD = nE;
break;
}
}
if (nD < 0)
throw new Error(t("notBackupZip"));
const nF = nA.getUint16(nD + 10, true);
let nG = nA.getUint32(nD + 16, true);
const nH = new TextDecoder();
const nI = new Map();
const nJ = (nK, nL) => { if (nK < 0 || nK + nL > nz.length)
throw new Error(t("zipDamaged")); };
for (let nM = 0; nM < nF; nM++) {
nJ(nG, 46);
if (nA.getUint32(nG, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nN = nA.getUint16(nG + 10, true);
const nO = nA.getUint32(nG + 20, true);
const nP = nA.getUint32(nG + 24, true);
if (nP > nC)
throw new Error(t("backupTooLarge"));
const nQ = nA.getUint16(nG + 28, true);
const nR = nA.getUint16(nG + 30, true);
const nS = nA.getUint16(nG + 32, true);
const nT = nA.getUint32(nG + 42, true);
nJ(nG + 46, nQ);
const nU = nH.decode(nz.subarray(nG + 46, nG + 46 + nQ));
nG += 46 + nQ + nR + nS;
nJ(nT, 30);
if (nA.getUint32(nT, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nV = nT + 30 + nA.getUint16(nT + 26, true) + nA.getUint16(nT + 28, true);
nJ(nV, nO);
const nW = nz.subarray(nV, nV + nO);
if (nN === 0) {
nC -= nW.length;
nI.set(nU, nW);
}
else if (nN === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nX = new Blob([nW]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nY = [];
let nZ = 0;
for (;;) {
const { done: n_, value: n$ } = await nX.read();
if (n_)
break;
nZ += n$.length;
if (nZ > nP || nZ > nC)
throw new Error(t("zipDamagedLarge"));
nY.push(n$);
}
nC -= nZ;
const oa = new Uint8Array(nZ);
let ob = 0;
for (const oc of nY) {
oa.set(oc, ob);
ob += oc.length;
}
nI.set(nU, oa);
}
else
throw new Error(t("compressionUnsupported"));
}
return nI;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(od) {
const oe = od.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((of) => signatureMatches(oe, of)) || null;
}
function backupMime(og) {
const oh = og.slice(og.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[oh] || "application/octet-stream";
}
function bytesToDataUrl(oi, oj) {
return new Promise((ol, om) => {
const oo = new FileReader();
oo.onload = () => ol(oo.result);
oo.onerror = () => om(oo.error);
oo.readAsDataURL(new Blob([oi], { type: oj }));
});
}
async function restoreBackup(op) {
try {
let oq = new Uint8Array(await op.arrayBuffer());
if (isEncryptedBackup(oq)) {
const or = new DataView(oq.buffer, oq.byteOffset, oq.byteLength).getUint32(8, false);
if (or < BACKUP_MIN_ITERATIONS || or > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let os = "";
for (;;) {
const ot = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: os });
if (!ot)
return;
try {
oq = await decryptBackup(oq, ot.password);
break;
}
catch (ou) {
if (!ou.wrongPassword)
throw ou;
os = ou.message;
}
}
}
const ov = await readZip(oq);
const ow = loadEntries();
const ox = new Set(ow.map((oy) => oy.ls).filter(Boolean));
const oz = new TextDecoder();
const oA = [];
const oB = [];
const oC = new Map();
const oD = [];
let oE = 0;
const oF = (oG) => {
if (!oC.has(oG))
oC.set(oG, { id: oG, text: "", media: {} });
return oC.get(oG);
};
for (const [oH, oI] of ov) {
let oJ;
if (oH.includes("..") || oH.startsWith("/")) {
oE += 1;
continue;
}
if ((oJ = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(oH))) {
const oK = oJ[1], oL = oJ[2];
const oM = new Date(+oK.slice(4), +oK.slice(2, 4) - 1, +oK.slice(0, 2), +oL.slice(0, 2), +oL.slice(2, 4), +oL.slice(4, 6));
const oN = oz.decode(oI);
const oO = await openText(oN);
const oP = oH.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(oO);
if (ox.has(oP))
continue;
oA.push([oP, oN]);
oB.push({ time: now(oM), text: oO, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oP });
}
else if ((oJ = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(oH))) {
oF(oJ[1]).text = oz.decode(oI);
}
else if ((oJ = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(oH))) {
oF(oJ[1]).media[oJ[2]] = { bytes: oI, name: oH.slice(oH.lastIndexOf("/") + 1) };
}
else if ((oJ = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(oH))) {
oD.push([oJ[2], oJ[1], oI]);
}
else {
oE += 1;
}
}
const oQ = [];
for (const oR of [...oC.keys()].sort()) {
const oS = oC.get(oR);
const oT = { time: now(), text: await openText(oS.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oU = oS.media;
if (oU.picture)
oT.photo = await bytesToDataUrl(oU.picture.bytes, backupMime(oU.picture.name));
if (oU.video)
oT.video = await bytesToDataUrl(oU.video.bytes, backupMime(oU.video.name));
if (oU.sound) {
oT.audio = await bytesToDataUrl(oU.sound.bytes, backupMime(oU.sound.name));
oT.audioName = oU.sound.name;
}
if (oU.pdf) {
oT.pdf = await bytesToDataUrl(oU.pdf.bytes, "application/pdf");
oT.pdfName = "PDF from backup";
}
oQ.push(oT);
}
let oV = 0;
for (const [oW, oX] of oA) {
await LainDB.put(oW, oX, "scripts");
oV += 1;
}
for (const [oY, oZ, o_] of oD) {
let o$ = oY;
if (oZ !== "lm")
o$ = oY.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oZ === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oY))
continue;
const pa = sniffMime(o_) || backupMime(oY);
const pb = mediaEndingOf(pa);
if (!pb)
continue;
o$ = oY.slice(0, oY.lastIndexOf(".")) + pb;
}
const pc = await LainDB.get(o$, oZ).catch(() => undefined);
if (pc !== undefined)
continue;
if (oZ === "lm") {
const pd = sniffMime(o_) || backupMime(oY);
await LainDB.put(o$, { mime: pd, data: new Blob([o_], { type: pd }) }, "lm");
}
else
await LainDB.put(o$, oz.decode(o_), oZ);
oV += 1;
}
const pe = [...oB, ...oQ];
if (pe.length > 0) {
if (!saveEntries(ow.concat(pe), () => renderList()))
return;
renderList();
}
const pf = [];
pf.push(t(pe.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", pe.length));
pf.push(t(oV === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oV));
if (oE)
pf.push(t(oE === 1 ? "skippedOne" : "skippedMany").replace("{n}", oE));
alert(pf.join(", ") + ".");
}
catch (pg) {
alert(t("restoreFailed") + (pg && pg.message ? pg.message : pg));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const ph = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (ph)
restoreBackup(ph);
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
function mediaValue(pi, pj) {
return { mime: mimeOf(pi) || pj, data: pi };
}
const lmAddresses = new Map();
function lmAddress(pk, pl) {
if (!lmAddresses.has(pk)) {
const pm = URL.createObjectURL(pl);
lmAddresses.set(pk, pm);
mediaInfo.set(pm, { key: pk, mime: pl.type, blob: pl });
}
return lmAddresses.get(pk);
}
function codeBlocksOf(pn) {
const po = String(pn || "").split("\n");
const pp = [];
for (let pq = 0; pq < po.length; pq++) {
if (po[pq].trim() !== "{{")
continue;
const pr = po.findIndex((ps, pu) => pu > pq && ps.trim() === "}}");
if (pr > pq) {
pp.push(po.slice(pq + 1, pr).join("\n"));
pq = pr;
}
}
return pp;
}
async function backupEntryOf(pv, pw, py) {
const pz = SCRIPT_GROUPS[pv];
const pA = new TextEncoder();
if (pw.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pw, pA.encode(await sealText(String(py)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pw))
return ["ScriptFiles/lm/" + pw, await bytesOf(py.data)];
const pB = await LainDB.get(pw, pz.store).catch(() => undefined);
if (pB === undefined || pB === null)
return null;
if (typeof pB === "string") {
const pC = pz.store === "scripts" && loadEntries().some((pD) => pD.ls === pw);
return [(pC ? "posts/" : "ScriptFiles/" + pz.store + "/") + pw, pA.encode(pB)];
}
return ["ScriptFiles/" + pz.store + "/" + pw, await bytesOf(pB.data)];
}
async function groupRows(pE) {
const pF = SCRIPT_GROUPS[pE];
let pG = [];
try {
pG = await LainDB.all(pF.store);
}
catch {
pG = [];
}
if (pF.ending)
pG = pG.filter(([pH]) => pH.endsWith(pF.ending));
const pI = new Set(loadEntries().filter((pJ) => pJ.ls && capsuleLocked(pJ.text)).map((pK) => pK.ls));
pG = pG.filter(([pL]) => !pI.has(pL));
pG = await Promise.all(pG.map(async ([pM, pN]) => [pM, typeof pN === "string" ? await openText(pN) : pN]));
pG = pG.map(([pO, pP]) => [pO, pP && pP.data instanceof Blob ? { mime: pP.mime, data: lmAddress(pO, pP.data) } : pP]);
pG.sort((pQ, pR) => (lsSortKey(pQ[0]) < lsSortKey(pR[0]) ? 1 : -1));
const pS = pF.fromPosts;
if (!pS)
return pG;
const pT = [];
for (const pU of loadEntries().reverse()) {
if (capsuleLocked(pU.text))
continue;
const pV = pU.time || "";
if (pS === "code") {
codeBlocksOf(pU.text).forEach((pW) => pT.push(["Code in post " + pV + ".lcode", pW]));
continue;
}
if (pS === "picture" && safeMedia(pU.photo, "image"))
pT.push(["Picture in post " + pV + ".lpic", mediaValue(pU.photo, "image/jpeg")]);
if (pS === "video" && safeMedia(pU.video, "video"))
pT.push(["Video in post " + pV + ".lvideo", Object.assign(mediaValue(pU.video, "video/mp4"), { thumb: pU.videoThumb || null })]);
if (pS === "pdf" && safePdf(pU.pdf))
pT.push(["PDF in post " + pV + ".lpdf", mediaValue(pU.pdf, "application/pdf")]);
if (pS === "music" && safeMedia(pU.audio, "audio"))
pT.push(["Music in post " + pV + ".lmusic", Object.assign(mediaValue(pU.audio, "audio/mpeg"), { thumb: pU.audioCover || null })]);
}
return [...pT, ...pG];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pX, pY) => {
pX.forEach((pZ) => {
if (!pZ.isIntersecting)
return;
pY.unobserve(pZ.target);
pZ.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(p_, p$) {
return new Promise((qa, qb) => {
const qc = new Image();
qc.onload = () => {
const qd = Math.min(1, p$ / Math.max(qc.width, qc.height));
const qe = document.createElement("canvas");
qe.width = Math.max(1, Math.round(qc.width * qd));
qe.height = Math.max(1, Math.round(qc.height * qd));
qe.getContext("2d").drawImage(qc, 0, 0, qe.width, qe.height);
qa(qe.toDataURL("image/jpeg", 0.8));
};
qc.onerror = () => qb(new Error("no picture"));
qc.src = p_;
});
}
function thumbOf(qf) {
if (!thumbCache.has(qf.data)) {
const qg = String(qf.mime || "");
let qh;
if (qg.startsWith("image/"))
qh = Promise.resolve(qf.data);
else if (qg.startsWith("video/"))
qh = qf.thumb ? Promise.resolve(qf.thumb) : posterFor(qf.data).catch(() => videoPlaceholder());
else if (qg.startsWith("audio/"))
qh = qf.thumb ? Promise.resolve(qf.thumb) : audioPlaceholder();
else
qh = lainPdfCache.has(qf.data) ? Promise.resolve(lainPdfCache.get(qf.data)) : renderFirstPage(qf.data).then((qi) => { lainPdfCache.set(qf.data, qi); return qi; });
const qj = qh.then((qk) => scaleTo(qk, 120));
qj.catch(() => thumbCache.delete(qf.data));
thumbCache.set(qf.data, qj);
}
return thumbCache.get(qf.data);
}
function makeThumb(ql) {
const qm = document.createElement("div");
qm.className = "scriptThumb";
qm.setAttribute("aria-hidden", "true");
const qn = String(ql.mime || "").startsWith("video/") ? t("kindVideo") : String(ql.mime || "").startsWith("image/") ? t("kindPicture") : String(ql.mime || "").startsWith("audio/") ? t("music") : "PDF";
qm.__run = () => {
thumbOf(ql).then((qo) => {
const qp = document.createElement("img");
qp.alt = "";
qp.src = qo;
qm.replaceChildren(qp);
}).catch(() => { qm.textContent = qn; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(qm);
else
qm.__run();
return qm;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(qq) {
let qs = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(qq);
if (qs)
return { d: +qs[1], m: +qs[2], y: +qs[3] };
qs = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(qq);
if (qs)
return { d: +qs[1], m: MONTHS.indexOf(qs[2]) + 1, y: +qs[3] };
return null;
}
function previewOf(qt, qu) {
if (typeof qu === "object") {
const qv = String(qu.mime || "");
return qv.startsWith("video/") ? t("kindVideo") : qv.startsWith("image/") ? t("kindPicture") : qv.startsWith("audio/") ? t("music") : "PDF";
}
const qw = String(qu).split("\n").map((qx) => qx.trim()).filter((qy) => qy && qy !== "{{" && qy !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qz = qw || "(empty)";
return qt.endsWith(".lcode") ? t("codeColon") + qz : qz;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
document.getElementById("scriptsSend").hidden = scriptsGroup === null;
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qA of Object.keys(SCRIPT_GROUPS)) {
const qB = (await groupRows(qA)).length;
const qC = document.createElement("button");
qC.type = "button";
qC.className = "scriptGroup";
qC.textContent = SCRIPT_GROUPS[qA].title + " (" + qB + ")";
qC.addEventListener("click", () => { scriptsGroup = qA; fillScripts(); });
scriptsList.appendChild(qC);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qD = await groupRows(scriptsGroup);
if (qD.length === 0) {
const qE = document.createElement("div");
qE.className = "scriptsEmpty";
qE.textContent = t("noFilesHere");
scriptsList.appendChild(qE);
}
let qF = null;
let qG = null;
for (const [qH, qI] of qD) {
const qJ = dayOf(qH);
if (qJ) {
if (qJ.y !== qF) {
const qK = document.createElement("div");
qK.className = "yearMark";
qK.textContent = String(qJ.y);
scriptsList.appendChild(qK);
qF = qJ.y;
qG = null;
}
const qL = qJ.y * 10000 + qJ.m * 100 + qJ.d;
if (qL !== qG) {
const qM = document.createElement("div");
qM.className = "dayMark";
qM.textContent = dayOnScreen(qJ.y, qJ.m, qJ.d);
scriptsList.appendChild(qM);
qG = qL;
}
}
const qN = typeof qI === "object";
const qO = document.createElement("div");
qO.className = qN ? "scriptRow mediaRow" : "scriptRow";
const qP = document.createElement("div");
qP.className = "scriptMain";
qP.addEventListener("click", () => {
if (qN)
openMediaFile(qH, qI);
else
openScriptFile(qH, qI);
});
const qQ = document.createElement("div");
qQ.className = "scriptPreview";
qQ.textContent = previewOf(qH, qI);
const qR = document.createElement("span");
qR.className = "scriptName";
qR.textContent = qH;
qP.append(qQ, qR);
const qS = document.createElement("span");
qS.className = "md-codeTools";
const qT = document.createElement("button");
qT.type = "button";
qT.setAttribute("aria-label", t("downloadWord") + qH);
qT.innerHTML = CODE_ICON_DOWNLOAD;
qT.addEventListener("click", async () => {
if (qN) {
const qU = await (await fetch(qI.data)).blob();
shareOrDownload(new File([qU], qH, { type: qI.mime }));
}
else {
shareOrDownload(new File([qI], qH, { type: "text/plain" }));
}
});
qS.appendChild(qT);
if (qN)
qO.append(makeThumb(qI));
qO.append(qP, qS);
scriptsList.appendChild(qO);
}
}
function openScriptFile(qV, qW) {
const qX = document.createElement("div");
qX.className = "text";
const qY = document.createElement("div");
qY.className = "scriptFileTitle";
qY.textContent = qV;
qX.appendChild(qY);
if (qV.endsWith(".lcode")) {
const qZ = document.createElement("code");
qZ.textContent = String(qW);
const q_ = document.createElement("pre");
q_.className = "md-code language-arm";
q_.appendChild(qZ);
qX.appendChild(codeBox(q_, qZ));
}
else {
renderLainScript(qX, String(qW));
}
openFullPanel(qX);
}
function openMediaFile(q$, ra) {
const rb = document.createElement("div");
rb.className = "text";
const rc = document.createElement("div");
rc.className = "scriptFileTitle";
rc.textContent = q$;
rb.appendChild(rc);
const rd = safeMedia(ra.data, "image");
const rf = safeMedia(ra.data, "video");
const rg = safeMedia(ra.data, "audio");
const rh = safePdf(ra.data);
if (ra.mime.startsWith("video/") && rf) {
const ri = document.createElement("video");
ri.className = "codeFullMedia";
ri.controls = true;
ri.playsInline = true;
ri.src = videoSrc(rf);
rb.appendChild(ri);
}
else if (ra.mime.startsWith("image/") && rd) {
const rj = document.createElement("img");
rj.className = "codeFullMedia";
rj.alt = q$;
rj.src = rd;
rb.appendChild(rj);
}
else if (ra.mime.startsWith("audio/") && rg) {
const rk = document.createElement("audio");
rk.controls = true;
rk.src = videoSrc(rg);
rb.appendChild(rk);
}
else if (ra.mime === "application/pdf" && rh) {
const rl = document.createElement("iframe");
rl.className = "scriptPdf";
rl.title = q$;
rl.src = rh;
rb.appendChild(rl);
}
else {
const rm = document.createElement("p");
rm.textContent = t("fileNotShown");
rb.appendChild(rm);
}
openFullPanel(rb);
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
const rn = txtInput.files[0];
txtInput.value = "";
if (!rn)
return;
scriptsMsg.textContent = "";
const ro = fileKind(rn);
if (!ro) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rn.size > ro.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(ro.max / (1024 * 1024) * 10) / 10);
return;
}
if (ro.text) {
const rp = new Uint8Array(await rn.slice(0, 8192).arrayBuffer());
if (rp.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rn.slice(0, 16).arrayBuffer()), ro.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", ro.mime);
return;
}
try {
const rq = lsNameNow(ro.ext);
if (!ro.text) {
await LainDB.put(rq, { mime: ro.mime, data: new Blob([rn], { type: ro.mime }) }, "lm");
}
else {
await LainDB.put(rq, await rn.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rr) => {
rr.stopPropagation();
const rs = plusMenu.hidden;
plusMenu.hidden = !rs;
plusBtn.setAttribute("aria-expanded", String(rs));
closeSettings();
});
plusMenu.addEventListener("click", (rt) => {
if (rt.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (ru) => {
if (!plusMenu.contains(ru.target) && ru.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rv = document.getElementById("capsuleWrap");
const rw = document.getElementById("capsuleDate");
const rx = document.getElementById("capsuleTime");
const ry = document.getElementById("capsuleError");
const rz = document.getElementById("capsuleOk");
const rA = document.getElementById("capsuleRemove");
const rB = document.getElementById("capsuleCancel");
const rC = capsuleOf(messageBox.value);
rw.value = (rC ? rC.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rx.value = rC && rC.hasTime ? rC.opens.toTimeString().slice(0, 5) : "00:00";
rA.hidden = !rC;
ry.textContent = "";
const rD = () => {
rv.hidden = true;
rz.removeEventListener("click", rE);
rA.removeEventListener("click", rH);
rB.removeEventListener("click", rD);
};
const rE = () => {
const rF = visibleText(messageBox.value);
if (!rF.trim()) {
ry.textContent = t("writeThenTime");
return;
}
const rG = new Date(rw.value + "T" + (rx.value || "00:00"));
if (!rw.value || isNaN(rG.getTime())) {
ry.textContent = t("chooseDate");
return;
}
if (rG.getTime() <= Date.now()) {
ry.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rw.value + (rx.value ? " " + rx.value : "") + "]\n" + rF;
messageBox.dispatchEvent(new Event("input"));
rD();
};
const rH = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rD();
};
rz.addEventListener("click", rE);
rA.addEventListener("click", rH);
rB.addEventListener("click", rD);
rv.hidden = false;
rw.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(rI) {
const rJ = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(rI || "");
if (!rJ)
return null;
const rK = MONTH_NAMES.findIndex((rL) => rL.slice(0, 3) === rJ[2].slice(0, 3));
return rK < 0 ? null : { year: +rJ[3], month: rK };
}
function bookEl(rM, rN, rO) {
const rP = document.createElement(rM);
if (rN)
rP.className = rN;
if (rO !== undefined)
rP.textContent = rO;
return rP;
}
async function printMonthlyBook(rQ) {
const [rR, rS] = rQ.split("-").map(Number);
const rT = loadEntries().filter((rU) => {
const rV = monthOfTime(rU.time);
return rV && rV.year === rR && rV.month === rS - 1 && !capsuleLocked(rU.text);
});
const rW = document.getElementById("bookError");
if (!rT.length) {
rW.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rS - 1)).replace("{y}", rR);
return false;
}
const rX = document.getElementById("bookView");
rX.textContent = "";
const rY = bookEl("div", "bookCover");
rY.appendChild(bookEl("h1", "", "Wired"));
rY.appendChild(bookEl("h2", "", monthOnScreen(rS - 1) + " " + rR));
rY.appendChild(bookEl("p", "", rT.length + (rT.length === 1 ? t("postOne") : t("postMany"))));
rX.appendChild(rY);
const rZ = [];
for (const r_ of rT) {
const r$ = bookEl("div", "bookPost");
r$.appendChild(bookEl("div", "bookDate", timeOnScreen(r_.time)));
const sa = visibleText(r_.text);
if (sa)
r$.appendChild(bookEl("div", "bookText", sa));
const sb = safeMedia(r_.photo, "image");
if (sb) {
const sc = document.createElement("img");
sc.src = sb;
sc.alt = t("photoFromPost");
rZ.push(sc);
r$.appendChild(sc);
}
const sd = [];
if (safeMedia(r_.video, "video"))
sd.push(t("videoNotPrinted"));
if (safeMedia(r_.audio, "audio"))
sd.push(t("musicNotPrinted"));
if (safePdf(r_.pdf))
sd.push(t("pdfNotPrinted"));
if (sd.length)
r$.appendChild(bookEl("div", "bookNote", sd.join(" \u00B7 ")));
rX.appendChild(r$);
}
await Promise.all(rZ.map((se) => (se.decode ? se.decode().catch(() => { }) : Promise.resolve())));
const sf = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rX.textContent = "";
window.removeEventListener("afterprint", sf);
};
window.addEventListener("afterprint", sf);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const sg = document.getElementById("bookWrap");
const sh = document.getElementById("bookMonth");
const si = document.getElementById("bookError");
const sj = document.getElementById("bookOk");
const sk = document.getElementById("bookCancel");
const sl = new Date();
sh.value = sl.getFullYear() + "-" + String(sl.getMonth() + 1).padStart(2, "0");
si.textContent = "";
sg.hidden = false;
const sm = () => {
sg.hidden = true;
sj.removeEventListener("click", sn);
sk.removeEventListener("click", sm);
};
const sn = async () => {
if (!sh.value) {
si.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(sh.value))
sm();
};
sj.addEventListener("click", sn);
sk.addEventListener("click", sm);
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
function durationText(so) {
const sp = Math.max(0, Math.round(so));
if (sp < 60)
return t("lessThanMinute");
const sq = Math.floor(sp / 3600);
const sr = Math.round((sp % 3600) / 60);
const ss = (st, su, sv) => (st === 1 ? t(su) : t(sv)).replace("{n}", st);
if (sq === 0)
return ss(sr, "aboutMinuteOne", "aboutMinuteMany");
const sw = sr === 60 ? [sq + 1, 0] : [sq, sr];
return ss(sw[0], "aboutHourOne", "aboutHourMany") + (sw[1] ? " " + ss(sw[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sx, sy) {
const sz = makeZip(sy.map(([sA, sB]) => ({ name: sA, data: sB })));
const sC = await encryptBackup(new Uint8Array(await sz.arrayBuffer()), sx);
const sD = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sE) => "0123456789abcdefghijklmnopqrstuvwxyz"[sE % 36]).join("");
return { bytes: sC, session: sD };
}
function buildCodes(sF, sG) {
const { bytes: sH, session: sI } = sF;
const sJ = Math.max(1, Math.ceil(sH.length / TRANSFER_CHUNK));
const sK = [];
for (let sL = 0; sL < sJ; sL++) {
const sM = sG === null
? "WIRED2|" + sI + "|" + (sL + 1) + "|" + sJ + "|"
: "WIRED3|" + sI + "|" + (sL + 1) + "|" + sJ + "|" + sG + "|";
const sN = new TextEncoder().encode(sM);
const sO = sH.subarray(sL * TRANSFER_CHUNK, (sL + 1) * TRANSFER_CHUNK);
const sP = new Uint8Array(sN.length + sO.length);
sP.set(sN, 0);
sP.set(sO, sN.length);
sK.push(sP);
}
let sQ = 0;
for (const sR of sK)
sQ = Math.max(sQ, makeQr(sR).getModuleCount());
sK.typeNumber = (sQ - 17) / 4;
return sK;
}
function clockText(sS) {
const sT = Math.max(0, Math.round(sS));
const sU = Math.floor(sT / 60);
const sV = sT % 60;
if (sU === 0)
return t("secOnly").replace("{s}", sV);
return t("minSec").replace("{m}", sU).replace("{s}", sV);
}
function makeQr(sW, sX = 0) {
let sY = "";
for (const sZ of sW)
sY += String.fromCharCode(sZ);
const s_ = qrcode(sX, "L");
s_.addData(sY, "Byte");
s_.make();
return s_;
}
function codeImage(s$, ta) {
return makeQr(s$, ta).createDataURL(6, 4);
}
function codePixels(tb, tc, td) {
const te = tb.getModuleCount();
const tf = new Uint8Array(td * td);
const tg = Math.floor((td - te * tc) / 2);
for (let th = 0; th < te; th++) {
for (let ti = 0; ti < te; ti++) {
if (!tb.isDark(th, ti))
continue;
for (let tj = 0; tj < tc; tj++) {
const tk = (tg + th * tc + tj) * td + tg + ti * tc;
tf.fill(1, tk, tk + tc);
}
}
}
return tf;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((tl) => new Promise((tm, tn) => {
const tp = document.createElement("script");
tp.src = tl;
tp.onload = tm;
tp.onerror = () => tn(new Error("Could not load " + tl));
document.head.appendChild(tp);
}))).catch((tq) => { qrLibsReady = null; throw tq; });
}
return qrLibsReady;
}
async function openSendDevice(tr) {
const ts = typeof tr === "function" ? tr : null;
closeSettings();
const tt = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!tt)
return;
let tu;
let tv;
try {
await loadQrLibs();
const tw = ts ? await ts() : (await backupFiles()).files;
if (tw.length === 0) {
alert(t("noFilesBackup"));
return;
}
tu = await sealBackup(tt.password, tw);
tv = buildCodes(tu, null);
}
catch (ty) {
alert(t("couldNotMakeCodes") + (ty && ty.message ? ty.message : ty));
return;
}
if (tv.length > 400 && !confirm(t("confirmTransfer").replace("{n}", tv.length).replace("{t}", durationText(tv.length / TRANSFER_START_FPS))))
return;
const tz = document.getElementById("transferView");
const tA = document.getElementById("transferImg");
const tB = document.getElementById("transferCount");
const tC = document.getElementById("transferTestInfo");
const tD = document.getElementById("transferPlay");
const tE = document.getElementById("transferTest");
const tF = document.getElementById("transferGif");
const tG = document.getElementById("transferVideo");
const tH = document.getElementById("transferFps");
const tI = document.getElementById("transferFpsValue");
const tJ = document.getElementById("transferEstimate");
const tK = tv.reduce((tL, tM) => tL + tM.length, 0) / tv.length / 1000;
let tN = TRANSFER_START_FPS;
let tO = 0;
let tP = null;
let tQ = -1;
let tR = tv;
let tS = new Map();
const tT = (tU) => {
if (!tS.has(tU))
tS.set(tU, codeImage(tR[tU], tR.typeNumber));
return tS.get(tU);
};
const tV = () => {
tB.textContent = t("frameLine").replace("{i}", tO + 1).replace("{n}", tR.length).replace("{kb}", (tN * tK).toFixed(1)).replace("{t}", clockText(tR.length / tN));
tI.textContent = tN + " fps";
tJ.textContent = t(tv.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(tv.length / tN)).replace("{n}", tv.length);
if (tQ >= 0)
tC.textContent = t("testStep").replace("{k}", tQ + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tN);
};
const tW = (tX) => {
if (tX >= tR.length && tQ >= 0) {
ua();
return;
}
tO = (tX + tR.length) % tR.length;
tA.src = tT(tO);
if (tO === tR.length - 1) {
tF.hidden = false;
tG.hidden = ul().length === 0;
}
tV();
};
const tY = (tZ) => {
tD.innerHTML = tZ ? ICON_PAUSE : ICON_PLAY;
tD.setAttribute("aria-label", t(tZ ? "pause" : "play"));
};
const t_ = () => {
clearInterval(tP);
tP = setInterval(() => tW(tO + 1), 1000 / tN);
tY(true);
};
const t$ = () => {
clearInterval(tP);
tP = null;
tY(false);
};
const ua = () => {
tQ++;
if (tQ >= TEST_SPEEDS.length) {
ub(true);
return;
}
tN = TEST_SPEEDS[tQ];
tH.value = tN;
tR = buildCodes(tu, tN);
tS = new Map();
tW(0);
t_();
};
const ub = (uc) => {
tQ = -1;
tR = tv;
tS = new Map();
tN = TRANSFER_START_FPS;
tH.value = tN;
t$();
tE.textContent = t("speedTest");
tW(0);
tC.hidden = !uc;
tC.textContent = uc ? t("testDone") : "";
};
const ud = () => {
tC.hidden = false;
tE.textContent = t("stopTest");
tQ = -1;
ua();
};
const ue = () => {
t$();
tQ = -1;
tz.hidden = true;
tA.removeAttribute("src");
tF.hidden = true;
tG.hidden = true;
tC.hidden = true;
tE.textContent = t("speedTest");
};
const uf = async () => {
tF.disabled = true;
tF.textContent = t("preparingGif");
try {
await loadQrLibs();
const ug = (makeQr(tv[0], tv.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const uh = await encodeGif(ug, ug, tv.length, Math.max(2, Math.round(100 / tN)), (ui) => codePixels(makeQr(tv[ui], tv.typeNumber), TRANSFER_GIF_SCALE, ug));
uL(uh, "wired-" + tu.session + ".gif");
}
catch (uj) {
alert(t("couldNotMakeGif") + (uj && uj.message ? uj.message : uj));
}
finally {
tF.disabled = false;
tF.textContent = t("downloadGif");
}
};
const uk = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function ul() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return uk.filter((um) => MediaRecorder.isTypeSupported(um));
}
const un = async () => {
const uo = ul();
if (uo.length === 0) {
alert(t("videoUnsupported"));
return;
}
tG.disabled = true;
tG.textContent = t("preparingVideo");
try {
await loadQrLibs();
const up = (makeQr(tv[0], tv.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const uq = document.createElement("canvas");
uq.width = up;
uq.height = up;
const ur = uq.getContext("2d");
const us = ur.createImageData(up, up);
let ut = null;
let uu = null;
for (const uv of uo) {
try {
ut = new MediaRecorder(uq.captureStream(tN), { mimeType: uv, videoBitsPerSecond: 8000000 });
uu = uv;
break;
}
catch { }
}
if (!ut)
throw new Error(t("videoUnsupported"));
const uw = [];
ut.ondataavailable = (ux) => { if (ux.data && ux.data.size)
uw.push(ux.data); };
const uy = new Promise((uz) => { ut.onstop = uz; });
ut.start();
const uA = 1000 / tN;
const uB = performance.now();
for (let uC = 0; uC < tv.length; uC++) {
await new Promise((uD) => setTimeout(uD, Math.max(0, uB + uC * uA - performance.now())));
const uE = codePixels(makeQr(tv[uC], tv.typeNumber), TRANSFER_VIDEO_SCALE, up);
const uF = us.data;
for (let uG = 0; uG < uE.length; uG++) {
const uH = uE[uG] ? 0 : 255;
uF[uG * 4] = uH;
uF[uG * 4 + 1] = uH;
uF[uG * 4 + 2] = uH;
uF[uG * 4 + 3] = 255;
}
ur.putImageData(us, 0, 0);
}
await new Promise((uI) => setTimeout(uI, uA));
ut.stop();
await uy;
const uJ = uu.startsWith("video/mp4") ? "mp4" : "webm";
uL(new Blob(uw, { type: uu.split(";")[0] }), "wired-" + tu.session + "." + uJ);
}
catch (uK) {
alert(t("couldNotMakeVideo") + (uK && uK.message ? uK.message : uK));
}
finally {
tG.disabled = false;
tG.textContent = t("downloadVideo");
}
};
const uL = (uM, uN) => {
const uO = URL.createObjectURL(uM);
const uP = document.createElement("a");
uP.href = uO;
uP.download = uN;
document.body.appendChild(uP);
uP.click();
uP.remove();
setTimeout(() => URL.revokeObjectURL(uO), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tW(tO - 1);
document.getElementById("transferNext").onclick = () => tW(tO + 1);
tD.onclick = () => (tP ? t$() : t_());
tE.onclick = () => (tQ >= 0 ? ub(false) : ud());
tH.oninput = () => {
if (tQ >= 0) {
tH.value = tN;
return;
}
tN = Number(tH.value);
tV();
if (tP)
t_();
};
tF.onclick = uf;
tG.onclick = un;
document.getElementById("transferClose").onclick = ue;
tz.hidden = false;
tF.hidden = true;
tG.hidden = true;
tC.hidden = true;
tH.min = TRANSFER_MIN_FPS;
tH.max = TRANSFER_MAX_FPS;
tH.value = TRANSFER_START_FPS;
tW(0);
t_();
}
async function openReceiveDevice() {
closeSettings();
const uQ = document.getElementById("receiveView");
const uR = document.getElementById("receiveVideo");
const uS = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uT) {
alert(t("cannotUseCamera"));
return;
}
let uU;
try {
uU = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uV = document.createElement("canvas");
const uW = uV.getContext("2d", { willReadFrequently: true });
const uX = new Map();
let uY = 0;
let uZ = null;
let u_ = 0;
let u$ = true;
const va = () => {
u$ = false;
uU.getTracks().forEach((vb) => vb.stop());
uR.srcObject = null;
uQ.hidden = true;
};
document.getElementById("receiveClose").onclick = va;
const vc = async () => {
va();
let vd;
try {
const ve = [...uX.keys()].sort((vf, vg) => vf - vg).map((vh) => uX.get(vh));
vd = new Uint8Array(ve.reduce((vi, vj) => vi + vj.length, 0));
let vk = 0;
for (const vl of ve) {
vd.set(vl, vk);
vk += vl.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([vd], "transfer.enc", { type: "application/octet-stream" }));
};
const vm = [];
let vn = null;
const vo = () => {
const vp = document.getElementById("receivePasses");
vp.replaceChildren();
for (const vq of vm) {
if (!vq.ended || vq.firstIndex !== 1)
continue;
const vr = Math.max(0.001, (vq.last - vq.first) / 1000);
const vs = vq.seen.size > 1 ? (vq.seen.size - 1) / vr : 0;
const vt = document.createElement("li");
vt.textContent = t("passStats")
.replace("{f}", vq.fps ? vq.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vq.seen.size)
.replace("{n}", u_)
.replace("{m}", u_ - vq.seen.size)
.replace("{s}", vs.toFixed(1));
vp.appendChild(vt);
}
};
const vu = (vw, vx) => {
const vy = Date.now();
if (!vn || vw < vn.lastIndex) {
if (vn)
vn.ended = true;
vn = { fps: vx, seen: new Set(), first: vy, last: vy, lastIndex: 0, firstIndex: vw, ended: false };
vm.push(vn);
vo();
}
if (vx !== null)
vn.fps = vx;
if (vn.seen.has(vw))
return;
vn.seen.add(vw);
vn.lastIndex = vw;
vn.last = vy;
};
const vz = () => {
if (!vn || vn.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", vm.length)
.replace("{r}", vn.seen.size)
.replace("{n}", u_)
.replace("{m}", vn.lastIndex - vn.seen.size);
};
const vA = (vB) => {
const vC = Uint8Array.from(vB);
const vD = new TextDecoder().decode(vC.subarray(0, 48));
const vE = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vD);
const vF = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vD);
const vG = vE || vF;
if (!vG)
return;
const vH = vF ? +vG[4] : null;
const vI = +vG[2];
const vJ = +vG[3];
if (uZ === null) {
uZ = vG[1];
u_ = vJ;
}
else if (vG[1] !== uZ) {
uS.textContent = t("anotherSet");
return;
}
if (vJ !== u_ || vI < 1 || vI > u_)
return;
vu(vI, vH);
vz();
if (uX.has(vI))
return;
uX.set(vI, Uint8Array.from(vC.subarray(vG[0].length)));
if (uX.size === 1)
uY = Date.now();
const vK = (Date.now() - uY) / 1000;
const vL = uX.size >= 3 && uX.size < u_ ? " " + t("aboutLeft").replace("{t}", durationText((u_ - uX.size) * vK / uX.size)) : "";
uS.textContent = t("receivedText").replace("{k}", uX.size).replace("{n}", u_) + vL;
if (uX.size === u_ && !document.getElementById("receiveMeasure").checked)
vc();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uQ.hidden = false;
uS.textContent = t("lookingForCodes");
uR.srcObject = uU;
try {
await uR.play();
}
catch { }
const vM = () => {
if (!u$)
return;
if (uR.readyState >= 2 && uR.videoWidth) {
const vN = Math.min(1, 640 / uR.videoWidth);
uV.width = Math.round(uR.videoWidth * vN);
uV.height = Math.round(uR.videoHeight * vN);
uW.drawImage(uR, 0, 0, uV.width, uV.height);
const vO = uW.getImageData(0, 0, uV.width, uV.height);
const vP = jsQR(vO.data, vO.width, vO.height);
if (vP && vP.binaryData)
vA(vP.binaryData);
}
setTimeout(vM, SCAN_INTERVAL_MS);
};
vM();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("scriptsSend").innerHTML = CODE_ICON_SEND;
document.getElementById("scriptsSend").addEventListener("click", () => openSendDevice(async () => {
const vQ = [];
for (const [vR, vS] of await groupRows(scriptsGroup)) {
const vT = await backupEntryOf(scriptsGroup, vR, vS);
if (vT)
vQ.push(vT);
}
return vQ;
}));
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vU) => {
if (vU.target.closest(".langRow"))
return;
if (vU.target.closest("a[download]"))
return;
if (vU.target.closest("a[href$='.html']"))
return;
if (vU.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vV = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vV)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vV);
});
fileInput.addEventListener("change", async () => {
const vW = fileInput.files && fileInput.files[0];
if (!vW)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vW.type === "application/pdf") {
if (vW.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vW);
currentPdfName = vW.name;
previewPdfName.textContent = vW.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vW)) {
await attachSound(vW);
return;
}
if (vW.type.startsWith("video/")) {
if (vW.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vX = await fileToDataUrl(vW);
let vY = null;
try {
vY = await withTimeout(videoThumbnail(vW), 5000);
}
catch {
vY = null;
}
currentVideo = vX;
currentVideoThumb = vY;
previewVideo.src = videoSrc(vX);
if (vY)
previewVideo.poster = vY;
else {
previewVideo.removeAttribute("poster");
posterFor(vX).catch(() => videoPlaceholder()).then((vZ) => { if (currentVideo === vX)
previewVideo.poster = vZ; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vW);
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
const v_ = messageBox.value.trim();
if (!v_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const v$ = loadEntries();
if (editIndex !== null && !v$[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const wa = composerDraft();
const wb = Object.assign({ time: now(), text: v_, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const wc = editIndex !== null ? v$[editIndex] : null;
let wd = null;
if (editIndex !== null && v$[editIndex]) {
const we = v$[editIndex];
const wf = (we.text || "") !== (v_ || "") || (we.photo || null) !== (currentPhoto || null) || (we.video || null) !== (currentVideo || null) || (we.pdf || null) !== (currentPdf || null) || (we.audio || null) !== (currentAudio || null);
if (wf) {
wb.edited = true;
v$[editIndex] = wb;
wd = wc;
}
}
else {
v$.push(wb);
}
if (v$.includes(wb) && !!v_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
wb.ls = lsNameNow(textEndingOf(v_));
if (!saveEntries(v$, () => { restoreDraft(wa); renderList(); }))
return false;
if (v$.includes(wb) && (wb.ls || wd))
keepTextFile(wb, wd);
clearComposer();
renderList(v$);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(wg) {
editIndex = wg.editIndex;
messageBox.value = wg.text;
currentPhoto = wg.photo;
currentVideo = wg.video;
currentVideoThumb = wg.videoThumb;
currentPdf = wg.pdf;
currentPdfName = wg.pdfName;
currentAudio = wg.audio;
currentAudioMeta = wg.audioMeta;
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
openEditor(wg.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((wh) => {
for (const wi of wh)
for (const wj of wi)
lsNames.add(wj);
}).catch(() => { });
async function moveMediaToBlobs(wk) {
for (const wl of wk) {
if (typeof wl[1] !== "string" || !wl[1].startsWith("data:"))
continue;
wl[1] = dataUrlToBlob(wl[1]);
await LainDB.put(wl[0], wl[1]).catch(() => { });
}
let wm = [];
try {
wm = await LainDB.all("lm");
}
catch {
wm = [];
}
for (const [wn, wo] of wm) {
if (!wo || typeof wo.data !== "string" || !wo.data.startsWith("data:"))
continue;
await LainDB.put(wn, { mime: wo.mime, data: dataUrlToBlob(wo.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (wp) => {
if (wp) {
mediaOk = true;
await moveMediaToBlobs(wp);
for (const [wq, wr] of wp) {
if (wr instanceof Blob)
addMedia(wq, wr);
}
}
try {
await startPosts(wp);
}
catch {
postsBackend = "local";
}
renderList();
});
