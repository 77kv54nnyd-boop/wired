const APP_VERSION = "0.1.240";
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
ew = document.createElement("a");
ew.href = ey[2];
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
async function backupEntryOf(oR, oS, oT) {
const oU = SCRIPT_GROUPS[oR];
const oV = new TextEncoder();
if (oS.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + oS, oV.encode(await sealText(String(oT)))];
if (/^(Picture|Video|PDF|Music) in post /.test(oS))
return ["ScriptFiles/lm/" + oS, await bytesOf(oT.data)];
const oW = await LainDB.get(oS, oU.store).catch(() => undefined);
if (oW === undefined || oW === null)
return null;
if (typeof oW === "string") {
const oX = oU.store === "scripts" && loadEntries().some((oY) => oY.ls === oS);
return [(oX ? "posts/" : "ScriptFiles/" + oU.store + "/") + oS, oV.encode(oW)];
}
return ["ScriptFiles/" + oU.store + "/" + oS, await bytesOf(oW.data)];
}
async function groupRows(oZ) {
const o_ = SCRIPT_GROUPS[oZ];
let o$ = [];
try {
o$ = await LainDB.all(o_.store);
}
catch {
o$ = [];
}
if (o_.ending)
o$ = o$.filter(([pa]) => pa.endsWith(o_.ending));
const pb = new Set(loadEntries().filter((pc) => pc.ls && capsuleLocked(pc.text)).map((pd) => pd.ls));
o$ = o$.filter(([pe]) => !pb.has(pe));
o$ = await Promise.all(o$.map(async ([pf, pg]) => [pf, typeof pg === "string" ? await openText(pg) : pg]));
o$ = o$.map(([ph, pi]) => [ph, pi && pi.data instanceof Blob ? { mime: pi.mime, data: lmAddress(ph, pi.data) } : pi]);
o$.sort((pj, pk) => (lsSortKey(pj[0]) < lsSortKey(pk[0]) ? 1 : -1));
const pl = o_.fromPosts;
if (!pl)
return o$;
const pm = [];
for (const pn of loadEntries().reverse()) {
if (capsuleLocked(pn.text))
continue;
const po = pn.time || "";
if (pl === "code") {
codeBlocksOf(pn.text).forEach((pp) => pm.push(["Code in post " + po + ".lcode", pp]));
continue;
}
if (pl === "picture" && safeMedia(pn.photo, "image"))
pm.push(["Picture in post " + po + ".lpic", mediaValue(pn.photo, "image/jpeg")]);
if (pl === "video" && safeMedia(pn.video, "video"))
pm.push(["Video in post " + po + ".lvideo", Object.assign(mediaValue(pn.video, "video/mp4"), { thumb: pn.videoThumb || null })]);
if (pl === "pdf" && safePdf(pn.pdf))
pm.push(["PDF in post " + po + ".lpdf", mediaValue(pn.pdf, "application/pdf")]);
if (pl === "music" && safeMedia(pn.audio, "audio"))
pm.push(["Music in post " + po + ".lmusic", Object.assign(mediaValue(pn.audio, "audio/mpeg"), { thumb: pn.audioCover || null })]);
}
return [...pm, ...o$];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pq, pr) => {
pq.forEach((ps) => {
if (!ps.isIntersecting)
return;
pr.unobserve(ps.target);
ps.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pu, pv) {
return new Promise((pw, py) => {
const pz = new Image();
pz.onload = () => {
const pA = Math.min(1, pv / Math.max(pz.width, pz.height));
const pB = document.createElement("canvas");
pB.width = Math.max(1, Math.round(pz.width * pA));
pB.height = Math.max(1, Math.round(pz.height * pA));
pB.getContext("2d").drawImage(pz, 0, 0, pB.width, pB.height);
pw(pB.toDataURL("image/jpeg", 0.8));
};
pz.onerror = () => py(new Error("no picture"));
pz.src = pu;
});
}
function thumbOf(pC) {
if (!thumbCache.has(pC.data)) {
const pD = String(pC.mime || "");
let pE;
if (pD.startsWith("image/"))
pE = Promise.resolve(pC.data);
else if (pD.startsWith("video/"))
pE = pC.thumb ? Promise.resolve(pC.thumb) : posterFor(pC.data).catch(() => videoPlaceholder());
else if (pD.startsWith("audio/"))
pE = pC.thumb ? Promise.resolve(pC.thumb) : audioPlaceholder();
else
pE = lainPdfCache.has(pC.data) ? Promise.resolve(lainPdfCache.get(pC.data)) : renderFirstPage(pC.data).then((pF) => { lainPdfCache.set(pC.data, pF); return pF; });
const pG = pE.then((pH) => scaleTo(pH, 120));
pG.catch(() => thumbCache.delete(pC.data));
thumbCache.set(pC.data, pG);
}
return thumbCache.get(pC.data);
}
function makeThumb(pI) {
const pJ = document.createElement("div");
pJ.className = "scriptThumb";
pJ.setAttribute("aria-hidden", "true");
const pK = String(pI.mime || "").startsWith("video/") ? t("kindVideo") : String(pI.mime || "").startsWith("image/") ? t("kindPicture") : String(pI.mime || "").startsWith("audio/") ? t("music") : "PDF";
pJ.__run = () => {
thumbOf(pI).then((pL) => {
const pM = document.createElement("img");
pM.alt = "";
pM.src = pL;
pJ.replaceChildren(pM);
}).catch(() => { pJ.textContent = pK; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pJ);
else
pJ.__run();
return pJ;
}
function previewOf(pN, pO) {
if (typeof pO === "object") {
const pP = String(pO.mime || "");
return pP.startsWith("video/") ? t("kindVideo") : pP.startsWith("image/") ? t("kindPicture") : pP.startsWith("audio/") ? t("music") : "PDF";
}
const pQ = String(pO).split("\n").map((pR) => pR.trim()).filter((pS) => pS && pS !== "{{" && pS !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const pT = pQ || "(empty)";
return pN.endsWith(".lcode") ? t("codeColon") + pT : pT;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
document.getElementById("scriptsSend").hidden = scriptsGroup === null;
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const pU of Object.keys(SCRIPT_GROUPS)) {
const pV = (await groupRows(pU)).length;
const pW = document.createElement("button");
pW.type = "button";
pW.className = "scriptGroup";
pW.textContent = SCRIPT_GROUPS[pU].title + " (" + pV + ")";
pW.addEventListener("click", () => { scriptsGroup = pU; fillScripts(); });
scriptsList.appendChild(pW);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const pX = await groupRows(scriptsGroup);
if (pX.length === 0) {
const pY = document.createElement("div");
pY.className = "scriptsEmpty";
pY.textContent = t("noFilesHere");
scriptsList.appendChild(pY);
}
let pZ = null;
let p_ = null;
for (const [p$, qa] of pX) {
const qb = dayOf(p$);
if (qb) {
if (qb.y !== pZ) {
const qc = document.createElement("div");
qc.className = "yearMark";
qc.textContent = String(qb.y);
scriptsList.appendChild(qc);
pZ = qb.y;
p_ = null;
}
const qd = qb.y * 10000 + qb.m * 100 + qb.d;
if (qd !== p_) {
const qe = document.createElement("div");
qe.className = "dayMark";
qe.textContent = dayOnScreen(qb.y, qb.m, qb.d);
scriptsList.appendChild(qe);
p_ = qd;
}
}
const qf = typeof qa === "object";
const qg = document.createElement("div");
qg.className = qf ? "scriptRow mediaRow" : "scriptRow";
const qh = document.createElement("div");
qh.className = "scriptMain";
qh.addEventListener("click", () => {
if (qf)
openMediaFile(p$, qa);
else
openScriptFile(p$, qa);
});
const qi = document.createElement("div");
qi.className = "scriptPreview";
qi.textContent = previewOf(p$, qa);
const qj = document.createElement("span");
qj.className = "scriptName";
qj.textContent = p$;
qh.append(qi, qj);
const qk = document.createElement("span");
qk.className = "md-codeTools";
const ql = document.createElement("button");
ql.type = "button";
ql.setAttribute("aria-label", t("downloadWord") + p$);
ql.innerHTML = CODE_ICON_DOWNLOAD;
ql.addEventListener("click", async () => {
if (qf) {
const qm = await (await fetch(qa.data)).blob();
shareOrDownload(new File([qm], p$, { type: qa.mime }));
}
else {
shareOrDownload(new File([qa], p$, { type: "text/plain" }));
}
});
qk.appendChild(ql);
if (qf)
qg.append(makeThumb(qa));
qg.append(qh, qk);
scriptsList.appendChild(qg);
}
}
function openScriptFile(qn, qo) {
const qp = document.createElement("div");
qp.className = "text";
const qq = document.createElement("div");
qq.className = "scriptFileTitle";
qq.textContent = qn;
qp.appendChild(qq);
if (qn.endsWith(".lcode")) {
const qs = document.createElement("code");
qs.textContent = String(qo);
const qt = document.createElement("pre");
qt.className = "md-code language-arm";
qt.appendChild(qs);
qp.appendChild(codeBox(qt, qs));
}
else {
renderLainScript(qp, String(qo));
}
openFullPanel(qp);
}
function openMediaFile(qu, qv) {
const qw = document.createElement("div");
qw.className = "text";
const qx = document.createElement("div");
qx.className = "scriptFileTitle";
qx.textContent = qu;
qw.appendChild(qx);
const qy = safeMedia(qv.data, "image");
const qz = safeMedia(qv.data, "video");
const qA = safeMedia(qv.data, "audio");
const qB = safePdf(qv.data);
if (qv.mime.startsWith("video/") && qz) {
const qC = document.createElement("video");
qC.className = "codeFullMedia";
qC.controls = true;
qC.playsInline = true;
qC.src = videoSrc(qz);
qw.appendChild(qC);
}
else if (qv.mime.startsWith("image/") && qy) {
const qD = document.createElement("img");
qD.className = "codeFullMedia";
qD.alt = qu;
qD.src = qy;
qw.appendChild(qD);
}
else if (qv.mime.startsWith("audio/") && qA) {
const qE = document.createElement("audio");
qE.controls = true;
qE.src = videoSrc(qA);
qw.appendChild(qE);
}
else if (qv.mime === "application/pdf" && qB) {
const qF = document.createElement("iframe");
qF.className = "scriptPdf";
qF.title = qu;
qF.src = qB;
qw.appendChild(qF);
}
else {
const qG = document.createElement("p");
qG.textContent = t("fileNotShown");
qw.appendChild(qG);
}
openFullPanel(qw);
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
const qH = txtInput.files[0];
txtInput.value = "";
if (!qH)
return;
scriptsMsg.textContent = "";
const qI = fileKind(qH);
if (!qI) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (qH.size > qI.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(qI.max / (1024 * 1024) * 10) / 10);
return;
}
if (qI.text) {
const qJ = new Uint8Array(await qH.slice(0, 8192).arrayBuffer());
if (qJ.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await qH.slice(0, 16).arrayBuffer()), qI.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", qI.mime);
return;
}
try {
const qK = lsNameNow(qI.ext);
if (!qI.text) {
await LainDB.put(qK, { mime: qI.mime, data: new Blob([qH], { type: qI.mime }) }, "lm");
}
else {
await LainDB.put(qK, await qH.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (qL) => {
qL.stopPropagation();
const qM = plusMenu.hidden;
plusMenu.hidden = !qM;
plusBtn.setAttribute("aria-expanded", String(qM));
closeSettings();
});
plusMenu.addEventListener("click", (qN) => {
if (qN.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (qO) => {
if (!plusMenu.contains(qO.target) && qO.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const qP = document.getElementById("capsuleWrap");
const qQ = document.getElementById("capsuleDate");
const qR = document.getElementById("capsuleTime");
const qS = document.getElementById("capsuleError");
const qT = document.getElementById("capsuleOk");
const qU = document.getElementById("capsuleRemove");
const qV = document.getElementById("capsuleCancel");
const qW = capsuleOf(messageBox.value);
qQ.value = (qW ? qW.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
qR.value = qW && qW.hasTime ? qW.opens.toTimeString().slice(0, 5) : "00:00";
qU.hidden = !qW;
qS.textContent = "";
const qX = () => {
qP.hidden = true;
qT.removeEventListener("click", qY);
qU.removeEventListener("click", q$);
qV.removeEventListener("click", qX);
};
const qY = () => {
const qZ = visibleText(messageBox.value);
if (!qZ.trim()) {
qS.textContent = t("writeThenTime");
return;
}
const q_ = new Date(qQ.value + "T" + (qR.value || "00:00"));
if (!qQ.value || isNaN(q_.getTime())) {
qS.textContent = t("chooseDate");
return;
}
if (q_.getTime() <= Date.now()) {
qS.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + qQ.value + (qR.value ? " " + qR.value : "") + "]\n" + qZ;
messageBox.dispatchEvent(new Event("input"));
qX();
};
const q$ = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
qX();
};
qT.addEventListener("click", qY);
qU.addEventListener("click", q$);
qV.addEventListener("click", qX);
qP.hidden = false;
qQ.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(ra) {
const rb = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(ra || "");
if (!rb)
return null;
const rc = MONTH_NAMES.findIndex((rd) => rd.slice(0, 3) === rb[2].slice(0, 3));
return rc < 0 ? null : { year: +rb[3], month: rc };
}
function bookEl(re, rf, rg) {
const rh = document.createElement(re);
if (rf)
rh.className = rf;
if (rg !== undefined)
rh.textContent = rg;
return rh;
}
async function printMonthlyBook(ri) {
const [rj, rk] = ri.split("-").map(Number);
const rl = loadEntries().filter((rm) => {
const rn = monthOfTime(rm.time);
return rn && rn.year === rj && rn.month === rk - 1 && !capsuleLocked(rm.text);
});
const ro = document.getElementById("bookError");
if (!rl.length) {
ro.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rk - 1)).replace("{y}", rj);
return false;
}
const rp = document.getElementById("bookView");
rp.textContent = "";
const rq = bookEl("div", "bookCover");
rq.appendChild(bookEl("h1", "", "Wired"));
rq.appendChild(bookEl("h2", "", monthOnScreen(rk - 1) + " " + rj));
rq.appendChild(bookEl("p", "", rl.length + (rl.length === 1 ? t("postOne") : t("postMany"))));
rp.appendChild(rq);
const rr = [];
for (const rs of rl) {
const rt = bookEl("div", "bookPost");
rt.appendChild(bookEl("div", "bookDate", timeOnScreen(rs.time)));
const ru = visibleText(rs.text);
if (ru)
rt.appendChild(bookEl("div", "bookText", ru));
const rv = safeMedia(rs.photo, "image");
if (rv) {
const rw = document.createElement("img");
rw.src = rv;
rw.alt = t("photoFromPost");
rr.push(rw);
rt.appendChild(rw);
}
const rx = [];
if (safeMedia(rs.video, "video"))
rx.push(t("videoNotPrinted"));
if (safeMedia(rs.audio, "audio"))
rx.push(t("musicNotPrinted"));
if (safePdf(rs.pdf))
rx.push(t("pdfNotPrinted"));
if (rx.length)
rt.appendChild(bookEl("div", "bookNote", rx.join(" \u00B7 ")));
rp.appendChild(rt);
}
await Promise.all(rr.map((ry) => (ry.decode ? ry.decode().catch(() => { }) : Promise.resolve())));
const rz = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rp.textContent = "";
window.removeEventListener("afterprint", rz);
};
window.addEventListener("afterprint", rz);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rA = document.getElementById("bookWrap");
const rB = document.getElementById("bookMonth");
const rC = document.getElementById("bookError");
const rD = document.getElementById("bookOk");
const rE = document.getElementById("bookCancel");
const rF = new Date();
rB.value = rF.getFullYear() + "-" + String(rF.getMonth() + 1).padStart(2, "0");
rC.textContent = "";
rA.hidden = false;
const rG = () => {
rA.hidden = true;
rD.removeEventListener("click", rH);
rE.removeEventListener("click", rG);
};
const rH = async () => {
if (!rB.value) {
rC.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rB.value))
rG();
};
rD.addEventListener("click", rH);
rE.addEventListener("click", rG);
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
function durationText(rI) {
const rJ = Math.max(0, Math.round(rI));
if (rJ < 60)
return t("lessThanMinute");
const rK = Math.floor(rJ / 3600);
const rL = Math.round((rJ % 3600) / 60);
const rM = (rN, rO, rP) => (rN === 1 ? t(rO) : t(rP)).replace("{n}", rN);
if (rK === 0)
return rM(rL, "aboutMinuteOne", "aboutMinuteMany");
const rQ = rL === 60 ? [rK + 1, 0] : [rK, rL];
return rM(rQ[0], "aboutHourOne", "aboutHourMany") + (rQ[1] ? " " + rM(rQ[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(rR, rS) {
const rT = makeZip(rS.map(([rU, rV]) => ({ name: rU, data: rV })));
const rW = await encryptBackup(new Uint8Array(await rT.arrayBuffer()), rR);
const rX = Array.from(crypto.getRandomValues(new Uint8Array(6)), (rY) => "0123456789abcdefghijklmnopqrstuvwxyz"[rY % 36]).join("");
return { bytes: rW, session: rX };
}
function buildCodes(rZ, r_) {
const { bytes: r$, session: sa } = rZ;
const sb = Math.max(1, Math.ceil(r$.length / TRANSFER_CHUNK));
const sc = [];
for (let sd = 0; sd < sb; sd++) {
const se = r_ === null
? "WIRED2|" + sa + "|" + (sd + 1) + "|" + sb + "|"
: "WIRED3|" + sa + "|" + (sd + 1) + "|" + sb + "|" + r_ + "|";
const sf = new TextEncoder().encode(se);
const sg = r$.subarray(sd * TRANSFER_CHUNK, (sd + 1) * TRANSFER_CHUNK);
const sh = new Uint8Array(sf.length + sg.length);
sh.set(sf, 0);
sh.set(sg, sf.length);
sc.push(sh);
}
let si = 0;
for (const sj of sc)
si = Math.max(si, makeQr(sj).getModuleCount());
sc.typeNumber = (si - 17) / 4;
return sc;
}
function clockText(sk) {
const sl = Math.max(0, Math.round(sk));
const sm = Math.floor(sl / 60);
const sn = sl % 60;
if (sm === 0)
return t("secOnly").replace("{s}", sn);
return t("minSec").replace("{m}", sm).replace("{s}", sn);
}
function makeQr(so, sp = 0) {
let sq = "";
for (const sr of so)
sq += String.fromCharCode(sr);
const ss = qrcode(sp, "L");
ss.addData(sq, "Byte");
ss.make();
return ss;
}
function codeImage(st, su) {
return makeQr(st, su).createDataURL(6, 4);
}
function codePixels(sv, sw, sx) {
const sy = sv.getModuleCount();
const sz = new Uint8Array(sx * sx);
const sA = Math.floor((sx - sy * sw) / 2);
for (let sB = 0; sB < sy; sB++) {
for (let sC = 0; sC < sy; sC++) {
if (!sv.isDark(sB, sC))
continue;
for (let sD = 0; sD < sw; sD++) {
const sE = (sA + sB * sw + sD) * sx + sA + sC * sw;
sz.fill(1, sE, sE + sw);
}
}
}
return sz;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((sF) => new Promise((sG, sH) => {
const sI = document.createElement("script");
sI.src = sF;
sI.onload = sG;
sI.onerror = () => sH(new Error("Could not load " + sF));
document.head.appendChild(sI);
}))).catch((sJ) => { qrLibsReady = null; throw sJ; });
}
return qrLibsReady;
}
async function openSendDevice(sK) {
const sL = typeof sK === "function" ? sK : null;
closeSettings();
const sM = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!sM)
return;
let sN;
let sO;
try {
await loadQrLibs();
const sP = sL ? await sL() : (await backupFiles()).files;
if (sP.length === 0) {
alert(t("noFilesBackup"));
return;
}
sN = await sealBackup(sM.password, sP);
sO = buildCodes(sN, null);
}
catch (sQ) {
alert(t("couldNotMakeCodes") + (sQ && sQ.message ? sQ.message : sQ));
return;
}
if (sO.length > 400 && !confirm(t("confirmTransfer").replace("{n}", sO.length).replace("{t}", durationText(sO.length / TRANSFER_START_FPS))))
return;
const sR = document.getElementById("transferView");
const sS = document.getElementById("transferImg");
const sT = document.getElementById("transferCount");
const sU = document.getElementById("transferTestInfo");
const sV = document.getElementById("transferPlay");
const sW = document.getElementById("transferTest");
const sX = document.getElementById("transferGif");
const sY = document.getElementById("transferVideo");
const sZ = document.getElementById("transferFps");
const s_ = document.getElementById("transferFpsValue");
const s$ = document.getElementById("transferEstimate");
const ta = sO.reduce((tb, tc) => tb + tc.length, 0) / sO.length / 1000;
let td = TRANSFER_START_FPS;
let te = 0;
let tf = null;
let tg = -1;
let th = sO;
let ti = new Map();
const tj = (tk) => {
if (!ti.has(tk))
ti.set(tk, codeImage(th[tk], th.typeNumber));
return ti.get(tk);
};
const tl = () => {
sT.textContent = t("frameLine").replace("{i}", te + 1).replace("{n}", th.length).replace("{kb}", (td * ta).toFixed(1)).replace("{t}", clockText(th.length / td));
s_.textContent = td + " fps";
s$.textContent = t(sO.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(sO.length / td)).replace("{n}", sO.length);
if (tg >= 0)
sU.textContent = t("testStep").replace("{k}", tg + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", td);
};
const tm = (tn) => {
if (tn >= th.length && tg >= 0) {
tt();
return;
}
te = (tn + th.length) % th.length;
sS.src = tj(te);
if (te === th.length - 1) {
sX.hidden = false;
sY.hidden = tF().length === 0;
}
tl();
};
const tp = (tq) => {
sV.innerHTML = tq ? ICON_PAUSE : ICON_PLAY;
sV.setAttribute("aria-label", t(tq ? "pause" : "play"));
};
const tr = () => {
clearInterval(tf);
tf = setInterval(() => tm(te + 1), 1000 / td);
tp(true);
};
const ts = () => {
clearInterval(tf);
tf = null;
tp(false);
};
const tt = () => {
tg++;
if (tg >= TEST_SPEEDS.length) {
tu(true);
return;
}
td = TEST_SPEEDS[tg];
sZ.value = td;
th = buildCodes(sN, td);
ti = new Map();
tm(0);
tr();
};
const tu = (tv) => {
tg = -1;
th = sO;
ti = new Map();
td = TRANSFER_START_FPS;
sZ.value = td;
ts();
sW.textContent = t("speedTest");
tm(0);
sU.hidden = !tv;
sU.textContent = tv ? t("testDone") : "";
};
const tw = () => {
sU.hidden = false;
sW.textContent = t("stopTest");
tg = -1;
tt();
};
const ty = () => {
ts();
tg = -1;
sR.hidden = true;
sS.removeAttribute("src");
sX.hidden = true;
sY.hidden = true;
sU.hidden = true;
sW.textContent = t("speedTest");
};
const tz = async () => {
sX.disabled = true;
sX.textContent = t("preparingGif");
try {
await loadQrLibs();
const tA = (makeQr(sO[0], sO.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tB = await encodeGif(tA, tA, sO.length, Math.max(2, Math.round(100 / td)), (tC) => codePixels(makeQr(sO[tC], sO.typeNumber), TRANSFER_GIF_SCALE, tA));
ud(tB, "wired-" + sN.session + ".gif");
}
catch (tD) {
alert(t("couldNotMakeGif") + (tD && tD.message ? tD.message : tD));
}
finally {
sX.disabled = false;
sX.textContent = t("downloadGif");
}
};
const tE = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function tF() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return tE.filter((tG) => MediaRecorder.isTypeSupported(tG));
}
const tH = async () => {
const tI = tF();
if (tI.length === 0) {
alert(t("videoUnsupported"));
return;
}
sY.disabled = true;
sY.textContent = t("preparingVideo");
try {
await loadQrLibs();
const tJ = (makeQr(sO[0], sO.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const tK = document.createElement("canvas");
tK.width = tJ;
tK.height = tJ;
const tL = tK.getContext("2d");
const tM = tL.createImageData(tJ, tJ);
let tN = null;
let tO = null;
for (const tP of tI) {
try {
tN = new MediaRecorder(tK.captureStream(td), { mimeType: tP, videoBitsPerSecond: 8000000 });
tO = tP;
break;
}
catch { }
}
if (!tN)
throw new Error(t("videoUnsupported"));
const tQ = [];
tN.ondataavailable = (tR) => { if (tR.data && tR.data.size)
tQ.push(tR.data); };
const tS = new Promise((tT) => { tN.onstop = tT; });
tN.start();
const tU = 1000 / td;
const tV = performance.now();
for (let tW = 0; tW < sO.length; tW++) {
await new Promise((tX) => setTimeout(tX, Math.max(0, tV + tW * tU - performance.now())));
const tY = codePixels(makeQr(sO[tW], sO.typeNumber), TRANSFER_VIDEO_SCALE, tJ);
const tZ = tM.data;
for (let t_ = 0; t_ < tY.length; t_++) {
const t$ = tY[t_] ? 0 : 255;
tZ[t_ * 4] = t$;
tZ[t_ * 4 + 1] = t$;
tZ[t_ * 4 + 2] = t$;
tZ[t_ * 4 + 3] = 255;
}
tL.putImageData(tM, 0, 0);
}
await new Promise((ua) => setTimeout(ua, tU));
tN.stop();
await tS;
const ub = tO.startsWith("video/mp4") ? "mp4" : "webm";
ud(new Blob(tQ, { type: tO.split(";")[0] }), "wired-" + sN.session + "." + ub);
}
catch (uc) {
alert(t("couldNotMakeVideo") + (uc && uc.message ? uc.message : uc));
}
finally {
sY.disabled = false;
sY.textContent = t("downloadVideo");
}
};
const ud = (ue, uf) => {
const ug = URL.createObjectURL(ue);
const uh = document.createElement("a");
uh.href = ug;
uh.download = uf;
document.body.appendChild(uh);
uh.click();
uh.remove();
setTimeout(() => URL.revokeObjectURL(ug), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tm(te - 1);
document.getElementById("transferNext").onclick = () => tm(te + 1);
sV.onclick = () => (tf ? ts() : tr());
sW.onclick = () => (tg >= 0 ? tu(false) : tw());
sZ.oninput = () => {
if (tg >= 0) {
sZ.value = td;
return;
}
td = Number(sZ.value);
tl();
if (tf)
tr();
};
sX.onclick = tz;
sY.onclick = tH;
document.getElementById("transferClose").onclick = ty;
sR.hidden = false;
sX.hidden = true;
sY.hidden = true;
sU.hidden = true;
sZ.min = TRANSFER_MIN_FPS;
sZ.max = TRANSFER_MAX_FPS;
sZ.value = TRANSFER_START_FPS;
tm(0);
tr();
}
async function openReceiveDevice() {
closeSettings();
const ui = document.getElementById("receiveView");
const uj = document.getElementById("receiveVideo");
const uk = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (ul) {
alert(t("cannotUseCamera"));
return;
}
let um;
try {
um = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const un = document.createElement("canvas");
const uo = un.getContext("2d", { willReadFrequently: true });
const up = new Map();
let uq = 0;
let ur = null;
let us = 0;
let ut = true;
const uu = () => {
ut = false;
um.getTracks().forEach((uv) => uv.stop());
uj.srcObject = null;
ui.hidden = true;
};
document.getElementById("receiveClose").onclick = uu;
const uw = async () => {
uu();
let ux;
try {
const uy = [...up.keys()].sort((uz, uA) => uz - uA).map((uB) => up.get(uB));
ux = new Uint8Array(uy.reduce((uC, uD) => uC + uD.length, 0));
let uE = 0;
for (const uF of uy) {
ux.set(uF, uE);
uE += uF.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([ux], "transfer.enc", { type: "application/octet-stream" }));
};
const uG = [];
let uH = null;
const uI = () => {
const uJ = document.getElementById("receivePasses");
uJ.replaceChildren();
for (const uK of uG) {
if (!uK.ended || uK.firstIndex !== 1)
continue;
const uL = Math.max(0.001, (uK.last - uK.first) / 1000);
const uM = uK.seen.size > 1 ? (uK.seen.size - 1) / uL : 0;
const uN = document.createElement("li");
uN.textContent = t("passStats")
.replace("{f}", uK.fps ? uK.fps + " fps" : t("speedNotMarked"))
.replace("{r}", uK.seen.size)
.replace("{n}", us)
.replace("{m}", us - uK.seen.size)
.replace("{s}", uM.toFixed(1));
uJ.appendChild(uN);
}
};
const uO = (uP, uQ) => {
const uR = Date.now();
if (!uH || uP < uH.lastIndex) {
if (uH)
uH.ended = true;
uH = { fps: uQ, seen: new Set(), first: uR, last: uR, lastIndex: 0, firstIndex: uP, ended: false };
uG.push(uH);
uI();
}
if (uQ !== null)
uH.fps = uQ;
if (uH.seen.has(uP))
return;
uH.seen.add(uP);
uH.lastIndex = uP;
uH.last = uR;
};
const uS = () => {
if (!uH || uH.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", uG.length)
.replace("{r}", uH.seen.size)
.replace("{n}", us)
.replace("{m}", uH.lastIndex - uH.seen.size);
};
const uT = (uU) => {
const uV = Uint8Array.from(uU);
const uW = new TextDecoder().decode(uV.subarray(0, 48));
const uX = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(uW);
const uY = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(uW);
const uZ = uX || uY;
if (!uZ)
return;
const u_ = uY ? +uZ[4] : null;
const u$ = +uZ[2];
const va = +uZ[3];
if (ur === null) {
ur = uZ[1];
us = va;
}
else if (uZ[1] !== ur) {
uk.textContent = t("anotherSet");
return;
}
if (va !== us || u$ < 1 || u$ > us)
return;
uO(u$, u_);
uS();
if (up.has(u$))
return;
up.set(u$, Uint8Array.from(uV.subarray(uZ[0].length)));
if (up.size === 1)
uq = Date.now();
const vb = (Date.now() - uq) / 1000;
const vc = up.size >= 3 && up.size < us ? " " + t("aboutLeft").replace("{t}", durationText((us - up.size) * vb / up.size)) : "";
uk.textContent = t("receivedText").replace("{k}", up.size).replace("{n}", us) + vc;
if (up.size === us && !document.getElementById("receiveMeasure").checked)
uw();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
ui.hidden = false;
uk.textContent = t("lookingForCodes");
uj.srcObject = um;
try {
await uj.play();
}
catch { }
const vd = () => {
if (!ut)
return;
if (uj.readyState >= 2 && uj.videoWidth) {
const ve = Math.min(1, 640 / uj.videoWidth);
un.width = Math.round(uj.videoWidth * ve);
un.height = Math.round(uj.videoHeight * ve);
uo.drawImage(uj, 0, 0, un.width, un.height);
const vf = uo.getImageData(0, 0, un.width, un.height);
const vg = jsQR(vf.data, vf.width, vf.height);
if (vg && vg.binaryData)
uT(vg.binaryData);
}
setTimeout(vd, SCAN_INTERVAL_MS);
};
vd();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("scriptsSend").innerHTML = CODE_ICON_SEND;
document.getElementById("scriptsSend").addEventListener("click", () => openSendDevice(async () => {
const vh = [];
for (const [vi, vj] of await groupRows(scriptsGroup)) {
const vk = await backupEntryOf(scriptsGroup, vi, vj);
if (vk)
vh.push(vk);
}
return vh;
}));
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vl) => {
if (vl.target.closest(".langRow"))
return;
if (vl.target.closest("a[download]"))
return;
if (vl.target.closest("a[href$='.html']"))
return;
if (vl.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vm = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vm)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vm);
});
fileInput.addEventListener("change", async () => {
const vn = fileInput.files && fileInput.files[0];
if (!vn)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vn.type === "application/pdf") {
if (vn.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vn);
currentPdfName = vn.name;
previewPdfName.textContent = vn.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vn)) {
await attachSound(vn);
return;
}
if (vn.type.startsWith("video/")) {
if (vn.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vo = await fileToDataUrl(vn);
let vp = null;
try {
vp = await withTimeout(videoThumbnail(vn), 5000);
}
catch {
vp = null;
}
currentVideo = vo;
currentVideoThumb = vp;
previewVideo.src = videoSrc(vo);
if (vp)
previewVideo.poster = vp;
else {
previewVideo.removeAttribute("poster");
posterFor(vo).catch(() => videoPlaceholder()).then((vq) => { if (currentVideo === vo)
previewVideo.poster = vq; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vn);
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
const vr = messageBox.value.trim();
if (!vr && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vs = loadEntries();
if (editIndex !== null && !vs[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vt = composerDraft();
const vu = Object.assign({ time: now(), text: vr, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vw = editIndex !== null ? vs[editIndex] : null;
let vx = null;
if (editIndex !== null && vs[editIndex]) {
const vy = vs[editIndex];
const vz = (vy.text || "") !== (vr || "") || (vy.photo || null) !== (currentPhoto || null) || (vy.video || null) !== (currentVideo || null) || (vy.pdf || null) !== (currentPdf || null) || (vy.audio || null) !== (currentAudio || null);
if (vz) {
vu.edited = true;
vs[editIndex] = vu;
vx = vw;
}
}
else {
vs.push(vu);
}
if (vs.includes(vu) && !!vr && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vu.ls = lsNameNow(textEndingOf(vr));
if (!saveEntries(vs, () => { restoreDraft(vt); renderList(); }))
return false;
if (vs.includes(vu) && (vu.ls || vx))
keepTextFile(vu, vx);
clearComposer();
renderList(vs);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vA) {
editIndex = vA.editIndex;
messageBox.value = vA.text;
currentPhoto = vA.photo;
currentVideo = vA.video;
currentVideoThumb = vA.videoThumb;
currentPdf = vA.pdf;
currentPdfName = vA.pdfName;
currentAudio = vA.audio;
currentAudioMeta = vA.audioMeta;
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
openEditor(vA.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vB) => {
for (const vC of vB)
for (const vD of vC)
lsNames.add(vD);
}).catch(() => { });
async function moveMediaToBlobs(vE) {
for (const vF of vE) {
if (typeof vF[1] !== "string" || !vF[1].startsWith("data:"))
continue;
vF[1] = dataUrlToBlob(vF[1]);
await LainDB.put(vF[0], vF[1]).catch(() => { });
}
let vG = [];
try {
vG = await LainDB.all("lm");
}
catch {
vG = [];
}
for (const [vH, vI] of vG) {
if (!vI || typeof vI.data !== "string" || !vI.data.startsWith("data:"))
continue;
await LainDB.put(vH, { mime: vI.mime, data: dataUrlToBlob(vI.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (vJ) => {
if (vJ) {
mediaOk = true;
await moveMediaToBlobs(vJ);
for (const [vK, vL] of vJ) {
if (vL instanceof Blob)
addMedia(vK, vL);
}
}
try {
await startPosts(vJ);
}
catch {
postsBackend = "local";
}
renderList();
});
