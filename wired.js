const APP_VERSION = "0.1.248";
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
function bytesToDataUrl(cw, cx) {
let cy = "";
for (let cz = 0; cz < cw.length; cz += 0x8000)
cy += String.fromCharCode.apply(null, cw.subarray(cz, cz + 0x8000));
return "data:" + cx + ";base64," + btoa(cy);
}
function id3Text(cA) {
const cB = cA[0];
const cC = cB === 1 ? "utf-16" : cB === 2 ? "utf-16be" : cB === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cC).decode(cA.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cD) {
const cE = cD[0];
const cF = cD.indexOf(0, 1);
if (cF < 0)
return null;
let cG = cF + 2;
if (cE === 1 || cE === 2) {
while (cG + 1 < cD.length && (cD[cG] !== 0 || cD[cG + 1] !== 0))
cG += 2;
cG += 2;
}
else {
while (cG < cD.length && cD[cG] !== 0)
cG++;
cG += 1;
}
const cH = cD.subarray(cG);
const cI = cH[0] === 0xFF && cH[1] === 0xD8 ? "image/jpeg" : cH[0] === 0x89 && cH[1] === 0x50 ? "image/png" : "";
return cI ? { mime: cI, bytes: cH } : null;
}
function readId3(cJ) {
const cK = new Uint8Array(cJ);
const cL = {};
if (cK.length < 10 || cK[0] !== 0x49 || cK[1] !== 0x44 || cK[2] !== 0x33)
return cL;
const cM = cK[3];
if (cM !== 3 && cM !== 4)
return cL;
const cN = (cO) => (cK[cO] << 21) | (cK[cO + 1] << 14) | (cK[cO + 2] << 7) | cK[cO + 3];
const cP = (cQ) => ((cK[cQ] << 24) >>> 0) + (cK[cQ + 1] << 16) + (cK[cQ + 2] << 8) + cK[cQ + 3];
const cR = cM === 4 ? cN : cP;
const cS = Math.min(cK.length, 10 + cN(6));
let cT = 10;
if (cK[5] & 0x40)
cT += cM === 4 ? cN(10) : 4 + cP(10);
while (cT + 10 <= cS && cK[cT] !== 0) {
const cU = String.fromCharCode(cK[cT], cK[cT + 1], cK[cT + 2], cK[cT + 3]);
const cV = cR(cT + 4);
const cW = cK[cT + 9];
const cX = cM === 4 ? cW & 0x0C : cW & 0xC0;
const cY = cT + 10;
const cZ = cK.subarray(cY, Math.min(cS, cY + cV));
if (!cX && cZ.length) {
if (cU === "TIT2")
cL.title = id3Text(cZ);
else if (cU === "TPE1")
cL.artist = id3Text(cZ);
else if (cU === "TALB")
cL.album = id3Text(cZ);
else if (cU === "TYER" || cU === "TDRC")
cL.year = id3Text(cZ).slice(0, 4);
else if (cU === "APIC" && !cL.cover)
cL.cover = id3Picture(cZ);
}
cT = cY + cV;
}
return cL;
}
function audioLength(c_) {
return new Promise((c$) => {
const da = URL.createObjectURL(c_);
const dc = new Audio();
const dd = (df) => { URL.revokeObjectURL(da); c$(df); };
dc.preload = "metadata";
dc.onloadedmetadata = () => dd(isFinite(dc.duration) ? dc.duration : 0);
dc.onerror = () => dd(0);
setTimeout(() => dd(0), 5000);
dc.src = da;
});
}
function durationText(dg) {
if (!dg || !isFinite(dg))
return "";
return Math.floor(dg / 60) + ":" + String(Math.floor(dg % 60)).padStart(2, "0");
}
function audioFieldsOf(dh, di) {
if (!dh || !di)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dh, audioName: di.name, audioTitle: di.title, audioArtist: di.artist, audioAlbum: di.album, audioYear: di.year, audioDuration: di.duration, audioCover: di.cover };
}
function showAudioPreview(dj) {
previewAudioName.textContent = dj ? [dj.title, dj.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dj ? "block" : "none";
previewAudioCover.hidden = !dj;
if (!dj) {
previewAudioCover.removeAttribute("src");
return;
}
if (dj.cover)
previewAudioCover.src = dj.cover;
else
audioPlaceholder().then((dk) => { if (currentAudioMeta === dj)
previewAudioCover.src = dk; });
}
async function attachSound(dl) {
if (dl.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dm = await dl.arrayBuffer();
const dn = readId3(dm);
const dp = dl.name.includes(".") ? dl.name.split(".").pop().toLowerCase() : "";
const dq = bytesToDataUrl(new Uint8Array(dm), AUDIO_MIME[dp] || dl.type || "audio/mpeg");
const dr = dn.cover ? await scaleTo(bytesToDataUrl(dn.cover.bytes, dn.cover.mime), 480).catch(() => null) : null;
const ds = await audioLength(dl);
currentAudio = dq;
currentAudioMeta = {
name: dl.name,
title: dn.title || dl.name.replace(/\.[^.]+$/, ""),
artist: dn.artist || "",
album: dn.album || "",
year: dn.year || "",
duration: ds,
cover: dr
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
function audioCardFor(du) {
const dv = safeMedia(du.audio, "audio");
if (!dv)
return null;
const dw = document.createElement("div");
dw.className = "audioCard";
const dz = document.createElement("div");
dz.className = "audioCover";
const dA = safeMedia(du.audioCover, "image");
if (dA) {
const dB = document.createElement("img");
dB.alt = t("coverOf") + (du.audioTitle || t("thisTrack"));
dB.src = dA;
dz.appendChild(dB);
}
else {
const dC = document.createElement("img");
dC.alt = t("coverOf") + (du.audioTitle || t("thisTrack"));
audioPlaceholder().then((dD) => { dC.src = dD; });
dz.appendChild(dC);
}
const dE = document.createElement("button");
dE.type = "button";
dE.className = "send-btn audioPlay";
showAudioState(dE, false);
dE.addEventListener("click", (dF) => {
dF.stopPropagation();
toggleTrack(dv, dE);
});
dz.appendChild(dE);
const dG = document.createElement("div");
dG.className = "audioMeta";
const dH = [du.audioArtist, du.audioAlbum, du.audioYear].filter(Boolean).join(", ");
[[du.audioTitle || du.audioName || t("music"), "audioTitle"], [dH, "audioArtist"], [durationText(du.audioDuration), "audioInfo"]].forEach(([dI, dJ]) => {
if (!dI)
return;
const dK = document.createElement("div");
dK.className = dJ;
dK.textContent = dI;
dG.appendChild(dK);
});
dw.append(dz, dG);
return dw;
}
let currentTrack = null;
function showAudioState(dL, dM) {
dL.innerHTML = dM ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dL.setAttribute("aria-label", dM ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dN, dO) {
if (!currentTrack || currentTrack.button !== dO) {
stopAudioTrack();
const dP = new Audio(videoSrc(dN));
dP.addEventListener("ended", () => showAudioState(dO, false));
currentTrack = { audio: dP, button: dO };
}
const dQ = currentTrack.audio;
if (dQ.paused) {
dQ.play().then(() => showAudioState(dO, true)).catch(() => showAudioState(dO, false));
}
else {
dQ.pause();
showAudioState(dO, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dR, dS, dT) {
const dU = document.createElement("div");
dU.className = "swipeWrap";
const dV = document.createElement("button");
dV.className = "trash-btn";
dV.setAttribute("aria-label", t("deletePost"));
dV.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dV.addEventListener("click", (dW) => { dW.stopPropagation(); dS(); });
dR.classList.add("swipeCard");
dU.appendChild(dV);
dU.appendChild(dR);
let dX = false, dY = 0, dZ = 0, d_ = 0, d$ = false, ea = 0, eb = false;
const ec = (ed, ee) => {
dR.style.transition = ee ? "transform 0.2s ease" : "none";
dR.style.transform = "translateX(" + ed + "px)";
ea = ed;
};
dR.addEventListener("pointerdown", (ef) => {
dY = ef.clientX;
dZ = ef.clientY;
d_ = ea;
d$ = false;
eb = true;
});
dR.addEventListener("pointermove", (eg) => {
if (!eb)
return;
const eh = eg.clientX - dY;
const ei = eg.clientY - dZ;
if (!d$) {
if (Math.abs(ei) > 8 && Math.abs(ei) >= Math.abs(eh)) {
eb = false;
return;
}
if (Math.abs(eh) > 8) {
d$ = true;
dR.setPointerCapture(eg.pointerId);
}
}
if (d$)
ec(Math.max(-SWIPE_REVEAL, Math.min(0, d_ + eh)), false);
});
const ej = () => {
eb = false;
if (!d$)
return;
dX = ea < -SWIPE_REVEAL / 2;
ec(dX ? -SWIPE_REVEAL : 0, true);
};
dR.addEventListener("pointerup", ej);
dR.addEventListener("pointercancel", ej);
dR.addEventListener("click", (ek) => {
if (d$) {
ek.stopPropagation();
d$ = false;
return;
}
if (dX) {
ek.stopPropagation();
dX = false;
ec(0, true);
return;
}
if (ek.target.closest && ek.target.closest("video"))
return;
dT();
});
return dU;
}
function addInlineLainScript(eo, ep) {
const eq = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let er = 0;
let et;
while ((et = eq.exec(ep))) {
const eu = et[0];
if (/^[@#]/.test(eu) && /[\p{L}\p{N}_.&\/]/u.test(et.index > 0 ? ep.charAt(et.index - 1) : ""))
continue;
if (et.index > er)
eo.appendChild(document.createTextNode(ep.slice(er, et.index)));
let ew;
if (eu.startsWith("||")) {
ew = document.createElement("span");
ew.className = "spoiler";
ew.textContent = eu.slice(2, -2);
ew.addEventListener("click", (ex) => {
ex.stopPropagation();
ew.classList.toggle("revealed");
});
}
else if (eu.startsWith("**")) {
ew = document.createElement("strong");
ew.textContent = eu.slice(2, -2);
}
else if (eu.startsWith("~~")) {
ew = document.createElement("s");
ew.textContent = eu.slice(2, -2);
}
else if (eu.startsWith("{{")) {
ew = document.createElement("code");
ew.textContent = eu.slice(2, -2);
}
else if (eu.startsWith("[")) {
const ey = eu.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
let eA;
try {
eA = new URL(ey[2]);
if (eA.protocol !== "http:" && eA.protocol !== "https:")
throw new Error("unsafe protocol");
}
catch {
eo.appendChild(document.createTextNode(eu));
er = eq.lastIndex;
continue;
}
ew = document.createElement("a");
ew.href = eA.toString();
ew.target = "_blank";
ew.rel = "noopener noreferrer";
ew.textContent = ey[1];
ew.addEventListener("click", (ez) => ez.stopPropagation());
}
else if (eu.startsWith("@") || eu.startsWith("#")) {
ew = document.createElement("a");
ew.href = "#";
ew.className = eu.startsWith("@") ? "mention" : "hashtag";
ew.textContent = eu;
ew.addEventListener("click", (eA) => {
eA.preventDefault();
eA.stopPropagation();
openTagPage(eu[0], eu.slice(1));
});
}
else {
ew = document.createElement("em");
ew.textContent = eu.slice(1, -1);
}
eo.appendChild(ew);
er = et.index + eu.length;
}
if (er < ep.length)
eo.appendChild(document.createTextNode(ep.slice(er)));
}
let nextCapsuleAt = 0;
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
function openTagPage(fp, fq) {
const fs = fq.toLowerCase();
document.querySelectorAll(".codeFull").forEach((ft) => ft.remove());
const fu = loadEntries().filter((fv) => fv.text && !capsuleLocked(fv.text) && tagsOf(visibleText(fv.text), fp).includes(fs)).reverse();
const fw = document.createElement("div");
fw.className = "mentionPage";
const fx = document.createElement("div");
fx.className = "scriptFileTitle";
fx.textContent = fp + fq + " \u00B7 " + fu.length + (fu.length === 1 ? t("postOne") : t("postMany"));
fw.appendChild(fx);
if (fu.length === 0) {
const fy = document.createElement("div");
fy.className = "scriptsEmpty";
fy.textContent = t("noPostsWith").replace("{x}", fp + fq);
fw.appendChild(fy);
}
for (const fz of fu) {
const fA = document.createElement("div");
fA.className = "mentionPost";
const fB = document.createElement("div");
fB.className = "time";
fB.textContent = timeOnScreen(fz.time) + (fz.edited ? " \u00B7 " + t("editedMark") : "");
const fC = document.createElement("div");
fC.className = "text";
renderLainScript(fC, visibleText(fz.text));
fA.append(fB, fC);
fw.appendChild(fA);
}
openFullPanel(fw);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fD, fE, fF) {
const fG = document.createElement("span");
fG.className = fE;
fG.textContent = fF;
fD.appendChild(fG);
}
function highlightCode(fH, fI) {
CODE_TOKEN.lastIndex = 0;
let fJ;
while ((fJ = CODE_TOKEN.exec(fI)) !== null) {
const fK = fJ[0];
const fL = fI.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fK.startsWith("//") || fK.startsWith("/*")) {
addSpan(fH, "token comment", fK);
}
else if (fK[0] === '"' || fK[0] === "'") {
const fM = fK.split(/(\\.)/);
fM.forEach(fN => {
if (!fN)
return;
addSpan(fH, fN.startsWith("\\") ? "token regex" : "token string", fN);
});
}
else if (fK[0] === "#" || /^[ \t]+#/.test(fK)) {
const fO = fK.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fH, "token keyword", fO[1]);
fO[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fP => {
if (!fP)
return;
addSpan(fH, /^[<"]/.test(fP) ? "token string" : "", fP);
});
}
else if (/^\d/.test(fK)) {
addSpan(fH, "token number", fK);
}
else if (/^[A-Za-z_]/.test(fK)) {
if (CODE_KEYWORDS.has(fK))
addSpan(fH, "token keyword", fK);
else if (fL && fL[1] === "(")
addSpan(fH, "token function", fK);
else
fH.appendChild(document.createTextNode(fK));
}
else {
fH.appendChild(document.createTextNode(fK));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fQ, fR) {
const fS = document.createElement("div");
fS.className = "md-codeBox";
const fT = document.createElement("div");
fT.className = "md-codeHead";
const fU = document.createElement("span");
fU.textContent = t("codeWord");
const fV = document.createElement("span");
fV.className = "md-codeTools";
const fW = document.createElement("button");
fW.type = "button";
fW.setAttribute("aria-label", t("copyCode"));
fW.innerHTML = CODE_ICON_COPY;
const fX = document.createElement("button");
fX.type = "button";
fX.setAttribute("aria-label", t("showCodeFull"));
fX.innerHTML = CODE_ICON_FULL;
fV.append(fW, fX);
fT.append(fU, fV);
fS.append(fT, fQ);
fW.addEventListener("click", async (fY) => {
fY.stopPropagation();
try {
await navigator.clipboard.writeText(fR.textContent);
fU.textContent = t("copied");
setTimeout(() => { fU.textContent = t("codeWord"); }, 1500);
}
catch { }
});
fX.addEventListener("click", (fZ) => {
fZ.stopPropagation();
openCodeFull(fR);
});
return fS;
}
function openCodeFull(f_) {
const f$ = document.createElement("div");
f$.className = "md-codeBox";
const ga = document.createElement("div");
ga.className = "md-codeHead";
const gb = document.createElement("span");
gb.textContent = t("codeWord");
const gc = document.createElement("span");
gc.className = "md-codeTools";
const gd = document.createElement("button");
gd.type = "button";
gd.setAttribute("aria-label", t("copyCode"));
gd.innerHTML = CODE_ICON_COPY;
gd.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(f_.textContent);
gb.textContent = t("copied");
setTimeout(() => { gb.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gc.appendChild(gd);
ga.append(gb, gc);
const ge = document.createElement("pre");
ge.className = "md-code language-arm codeFullText";
ge.appendChild(f_.cloneNode(true));
f$.append(ga, ge);
openFullPanel(f$);
}
function openFullPanel(gf) {
const gg = document.createElement("div");
gg.className = "codeFull";
const gh = document.createElement("button");
gh.type = "button";
gh.className = "plus-btn";
gh.setAttribute("aria-label", t("close"));
gh.innerHTML = CODE_ICON_BACK;
gg.append(gh, gf);
gh.addEventListener("click", (gi) => { gi.stopPropagation(); gg.remove(); });
document.body.appendChild(gg);
}
function pngBlobOf(gj) {
return new Promise((gk, gl) => {
const gm = new Image();
gm.onload = () => {
const gn = document.createElement("canvas");
gn.width = gm.naturalWidth;
gn.height = gm.naturalHeight;
gn.getContext("2d").drawImage(gm, 0, 0);
gn.toBlob((go) => (go ? gk(go) : gl(new Error("no image"))), "image/png");
};
gm.onerror = gl;
gm.src = gj;
});
}
async function shareVideo(gp) {
const gq = await (await fetch(gp)).blob();
const gr = new File([gq], "wired-video.mp4", { type: gq.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gr] })) {
await navigator.share({ files: [gr], title: "Wired video" });
}
}
async function shareOrDownload(gs) {
if (navigator.canShare && navigator.canShare({ files: [gs] })) {
try {
await navigator.share({ files: [gs], title: gs.name });
return;
}
catch (gt) {
if (gt && gt.name === "AbortError")
return;
}
}
const gu = URL.createObjectURL(gs);
const gv = document.createElement("a");
gv.href = gu;
gv.download = gs.name;
document.body.appendChild(gv);
gv.click();
gv.remove();
setTimeout(() => URL.revokeObjectURL(gu), 1000);
}
async function downloadTextFile(gw) {
try {
let gx = gw.ls || null;
let gy = gx ? await LainDB.get(gx, "scripts") : undefined;
if (typeof gy === "string") {
gy = await openText(gy);
if (isSealed(gy))
return;
}
else {
gx = lsNameNow();
gy = gw.text;
await LainDB.put(gx, await sealText(gy), "scripts");
const gz = loadEntries();
const gA = gz.findIndex((gB) => gB.time === gw.time && gB.text === gw.text && !gB.photo && !gB.video && !gB.pdf);
if (gA >= 0) {
gz[gA].ls = gx;
saveEntries(gz);
}
}
await shareOrDownload(new File([gy], gx, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gC) {
const gD = safeMedia(gC.photo, "image");
if (gD)
return { src: gD, name: "picture" + extOf(gD, ".jpg"), label: "picture" };
const gE = safeMedia(gC.video, "video");
if (gE)
return { src: gE, name: "video" + extOf(gE, ".mp4"), label: "video" };
const gF = safePdf(gC.pdf);
if (gF)
return { src: gF, name: gC.pdfName || "document.pdf", label: "PDF" };
const gG = safeMedia(gC.audio, "audio");
if (gG)
return { src: gG, name: gC.audioName || "music" + extOf(gG, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gH, gI) {
const gJ = mediaInfo.has(gH) ? mediaInfo.get(gH).blob : dataUrlToBlob(gH);
return new File([gJ], gI, { type: mimeOf(gH) });
}
function sharePost(gK) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gL = {};
if (gK.text)
gL.text = gK.text;
const gM = postMediaFile(gK);
if (gM) {
let gN = null;
try {
gN = fileOfMedia(gM.src, gM.name);
}
catch {
gN = null;
}
if (gN && navigator.canShare && navigator.canShare({ files: [gN] }))
gL.files = [gN];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gL.text && !gL.files)
return;
try {
navigator.share(gL).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gO, gP) {
let gQ;
try {
gQ = fileOfMedia(gO, gP);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gQ).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gR) {
const gS = document.createDocumentFragment();
const gT = safeMedia(gR.photo, "image");
const gU = safeMedia(gR.video, "video");
const gV = safePdf(gR.pdf);
const gW = safeMedia(gR.audio, "audio");
const gX = document.createElement("div");
gX.className = "userPostHeader";
const gY = timeOnScreen(gR.time) + (gR.edited ? " \u00B7 " + t("editedMark") : "");
const gZ = document.createElement("span");
gZ.className = "time";
gZ.textContent = gY;
gX.appendChild(gZ);
if (gR.text || gT || gU || gV || gW) {
const g_ = document.createElement("span");
g_.className = "md-codeTools";
const g$ = document.createElement("button");
g$.type = "button";
g$.setAttribute("aria-label", gR.text ? t("copyPost") : gT ? t("copyPicture") : gU ? t("shareVideo") : gW ? t("shareMusic") : t("sharePdf"));
g$.innerHTML = CODE_ICON_COPY;
const ha = document.createElement("button");
ha.type = "button";
ha.setAttribute("aria-label", t("showPostFull"));
ha.innerHTML = CODE_ICON_FULL;
const hb = document.createElement("button");
hb.type = "button";
hb.setAttribute("aria-label", t("sharePost"));
hb.innerHTML = CODE_ICON_SHARE;
hb.addEventListener("click", (hc) => {
hc.stopPropagation();
sharePost(gR);
});
let hd = null;
const he = postMediaFile(gR);
if (he || gR.text) {
hd = document.createElement("button");
hd.type = "button";
hd.setAttribute("aria-label", he ? t("downloadWord") + he.label : t("downloadText"));
hd.innerHTML = CODE_ICON_DOWNLOAD;
hd.addEventListener("click", (hf) => {
hf.stopPropagation();
if (he)
downloadMediaFile(he.src, he.name);
else
downloadTextFile(gR);
});
}
const hg = () => {
gZ.textContent = t("copied");
setTimeout(() => { gZ.textContent = gY; }, 1500);
};
g$.addEventListener("click", async (hh) => {
hh.stopPropagation();
try {
if (gR.text) {
await navigator.clipboard.writeText(gR.text);
hg();
}
else if (gT) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gT) })]);
hg();
}
else if (gU) {
await shareVideo(videoSrc(gU));
}
else if (gV) {
const hi = await (await fetch(gV)).blob();
await shareOrDownload(new File([hi], gR.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (gW) {
const hj = await (await fetch(gW)).blob();
await shareOrDownload(new File([hj], gR.audioName || "sound.mp3", { type: hj.type || "audio/mpeg" }));
}
}
catch { }
});
ha.addEventListener("click", (hk) => {
hk.stopPropagation();
if (gW) {
const hl = document.createElement("div");
hl.className = "codeFullStack";
hl.appendChild(audioCardFor(gR));
if (gR.text) {
const hn = document.createElement("div");
hn.className = "text";
renderLainScript(hn, visibleText(gR.text));
hl.appendChild(hn);
}
openFullPanel(hl);
return;
}
if (gU || gT) {
const ho = document.createElement("div");
ho.className = "codeFullStack";
if (gU) {
const hp = document.createElement("video");
hp.className = "codeFullMedia";
hp.controls = true;
hp.playsInline = true;
hp.src = videoSrc(gU);
ho.appendChild(hp);
}
else {
const hq = document.createElement("img");
hq.className = "codeFullMedia";
hq.alt = t("photoInPost");
hq.src = gT;
ho.appendChild(hq);
}
if (gR.text) {
const hr = document.createElement("div");
hr.className = "text";
renderLainScript(hr, visibleText(gR.text));
ho.appendChild(hr);
}
openFullPanel(ho);
}
else if (gR.text) {
const hs = document.createElement("div");
hs.className = "text";
renderLainScript(hs, visibleText(gR.text));
openFullPanel(hs);
}
else if (gV) {
openPdfData(gV);
}
});
const ht = mailHeaderButton(visibleText(gR.text));
const hu = blogHeaderButton(visibleText(gR.text));
g_.append(hb, g$, ...(hd ? [hd] : []), ...(ht ? [ht] : []), ...(hu ? [hu] : []), ha);
gS.toolsRow = g_;
}
const hv = document.createElement("div");
hv.className = "statRule headRule";
gS.append(gX, hv);
return gS;
}
function renderLainScript(hw, hx) {
const hy = hx.split("\n");
for (let hz = 0; hz < hy.length; hz++) {
const hA = hy[hz];
if (hA.trim() === "{{") {
const hB = hy.findIndex((hC, hD) => hD > hz && hC.trim() === "}}");
if (hB > hz) {
const hE = document.createElement("pre");
hE.className = "md-code language-arm";
const hF = document.createElement("code");
highlightCode(hF, hy.slice(hz + 1, hB).join("\n"));
hE.appendChild(hF);
hw.appendChild(codeBox(hE, hF));
hz = hB;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hA)) {
hw.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hG = document.createElement("div");
hG.className = "md-line";
let hH = hA;
let hI;
if ((hI = /^(#{1,4})\s+(.*)$/.exec(hA))) {
hG.classList.add("md-heading", "md-h" + hI[1].length);
hH = hI[2];
}
else if ((hI = /^((?:>\s?)+)(.*)$/.exec(hA))) {
const hJ = Math.min(4, (hI[1].match(/>/g) || []).length);
hG.classList.add("md-quote", "md-quote-" + hJ);
hH = hI[2];
}
else {
const hK = /^([ \t]*)(.*)$/.exec(hA);
const hL = Math.min(4, Math.floor(hK[1].replace(/\t/g, "  ").length / 2));
if (hL > 0)
hG.classList.add("md-indent-" + hL);
hH = hK[2];
if ((hI = /^[-*+]\s+(.*)$/.exec(hH))) {
hH = "\u2022 " + hI[1];
hG.classList.add("md-item");
}
}
addInlineLainScript(hG, hH);
hw.appendChild(hG);
}
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(hM) {
return "mailto:" + encodeURIComponent(hM.to) + "?subject=" + encodeURIComponent(hM.subject) + "&body=" + encodeURIComponent(hM.body);
}
function mailHeaderButton(hN) {
const hO = mailOf(hN);
if (!hO || mailLinkOf(hO).length > MAIL_LIMIT)
return null;
const hP = document.createElement("button");
hP.type = "button";
hP.className = "mailHeaderBtn";
hP.setAttribute("aria-label", t("sendMail"));
hP.innerHTML = MAIL_ICON;
hP.addEventListener("click", (hQ) => {
hQ.stopPropagation();
window.location.href = mailLinkOf(hO);
});
return hP;
}
function mailWarningFor(hR) {
const hS = mailOf(hR);
if (!hS || mailLinkOf(hS).length <= MAIL_LIMIT)
return null;
const hT = document.createElement("div");
hT.className = "mailWarning";
hT.textContent = t("mailTooLong");
return hT;
}
function blogHeadFor(hU) {
const hV = document.createElement("div");
hV.className = "blogHead";
const hW = document.createElement("div");
hW.className = "blogTitle";
hW.textContent = hU.title;
const hX = document.createElement("div");
hX.className = "blogMeta";
const hY = document.createElement("a");
hY.href = "#";
hY.className = "mention";
hY.textContent = hU.author;
hY.addEventListener("click", (hZ) => {
hZ.preventDefault();
hZ.stopPropagation();
openTagPage("@", hU.author.slice(1));
});
const h_ = document.createElement("span");
h_.textContent = " \u00B7 " + hU.date;
hX.append(hY, h_);
hV.append(hW, hX);
return hV;
}
function mailHeadFor(h$) {
const ia = document.createElement("div");
ia.className = "blogHead mailHead";
const ib = document.createElement("div");
ib.className = "blogTitle";
ib.textContent = h$.subject;
const ic = document.createElement("div");
ic.className = "blogMeta";
ic.textContent = h$.to;
ia.append(ib, ic);
return ia;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(ie) {
if (!blogOf(ie))
return null;
const ig = document.createElement("button");
ig.type = "button";
ig.className = "blogHeaderBtn";
ig.setAttribute("aria-label", t("blogPost"));
ig.innerHTML = BLOG_ICON;
return ig;
}
function linkPreviewFor(ih) {
const ii = /https:\/\/[^\s<>"']+/.exec(ih || "");
if (!ii)
return null;
const ij = ii[0].replace(/[.,;:!?)]+$/, "");
let ik = "";
try {
ik = new URL(ij).hostname;
}
catch (il) {
return null;
}
if (!ik)
return null;
const im = document.createElement("div");
im.className = "linkPreview";
const io = document.createElement("a");
io.className = "linkPreviewPic";
io.href = ij;
io.target = "_blank";
io.rel = "noopener noreferrer";
io.setAttribute("aria-label", t("openLink"));
const ip = document.createElement("img");
ip.src = "link-default.png";
ip.alt = "";
ip.width = 1200;
ip.height = 630;
ip.loading = "lazy";
io.appendChild(ip);
const iq = document.createElement("a");
iq.className = "linkPreviewDomain";
iq.href = ij;
iq.target = "_blank";
iq.rel = "noopener noreferrer";
iq.textContent = ik;
im.append(io, iq);
return im;
}
function renderList(ir) {
stopAudioTrack();
const is = ir || loadEntries();
nextCapsuleAt = Math.min(...is.map((iu) => { const iw = capsuleOf(iu.text); return iw && Date.now() < iw.opens.getTime() ? iw.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (is.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const ix = document.createDocumentFragment();
is.map((iy, iz) => ({ e: iy, i: iz })).forEach(({ e: iA, i: iB }) => {
const iC = document.createElement("div");
iC.className = "entry";
const iD = capsuleOf(iA.text);
if (iD && capsuleLocked(iA.text)) {
const iE = isSealed(iA.text);
iC.classList.add("locked");
iC.appendChild(userPostHeader({ time: iA.time, edited: iA.edited }));
const iF = document.createElement("div");
iF.className = "capsuleNote";
iF.textContent = iE && Date.now() >= iD.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iD.opens);
iC.appendChild(iF);
ix.appendChild(makeSwipeable(iC, () => deleteEntry(iB), () => { if (!iE)
editEntry(iB); }));
return;
}
const iG = userPostHeader(Object.assign({}, iA, { text: visibleText(iA.text) }));
iC.appendChild(iG);
if (safeMedia(iA.photo, "image")) {
const iH = document.createElement("img");
iH.src = safeMedia(iA.photo, "image");
iH.alt = t("photoInPost");
iH.className = "postMedia";
iC.classList.add("hasMedia");
iC.appendChild(iH);
}
if (safeMedia(iA.video, "video")) {
const iI = document.createElement("video");
iI.src = videoSrc(safeMedia(iA.video, "video"));
iI.controls = true;
iI.preload = "metadata";
if (safeMedia(iA.videoThumb, "image"))
iI.poster = safeMedia(iA.videoThumb, "image");
else
queuePoster(iI, safeMedia(iA.video, "video"));
iI.playsInline = true;
iI.className = "postVideo postMedia";
iC.classList.add("hasMedia");
iC.appendChild(iI);
}
const iJ = pdfLinkFor(iA);
if (iJ) {
iC.appendChild(pdfPreviewFor(iA));
iC.appendChild(iJ);
}
const iK = audioCardFor(iA);
if (iK)
iC.appendChild(iK);
const iL = visibleText(iA.text);
if (!safeMedia(iA.photo, "image") && !safeMedia(iA.video, "video")) {
const iM = linkPreviewFor(iL);
if (iM)
iC.appendChild(iM);
}
if (iL) {
const iN = blogOf(iL);
const iO = iN ? null : mailOf(iL);
if (iN)
iC.appendChild(blogHeadFor(iN));
else if (iO)
iC.appendChild(mailHeadFor(iO));
const iP = document.createElement("div");
iP.className = "text";
renderLainScript(iP, iN ? iN.body : iO ? iO.body : iL);
iC.appendChild(iP);
const iQ = mailWarningFor(iL);
if (iQ)
iC.appendChild(iQ);
}
iC.appendChild(postToolsFooter(iG.toolsRow, iA, iB));
if (iA.emojis && iA.emojis.length) {
const iR = document.createElement("div");
iR.className = "emojis";
iR.textContent = iA.emojis.join(" ");
iC.appendChild(iR);
}
ix.appendChild(makeSwipeable(iC, () => deleteEntry(iB), () => editEntry(iB)));
});
postList.appendChild(ix);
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
const jK = userPostHeader(Object.assign({}, jH, { text: visibleText(jH.text) }));
jJ.appendChild(jK);
if (safeMedia(jH.photo, "image")) {
const jL = document.createElement("img");
jL.src = safeMedia(jH.photo, "image");
jL.alt = t("photoInPost");
jL.className = "postMedia";
jJ.classList.add("hasMedia");
jJ.appendChild(jL);
}
if (safeMedia(jH.video, "video")) {
const jM = document.createElement("video");
jM.src = videoSrc(safeMedia(jH.video, "video"));
jM.controls = true;
jM.preload = "metadata";
if (safeMedia(jH.videoThumb, "image"))
jM.poster = safeMedia(jH.videoThumb, "image");
else
queuePoster(jM, safeMedia(jH.video, "video"));
jM.playsInline = true;
jM.className = "postVideo postMedia";
jJ.classList.add("hasMedia");
jJ.appendChild(jM);
}
const jN = pdfLinkFor(jH);
if (jN) {
jJ.appendChild(pdfPreviewFor(jH));
jJ.appendChild(jN);
}
const jO = audioCardFor(jH);
if (jO)
jJ.appendChild(jO);
const jP = visibleText(jH.text);
if (!safeMedia(jH.photo, "image") && !safeMedia(jH.video, "video")) {
const jQ = linkPreviewFor(jP);
if (jQ)
jJ.appendChild(jQ);
}
if (jP) {
const jR = blogOf(jP);
const jS = jR ? null : mailOf(jP);
if (jR)
jJ.appendChild(blogHeadFor(jR));
else if (jS)
jJ.appendChild(mailHeadFor(jS));
const jT = document.createElement("div");
jT.className = "text";
renderLainScript(jT, jR ? jR.body : jS ? jS.body : jP);
jJ.appendChild(jT);
const jU = mailWarningFor(jP);
if (jU)
jJ.appendChild(jU);
}
jJ.appendChild(postToolsFooter(jK.toolsRow, jH, jI));
if (jH.emojis && jH.emojis.length) {
const jV = document.createElement("div");
jV.className = "emojis";
jV.textContent = jH.emojis.join(" ");
jJ.appendChild(jV);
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
const jW = localStorage.getItem(THEME_KEY);
return jW && Object.prototype.hasOwnProperty.call(THEME_LOOK, jW) ? jW : null;
}
catch {
return null;
}
}
function currentMode() {
const jX = document.documentElement.getAttribute("data-theme");
if (jX)
return jX;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jY) {
const jZ = document.documentElement;
if (jY)
jZ.setAttribute("data-theme", THEME_LOOK[jY]);
else
jZ.removeAttribute("data-theme");
try {
if (jY)
localStorage.setItem(THEME_KEY, jY);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const j_ = currentMode();
themeBtn.innerHTML = j_ === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", j_ === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = j_ === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (j$) { }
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
navBtn.addEventListener("click", (ka) => {
ka.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(kb) {
return kb.slice(4, 8) + kb.slice(2, 4) + kb.slice(0, 2) + kb.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(kc, kd) {
const ke = (kf, kg) => kg.every((kh, ki) => kc[kf + ki] === kh);
const kj = (kk, kl) => [...kl].every((km, kn) => kc[kk + kn] === km.charCodeAt(0));
if (kd === "image/jpeg")
return ke(0, [0xff, 0xd8, 0xff]);
if (kd === "image/png")
return ke(0, [0x89, 0x50, 0x4e, 0x47]);
if (kd === "image/gif")
return kj(0, "GIF8");
if (kd === "image/webp")
return kj(0, "RIFF") && kj(8, "WEBP");
if (kd === "image/heic")
return kj(4, "ftyp");
if (kd === "application/pdf")
return kj(0, "%PDF");
if (kd === "video/webm")
return ke(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kd.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((ko) => kj(4, ko));
return false;
}
function mediaEndingOf(kp) {
if (kp === "application/pdf")
return ".lpdf";
if (kp.startsWith("image/"))
return ".lpic";
if (kp.startsWith("video/"))
return ".lvideo";
if (kp.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kq) {
const kr = kq.name.includes(".") ? kq.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kr))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kr))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const ks = MEDIA_MIME[kr];
if (!ks)
return null;
const kt = ks === "application/pdf" ? MAX_PDF_BYTES : ks.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(ks), mime: ks, max: kt, text: false };
}
async function renameLsFiles(ku) {
let kv = false;
const kw = new Map();
for (const kx of ku) {
if (typeof kx.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kx.ls))
continue;
const ky = kx.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kx.text);
if (ky === kx.ls)
continue;
kw.set(kx.ls, ky);
kx.ls = ky;
kv = true;
}
const kz = [];
for (const kA of ["scripts", "LainArchive"]) {
const kB = (await LainDB.keys(kA)).filter((kC) => /\.(ls|lt|lc)$/.test(kC) || (kA === "scripts" && kw.has(kC)));
for (const kD of kB) {
const kE = (kA === "scripts" && kw.get(kD)) || kD.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kF = await LainDB.get(kD, kA);
if (kF === undefined)
continue;
await LainDB.put(kE, kF, kA);
kz.push([kD, kA]);
kv = true;
}
}
if (kv)
await LainDB.put(POSTS_KEY, ku, "posts");
for (const [kG, kH] of kz)
await LainDB.del(kG, kH).catch(() => { });
}
async function renameMediaFiles() {
const kI = await LainDB.all("lm");
for (const [kJ, kK] of kI) {
if (!kJ.endsWith(".lm"))
continue;
const kL = mediaEndingOf(String((kK && kK.mime) || ""));
if (!kL)
continue;
const kM = kJ.slice(0, -3) + kL;
await LainDB.put(kM, kK, "lm");
await LainDB.del(kJ, "lm");
lsNames.add(kM);
}
}
function makeZip(kN) {
const kO = new TextEncoder();
const kP = new Uint32Array(256);
for (let kQ = 0; kQ < 256; kQ++) {
let kR = kQ;
for (let kS = 0; kS < 8; kS++)
kR = kR & 1 ? 0xEDB88320 ^ (kR >>> 1) : kR >>> 1;
kP[kQ] = kR >>> 0;
}
const kT = (kU) => {
let kV = 0xFFFFFFFF;
for (let kW = 0; kW < kU.length; kW++)
kV = kP[(kV ^ kU[kW]) & 0xFF] ^ (kV >>> 8);
return (kV ^ 0xFFFFFFFF) >>> 0;
};
const kX = new Date();
const kY = (kX.getHours() << 11) | (kX.getMinutes() << 5) | (kX.getSeconds() >> 1);
const kZ = ((kX.getFullYear() - 1980) << 9) | ((kX.getMonth() + 1) << 5) | kX.getDate();
const k_ = [];
const k$ = [];
let la = 0;
for (const lb of kN) {
const lc = kO.encode(lb.name);
const ld = kT(lb.data);
const le = lb.data.length;
const lf = new DataView(new ArrayBuffer(30));
lf.setUint32(0, 0x04034b50, true);
lf.setUint16(4, 20, true);
lf.setUint16(6, 0x0800, true);
lf.setUint16(8, 0, true);
lf.setUint16(10, kY, true);
lf.setUint16(12, kZ, true);
lf.setUint32(14, ld, true);
lf.setUint32(18, le, true);
lf.setUint32(22, le, true);
lf.setUint16(26, lc.length, true);
lf.setUint16(28, 0, true);
k_.push(new Uint8Array(lf.buffer), lc, lb.data);
const lg = new DataView(new ArrayBuffer(46));
lg.setUint32(0, 0x02014b50, true);
lg.setUint16(4, 20, true);
lg.setUint16(6, 20, true);
lg.setUint16(8, 0x0800, true);
lg.setUint16(10, 0, true);
lg.setUint16(12, kY, true);
lg.setUint16(14, kZ, true);
lg.setUint32(16, ld, true);
lg.setUint32(20, le, true);
lg.setUint32(24, le, true);
lg.setUint16(28, lc.length, true);
lg.setUint16(30, 0, true);
lg.setUint16(32, 0, true);
lg.setUint16(34, 0, true);
lg.setUint16(36, 0, true);
lg.setUint32(38, 0, true);
lg.setUint32(42, la, true);
k$.push(new Uint8Array(lg.buffer), lc);
la += 30 + lc.length + le;
}
const lh = k$.reduce((lj, lk) => lj + lk.length, 0);
const ll = new DataView(new ArrayBuffer(22));
ll.setUint32(0, 0x06054b50, true);
ll.setUint16(8, kN.length, true);
ll.setUint16(10, kN.length, true);
ll.setUint32(12, lh, true);
ll.setUint32(16, la, true);
return new Blob([...k_, ...k$, new Uint8Array(ll.buffer)], { type: "application/zip" });
}
async function bytesOf(ln) {
if (ln instanceof Blob)
return new Uint8Array(await ln.arrayBuffer());
return new Uint8Array(await (await fetch(ln)).arrayBuffer());
}
function extOf(lo, lp) {
const lq = mimeOf(lo);
if (!lq)
return lp;
const lr = lq.split("/")[1] || "bin";
return "." + lr.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lt, lu) {
const lv = [];
let lw = 0;
const lx = new TextEncoder();
const ly = "post_" + String(lu).padStart(4, "0");
if (lt.text)
lv.push(["posts/" + (lt.ls || ly + ".ltext"), lx.encode(await sealText(lt.text))]);
if (lt.photo && !safeMedia(lt.photo, "image"))
lw += 1;
else if (lt.photo)
lv.push(["posts/" + ly + "_picture" + extOf(lt.photo, ".jpg"), await bytesOf(lt.photo)]);
if (lt.video && !safeMedia(lt.video, "video"))
lw += 1;
else if (lt.video)
lv.push(["posts/" + ly + "_video" + extOf(lt.video, ".mp4"), await bytesOf(lt.video)]);
if (lt.audio && !safeMedia(lt.audio, "audio"))
lw += 1;
else if (lt.audio)
lv.push(["posts/" + ly + "_sound" + extOf(lt.audio, ".mp3"), await bytesOf(lt.audio)]);
if (lt.pdf && !safePdf(lt.pdf))
lw += 1;
else if (lt.pdf)
lv.push(["posts/" + ly + "_pdf.pdf", await bytesOf(lt.pdf)]);
return { files: lv, missing: lw };
}
async function backupFiles() {
const lz = [];
const lA = new TextEncoder();
const lB = loadEntries();
const lC = new Set(lB.map((lD) => lD.ls).filter(Boolean));
let lE = 0;
let lF = 0;
for (const lG of lB) {
lF += 1;
const lH = await postEntriesOf(lG, lF);
lz.push(...lH.files);
lE += lH.missing;
}
for (const lI of ["scripts", "LainArchive", "lm"]) {
let lJ = [];
try {
lJ = await LainDB.all(lI);
}
catch {
lJ = [];
}
for (const [lK, lL] of lJ) {
if (lI === "scripts" && lC.has(lK))
continue;
if (lI === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lK))
continue;
const lM = typeof lL === "string" ? lA.encode(lL) : await bytesOf(lL.data);
lz.push(["ScriptFiles/" + lI + "/" + lK, lM]);
}
}
return { files: lz, missing: lE };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lN) {
if (lN.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lN.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lO, lP, lQ, lR) {
const lS = await crypto.subtle.importKey("raw", new TextEncoder().encode(lO), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lP, iterations: lQ, hash: "SHA-256" }, lS, { name: "AES-GCM", length: 256 }, false, [lR]);
}
async function encryptBackup(lT, lU) {
const lV = new Uint8Array(BACKUP_HEADER);
lV.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lV.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lV.subarray(12, 28));
crypto.getRandomValues(lV.subarray(28, 40));
const lW = await deriveBackupKey(lU, lV.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lX = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lV.subarray(28, 40), additionalData: lV, tagLength: 128 }, lW, lT));
const lY = new Uint8Array(BACKUP_HEADER + lX.length);
lY.set(lV, 0);
lY.set(lX, BACKUP_HEADER);
return lY;
}
async function decryptBackup(lZ, l_) {
if (!isEncryptedBackup(lZ))
throw new Error(t("notEncryptedBackup"));
const l$ = new DataView(lZ.buffer, lZ.byteOffset, lZ.byteLength);
const ma = l$.getUint32(8, false);
if (ma < BACKUP_MIN_ITERATIONS || ma > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const mb = lZ.subarray(0, BACKUP_HEADER);
const mc = await deriveBackupKey(l_, lZ.subarray(12, 28), ma, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lZ.subarray(28, 40), additionalData: mb, tagLength: 128 }, mc, lZ.subarray(BACKUP_HEADER)));
}
catch {
const md = new Error(t("wrongPassword"));
md.wrongPassword = true;
throw md;
}
}
function askDialog(me) {
const mf = document.getElementById("dialogWrap");
const mg = document.getElementById("dialogCheck");
const mh = document.getElementById("dialogCheckRow");
const mi = document.getElementById("dialogPass");
const mj = document.getElementById("dialogPass2");
const mk = document.getElementById("dialogPassWrap");
const ml = document.getElementById("dialogPass2Wrap");
const mm = [[document.getElementById("dialogEye"), mi], [document.getElementById("dialogEye2"), mj]];
const mn = document.getElementById("dialogNote");
const mo = document.getElementById("dialogError");
const mp = document.getElementById("dialogOk");
const mq = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = me.title;
document.getElementById("dialogText").textContent = me.text;
document.getElementById("dialogCheckLabel").textContent = me.checkLabel || "";
mh.hidden = !me.checkLabel;
mg.checked = !!me.checkDefault;
mp.textContent = me.okLabel;
mq.textContent = t("cancel");
const mr = () => (me.checkLabel ? mg.checked : true);
const mt = () => {
const mu = mr();
mi.disabled = !mu;
mj.disabled = !mu;
mk.hidden = !mu;
ml.hidden = !mu || !me.passTwice;
if (!mu) {
mi.value = "";
mj.value = "";
}
mn.textContent = me.checkLabel ? (mu ? me.noteOn : me.noteOff) : "";
mo.textContent = "";
};
const mv = () => mm.forEach(([mw, mx]) => { mx.type = "password"; mw.setAttribute("aria-pressed", "false"); mw.setAttribute("aria-label", mw === mm[0][0] ? t("showPassword") : t("showRepeated")); });
mv();
mt();
mo.textContent = me.error || "";
return new Promise((my) => {
const mz = () => mt();
const mA = (mB) => {
const [mC, mD] = mm.find(([mE]) => mE === mB.currentTarget);
const mF = mD.type === "password";
mD.type = mF ? "text" : "password";
mC.setAttribute("aria-pressed", mF ? "true" : "false");
mC.setAttribute("aria-label", (mC === mm[0][0] ? t(mF ? "hidePassword" : "showPassword") : t(mF ? "hideRepeated" : "showRepeated")));
};
const mG = () => {
if (!mr())
return mK({ password: "", encrypt: false });
if (mi.value.length < me.minLength) {
mo.textContent = me.tooShort;
return;
}
if (me.passTwice && mi.value !== mj.value) {
mo.textContent = t("passwordsDoNotMatch");
return;
}
mK({ password: mi.value, encrypt: true });
};
const mH = () => mK(null);
const mI = (mJ) => {
if (mJ.key === "Escape")
mH();
else if (mJ.key === "Enter" && mJ.target.tagName === "INPUT")
mG();
};
const mK = (mL) => {
mf.hidden = true;
mm.forEach(([mM]) => mM.removeEventListener("click", mA));
mg.removeEventListener("change", mz);
mp.removeEventListener("click", mG);
mq.removeEventListener("click", mH);
mf.removeEventListener("keydown", mI);
mi.value = "";
mj.value = "";
mv();
my(mL);
};
mm.forEach(([mN]) => mN.addEventListener("click", mA));
mg.addEventListener("change", mz);
mp.addEventListener("click", mG);
mq.addEventListener("click", mH);
mf.addEventListener("keydown", mI);
mf.hidden = false;
(mr() && !mk.hidden ? mi : mp).focus();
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
const mO = await askDialog(BACKUP_DIALOG);
if (!mO)
return;
try {
const { files: mP, missing: mQ } = await backupFiles();
if (mP.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mQ)
alert(t(mQ === 1 ? "missingOne" : "missingMany").replace("{n}", mQ));
const mR = new Date();
const mS = (mT) => String(mT).padStart(2, "0");
const mU = mS(mR.getDate()) + mS(mR.getMonth() + 1) + mR.getFullYear() + mS(mR.getHours()) + mS(mR.getMinutes()) + mS(mR.getSeconds());
const mV = makeZip(mP.map(([mW, mX]) => ({ name: mW, data: mX })));
let mY;
if (mO.encrypt) {
const mZ = await encryptBackup(new Uint8Array(await mV.arrayBuffer()), mO.password);
mY = new File([mZ], "lainBackup_" + mU + ".enc", { type: "application/octet-stream" });
}
else {
mY = new File([mV], "lainBackup_" + mU + ".zip", { type: "application/zip" });
}
await shareOrDownload(mY);
}
catch (m_) {
alert(t("backupFailed") + (m_ && m_.message ? m_.message : m_));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(m$) {
const na = new DataView(m$.buffer, m$.byteOffset, m$.byteLength);
const nb = 1024 * 1024 * 1024;
let nc = nb;
let nd = -1;
for (let ne = m$.length - 22; ne >= Math.max(0, m$.length - 22 - 65557); ne--) {
if (na.getUint32(ne, true) === 0x06054b50) {
nd = ne;
break;
}
}
if (nd < 0)
throw new Error(t("notBackupZip"));
const nf = na.getUint16(nd + 10, true);
let ng = na.getUint32(nd + 16, true);
const nh = new TextDecoder();
const ni = new Map();
const nj = (nk, nm) => { if (nk < 0 || nk + nm > m$.length)
throw new Error(t("zipDamaged")); };
for (let nn = 0; nn < nf; nn++) {
nj(ng, 46);
if (na.getUint32(ng, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const no = na.getUint16(ng + 10, true);
const np = na.getUint32(ng + 20, true);
const nq = na.getUint32(ng + 24, true);
if (nq > nc)
throw new Error(t("backupTooLarge"));
const nr = na.getUint16(ng + 28, true);
const ns = na.getUint16(ng + 30, true);
const nt = na.getUint16(ng + 32, true);
const nu = na.getUint32(ng + 42, true);
nj(ng + 46, nr);
const nv = nh.decode(m$.subarray(ng + 46, ng + 46 + nr));
ng += 46 + nr + ns + nt;
nj(nu, 30);
if (na.getUint32(nu, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nw = nu + 30 + na.getUint16(nu + 26, true) + na.getUint16(nu + 28, true);
nj(nw, np);
const nx = m$.subarray(nw, nw + np);
if (no === 0) {
nc -= nx.length;
ni.set(nv, nx);
}
else if (no === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const ny = new Blob([nx]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nz = [];
let nA = 0;
for (;;) {
const { done: nB, value: nC } = await ny.read();
if (nB)
break;
nA += nC.length;
if (nA > nq || nA > nc)
throw new Error(t("zipDamagedLarge"));
nz.push(nC);
}
nc -= nA;
const nD = new Uint8Array(nA);
let nE = 0;
for (const nF of nz) {
nD.set(nF, nE);
nE += nF.length;
}
ni.set(nv, nD);
}
else
throw new Error(t("compressionUnsupported"));
}
return ni;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nG) {
const nH = nG.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nI) => signatureMatches(nH, nI)) || null;
}
function backupMime(nJ) {
const nK = nJ.slice(nJ.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nK] || "application/octet-stream";
}
function bytesToDataUrl(nL, nM) {
return new Promise((nN, nO) => {
const nP = new FileReader();
nP.onload = () => nN(nP.result);
nP.onerror = () => nO(nP.error);
nP.readAsDataURL(new Blob([nL], { type: nM }));
});
}
async function restoreBackup(nQ) {
try {
let nR = new Uint8Array(await nQ.arrayBuffer());
if (isEncryptedBackup(nR)) {
const nS = new DataView(nR.buffer, nR.byteOffset, nR.byteLength).getUint32(8, false);
if (nS < BACKUP_MIN_ITERATIONS || nS > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nT = "";
for (;;) {
const nU = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nT });
if (!nU)
return;
try {
nR = await decryptBackup(nR, nU.password);
break;
}
catch (nV) {
if (!nV.wrongPassword)
throw nV;
nT = nV.message;
}
}
}
const nW = await readZip(nR);
const nX = loadEntries();
const nY = new Set(nX.map((nZ) => nZ.ls).filter(Boolean));
const n_ = new TextDecoder();
const n$ = [];
const oa = [];
const ob = new Map();
const oc = [];
let od = 0;
const oe = (of) => {
if (!ob.has(of))
ob.set(of, { id: of, text: "", media: {} });
return ob.get(of);
};
for (const [og, oh] of nW) {
let oi;
if (og.includes("..") || og.startsWith("/")) {
od += 1;
continue;
}
if ((oi = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(og))) {
const oj = oi[1], ol = oi[2];
const om = new Date(+oj.slice(4), +oj.slice(2, 4) - 1, +oj.slice(0, 2), +ol.slice(0, 2), +ol.slice(2, 4), +ol.slice(4, 6));
const oo = n_.decode(oh);
const op = await openText(oo);
const oq = og.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(op);
if (nY.has(oq))
continue;
n$.push([oq, oo]);
oa.push({ time: now(om), text: op, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oq });
}
else if ((oi = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(og))) {
oe(oi[1]).text = n_.decode(oh);
}
else if ((oi = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(og))) {
oe(oi[1]).media[oi[2]] = { bytes: oh, name: og.slice(og.lastIndexOf("/") + 1) };
}
else if ((oi = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(og))) {
oc.push([oi[2], oi[1], oh]);
}
else {
od += 1;
}
}
const or = [];
for (const os of [...ob.keys()].sort()) {
const ot = ob.get(os);
const ou = { time: now(), text: await openText(ot.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const ov = ot.media;
if (ov.picture)
ou.photo = await bytesToDataUrl(ov.picture.bytes, backupMime(ov.picture.name));
if (ov.video)
ou.video = await bytesToDataUrl(ov.video.bytes, backupMime(ov.video.name));
if (ov.sound) {
ou.audio = await bytesToDataUrl(ov.sound.bytes, backupMime(ov.sound.name));
ou.audioName = ov.sound.name;
}
if (ov.pdf) {
ou.pdf = await bytesToDataUrl(ov.pdf.bytes, "application/pdf");
ou.pdfName = "PDF from backup";
}
or.push(ou);
}
let ow = 0;
for (const [ox, oy] of n$) {
await LainDB.put(ox, oy, "scripts");
ow += 1;
}
for (const [oz, oA, oB] of oc) {
let oC = oz;
if (oA !== "lm")
oC = oz.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oA === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oz))
continue;
const oD = sniffMime(oB) || backupMime(oz);
const oE = mediaEndingOf(oD);
if (!oE)
continue;
oC = oz.slice(0, oz.lastIndexOf(".")) + oE;
}
const oF = await LainDB.get(oC, oA).catch(() => undefined);
if (oF !== undefined)
continue;
if (oA === "lm") {
const oG = sniffMime(oB) || backupMime(oz);
await LainDB.put(oC, { mime: oG, data: new Blob([oB], { type: oG }) }, "lm");
}
else
await LainDB.put(oC, n_.decode(oB), oA);
ow += 1;
}
const oH = [...oa, ...or];
if (oH.length > 0) {
if (!saveEntries(nX.concat(oH), () => renderList()))
return;
renderList();
}
const oI = [];
oI.push(t(oH.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oH.length));
oI.push(t(ow === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", ow));
if (od)
oI.push(t(od === 1 ? "skippedOne" : "skippedMany").replace("{n}", od));
alert(oI.join(", ") + ".");
}
catch (oJ) {
alert(t("restoreFailed") + (oJ && oJ.message ? oJ.message : oJ));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oK = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oK)
restoreBackup(oK);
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
const fileSvg = (oL) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + oL + "</svg>";
const FILE_ICONS = {
archive: fileSvg('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><line x1="10" y1="13" x2="14" y2="13"/>'),
blog: BLOG_ICON,
code: fileSvg('<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="4" x2="10" y2="20"/>'),
mail: MAIL_ICON,
music: fileSvg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
pdf: fileSvg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="14 3 14 9 20 9"/><text x="12" y="18" text-anchor="middle" font-size="5" font-family="sans-serif" fill="currentColor" stroke="none">PDF</text>'),
picture: fileSvg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'),
text: fileSvg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="14 3 14 9 20 9"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/>'),
video: fileSvg('<rect x="3" y="6" width="13" height="12" rx="2"/><polygon points="16 10 21 7 21 17 16 14"/>'),
web: fileSvg('<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>')
};
const GROUP_ICON = { archive: "archive", blog: "blog", codes: "code", mail: "mail", music: "music", pdf: "pdf", pictures: "picture", texts: "text", video: "video", web: "web" };
function fileIconOf(oM) {
const oN = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(oM);
const oO = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
return oO[oN ? oN[1] : ""] || "archive";
}
function iconSpan(oP) {
const oQ = document.createElement("span");
oQ.className = "fileIcon";
oQ.setAttribute("aria-hidden", "true");
oQ.innerHTML = FILE_ICONS[oP];
return oQ;
}
function mediaValue(oR, oS) {
return { mime: mimeOf(oR) || oS, data: oR };
}
const lmAddresses = new Map();
function lmAddress(oT, oU) {
if (!lmAddresses.has(oT)) {
const oV = URL.createObjectURL(oU);
lmAddresses.set(oT, oV);
mediaInfo.set(oV, { key: oT, mime: oU.type, blob: oU });
}
return lmAddresses.get(oT);
}
function codeBlocksOf(oW) {
const oX = String(oW || "").split("\n");
const oY = [];
for (let oZ = 0; oZ < oX.length; oZ++) {
if (oX[oZ].trim() !== "{{")
continue;
const o_ = oX.findIndex((o$, pa) => pa > oZ && o$.trim() === "}}");
if (o_ > oZ) {
oY.push(oX.slice(oZ + 1, o_).join("\n"));
oZ = o_;
}
}
return oY;
}
async function backupEntryOf(pb, pc, pd) {
const pe = SCRIPT_GROUPS[pb];
const pf = new TextEncoder();
if (pc.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pc, pf.encode(await sealText(String(pd)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pc))
return ["ScriptFiles/lm/" + pc, await bytesOf(pd.data)];
const pg = await LainDB.get(pc, pe.store).catch(() => undefined);
if (pg === undefined || pg === null)
return null;
if (typeof pg === "string") {
const ph = pe.store === "scripts" && loadEntries().some((pi) => pi.ls === pc);
return [(ph ? "posts/" : "ScriptFiles/" + pe.store + "/") + pc, pf.encode(pg)];
}
return ["ScriptFiles/" + pe.store + "/" + pc, await bytesOf(pg.data)];
}
async function groupRows(pj) {
const pk = SCRIPT_GROUPS[pj];
let pl = [];
try {
pl = await LainDB.all(pk.store);
}
catch {
pl = [];
}
if (pk.ending)
pl = pl.filter(([pm]) => pm.endsWith(pk.ending));
const pn = new Set(loadEntries().filter((po) => po.ls && capsuleLocked(po.text)).map((pp) => pp.ls));
pl = pl.filter(([pq]) => !pn.has(pq));
pl = await Promise.all(pl.map(async ([pr, ps]) => [pr, typeof ps === "string" ? await openText(ps) : ps]));
pl = pl.map(([pu, pv]) => [pu, pv && pv.data instanceof Blob ? { mime: pv.mime, data: lmAddress(pu, pv.data) } : pv]);
pl.sort((pw, py) => (lsSortKey(pw[0]) < lsSortKey(py[0]) ? 1 : -1));
const pz = pk.fromPosts;
if (!pz)
return pl;
const pA = [];
for (const pB of loadEntries().reverse()) {
if (capsuleLocked(pB.text))
continue;
const pC = pB.time || "";
if (pz === "code") {
codeBlocksOf(pB.text).forEach((pD) => pA.push(["Code in post " + pC + ".lcode", pD]));
continue;
}
if (pz === "picture" && safeMedia(pB.photo, "image"))
pA.push(["Picture in post " + pC + ".lpic", mediaValue(pB.photo, "image/jpeg")]);
if (pz === "video" && safeMedia(pB.video, "video"))
pA.push(["Video in post " + pC + ".lvideo", Object.assign(mediaValue(pB.video, "video/mp4"), { thumb: pB.videoThumb || null })]);
if (pz === "pdf" && safePdf(pB.pdf))
pA.push(["PDF in post " + pC + ".lpdf", mediaValue(pB.pdf, "application/pdf")]);
if (pz === "music" && safeMedia(pB.audio, "audio"))
pA.push(["Music in post " + pC + ".lmusic", Object.assign(mediaValue(pB.audio, "audio/mpeg"), { thumb: pB.audioCover || null })]);
}
return [...pA, ...pl];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pE, pF) => {
pE.forEach((pG) => {
if (!pG.isIntersecting)
return;
pF.unobserve(pG.target);
pG.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pH, pI) {
return new Promise((pJ, pK) => {
const pL = new Image();
pL.onload = () => {
const pM = Math.min(1, pI / Math.max(pL.width, pL.height));
const pN = document.createElement("canvas");
pN.width = Math.max(1, Math.round(pL.width * pM));
pN.height = Math.max(1, Math.round(pL.height * pM));
pN.getContext("2d").drawImage(pL, 0, 0, pN.width, pN.height);
pJ(pN.toDataURL("image/jpeg", 0.8));
};
pL.onerror = () => pK(new Error("no picture"));
pL.src = pH;
});
}
function thumbOf(pO) {
if (!thumbCache.has(pO.data)) {
const pP = String(pO.mime || "");
let pQ;
if (pP.startsWith("image/"))
pQ = Promise.resolve(pO.data);
else if (pP.startsWith("video/"))
pQ = pO.thumb ? Promise.resolve(pO.thumb) : posterFor(pO.data).catch(() => videoPlaceholder());
else if (pP.startsWith("audio/"))
pQ = pO.thumb ? Promise.resolve(pO.thumb) : audioPlaceholder();
else
pQ = lainPdfCache.has(pO.data) ? Promise.resolve(lainPdfCache.get(pO.data)) : renderFirstPage(pO.data).then((pR) => { lainPdfCache.set(pO.data, pR); return pR; });
const pS = pQ.then((pT) => scaleTo(pT, 120));
pS.catch(() => thumbCache.delete(pO.data));
thumbCache.set(pO.data, pS);
}
return thumbCache.get(pO.data);
}
function makeThumb(pU) {
const pV = document.createElement("div");
pV.className = "scriptThumb";
pV.setAttribute("aria-hidden", "true");
const pW = String(pU.mime || "").startsWith("video/") ? t("kindVideo") : String(pU.mime || "").startsWith("image/") ? t("kindPicture") : String(pU.mime || "").startsWith("audio/") ? t("music") : "PDF";
pV.__run = () => {
thumbOf(pU).then((pX) => {
const pY = document.createElement("img");
pY.alt = "";
pY.src = pX;
pV.replaceChildren(pY);
}).catch(() => { pV.textContent = pW; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pV);
else
pV.__run();
return pV;
}
function previewOf(pZ, p_) {
if (typeof p_ === "object") {
const p$ = String(p_.mime || "");
return p$.startsWith("video/") ? t("kindVideo") : p$.startsWith("image/") ? t("kindPicture") : p$.startsWith("audio/") ? t("music") : "PDF";
}
const qa = String(p_).split("\n").map((qb) => qb.trim()).filter((qc) => qc && qc !== "{{" && qc !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qd = qa || "(empty)";
return pZ.endsWith(".lcode") ? t("codeColon") + qd : qd;
}
async function groupSendEntries(qe) {
const qf = [];
for (const [qg, qh] of await groupRows(qe)) {
const qi = await backupEntryOf(qe, qg, qh);
if (qi)
qf.push(qi);
}
return qf;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qj of Object.keys(SCRIPT_GROUPS)) {
const qk = (await groupRows(qj)).length;
const ql = document.createElement("div");
ql.className = "scriptGroup groupRow";
const qm = document.createElement("button");
qm.type = "button";
qm.className = "groupOpen";
qm.append(iconSpan(GROUP_ICON[qj]), document.createTextNode(SCRIPT_GROUPS[qj].title + " (" + qk + ")"));
qm.addEventListener("click", () => { scriptsGroup = qj; fillScripts(); });
const qn = document.createElement("button");
qn.type = "button";
qn.className = "groupSend";
qn.setAttribute("aria-label", t("sendToDevice"));
qn.innerHTML = CODE_ICON_SEND;
qn.addEventListener("click", () => openSendDevice(() => groupSendEntries(qj)));
ql.append(qm, qn);
scriptsList.appendChild(ql);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qo = await groupRows(scriptsGroup);
if (qo.length === 0) {
const qp = document.createElement("div");
qp.className = "scriptsEmpty";
qp.textContent = t("noFilesHere");
scriptsList.appendChild(qp);
}
let qq = null;
let qs = null;
for (const [qt, qu] of qo) {
const qv = dayOf(qt);
if (qv) {
if (qv.y !== qq) {
const qw = document.createElement("div");
qw.className = "yearMark";
qw.textContent = String(qv.y);
scriptsList.appendChild(qw);
qq = qv.y;
qs = null;
}
const qx = qv.y * 10000 + qv.m * 100 + qv.d;
if (qx !== qs) {
const qy = document.createElement("div");
qy.className = "dayMark";
qy.textContent = dayOnScreen(qv.y, qv.m, qv.d);
scriptsList.appendChild(qy);
qs = qx;
}
}
const qz = typeof qu === "object";
const qA = document.createElement("div");
qA.className = qz ? "scriptRow mediaRow" : "scriptRow";
const qB = document.createElement("div");
qB.className = "scriptMain";
qB.addEventListener("click", () => {
if (qz)
openMediaFile(qt, qu);
else
openScriptFile(qt, qu);
});
const qC = document.createElement("div");
qC.className = "scriptPreview";
qC.textContent = previewOf(qt, qu);
const qD = document.createElement("span");
qD.className = "scriptName";
const qE = document.createElement("span");
qE.className = "scriptFileName";
qE.textContent = qt;
qD.append(qE, iconSpan(fileIconOf(qt)));
qB.append(qC, qD);
const qF = document.createElement("span");
qF.className = "md-codeTools";
const qG = document.createElement("button");
qG.type = "button";
qG.setAttribute("aria-label", t("downloadWord") + qt);
qG.innerHTML = CODE_ICON_DOWNLOAD;
qG.addEventListener("click", async () => {
if (qz) {
const qH = await (await fetch(qu.data)).blob();
shareOrDownload(new File([qH], qt, { type: qu.mime }));
}
else {
shareOrDownload(new File([qu], qt, { type: "text/plain" }));
}
});
qF.appendChild(qG);
if (qz)
qA.append(makeThumb(qu));
qA.append(qB, qF);
scriptsList.appendChild(qA);
}
}
function openScriptFile(qI, qJ) {
const qK = document.createElement("div");
qK.className = "text";
const qL = document.createElement("div");
qL.className = "scriptFileTitle";
qL.textContent = qI;
qK.appendChild(qL);
if (qI.endsWith(".lcode")) {
const qM = document.createElement("code");
qM.textContent = String(qJ);
const qN = document.createElement("pre");
qN.className = "md-code language-arm";
qN.appendChild(qM);
qK.appendChild(codeBox(qN, qM));
}
else {
renderLainScript(qK, String(qJ));
}
openFullPanel(qK);
}
function openMediaFile(qO, qP) {
const qQ = document.createElement("div");
qQ.className = "text";
const qR = document.createElement("div");
qR.className = "scriptFileTitle";
qR.textContent = qO;
qQ.appendChild(qR);
const qS = safeMedia(qP.data, "image");
const qT = safeMedia(qP.data, "video");
const qU = safeMedia(qP.data, "audio");
const qV = safePdf(qP.data);
if (qP.mime.startsWith("video/") && qT) {
const qW = document.createElement("video");
qW.className = "codeFullMedia";
qW.controls = true;
qW.playsInline = true;
qW.src = videoSrc(qT);
qQ.appendChild(qW);
}
else if (qP.mime.startsWith("image/") && qS) {
const qX = document.createElement("img");
qX.className = "codeFullMedia";
qX.alt = qO;
qX.src = qS;
qQ.appendChild(qX);
}
else if (qP.mime.startsWith("audio/") && qU) {
const qY = document.createElement("audio");
qY.controls = true;
qY.src = videoSrc(qU);
qQ.appendChild(qY);
}
else if (qP.mime === "application/pdf" && qV) {
const qZ = document.createElement("iframe");
qZ.className = "scriptPdf";
qZ.title = qO;
qZ.src = qV;
qQ.appendChild(qZ);
}
else {
const q_ = document.createElement("p");
q_.textContent = t("fileNotShown");
qQ.appendChild(q_);
}
openFullPanel(qQ);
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
const q$ = txtInput.files[0];
txtInput.value = "";
if (!q$)
return;
scriptsMsg.textContent = "";
const ra = fileKind(q$);
if (!ra) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (q$.size > ra.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(ra.max / (1024 * 1024) * 10) / 10);
return;
}
if (ra.text) {
const rb = new Uint8Array(await q$.slice(0, 8192).arrayBuffer());
if (rb.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await q$.slice(0, 16).arrayBuffer()), ra.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", ra.mime);
return;
}
try {
const rc = lsNameNow(ra.ext);
if (!ra.text) {
await LainDB.put(rc, { mime: ra.mime, data: new Blob([q$], { type: ra.mime }) }, "lm");
}
else {
await LainDB.put(rc, await q$.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rd) => {
rd.stopPropagation();
const re = plusMenu.hidden;
plusMenu.hidden = !re;
plusBtn.setAttribute("aria-expanded", String(re));
closeSettings();
});
plusMenu.addEventListener("click", (rf) => {
if (rf.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (rg) => {
if (!plusMenu.contains(rg.target) && rg.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rh = document.getElementById("capsuleWrap");
const ri = document.getElementById("capsuleDate");
const rj = document.getElementById("capsuleTime");
const rk = document.getElementById("capsuleError");
const rl = document.getElementById("capsuleOk");
const rm = document.getElementById("capsuleRemove");
const rn = document.getElementById("capsuleCancel");
const ro = capsuleOf(messageBox.value);
ri.value = (ro ? ro.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rj.value = ro && ro.hasTime ? ro.opens.toTimeString().slice(0, 5) : "00:00";
rm.hidden = !ro;
rk.textContent = "";
const rp = () => {
rh.hidden = true;
rl.removeEventListener("click", rq);
rm.removeEventListener("click", rt);
rn.removeEventListener("click", rp);
};
const rq = () => {
const rr = visibleText(messageBox.value);
if (!rr.trim()) {
rk.textContent = t("writeThenTime");
return;
}
const rs = new Date(ri.value + "T" + (rj.value || "00:00"));
if (!ri.value || isNaN(rs.getTime())) {
rk.textContent = t("chooseDate");
return;
}
if (rs.getTime() <= Date.now()) {
rk.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + ri.value + (rj.value ? " " + rj.value : "") + "]\n" + rr;
messageBox.dispatchEvent(new Event("input"));
rp();
};
const rt = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rp();
};
rl.addEventListener("click", rq);
rm.addEventListener("click", rt);
rn.addEventListener("click", rp);
rh.hidden = false;
ri.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(ru) {
const rv = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(ru || "");
if (!rv)
return null;
const rw = MONTH_NAMES.findIndex((rx) => rx.slice(0, 3) === rv[2].slice(0, 3));
return rw < 0 ? null : { year: +rv[3], month: rw };
}
function bookEl(ry, rz, rA) {
const rB = document.createElement(ry);
if (rz)
rB.className = rz;
if (rA !== undefined)
rB.textContent = rA;
return rB;
}
async function printMonthlyBook(rC) {
const [rD, rE] = rC.split("-").map(Number);
const rF = loadEntries().filter((rG) => {
const rH = monthOfTime(rG.time);
return rH && rH.year === rD && rH.month === rE - 1 && !capsuleLocked(rG.text);
});
const rI = document.getElementById("bookError");
if (!rF.length) {
rI.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rE - 1)).replace("{y}", rD);
return false;
}
const rJ = document.getElementById("bookView");
rJ.textContent = "";
const rK = bookEl("div", "bookCover");
rK.appendChild(bookEl("h1", "", "Wired"));
rK.appendChild(bookEl("h2", "", monthOnScreen(rE - 1) + " " + rD));
rK.appendChild(bookEl("p", "", rF.length + (rF.length === 1 ? t("postOne") : t("postMany"))));
rJ.appendChild(rK);
const rL = [];
for (const rM of rF) {
const rN = bookEl("div", "bookPost");
rN.appendChild(bookEl("div", "bookDate", timeOnScreen(rM.time)));
const rO = visibleText(rM.text);
if (rO)
rN.appendChild(bookEl("div", "bookText", rO));
const rP = safeMedia(rM.photo, "image");
if (rP) {
const rQ = document.createElement("img");
rQ.src = rP;
rQ.alt = t("photoFromPost");
rL.push(rQ);
rN.appendChild(rQ);
}
const rR = [];
if (safeMedia(rM.video, "video"))
rR.push(t("videoNotPrinted"));
if (safeMedia(rM.audio, "audio"))
rR.push(t("musicNotPrinted"));
if (safePdf(rM.pdf))
rR.push(t("pdfNotPrinted"));
if (rR.length)
rN.appendChild(bookEl("div", "bookNote", rR.join(" \u00B7 ")));
rJ.appendChild(rN);
}
await Promise.all(rL.map((rS) => (rS.decode ? rS.decode().catch(() => { }) : Promise.resolve())));
const rT = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rJ.textContent = "";
window.removeEventListener("afterprint", rT);
};
window.addEventListener("afterprint", rT);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rU = document.getElementById("bookWrap");
const rV = document.getElementById("bookMonth");
const rW = document.getElementById("bookError");
const rX = document.getElementById("bookOk");
const rY = document.getElementById("bookCancel");
const rZ = new Date();
rV.value = rZ.getFullYear() + "-" + String(rZ.getMonth() + 1).padStart(2, "0");
rW.textContent = "";
rU.hidden = false;
const r_ = () => {
rU.hidden = true;
rX.removeEventListener("click", r$);
rY.removeEventListener("click", r_);
};
const r$ = async () => {
if (!rV.value) {
rW.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rV.value))
r_();
};
rX.addEventListener("click", r$);
rY.addEventListener("click", r_);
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
function durationText(sa) {
const sb = Math.max(0, Math.round(sa));
if (sb < 60)
return t("lessThanMinute");
const sc = Math.floor(sb / 3600);
const sd = Math.round((sb % 3600) / 60);
const se = (sf, sg, sh) => (sf === 1 ? t(sg) : t(sh)).replace("{n}", sf);
if (sc === 0)
return se(sd, "aboutMinuteOne", "aboutMinuteMany");
const si = sd === 60 ? [sc + 1, 0] : [sc, sd];
return se(si[0], "aboutHourOne", "aboutHourMany") + (si[1] ? " " + se(si[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sj, sk) {
const sl = makeZip(sk.map(([sm, sn]) => ({ name: sm, data: sn })));
const so = await encryptBackup(new Uint8Array(await sl.arrayBuffer()), sj);
const sp = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sq) => "0123456789abcdefghijklmnopqrstuvwxyz"[sq % 36]).join("");
return { bytes: so, session: sp };
}
function buildCodes(sr, ss) {
const { bytes: st, session: su } = sr;
const sv = Math.max(1, Math.ceil(st.length / TRANSFER_CHUNK));
const sw = [];
for (let sx = 0; sx < sv; sx++) {
const sy = ss === null
? "WIRED2|" + su + "|" + (sx + 1) + "|" + sv + "|"
: "WIRED3|" + su + "|" + (sx + 1) + "|" + sv + "|" + ss + "|";
const sz = new TextEncoder().encode(sy);
const sA = st.subarray(sx * TRANSFER_CHUNK, (sx + 1) * TRANSFER_CHUNK);
const sB = new Uint8Array(sz.length + sA.length);
sB.set(sz, 0);
sB.set(sA, sz.length);
sw.push(sB);
}
let sC = 0;
for (const sD of sw)
sC = Math.max(sC, makeQr(sD).getModuleCount());
sw.typeNumber = (sC - 17) / 4;
return sw;
}
function clockText(sE) {
const sF = Math.max(0, Math.round(sE));
const sG = Math.floor(sF / 60);
const sH = sF % 60;
if (sG === 0)
return t("secOnly").replace("{s}", sH);
return t("minSec").replace("{m}", sG).replace("{s}", sH);
}
function makeQr(sI, sJ = 0) {
let sK = "";
for (const sL of sI)
sK += String.fromCharCode(sL);
const sM = qrcode(sJ, "L");
sM.addData(sK, "Byte");
sM.make();
return sM;
}
function codeImage(sN, sO) {
return makeQr(sN, sO).createDataURL(6, 4);
}
function codePixels(sP, sQ, sR) {
const sS = sP.getModuleCount();
const sT = new Uint8Array(sR * sR);
const sU = Math.floor((sR - sS * sQ) / 2);
for (let sV = 0; sV < sS; sV++) {
for (let sW = 0; sW < sS; sW++) {
if (!sP.isDark(sV, sW))
continue;
for (let sX = 0; sX < sQ; sX++) {
const sY = (sU + sV * sQ + sX) * sR + sU + sW * sQ;
sT.fill(1, sY, sY + sQ);
}
}
}
return sT;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sZ) => new Promise((s_, s$) => {
const ta = document.createElement("script");
ta.src = sZ;
ta.onload = s_;
ta.onerror = () => s$(new Error("Could not load " + sZ));
document.head.appendChild(ta);
}))).catch((tb) => { qrLibsReady = null; throw tb; });
}
return qrLibsReady;
}
async function openSendDevice(tc) {
const td = typeof tc === "function" ? tc : null;
closeSettings();
const te = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!te)
return;
let tf;
let tg;
try {
await loadQrLibs();
const th = td ? await td() : (await backupFiles()).files;
if (th.length === 0) {
alert(t("noFilesBackup"));
return;
}
tf = await sealBackup(te.password, th);
tg = buildCodes(tf, null);
}
catch (ti) {
alert(t("couldNotMakeCodes") + (ti && ti.message ? ti.message : ti));
return;
}
if (tg.length > 400 && !confirm(t("confirmTransfer").replace("{n}", tg.length).replace("{t}", durationText(tg.length / TRANSFER_START_FPS))))
return;
scriptsOverlay.hidden = true;
const tj = document.getElementById("transferView");
const tk = document.getElementById("transferImg");
const tl = document.getElementById("transferCount");
const tm = document.getElementById("transferTestInfo");
const tn = document.getElementById("transferPlay");
const tp = document.getElementById("transferTest");
const tq = document.getElementById("transferGif");
const tr = document.getElementById("transferVideo");
const ts = document.getElementById("transferFps");
const tt = document.getElementById("transferFpsValue");
const tu = document.getElementById("transferEstimate");
const tv = tg.reduce((tw, ty) => tw + ty.length, 0) / tg.length / 1000;
let tz = TRANSFER_START_FPS;
let tA = 0;
let tB = null;
let tC = -1;
let tD = tg;
let tE = new Map();
const tF = (tG) => {
if (!tE.has(tG))
tE.set(tG, codeImage(tD[tG], tD.typeNumber));
return tE.get(tG);
};
const tH = () => {
tl.textContent = t("frameLine").replace("{i}", tA + 1).replace("{n}", tD.length).replace("{kb}", (tz * tv).toFixed(1)).replace("{t}", clockText(tD.length / tz));
tt.textContent = tz + " fps";
tu.textContent = t(tg.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(tg.length / tz)).replace("{n}", tg.length);
if (tC >= 0)
tm.textContent = t("testStep").replace("{k}", tC + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tz);
};
const tI = (tJ) => {
if (tJ >= tD.length && tC >= 0) {
tO();
return;
}
tA = (tJ + tD.length) % tD.length;
tk.src = tF(tA);
if (tA === tD.length - 1) {
tq.hidden = false;
tr.hidden = tZ().length === 0;
}
tH();
};
const tK = (tL) => {
tn.innerHTML = tL ? ICON_PAUSE : ICON_PLAY;
tn.setAttribute("aria-label", t(tL ? "pause" : "play"));
};
const tM = () => {
clearInterval(tB);
tB = setInterval(() => tI(tA + 1), 1000 / tz);
tK(true);
};
const tN = () => {
clearInterval(tB);
tB = null;
tK(false);
};
const tO = () => {
tC++;
if (tC >= TEST_SPEEDS.length) {
tP(true);
return;
}
tz = TEST_SPEEDS[tC];
ts.value = tz;
tD = buildCodes(tf, tz);
tE = new Map();
tI(0);
tM();
};
const tP = (tQ) => {
tC = -1;
tD = tg;
tE = new Map();
tz = TRANSFER_START_FPS;
ts.value = tz;
tN();
tp.textContent = t("speedTest");
tI(0);
tm.hidden = !tQ;
tm.textContent = tQ ? t("testDone") : "";
};
const tR = () => {
tm.hidden = false;
tp.textContent = t("stopTest");
tC = -1;
tO();
};
const tS = () => {
tN();
tC = -1;
tj.hidden = true;
tk.removeAttribute("src");
tq.hidden = true;
tr.hidden = true;
tm.hidden = true;
tp.textContent = t("speedTest");
};
const tT = async () => {
tq.disabled = true;
tq.textContent = t("preparingGif");
try {
await loadQrLibs();
const tU = (makeQr(tg[0], tg.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tV = await encodeGif(tU, tU, tg.length, Math.max(2, Math.round(100 / tz)), (tW) => codePixels(makeQr(tg[tW], tg.typeNumber), TRANSFER_GIF_SCALE, tU));
ux(tV, "wired-" + tf.session + ".gif");
}
catch (tX) {
alert(t("couldNotMakeGif") + (tX && tX.message ? tX.message : tX));
}
finally {
tq.disabled = false;
tq.textContent = t("downloadGif");
}
};
const tY = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tZ() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tY.filter((t_) => MediaRecorder.isTypeSupported(t_));
}
const t$ = async () => {
const ua = tZ();
if (ua.length === 0) {
alert(t("videoUnsupported"));
return;
}
tr.disabled = true;
tr.textContent = t("preparingVideo");
try {
await loadQrLibs();
const ub = (makeQr(tg[0], tg.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const uc = document.createElement("canvas");
uc.width = ub;
uc.height = ub;
const ud = uc.getContext("2d");
const ue = ud.createImageData(ub, ub);
let uf = null;
let ug = null;
for (const uh of ua) {
try {
uf = new MediaRecorder(uc.captureStream(tz), { mimeType: uh, videoBitsPerSecond: 8000000 });
ug = uh;
break;
}
catch { }
}
if (!uf)
throw new Error(t("videoUnsupported"));
const ui = [];
uf.ondataavailable = (uj) => { if (uj.data && uj.data.size)
ui.push(uj.data); };
const uk = new Promise((ul) => { uf.onstop = ul; });
uf.start();
const um = 1000 / tz;
const un = performance.now();
for (let uo = 0; uo < tg.length; uo++) {
await new Promise((up) => setTimeout(up, Math.max(0, un + uo * um - performance.now())));
const uq = codePixels(makeQr(tg[uo], tg.typeNumber), TRANSFER_VIDEO_SCALE, ub);
const ur = ue.data;
for (let us = 0; us < uq.length; us++) {
const ut = uq[us] ? 0 : 255;
ur[us * 4] = ut;
ur[us * 4 + 1] = ut;
ur[us * 4 + 2] = ut;
ur[us * 4 + 3] = 255;
}
ud.putImageData(ue, 0, 0);
}
await new Promise((uu) => setTimeout(uu, um));
uf.stop();
await uk;
const uv = ug.startsWith("video/mp4") ? "mp4" : "webm";
ux(new Blob(ui, { type: ug.split(";")[0] }), "wired-" + tf.session + "." + uv);
}
catch (uw) {
alert(t("couldNotMakeVideo") + (uw && uw.message ? uw.message : uw));
}
finally {
tr.disabled = false;
tr.textContent = t("downloadVideo");
}
};
const ux = (uy, uz) => {
const uA = URL.createObjectURL(uy);
const uB = document.createElement("a");
uB.href = uA;
uB.download = uz;
document.body.appendChild(uB);
uB.click();
uB.remove();
setTimeout(() => URL.revokeObjectURL(uA), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tI(tA - 1);
document.getElementById("transferNext").onclick = () => tI(tA + 1);
tn.onclick = () => (tB ? tN() : tM());
tp.onclick = () => (tC >= 0 ? tP(false) : tR());
ts.oninput = () => {
if (tC >= 0) {
ts.value = tz;
return;
}
tz = Number(ts.value);
tH();
if (tB)
tM();
};
tq.onclick = tT;
tr.onclick = t$;
document.getElementById("transferClose").onclick = tS;
tj.hidden = false;
tq.hidden = true;
tr.hidden = true;
tm.hidden = true;
ts.min = TRANSFER_MIN_FPS;
ts.max = TRANSFER_MAX_FPS;
ts.value = TRANSFER_START_FPS;
tI(0);
tM();
}
async function openReceiveDevice() {
closeSettings();
const uC = document.getElementById("receiveView");
const uD = document.getElementById("receiveVideo");
const uE = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uF) {
alert(t("cannotUseCamera"));
return;
}
let uG;
try {
uG = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uH = document.createElement("canvas");
const uI = uH.getContext("2d", { willReadFrequently: true });
const uJ = new Map();
let uK = 0;
let uL = null;
let uM = 0;
let uN = true;
const uO = () => {
uN = false;
uG.getTracks().forEach((uP) => uP.stop());
uD.srcObject = null;
uC.hidden = true;
};
document.getElementById("receiveClose").onclick = uO;
const uQ = async () => {
uO();
let uR;
try {
const uS = [...uJ.keys()].sort((uT, uU) => uT - uU).map((uV) => uJ.get(uV));
uR = new Uint8Array(uS.reduce((uW, uX) => uW + uX.length, 0));
let uY = 0;
for (const uZ of uS) {
uR.set(uZ, uY);
uY += uZ.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uR], "transfer.enc", { type: "application/octet-stream" }));
};
const u_ = [];
let u$ = null;
const va = () => {
const vb = document.getElementById("receivePasses");
vb.replaceChildren();
for (const vc of u_) {
if (!vc.ended || vc.firstIndex !== 1)
continue;
const vd = Math.max(0.001, (vc.last - vc.first) / 1000);
const ve = vc.seen.size > 1 ? (vc.seen.size - 1) / vd : 0;
const vf = document.createElement("li");
vf.textContent = t("passStats")
.replace("{f}", vc.fps ? vc.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vc.seen.size)
.replace("{n}", uM)
.replace("{m}", uM - vc.seen.size)
.replace("{s}", ve.toFixed(1));
vb.appendChild(vf);
}
};
const vg = (vh, vi) => {
const vj = Date.now();
if (!u$ || vh < u$.lastIndex) {
if (u$)
u$.ended = true;
u$ = { fps: vi, seen: new Set(), first: vj, last: vj, lastIndex: 0, firstIndex: vh, ended: false };
u_.push(u$);
va();
}
if (vi !== null)
u$.fps = vi;
if (u$.seen.has(vh))
return;
u$.seen.add(vh);
u$.lastIndex = vh;
u$.last = vj;
};
const vk = () => {
if (!u$ || u$.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", u_.length)
.replace("{r}", u$.seen.size)
.replace("{n}", uM)
.replace("{m}", u$.lastIndex - u$.seen.size);
};
const vl = (vm) => {
const vn = Uint8Array.from(vm);
const vo = new TextDecoder().decode(vn.subarray(0, 48));
const vp = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vo);
const vq = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vo);
const vr = vp || vq;
if (!vr)
return;
const vs = vq ? +vr[4] : null;
const vt = +vr[2];
const vu = +vr[3];
if (uL === null) {
uL = vr[1];
uM = vu;
}
else if (vr[1] !== uL) {
uE.textContent = t("anotherSet");
return;
}
if (vu !== uM || vt < 1 || vt > uM)
return;
vg(vt, vs);
vk();
if (uJ.has(vt))
return;
uJ.set(vt, Uint8Array.from(vn.subarray(vr[0].length)));
if (uJ.size === 1)
uK = Date.now();
const vw = (Date.now() - uK) / 1000;
const vx = uJ.size >= 3 && uJ.size < uM ? " " + t("aboutLeft").replace("{t}", durationText((uM - uJ.size) * vw / uJ.size)) : "";
uE.textContent = t("receivedText").replace("{k}", uJ.size).replace("{n}", uM) + vx;
if (uJ.size === uM && !document.getElementById("receiveMeasure").checked)
uQ();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uC.hidden = false;
uE.textContent = t("lookingForCodes");
uD.srcObject = uG;
try {
await uD.play();
}
catch { }
const vy = () => {
if (!uN)
return;
if (uD.readyState >= 2 && uD.videoWidth) {
const vz = Math.min(1, 640 / uD.videoWidth);
uH.width = Math.round(uD.videoWidth * vz);
uH.height = Math.round(uD.videoHeight * vz);
uI.drawImage(uD, 0, 0, uH.width, uH.height);
const vA = uI.getImageData(0, 0, uH.width, uH.height);
const vB = jsQR(vA.data, vA.width, vA.height);
if (vB && vB.binaryData)
vl(vB.binaryData);
}
setTimeout(vy, SCAN_INTERVAL_MS);
};
vy();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vC) => {
if (vC.target.closest(".langRow"))
return;
if (vC.target.closest("a[download]"))
return;
if (vC.target.closest("a[href$='.html']"))
return;
if (vC.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vD = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vD)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vD);
});
fileInput.addEventListener("change", async () => {
const vE = fileInput.files && fileInput.files[0];
if (!vE)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vE.type === "application/pdf") {
if (vE.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vE);
currentPdfName = vE.name;
previewPdfName.textContent = vE.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vE)) {
await attachSound(vE);
return;
}
if (vE.type.startsWith("video/")) {
if (vE.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vF = await fileToDataUrl(vE);
let vG = null;
try {
vG = await withTimeout(videoThumbnail(vE), 5000);
}
catch {
vG = null;
}
currentVideo = vF;
currentVideoThumb = vG;
previewVideo.src = videoSrc(vF);
if (vG)
previewVideo.poster = vG;
else {
previewVideo.removeAttribute("poster");
posterFor(vF).catch(() => videoPlaceholder()).then((vH) => { if (currentVideo === vF)
previewVideo.poster = vH; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vE);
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
const vI = messageBox.value.trim();
if (!vI && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vJ = loadEntries();
if (editIndex !== null && !vJ[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vK = composerDraft();
const vL = Object.assign({ time: now(), text: vI, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vM = editIndex !== null ? vJ[editIndex] : null;
let vN = null;
if (editIndex !== null && vJ[editIndex]) {
const vO = vJ[editIndex];
const vP = (vO.text || "") !== (vI || "") || (vO.photo || null) !== (currentPhoto || null) || (vO.video || null) !== (currentVideo || null) || (vO.pdf || null) !== (currentPdf || null) || (vO.audio || null) !== (currentAudio || null);
if (vP) {
vL.edited = true;
vJ[editIndex] = vL;
vN = vM;
}
}
else {
vJ.push(vL);
}
if (vJ.includes(vL) && !!vI && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vL.ls = lsNameNow(textEndingOf(vI));
if (!saveEntries(vJ, () => { restoreDraft(vK); renderList(); }))
return false;
if (vJ.includes(vL) && (vL.ls || vN))
keepTextFile(vL, vN);
clearComposer();
renderList(vJ);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vQ) {
editIndex = vQ.editIndex;
messageBox.value = vQ.text;
currentPhoto = vQ.photo;
currentVideo = vQ.video;
currentVideoThumb = vQ.videoThumb;
currentPdf = vQ.pdf;
currentPdfName = vQ.pdfName;
currentAudio = vQ.audio;
currentAudioMeta = vQ.audioMeta;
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
openEditor(vQ.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vR) => {
for (const vS of vR)
for (const vT of vS)
lsNames.add(vT);
}).catch(() => { });
async function moveMediaToBlobs(vU) {
for (const vV of vU) {
if (typeof vV[1] !== "string" || !vV[1].startsWith("data:"))
continue;
vV[1] = dataUrlToBlob(vV[1]);
await LainDB.put(vV[0], vV[1]).catch(() => { });
}
let vW = [];
try {
vW = await LainDB.all("lm");
}
catch {
vW = [];
}
for (const [vX, vY] of vW) {
if (!vY || typeof vY.data !== "string" || !vY.data.startsWith("data:"))
continue;
await LainDB.put(vX, { mime: vY.mime, data: dataUrlToBlob(vY.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vZ) => {
if (vZ) {
mediaOk = true;
await moveMediaToBlobs(vZ);
for (const [v_, v$] of vZ) {
if (v$ instanceof Blob)
addMedia(v_, v$);
}
}
try {
await startPosts(vZ);
}
catch {
postsBackend = "local";
}
renderList();
});
