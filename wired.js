const APP_VERSION = "0.1.245";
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
let safeUrl;
try {
safeUrl = new URL(ey[2]);
}
catch {
eo.appendChild(document.createTextNode(eu));
er = et.index + eu.length;
continue;
}
if (safeUrl.protocol !== "http:" && safeUrl.protocol !== "https:") {
eo.appendChild(document.createTextNode(eu));
er = et.index + eu.length;
continue;
}
ew = document.createElement("a");
ew.href = safeUrl.href;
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
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(h$) {
if (!blogOf(h$))
return null;
const ia = document.createElement("button");
ia.type = "button";
ia.className = "blogHeaderBtn";
ia.setAttribute("aria-label", t("blogPost"));
ia.innerHTML = BLOG_ICON;
return ia;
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
const iC = userPostHeader(Object.assign({}, iw, { text: visibleText(iw.text) }));
iy.appendChild(iC);
if (safeMedia(iw.photo, "image")) {
const iD = document.createElement("img");
iD.src = safeMedia(iw.photo, "image");
iD.alt = t("photoInPost");
iD.className = "postMedia";
iy.classList.add("hasMedia");
iy.appendChild(iD);
}
if (safeMedia(iw.video, "video")) {
const iE = document.createElement("video");
iE.src = videoSrc(safeMedia(iw.video, "video"));
iE.controls = true;
iE.preload = "metadata";
if (safeMedia(iw.videoThumb, "image"))
iE.poster = safeMedia(iw.videoThumb, "image");
else
queuePoster(iE, safeMedia(iw.video, "video"));
iE.playsInline = true;
iE.className = "postVideo postMedia";
iy.classList.add("hasMedia");
iy.appendChild(iE);
}
const iF = pdfLinkFor(iw);
if (iF) {
iy.appendChild(pdfPreviewFor(iw));
iy.appendChild(iF);
}
const iG = audioCardFor(iw);
if (iG)
iy.appendChild(iG);
const iH = visibleText(iw.text);
if (!safeMedia(iw.photo, "image") && !safeMedia(iw.video, "video")) {
const iI = linkPreviewFor(iH);
if (iI)
iy.appendChild(iI);
}
if (iH) {
const iJ = blogOf(iH);
if (iJ)
iy.appendChild(blogHeadFor(iJ));
const iK = document.createElement("div");
iK.className = "text";
renderLainScript(iK, iJ ? iJ.body : iH);
iy.appendChild(iK);
const iL = mailWarningFor(iH);
if (iL)
iy.appendChild(iL);
}
iy.appendChild(postToolsFooter(iC.toolsRow, iw, ix));
if (iw.emojis && iw.emojis.length) {
const iM = document.createElement("div");
iM.className = "emojis";
iM.textContent = iw.emojis.join(" ");
iy.appendChild(iM);
}
ir.appendChild(makeSwipeable(iy, () => deleteEntry(ix), () => editEntry(ix)));
});
postList.appendChild(ir);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iN) {
editArea.value = iN;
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
function editEntry(iO) {
const iP = loadEntries()[iO];
if (!iP)
return;
editIndex = iO;
const iQ = [iP.text || "", ...(iP.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iP.photo || null;
currentVideo = iP.video || null;
currentVideoThumb = safeMedia(iP.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iP.pdf) || null;
currentPdfName = iP.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iP.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iP.audioName || "", title: iP.audioTitle || "", artist: iP.audioArtist || "", album: iP.audioAlbum || "", year: iP.audioYear || "", duration: iP.audioDuration || 0, cover: safeMedia(iP.audioCover, "image") || null } : null;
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
openEditor(iQ);
}
function deleteEntry(iR) {
const iS = loadEntries();
const iT = iS[iR];
iS.splice(iR, 1);
const iU = () => { if (iT && iT.ls)
LainDB.del(iT.ls, "scripts").catch(() => { }); };
saveEntries(iS, () => renderList(), iU);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iV = messageBox.scrollHeight;
const iW = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iV, iW) + "px";
messageBox.style.overflowY = iV > iW ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iX = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iX;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iY) {
const iZ = iY || new Date();
const i_ = iZ.toLocaleDateString("en-GB", { weekday: "short" });
const i$ = iZ.toLocaleDateString("en-GB", { month: "short" });
const ja = iZ.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return i_ + " " + iZ.getDate() + ". " + i$ + " " + iZ.getFullYear() + " @ " + ja;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jb) { return jb.charAt(0).toUpperCase() + jb.slice(1); }
function dateTextOnScreen(jc) {
if (isEnglish())
return now(jc);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jc);
}
function timeOnScreen(jd) {
const je = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jd || "");
const jf = je ? MONTHS_EN.indexOf(je[2]) : -1;
if (!je || jf < 0 || isEnglish())
return jd;
const jg = (+je[4] % 12) + (je[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+je[3], jf, +je[1], jg, +je[5]));
}
function monthOnScreen(jh) {
if (isEnglish())
return MONTH_NAMES[jh];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jh, 1)));
}
function dayOnScreen(ji, jj, jk) {
if (isEnglish())
return jk + " " + MONTHS_EN[jj - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(ji, jj - 1, jk));
}
function shrinkPhoto(jl) {
return new Promise((jm, jn) => {
const jo = URL.createObjectURL(jl);
const jp = new Image();
jp.onload = () => {
const jq = 900;
const jr = Math.min(1, jq / Math.max(jp.width, jp.height));
const js = document.createElement("canvas");
js.width = Math.round(jp.width * jr);
js.height = Math.round(jp.height * jr);
const jt = js.getContext("2d");
jt.fillStyle = "#ffffff";
jt.fillRect(0, 0, js.width, js.height);
jt.drawImage(jp, 0, 0, js.width, js.height);
URL.revokeObjectURL(jo);
jm(js.toDataURL("image/jpeg", 0.8));
};
jp.onerror = () => { URL.revokeObjectURL(jo); jn(); };
jp.src = jo;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const ju = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!ju && !searchOnlyEdited)
return;
const jv = loadEntries().map((jw, jx) => ({ e: jw, i: jx })).filter(({ e: jy }) => {
if (searchOnlyEdited && !jy.edited)
return false;
if (capsuleLocked(jy.text))
return false;
if (!ju)
return true;
const jz = jy.pdf ? " open pdf " + (jy.pdfName || "") : "";
const jA = jy.audio ? " " + [jy.audioTitle, jy.audioArtist, jy.audioAlbum].filter(Boolean).join(" ") : "";
const jB = ((jy.time || "") + " " + visibleText(jy.text) + " " + (jy.emojis || []).join(" ") + jz + jA).toLowerCase();
return jB.includes(ju);
});
if (jv.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jv.forEach(({ e: jC, i: jD }) => {
const jE = document.createElement("div");
jE.className = "entry";
const jF = userPostHeader(Object.assign({}, jC, { text: visibleText(jC.text) }));
jE.appendChild(jF);
if (safeMedia(jC.photo, "image")) {
const jG = document.createElement("img");
jG.src = safeMedia(jC.photo, "image");
jG.alt = t("photoInPost");
jG.className = "postMedia";
jE.classList.add("hasMedia");
jE.appendChild(jG);
}
if (safeMedia(jC.video, "video")) {
const jH = document.createElement("video");
jH.src = videoSrc(safeMedia(jC.video, "video"));
jH.controls = true;
jH.preload = "metadata";
if (safeMedia(jC.videoThumb, "image"))
jH.poster = safeMedia(jC.videoThumb, "image");
else
queuePoster(jH, safeMedia(jC.video, "video"));
jH.playsInline = true;
jH.className = "postVideo postMedia";
jE.classList.add("hasMedia");
jE.appendChild(jH);
}
const jI = pdfLinkFor(jC);
if (jI) {
jE.appendChild(pdfPreviewFor(jC));
jE.appendChild(jI);
}
const jJ = audioCardFor(jC);
if (jJ)
jE.appendChild(jJ);
const jK = visibleText(jC.text);
if (!safeMedia(jC.photo, "image") && !safeMedia(jC.video, "video")) {
const jL = linkPreviewFor(jK);
if (jL)
jE.appendChild(jL);
}
if (jK) {
const jM = blogOf(jK);
if (jM)
jE.appendChild(blogHeadFor(jM));
const jN = document.createElement("div");
jN.className = "text";
renderLainScript(jN, jM ? jM.body : jK);
jE.appendChild(jN);
const jO = mailWarningFor(jK);
if (jO)
jE.appendChild(jO);
}
jE.appendChild(postToolsFooter(jF.toolsRow, jC, jD));
if (jC.emojis && jC.emojis.length) {
const jP = document.createElement("div");
jP.className = "emojis";
jP.textContent = jC.emojis.join(" ");
jE.appendChild(jP);
}
searchList.appendChild(makeSwipeable(jE, () => { deleteEntry(jD); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jD); }));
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
const jQ = localStorage.getItem(THEME_KEY);
return jQ && Object.prototype.hasOwnProperty.call(THEME_LOOK, jQ) ? jQ : null;
}
catch {
return null;
}
}
function currentMode() {
const jR = document.documentElement.getAttribute("data-theme");
if (jR)
return jR;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jS) {
const jT = document.documentElement;
if (jS)
jT.setAttribute("data-theme", THEME_LOOK[jS]);
else
jT.removeAttribute("data-theme");
try {
if (jS)
localStorage.setItem(THEME_KEY, jS);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jU = currentMode();
themeBtn.innerHTML = jU === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jU === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jU === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jV) { }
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
navBtn.addEventListener("click", (jW) => {
jW.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jX) {
return jX.slice(4, 8) + jX.slice(2, 4) + jX.slice(0, 2) + jX.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jY, jZ) {
const j_ = (j$, ka) => ka.every((kb, kc) => jY[j$ + kc] === kb);
const kd = (ke, kf) => [...kf].every((kg, kh) => jY[ke + kh] === kg.charCodeAt(0));
if (jZ === "image/jpeg")
return j_(0, [0xff, 0xd8, 0xff]);
if (jZ === "image/png")
return j_(0, [0x89, 0x50, 0x4e, 0x47]);
if (jZ === "image/gif")
return kd(0, "GIF8");
if (jZ === "image/webp")
return kd(0, "RIFF") && kd(8, "WEBP");
if (jZ === "image/heic")
return kd(4, "ftyp");
if (jZ === "application/pdf")
return kd(0, "%PDF");
if (jZ === "video/webm")
return j_(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jZ.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((ki) => kd(4, ki));
return false;
}
function mediaEndingOf(kj) {
if (kj === "application/pdf")
return ".lpdf";
if (kj.startsWith("image/"))
return ".lpic";
if (kj.startsWith("video/"))
return ".lvideo";
if (kj.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kk) {
const kl = kk.name.includes(".") ? kk.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kl))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kl))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const km = MEDIA_MIME[kl];
if (!km)
return null;
const kn = km === "application/pdf" ? MAX_PDF_BYTES : km.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(km), mime: km, max: kn, text: false };
}
async function renameLsFiles(ko) {
let kp = false;
const kq = new Map();
for (const kr of ko) {
if (typeof kr.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kr.ls))
continue;
const ks = kr.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kr.text);
if (ks === kr.ls)
continue;
kq.set(kr.ls, ks);
kr.ls = ks;
kp = true;
}
const kt = [];
for (const ku of ["scripts", "LainArchive"]) {
const kv = (await LainDB.keys(ku)).filter((kw) => /\.(ls|lt|lc)$/.test(kw) || (ku === "scripts" && kq.has(kw)));
for (const kx of kv) {
const ky = (ku === "scripts" && kq.get(kx)) || kx.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kz = await LainDB.get(kx, ku);
if (kz === undefined)
continue;
await LainDB.put(ky, kz, ku);
kt.push([kx, ku]);
kp = true;
}
}
if (kp)
await LainDB.put(POSTS_KEY, ko, "posts");
for (const [kA, kB] of kt)
await LainDB.del(kA, kB).catch(() => { });
}
async function renameMediaFiles() {
const kC = await LainDB.all("lm");
for (const [kD, kE] of kC) {
if (!kD.endsWith(".lm"))
continue;
const kF = mediaEndingOf(String((kE && kE.mime) || ""));
if (!kF)
continue;
const kG = kD.slice(0, -3) + kF;
await LainDB.put(kG, kE, "lm");
await LainDB.del(kD, "lm");
lsNames.add(kG);
}
}
function makeZip(kH) {
const kI = new TextEncoder();
const kJ = new Uint32Array(256);
for (let kK = 0; kK < 256; kK++) {
let kL = kK;
for (let kM = 0; kM < 8; kM++)
kL = kL & 1 ? 0xEDB88320 ^ (kL >>> 1) : kL >>> 1;
kJ[kK] = kL >>> 0;
}
const kN = (kO) => {
let kP = 0xFFFFFFFF;
for (let kQ = 0; kQ < kO.length; kQ++)
kP = kJ[(kP ^ kO[kQ]) & 0xFF] ^ (kP >>> 8);
return (kP ^ 0xFFFFFFFF) >>> 0;
};
const kR = new Date();
const kS = (kR.getHours() << 11) | (kR.getMinutes() << 5) | (kR.getSeconds() >> 1);
const kT = ((kR.getFullYear() - 1980) << 9) | ((kR.getMonth() + 1) << 5) | kR.getDate();
const kU = [];
const kV = [];
let kW = 0;
for (const kX of kH) {
const kY = kI.encode(kX.name);
const kZ = kN(kX.data);
const k_ = kX.data.length;
const k$ = new DataView(new ArrayBuffer(30));
k$.setUint32(0, 0x04034b50, true);
k$.setUint16(4, 20, true);
k$.setUint16(6, 0x0800, true);
k$.setUint16(8, 0, true);
k$.setUint16(10, kS, true);
k$.setUint16(12, kT, true);
k$.setUint32(14, kZ, true);
k$.setUint32(18, k_, true);
k$.setUint32(22, k_, true);
k$.setUint16(26, kY.length, true);
k$.setUint16(28, 0, true);
kU.push(new Uint8Array(k$.buffer), kY, kX.data);
const la = new DataView(new ArrayBuffer(46));
la.setUint32(0, 0x02014b50, true);
la.setUint16(4, 20, true);
la.setUint16(6, 20, true);
la.setUint16(8, 0x0800, true);
la.setUint16(10, 0, true);
la.setUint16(12, kS, true);
la.setUint16(14, kT, true);
la.setUint32(16, kZ, true);
la.setUint32(20, k_, true);
la.setUint32(24, k_, true);
la.setUint16(28, kY.length, true);
la.setUint16(30, 0, true);
la.setUint16(32, 0, true);
la.setUint16(34, 0, true);
la.setUint16(36, 0, true);
la.setUint32(38, 0, true);
la.setUint32(42, kW, true);
kV.push(new Uint8Array(la.buffer), kY);
kW += 30 + kY.length + k_;
}
const lb = kV.reduce((lc, ld) => lc + ld.length, 0);
const le = new DataView(new ArrayBuffer(22));
le.setUint32(0, 0x06054b50, true);
le.setUint16(8, kH.length, true);
le.setUint16(10, kH.length, true);
le.setUint32(12, lb, true);
le.setUint32(16, kW, true);
return new Blob([...kU, ...kV, new Uint8Array(le.buffer)], { type: "application/zip" });
}
async function bytesOf(lf) {
if (lf instanceof Blob)
return new Uint8Array(await lf.arrayBuffer());
return new Uint8Array(await (await fetch(lf)).arrayBuffer());
}
function extOf(lg, lh) {
const lj = mimeOf(lg);
if (!lj)
return lh;
const lk = lj.split("/")[1] || "bin";
return "." + lk.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(ll, ln) {
const lo = [];
let lp = 0;
const lq = new TextEncoder();
const lr = "post_" + String(ln).padStart(4, "0");
if (ll.text)
lo.push(["posts/" + (ll.ls || lr + ".ltext"), lq.encode(await sealText(ll.text))]);
if (ll.photo && !safeMedia(ll.photo, "image"))
lp += 1;
else if (ll.photo)
lo.push(["posts/" + lr + "_picture" + extOf(ll.photo, ".jpg"), await bytesOf(ll.photo)]);
if (ll.video && !safeMedia(ll.video, "video"))
lp += 1;
else if (ll.video)
lo.push(["posts/" + lr + "_video" + extOf(ll.video, ".mp4"), await bytesOf(ll.video)]);
if (ll.audio && !safeMedia(ll.audio, "audio"))
lp += 1;
else if (ll.audio)
lo.push(["posts/" + lr + "_sound" + extOf(ll.audio, ".mp3"), await bytesOf(ll.audio)]);
if (ll.pdf && !safePdf(ll.pdf))
lp += 1;
else if (ll.pdf)
lo.push(["posts/" + lr + "_pdf.pdf", await bytesOf(ll.pdf)]);
return { files: lo, missing: lp };
}
async function backupFiles() {
const lt = [];
const lu = new TextEncoder();
const lv = loadEntries();
const lw = new Set(lv.map((lx) => lx.ls).filter(Boolean));
let ly = 0;
let lz = 0;
for (const lA of lv) {
lz += 1;
const lB = await postEntriesOf(lA, lz);
lt.push(...lB.files);
ly += lB.missing;
}
for (const lC of ["scripts", "LainArchive", "lm"]) {
let lD = [];
try {
lD = await LainDB.all(lC);
}
catch {
lD = [];
}
for (const [lE, lF] of lD) {
if (lC === "scripts" && lw.has(lE))
continue;
if (lC === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lE))
continue;
const lG = typeof lF === "string" ? lu.encode(lF) : await bytesOf(lF.data);
lt.push(["ScriptFiles/" + lC + "/" + lE, lG]);
}
}
return { files: lt, missing: ly };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lH) {
if (lH.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lH.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lI, lJ, lK, lL) {
const lM = await crypto.subtle.importKey("raw", new TextEncoder().encode(lI), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lJ, iterations: lK, hash: "SHA-256" }, lM, { name: "AES-GCM", length: 256 }, false, [lL]);
}
async function encryptBackup(lN, lO) {
const lP = new Uint8Array(BACKUP_HEADER);
lP.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lP.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lP.subarray(12, 28));
crypto.getRandomValues(lP.subarray(28, 40));
const lQ = await deriveBackupKey(lO, lP.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lR = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lP.subarray(28, 40), additionalData: lP, tagLength: 128 }, lQ, lN));
const lS = new Uint8Array(BACKUP_HEADER + lR.length);
lS.set(lP, 0);
lS.set(lR, BACKUP_HEADER);
return lS;
}
async function decryptBackup(lT, lU) {
if (!isEncryptedBackup(lT))
throw new Error(t("notEncryptedBackup"));
const lV = new DataView(lT.buffer, lT.byteOffset, lT.byteLength);
const lW = lV.getUint32(8, false);
if (lW < BACKUP_MIN_ITERATIONS || lW > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lX = lT.subarray(0, BACKUP_HEADER);
const lY = await deriveBackupKey(lU, lT.subarray(12, 28), lW, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lT.subarray(28, 40), additionalData: lX, tagLength: 128 }, lY, lT.subarray(BACKUP_HEADER)));
}
catch {
const lZ = new Error(t("wrongPassword"));
lZ.wrongPassword = true;
throw lZ;
}
}
function askDialog(l_) {
const l$ = document.getElementById("dialogWrap");
const ma = document.getElementById("dialogCheck");
const mb = document.getElementById("dialogCheckRow");
const mc = document.getElementById("dialogPass");
const md = document.getElementById("dialogPass2");
const me = document.getElementById("dialogPassWrap");
const mf = document.getElementById("dialogPass2Wrap");
const mg = [[document.getElementById("dialogEye"), mc], [document.getElementById("dialogEye2"), md]];
const mh = document.getElementById("dialogNote");
const mi = document.getElementById("dialogError");
const mj = document.getElementById("dialogOk");
const mk = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = l_.title;
document.getElementById("dialogText").textContent = l_.text;
document.getElementById("dialogCheckLabel").textContent = l_.checkLabel || "";
mb.hidden = !l_.checkLabel;
ma.checked = !!l_.checkDefault;
mj.textContent = l_.okLabel;
mk.textContent = t("cancel");
const ml = () => (l_.checkLabel ? ma.checked : true);
const mm = () => {
const mn = ml();
mc.disabled = !mn;
md.disabled = !mn;
me.hidden = !mn;
mf.hidden = !mn || !l_.passTwice;
if (!mn) {
mc.value = "";
md.value = "";
}
mh.textContent = l_.checkLabel ? (mn ? l_.noteOn : l_.noteOff) : "";
mi.textContent = "";
};
const mo = () => mg.forEach(([mp, mq]) => { mq.type = "password"; mp.setAttribute("aria-pressed", "false"); mp.setAttribute("aria-label", mp === mg[0][0] ? t("showPassword") : t("showRepeated")); });
mo();
mm();
mi.textContent = l_.error || "";
return new Promise((mr) => {
const mt = () => mm();
const mu = (mv) => {
const [mw, mx] = mg.find(([my]) => my === mv.currentTarget);
const mz = mx.type === "password";
mx.type = mz ? "text" : "password";
mw.setAttribute("aria-pressed", mz ? "true" : "false");
mw.setAttribute("aria-label", (mw === mg[0][0] ? t(mz ? "hidePassword" : "showPassword") : t(mz ? "hideRepeated" : "showRepeated")));
};
const mA = () => {
if (!ml())
return mE({ password: "", encrypt: false });
if (mc.value.length < l_.minLength) {
mi.textContent = l_.tooShort;
return;
}
if (l_.passTwice && mc.value !== md.value) {
mi.textContent = t("passwordsDoNotMatch");
return;
}
mE({ password: mc.value, encrypt: true });
};
const mB = () => mE(null);
const mC = (mD) => {
if (mD.key === "Escape")
mB();
else if (mD.key === "Enter" && mD.target.tagName === "INPUT")
mA();
};
const mE = (mF) => {
l$.hidden = true;
mg.forEach(([mG]) => mG.removeEventListener("click", mu));
ma.removeEventListener("change", mt);
mj.removeEventListener("click", mA);
mk.removeEventListener("click", mB);
l$.removeEventListener("keydown", mC);
mc.value = "";
md.value = "";
mo();
mr(mF);
};
mg.forEach(([mH]) => mH.addEventListener("click", mu));
ma.addEventListener("change", mt);
mj.addEventListener("click", mA);
mk.addEventListener("click", mB);
l$.addEventListener("keydown", mC);
l$.hidden = false;
(ml() && !me.hidden ? mc : mj).focus();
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
const mI = await askDialog(BACKUP_DIALOG);
if (!mI)
return;
try {
const { files: mJ, missing: mK } = await backupFiles();
if (mJ.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mK)
alert(t(mK === 1 ? "missingOne" : "missingMany").replace("{n}", mK));
const mL = new Date();
const mM = (mN) => String(mN).padStart(2, "0");
const mO = mM(mL.getDate()) + mM(mL.getMonth() + 1) + mL.getFullYear() + mM(mL.getHours()) + mM(mL.getMinutes()) + mM(mL.getSeconds());
const mP = makeZip(mJ.map(([mQ, mR]) => ({ name: mQ, data: mR })));
let mS;
if (mI.encrypt) {
const mT = await encryptBackup(new Uint8Array(await mP.arrayBuffer()), mI.password);
mS = new File([mT], "lainBackup_" + mO + ".enc", { type: "application/octet-stream" });
}
else {
mS = new File([mP], "lainBackup_" + mO + ".zip", { type: "application/zip" });
}
await shareOrDownload(mS);
}
catch (mU) {
alert(t("backupFailed") + (mU && mU.message ? mU.message : mU));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mV) {
const mW = new DataView(mV.buffer, mV.byteOffset, mV.byteLength);
const mX = 1024 * 1024 * 1024;
let mY = mX;
let mZ = -1;
for (let m_ = mV.length - 22; m_ >= Math.max(0, mV.length - 22 - 65557); m_--) {
if (mW.getUint32(m_, true) === 0x06054b50) {
mZ = m_;
break;
}
}
if (mZ < 0)
throw new Error(t("notBackupZip"));
const m$ = mW.getUint16(mZ + 10, true);
let na = mW.getUint32(mZ + 16, true);
const nb = new TextDecoder();
const nc = new Map();
const nd = (ne, nf) => { if (ne < 0 || ne + nf > mV.length)
throw new Error(t("zipDamaged")); };
for (let ng = 0; ng < m$; ng++) {
nd(na, 46);
if (mW.getUint32(na, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nh = mW.getUint16(na + 10, true);
const ni = mW.getUint32(na + 20, true);
const nj = mW.getUint32(na + 24, true);
if (nj > mY)
throw new Error(t("backupTooLarge"));
const nk = mW.getUint16(na + 28, true);
const nm = mW.getUint16(na + 30, true);
const nn = mW.getUint16(na + 32, true);
const no = mW.getUint32(na + 42, true);
nd(na + 46, nk);
const np = nb.decode(mV.subarray(na + 46, na + 46 + nk));
na += 46 + nk + nm + nn;
nd(no, 30);
if (mW.getUint32(no, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nq = no + 30 + mW.getUint16(no + 26, true) + mW.getUint16(no + 28, true);
nd(nq, ni);
const nr = mV.subarray(nq, nq + ni);
if (nh === 0) {
mY -= nr.length;
nc.set(np, nr);
}
else if (nh === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const ns = new Blob([nr]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nt = [];
let nu = 0;
for (;;) {
const { done: nv, value: nw } = await ns.read();
if (nv)
break;
nu += nw.length;
if (nu > nj || nu > mY)
throw new Error(t("zipDamagedLarge"));
nt.push(nw);
}
mY -= nu;
const nx = new Uint8Array(nu);
let ny = 0;
for (const nz of nt) {
nx.set(nz, ny);
ny += nz.length;
}
nc.set(np, nx);
}
else
throw new Error(t("compressionUnsupported"));
}
return nc;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nA) {
const nB = nA.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nC) => signatureMatches(nB, nC)) || null;
}
function backupMime(nD) {
const nE = nD.slice(nD.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nE] || "application/octet-stream";
}
function bytesToDataUrl(nF, nG) {
return new Promise((nH, nI) => {
const nJ = new FileReader();
nJ.onload = () => nH(nJ.result);
nJ.onerror = () => nI(nJ.error);
nJ.readAsDataURL(new Blob([nF], { type: nG }));
});
}
async function restoreBackup(nK) {
try {
let nL = new Uint8Array(await nK.arrayBuffer());
if (isEncryptedBackup(nL)) {
const nM = new DataView(nL.buffer, nL.byteOffset, nL.byteLength).getUint32(8, false);
if (nM < BACKUP_MIN_ITERATIONS || nM > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nN = "";
for (;;) {
const nO = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nN });
if (!nO)
return;
try {
nL = await decryptBackup(nL, nO.password);
break;
}
catch (nP) {
if (!nP.wrongPassword)
throw nP;
nN = nP.message;
}
}
}
const nQ = await readZip(nL);
const nR = loadEntries();
const nS = new Set(nR.map((nT) => nT.ls).filter(Boolean));
const nU = new TextDecoder();
const nV = [];
const nW = [];
const nX = new Map();
const nY = [];
let nZ = 0;
const n_ = (n$) => {
if (!nX.has(n$))
nX.set(n$, { id: n$, text: "", media: {} });
return nX.get(n$);
};
for (const [oa, ob] of nQ) {
let oc;
if (oa.includes("..") || oa.startsWith("/")) {
nZ += 1;
continue;
}
if ((oc = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(oa))) {
const od = oc[1], oe = oc[2];
const of = new Date(+od.slice(4), +od.slice(2, 4) - 1, +od.slice(0, 2), +oe.slice(0, 2), +oe.slice(2, 4), +oe.slice(4, 6));
const og = nU.decode(ob);
const oh = await openText(og);
const oi = oa.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(oh);
if (nS.has(oi))
continue;
nV.push([oi, og]);
nW.push({ time: now(of), text: oh, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oi });
}
else if ((oc = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(oa))) {
n_(oc[1]).text = nU.decode(ob);
}
else if ((oc = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(oa))) {
n_(oc[1]).media[oc[2]] = { bytes: ob, name: oa.slice(oa.lastIndexOf("/") + 1) };
}
else if ((oc = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(oa))) {
nY.push([oc[2], oc[1], ob]);
}
else {
nZ += 1;
}
}
const oj = [];
for (const ol of [...nX.keys()].sort()) {
const om = nX.get(ol);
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
for (const [or, os] of nV) {
await LainDB.put(or, os, "scripts");
oq += 1;
}
for (const [ot, ou, ov] of nY) {
let ow = ot;
if (ou !== "lm")
ow = ot.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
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
await LainDB.put(ow, nU.decode(ov), ou);
oq += 1;
}
const oB = [...nW, ...oj];
if (oB.length > 0) {
if (!saveEntries(nR.concat(oB), () => renderList()))
return;
renderList();
}
const oC = [];
oC.push(t(oB.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oB.length));
oC.push(t(oq === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oq));
if (nZ)
oC.push(t(nZ === 1 ? "skippedOne" : "skippedMany").replace("{n}", nZ));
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
const fileSvg = (oF) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + oF + "</svg>";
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
function fileIconOf(oG) {
const oH = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(oG);
const oI = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
return oI[oH ? oH[1] : ""] || "archive";
}
function iconSpan(oJ) {
const oK = document.createElement("span");
oK.className = "fileIcon";
oK.setAttribute("aria-hidden", "true");
oK.innerHTML = FILE_ICONS[oJ];
return oK;
}
function mediaValue(oL, oM) {
return { mime: mimeOf(oL) || oM, data: oL };
}
const lmAddresses = new Map();
function lmAddress(oN, oO) {
if (!lmAddresses.has(oN)) {
const oP = URL.createObjectURL(oO);
lmAddresses.set(oN, oP);
mediaInfo.set(oP, { key: oN, mime: oO.type, blob: oO });
}
return lmAddresses.get(oN);
}
function codeBlocksOf(oQ) {
const oR = String(oQ || "").split("\n");
const oS = [];
for (let oT = 0; oT < oR.length; oT++) {
if (oR[oT].trim() !== "{{")
continue;
const oU = oR.findIndex((oV, oW) => oW > oT && oV.trim() === "}}");
if (oU > oT) {
oS.push(oR.slice(oT + 1, oU).join("\n"));
oT = oU;
}
}
return oS;
}
async function backupEntryOf(oX, oY, oZ) {
const o_ = SCRIPT_GROUPS[oX];
const o$ = new TextEncoder();
if (oY.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + oY, o$.encode(await sealText(String(oZ)))];
if (/^(Picture|Video|PDF|Music) in post /.test(oY))
return ["ScriptFiles/lm/" + oY, await bytesOf(oZ.data)];
const pa = await LainDB.get(oY, o_.store).catch(() => undefined);
if (pa === undefined || pa === null)
return null;
if (typeof pa === "string") {
const pb = o_.store === "scripts" && loadEntries().some((pc) => pc.ls === oY);
return [(pb ? "posts/" : "ScriptFiles/" + o_.store + "/") + oY, o$.encode(pa)];
}
return ["ScriptFiles/" + o_.store + "/" + oY, await bytesOf(pa.data)];
}
async function groupRows(pd) {
const pe = SCRIPT_GROUPS[pd];
let pf = [];
try {
pf = await LainDB.all(pe.store);
}
catch {
pf = [];
}
if (pe.ending)
pf = pf.filter(([pg]) => pg.endsWith(pe.ending));
const ph = new Set(loadEntries().filter((pi) => pi.ls && capsuleLocked(pi.text)).map((pj) => pj.ls));
pf = pf.filter(([pk]) => !ph.has(pk));
pf = await Promise.all(pf.map(async ([pl, pm]) => [pl, typeof pm === "string" ? await openText(pm) : pm]));
pf = pf.map(([pn, po]) => [pn, po && po.data instanceof Blob ? { mime: po.mime, data: lmAddress(pn, po.data) } : po]);
pf.sort((pp, pq) => (lsSortKey(pp[0]) < lsSortKey(pq[0]) ? 1 : -1));
const pr = pe.fromPosts;
if (!pr)
return pf;
const ps = [];
for (const pu of loadEntries().reverse()) {
if (capsuleLocked(pu.text))
continue;
const pv = pu.time || "";
if (pr === "code") {
codeBlocksOf(pu.text).forEach((pw) => ps.push(["Code in post " + pv + ".lcode", pw]));
continue;
}
if (pr === "picture" && safeMedia(pu.photo, "image"))
ps.push(["Picture in post " + pv + ".lpic", mediaValue(pu.photo, "image/jpeg")]);
if (pr === "video" && safeMedia(pu.video, "video"))
ps.push(["Video in post " + pv + ".lvideo", Object.assign(mediaValue(pu.video, "video/mp4"), { thumb: pu.videoThumb || null })]);
if (pr === "pdf" && safePdf(pu.pdf))
ps.push(["PDF in post " + pv + ".lpdf", mediaValue(pu.pdf, "application/pdf")]);
if (pr === "music" && safeMedia(pu.audio, "audio"))
ps.push(["Music in post " + pv + ".lmusic", Object.assign(mediaValue(pu.audio, "audio/mpeg"), { thumb: pu.audioCover || null })]);
}
return [...ps, ...pf];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((py, pz) => {
py.forEach((pA) => {
if (!pA.isIntersecting)
return;
pz.unobserve(pA.target);
pA.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pB, pC) {
return new Promise((pD, pE) => {
const pF = new Image();
pF.onload = () => {
const pG = Math.min(1, pC / Math.max(pF.width, pF.height));
const pH = document.createElement("canvas");
pH.width = Math.max(1, Math.round(pF.width * pG));
pH.height = Math.max(1, Math.round(pF.height * pG));
pH.getContext("2d").drawImage(pF, 0, 0, pH.width, pH.height);
pD(pH.toDataURL("image/jpeg", 0.8));
};
pF.onerror = () => pE(new Error("no picture"));
pF.src = pB;
});
}
function thumbOf(pI) {
if (!thumbCache.has(pI.data)) {
const pJ = String(pI.mime || "");
let pK;
if (pJ.startsWith("image/"))
pK = Promise.resolve(pI.data);
else if (pJ.startsWith("video/"))
pK = pI.thumb ? Promise.resolve(pI.thumb) : posterFor(pI.data).catch(() => videoPlaceholder());
else if (pJ.startsWith("audio/"))
pK = pI.thumb ? Promise.resolve(pI.thumb) : audioPlaceholder();
else
pK = lainPdfCache.has(pI.data) ? Promise.resolve(lainPdfCache.get(pI.data)) : renderFirstPage(pI.data).then((pL) => { lainPdfCache.set(pI.data, pL); return pL; });
const pM = pK.then((pN) => scaleTo(pN, 120));
pM.catch(() => thumbCache.delete(pI.data));
thumbCache.set(pI.data, pM);
}
return thumbCache.get(pI.data);
}
function makeThumb(pO) {
const pP = document.createElement("div");
pP.className = "scriptThumb";
pP.setAttribute("aria-hidden", "true");
const pQ = String(pO.mime || "").startsWith("video/") ? t("kindVideo") : String(pO.mime || "").startsWith("image/") ? t("kindPicture") : String(pO.mime || "").startsWith("audio/") ? t("music") : "PDF";
pP.__run = () => {
thumbOf(pO).then((pR) => {
const pS = document.createElement("img");
pS.alt = "";
pS.src = pR;
pP.replaceChildren(pS);
}).catch(() => { pP.textContent = pQ; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pP);
else
pP.__run();
return pP;
}
function previewOf(pT, pU) {
if (typeof pU === "object") {
const pV = String(pU.mime || "");
return pV.startsWith("video/") ? t("kindVideo") : pV.startsWith("image/") ? t("kindPicture") : pV.startsWith("audio/") ? t("music") : "PDF";
}
const pW = String(pU).split("\n").map((pX) => pX.trim()).filter((pY) => pY && pY !== "{{" && pY !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pZ = pW || "(empty)";
return pT.endsWith(".lcode") ? t("codeColon") + pZ : pZ;
}
async function groupSendEntries(p_) {
const p$ = [];
for (const [qa, qb] of await groupRows(p_)) {
const qc = await backupEntryOf(p_, qa, qb);
if (qc)
p$.push(qc);
}
return p$;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qd of Object.keys(SCRIPT_GROUPS)) {
const qe = (await groupRows(qd)).length;
const qf = document.createElement("div");
qf.className = "scriptGroup groupRow";
const qg = document.createElement("button");
qg.type = "button";
qg.className = "groupOpen";
qg.append(iconSpan(GROUP_ICON[qd]), document.createTextNode(SCRIPT_GROUPS[qd].title + " (" + qe + ")"));
qg.addEventListener("click", () => { scriptsGroup = qd; fillScripts(); });
const qh = document.createElement("button");
qh.type = "button";
qh.className = "groupSend";
qh.setAttribute("aria-label", t("sendToDevice"));
qh.innerHTML = CODE_ICON_SEND;
qh.addEventListener("click", () => openSendDevice(() => groupSendEntries(qd)));
qf.append(qg, qh);
scriptsList.appendChild(qf);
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
const qy = document.createElement("span");
qy.className = "scriptFileName";
qy.textContent = qm;
qx.append(qy, iconSpan(fileIconOf(qm)));
qv.append(qw, qx);
const qz = document.createElement("span");
qz.className = "md-codeTools";
const qA = document.createElement("button");
qA.type = "button";
qA.setAttribute("aria-label", t("downloadWord") + qm);
qA.innerHTML = CODE_ICON_DOWNLOAD;
qA.addEventListener("click", async () => {
if (qt) {
const qB = await (await fetch(qn.data)).blob();
shareOrDownload(new File([qB], qm, { type: qn.mime }));
}
else {
shareOrDownload(new File([qn], qm, { type: "text/plain" }));
}
});
qz.appendChild(qA);
if (qt)
qu.append(makeThumb(qn));
qu.append(qv, qz);
scriptsList.appendChild(qu);
}
}
function openScriptFile(qC, qD) {
const qE = document.createElement("div");
qE.className = "text";
const qF = document.createElement("div");
qF.className = "scriptFileTitle";
qF.textContent = qC;
qE.appendChild(qF);
if (qC.endsWith(".lcode")) {
const qG = document.createElement("code");
qG.textContent = String(qD);
const qH = document.createElement("pre");
qH.className = "md-code language-arm";
qH.appendChild(qG);
qE.appendChild(codeBox(qH, qG));
}
else {
renderLainScript(qE, String(qD));
}
openFullPanel(qE);
}
function openMediaFile(qI, qJ) {
const qK = document.createElement("div");
qK.className = "text";
const qL = document.createElement("div");
qL.className = "scriptFileTitle";
qL.textContent = qI;
qK.appendChild(qL);
const qM = safeMedia(qJ.data, "image");
const qN = safeMedia(qJ.data, "video");
const qO = safeMedia(qJ.data, "audio");
const qP = safePdf(qJ.data);
if (qJ.mime.startsWith("video/") && qN) {
const qQ = document.createElement("video");
qQ.className = "codeFullMedia";
qQ.controls = true;
qQ.playsInline = true;
qQ.src = videoSrc(qN);
qK.appendChild(qQ);
}
else if (qJ.mime.startsWith("image/") && qM) {
const qR = document.createElement("img");
qR.className = "codeFullMedia";
qR.alt = qI;
qR.src = qM;
qK.appendChild(qR);
}
else if (qJ.mime.startsWith("audio/") && qO) {
const qS = document.createElement("audio");
qS.controls = true;
qS.src = videoSrc(qO);
qK.appendChild(qS);
}
else if (qJ.mime === "application/pdf" && qP) {
const qT = document.createElement("iframe");
qT.className = "scriptPdf";
qT.title = qI;
qT.src = qP;
qK.appendChild(qT);
}
else {
const qU = document.createElement("p");
qU.textContent = t("fileNotShown");
qK.appendChild(qU);
}
openFullPanel(qK);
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
const qV = txtInput.files[0];
txtInput.value = "";
if (!qV)
return;
scriptsMsg.textContent = "";
const qW = fileKind(qV);
if (!qW) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qV.size > qW.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qW.max / (1024 * 1024) * 10) / 10);
return;
}
if (qW.text) {
const qX = new Uint8Array(await qV.slice(0, 8192).arrayBuffer());
if (qX.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qV.slice(0, 16).arrayBuffer()), qW.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qW.mime);
return;
}
try {
const qY = lsNameNow(qW.ext);
if (!qW.text) {
await LainDB.put(qY, { mime: qW.mime, data: new Blob([qV], { type: qW.mime }) }, "lm");
}
else {
await LainDB.put(qY, await qV.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qZ) => {
qZ.stopPropagation();
const q_ = plusMenu.hidden;
plusMenu.hidden = !q_;
plusBtn.setAttribute("aria-expanded", String(q_));
closeSettings();
});
plusMenu.addEventListener("click", (q$) => {
if (q$.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (ra) => {
if (!plusMenu.contains(ra.target) && ra.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rb = document.getElementById("capsuleWrap");
const rc = document.getElementById("capsuleDate");
const rd = document.getElementById("capsuleTime");
const re = document.getElementById("capsuleError");
const rf = document.getElementById("capsuleOk");
const rg = document.getElementById("capsuleRemove");
const rh = document.getElementById("capsuleCancel");
const ri = capsuleOf(messageBox.value);
rc.value = (ri ? ri.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rd.value = ri && ri.hasTime ? ri.opens.toTimeString().slice(0, 5) : "00:00";
rg.hidden = !ri;
re.textContent = "";
const rj = () => {
rb.hidden = true;
rf.removeEventListener("click", rk);
rg.removeEventListener("click", rn);
rh.removeEventListener("click", rj);
};
const rk = () => {
const rl = visibleText(messageBox.value);
if (!rl.trim()) {
re.textContent = t("writeThenTime");
return;
}
const rm = new Date(rc.value + "T" + (rd.value || "00:00"));
if (!rc.value || isNaN(rm.getTime())) {
re.textContent = t("chooseDate");
return;
}
if (rm.getTime() <= Date.now()) {
re.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rc.value + (rd.value ? " " + rd.value : "") + "]\n" + rl;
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
rb.hidden = false;
rc.focus();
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
async function sealBackup(sd, se) {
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
async function openSendDevice(sY) {
const sZ = typeof sY === "function" ? sY : null;
closeSettings();
const s_ = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!s_)
return;
let s$;
let ta;
try {
await loadQrLibs();
const tb = sZ ? await sZ() : (await backupFiles()).files;
if (tb.length === 0) {
alert(t("noFilesBackup"));
return;
}
s$ = await sealBackup(s_.password, tb);
ta = buildCodes(s$, null);
}
catch (tc) {
alert(t("couldNotMakeCodes") + (tc && tc.message ? tc.message : tc));
return;
}
if (ta.length > 400 && !confirm(t("confirmTransfer").replace("{n}", ta.length).replace("{t}", durationText(ta.length / TRANSFER_START_FPS))))
return;
scriptsOverlay.hidden = true;
const td = document.getElementById("transferView");
const te = document.getElementById("transferImg");
const tf = document.getElementById("transferCount");
const tg = document.getElementById("transferTestInfo");
const th = document.getElementById("transferPlay");
const ti = document.getElementById("transferTest");
const tj = document.getElementById("transferGif");
const tk = document.getElementById("transferVideo");
const tl = document.getElementById("transferFps");
const tm = document.getElementById("transferFpsValue");
const tn = document.getElementById("transferEstimate");
const tp = ta.reduce((tq, tr) => tq + tr.length, 0) / ta.length / 1000;
let ts = TRANSFER_START_FPS;
let tt = 0;
let tu = null;
let tv = -1;
let tw = ta;
let ty = new Map();
const tz = (tA) => {
if (!ty.has(tA))
ty.set(tA, codeImage(tw[tA], tw.typeNumber));
return ty.get(tA);
};
const tB = () => {
tf.textContent = t("frameLine").replace("{i}", tt + 1).replace("{n}", tw.length).replace("{kb}", (ts * tp).toFixed(1)).replace("{t}", clockText(tw.length / ts));
tm.textContent = ts + " fps";
tn.textContent = t(ta.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(ta.length / ts)).replace("{n}", ta.length);
if (tv >= 0)
tg.textContent = t("testStep").replace("{k}", tv + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", ts);
};
const tC = (tD) => {
if (tD >= tw.length && tv >= 0) {
tI();
return;
}
tt = (tD + tw.length) % tw.length;
te.src = tz(tt);
if (tt === tw.length - 1) {
tj.hidden = false;
tk.hidden = tT().length === 0;
}
tB();
};
const tE = (tF) => {
th.innerHTML = tF ? ICON_PAUSE : ICON_PLAY;
th.setAttribute("aria-label", t(tF ? "pause" : "play"));
};
const tG = () => {
clearInterval(tu);
tu = setInterval(() => tC(tt + 1), 1000 / ts);
tE(true);
};
const tH = () => {
clearInterval(tu);
tu = null;
tE(false);
};
const tI = () => {
tv++;
if (tv >= TEST_SPEEDS.length) {
tJ(true);
return;
}
ts = TEST_SPEEDS[tv];
tl.value = ts;
tw = buildCodes(s$, ts);
ty = new Map();
tC(0);
tG();
};
const tJ = (tK) => {
tv = -1;
tw = ta;
ty = new Map();
ts = TRANSFER_START_FPS;
tl.value = ts;
tH();
ti.textContent = t("speedTest");
tC(0);
tg.hidden = !tK;
tg.textContent = tK ? t("testDone") : "";
};
const tL = () => {
tg.hidden = false;
ti.textContent = t("stopTest");
tv = -1;
tI();
};
const tM = () => {
tH();
tv = -1;
td.hidden = true;
te.removeAttribute("src");
tj.hidden = true;
tk.hidden = true;
tg.hidden = true;
ti.textContent = t("speedTest");
};
const tN = async () => {
tj.disabled = true;
tj.textContent = t("preparingGif");
try {
await loadQrLibs();
const tO = (makeQr(ta[0], ta.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tP = await encodeGif(tO, tO, ta.length, Math.max(2, Math.round(100 / ts)), (tQ) => codePixels(makeQr(ta[tQ], ta.typeNumber), TRANSFER_GIF_SCALE, tO));
ur(tP, "wired-" + s$.session + ".gif");
}
catch (tR) {
alert(t("couldNotMakeGif") + (tR && tR.message ? tR.message : tR));
}
finally {
tj.disabled = false;
tj.textContent = t("downloadGif");
}
};
const tS = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tT() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tS.filter((tU) => MediaRecorder.isTypeSupported(tU));
}
const tV = async () => {
const tW = tT();
if (tW.length === 0) {
alert(t("videoUnsupported"));
return;
}
tk.disabled = true;
tk.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tX = (makeQr(ta[0], ta.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tY = document.createElement("canvas");
tY.width = tX;
tY.height = tX;
const tZ = tY.getContext("2d");
const t_ = tZ.createImageData(tX, tX);
let t$ = null;
let ua = null;
for (const ub of tW) {
try {
t$ = new MediaRecorder(tY.captureStream(ts), { mimeType: ub, videoBitsPerSecond: 8000000 });
ua = ub;
break;
}
catch { }
}
if (!t$)
throw new Error(t("videoUnsupported"));
const uc = [];
t$.ondataavailable = (ud) => { if (ud.data && ud.data.size)
uc.push(ud.data); };
const ue = new Promise((uf) => { t$.onstop = uf; });
t$.start();
const ug = 1000 / ts;
const uh = performance.now();
for (let ui = 0; ui < ta.length; ui++) {
await new Promise((uj) => setTimeout(uj, Math.max(0, uh + ui * ug - performance.now())));
const uk = codePixels(makeQr(ta[ui], ta.typeNumber), TRANSFER_VIDEO_SCALE, tX);
const ul = t_.data;
for (let um = 0; um < uk.length; um++) {
const un = uk[um] ? 0 : 255;
ul[um * 4] = un;
ul[um * 4 + 1] = un;
ul[um * 4 + 2] = un;
ul[um * 4 + 3] = 255;
}
tZ.putImageData(t_, 0, 0);
}
await new Promise((uo) => setTimeout(uo, ug));
t$.stop();
await ue;
const up = ua.startsWith("video/mp4") ? "mp4" : "webm";
ur(new Blob(uc, { type: ua.split(";")[0] }), "wired-" + s$.session + "." + up);
}
catch (uq) {
alert(t("couldNotMakeVideo") + (uq && uq.message ? uq.message : uq));
}
finally {
tk.disabled = false;
tk.textContent = t("downloadVideo");
}
};
const ur = (us, ut) => {
const uu = URL.createObjectURL(us);
const uv = document.createElement("a");
uv.href = uu;
uv.download = ut;
document.body.appendChild(uv);
uv.click();
uv.remove();
setTimeout(() => URL.revokeObjectURL(uu), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tC(tt - 1);
document.getElementById("transferNext").onclick = () => tC(tt + 1);
th.onclick = () => (tu ? tH() : tG());
ti.onclick = () => (tv >= 0 ? tJ(false) : tL());
tl.oninput = () => {
if (tv >= 0) {
tl.value = ts;
return;
}
ts = Number(tl.value);
tB();
if (tu)
tG();
};
tj.onclick = tN;
tk.onclick = tV;
document.getElementById("transferClose").onclick = tM;
td.hidden = false;
tj.hidden = true;
tk.hidden = true;
tg.hidden = true;
tl.min = TRANSFER_MIN_FPS;
tl.max = TRANSFER_MAX_FPS;
tl.value = TRANSFER_START_FPS;
tC(0);
tG();
}
async function openReceiveDevice() {
closeSettings();
const uw = document.getElementById("receiveView");
const ux = document.getElementById("receiveVideo");
const uy = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uz) {
alert(t("cannotUseCamera"));
return;
}
let uA;
try {
uA = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uB = document.createElement("canvas");
const uC = uB.getContext("2d", { willReadFrequently: true });
const uD = new Map();
let uE = 0;
let uF = null;
let uG = 0;
let uH = true;
const uI = () => {
uH = false;
uA.getTracks().forEach((uJ) => uJ.stop());
ux.srcObject = null;
uw.hidden = true;
};
document.getElementById("receiveClose").onclick = uI;
const uK = async () => {
uI();
let uL;
try {
const uM = [...uD.keys()].sort((uN, uO) => uN - uO).map((uP) => uD.get(uP));
uL = new Uint8Array(uM.reduce((uQ, uR) => uQ + uR.length, 0));
let uS = 0;
for (const uT of uM) {
uL.set(uT, uS);
uS += uT.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uL], "transfer.enc", { type: "application/octet-stream" }));
};
const uU = [];
let uV = null;
const uW = () => {
const uX = document.getElementById("receivePasses");
uX.replaceChildren();
for (const uY of uU) {
if (!uY.ended || uY.firstIndex !== 1)
continue;
const uZ = Math.max(0.001, (uY.last - uY.first) / 1000);
const u_ = uY.seen.size > 1 ? (uY.seen.size - 1) / uZ : 0;
const u$ = document.createElement("li");
u$.textContent = t("passStats")
.replace("{f}", uY.fps ? uY.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uY.seen.size)
.replace("{n}", uG)
.replace("{m}", uG - uY.seen.size)
.replace("{s}", u_.toFixed(1));
uX.appendChild(u$);
}
};
const va = (vb, vc) => {
const vd = Date.now();
if (!uV || vb < uV.lastIndex) {
if (uV)
uV.ended = true;
uV = { fps: vc, seen: new Set(), first: vd, last: vd, lastIndex: 0, firstIndex: vb, ended: false };
uU.push(uV);
uW();
}
if (vc !== null)
uV.fps = vc;
if (uV.seen.has(vb))
return;
uV.seen.add(vb);
uV.lastIndex = vb;
uV.last = vd;
};
const ve = () => {
if (!uV || uV.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uU.length)
.replace("{r}", uV.seen.size)
.replace("{n}", uG)
.replace("{m}", uV.lastIndex - uV.seen.size);
};
const vf = (vg) => {
const vh = Uint8Array.from(vg);
const vi = new TextDecoder().decode(vh.subarray(0, 48));
const vj = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vi);
const vk = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vi);
const vl = vj || vk;
if (!vl)
return;
const vm = vk ? +vl[4] : null;
const vn = +vl[2];
const vo = +vl[3];
if (uF === null) {
uF = vl[1];
uG = vo;
}
else if (vl[1] !== uF) {
uy.textContent = t("anotherSet");
return;
}
if (vo !== uG || vn < 1 || vn > uG)
return;
va(vn, vm);
ve();
if (uD.has(vn))
return;
uD.set(vn, Uint8Array.from(vh.subarray(vl[0].length)));
if (uD.size === 1)
uE = Date.now();
const vp = (Date.now() - uE) / 1000;
const vq = uD.size >= 3 && uD.size < uG ? " " + t("aboutLeft").replace("{t}", durationText((uG - uD.size) * vp / uD.size)) : "";
uy.textContent = t("receivedText").replace("{k}", uD.size).replace("{n}", uG) + vq;
if (uD.size === uG && !document.getElementById("receiveMeasure").checked)
uK();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uw.hidden = false;
uy.textContent = t("lookingForCodes");
ux.srcObject = uA;
try {
await ux.play();
}
catch { }
const vr = () => {
if (!uH)
return;
if (ux.readyState >= 2 && ux.videoWidth) {
const vs = Math.min(1, 640 / ux.videoWidth);
uB.width = Math.round(ux.videoWidth * vs);
uB.height = Math.round(ux.videoHeight * vs);
uC.drawImage(ux, 0, 0, uB.width, uB.height);
const vt = uC.getImageData(0, 0, uB.width, uB.height);
const vu = jsQR(vt.data, vt.width, vt.height);
if (vu && vu.binaryData)
vf(vu.binaryData);
}
setTimeout(vr, SCAN_INTERVAL_MS);
};
vr();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vw) => {
if (vw.target.closest(".langRow"))
return;
if (vw.target.closest("a[download]"))
return;
if (vw.target.closest("a[href$='.html']"))
return;
if (vw.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vx = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vx)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vx);
});
fileInput.addEventListener("change", async () => {
const vy = fileInput.files && fileInput.files[0];
if (!vy)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vy.type === "application/pdf") {
if (vy.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vy);
currentPdfName = vy.name;
previewPdfName.textContent = vy.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vy)) {
await attachSound(vy);
return;
}
if (vy.type.startsWith("video/")) {
if (vy.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vz = await fileToDataUrl(vy);
let vA = null;
try {
vA = await withTimeout(videoThumbnail(vy), 5000);
}
catch {
vA = null;
}
currentVideo = vz;
currentVideoThumb = vA;
previewVideo.src = videoSrc(vz);
if (vA)
previewVideo.poster = vA;
else {
previewVideo.removeAttribute("poster");
posterFor(vz).catch(() => videoPlaceholder()).then((vB) => { if (currentVideo === vz)
previewVideo.poster = vB; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vy);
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
const vC = messageBox.value.trim();
if (!vC && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vD = loadEntries();
if (editIndex !== null && !vD[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vE = composerDraft();
const vF = Object.assign({ time: now(), text: vC, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vG = editIndex !== null ? vD[editIndex] : null;
let vH = null;
if (editIndex !== null && vD[editIndex]) {
const vI = vD[editIndex];
const vJ = (vI.text || "") !== (vC || "") || (vI.photo || null) !== (currentPhoto || null) || (vI.video || null) !== (currentVideo || null) || (vI.pdf || null) !== (currentPdf || null) || (vI.audio || null) !== (currentAudio || null);
if (vJ) {
vF.edited = true;
vD[editIndex] = vF;
vH = vG;
}
}
else {
vD.push(vF);
}
if (vD.includes(vF) && !!vC && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vF.ls = lsNameNow(textEndingOf(vC));
if (!saveEntries(vD, () => { restoreDraft(vE); renderList(); }))
return false;
if (vD.includes(vF) && (vF.ls || vH))
keepTextFile(vF, vH);
clearComposer();
renderList(vD);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vK) {
editIndex = vK.editIndex;
messageBox.value = vK.text;
currentPhoto = vK.photo;
currentVideo = vK.video;
currentVideoThumb = vK.videoThumb;
currentPdf = vK.pdf;
currentPdfName = vK.pdfName;
currentAudio = vK.audio;
currentAudioMeta = vK.audioMeta;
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
openEditor(vK.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vL) => {
for (const vM of vL)
for (const vN of vM)
lsNames.add(vN);
}).catch(() => { });
async function moveMediaToBlobs(vO) {
for (const vP of vO) {
if (typeof vP[1] !== "string" || !vP[1].startsWith("data:"))
continue;
vP[1] = dataUrlToBlob(vP[1]);
await LainDB.put(vP[0], vP[1]).catch(() => { });
}
let vQ = [];
try {
vQ = await LainDB.all("lm");
}
catch {
vQ = [];
}
for (const [vR, vS] of vQ) {
if (!vS || typeof vS.data !== "string" || !vS.data.startsWith("data:"))
continue;
await LainDB.put(vR, { mime: vS.mime, data: dataUrlToBlob(vS.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vT) => {
if (vT) {
mediaOk = true;
await moveMediaToBlobs(vT);
for (const [vU, vV] of vT) {
if (vV instanceof Blob)
addMedia(vU, vV);
}
}
try {
await startPosts(vT);
}
catch {
postsBackend = "local";
}
renderList();
});
