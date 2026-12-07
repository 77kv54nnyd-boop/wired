const APP_VERSION = "0.1.237";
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
be.addEventListener("click", (bf) => {
bf.stopPropagation();
openSendDevice(async () => (await postEntriesOf(bb, bc + 1)).files);
});
ba.appendChild(be);
}
const bg = document.createElement("div");
bg.className = "statRule";
const bh = document.createElement("div");
bh.className = "postToolsFooter";
bh.appendChild(ba);
bd.append(bg, bh);
return bd;
}
function safePdf(bi) {
if (typeof bi !== "string")
return "";
if (mediaInfo.has(bi))
return mimeOf(bi) === "application/pdf" ? bi : "";
return bi.startsWith("data:application/pdf;") ? bi : "";
}
const videoAddresses = new Map();
function videoSrc(bj) {
if (mediaInfo.has(bj))
return bj;
if (videoAddresses.has(bj))
return videoAddresses.get(bj);
const bk = atob(bj.slice(bj.indexOf(",") + 1));
const bl = new Uint8Array(bk.length);
for (let bm = 0; bm < bk.length; bm++)
bl[bm] = bk.charCodeAt(bm);
const bn = URL.createObjectURL(new Blob([bl], { type: bj.slice(5, bj.indexOf(";")) }));
videoAddresses.set(bj, bn);
return bn;
}
function withTimeout(bo, bp) {
return new Promise((bq, br) => {
const bs = setTimeout(() => br(new Error("timeout")), bp);
bo.then((bt) => { clearTimeout(bs); bq(bt); }, (bu) => { clearTimeout(bs); br(bu); });
});
}
function videoFrame(bv) {
return new Promise((bw, bx) => {
const by = document.createElement("video");
by.muted = true;
by.playsInline = true;
by.preload = "auto";
by.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(by);
let bz = null;
const bA = (bB, bC) => { clearTimeout(bz); by.remove(); bB(bC); };
bz = setTimeout(() => bA(bx, new Error("timeout")), 8000);
let bD = false;
const bE = () => {
if (bD)
return;
bD = true;
by.currentTime = 0.1;
};
by.onloadedmetadata = bE;
by.onloadeddata = bE;
by.onseeked = () => {
try {
const bF = Math.min(1, 480 / Math.max(by.videoWidth, by.videoHeight, 1));
const bG = document.createElement("canvas");
bG.width = Math.max(1, Math.round(by.videoWidth * bF));
bG.height = Math.max(1, Math.round(by.videoHeight * bF));
bG.getContext("2d").drawImage(by, 0, 0, bG.width, bG.height);
bA(bw, bG.toDataURL("image/jpeg", 0.8));
}
catch (bH) {
bA(bx, bH);
}
};
by.onerror = () => bA(bx, new Error("no video"));
by.src = bv;
});
}
function videoThumbnail(bI) {
const bJ = URL.createObjectURL(bI);
return videoFrame(bJ).finally(() => URL.revokeObjectURL(bJ));
}
function blankPicture(bK, bL) {
return new Promise((bM) => {
const bN = document.createElement("canvas");
bN.width = bK;
bN.height = bL;
const bO = bN.getContext("2d");
bO.fillStyle = "#000000";
bO.fillRect(0, 0, bK, bL);
const bP = Math.round(bL * 0.156), bQ = Math.round(bL * 0.044);
const bR = new Image();
bR.onload = () => { bO.drawImage(bR, bK - bP - bQ, bQ, bP, bP); bM(bN.toDataURL("image/jpeg", 0.85)); };
bR.onerror = () => bM(bN.toDataURL("image/jpeg", 0.85));
bR.src = "icon-180.png";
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
function posterFor(bS) {
if (!posterCache.has(bS))
posterCache.set(bS, videoFrame(videoSrc(bS)));
return posterCache.get(bS);
}
function makePoster(bT) {
const bU = posterSource.get(bT);
if (!bU)
return;
posterFor(bU).catch(() => videoPlaceholder()).then((bV) => { bT.poster = bV; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bW, bX) => {
bW.forEach((bY) => {
if (!bY.isIntersecting)
return;
bX.unobserve(bY.target);
makePoster(bY.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bZ, b_) {
if (!b_)
return;
posterSource.set(bZ, b_);
if (posterObserver)
posterObserver.observe(bZ);
else
makePoster(bZ);
}
const lainPdfCache = new Map();
async function renderFirstPage(b$) {
const ca = await import("./lainpdf.mjs");
ca.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const cb = await bytesOf(b$);
const cc = await ca.getDocument({ data: cb }).promise;
const ce = await cc.getPage(1);
const cf = ce.getViewport({ scale: 1 });
const cg = ce.getViewport({ scale: 900 / cf.width });
const ch = document.createElement("canvas");
ch.width = Math.round(cg.width);
ch.height = Math.round(cg.height);
await ce.render({ canvasContext: ch.getContext("2d"), viewport: cg }).promise;
if (typeof cc.destroy === "function")
cc.destroy();
return ch.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(ci) {
const cj = safePdf(ci.pdf);
const ck = document.createElement("img");
ck.alt = t("firstPdfPage");
ck.className = "postImage";
if (lainPdfCache.has(cj)) {
ck.src = lainPdfCache.get(cj);
}
else {
renderFirstPage(cj).then((cl) => {
lainPdfCache.set(cj, cl);
ck.src = cl;
}).catch(() => {
ck.style.display = "none";
});
}
return ck;
}
function openPdfData(cm) {
try {
if (mediaInfo.has(cm)) {
if (!window.open(cm, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cn = Uint8Array.from(atob(cm.slice(cm.indexOf(",") + 1)), (co) => co.charCodeAt(0));
const cp = URL.createObjectURL(new Blob([cn], { type: "application/pdf" }));
if (!window.open(cp, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cp), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cq) {
const cr = safePdf(cq.pdf);
if (!cr)
return null;
const cs = document.createElement("a");
cs.href = "#";
cs.textContent = t("openPdf") + (cq.pdfName ? ": " + cq.pdfName : "");
cs.className = "postLink";
cs.addEventListener("click", (ct) => {
ct.preventDefault();
openPdfData(cr);
});
return cs;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cu) {
return cu.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cu.name);
}
function bytesToDataUrl(cv, cw) {
let cx = "";
for (let cy = 0; cy < cv.length; cy += 0x8000)
cx += String.fromCharCode.apply(null, cv.subarray(cy, cy + 0x8000));
return "data:" + cw + ";base64," + btoa(cx);
}
function id3Text(cz) {
const cA = cz[0];
const cB = cA === 1 ? "utf-16" : cA === 2 ? "utf-16be" : cA === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cB).decode(cz.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cC) {
const cD = cC[0];
const cE = cC.indexOf(0, 1);
if (cE < 0)
return null;
let cF = cE + 2;
if (cD === 1 || cD === 2) {
while (cF + 1 < cC.length && (cC[cF] !== 0 || cC[cF + 1] !== 0))
cF += 2;
cF += 2;
}
else {
while (cF < cC.length && cC[cF] !== 0)
cF++;
cF += 1;
}
const cG = cC.subarray(cF);
const cH = cG[0] === 0xFF && cG[1] === 0xD8 ? "image/jpeg" : cG[0] === 0x89 && cG[1] === 0x50 ? "image/png" : "";
return cH ? { mime: cH, bytes: cG } : null;
}
function readId3(cI) {
const cJ = new Uint8Array(cI);
const cK = {};
if (cJ.length < 10 || cJ[0] !== 0x49 || cJ[1] !== 0x44 || cJ[2] !== 0x33)
return cK;
const cL = cJ[3];
if (cL !== 3 && cL !== 4)
return cK;
const cM = (cN) => (cJ[cN] << 21) | (cJ[cN + 1] << 14) | (cJ[cN + 2] << 7) | cJ[cN + 3];
const cO = (cP) => ((cJ[cP] << 24) >>> 0) + (cJ[cP + 1] << 16) + (cJ[cP + 2] << 8) + cJ[cP + 3];
const cQ = cL === 4 ? cM : cO;
const cR = Math.min(cJ.length, 10 + cM(6));
let cS = 10;
if (cJ[5] & 0x40)
cS += cL === 4 ? cM(10) : 4 + cO(10);
while (cS + 10 <= cR && cJ[cS] !== 0) {
const cT = String.fromCharCode(cJ[cS], cJ[cS + 1], cJ[cS + 2], cJ[cS + 3]);
const cU = cQ(cS + 4);
const cV = cJ[cS + 9];
const cW = cL === 4 ? cV & 0x0C : cV & 0xC0;
const cX = cS + 10;
const cY = cJ.subarray(cX, Math.min(cR, cX + cU));
if (!cW && cY.length) {
if (cT === "TIT2")
cK.title = id3Text(cY);
else if (cT === "TPE1")
cK.artist = id3Text(cY);
else if (cT === "TALB")
cK.album = id3Text(cY);
else if (cT === "TYER" || cT === "TDRC")
cK.year = id3Text(cY).slice(0, 4);
else if (cT === "APIC" && !cK.cover)
cK.cover = id3Picture(cY);
}
cS = cX + cU;
}
return cK;
}
function audioLength(cZ) {
return new Promise((c_) => {
const c$ = URL.createObjectURL(cZ);
const da = new Audio();
const dc = (dd) => { URL.revokeObjectURL(c$); c_(dd); };
da.preload = "metadata";
da.onloadedmetadata = () => dc(isFinite(da.duration) ? da.duration : 0);
da.onerror = () => dc(0);
setTimeout(() => dc(0), 5000);
da.src = c$;
});
}
function durationText(df) {
if (!df || !isFinite(df))
return "";
return Math.floor(df / 60) + ":" + String(Math.floor(df % 60)).padStart(2, "0");
}
function audioFieldsOf(dg, dh) {
if (!dg || !dh)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dg, audioName: dh.name, audioTitle: dh.title, audioArtist: dh.artist, audioAlbum: dh.album, audioYear: dh.year, audioDuration: dh.duration, audioCover: dh.cover };
}
function showAudioPreview(di) {
previewAudioName.textContent = di ? [di.title, di.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = di ? "block" : "none";
previewAudioCover.hidden = !di;
if (!di) {
previewAudioCover.removeAttribute("src");
return;
}
if (di.cover)
previewAudioCover.src = di.cover;
else
audioPlaceholder().then((dj) => { if (currentAudioMeta === di)
previewAudioCover.src = dj; });
}
async function attachSound(dk) {
if (dk.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dl = await dk.arrayBuffer();
const dm = readId3(dl);
const dn = dk.name.includes(".") ? dk.name.split(".").pop().toLowerCase() : "";
const dp = bytesToDataUrl(new Uint8Array(dl), AUDIO_MIME[dn] || dk.type || "audio/mpeg");
const dq = dm.cover ? await scaleTo(bytesToDataUrl(dm.cover.bytes, dm.cover.mime), 480).catch(() => null) : null;
const dr = await audioLength(dk);
currentAudio = dp;
currentAudioMeta = {
name: dk.name,
title: dm.title || dk.name.replace(/\.[^.]+$/, ""),
artist: dm.artist || "",
album: dm.album || "",
year: dm.year || "",
duration: dr,
cover: dq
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
function audioCardFor(ds) {
const du = safeMedia(ds.audio, "audio");
if (!du)
return null;
const dv = document.createElement("div");
dv.className = "audioCard";
const dw = document.createElement("div");
dw.className = "audioCover";
const dz = safeMedia(ds.audioCover, "image");
if (dz) {
const dA = document.createElement("img");
dA.alt = t("coverOf") + (ds.audioTitle || t("thisTrack"));
dA.src = dz;
dw.appendChild(dA);
}
else {
const dB = document.createElement("img");
dB.alt = t("coverOf") + (ds.audioTitle || t("thisTrack"));
audioPlaceholder().then((dC) => { dB.src = dC; });
dw.appendChild(dB);
}
const dD = document.createElement("button");
dD.type = "button";
dD.className = "send-btn audioPlay";
showAudioState(dD, false);
dD.addEventListener("click", (dE) => {
dE.stopPropagation();
toggleTrack(du, dD);
});
dw.appendChild(dD);
const dF = document.createElement("div");
dF.className = "audioMeta";
const dG = [ds.audioArtist, ds.audioAlbum, ds.audioYear].filter(Boolean).join(", ");
[[ds.audioTitle || ds.audioName || t("music"), "audioTitle"], [dG, "audioArtist"], [durationText(ds.audioDuration), "audioInfo"]].forEach(([dH, dI]) => {
if (!dH)
return;
const dJ = document.createElement("div");
dJ.className = dI;
dJ.textContent = dH;
dF.appendChild(dJ);
});
dv.append(dw, dF);
return dv;
}
let currentTrack = null;
function showAudioState(dK, dL) {
dK.innerHTML = dL ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dK.setAttribute("aria-label", dL ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dM, dN) {
if (!currentTrack || currentTrack.button !== dN) {
stopAudioTrack();
const dO = new Audio(videoSrc(dM));
dO.addEventListener("ended", () => showAudioState(dN, false));
currentTrack = { audio: dO, button: dN };
}
const dP = currentTrack.audio;
if (dP.paused) {
dP.play().then(() => showAudioState(dN, true)).catch(() => showAudioState(dN, false));
}
else {
dP.pause();
showAudioState(dN, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dQ, dR, dS) {
const dT = document.createElement("div");
dT.className = "swipeWrap";
const dU = document.createElement("button");
dU.className = "trash-btn";
dU.setAttribute("aria-label", t("deletePost"));
dU.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dU.addEventListener("click", (dV) => { dV.stopPropagation(); dR(); });
dQ.classList.add("swipeCard");
dT.appendChild(dU);
dT.appendChild(dQ);
let dW = false, dX = 0, dY = 0, dZ = 0, d_ = false, d$ = 0, ea = false;
const eb = (ec, ed) => {
dQ.style.transition = ed ? "transform 0.2s ease" : "none";
dQ.style.transform = "translateX(" + ec + "px)";
d$ = ec;
};
dQ.addEventListener("pointerdown", (ee) => {
dX = ee.clientX;
dY = ee.clientY;
dZ = d$;
d_ = false;
ea = true;
});
dQ.addEventListener("pointermove", (ef) => {
if (!ea)
return;
const eg = ef.clientX - dX;
const eh = ef.clientY - dY;
if (!d_) {
if (Math.abs(eh) > 8 && Math.abs(eh) >= Math.abs(eg)) {
ea = false;
return;
}
if (Math.abs(eg) > 8) {
d_ = true;
dQ.setPointerCapture(ef.pointerId);
}
}
if (d_)
eb(Math.max(-SWIPE_REVEAL, Math.min(0, dZ + eg)), false);
});
const ei = () => {
ea = false;
if (!d_)
return;
dW = d$ < -SWIPE_REVEAL / 2;
eb(dW ? -SWIPE_REVEAL : 0, true);
};
dQ.addEventListener("pointerup", ei);
dQ.addEventListener("pointercancel", ei);
dQ.addEventListener("click", (ej) => {
if (d_) {
ej.stopPropagation();
d_ = false;
return;
}
if (dW) {
ej.stopPropagation();
dW = false;
eb(0, true);
return;
}
if (ej.target.closest && ej.target.closest("video"))
return;
dS();
});
return dT;
}
function addInlineLainScript(ek, eo) {
const ep = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let eq = 0;
let er;
while ((er = ep.exec(eo))) {
const et = er[0];
if (/^[@#]/.test(et) && /[\p{L}\p{N}_.&\/]/u.test(er.index > 0 ? eo.charAt(er.index - 1) : ""))
continue;
if (er.index > eq)
ek.appendChild(document.createTextNode(eo.slice(eq, er.index)));
let eu;
if (et.startsWith("||")) {
eu = document.createElement("span");
eu.className = "spoiler";
eu.textContent = et.slice(2, -2);
eu.addEventListener("click", (ew) => {
ew.stopPropagation();
eu.classList.toggle("revealed");
});
}
else if (et.startsWith("**")) {
eu = document.createElement("strong");
eu.textContent = et.slice(2, -2);
}
else if (et.startsWith("~~")) {
eu = document.createElement("s");
eu.textContent = et.slice(2, -2);
}
else if (et.startsWith("{{")) {
eu = document.createElement("code");
eu.textContent = et.slice(2, -2);
}
else if (et.startsWith("[")) {
const ex = et.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
eu = document.createElement("a");
eu.href = ex[2];
eu.target = "_blank";
eu.rel = "noopener noreferrer";
eu.textContent = ex[1];
eu.addEventListener("click", (ey) => ey.stopPropagation());
}
else if (et.startsWith("@") || et.startsWith("#")) {
eu = document.createElement("a");
eu.href = "#";
eu.className = et.startsWith("@") ? "mention" : "hashtag";
eu.textContent = et;
eu.addEventListener("click", (ez) => {
ez.preventDefault();
ez.stopPropagation();
openTagPage(et[0], et.slice(1));
});
}
else {
eu = document.createElement("em");
eu.textContent = et.slice(1, -1);
}
ek.appendChild(eu);
eq = er.index + et.length;
}
if (eq < eo.length)
ek.appendChild(document.createTextNode(eo.slice(eq)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(eA) {
const eB = CAPSULE_RE.exec(eA || "");
if (!eB)
return null;
const eC = +eB[2], eD = +eB[3];
const eE = new Date(+eB[1], eC - 1, eD, eB[4] ? +eB[4] : 0, eB[5] ? +eB[5] : 0);
if (eE.getMonth() !== eC - 1 || eE.getDate() !== eD)
return null;
return { opens: eE, hasTime: !!eB[4], body: eA.slice(eB[0].length) };
}
function capsuleLocked(eF) {
const eG = capsuleOf(eF);
return !!eG && (Date.now() < eG.opens.getTime() || isSealed(eF));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eH, eI) => {
const eJ = indexedDB.open("wiredKeys", 1);
eJ.onupgradeneeded = () => eJ.result.createObjectStore("keys");
eJ.onsuccess = () => eH(eJ.result);
eJ.onerror = () => eI(eJ.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eK = await openKeyDb();
const eL = await new Promise((eM, eN) => {
const eO = eK.transaction("keys").objectStore("keys").get("capsule");
eO.onsuccess = () => eM(eO.result);
eO.onerror = () => eN(eO.error);
});
if (eL)
return eL;
const eP = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eQ, eR) => {
const eS = eK.transaction("keys", "readwrite");
eS.objectStore("keys").put(eP, "capsule");
eS.oncomplete = () => eQ();
eS.onerror = () => eR(eS.error);
});
return eP;
})().catch((eT) => { capsuleKeyPromise = null; throw eT; });
}
return capsuleKeyPromise;
}
function bytesToB64(eU) {
let eV = "";
for (const eW of eU)
eV += String.fromCharCode(eW);
return btoa(eV);
}
function b64ToBytes(eX) {
return Uint8Array.from(atob(eX), (eY) => eY.charCodeAt(0));
}
function isSealed(eZ) {
const e_ = CAPSULE_RE.exec(eZ || "");
return !!e_ && e_[0].endsWith("\n") && eZ.slice(e_[0].length).startsWith(SEAL_MARK);
}
async function sealText(e$) {
const fa = CAPSULE_RE.exec(e$ || "");
if (!fa || !fa[0].endsWith("\n") || isSealed(e$))
return e$;
const fb = fa[0].slice(0, -1);
const fc = await capsuleKey();
const fd = crypto.getRandomValues(new Uint8Array(12));
const fe = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fd, additionalData: new TextEncoder().encode(fb), tagLength: 128 }, fc, new TextEncoder().encode(e$.slice(fa[0].length))));
const ff = new Uint8Array(12 + fe.length);
ff.set(fd, 0);
ff.set(fe, 12);
return fb + "\n" + SEAL_MARK + bytesToB64(ff);
}
async function openText(fg) {
if (!isSealed(fg))
return fg;
const fh = CAPSULE_RE.exec(fg);
const fi = fh[0].slice(0, -1);
try {
const fj = await capsuleKey();
const fk = b64ToBytes(fg.slice(fh[0].length + SEAL_MARK.length));
const fl = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fk.subarray(0, 12), additionalData: new TextEncoder().encode(fi), tagLength: 128 }, fj, fk.subarray(12));
return fi + "\n" + new TextDecoder().decode(fl);
}
catch {
return fg;
}
}
async function openPosts(fm) {
return Promise.all(fm.map(async (fo) => (fo.text ? Object.assign({}, fo, { text: await openText(fo.text) }) : fo)));
}
async function sealPosts(fp) {
try {
return await Promise.all(fp.map(async (fq) => (fq.text && capsuleOf(fq.text) ? Object.assign({}, fq, { text: await sealText(fq.text) }) : fq)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fs) {
const ft = capsuleOf(fs);
return ft ? ft.body : (fs || "");
}
function tagsOf(fu, fv) {
const fw = fv === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fu.matchAll(fw)].map((fx) => fx[1].toLowerCase());
}
function openTagPage(fy, fz) {
const fA = fz.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fB) => fB.remove());
const fC = loadEntries().filter((fD) => fD.text && !capsuleLocked(fD.text) && tagsOf(visibleText(fD.text), fy).includes(fA)).reverse();
const fE = document.createElement("div");
fE.className = "mentionPage";
const fF = document.createElement("div");
fF.className = "scriptFileTitle";
fF.textContent = fy + fz + " \u00B7 " + fC.length + (fC.length === 1 ? t("postOne") : t("postMany"));
fE.appendChild(fF);
if (fC.length === 0) {
const fG = document.createElement("div");
fG.className = "scriptsEmpty";
fG.textContent = t("noPostsWith").replace("{x}", fy + fz);
fE.appendChild(fG);
}
for (const fH of fC) {
const fI = document.createElement("div");
fI.className = "mentionPost";
const fJ = document.createElement("div");
fJ.className = "time";
fJ.textContent = timeOnScreen(fH.time) + (fH.edited ? " \u00B7 " + t("editedMark") : "");
const fK = document.createElement("div");
fK.className = "text";
renderLainScript(fK, visibleText(fH.text));
fI.append(fJ, fK);
fE.appendChild(fI);
}
openFullPanel(fE);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fL, fM, fN) {
const fO = document.createElement("span");
fO.className = fM;
fO.textContent = fN;
fL.appendChild(fO);
}
function highlightCode(fP, fQ) {
CODE_TOKEN.lastIndex = 0;
let fR;
while ((fR = CODE_TOKEN.exec(fQ)) !== null) {
const fS = fR[0];
const fT = fQ.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fS.startsWith("//") || fS.startsWith("/*")) {
addSpan(fP, "token comment", fS);
}
else if (fS[0] === '"' || fS[0] === "'") {
const fU = fS.split(/(\\.)/);
fU.forEach(fV => {
if (!fV)
return;
addSpan(fP, fV.startsWith("\\") ? "token regex" : "token string", fV);
});
}
else if (fS[0] === "#" || /^[ \t]+#/.test(fS)) {
const fW = fS.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fP, "token keyword", fW[1]);
fW[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fX => {
if (!fX)
return;
addSpan(fP, /^[<"]/.test(fX) ? "token string" : "", fX);
});
}
else if (/^\d/.test(fS)) {
addSpan(fP, "token number", fS);
}
else if (/^[A-Za-z_]/.test(fS)) {
if (CODE_KEYWORDS.has(fS))
addSpan(fP, "token keyword", fS);
else if (fT && fT[1] === "(")
addSpan(fP, "token function", fS);
else
fP.appendChild(document.createTextNode(fS));
}
else {
fP.appendChild(document.createTextNode(fS));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fY, fZ) {
const f_ = document.createElement("div");
f_.className = "md-codeBox";
const f$ = document.createElement("div");
f$.className = "md-codeHead";
const ga = document.createElement("span");
ga.textContent = t("codeWord");
const gb = document.createElement("span");
gb.className = "md-codeTools";
const gc = document.createElement("button");
gc.type = "button";
gc.setAttribute("aria-label", t("copyCode"));
gc.innerHTML = CODE_ICON_COPY;
const gd = document.createElement("button");
gd.type = "button";
gd.setAttribute("aria-label", t("showCodeFull"));
gd.innerHTML = CODE_ICON_FULL;
gb.append(gc, gd);
f$.append(ga, gb);
f_.append(f$, fY);
gc.addEventListener("click", async (ge) => {
ge.stopPropagation();
try {
await navigator.clipboard.writeText(fZ.textContent);
ga.textContent = t("copied");
setTimeout(() => { ga.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gd.addEventListener("click", (gf) => {
gf.stopPropagation();
openCodeFull(fZ);
});
return f_;
}
function openCodeFull(gg) {
const gh = document.createElement("div");
gh.className = "md-codeBox";
const gi = document.createElement("div");
gi.className = "md-codeHead";
const gj = document.createElement("span");
gj.textContent = t("codeWord");
const gk = document.createElement("span");
gk.className = "md-codeTools";
const gl = document.createElement("button");
gl.type = "button";
gl.setAttribute("aria-label", t("copyCode"));
gl.innerHTML = CODE_ICON_COPY;
gl.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gg.textContent);
gj.textContent = t("copied");
setTimeout(() => { gj.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gk.appendChild(gl);
gi.append(gj, gk);
const gm = document.createElement("pre");
gm.className = "md-code language-arm codeFullText";
gm.appendChild(gg.cloneNode(true));
gh.append(gi, gm);
openFullPanel(gh);
}
function openFullPanel(gn) {
const go = document.createElement("div");
go.className = "codeFull";
const gp = document.createElement("button");
gp.type = "button";
gp.className = "plus-btn";
gp.setAttribute("aria-label", t("close"));
gp.innerHTML = CODE_ICON_BACK;
go.append(gp, gn);
gp.addEventListener("click", (gq) => { gq.stopPropagation(); go.remove(); });
document.body.appendChild(go);
}
function pngBlobOf(gr) {
return new Promise((gs, gt) => {
const gu = new Image();
gu.onload = () => {
const gv = document.createElement("canvas");
gv.width = gu.naturalWidth;
gv.height = gu.naturalHeight;
gv.getContext("2d").drawImage(gu, 0, 0);
gv.toBlob((gw) => (gw ? gs(gw) : gt(new Error("no image"))), "image/png");
};
gu.onerror = gt;
gu.src = gr;
});
}
async function shareVideo(gx) {
const gy = await (await fetch(gx)).blob();
const gz = new File([gy], "wired-video.mp4", { type: gy.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gz] })) {
await navigator.share({ files: [gz], title: "Wired video" });
}
}
async function shareOrDownload(gA) {
if (navigator.canShare && navigator.canShare({ files: [gA] })) {
try {
await navigator.share({ files: [gA], title: gA.name });
return;
}
catch (gB) {
if (gB && gB.name === "AbortError")
return;
}
}
const gC = URL.createObjectURL(gA);
const gD = document.createElement("a");
gD.href = gC;
gD.download = gA.name;
document.body.appendChild(gD);
gD.click();
gD.remove();
setTimeout(() => URL.revokeObjectURL(gC), 1000);
}
async function downloadTextFile(gE) {
try {
let gF = gE.ls || null;
let gG = gF ? await LainDB.get(gF, "scripts") : undefined;
if (typeof gG === "string") {
gG = await openText(gG);
if (isSealed(gG))
return;
}
else {
gF = lsNameNow();
gG = gE.text;
await LainDB.put(gF, await sealText(gG), "scripts");
const gH = loadEntries();
const gI = gH.findIndex((gJ) => gJ.time === gE.time && gJ.text === gE.text && !gJ.photo && !gJ.video && !gJ.pdf);
if (gI >= 0) {
gH[gI].ls = gF;
saveEntries(gH);
}
}
await shareOrDownload(new File([gG], gF, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gK) {
const gL = safeMedia(gK.photo, "image");
if (gL)
return { src: gL, name: "picture" + extOf(gL, ".jpg"), label: "picture" };
const gM = safeMedia(gK.video, "video");
if (gM)
return { src: gM, name: "video" + extOf(gM, ".mp4"), label: "video" };
const gN = safePdf(gK.pdf);
if (gN)
return { src: gN, name: gK.pdfName || "document.pdf", label: "PDF" };
const gO = safeMedia(gK.audio, "audio");
if (gO)
return { src: gO, name: gK.audioName || "music" + extOf(gO, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gP, gQ) {
const gR = mediaInfo.has(gP) ? mediaInfo.get(gP).blob : dataUrlToBlob(gP);
return new File([gR], gQ, { type: mimeOf(gP) });
}
function sharePost(gS) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gT = {};
if (gS.text)
gT.text = gS.text;
const gU = postMediaFile(gS);
if (gU) {
let gV = null;
try {
gV = fileOfMedia(gU.src, gU.name);
}
catch {
gV = null;
}
if (gV && navigator.canShare && navigator.canShare({ files: [gV] }))
gT.files = [gV];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gT.text && !gT.files)
return;
try {
navigator.share(gT).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gW, gX) {
let gY;
try {
gY = fileOfMedia(gW, gX);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gY).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gZ) {
const g_ = document.createDocumentFragment();
const g$ = safeMedia(gZ.photo, "image");
const ha = safeMedia(gZ.video, "video");
const hb = safePdf(gZ.pdf);
const hc = safeMedia(gZ.audio, "audio");
const hd = document.createElement("div");
hd.className = "userPostHeader";
const he = timeOnScreen(gZ.time) + (gZ.edited ? " \u00B7 " + t("editedMark") : "");
const hf = document.createElement("span");
hf.className = "time";
hf.textContent = he;
hd.appendChild(hf);
if (gZ.text || g$ || ha || hb || hc) {
const hg = document.createElement("span");
hg.className = "md-codeTools";
const hh = document.createElement("button");
hh.type = "button";
hh.setAttribute("aria-label", gZ.text ? t("copyPost") : g$ ? t("copyPicture") : ha ? t("shareVideo") : hc ? t("shareMusic") : t("sharePdf"));
hh.innerHTML = CODE_ICON_COPY;
const hi = document.createElement("button");
hi.type = "button";
hi.setAttribute("aria-label", t("showPostFull"));
hi.innerHTML = CODE_ICON_FULL;
const hj = document.createElement("button");
hj.type = "button";
hj.setAttribute("aria-label", t("sharePost"));
hj.innerHTML = CODE_ICON_SHARE;
hj.addEventListener("click", (hk) => {
hk.stopPropagation();
sharePost(gZ);
});
let hl = null;
const hn = postMediaFile(gZ);
if (hn || gZ.text) {
hl = document.createElement("button");
hl.type = "button";
hl.setAttribute("aria-label", hn ? t("downloadWord") + hn.label : t("downloadText"));
hl.innerHTML = CODE_ICON_DOWNLOAD;
hl.addEventListener("click", (ho) => {
ho.stopPropagation();
if (hn)
downloadMediaFile(hn.src, hn.name);
else
downloadTextFile(gZ);
});
}
const hp = () => {
hf.textContent = t("copied");
setTimeout(() => { hf.textContent = he; }, 1500);
};
hh.addEventListener("click", async (hq) => {
hq.stopPropagation();
try {
if (gZ.text) {
await navigator.clipboard.writeText(gZ.text);
hp();
}
else if (g$) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(g$) })]);
hp();
}
else if (ha) {
await shareVideo(videoSrc(ha));
}
else if (hb) {
const hr = await (await fetch(hb)).blob();
await shareOrDownload(new File([hr], gZ.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (hc) {
const hs = await (await fetch(hc)).blob();
await shareOrDownload(new File([hs], gZ.audioName || "sound.mp3", { type: hs.type || "audio/mpeg" }));
}
}
catch { }
});
hi.addEventListener("click", (ht) => {
ht.stopPropagation();
if (hc) {
const hu = document.createElement("div");
hu.className = "codeFullStack";
hu.appendChild(audioCardFor(gZ));
if (gZ.text) {
const hv = document.createElement("div");
hv.className = "text";
renderLainScript(hv, visibleText(gZ.text));
hu.appendChild(hv);
}
openFullPanel(hu);
return;
}
if (ha || g$) {
const hw = document.createElement("div");
hw.className = "codeFullStack";
if (ha) {
const hx = document.createElement("video");
hx.className = "codeFullMedia";
hx.controls = true;
hx.playsInline = true;
hx.src = videoSrc(ha);
hw.appendChild(hx);
}
else {
const hy = document.createElement("img");
hy.className = "codeFullMedia";
hy.alt = t("photoInPost");
hy.src = g$;
hw.appendChild(hy);
}
if (gZ.text) {
const hz = document.createElement("div");
hz.className = "text";
renderLainScript(hz, visibleText(gZ.text));
hw.appendChild(hz);
}
openFullPanel(hw);
}
else if (gZ.text) {
const hA = document.createElement("div");
hA.className = "text";
renderLainScript(hA, visibleText(gZ.text));
openFullPanel(hA);
}
else if (hb) {
openPdfData(hb);
}
});
const hB = mailHeaderButton(visibleText(gZ.text));
const hC = blogHeaderButton(visibleText(gZ.text));
hg.append(hj, hh, ...(hl ? [hl] : []), ...(hB ? [hB] : []), ...(hC ? [hC] : []), hi);
g_.toolsRow = hg;
}
const hD = document.createElement("div");
hD.className = "statRule headRule";
g_.append(hd, hD);
return g_;
}
function renderLainScript(hE, hF) {
const hG = hF.split("\n");
for (let hH = 0; hH < hG.length; hH++) {
const hI = hG[hH];
if (hI.trim() === "{{") {
const hJ = hG.findIndex((hK, hL) => hL > hH && hK.trim() === "}}");
if (hJ > hH) {
const hM = document.createElement("pre");
hM.className = "md-code language-arm";
const hN = document.createElement("code");
highlightCode(hN, hG.slice(hH + 1, hJ).join("\n"));
hM.appendChild(hN);
hE.appendChild(codeBox(hM, hN));
hH = hJ;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hI)) {
hE.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hO = document.createElement("div");
hO.className = "md-line";
let hP = hI;
let hQ;
if ((hQ = /^(#{1,4})\s+(.*)$/.exec(hI))) {
hO.classList.add("md-heading", "md-h" + hQ[1].length);
hP = hQ[2];
}
else if ((hQ = /^((?:>\s?)+)(.*)$/.exec(hI))) {
const hR = Math.min(4, (hQ[1].match(/>/g) || []).length);
hO.classList.add("md-quote", "md-quote-" + hR);
hP = hQ[2];
}
else {
const hS = /^([ \t]*)(.*)$/.exec(hI);
const hT = Math.min(4, Math.floor(hS[1].replace(/\t/g, "  ").length / 2));
if (hT > 0)
hO.classList.add("md-indent-" + hT);
hP = hS[2];
if ((hQ = /^[-*+]\s+(.*)$/.exec(hP))) {
hP = "\u2022 " + hQ[1];
hO.classList.add("md-item");
}
}
addInlineLainScript(hO, hP);
hE.appendChild(hO);
}
}
function mailOf(hU) {
const hV = (hU || "").replace(/\r/g, "").split("\n");
const hW = /^\s*[-\u2014]{2,}\s*$/;
if (hV.length < 4 || !hW.test(hV[0]))
return null;
const hX = {};
let hY = 1;
for (; hY < hV.length && !hW.test(hV[hY]); hY++) {
const hZ = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hV[hY]);
if (!hZ)
return null;
hX[hZ[1].toLowerCase()] = hZ[2];
}
if (hY >= hV.length)
return null;
const h_ = hX.to || "";
const h$ = hX.subject || "";
if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(h_) || !h$)
return null;
const ia = hV.slice(hY + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: h_, subject: h$, body: ia };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(ib) {
return "mailto:" + encodeURIComponent(ib.to) + "?subject=" + encodeURIComponent(ib.subject) + "&body=" + encodeURIComponent(ib.body);
}
function mailHeaderButton(ic) {
const ie = mailOf(ic);
if (!ie || mailLinkOf(ie).length > MAIL_LIMIT)
return null;
const ig = document.createElement("button");
ig.type = "button";
ig.className = "mailHeaderBtn";
ig.setAttribute("aria-label", t("sendMail"));
ig.innerHTML = MAIL_ICON;
ig.addEventListener("click", (ih) => {
ih.stopPropagation();
window.location.href = mailLinkOf(ie);
});
return ig;
}
function mailWarningFor(ii) {
const ij = mailOf(ii);
if (!ij || mailLinkOf(ij).length <= MAIL_LIMIT)
return null;
const ik = document.createElement("div");
ik.className = "mailWarning";
ik.textContent = t("mailTooLong");
return ik;
}
function webOnlyOf(il) {
return /^https:\/\/[^\s<>"']+$/.test(String(il || "").trim());
}
function textEndingOf(im) {
return mailOf(im) ? ".lmail" : webOnlyOf(im) ? ".lweb" : blogOf(im) ? ".lblog" : ".ltext";
}
function blogOf(io) {
const ip = (io || "").replace(/\r/g, "").split("\n");
const iq = /^\s*[-\u2014]{2,}\s*$/;
if (ip.length < 5 || !iq.test(ip[0]))
return null;
const ir = {};
let is = 1;
for (; is < ip.length && !iq.test(ip[is]); is++) {
const iu = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(ip[is]);
if (!iu)
return null;
ir[iu[1].toLowerCase()] = iu[2];
}
if (is >= ip.length)
return null;
const iw = ir.author || "";
const ix = ir.title || "";
const iy = ir.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(iw) || !ix || !/^\d{4}-\d{2}-\d{2}$/.test(iy))
return null;
const iz = ip.slice(is + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: iw, title: ix, date: iy, body: iz };
}
function blogHeadFor(iA) {
const iB = document.createElement("div");
iB.className = "blogHead";
const iC = document.createElement("div");
iC.className = "blogTitle";
iC.textContent = iA.title;
const iD = document.createElement("div");
iD.className = "blogMeta";
const iE = document.createElement("a");
iE.href = "#";
iE.className = "mention";
iE.textContent = iA.author;
iE.addEventListener("click", (iF) => {
iF.preventDefault();
iF.stopPropagation();
openTagPage("@", iA.author.slice(1));
});
const iG = document.createElement("span");
iG.textContent = " \u00B7 " + iA.date;
iD.append(iE, iG);
iB.append(iC, iD);
return iB;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(iH) {
if (!blogOf(iH))
return null;
const iI = document.createElement("button");
iI.type = "button";
iI.className = "blogHeaderBtn";
iI.setAttribute("aria-label", t("blogPost"));
iI.innerHTML = BLOG_ICON;
return iI;
}
function linkPreviewFor(iJ) {
const iK = /https:\/\/[^\s<>"']+/.exec(iJ || "");
if (!iK)
return null;
const iL = iK[0].replace(/[.,;:!?)]+$/, "");
let iM = "";
try {
iM = new URL(iL).hostname;
}
catch (iN) {
return null;
}
if (!iM)
return null;
const iO = document.createElement("div");
iO.className = "linkPreview";
const iP = document.createElement("a");
iP.className = "linkPreviewPic";
iP.href = iL;
iP.target = "_blank";
iP.rel = "noopener noreferrer";
iP.setAttribute("aria-label", t("openLink"));
const iQ = document.createElement("img");
iQ.src = "link-default.png";
iQ.alt = "";
iQ.width = 1200;
iQ.height = 630;
iQ.loading = "lazy";
iP.appendChild(iQ);
const iR = document.createElement("a");
iR.className = "linkPreviewDomain";
iR.href = iL;
iR.target = "_blank";
iR.rel = "noopener noreferrer";
iR.textContent = iM;
iO.append(iP, iR);
return iO;
}
function renderList(iS) {
stopAudioTrack();
const iT = iS || loadEntries();
nextCapsuleAt = Math.min(...iT.map((iU) => { const iV = capsuleOf(iU.text); return iV && Date.now() < iV.opens.getTime() ? iV.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iT.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iW = document.createDocumentFragment();
iT.map((iX, iY) => ({ e: iX, i: iY })).forEach(({ e: iZ, i: i_ }) => {
const i$ = document.createElement("div");
i$.className = "entry";
const ja = capsuleOf(iZ.text);
if (ja && capsuleLocked(iZ.text)) {
const jb = isSealed(iZ.text);
i$.classList.add("locked");
i$.appendChild(userPostHeader({ time: iZ.time, edited: iZ.edited }));
const jc = document.createElement("div");
jc.className = "capsuleNote";
jc.textContent = jb && Date.now() >= ja.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(ja.opens);
i$.appendChild(jc);
iW.appendChild(makeSwipeable(i$, () => deleteEntry(i_), () => { if (!jb)
editEntry(i_); }));
return;
}
const jd = userPostHeader(Object.assign({}, iZ, { text: visibleText(iZ.text) }));
i$.appendChild(jd);
if (safeMedia(iZ.photo, "image")) {
const je = document.createElement("img");
je.src = safeMedia(iZ.photo, "image");
je.alt = t("photoInPost");
je.className = "postMedia";
i$.classList.add("hasMedia");
i$.appendChild(je);
}
if (safeMedia(iZ.video, "video")) {
const jf = document.createElement("video");
jf.src = videoSrc(safeMedia(iZ.video, "video"));
jf.controls = true;
jf.preload = "metadata";
if (safeMedia(iZ.videoThumb, "image"))
jf.poster = safeMedia(iZ.videoThumb, "image");
else
queuePoster(jf, safeMedia(iZ.video, "video"));
jf.playsInline = true;
jf.className = "postVideo postMedia";
i$.classList.add("hasMedia");
i$.appendChild(jf);
}
const jg = pdfLinkFor(iZ);
if (jg) {
i$.appendChild(pdfPreviewFor(iZ));
i$.appendChild(jg);
}
const jh = audioCardFor(iZ);
if (jh)
i$.appendChild(jh);
const ji = visibleText(iZ.text);
if (!safeMedia(iZ.photo, "image") && !safeMedia(iZ.video, "video")) {
const jj = linkPreviewFor(ji);
if (jj)
i$.appendChild(jj);
}
if (ji) {
const jk = blogOf(ji);
if (jk)
i$.appendChild(blogHeadFor(jk));
const jl = document.createElement("div");
jl.className = "text";
renderLainScript(jl, jk ? jk.body : ji);
i$.appendChild(jl);
const jm = mailWarningFor(ji);
if (jm)
i$.appendChild(jm);
}
i$.appendChild(postToolsFooter(jd.toolsRow, iZ, i_));
if (iZ.emojis && iZ.emojis.length) {
const jn = document.createElement("div");
jn.className = "emojis";
jn.textContent = iZ.emojis.join(" ");
i$.appendChild(jn);
}
iW.appendChild(makeSwipeable(i$, () => deleteEntry(i_), () => editEntry(i_)));
});
postList.appendChild(iW);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(jo) {
editArea.value = jo;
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
function editEntry(jp) {
const jq = loadEntries()[jp];
if (!jq)
return;
editIndex = jp;
const jr = [jq.text || "", ...(jq.emojis || [])].filter(Boolean).join(" ");
currentPhoto = jq.photo || null;
currentVideo = jq.video || null;
currentVideoThumb = safeMedia(jq.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(jq.pdf) || null;
currentPdfName = jq.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(jq.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: jq.audioName || "", title: jq.audioTitle || "", artist: jq.audioArtist || "", album: jq.audioAlbum || "", year: jq.audioYear || "", duration: jq.audioDuration || 0, cover: safeMedia(jq.audioCover, "image") || null } : null;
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
openEditor(jr);
}
function deleteEntry(js) {
const jt = loadEntries();
const ju = jt[js];
jt.splice(js, 1);
const jv = () => { if (ju && ju.ls)
LainDB.del(ju.ls, "scripts").catch(() => { }); };
saveEntries(jt, () => renderList(), jv);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const jw = messageBox.scrollHeight;
const jx = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(jw, jx) + "px";
messageBox.style.overflowY = jw > jx ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jy = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jy;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jz) {
const jA = jz || new Date();
const jB = jA.toLocaleDateString("en-GB", { weekday: "short" });
const jC = jA.toLocaleDateString("en-GB", { month: "short" });
const jD = jA.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jB + " " + jA.getDate() + ". " + jC + " " + jA.getFullYear() + " @ " + jD;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jE) { return jE.charAt(0).toUpperCase() + jE.slice(1); }
function dateTextOnScreen(jF) {
if (isEnglish())
return now(jF);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jF);
}
function timeOnScreen(jG) {
const jH = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jG || "");
const jI = jH ? MONTHS_EN.indexOf(jH[2]) : -1;
if (!jH || jI < 0 || isEnglish())
return jG;
const jJ = (+jH[4] % 12) + (jH[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jH[3], jI, +jH[1], jJ, +jH[5]));
}
function monthOnScreen(jK) {
if (isEnglish())
return MONTH_NAMES[jK];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jK, 1)));
}
function dayOnScreen(jL, jM, jN) {
if (isEnglish())
return jN + " " + MONTHS_EN[jM - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jL, jM - 1, jN));
}
function shrinkPhoto(jO) {
return new Promise((jP, jQ) => {
const jR = URL.createObjectURL(jO);
const jS = new Image();
jS.onload = () => {
const jT = 900;
const jU = Math.min(1, jT / Math.max(jS.width, jS.height));
const jV = document.createElement("canvas");
jV.width = Math.round(jS.width * jU);
jV.height = Math.round(jS.height * jU);
const jW = jV.getContext("2d");
jW.fillStyle = "#ffffff";
jW.fillRect(0, 0, jV.width, jV.height);
jW.drawImage(jS, 0, 0, jV.width, jV.height);
URL.revokeObjectURL(jR);
jP(jV.toDataURL("image/jpeg", 0.8));
};
jS.onerror = () => { URL.revokeObjectURL(jR); jQ(); };
jS.src = jR;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jX = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jX && !searchOnlyEdited)
return;
const jY = loadEntries().map((jZ, j_) => ({ e: jZ, i: j_ })).filter(({ e: j$ }) => {
if (searchOnlyEdited && !j$.edited)
return false;
if (capsuleLocked(j$.text))
return false;
if (!jX)
return true;
const ka = j$.pdf ? " open pdf " + (j$.pdfName || "") : "";
const kb = j$.audio ? " " + [j$.audioTitle, j$.audioArtist, j$.audioAlbum].filter(Boolean).join(" ") : "";
const kc = ((j$.time || "") + " " + visibleText(j$.text) + " " + (j$.emojis || []).join(" ") + ka + kb).toLowerCase();
return kc.includes(jX);
});
if (jY.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jY.forEach(({ e: kd, i: ke }) => {
const kf = document.createElement("div");
kf.className = "entry";
const kg = userPostHeader(Object.assign({}, kd, { text: visibleText(kd.text) }));
kf.appendChild(kg);
if (safeMedia(kd.photo, "image")) {
const kh = document.createElement("img");
kh.src = safeMedia(kd.photo, "image");
kh.alt = t("photoInPost");
kh.className = "postMedia";
kf.classList.add("hasMedia");
kf.appendChild(kh);
}
if (safeMedia(kd.video, "video")) {
const ki = document.createElement("video");
ki.src = videoSrc(safeMedia(kd.video, "video"));
ki.controls = true;
ki.preload = "metadata";
if (safeMedia(kd.videoThumb, "image"))
ki.poster = safeMedia(kd.videoThumb, "image");
else
queuePoster(ki, safeMedia(kd.video, "video"));
ki.playsInline = true;
ki.className = "postVideo postMedia";
kf.classList.add("hasMedia");
kf.appendChild(ki);
}
const kj = pdfLinkFor(kd);
if (kj) {
kf.appendChild(pdfPreviewFor(kd));
kf.appendChild(kj);
}
const kk = audioCardFor(kd);
if (kk)
kf.appendChild(kk);
const kl = visibleText(kd.text);
if (!safeMedia(kd.photo, "image") && !safeMedia(kd.video, "video")) {
const km = linkPreviewFor(kl);
if (km)
kf.appendChild(km);
}
if (kl) {
const kn = blogOf(kl);
if (kn)
kf.appendChild(blogHeadFor(kn));
const ko = document.createElement("div");
ko.className = "text";
renderLainScript(ko, kn ? kn.body : kl);
kf.appendChild(ko);
const kp = mailWarningFor(kl);
if (kp)
kf.appendChild(kp);
}
kf.appendChild(postToolsFooter(kg.toolsRow, kd, ke));
if (kd.emojis && kd.emojis.length) {
const kq = document.createElement("div");
kq.className = "emojis";
kq.textContent = kd.emojis.join(" ");
kf.appendChild(kq);
}
searchList.appendChild(makeSwipeable(kf, () => { deleteEntry(ke); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(ke); }));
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
const kr = localStorage.getItem(THEME_KEY);
return kr && Object.prototype.hasOwnProperty.call(THEME_LOOK, kr) ? kr : null;
}
catch {
return null;
}
}
function currentMode() {
const ks = document.documentElement.getAttribute("data-theme");
if (ks)
return ks;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(kt) {
const ku = document.documentElement;
if (kt)
ku.setAttribute("data-theme", THEME_LOOK[kt]);
else
ku.removeAttribute("data-theme");
try {
if (kt)
localStorage.setItem(THEME_KEY, kt);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const kv = currentMode();
themeBtn.innerHTML = kv === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", kv === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = kv === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (kw) { }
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
navBtn.addEventListener("click", (kx) => {
kx.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(ky) {
return ky.slice(4, 8) + ky.slice(2, 4) + ky.slice(0, 2) + ky.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(kz, kA) {
const kB = (kC, kD) => kD.every((kE, kF) => kz[kC + kF] === kE);
const kG = (kH, kI) => [...kI].every((kJ, kK) => kz[kH + kK] === kJ.charCodeAt(0));
if (kA === "image/jpeg")
return kB(0, [0xff, 0xd8, 0xff]);
if (kA === "image/png")
return kB(0, [0x89, 0x50, 0x4e, 0x47]);
if (kA === "image/gif")
return kG(0, "GIF8");
if (kA === "image/webp")
return kG(0, "RIFF") && kG(8, "WEBP");
if (kA === "image/heic")
return kG(4, "ftyp");
if (kA === "application/pdf")
return kG(0, "%PDF");
if (kA === "video/webm")
return kB(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kA.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kL) => kG(4, kL));
return false;
}
function mediaEndingOf(kM) {
if (kM === "application/pdf")
return ".lpdf";
if (kM.startsWith("image/"))
return ".lpic";
if (kM.startsWith("video/"))
return ".lvideo";
if (kM.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kN) {
const kO = kN.name.includes(".") ? kN.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kO))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kO))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kP = MEDIA_MIME[kO];
if (!kP)
return null;
const kQ = kP === "application/pdf" ? MAX_PDF_BYTES : kP.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kP), mime: kP, max: kQ, text: false };
}
async function renameLsFiles(kR) {
let kS = false;
const kT = new Map();
for (const kU of kR) {
if (typeof kU.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kU.ls))
continue;
const kV = kU.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kU.text);
if (kV === kU.ls)
continue;
kT.set(kU.ls, kV);
kU.ls = kV;
kS = true;
}
const kW = [];
for (const kX of ["scripts", "LainArchive"]) {
const kY = (await LainDB.keys(kX)).filter((kZ) => /\.(ls|lt|lc)$/.test(kZ) || (kX === "scripts" && kT.has(kZ)));
for (const k_ of kY) {
const k$ = (kX === "scripts" && kT.get(k_)) || k_.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const la = await LainDB.get(k_, kX);
if (la === undefined)
continue;
await LainDB.put(k$, la, kX);
kW.push([k_, kX]);
kS = true;
}
}
if (kS)
await LainDB.put(POSTS_KEY, kR, "posts");
for (const [lb, lc] of kW)
await LainDB.del(lb, lc).catch(() => { });
}
async function renameMediaFiles() {
const ld = await LainDB.all("lm");
for (const [le, lf] of ld) {
if (!le.endsWith(".lm"))
continue;
const lg = mediaEndingOf(String((lf && lf.mime) || ""));
if (!lg)
continue;
const lh = le.slice(0, -3) + lg;
await LainDB.put(lh, lf, "lm");
await LainDB.del(le, "lm");
lsNames.add(lh);
}
}
function makeZip(lj) {
const lk = new TextEncoder();
const ll = new Uint32Array(256);
for (let ln = 0; ln < 256; ln++) {
let lo = ln;
for (let lp = 0; lp < 8; lp++)
lo = lo & 1 ? 0xEDB88320 ^ (lo >>> 1) : lo >>> 1;
ll[ln] = lo >>> 0;
}
const lq = (lr) => {
let lt = 0xFFFFFFFF;
for (let lu = 0; lu < lr.length; lu++)
lt = ll[(lt ^ lr[lu]) & 0xFF] ^ (lt >>> 8);
return (lt ^ 0xFFFFFFFF) >>> 0;
};
const lv = new Date();
const lw = (lv.getHours() << 11) | (lv.getMinutes() << 5) | (lv.getSeconds() >> 1);
const lx = ((lv.getFullYear() - 1980) << 9) | ((lv.getMonth() + 1) << 5) | lv.getDate();
const ly = [];
const lz = [];
let lA = 0;
for (const lB of lj) {
const lC = lk.encode(lB.name);
const lD = lq(lB.data);
const lE = lB.data.length;
const lF = new DataView(new ArrayBuffer(30));
lF.setUint32(0, 0x04034b50, true);
lF.setUint16(4, 20, true);
lF.setUint16(6, 0x0800, true);
lF.setUint16(8, 0, true);
lF.setUint16(10, lw, true);
lF.setUint16(12, lx, true);
lF.setUint32(14, lD, true);
lF.setUint32(18, lE, true);
lF.setUint32(22, lE, true);
lF.setUint16(26, lC.length, true);
lF.setUint16(28, 0, true);
ly.push(new Uint8Array(lF.buffer), lC, lB.data);
const lG = new DataView(new ArrayBuffer(46));
lG.setUint32(0, 0x02014b50, true);
lG.setUint16(4, 20, true);
lG.setUint16(6, 20, true);
lG.setUint16(8, 0x0800, true);
lG.setUint16(10, 0, true);
lG.setUint16(12, lw, true);
lG.setUint16(14, lx, true);
lG.setUint32(16, lD, true);
lG.setUint32(20, lE, true);
lG.setUint32(24, lE, true);
lG.setUint16(28, lC.length, true);
lG.setUint16(30, 0, true);
lG.setUint16(32, 0, true);
lG.setUint16(34, 0, true);
lG.setUint16(36, 0, true);
lG.setUint32(38, 0, true);
lG.setUint32(42, lA, true);
lz.push(new Uint8Array(lG.buffer), lC);
lA += 30 + lC.length + lE;
}
const lH = lz.reduce((lI, lJ) => lI + lJ.length, 0);
const lK = new DataView(new ArrayBuffer(22));
lK.setUint32(0, 0x06054b50, true);
lK.setUint16(8, lj.length, true);
lK.setUint16(10, lj.length, true);
lK.setUint32(12, lH, true);
lK.setUint32(16, lA, true);
return new Blob([...ly, ...lz, new Uint8Array(lK.buffer)], { type: "application/zip" });
}
async function bytesOf(lL) {
if (lL instanceof Blob)
return new Uint8Array(await lL.arrayBuffer());
return new Uint8Array(await (await fetch(lL)).arrayBuffer());
}
function extOf(lM, lN) {
const lO = mimeOf(lM);
if (!lO)
return lN;
const lP = lO.split("/")[1] || "bin";
return "." + lP.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lQ, lR) {
const lS = [];
let lT = 0;
const lU = new TextEncoder();
const lV = "post_" + String(lR).padStart(4, "0");
if (lQ.text)
lS.push(["posts/" + (lQ.ls || lV + ".ltext"), lU.encode(await sealText(lQ.text))]);
if (lQ.photo && !safeMedia(lQ.photo, "image"))
lT += 1;
else if (lQ.photo)
lS.push(["posts/" + lV + "_picture" + extOf(lQ.photo, ".jpg"), await bytesOf(lQ.photo)]);
if (lQ.video && !safeMedia(lQ.video, "video"))
lT += 1;
else if (lQ.video)
lS.push(["posts/" + lV + "_video" + extOf(lQ.video, ".mp4"), await bytesOf(lQ.video)]);
if (lQ.audio && !safeMedia(lQ.audio, "audio"))
lT += 1;
else if (lQ.audio)
lS.push(["posts/" + lV + "_sound" + extOf(lQ.audio, ".mp3"), await bytesOf(lQ.audio)]);
if (lQ.pdf && !safePdf(lQ.pdf))
lT += 1;
else if (lQ.pdf)
lS.push(["posts/" + lV + "_pdf.pdf", await bytesOf(lQ.pdf)]);
return { files: lS, missing: lT };
}
async function backupFiles() {
const lW = [];
const lX = new TextEncoder();
const lY = loadEntries();
const lZ = new Set(lY.map((l_) => l_.ls).filter(Boolean));
let l$ = 0;
let ma = 0;
for (const mb of lY) {
ma += 1;
const mc = await postEntriesOf(mb, ma);
lW.push(...mc.files);
l$ += mc.missing;
}
for (const md of ["scripts", "LainArchive", "lm"]) {
let me = [];
try {
me = await LainDB.all(md);
}
catch {
me = [];
}
for (const [mf, mg] of me) {
if (md === "scripts" && lZ.has(mf))
continue;
if (md === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(mf))
continue;
const mh = typeof mg === "string" ? lX.encode(mg) : await bytesOf(mg.data);
lW.push(["ScriptFiles/" + md + "/" + mf, mh]);
}
}
return { files: lW, missing: l$ };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(mi) {
if (mi.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(mi.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(mj, mk, ml, mm) {
const mn = await crypto.subtle.importKey("raw", new TextEncoder().encode(mj), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: mk, iterations: ml, hash: "SHA-256" }, mn, { name: "AES-GCM", length: 256 }, false, [mm]);
}
async function encryptBackup(mo, mp) {
const mq = new Uint8Array(BACKUP_HEADER);
mq.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(mq.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(mq.subarray(12, 28));
crypto.getRandomValues(mq.subarray(28, 40));
const mr = await deriveBackupKey(mp, mq.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const mt = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: mq.subarray(28, 40), additionalData: mq, tagLength: 128 }, mr, mo));
const mu = new Uint8Array(BACKUP_HEADER + mt.length);
mu.set(mq, 0);
mu.set(mt, BACKUP_HEADER);
return mu;
}
async function decryptBackup(mv, mw) {
if (!isEncryptedBackup(mv))
throw new Error(t("notEncryptedBackup"));
const mx = new DataView(mv.buffer, mv.byteOffset, mv.byteLength);
const my = mx.getUint32(8, false);
if (my < BACKUP_MIN_ITERATIONS || my > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const mz = mv.subarray(0, BACKUP_HEADER);
const mA = await deriveBackupKey(mw, mv.subarray(12, 28), my, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: mv.subarray(28, 40), additionalData: mz, tagLength: 128 }, mA, mv.subarray(BACKUP_HEADER)));
}
catch {
const mB = new Error(t("wrongPassword"));
mB.wrongPassword = true;
throw mB;
}
}
function askDialog(mC) {
const mD = document.getElementById("dialogWrap");
const mE = document.getElementById("dialogCheck");
const mF = document.getElementById("dialogCheckRow");
const mG = document.getElementById("dialogPass");
const mH = document.getElementById("dialogPass2");
const mI = document.getElementById("dialogPassWrap");
const mJ = document.getElementById("dialogPass2Wrap");
const mK = [[document.getElementById("dialogEye"), mG], [document.getElementById("dialogEye2"), mH]];
const mL = document.getElementById("dialogNote");
const mM = document.getElementById("dialogError");
const mN = document.getElementById("dialogOk");
const mO = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = mC.title;
document.getElementById("dialogText").textContent = mC.text;
document.getElementById("dialogCheckLabel").textContent = mC.checkLabel || "";
mF.hidden = !mC.checkLabel;
mE.checked = !!mC.checkDefault;
mN.textContent = mC.okLabel;
mO.textContent = t("cancel");
const mP = () => (mC.checkLabel ? mE.checked : true);
const mQ = () => {
const mR = mP();
mG.disabled = !mR;
mH.disabled = !mR;
mI.hidden = !mR;
mJ.hidden = !mR || !mC.passTwice;
if (!mR) {
mG.value = "";
mH.value = "";
}
mL.textContent = mC.checkLabel ? (mR ? mC.noteOn : mC.noteOff) : "";
mM.textContent = "";
};
const mS = () => mK.forEach(([mT, mU]) => { mU.type = "password"; mT.setAttribute("aria-pressed", "false"); mT.setAttribute("aria-label", mT === mK[0][0] ? t("showPassword") : t("showRepeated")); });
mS();
mQ();
mM.textContent = mC.error || "";
return new Promise((mV) => {
const mW = () => mQ();
const mX = (mY) => {
const [mZ, m_] = mK.find(([m$]) => m$ === mY.currentTarget);
const na = m_.type === "password";
m_.type = na ? "text" : "password";
mZ.setAttribute("aria-pressed", na ? "true" : "false");
mZ.setAttribute("aria-label", (mZ === mK[0][0] ? t(na ? "hidePassword" : "showPassword") : t(na ? "hideRepeated" : "showRepeated")));
};
const nb = () => {
if (!mP())
return nf({ password: "", encrypt: false });
if (mG.value.length < mC.minLength) {
mM.textContent = mC.tooShort;
return;
}
if (mC.passTwice && mG.value !== mH.value) {
mM.textContent = t("passwordsDoNotMatch");
return;
}
nf({ password: mG.value, encrypt: true });
};
const nc = () => nf(null);
const nd = (ne) => {
if (ne.key === "Escape")
nc();
else if (ne.key === "Enter" && ne.target.tagName === "INPUT")
nb();
};
const nf = (ng) => {
mD.hidden = true;
mK.forEach(([nh]) => nh.removeEventListener("click", mX));
mE.removeEventListener("change", mW);
mN.removeEventListener("click", nb);
mO.removeEventListener("click", nc);
mD.removeEventListener("keydown", nd);
mG.value = "";
mH.value = "";
mS();
mV(ng);
};
mK.forEach(([ni]) => ni.addEventListener("click", mX));
mE.addEventListener("change", mW);
mN.addEventListener("click", nb);
mO.addEventListener("click", nc);
mD.addEventListener("keydown", nd);
mD.hidden = false;
(mP() && !mI.hidden ? mG : mN).focus();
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
const nj = await askDialog(BACKUP_DIALOG);
if (!nj)
return;
try {
const { files: nk, missing: nm } = await backupFiles();
if (nk.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (nm)
alert(t(nm === 1 ? "missingOne" : "missingMany").replace("{n}", nm));
const nn = new Date();
const no = (np) => String(np).padStart(2, "0");
const nq = no(nn.getDate()) + no(nn.getMonth() + 1) + nn.getFullYear() + no(nn.getHours()) + no(nn.getMinutes()) + no(nn.getSeconds());
const nr = makeZip(nk.map(([ns, nt]) => ({ name: ns, data: nt })));
let nu;
if (nj.encrypt) {
const nv = await encryptBackup(new Uint8Array(await nr.arrayBuffer()), nj.password);
nu = new File([nv], "lainBackup_" + nq + ".enc", { type: "application/octet-stream" });
}
else {
nu = new File([nr], "lainBackup_" + nq + ".zip", { type: "application/zip" });
}
await shareOrDownload(nu);
}
catch (nw) {
alert(t("backupFailed") + (nw && nw.message ? nw.message : nw));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(nx) {
const ny = new DataView(nx.buffer, nx.byteOffset, nx.byteLength);
const nz = 1024 * 1024 * 1024;
let nA = nz;
let nB = -1;
for (let nC = nx.length - 22; nC >= Math.max(0, nx.length - 22 - 65557); nC--) {
if (ny.getUint32(nC, true) === 0x06054b50) {
nB = nC;
break;
}
}
if (nB < 0)
throw new Error(t("notBackupZip"));
const nD = ny.getUint16(nB + 10, true);
let nE = ny.getUint32(nB + 16, true);
const nF = new TextDecoder();
const nG = new Map();
const nH = (nI, nJ) => { if (nI < 0 || nI + nJ > nx.length)
throw new Error(t("zipDamaged")); };
for (let nK = 0; nK < nD; nK++) {
nH(nE, 46);
if (ny.getUint32(nE, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nL = ny.getUint16(nE + 10, true);
const nM = ny.getUint32(nE + 20, true);
const nN = ny.getUint32(nE + 24, true);
if (nN > nA)
throw new Error(t("backupTooLarge"));
const nO = ny.getUint16(nE + 28, true);
const nP = ny.getUint16(nE + 30, true);
const nQ = ny.getUint16(nE + 32, true);
const nR = ny.getUint32(nE + 42, true);
nH(nE + 46, nO);
const nS = nF.decode(nx.subarray(nE + 46, nE + 46 + nO));
nE += 46 + nO + nP + nQ;
nH(nR, 30);
if (ny.getUint32(nR, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nT = nR + 30 + ny.getUint16(nR + 26, true) + ny.getUint16(nR + 28, true);
nH(nT, nM);
const nU = nx.subarray(nT, nT + nM);
if (nL === 0) {
nA -= nU.length;
nG.set(nS, nU);
}
else if (nL === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nV = new Blob([nU]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nW = [];
let nX = 0;
for (;;) {
const { done: nY, value: nZ } = await nV.read();
if (nY)
break;
nX += nZ.length;
if (nX > nN || nX > nA)
throw new Error(t("zipDamagedLarge"));
nW.push(nZ);
}
nA -= nX;
const n_ = new Uint8Array(nX);
let n$ = 0;
for (const oa of nW) {
n_.set(oa, n$);
n$ += oa.length;
}
nG.set(nS, n_);
}
else
throw new Error(t("compressionUnsupported"));
}
return nG;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(ob) {
const oc = ob.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((od) => signatureMatches(oc, od)) || null;
}
function backupMime(oe) {
const of = oe.slice(oe.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[of] || "application/octet-stream";
}
function bytesToDataUrl(og, oh) {
return new Promise((oi, oj) => {
const ol = new FileReader();
ol.onload = () => oi(ol.result);
ol.onerror = () => oj(ol.error);
ol.readAsDataURL(new Blob([og], { type: oh }));
});
}
async function restoreBackup(om) {
try {
let oo = new Uint8Array(await om.arrayBuffer());
if (isEncryptedBackup(oo)) {
const op = new DataView(oo.buffer, oo.byteOffset, oo.byteLength).getUint32(8, false);
if (op < BACKUP_MIN_ITERATIONS || op > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let oq = "";
for (;;) {
const or = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: oq });
if (!or)
return;
try {
oo = await decryptBackup(oo, or.password);
break;
}
catch (os) {
if (!os.wrongPassword)
throw os;
oq = os.message;
}
}
}
const ot = await readZip(oo);
const ou = loadEntries();
const ov = new Set(ou.map((ow) => ow.ls).filter(Boolean));
const ox = new TextDecoder();
const oy = [];
const oz = [];
const oA = new Map();
const oB = [];
let oC = 0;
const oD = (oE) => {
if (!oA.has(oE))
oA.set(oE, { id: oE, text: "", media: {} });
return oA.get(oE);
};
for (const [oF, oG] of ot) {
let oH;
if (oF.includes("..") || oF.startsWith("/")) {
oC += 1;
continue;
}
if ((oH = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(oF))) {
const oI = oH[1], oJ = oH[2];
const oK = new Date(+oI.slice(4), +oI.slice(2, 4) - 1, +oI.slice(0, 2), +oJ.slice(0, 2), +oJ.slice(2, 4), +oJ.slice(4, 6));
const oL = ox.decode(oG);
const oM = await openText(oL);
const oN = oF.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(oM);
if (ov.has(oN))
continue;
oy.push([oN, oL]);
oz.push({ time: now(oK), text: oM, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oN });
}
else if ((oH = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(oF))) {
oD(oH[1]).text = ox.decode(oG);
}
else if ((oH = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(oF))) {
oD(oH[1]).media[oH[2]] = { bytes: oG, name: oF.slice(oF.lastIndexOf("/") + 1) };
}
else if ((oH = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(oF))) {
oB.push([oH[2], oH[1], oG]);
}
else {
oC += 1;
}
}
const oO = [];
for (const oP of [...oA.keys()].sort()) {
const oQ = oA.get(oP);
const oR = { time: now(), text: await openText(oQ.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oS = oQ.media;
if (oS.picture)
oR.photo = await bytesToDataUrl(oS.picture.bytes, backupMime(oS.picture.name));
if (oS.video)
oR.video = await bytesToDataUrl(oS.video.bytes, backupMime(oS.video.name));
if (oS.sound) {
oR.audio = await bytesToDataUrl(oS.sound.bytes, backupMime(oS.sound.name));
oR.audioName = oS.sound.name;
}
if (oS.pdf) {
oR.pdf = await bytesToDataUrl(oS.pdf.bytes, "application/pdf");
oR.pdfName = "PDF from backup";
}
oO.push(oR);
}
let oT = 0;
for (const [oU, oV] of oy) {
await LainDB.put(oU, oV, "scripts");
oT += 1;
}
for (const [oW, oX, oY] of oB) {
let oZ = oW;
if (oX !== "lm")
oZ = oW.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oX === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oW))
continue;
const o_ = sniffMime(oY) || backupMime(oW);
const o$ = mediaEndingOf(o_);
if (!o$)
continue;
oZ = oW.slice(0, oW.lastIndexOf(".")) + o$;
}
const pa = await LainDB.get(oZ, oX).catch(() => undefined);
if (pa !== undefined)
continue;
if (oX === "lm") {
const pb = sniffMime(oY) || backupMime(oW);
await LainDB.put(oZ, { mime: pb, data: new Blob([oY], { type: pb }) }, "lm");
}
else
await LainDB.put(oZ, ox.decode(oY), oX);
oT += 1;
}
const pc = [...oz, ...oO];
if (pc.length > 0) {
if (!saveEntries(ou.concat(pc), () => renderList()))
return;
renderList();
}
const pd = [];
pd.push(t(pc.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", pc.length));
pd.push(t(oT === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oT));
if (oC)
pd.push(t(oC === 1 ? "skippedOne" : "skippedMany").replace("{n}", oC));
alert(pd.join(", ") + ".");
}
catch (pe) {
alert(t("restoreFailed") + (pe && pe.message ? pe.message : pe));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const pf = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (pf)
restoreBackup(pf);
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
function mediaValue(pg, ph) {
return { mime: mimeOf(pg) || ph, data: pg };
}
const lmAddresses = new Map();
function lmAddress(pi, pj) {
if (!lmAddresses.has(pi)) {
const pk = URL.createObjectURL(pj);
lmAddresses.set(pi, pk);
mediaInfo.set(pk, { key: pi, mime: pj.type, blob: pj });
}
return lmAddresses.get(pi);
}
function codeBlocksOf(pl) {
const pm = String(pl || "").split("\n");
const pn = [];
for (let po = 0; po < pm.length; po++) {
if (pm[po].trim() !== "{{")
continue;
const pp = pm.findIndex((pq, pr) => pr > po && pq.trim() === "}}");
if (pp > po) {
pn.push(pm.slice(po + 1, pp).join("\n"));
po = pp;
}
}
return pn;
}
async function backupEntryOf(ps, pu, pv) {
const pw = SCRIPT_GROUPS[ps];
const py = new TextEncoder();
if (pu.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pu, py.encode(await sealText(String(pv)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pu))
return ["ScriptFiles/lm/" + pu, await bytesOf(pv.data)];
const pz = await LainDB.get(pu, pw.store).catch(() => undefined);
if (pz === undefined || pz === null)
return null;
if (typeof pz === "string") {
const pA = pw.store === "scripts" && loadEntries().some((pB) => pB.ls === pu);
return [(pA ? "posts/" : "ScriptFiles/" + pw.store + "/") + pu, py.encode(pz)];
}
return ["ScriptFiles/" + pw.store + "/" + pu, await bytesOf(pz.data)];
}
async function groupRows(pC) {
const pD = SCRIPT_GROUPS[pC];
let pE = [];
try {
pE = await LainDB.all(pD.store);
}
catch {
pE = [];
}
if (pD.ending)
pE = pE.filter(([pF]) => pF.endsWith(pD.ending));
const pG = new Set(loadEntries().filter((pH) => pH.ls && capsuleLocked(pH.text)).map((pI) => pI.ls));
pE = pE.filter(([pJ]) => !pG.has(pJ));
pE = await Promise.all(pE.map(async ([pK, pL]) => [pK, typeof pL === "string" ? await openText(pL) : pL]));
pE = pE.map(([pM, pN]) => [pM, pN && pN.data instanceof Blob ? { mime: pN.mime, data: lmAddress(pM, pN.data) } : pN]);
pE.sort((pO, pP) => (lsSortKey(pO[0]) < lsSortKey(pP[0]) ? 1 : -1));
const pQ = pD.fromPosts;
if (!pQ)
return pE;
const pR = [];
for (const pS of loadEntries().reverse()) {
if (capsuleLocked(pS.text))
continue;
const pT = pS.time || "";
if (pQ === "code") {
codeBlocksOf(pS.text).forEach((pU) => pR.push(["Code in post " + pT + ".lcode", pU]));
continue;
}
if (pQ === "picture" && safeMedia(pS.photo, "image"))
pR.push(["Picture in post " + pT + ".lpic", mediaValue(pS.photo, "image/jpeg")]);
if (pQ === "video" && safeMedia(pS.video, "video"))
pR.push(["Video in post " + pT + ".lvideo", Object.assign(mediaValue(pS.video, "video/mp4"), { thumb: pS.videoThumb || null })]);
if (pQ === "pdf" && safePdf(pS.pdf))
pR.push(["PDF in post " + pT + ".lpdf", mediaValue(pS.pdf, "application/pdf")]);
if (pQ === "music" && safeMedia(pS.audio, "audio"))
pR.push(["Music in post " + pT + ".lmusic", Object.assign(mediaValue(pS.audio, "audio/mpeg"), { thumb: pS.audioCover || null })]);
}
return [...pR, ...pE];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pV, pW) => {
pV.forEach((pX) => {
if (!pX.isIntersecting)
return;
pW.unobserve(pX.target);
pX.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pY, pZ) {
return new Promise((p_, p$) => {
const qa = new Image();
qa.onload = () => {
const qb = Math.min(1, pZ / Math.max(qa.width, qa.height));
const qc = document.createElement("canvas");
qc.width = Math.max(1, Math.round(qa.width * qb));
qc.height = Math.max(1, Math.round(qa.height * qb));
qc.getContext("2d").drawImage(qa, 0, 0, qc.width, qc.height);
p_(qc.toDataURL("image/jpeg", 0.8));
};
qa.onerror = () => p$(new Error("no picture"));
qa.src = pY;
});
}
function thumbOf(qd) {
if (!thumbCache.has(qd.data)) {
const qe = String(qd.mime || "");
let qf;
if (qe.startsWith("image/"))
qf = Promise.resolve(qd.data);
else if (qe.startsWith("video/"))
qf = qd.thumb ? Promise.resolve(qd.thumb) : posterFor(qd.data).catch(() => videoPlaceholder());
else if (qe.startsWith("audio/"))
qf = qd.thumb ? Promise.resolve(qd.thumb) : audioPlaceholder();
else
qf = lainPdfCache.has(qd.data) ? Promise.resolve(lainPdfCache.get(qd.data)) : renderFirstPage(qd.data).then((qg) => { lainPdfCache.set(qd.data, qg); return qg; });
const qh = qf.then((qi) => scaleTo(qi, 120));
qh.catch(() => thumbCache.delete(qd.data));
thumbCache.set(qd.data, qh);
}
return thumbCache.get(qd.data);
}
function makeThumb(qj) {
const qk = document.createElement("div");
qk.className = "scriptThumb";
qk.setAttribute("aria-hidden", "true");
const ql = String(qj.mime || "").startsWith("video/") ? t("kindVideo") : String(qj.mime || "").startsWith("image/") ? t("kindPicture") : String(qj.mime || "").startsWith("audio/") ? t("music") : "PDF";
qk.__run = () => {
thumbOf(qj).then((qm) => {
const qn = document.createElement("img");
qn.alt = "";
qn.src = qm;
qk.replaceChildren(qn);
}).catch(() => { qk.textContent = ql; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(qk);
else
qk.__run();
return qk;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(qo) {
let qp = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(qo);
if (qp)
return { d: +qp[1], m: +qp[2], y: +qp[3] };
qp = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(qo);
if (qp)
return { d: +qp[1], m: MONTHS.indexOf(qp[2]) + 1, y: +qp[3] };
return null;
}
function previewOf(qq, qs) {
if (typeof qs === "object") {
const qt = String(qs.mime || "");
return qt.startsWith("video/") ? t("kindVideo") : qt.startsWith("image/") ? t("kindPicture") : qt.startsWith("audio/") ? t("music") : "PDF";
}
const qu = String(qs).split("\n").map((qv) => qv.trim()).filter((qw) => qw && qw !== "{{" && qw !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qx = qu || "(empty)";
return qq.endsWith(".lcode") ? t("codeColon") + qx : qx;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
document.getElementById("scriptsSend").hidden = scriptsGroup === null;
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qy of Object.keys(SCRIPT_GROUPS)) {
const qz = (await groupRows(qy)).length;
const qA = document.createElement("button");
qA.type = "button";
qA.className = "scriptGroup";
qA.textContent = SCRIPT_GROUPS[qy].title + " (" + qz + ")";
qA.addEventListener("click", () => { scriptsGroup = qy; fillScripts(); });
scriptsList.appendChild(qA);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qB = await groupRows(scriptsGroup);
if (qB.length === 0) {
const qC = document.createElement("div");
qC.className = "scriptsEmpty";
qC.textContent = t("noFilesHere");
scriptsList.appendChild(qC);
}
let qD = null;
let qE = null;
for (const [qF, qG] of qB) {
const qH = dayOf(qF);
if (qH) {
if (qH.y !== qD) {
const qI = document.createElement("div");
qI.className = "yearMark";
qI.textContent = String(qH.y);
scriptsList.appendChild(qI);
qD = qH.y;
qE = null;
}
const qJ = qH.y * 10000 + qH.m * 100 + qH.d;
if (qJ !== qE) {
const qK = document.createElement("div");
qK.className = "dayMark";
qK.textContent = dayOnScreen(qH.y, qH.m, qH.d);
scriptsList.appendChild(qK);
qE = qJ;
}
}
const qL = typeof qG === "object";
const qM = document.createElement("div");
qM.className = qL ? "scriptRow mediaRow" : "scriptRow";
const qN = document.createElement("div");
qN.className = "scriptMain";
qN.addEventListener("click", () => {
if (qL)
openMediaFile(qF, qG);
else
openScriptFile(qF, qG);
});
const qO = document.createElement("div");
qO.className = "scriptPreview";
qO.textContent = previewOf(qF, qG);
const qP = document.createElement("span");
qP.className = "scriptName";
qP.textContent = qF;
qN.append(qO, qP);
const qQ = document.createElement("span");
qQ.className = "md-codeTools";
const qR = document.createElement("button");
qR.type = "button";
qR.setAttribute("aria-label", t("downloadWord") + qF);
qR.innerHTML = CODE_ICON_DOWNLOAD;
qR.addEventListener("click", async () => {
if (qL) {
const qS = await (await fetch(qG.data)).blob();
shareOrDownload(new File([qS], qF, { type: qG.mime }));
}
else {
shareOrDownload(new File([qG], qF, { type: "text/plain" }));
}
});
qQ.appendChild(qR);
if (qL)
qM.append(makeThumb(qG));
qM.append(qN, qQ);
scriptsList.appendChild(qM);
}
}
function openScriptFile(qT, qU) {
const qV = document.createElement("div");
qV.className = "text";
const qW = document.createElement("div");
qW.className = "scriptFileTitle";
qW.textContent = qT;
qV.appendChild(qW);
if (qT.endsWith(".lcode")) {
const qX = document.createElement("code");
qX.textContent = String(qU);
const qY = document.createElement("pre");
qY.className = "md-code language-arm";
qY.appendChild(qX);
qV.appendChild(codeBox(qY, qX));
}
else {
renderLainScript(qV, String(qU));
}
openFullPanel(qV);
}
function openMediaFile(qZ, q_) {
const q$ = document.createElement("div");
q$.className = "text";
const ra = document.createElement("div");
ra.className = "scriptFileTitle";
ra.textContent = qZ;
q$.appendChild(ra);
const rb = safeMedia(q_.data, "image");
const rc = safeMedia(q_.data, "video");
const rd = safeMedia(q_.data, "audio");
const rf = safePdf(q_.data);
if (q_.mime.startsWith("video/") && rc) {
const rg = document.createElement("video");
rg.className = "codeFullMedia";
rg.controls = true;
rg.playsInline = true;
rg.src = videoSrc(rc);
q$.appendChild(rg);
}
else if (q_.mime.startsWith("image/") && rb) {
const rh = document.createElement("img");
rh.className = "codeFullMedia";
rh.alt = qZ;
rh.src = rb;
q$.appendChild(rh);
}
else if (q_.mime.startsWith("audio/") && rd) {
const ri = document.createElement("audio");
ri.controls = true;
ri.src = videoSrc(rd);
q$.appendChild(ri);
}
else if (q_.mime === "application/pdf" && rf) {
const rj = document.createElement("iframe");
rj.className = "scriptPdf";
rj.title = qZ;
rj.src = rf;
q$.appendChild(rj);
}
else {
const rk = document.createElement("p");
rk.textContent = t("fileNotShown");
q$.appendChild(rk);
}
openFullPanel(q$);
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
const rl = txtInput.files[0];
txtInput.value = "";
if (!rl)
return;
scriptsMsg.textContent = "";
const rm = fileKind(rl);
if (!rm) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rl.size > rm.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(rm.max / (1024 * 1024) * 10) / 10);
return;
}
if (rm.text) {
const rn = new Uint8Array(await rl.slice(0, 8192).arrayBuffer());
if (rn.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rl.slice(0, 16).arrayBuffer()), rm.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", rm.mime);
return;
}
try {
const ro = lsNameNow(rm.ext);
if (!rm.text) {
await LainDB.put(ro, { mime: rm.mime, data: new Blob([rl], { type: rm.mime }) }, "lm");
}
else {
await LainDB.put(ro, await rl.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rp) => {
rp.stopPropagation();
const rq = plusMenu.hidden;
plusMenu.hidden = !rq;
plusBtn.setAttribute("aria-expanded", String(rq));
closeSettings();
});
plusMenu.addEventListener("click", (rr) => {
if (rr.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (rs) => {
if (!plusMenu.contains(rs.target) && rs.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rt = document.getElementById("capsuleWrap");
const ru = document.getElementById("capsuleDate");
const rv = document.getElementById("capsuleTime");
const rw = document.getElementById("capsuleError");
const rx = document.getElementById("capsuleOk");
const ry = document.getElementById("capsuleRemove");
const rz = document.getElementById("capsuleCancel");
const rA = capsuleOf(messageBox.value);
ru.value = (rA ? rA.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rv.value = rA && rA.hasTime ? rA.opens.toTimeString().slice(0, 5) : "00:00";
ry.hidden = !rA;
rw.textContent = "";
const rB = () => {
rt.hidden = true;
rx.removeEventListener("click", rC);
ry.removeEventListener("click", rF);
rz.removeEventListener("click", rB);
};
const rC = () => {
const rD = visibleText(messageBox.value);
if (!rD.trim()) {
rw.textContent = t("writeThenTime");
return;
}
const rE = new Date(ru.value + "T" + (rv.value || "00:00"));
if (!ru.value || isNaN(rE.getTime())) {
rw.textContent = t("chooseDate");
return;
}
if (rE.getTime() <= Date.now()) {
rw.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + ru.value + (rv.value ? " " + rv.value : "") + "]\n" + rD;
messageBox.dispatchEvent(new Event("input"));
rB();
};
const rF = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rB();
};
rx.addEventListener("click", rC);
ry.addEventListener("click", rF);
rz.addEventListener("click", rB);
rt.hidden = false;
ru.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(rG) {
const rH = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(rG || "");
if (!rH)
return null;
const rI = MONTH_NAMES.findIndex((rJ) => rJ.slice(0, 3) === rH[2].slice(0, 3));
return rI < 0 ? null : { year: +rH[3], month: rI };
}
function bookEl(rK, rL, rM) {
const rN = document.createElement(rK);
if (rL)
rN.className = rL;
if (rM !== undefined)
rN.textContent = rM;
return rN;
}
async function printMonthlyBook(rO) {
const [rP, rQ] = rO.split("-").map(Number);
const rR = loadEntries().filter((rS) => {
const rT = monthOfTime(rS.time);
return rT && rT.year === rP && rT.month === rQ - 1 && !capsuleLocked(rS.text);
});
const rU = document.getElementById("bookError");
if (!rR.length) {
rU.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rQ - 1)).replace("{y}", rP);
return false;
}
const rV = document.getElementById("bookView");
rV.textContent = "";
const rW = bookEl("div", "bookCover");
rW.appendChild(bookEl("h1", "", "Wired"));
rW.appendChild(bookEl("h2", "", monthOnScreen(rQ - 1) + " " + rP));
rW.appendChild(bookEl("p", "", rR.length + (rR.length === 1 ? t("postOne") : t("postMany"))));
rV.appendChild(rW);
const rX = [];
for (const rY of rR) {
const rZ = bookEl("div", "bookPost");
rZ.appendChild(bookEl("div", "bookDate", timeOnScreen(rY.time)));
const r_ = visibleText(rY.text);
if (r_)
rZ.appendChild(bookEl("div", "bookText", r_));
const r$ = safeMedia(rY.photo, "image");
if (r$) {
const sa = document.createElement("img");
sa.src = r$;
sa.alt = t("photoFromPost");
rX.push(sa);
rZ.appendChild(sa);
}
const sb = [];
if (safeMedia(rY.video, "video"))
sb.push(t("videoNotPrinted"));
if (safeMedia(rY.audio, "audio"))
sb.push(t("musicNotPrinted"));
if (safePdf(rY.pdf))
sb.push(t("pdfNotPrinted"));
if (sb.length)
rZ.appendChild(bookEl("div", "bookNote", sb.join(" \u00B7 ")));
rV.appendChild(rZ);
}
await Promise.all(rX.map((sc) => (sc.decode ? sc.decode().catch(() => { }) : Promise.resolve())));
const sd = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rV.textContent = "";
window.removeEventListener("afterprint", sd);
};
window.addEventListener("afterprint", sd);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const se = document.getElementById("bookWrap");
const sf = document.getElementById("bookMonth");
const sg = document.getElementById("bookError");
const sh = document.getElementById("bookOk");
const si = document.getElementById("bookCancel");
const sj = new Date();
sf.value = sj.getFullYear() + "-" + String(sj.getMonth() + 1).padStart(2, "0");
sg.textContent = "";
se.hidden = false;
const sk = () => {
se.hidden = true;
sh.removeEventListener("click", sl);
si.removeEventListener("click", sk);
};
const sl = async () => {
if (!sf.value) {
sg.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(sf.value))
sk();
};
sh.addEventListener("click", sl);
si.addEventListener("click", sk);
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
function durationText(sm) {
const sn = Math.max(0, Math.round(sm));
if (sn < 60)
return t("lessThanMinute");
const so = Math.floor(sn / 3600);
const sp = Math.round((sn % 3600) / 60);
const sq = (sr, ss, st) => (sr === 1 ? t(ss) : t(st)).replace("{n}", sr);
if (so === 0)
return sq(sp, "aboutMinuteOne", "aboutMinuteMany");
const su = sp === 60 ? [so + 1, 0] : [so, sp];
return sq(su[0], "aboutHourOne", "aboutHourMany") + (su[1] ? " " + sq(su[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sv, sw) {
const sx = makeZip(sw.map(([sy, sz]) => ({ name: sy, data: sz })));
const sA = await encryptBackup(new Uint8Array(await sx.arrayBuffer()), sv);
const sB = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sC) => "0123456789abcdefghijklmnopqrstuvwxyz"[sC % 36]).join("");
return { bytes: sA, session: sB };
}
function buildCodes(sD, sE) {
const { bytes: sF, session: sG } = sD;
const sH = Math.max(1, Math.ceil(sF.length / TRANSFER_CHUNK));
const sI = [];
for (let sJ = 0; sJ < sH; sJ++) {
const sK = sE === null
? "WIRED2|" + sG + "|" + (sJ + 1) + "|" + sH + "|"
: "WIRED3|" + sG + "|" + (sJ + 1) + "|" + sH + "|" + sE + "|";
const sL = new TextEncoder().encode(sK);
const sM = sF.subarray(sJ * TRANSFER_CHUNK, (sJ + 1) * TRANSFER_CHUNK);
const sN = new Uint8Array(sL.length + sM.length);
sN.set(sL, 0);
sN.set(sM, sL.length);
sI.push(sN);
}
let sO = 0;
for (const sP of sI)
sO = Math.max(sO, makeQr(sP).getModuleCount());
sI.typeNumber = (sO - 17) / 4;
return sI;
}
function clockText(sQ) {
const sR = Math.max(0, Math.round(sQ));
const sS = Math.floor(sR / 60);
const sT = sR % 60;
if (sS === 0)
return t("secOnly").replace("{s}", sT);
return t("minSec").replace("{m}", sS).replace("{s}", sT);
}
function makeQr(sU, sV = 0) {
let sW = "";
for (const sX of sU)
sW += String.fromCharCode(sX);
const sY = qrcode(sV, "L");
sY.addData(sW, "Byte");
sY.make();
return sY;
}
function codeImage(sZ, s_) {
return makeQr(sZ, s_).createDataURL(6, 4);
}
function codePixels(s$, ta, tb) {
const tc = s$.getModuleCount();
const td = new Uint8Array(tb * tb);
const te = Math.floor((tb - tc * ta) / 2);
for (let tf = 0; tf < tc; tf++) {
for (let tg = 0; tg < tc; tg++) {
if (!s$.isDark(tf, tg))
continue;
for (let th = 0; th < ta; th++) {
const ti = (te + tf * ta + th) * tb + te + tg * ta;
td.fill(1, ti, ti + ta);
}
}
}
return td;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((tj) => new Promise((tk, tl) => {
const tm = document.createElement("script");
tm.src = tj;
tm.onload = tk;
tm.onerror = () => tl(new Error("Could not load " + tj));
document.head.appendChild(tm);
}))).catch((tn) => { qrLibsReady = null; throw tn; });
}
return qrLibsReady;
}
async function openSendDevice(tp) {
const tq = typeof tp === "function" ? tp : null;
closeSettings();
const tr = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!tr)
return;
let ts;
let tt;
try {
await loadQrLibs();
const tu = tq ? await tq() : (await backupFiles()).files;
if (tu.length === 0) {
alert(t("noFilesBackup"));
return;
}
ts = await sealBackup(tr.password, tu);
tt = buildCodes(ts, null);
}
catch (tv) {
alert(t("couldNotMakeCodes") + (tv && tv.message ? tv.message : tv));
return;
}
if (tt.length > 400 && !confirm(t("confirmTransfer").replace("{n}", tt.length).replace("{t}", durationText(tt.length / TRANSFER_START_FPS))))
return;
const tw = document.getElementById("transferView");
const ty = document.getElementById("transferImg");
const tz = document.getElementById("transferCount");
const tA = document.getElementById("transferTestInfo");
const tB = document.getElementById("transferPlay");
const tC = document.getElementById("transferTest");
const tD = document.getElementById("transferGif");
const tE = document.getElementById("transferVideo");
const tF = document.getElementById("transferFps");
const tG = document.getElementById("transferFpsValue");
const tH = document.getElementById("transferEstimate");
const tI = tt.reduce((tJ, tK) => tJ + tK.length, 0) / tt.length / 1000;
let tL = TRANSFER_START_FPS;
let tM = 0;
let tN = null;
let tO = -1;
let tP = tt;
let tQ = new Map();
const tR = (tS) => {
if (!tQ.has(tS))
tQ.set(tS, codeImage(tP[tS], tP.typeNumber));
return tQ.get(tS);
};
const tT = () => {
tz.textContent = t("frameLine").replace("{i}", tM + 1).replace("{n}", tP.length).replace("{kb}", (tL * tI).toFixed(1)).replace("{t}", clockText(tP.length / tL));
tG.textContent = tL + " fps";
tH.textContent = t(tt.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(tt.length / tL)).replace("{n}", tt.length);
if (tO >= 0)
tA.textContent = t("testStep").replace("{k}", tO + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tL);
};
const tU = (tV) => {
if (tV >= tP.length && tO >= 0) {
t_();
return;
}
tM = (tV + tP.length) % tP.length;
ty.src = tR(tM);
if (tM === tP.length - 1) {
tD.hidden = false;
tE.hidden = uj().length === 0;
}
tT();
};
const tW = (tX) => {
tB.innerHTML = tX ? ICON_PAUSE : ICON_PLAY;
tB.setAttribute("aria-label", t(tX ? "pause" : "play"));
};
const tY = () => {
clearInterval(tN);
tN = setInterval(() => tU(tM + 1), 1000 / tL);
tW(true);
};
const tZ = () => {
clearInterval(tN);
tN = null;
tW(false);
};
const t_ = () => {
tO++;
if (tO >= TEST_SPEEDS.length) {
t$(true);
return;
}
tL = TEST_SPEEDS[tO];
tF.value = tL;
tP = buildCodes(ts, tL);
tQ = new Map();
tU(0);
tY();
};
const t$ = (ua) => {
tO = -1;
tP = tt;
tQ = new Map();
tL = TRANSFER_START_FPS;
tF.value = tL;
tZ();
tC.textContent = t("speedTest");
tU(0);
tA.hidden = !ua;
tA.textContent = ua ? t("testDone") : "";
};
const ub = () => {
tA.hidden = false;
tC.textContent = t("stopTest");
tO = -1;
t_();
};
const uc = () => {
tZ();
tO = -1;
tw.hidden = true;
ty.removeAttribute("src");
tD.hidden = true;
tE.hidden = true;
tA.hidden = true;
tC.textContent = t("speedTest");
};
const ud = async () => {
tD.disabled = true;
tD.textContent = t("preparingGif");
try {
await loadQrLibs();
const ue = (makeQr(tt[0], tt.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const uf = await encodeGif(ue, ue, tt.length, Math.max(2, Math.round(100 / tL)), (ug) => codePixels(makeQr(tt[ug], tt.typeNumber), TRANSFER_GIF_SCALE, ue));
uJ(uf, "wired-" + ts.session + ".gif");
}
catch (uh) {
alert(t("couldNotMakeGif") + (uh && uh.message ? uh.message : uh));
}
finally {
tD.disabled = false;
tD.textContent = t("downloadGif");
}
};
const ui = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function uj() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return ui.filter((uk) => MediaRecorder.isTypeSupported(uk));
}
const ul = async () => {
const um = uj();
if (um.length === 0) {
alert(t("videoUnsupported"));
return;
}
tE.disabled = true;
tE.textContent = t("preparingVideo");
try {
await loadQrLibs();
const un = (makeQr(tt[0], tt.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const uo = document.createElement("canvas");
uo.width = un;
uo.height = un;
const up = uo.getContext("2d");
const uq = up.createImageData(un, un);
let ur = null;
let us = null;
for (const ut of um) {
try {
ur = new MediaRecorder(uo.captureStream(tL), { mimeType: ut, videoBitsPerSecond: 8000000 });
us = ut;
break;
}
catch { }
}
if (!ur)
throw new Error(t("videoUnsupported"));
const uu = [];
ur.ondataavailable = (uv) => { if (uv.data && uv.data.size)
uu.push(uv.data); };
const uw = new Promise((ux) => { ur.onstop = ux; });
ur.start();
const uy = 1000 / tL;
const uz = performance.now();
for (let uA = 0; uA < tt.length; uA++) {
await new Promise((uB) => setTimeout(uB, Math.max(0, uz + uA * uy - performance.now())));
const uC = codePixels(makeQr(tt[uA], tt.typeNumber), TRANSFER_VIDEO_SCALE, un);
const uD = uq.data;
for (let uE = 0; uE < uC.length; uE++) {
const uF = uC[uE] ? 0 : 255;
uD[uE * 4] = uF;
uD[uE * 4 + 1] = uF;
uD[uE * 4 + 2] = uF;
uD[uE * 4 + 3] = 255;
}
up.putImageData(uq, 0, 0);
}
await new Promise((uG) => setTimeout(uG, uy));
ur.stop();
await uw;
const uH = us.startsWith("video/mp4") ? "mp4" : "webm";
uJ(new Blob(uu, { type: us.split(";")[0] }), "wired-" + ts.session + "." + uH);
}
catch (uI) {
alert(t("couldNotMakeVideo") + (uI && uI.message ? uI.message : uI));
}
finally {
tE.disabled = false;
tE.textContent = t("downloadVideo");
}
};
const uJ = (uK, uL) => {
const uM = URL.createObjectURL(uK);
const uN = document.createElement("a");
uN.href = uM;
uN.download = uL;
document.body.appendChild(uN);
uN.click();
uN.remove();
setTimeout(() => URL.revokeObjectURL(uM), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tU(tM - 1);
document.getElementById("transferNext").onclick = () => tU(tM + 1);
tB.onclick = () => (tN ? tZ() : tY());
tC.onclick = () => (tO >= 0 ? t$(false) : ub());
tF.oninput = () => {
if (tO >= 0) {
tF.value = tL;
return;
}
tL = Number(tF.value);
tT();
if (tN)
tY();
};
tD.onclick = ud;
tE.onclick = ul;
document.getElementById("transferClose").onclick = uc;
tw.hidden = false;
tD.hidden = true;
tE.hidden = true;
tA.hidden = true;
tF.min = TRANSFER_MIN_FPS;
tF.max = TRANSFER_MAX_FPS;
tF.value = TRANSFER_START_FPS;
tU(0);
tY();
}
async function openReceiveDevice() {
closeSettings();
const uO = document.getElementById("receiveView");
const uP = document.getElementById("receiveVideo");
const uQ = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uR) {
alert(t("cannotUseCamera"));
return;
}
let uS;
try {
uS = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uT = document.createElement("canvas");
const uU = uT.getContext("2d", { willReadFrequently: true });
const uV = new Map();
let uW = 0;
let uX = null;
let uY = 0;
let uZ = true;
const u_ = () => {
uZ = false;
uS.getTracks().forEach((u$) => u$.stop());
uP.srcObject = null;
uO.hidden = true;
};
document.getElementById("receiveClose").onclick = u_;
const va = async () => {
u_();
let vb;
try {
const vc = [...uV.keys()].sort((vd, ve) => vd - ve).map((vf) => uV.get(vf));
vb = new Uint8Array(vc.reduce((vg, vh) => vg + vh.length, 0));
let vi = 0;
for (const vj of vc) {
vb.set(vj, vi);
vi += vj.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([vb], "transfer.enc", { type: "application/octet-stream" }));
};
const vk = [];
let vl = null;
const vm = () => {
const vn = document.getElementById("receivePasses");
vn.replaceChildren();
for (const vo of vk) {
if (!vo.ended || vo.firstIndex !== 1)
continue;
const vp = Math.max(0.001, (vo.last - vo.first) / 1000);
const vq = vo.seen.size > 1 ? (vo.seen.size - 1) / vp : 0;
const vr = document.createElement("li");
vr.textContent = t("passStats")
.replace("{f}", vo.fps ? vo.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vo.seen.size)
.replace("{n}", uY)
.replace("{m}", uY - vo.seen.size)
.replace("{s}", vq.toFixed(1));
vn.appendChild(vr);
}
};
const vs = (vt, vu) => {
const vw = Date.now();
if (!vl || vt < vl.lastIndex) {
if (vl)
vl.ended = true;
vl = { fps: vu, seen: new Set(), first: vw, last: vw, lastIndex: 0, firstIndex: vt, ended: false };
vk.push(vl);
vm();
}
if (vu !== null)
vl.fps = vu;
if (vl.seen.has(vt))
return;
vl.seen.add(vt);
vl.lastIndex = vt;
vl.last = vw;
};
const vx = () => {
if (!vl || vl.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", vk.length)
.replace("{r}", vl.seen.size)
.replace("{n}", uY)
.replace("{m}", vl.lastIndex - vl.seen.size);
};
const vy = (vz) => {
const vA = Uint8Array.from(vz);
const vB = new TextDecoder().decode(vA.subarray(0, 48));
const vC = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vB);
const vD = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vB);
const vE = vC || vD;
if (!vE)
return;
const vF = vD ? +vE[4] : null;
const vG = +vE[2];
const vH = +vE[3];
if (uX === null) {
uX = vE[1];
uY = vH;
}
else if (vE[1] !== uX) {
uQ.textContent = t("anotherSet");
return;
}
if (vH !== uY || vG < 1 || vG > uY)
return;
vs(vG, vF);
vx();
if (uV.has(vG))
return;
uV.set(vG, Uint8Array.from(vA.subarray(vE[0].length)));
if (uV.size === 1)
uW = Date.now();
const vI = (Date.now() - uW) / 1000;
const vJ = uV.size >= 3 && uV.size < uY ? " " + t("aboutLeft").replace("{t}", durationText((uY - uV.size) * vI / uV.size)) : "";
uQ.textContent = t("receivedText").replace("{k}", uV.size).replace("{n}", uY) + vJ;
if (uV.size === uY && !document.getElementById("receiveMeasure").checked)
va();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uO.hidden = false;
uQ.textContent = t("lookingForCodes");
uP.srcObject = uS;
try {
await uP.play();
}
catch { }
const vK = () => {
if (!uZ)
return;
if (uP.readyState >= 2 && uP.videoWidth) {
const vL = Math.min(1, 640 / uP.videoWidth);
uT.width = Math.round(uP.videoWidth * vL);
uT.height = Math.round(uP.videoHeight * vL);
uU.drawImage(uP, 0, 0, uT.width, uT.height);
const vM = uU.getImageData(0, 0, uT.width, uT.height);
const vN = jsQR(vM.data, vM.width, vM.height);
if (vN && vN.binaryData)
vy(vN.binaryData);
}
setTimeout(vK, SCAN_INTERVAL_MS);
};
vK();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("scriptsSend").innerHTML = CODE_ICON_SEND;
document.getElementById("scriptsSend").addEventListener("click", () => openSendDevice(async () => {
const vO = [];
for (const [vP, vQ] of await groupRows(scriptsGroup)) {
const vR = await backupEntryOf(scriptsGroup, vP, vQ);
if (vR)
vO.push(vR);
}
return vO;
}));
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vS) => {
if (vS.target.closest(".langRow"))
return;
if (vS.target.closest("a[download]"))
return;
if (vS.target.closest("a[href$='.html']"))
return;
if (vS.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vT = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vT)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vT);
});
fileInput.addEventListener("change", async () => {
const vU = fileInput.files && fileInput.files[0];
if (!vU)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vU.type === "application/pdf") {
if (vU.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vU);
currentPdfName = vU.name;
previewPdfName.textContent = vU.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vU)) {
await attachSound(vU);
return;
}
if (vU.type.startsWith("video/")) {
if (vU.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vV = await fileToDataUrl(vU);
let vW = null;
try {
vW = await withTimeout(videoThumbnail(vU), 5000);
}
catch {
vW = null;
}
currentVideo = vV;
currentVideoThumb = vW;
previewVideo.src = videoSrc(vV);
if (vW)
previewVideo.poster = vW;
else {
previewVideo.removeAttribute("poster");
posterFor(vV).catch(() => videoPlaceholder()).then((vX) => { if (currentVideo === vV)
previewVideo.poster = vX; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vU);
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
const vY = messageBox.value.trim();
if (!vY && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vZ = loadEntries();
if (editIndex !== null && !vZ[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const v_ = composerDraft();
const v$ = Object.assign({ time: now(), text: vY, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const wa = editIndex !== null ? vZ[editIndex] : null;
let wb = null;
if (editIndex !== null && vZ[editIndex]) {
const wc = vZ[editIndex];
const wd = (wc.text || "") !== (vY || "") || (wc.photo || null) !== (currentPhoto || null) || (wc.video || null) !== (currentVideo || null) || (wc.pdf || null) !== (currentPdf || null) || (wc.audio || null) !== (currentAudio || null);
if (wd) {
v$.edited = true;
vZ[editIndex] = v$;
wb = wa;
}
}
else {
vZ.push(v$);
}
if (vZ.includes(v$) && !!vY && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
v$.ls = lsNameNow(textEndingOf(vY));
if (!saveEntries(vZ, () => { restoreDraft(v_); renderList(); }))
return false;
if (vZ.includes(v$) && (v$.ls || wb))
keepTextFile(v$, wb);
clearComposer();
renderList(vZ);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(we) {
editIndex = we.editIndex;
messageBox.value = we.text;
currentPhoto = we.photo;
currentVideo = we.video;
currentVideoThumb = we.videoThumb;
currentPdf = we.pdf;
currentPdfName = we.pdfName;
currentAudio = we.audio;
currentAudioMeta = we.audioMeta;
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
openEditor(we.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((wf) => {
for (const wg of wf)
for (const wh of wg)
lsNames.add(wh);
}).catch(() => { });
async function moveMediaToBlobs(wi) {
for (const wj of wi) {
if (typeof wj[1] !== "string" || !wj[1].startsWith("data:"))
continue;
wj[1] = dataUrlToBlob(wj[1]);
await LainDB.put(wj[0], wj[1]).catch(() => { });
}
let wk = [];
try {
wk = await LainDB.all("lm");
}
catch {
wk = [];
}
for (const [wl, wm] of wk) {
if (!wm || typeof wm.data !== "string" || !wm.data.startsWith("data:"))
continue;
await LainDB.put(wl, { mime: wm.mime, data: dataUrlToBlob(wm.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (wn) => {
if (wn) {
mediaOk = true;
await moveMediaToBlobs(wn);
for (const [wo, wp] of wn) {
if (wp instanceof Blob)
addMedia(wo, wp);
}
}
try {
await startPosts(wn);
}
catch {
postsBackend = "local";
}
renderList();
});
