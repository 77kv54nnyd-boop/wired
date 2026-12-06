const APP_VERSION = "0.1.210";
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
const r = o ? o.height : window.innerHeight;
const u = o ? o.offsetTop : 0;
const w = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
const z = document.documentElement.style;
if (z.getPropertyValue("--app-h") !== r + "px")
z.setProperty("--app-h", r + "px");
if (z.getPropertyValue("--app-top") !== u + "px")
z.setProperty("--app-top", u + "px");
if (window.scrollX || window.scrollY)
window.scrollTo(0, 0);
if (w)
postList.scrollTop = postList.scrollHeight;
}
if (window.visualViewport) {
window.visualViewport.addEventListener("resize", fitToViewport);
window.visualViewport.addEventListener("scroll", fitToViewport);
}
window.addEventListener("resize", fitToViewport);
let stickToBottom = true;
postList.addEventListener("scroll", () => {
stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
}, { passive: true });
postList.addEventListener("load", (A) => {
if (A.target.tagName === "IMG" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
postList.addEventListener("loadedmetadata", (B) => {
if (B.target.tagName === "VIDEO" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
let tapScrollKeep = null;
postList.addEventListener("pointerdown", (C) => {
tapScrollKeep = C.target.closest && C.target.closest("button") ? postList.scrollTop : null;
}, true);
postList.addEventListener("click", (D) => {
if (tapScrollKeep !== null && D.target.closest && D.target.closest("button"))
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
function fileToDataUrl(E) {
return new Promise((F, G) => {
const I = new FileReader();
I.onload = () => F(I.result);
I.onerror = G;
I.readAsDataURL(E);
});
}
let editIndex = null;
const LEGACY_KEY = "kurznachrichten_test";
function convertLegacyEntry(J) {
return {
time: J.time,
text: J.text,
emojis: J.emojis || [],
photo: J.photo || null,
video: J.video || null,
edited: !!J.edited
};
}
const LainDB = window.LainDB || { ready: Promise.resolve(null), put: () => Promise.reject(new Error("no LainDB")), del: () => Promise.resolve(), get: () => Promise.resolve(undefined), keys: () => Promise.resolve([]), move: () => Promise.resolve(), all: () => Promise.resolve([]) };
const VIDEO_REF = "lainDB:";
const MEDIA_FIELDS = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
const mediaUrls = new Map();
const mediaInfo = new Map();
const pendingMedia = [];
let mediaOk = false;
function mimeOf(K) {
if (K instanceof Blob)
return K.type;
if (mediaInfo.has(K))
return mediaInfo.get(K).mime;
const L = /^data:([^;,]+)/.exec(String(K));
return L ? L[1] : "";
}
function dataUrlToBlob(N) {
const O = atob(N.slice(N.indexOf(",") + 1));
const P = new Uint8Array(O.length);
for (let Q = 0; Q < O.length; Q++)
P[Q] = O.charCodeAt(Q);
return new Blob([P], { type: mimeOf(N) });
}
function addMedia(R, T) {
const U = URL.createObjectURL(T);
mediaUrls.set(R, U);
mediaInfo.set(U, { key: R, mime: T.type, blob: T });
return U;
}
function keyForMedia(V) {
if (mediaInfo.has(V))
return mediaInfo.get(V).key;
const X = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const Y = dataUrlToBlob(V);
addMedia(X, Y);
pendingMedia.push(LainDB.put(X, Y).then(() => true, () => false));
return X;
}
function flushMedia() {
return Promise.all(pendingMedia.splice(0)).then((Z) => Z.every(Boolean));
}
const lsNames = new Set();
function lsNameNow(_ = ".lt") {
const $ = new Date();
const aa = (ab) => String(ab).padStart(2, "0");
const ac = aa($.getDate()) + aa($.getMonth() + 1) + $.getFullYear() + aa($.getHours()) + aa($.getMinutes()) + aa($.getSeconds());
let ad = ac + _;
for (let ae = 2; lsNames.has(ad); ae++)
ad = ac + "-" + ae + _;
lsNames.add(ad);
return ad;
}
function keepTextFile(af, ag) {
const ah = ag ? ag.ls : null;
if (ah)
LainDB.move(ah, "scripts", "LainArchive").catch(() => { });
if (af.ls)
sealText(af.text).then((ai) => LainDB.put(af.ls, ai, "scripts")).catch(() => { });
}
function resolveMedia(aj) {
for (const ak of aj) {
for (const al of MEDIA_FIELDS) {
if (typeof ak[al] === "string" && ak[al].startsWith(VIDEO_REF)) {
const am = mediaUrls.get(ak[al].slice(VIDEO_REF.length));
if (am)
ak[al] = am;
}
}
}
return aj;
}
function mediaRefsOf(an) {
let ao = an;
for (const ap of MEDIA_FIELDS) {
const aq = an[ap];
if (typeof aq !== "string" || !(aq.startsWith("data:") || mediaInfo.has(aq)))
continue;
ao = Object.assign({}, ao, { [ap]: VIDEO_REF + keyForMedia(aq) });
}
return ao;
}
function mediaKeysIn(ar) {
const as = new Set();
for (const au of ar) {
for (const av of MEDIA_FIELDS) {
if (typeof au[av] === "string" && au[av].startsWith(VIDEO_REF))
as.add(au[av].slice(VIDEO_REF.length));
}
}
return as;
}
function removeUnusedMedia() {
const aw = mediaKeysIn(postsCache);
for (const [ax, ay] of [...mediaUrls]) {
if (aw.has(ax))
continue;
URL.revokeObjectURL(ay);
mediaInfo.delete(ay);
mediaUrls.delete(ax);
LainDB.del(ax).catch(() => { });
}
}
let storageUnreadable = false;
const POSTS_KEY = "list";
let postsBackend = "none";
let postsCache = [];
function readLocalPosts() {
const az = localStorage.getItem(KEY);
if (az !== null) {
const aA = JSON.parse(az);
if (!Array.isArray(aA))
throw new Error("posts are not a list");
return aA;
}
const aB = localStorage.getItem(LEGACY_KEY);
if (aB === null)
return [];
return JSON.parse(aB).map(convertLegacyEntry);
}
async function startPosts(aC) {
if (aC === null) {
postsBackend = "local";
return;
}
let aD = await LainDB.get(POSTS_KEY, "posts");
const aE = !Array.isArray(aD);
if (aE)
aD = readLocalPosts();
const aF = aD;
if (mediaOk)
aD = aD.map((aG) => mediaRefsOf(aG));
const aH = aD.some((aI, aJ) => aI !== aF[aJ]);
if (aE || aH) {
const aK = (await flushMedia()) && (await sealPosts(aD).then((aL) => LainDB.put(POSTS_KEY, aL, "posts")).then(() => true, () => false));
if (!aK) {
if (aE)
throw new Error("media");
aD = aF;
errorMsg.textContent = t("errMediaUpdate");
}
else if (aE) {
const aM = await LainDB.get(POSTS_KEY, "posts");
if (Array.isArray(aM) && aM.length === aD.length && localStorage.getItem(KEY) !== null) {
localStorage.removeItem(KEY);
}
}
}
await renameLsFiles(aD).catch(() => { });
postsCache = await openPosts(aD);
postsBackend = "db";
}
function loadEntries() {
if (postsBackend === "db")
return resolveMedia(postsCache.map((aN) => Object.assign({}, aN)));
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
function saveEntries(aO, aP, aQ) {
if (storageUnreadable)
return false;
if (postsBackend === "none") {
errorMsg.textContent = t("stillLoading");
return false;
}
const aR = aO.map((aS) => (mediaOk ? mediaRefsOf(aS) : aS));
if (postsBackend === "db") {
const aT = postsCache;
postsCache = aR;
flushMedia().then((aU) => {
if (!aU)
throw new Error("media");
return sealPosts(aR);
}).then((aV) => LainDB.put(POSTS_KEY, aV, "posts")).then(() => { if (mediaOk)
removeUnusedMedia(); if (aQ)
aQ(); }).catch((aW) => {
const aX = postsCache === aR;
if (aX)
postsCache = aT;
if (aX && aP)
aP();
errorMsg.textContent = aW.message === "media" ? t("errMedia")
: aW.message === "seal" ? t("errSeal")
: t("errStorage");
});
}
else {
try {
localStorage.setItem(KEY, JSON.stringify(aR));
}
catch {
errorMsg.textContent = t("errStorage");
return false;
}
if (aQ)
aQ();
}
return true;
}
function safeMedia(aY, aZ) {
if (typeof aY !== "string")
return "";
if (mediaInfo.has(aY))
return mimeOf(aY).startsWith(aZ + "/") ? aY : "";
return aY.startsWith("data:" + aZ + "/") ? aY : "";
}
function userPostFooter(a_) {
const a$ = [...a_].length;
const ba = Math.ceil(a$ / 4);
const bb = document.createDocumentFragment();
const bc = document.createElement("div");
bc.className = "statRule";
const bd = document.createElement("div");
bd.className = "time userPostFooter";
bd.textContent = t("tokensText").replace("{t}", ba).replace("{c}", a$);
bb.append(bc, bd);
return bb;
}
function safePdf(be) {
if (typeof be !== "string")
return "";
if (mediaInfo.has(be))
return mimeOf(be) === "application/pdf" ? be : "";
return be.startsWith("data:application/pdf;") ? be : "";
}
const videoAddresses = new Map();
function videoSrc(bf) {
if (mediaInfo.has(bf))
return bf;
if (videoAddresses.has(bf))
return videoAddresses.get(bf);
const bg = atob(bf.slice(bf.indexOf(",") + 1));
const bh = new Uint8Array(bg.length);
for (let bi = 0; bi < bg.length; bi++)
bh[bi] = bg.charCodeAt(bi);
const bj = URL.createObjectURL(new Blob([bh], { type: bf.slice(5, bf.indexOf(";")) }));
videoAddresses.set(bf, bj);
return bj;
}
function withTimeout(bk, bl) {
return new Promise((bm, bn) => {
const bo = setTimeout(() => bn(new Error("timeout")), bl);
bk.then((bp) => { clearTimeout(bo); bm(bp); }, (bq) => { clearTimeout(bo); bn(bq); });
});
}
function videoFrame(br) {
return new Promise((bs, bt) => {
const bu = document.createElement("video");
bu.muted = true;
bu.playsInline = true;
bu.preload = "auto";
bu.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bu);
let bv = null;
const bw = (bx, by) => { clearTimeout(bv); bu.remove(); bx(by); };
bv = setTimeout(() => bw(bt, new Error("timeout")), 8000);
let bz = false;
const bA = () => {
if (bz)
return;
bz = true;
bu.currentTime = 0.1;
};
bu.onloadedmetadata = bA;
bu.onloadeddata = bA;
bu.onseeked = () => {
try {
const bB = Math.min(1, 480 / Math.max(bu.videoWidth, bu.videoHeight, 1));
const bC = document.createElement("canvas");
bC.width = Math.max(1, Math.round(bu.videoWidth * bB));
bC.height = Math.max(1, Math.round(bu.videoHeight * bB));
bC.getContext("2d").drawImage(bu, 0, 0, bC.width, bC.height);
bw(bs, bC.toDataURL("image/jpeg", 0.8));
}
catch (bD) {
bw(bt, bD);
}
};
bu.onerror = () => bw(bt, new Error("no video"));
bu.src = br;
});
}
function videoThumbnail(bE) {
const bF = URL.createObjectURL(bE);
return videoFrame(bF).finally(() => URL.revokeObjectURL(bF));
}
function blankPicture(bG, bH) {
return new Promise((bI) => {
const bJ = document.createElement("canvas");
bJ.width = bG;
bJ.height = bH;
const bK = bJ.getContext("2d");
bK.fillStyle = "#000000";
bK.fillRect(0, 0, bG, bH);
const bL = Math.round(bH * 0.156), bM = Math.round(bH * 0.044);
const bN = new Image();
bN.onload = () => { bK.drawImage(bN, bG - bL - bM, bM, bL, bL); bI(bJ.toDataURL("image/jpeg", 0.85)); };
bN.onerror = () => bI(bJ.toDataURL("image/jpeg", 0.85));
bN.src = "icon-180.png";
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
function posterFor(bO) {
if (!posterCache.has(bO))
posterCache.set(bO, videoFrame(videoSrc(bO)));
return posterCache.get(bO);
}
function makePoster(bP) {
const bQ = posterSource.get(bP);
if (!bQ)
return;
posterFor(bQ).catch(() => videoPlaceholder()).then((bR) => { bP.poster = bR; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bS, bT) => {
bS.forEach((bU) => {
if (!bU.isIntersecting)
return;
bT.unobserve(bU.target);
makePoster(bU.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bV, bW) {
if (!bW)
return;
posterSource.set(bV, bW);
if (posterObserver)
posterObserver.observe(bV);
else
makePoster(bV);
}
const lainPdfCache = new Map();
async function renderFirstPage(bX) {
const bY = await import("./lainpdf.mjs");
bY.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const bZ = await bytesOf(bX);
const b_ = await bY.getDocument({ data: bZ }).promise;
const b$ = await b_.getPage(1);
const ca = b$.getViewport({ scale: 1 });
const cb = b$.getViewport({ scale: 900 / ca.width });
const cc = document.createElement("canvas");
cc.width = Math.round(cb.width);
cc.height = Math.round(cb.height);
await b$.render({ canvasContext: cc.getContext("2d"), viewport: cb }).promise;
if (typeof b_.destroy === "function")
b_.destroy();
return cc.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(ce) {
const cf = safePdf(ce.pdf);
const cg = document.createElement("img");
cg.alt = t("firstPdfPage");
cg.className = "postImage";
if (lainPdfCache.has(cf)) {
cg.src = lainPdfCache.get(cf);
}
else {
renderFirstPage(cf).then((ch) => {
lainPdfCache.set(cf, ch);
cg.src = ch;
}).catch(() => {
cg.style.display = "none";
});
}
return cg;
}
function openPdfData(ci) {
try {
if (mediaInfo.has(ci)) {
if (!window.open(ci, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cj = Uint8Array.from(atob(ci.slice(ci.indexOf(",") + 1)), (ck) => ck.charCodeAt(0));
const cl = URL.createObjectURL(new Blob([cj], { type: "application/pdf" }));
if (!window.open(cl, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cl), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cm) {
const cn = safePdf(cm.pdf);
if (!cn)
return null;
const co = document.createElement("a");
co.href = "#";
co.textContent = t("openPdf") + (cm.pdfName ? ": " + cm.pdfName : "");
co.className = "postLink";
co.addEventListener("click", (cp) => {
cp.preventDefault();
openPdfData(cn);
});
return co;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cq) {
return cq.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cq.name);
}
function bytesToDataUrl(cr, cs) {
let ct = "";
for (let cu = 0; cu < cr.length; cu += 0x8000)
ct += String.fromCharCode.apply(null, cr.subarray(cu, cu + 0x8000));
return "data:" + cs + ";base64," + btoa(ct);
}
function id3Text(cv) {
const cw = cv[0];
const cx = cw === 1 ? "utf-16" : cw === 2 ? "utf-16be" : cw === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cx).decode(cv.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cy) {
const cz = cy[0];
const cA = cy.indexOf(0, 1);
if (cA < 0)
return null;
let cB = cA + 2;
if (cz === 1 || cz === 2) {
while (cB + 1 < cy.length && (cy[cB] !== 0 || cy[cB + 1] !== 0))
cB += 2;
cB += 2;
}
else {
while (cB < cy.length && cy[cB] !== 0)
cB++;
cB += 1;
}
const cC = cy.subarray(cB);
const cD = cC[0] === 0xFF && cC[1] === 0xD8 ? "image/jpeg" : cC[0] === 0x89 && cC[1] === 0x50 ? "image/png" : "";
return cD ? { mime: cD, bytes: cC } : null;
}
function readId3(cE) {
const cF = new Uint8Array(cE);
const cG = {};
if (cF.length < 10 || cF[0] !== 0x49 || cF[1] !== 0x44 || cF[2] !== 0x33)
return cG;
const cH = cF[3];
if (cH !== 3 && cH !== 4)
return cG;
const cI = (cJ) => (cF[cJ] << 21) | (cF[cJ + 1] << 14) | (cF[cJ + 2] << 7) | cF[cJ + 3];
const cK = (cL) => ((cF[cL] << 24) >>> 0) + (cF[cL + 1] << 16) + (cF[cL + 2] << 8) + cF[cL + 3];
const cM = cH === 4 ? cI : cK;
const cN = Math.min(cF.length, 10 + cI(6));
let cO = 10;
if (cF[5] & 0x40)
cO += cH === 4 ? cI(10) : 4 + cK(10);
while (cO + 10 <= cN && cF[cO] !== 0) {
const cP = String.fromCharCode(cF[cO], cF[cO + 1], cF[cO + 2], cF[cO + 3]);
const cQ = cM(cO + 4);
const cR = cF[cO + 9];
const cS = cH === 4 ? cR & 0x0C : cR & 0xC0;
const cT = cO + 10;
const cU = cF.subarray(cT, Math.min(cN, cT + cQ));
if (!cS && cU.length) {
if (cP === "TIT2")
cG.title = id3Text(cU);
else if (cP === "TPE1")
cG.artist = id3Text(cU);
else if (cP === "TALB")
cG.album = id3Text(cU);
else if (cP === "TYER" || cP === "TDRC")
cG.year = id3Text(cU).slice(0, 4);
else if (cP === "APIC" && !cG.cover)
cG.cover = id3Picture(cU);
}
cO = cT + cQ;
}
return cG;
}
function audioLength(cV) {
return new Promise((cW) => {
const cX = URL.createObjectURL(cV);
const cY = new Audio();
const cZ = (c_) => { URL.revokeObjectURL(cX); cW(c_); };
cY.preload = "metadata";
cY.onloadedmetadata = () => cZ(isFinite(cY.duration) ? cY.duration : 0);
cY.onerror = () => cZ(0);
setTimeout(() => cZ(0), 5000);
cY.src = cX;
});
}
function durationText(c$) {
if (!c$ || !isFinite(c$))
return "";
return Math.floor(c$ / 60) + ":" + String(Math.floor(c$ % 60)).padStart(2, "0");
}
function audioFieldsOf(da, dc) {
if (!da || !dc)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: da, audioName: dc.name, audioTitle: dc.title, audioArtist: dc.artist, audioAlbum: dc.album, audioYear: dc.year, audioDuration: dc.duration, audioCover: dc.cover };
}
function showAudioPreview(dd) {
previewAudioName.textContent = dd ? [dd.title, dd.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dd ? "block" : "none";
previewAudioCover.hidden = !dd;
if (!dd) {
previewAudioCover.removeAttribute("src");
return;
}
if (dd.cover)
previewAudioCover.src = dd.cover;
else
audioPlaceholder().then((df) => { if (currentAudioMeta === dd)
previewAudioCover.src = df; });
}
async function attachSound(dg) {
if (dg.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dh = await dg.arrayBuffer();
const di = readId3(dh);
const dj = dg.name.includes(".") ? dg.name.split(".").pop().toLowerCase() : "";
const dk = bytesToDataUrl(new Uint8Array(dh), AUDIO_MIME[dj] || dg.type || "audio/mpeg");
const dl = di.cover ? await scaleTo(bytesToDataUrl(di.cover.bytes, di.cover.mime), 480).catch(() => null) : null;
const dm = await audioLength(dg);
currentAudio = dk;
currentAudioMeta = {
name: dg.name,
title: di.title || dg.name.replace(/\.[^.]+$/, ""),
artist: di.artist || "",
album: di.album || "",
year: di.year || "",
duration: dm,
cover: dl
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
function audioCardFor(dn) {
const dp = safeMedia(dn.audio, "audio");
if (!dp)
return null;
const dq = document.createElement("div");
dq.className = "audioCard";
const dr = document.createElement("div");
dr.className = "audioCover";
const ds = safeMedia(dn.audioCover, "image");
if (ds) {
const du = document.createElement("img");
du.alt = t("coverOf") + (dn.audioTitle || t("thisTrack"));
du.src = ds;
dr.appendChild(du);
}
else {
const dv = document.createElement("img");
dv.alt = t("coverOf") + (dn.audioTitle || t("thisTrack"));
audioPlaceholder().then((dw) => { dv.src = dw; });
dr.appendChild(dv);
}
const dz = document.createElement("button");
dz.type = "button";
dz.className = "send-btn audioPlay";
showAudioState(dz, false);
dz.addEventListener("click", (dA) => {
dA.stopPropagation();
toggleTrack(dp, dz);
});
dr.appendChild(dz);
const dB = document.createElement("div");
dB.className = "audioMeta";
const dC = [dn.audioArtist, dn.audioAlbum, dn.audioYear].filter(Boolean).join(", ");
[[dn.audioTitle || dn.audioName || t("music"), "audioTitle"], [dC, "audioArtist"], [durationText(dn.audioDuration), "audioInfo"]].forEach(([dD, dE]) => {
if (!dD)
return;
const dF = document.createElement("div");
dF.className = dE;
dF.textContent = dD;
dB.appendChild(dF);
});
dq.append(dr, dB);
return dq;
}
let currentTrack = null;
function showAudioState(dG, dH) {
dG.innerHTML = dH ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dG.setAttribute("aria-label", dH ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dI, dJ) {
if (!currentTrack || currentTrack.button !== dJ) {
stopAudioTrack();
const dK = new Audio(videoSrc(dI));
dK.addEventListener("ended", () => showAudioState(dJ, false));
currentTrack = { audio: dK, button: dJ };
}
const dL = currentTrack.audio;
if (dL.paused) {
dL.play().then(() => showAudioState(dJ, true)).catch(() => showAudioState(dJ, false));
}
else {
dL.pause();
showAudioState(dJ, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dM, dN, dO) {
const dP = document.createElement("div");
dP.className = "swipeWrap";
const dQ = document.createElement("button");
dQ.className = "trash-btn";
dQ.setAttribute("aria-label", t("deletePost"));
dQ.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dQ.addEventListener("click", (dR) => { dR.stopPropagation(); dN(); });
dM.classList.add("swipeCard");
dP.appendChild(dQ);
dP.appendChild(dM);
let dS = false, dT = 0, dU = 0, dV = 0, dW = false, dX = 0, dY = false;
const dZ = (d_, d$) => {
dM.style.transition = d$ ? "transform 0.2s ease" : "none";
dM.style.transform = "translateX(" + d_ + "px)";
dX = d_;
};
dM.addEventListener("pointerdown", (ea) => {
dT = ea.clientX;
dU = ea.clientY;
dV = dX;
dW = false;
dY = true;
});
dM.addEventListener("pointermove", (eb) => {
if (!dY)
return;
const ec = eb.clientX - dT;
const ed = eb.clientY - dU;
if (!dW) {
if (Math.abs(ed) > 8 && Math.abs(ed) >= Math.abs(ec)) {
dY = false;
return;
}
if (Math.abs(ec) > 8) {
dW = true;
dM.setPointerCapture(eb.pointerId);
}
}
if (dW)
dZ(Math.max(-SWIPE_REVEAL, Math.min(0, dV + ec)), false);
});
const ee = () => {
dY = false;
if (!dW)
return;
dS = dX < -SWIPE_REVEAL / 2;
dZ(dS ? -SWIPE_REVEAL : 0, true);
};
dM.addEventListener("pointerup", ee);
dM.addEventListener("pointercancel", ee);
dM.addEventListener("click", (ef) => {
if (dW) {
ef.stopPropagation();
dW = false;
return;
}
if (dS) {
ef.stopPropagation();
dS = false;
dZ(0, true);
return;
}
if (ef.target.closest && ef.target.closest("video"))
return;
dO();
});
return dP;
}
function addInlineLainScript(eg, eh) {
const ei = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let ej = 0;
let ek;
while ((ek = ei.exec(eh))) {
const eo = ek[0];
if (/^[@#]/.test(eo) && /[\p{L}\p{N}_.&\/]/u.test(ek.index > 0 ? eh.charAt(ek.index - 1) : ""))
continue;
if (ek.index > ej)
eg.appendChild(document.createTextNode(eh.slice(ej, ek.index)));
let ep;
if (eo.startsWith("||")) {
ep = document.createElement("span");
ep.className = "spoiler";
ep.textContent = eo.slice(2, -2);
ep.addEventListener("click", (eq) => {
eq.stopPropagation();
ep.classList.toggle("revealed");
});
}
else if (eo.startsWith("**")) {
ep = document.createElement("strong");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("~~")) {
ep = document.createElement("s");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("{{")) {
ep = document.createElement("code");
ep.textContent = eo.slice(2, -2);
}
else if (eo.startsWith("[")) {
const er = eo.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
ep = document.createElement("a");
ep.href = er[2];
ep.target = "_blank";
ep.rel = "noopener noreferrer";
ep.textContent = er[1];
ep.addEventListener("click", (et) => et.stopPropagation());
}
else if (eo.startsWith("@") || eo.startsWith("#")) {
ep = document.createElement("a");
ep.href = "#";
ep.className = eo.startsWith("@") ? "mention" : "hashtag";
ep.textContent = eo;
ep.addEventListener("click", (eu) => {
eu.preventDefault();
eu.stopPropagation();
openTagPage(eo[0], eo.slice(1));
});
}
else {
ep = document.createElement("em");
ep.textContent = eo.slice(1, -1);
}
eg.appendChild(ep);
ej = ek.index + eo.length;
}
if (ej < eh.length)
eg.appendChild(document.createTextNode(eh.slice(ej)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(ew) {
const ex = CAPSULE_RE.exec(ew || "");
if (!ex)
return null;
const ey = +ex[2], ez = +ex[3];
const eA = new Date(+ex[1], ey - 1, ez, ex[4] ? +ex[4] : 0, ex[5] ? +ex[5] : 0);
if (eA.getMonth() !== ey - 1 || eA.getDate() !== ez)
return null;
return { opens: eA, hasTime: !!ex[4], body: ew.slice(ex[0].length) };
}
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
function tagsOf(fp, fq) {
const fs = fq === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fp.matchAll(fs)].map((ft) => ft[1].toLowerCase());
}
function openTagPage(fu, fv) {
const fw = fv.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fx) => fx.remove());
const fy = loadEntries().filter((fz) => fz.text && !capsuleLocked(fz.text) && tagsOf(visibleText(fz.text), fu).includes(fw)).reverse();
const fA = document.createElement("div");
fA.className = "mentionPage";
const fB = document.createElement("div");
fB.className = "scriptFileTitle";
fB.textContent = fu + fv + " \u00B7 " + fy.length + (fy.length === 1 ? t("postOne") : t("postMany"));
fA.appendChild(fB);
if (fy.length === 0) {
const fC = document.createElement("div");
fC.className = "scriptsEmpty";
fC.textContent = t("noPostsWith").replace("{x}", fu + fv);
fA.appendChild(fC);
}
for (const fD of fy) {
const fE = document.createElement("div");
fE.className = "mentionPost";
const fF = document.createElement("div");
fF.className = "time";
fF.textContent = timeOnScreen(fD.time) + (fD.edited ? " \u00B7 " + t("editedMark") : "");
const fG = document.createElement("div");
fG.className = "text";
renderLainScript(fG, visibleText(fD.text));
fE.append(fF, fG);
fA.appendChild(fE);
}
openFullPanel(fA);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fH, fI, fJ) {
const fK = document.createElement("span");
fK.className = fI;
fK.textContent = fJ;
fH.appendChild(fK);
}
function highlightCode(fL, fM) {
CODE_TOKEN.lastIndex = 0;
let fN;
while ((fN = CODE_TOKEN.exec(fM)) !== null) {
const fO = fN[0];
const fP = fM.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fO.startsWith("//") || fO.startsWith("/*")) {
addSpan(fL, "token comment", fO);
}
else if (fO[0] === '"' || fO[0] === "'") {
const fQ = fO.split(/(\\.)/);
fQ.forEach(fR => {
if (!fR)
return;
addSpan(fL, fR.startsWith("\\") ? "token regex" : "token string", fR);
});
}
else if (fO[0] === "#" || /^[ \t]+#/.test(fO)) {
const fS = fO.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fL, "token keyword", fS[1]);
fS[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fT => {
if (!fT)
return;
addSpan(fL, /^[<"]/.test(fT) ? "token string" : "", fT);
});
}
else if (/^\d/.test(fO)) {
addSpan(fL, "token number", fO);
}
else if (/^[A-Za-z_]/.test(fO)) {
if (CODE_KEYWORDS.has(fO))
addSpan(fL, "token keyword", fO);
else if (fP && fP[1] === "(")
addSpan(fL, "token function", fO);
else
fL.appendChild(document.createTextNode(fO));
}
else {
fL.appendChild(document.createTextNode(fO));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fU, fV) {
const fW = document.createElement("div");
fW.className = "md-codeBox";
const fX = document.createElement("div");
fX.className = "md-codeHead";
const fY = document.createElement("span");
fY.textContent = t("codeWord");
const fZ = document.createElement("span");
fZ.className = "md-codeTools";
const f_ = document.createElement("button");
f_.type = "button";
f_.setAttribute("aria-label", t("copyCode"));
f_.innerHTML = CODE_ICON_COPY;
const f$ = document.createElement("button");
f$.type = "button";
f$.setAttribute("aria-label", t("showCodeFull"));
f$.innerHTML = CODE_ICON_FULL;
fZ.append(f_, f$);
fX.append(fY, fZ);
fW.append(fX, fU);
f_.addEventListener("click", async (ga) => {
ga.stopPropagation();
try {
await navigator.clipboard.writeText(fV.textContent);
fY.textContent = t("copied");
setTimeout(() => { fY.textContent = t("codeWord"); }, 1500);
}
catch { }
});
f$.addEventListener("click", (gb) => {
gb.stopPropagation();
openCodeFull(fV);
});
return fW;
}
function openCodeFull(gc) {
const gd = document.createElement("div");
gd.className = "md-codeBox";
const ge = document.createElement("div");
ge.className = "md-codeHead";
const gf = document.createElement("span");
gf.textContent = t("codeWord");
const gg = document.createElement("span");
gg.className = "md-codeTools";
const gh = document.createElement("button");
gh.type = "button";
gh.setAttribute("aria-label", t("copyCode"));
gh.innerHTML = CODE_ICON_COPY;
gh.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gc.textContent);
gf.textContent = t("copied");
setTimeout(() => { gf.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gg.appendChild(gh);
ge.append(gf, gg);
const gi = document.createElement("pre");
gi.className = "md-code language-arm codeFullText";
gi.appendChild(gc.cloneNode(true));
gd.append(ge, gi);
openFullPanel(gd);
}
function openFullPanel(gj) {
const gk = document.createElement("div");
gk.className = "codeFull";
const gl = document.createElement("button");
gl.type = "button";
gl.className = "plus-btn";
gl.setAttribute("aria-label", t("close"));
gl.innerHTML = CODE_ICON_BACK;
gk.append(gl, gj);
gl.addEventListener("click", (gm) => { gm.stopPropagation(); gk.remove(); });
document.body.appendChild(gk);
}
function pngBlobOf(gn) {
return new Promise((go, gp) => {
const gq = new Image();
gq.onload = () => {
const gr = document.createElement("canvas");
gr.width = gq.naturalWidth;
gr.height = gq.naturalHeight;
gr.getContext("2d").drawImage(gq, 0, 0);
gr.toBlob((gs) => (gs ? go(gs) : gp(new Error("no image"))), "image/png");
};
gq.onerror = gp;
gq.src = gn;
});
}
async function shareVideo(gt) {
const gu = await (await fetch(gt)).blob();
const gv = new File([gu], "wired-video.mp4", { type: gu.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gv] })) {
await navigator.share({ files: [gv], title: "Wired video" });
}
}
async function shareOrDownload(gw) {
if (navigator.canShare && navigator.canShare({ files: [gw] })) {
try {
await navigator.share({ files: [gw], title: gw.name });
return;
}
catch (gx) {
if (gx && gx.name === "AbortError")
return;
}
}
const gy = URL.createObjectURL(gw);
const gz = document.createElement("a");
gz.href = gy;
gz.download = gw.name;
document.body.appendChild(gz);
gz.click();
gz.remove();
setTimeout(() => URL.revokeObjectURL(gy), 1000);
}
async function downloadTextFile(gA) {
try {
let gB = gA.ls || null;
let gC = gB ? await LainDB.get(gB, "scripts") : undefined;
if (typeof gC === "string") {
gC = await openText(gC);
if (isSealed(gC))
return;
}
else {
gB = lsNameNow();
gC = gA.text;
await LainDB.put(gB, await sealText(gC), "scripts");
const gD = loadEntries();
const gE = gD.findIndex((gF) => gF.time === gA.time && gF.text === gA.text && !gF.photo && !gF.video && !gF.pdf);
if (gE >= 0) {
gD[gE].ls = gB;
saveEntries(gD);
}
}
await shareOrDownload(new File([gC], gB, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gG) {
const gH = safeMedia(gG.photo, "image");
if (gH)
return { src: gH, name: "picture" + extOf(gH, ".jpg"), label: "picture" };
const gI = safeMedia(gG.video, "video");
if (gI)
return { src: gI, name: "video" + extOf(gI, ".mp4"), label: "video" };
const gJ = safePdf(gG.pdf);
if (gJ)
return { src: gJ, name: gG.pdfName || "document.pdf", label: "PDF" };
const gK = safeMedia(gG.audio, "audio");
if (gK)
return { src: gK, name: gG.audioName || "music" + extOf(gK, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gL, gM) {
const gN = mediaInfo.has(gL) ? mediaInfo.get(gL).blob : dataUrlToBlob(gL);
return new File([gN], gM, { type: mimeOf(gL) });
}
function sharePost(gO) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gP = {};
if (gO.text)
gP.text = gO.text;
const gQ = postMediaFile(gO);
if (gQ) {
let gR = null;
try {
gR = fileOfMedia(gQ.src, gQ.name);
}
catch {
gR = null;
}
if (gR && navigator.canShare && navigator.canShare({ files: [gR] }))
gP.files = [gR];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gP.text && !gP.files)
return;
try {
navigator.share(gP).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gS, gT) {
let gU;
try {
gU = fileOfMedia(gS, gT);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gU).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gV) {
const gW = document.createDocumentFragment();
const gX = safeMedia(gV.photo, "image");
const gY = safeMedia(gV.video, "video");
const gZ = safePdf(gV.pdf);
const g_ = safeMedia(gV.audio, "audio");
const g$ = document.createElement("div");
g$.className = "userPostHeader";
const ha = timeOnScreen(gV.time) + (gV.edited ? " \u00B7 " + t("editedMark") : "");
const hb = document.createElement("span");
hb.className = "time";
hb.textContent = ha;
g$.appendChild(hb);
if (gV.text || gX || gY || gZ || g_) {
const hc = document.createElement("span");
hc.className = "md-codeTools";
const hd = document.createElement("button");
hd.type = "button";
hd.setAttribute("aria-label", gV.text ? t("copyPost") : gX ? t("copyPicture") : gY ? t("shareVideo") : g_ ? t("shareMusic") : t("sharePdf"));
hd.innerHTML = CODE_ICON_COPY;
const he = document.createElement("button");
he.type = "button";
he.setAttribute("aria-label", t("showPostFull"));
he.innerHTML = CODE_ICON_FULL;
const hf = document.createElement("button");
hf.type = "button";
hf.setAttribute("aria-label", t("sharePost"));
hf.innerHTML = CODE_ICON_SHARE;
hf.addEventListener("click", (hg) => {
hg.stopPropagation();
sharePost(gV);
});
let hh = null;
const hi = postMediaFile(gV);
if (hi || gV.text) {
hh = document.createElement("button");
hh.type = "button";
hh.setAttribute("aria-label", hi ? t("downloadWord") + hi.label : t("downloadText"));
hh.innerHTML = CODE_ICON_DOWNLOAD;
hh.addEventListener("click", (hj) => {
hj.stopPropagation();
if (hi)
downloadMediaFile(hi.src, hi.name);
else
downloadTextFile(gV);
});
}
const hk = () => {
hb.textContent = t("copied");
setTimeout(() => { hb.textContent = ha; }, 1500);
};
hd.addEventListener("click", async (hl) => {
hl.stopPropagation();
try {
if (gV.text) {
await navigator.clipboard.writeText(gV.text);
hk();
}
else if (gX) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gX) })]);
hk();
}
else if (gY) {
await shareVideo(videoSrc(gY));
}
else if (gZ) {
const hn = await (await fetch(gZ)).blob();
await shareOrDownload(new File([hn], gV.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (g_) {
const ho = await (await fetch(g_)).blob();
await shareOrDownload(new File([ho], gV.audioName || "sound.mp3", { type: ho.type || "audio/mpeg" }));
}
}
catch { }
});
he.addEventListener("click", (hp) => {
hp.stopPropagation();
if (g_) {
const hq = document.createElement("div");
hq.className = "codeFullStack";
hq.appendChild(audioCardFor(gV));
if (gV.text) {
const hr = document.createElement("div");
hr.className = "text";
renderLainScript(hr, visibleText(gV.text));
hq.appendChild(hr);
}
openFullPanel(hq);
return;
}
if (gY || gX) {
const hs = document.createElement("div");
hs.className = "codeFullStack";
if (gY) {
const ht = document.createElement("video");
ht.className = "codeFullMedia";
ht.controls = true;
ht.playsInline = true;
ht.src = videoSrc(gY);
hs.appendChild(ht);
}
else {
const hu = document.createElement("img");
hu.className = "codeFullMedia";
hu.alt = t("photoInPost");
hu.src = gX;
hs.appendChild(hu);
}
if (gV.text) {
const hv = document.createElement("div");
hv.className = "text";
renderLainScript(hv, visibleText(gV.text));
hs.appendChild(hv);
}
openFullPanel(hs);
}
else if (gV.text) {
const hw = document.createElement("div");
hw.className = "text";
renderLainScript(hw, visibleText(gV.text));
openFullPanel(hw);
}
else if (gZ) {
openPdfData(gZ);
}
});
hc.append(hf, hd, ...(hh ? [hh] : []), he);
g$.appendChild(hc);
}
const hx = document.createElement("div");
hx.className = "statRule headRule";
gW.append(g$, hx);
return gW;
}
function renderLainScript(hy, hz) {
const hA = hz.split("\n");
for (let hB = 0; hB < hA.length; hB++) {
const hC = hA[hB];
if (hC.trim() === "{{") {
const hD = hA.findIndex((hE, hF) => hF > hB && hE.trim() === "}}");
if (hD > hB) {
const hG = document.createElement("pre");
hG.className = "md-code language-arm";
const hH = document.createElement("code");
highlightCode(hH, hA.slice(hB + 1, hD).join("\n"));
hG.appendChild(hH);
hy.appendChild(codeBox(hG, hH));
hB = hD;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hC)) {
hy.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hI = document.createElement("div");
hI.className = "md-line";
let hJ = hC;
let hK;
if ((hK = /^(#{1,4})\s+(.*)$/.exec(hC))) {
hI.classList.add("md-heading", "md-h" + hK[1].length);
hJ = hK[2];
}
else if ((hK = /^((?:>\s?)+)(.*)$/.exec(hC))) {
const hL = Math.min(4, (hK[1].match(/>/g) || []).length);
hI.classList.add("md-quote", "md-quote-" + hL);
hJ = hK[2];
}
else {
const hM = /^([ \t]*)(.*)$/.exec(hC);
const hN = Math.min(4, Math.floor(hM[1].replace(/\t/g, "  ").length / 2));
if (hN > 0)
hI.classList.add("md-indent-" + hN);
hJ = hM[2];
if ((hK = /^[-*+]\s+(.*)$/.exec(hJ))) {
hJ = "\u2022 " + hK[1];
hI.classList.add("md-item");
}
}
addInlineLainScript(hI, hJ);
hy.appendChild(hI);
}
}
function renderList(hO) {
stopAudioTrack();
const hP = hO || loadEntries();
nextCapsuleAt = Math.min(...hP.map((hQ) => { const hR = capsuleOf(hQ.text); return hR && Date.now() < hR.opens.getTime() ? hR.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (hP.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const hS = document.createDocumentFragment();
hP.map((hT, hU) => ({ e: hT, i: hU })).forEach(({ e: hV, i: hW }) => {
const hX = document.createElement("div");
hX.className = "entry";
const hY = capsuleOf(hV.text);
if (hY && capsuleLocked(hV.text)) {
const hZ = isSealed(hV.text);
hX.classList.add("locked");
hX.appendChild(userPostHeader({ time: hV.time, edited: hV.edited }));
const h_ = document.createElement("div");
h_.className = "capsuleNote";
h_.textContent = hZ && Date.now() >= hY.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(hY.opens);
hX.appendChild(h_);
hS.appendChild(makeSwipeable(hX, () => deleteEntry(hW), () => { if (!hZ)
editEntry(hW); }));
return;
}
hX.appendChild(userPostHeader(Object.assign({}, hV, { text: visibleText(hV.text) })));
if (safeMedia(hV.photo, "image")) {
const h$ = document.createElement("img");
h$.src = safeMedia(hV.photo, "image");
h$.alt = t("photoInPost");
h$.className = "postMedia";
hX.classList.add("hasMedia");
hX.appendChild(h$);
}
if (safeMedia(hV.video, "video")) {
const ia = document.createElement("video");
ia.src = videoSrc(safeMedia(hV.video, "video"));
ia.controls = true;
ia.preload = "metadata";
if (safeMedia(hV.videoThumb, "image"))
ia.poster = safeMedia(hV.videoThumb, "image");
else
queuePoster(ia, safeMedia(hV.video, "video"));
ia.playsInline = true;
ia.className = "postVideo postMedia";
hX.classList.add("hasMedia");
hX.appendChild(ia);
}
const ib = pdfLinkFor(hV);
if (ib) {
hX.appendChild(pdfPreviewFor(hV));
hX.appendChild(ib);
}
const ic = audioCardFor(hV);
if (ic)
hX.appendChild(ic);
const ie = visibleText(hV.text);
if (ie) {
const ig = document.createElement("div");
ig.className = "text";
renderLainScript(ig, ie);
hX.appendChild(ig);
hX.appendChild(userPostFooter(ie));
}
if (hV.emojis && hV.emojis.length) {
const ih = document.createElement("div");
ih.className = "emojis";
ih.textContent = hV.emojis.join(" ");
hX.appendChild(ih);
}
hS.appendChild(makeSwipeable(hX, () => deleteEntry(hW), () => editEntry(hW)));
});
postList.appendChild(hS);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(ii) {
editArea.value = ii;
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
function editEntry(ij) {
const ik = loadEntries()[ij];
if (!ik)
return;
editIndex = ij;
const il = [ik.text || "", ...(ik.emojis || [])].filter(Boolean).join(" ");
currentPhoto = ik.photo || null;
currentVideo = ik.video || null;
currentVideoThumb = safeMedia(ik.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(ik.pdf) || null;
currentPdfName = ik.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(ik.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: ik.audioName || "", title: ik.audioTitle || "", artist: ik.audioArtist || "", album: ik.audioAlbum || "", year: ik.audioYear || "", duration: ik.audioDuration || 0, cover: safeMedia(ik.audioCover, "image") || null } : null;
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
openEditor(il);
}
function deleteEntry(im) {
const io = loadEntries();
const ip = io[im];
io.splice(im, 1);
const iq = () => { if (ip && ip.ls)
LainDB.del(ip.ls, "scripts").catch(() => { }); };
saveEntries(io, () => renderList(), iq);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const ir = messageBox.scrollHeight;
const is = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(ir, is) + "px";
messageBox.style.overflowY = ir > is ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iu = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iu;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iw) {
const ix = iw || new Date();
const iy = ix.toLocaleDateString("en-GB", { weekday: "short" });
const iz = ix.toLocaleDateString("en-GB", { month: "short" });
const iA = ix.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return iy + " " + ix.getDate() + ". " + iz + " " + ix.getFullYear() + " @ " + iA;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(iB) { return iB.charAt(0).toUpperCase() + iB.slice(1); }
function dateTextOnScreen(iC) {
if (isEnglish())
return now(iC);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(iC);
}
function timeOnScreen(iD) {
const iE = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(iD || "");
const iF = iE ? MONTHS_EN.indexOf(iE[2]) : -1;
if (!iE || iF < 0 || isEnglish())
return iD;
const iG = (+iE[4] % 12) + (iE[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+iE[3], iF, +iE[1], iG, +iE[5]));
}
function monthOnScreen(iH) {
if (isEnglish())
return MONTH_NAMES[iH];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, iH, 1)));
}
function dayOnScreen(iI, iJ, iK) {
if (isEnglish())
return iK + " " + MONTHS_EN[iJ - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(iI, iJ - 1, iK));
}
function shrinkPhoto(iL) {
return new Promise((iM, iN) => {
const iO = URL.createObjectURL(iL);
const iP = new Image();
iP.onload = () => {
const iQ = 900;
const iR = Math.min(1, iQ / Math.max(iP.width, iP.height));
const iS = document.createElement("canvas");
iS.width = Math.round(iP.width * iR);
iS.height = Math.round(iP.height * iR);
const iT = iS.getContext("2d");
iT.fillStyle = "#ffffff";
iT.fillRect(0, 0, iS.width, iS.height);
iT.drawImage(iP, 0, 0, iS.width, iS.height);
URL.revokeObjectURL(iO);
iM(iS.toDataURL("image/jpeg", 0.8));
};
iP.onerror = () => { URL.revokeObjectURL(iO); iN(); };
iP.src = iO;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const iU = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!iU && !searchOnlyEdited)
return;
const iV = loadEntries().map((iW, iX) => ({ e: iW, i: iX })).filter(({ e: iY }) => {
if (searchOnlyEdited && !iY.edited)
return false;
if (capsuleLocked(iY.text))
return false;
if (!iU)
return true;
const iZ = iY.pdf ? " open pdf " + (iY.pdfName || "") : "";
const i_ = iY.audio ? " " + [iY.audioTitle, iY.audioArtist, iY.audioAlbum].filter(Boolean).join(" ") : "";
const i$ = ((iY.time || "") + " " + visibleText(iY.text) + " " + (iY.emojis || []).join(" ") + iZ + i_).toLowerCase();
return i$.includes(iU);
});
if (iV.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
iV.forEach(({ e: ja, i: jb }) => {
const jc = document.createElement("div");
jc.className = "entry";
jc.appendChild(userPostHeader(Object.assign({}, ja, { text: visibleText(ja.text) })));
if (safeMedia(ja.photo, "image")) {
const jd = document.createElement("img");
jd.src = safeMedia(ja.photo, "image");
jd.alt = t("photoInPost");
jd.className = "postMedia";
jc.classList.add("hasMedia");
jc.appendChild(jd);
}
if (safeMedia(ja.video, "video")) {
const je = document.createElement("video");
je.src = videoSrc(safeMedia(ja.video, "video"));
je.controls = true;
je.preload = "metadata";
if (safeMedia(ja.videoThumb, "image"))
je.poster = safeMedia(ja.videoThumb, "image");
else
queuePoster(je, safeMedia(ja.video, "video"));
je.playsInline = true;
je.className = "postVideo postMedia";
jc.classList.add("hasMedia");
jc.appendChild(je);
}
const jf = pdfLinkFor(ja);
if (jf) {
jc.appendChild(pdfPreviewFor(ja));
jc.appendChild(jf);
}
const jg = audioCardFor(ja);
if (jg)
jc.appendChild(jg);
const jh = visibleText(ja.text);
if (jh) {
const ji = document.createElement("div");
ji.className = "text";
renderLainScript(ji, jh);
jc.appendChild(ji);
jc.appendChild(userPostFooter(jh));
}
if (ja.emojis && ja.emojis.length) {
const jj = document.createElement("div");
jj.className = "emojis";
jj.textContent = ja.emojis.join(" ");
jc.appendChild(jj);
}
searchList.appendChild(makeSwipeable(jc, () => { deleteEntry(jb); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jb); }));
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
const jk = localStorage.getItem(THEME_KEY);
return jk && Object.prototype.hasOwnProperty.call(THEME_LOOK, jk) ? jk : null;
}
catch {
return null;
}
}
function currentMode() {
const jl = document.documentElement.getAttribute("data-theme");
if (jl)
return jl;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jm) {
const jn = document.documentElement;
if (jm)
jn.setAttribute("data-theme", THEME_LOOK[jm]);
else
jn.removeAttribute("data-theme");
try {
if (jm)
localStorage.setItem(THEME_KEY, jm);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jo = currentMode();
themeBtn.innerHTML = jo === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jo === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jo === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jp) { }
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
navBtn.addEventListener("click", (jq) => {
jq.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jr) {
return jr.slice(4, 8) + jr.slice(2, 4) + jr.slice(0, 2) + jr.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(js, jt) {
const ju = (jv, jw) => jw.every((jx, jy) => js[jv + jy] === jx);
const jz = (jA, jB) => [...jB].every((jC, jD) => js[jA + jD] === jC.charCodeAt(0));
if (jt === "image/jpeg")
return ju(0, [0xff, 0xd8, 0xff]);
if (jt === "image/png")
return ju(0, [0x89, 0x50, 0x4e, 0x47]);
if (jt === "image/gif")
return jz(0, "GIF8");
if (jt === "image/webp")
return jz(0, "RIFF") && jz(8, "WEBP");
if (jt === "image/heic")
return jz(4, "ftyp");
if (jt === "application/pdf")
return jz(0, "%PDF");
if (jt === "video/webm")
return ju(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jt.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jE) => jz(4, jE));
return false;
}
function fileKind(jF) {
const jG = jF.name.includes(".") ? jF.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jG))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jG))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jH = MEDIA_MIME[jG];
if (!jH)
return null;
const jI = jH === "application/pdf" ? MAX_PDF_BYTES : jH.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jH, max: jI, text: false };
}
async function renameLsFiles(jJ) {
let jK = false;
for (const jL of jJ) {
if (typeof jL.ls === "string" && jL.ls.endsWith(".ls")) {
jL.ls = jL.ls.slice(0, -3) + ".lt";
jK = true;
}
}
for (const jM of ["scripts", "LainArchive"]) {
const jN = (await LainDB.keys(jM)).filter((jO) => jO.endsWith(".ls"));
for (const jP of jN) {
const jQ = await LainDB.get(jP, jM);
await LainDB.put(jP.slice(0, -3) + ".lt", jQ, jM);
}
if (jN.length)
jK = true;
}
if (jK)
await LainDB.put(POSTS_KEY, jJ, "posts");
for (const jR of ["scripts", "LainArchive"]) {
const jS = (await LainDB.keys(jR)).filter((jT) => jT.endsWith(".ls"));
for (const jU of jS)
await LainDB.del(jU, jR);
}
}
function makeZip(jV) {
const jW = new TextEncoder();
const jX = new Uint32Array(256);
for (let jY = 0; jY < 256; jY++) {
let jZ = jY;
for (let j_ = 0; j_ < 8; j_++)
jZ = jZ & 1 ? 0xEDB88320 ^ (jZ >>> 1) : jZ >>> 1;
jX[jY] = jZ >>> 0;
}
const j$ = (ka) => {
let kb = 0xFFFFFFFF;
for (let kc = 0; kc < ka.length; kc++)
kb = jX[(kb ^ ka[kc]) & 0xFF] ^ (kb >>> 8);
return (kb ^ 0xFFFFFFFF) >>> 0;
};
const kd = new Date();
const ke = (kd.getHours() << 11) | (kd.getMinutes() << 5) | (kd.getSeconds() >> 1);
const kf = ((kd.getFullYear() - 1980) << 9) | ((kd.getMonth() + 1) << 5) | kd.getDate();
const kg = [];
const kh = [];
let ki = 0;
for (const kj of jV) {
const kk = jW.encode(kj.name);
const kl = j$(kj.data);
const km = kj.data.length;
const kn = new DataView(new ArrayBuffer(30));
kn.setUint32(0, 0x04034b50, true);
kn.setUint16(4, 20, true);
kn.setUint16(6, 0x0800, true);
kn.setUint16(8, 0, true);
kn.setUint16(10, ke, true);
kn.setUint16(12, kf, true);
kn.setUint32(14, kl, true);
kn.setUint32(18, km, true);
kn.setUint32(22, km, true);
kn.setUint16(26, kk.length, true);
kn.setUint16(28, 0, true);
kg.push(new Uint8Array(kn.buffer), kk, kj.data);
const ko = new DataView(new ArrayBuffer(46));
ko.setUint32(0, 0x02014b50, true);
ko.setUint16(4, 20, true);
ko.setUint16(6, 20, true);
ko.setUint16(8, 0x0800, true);
ko.setUint16(10, 0, true);
ko.setUint16(12, ke, true);
ko.setUint16(14, kf, true);
ko.setUint32(16, kl, true);
ko.setUint32(20, km, true);
ko.setUint32(24, km, true);
ko.setUint16(28, kk.length, true);
ko.setUint16(30, 0, true);
ko.setUint16(32, 0, true);
ko.setUint16(34, 0, true);
ko.setUint16(36, 0, true);
ko.setUint32(38, 0, true);
ko.setUint32(42, ki, true);
kh.push(new Uint8Array(ko.buffer), kk);
ki += 30 + kk.length + km;
}
const kp = kh.reduce((kq, kr) => kq + kr.length, 0);
const ks = new DataView(new ArrayBuffer(22));
ks.setUint32(0, 0x06054b50, true);
ks.setUint16(8, jV.length, true);
ks.setUint16(10, jV.length, true);
ks.setUint32(12, kp, true);
ks.setUint32(16, ki, true);
return new Blob([...kg, ...kh, new Uint8Array(ks.buffer)], { type: "application/zip" });
}
async function bytesOf(kt) {
if (kt instanceof Blob)
return new Uint8Array(await kt.arrayBuffer());
return new Uint8Array(await (await fetch(kt)).arrayBuffer());
}
function extOf(ku, kv) {
const kw = mimeOf(ku);
if (!kw)
return kv;
const kx = kw.split("/")[1] || "bin";
return "." + kx.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const ky = [];
const kz = new TextEncoder();
const kA = loadEntries();
const kB = new Set(kA.map((kC) => kC.ls).filter(Boolean));
let kD = 0;
let kE = 0;
for (const kF of kA) {
kE += 1;
const kG = "post_" + String(kE).padStart(4, "0");
if (kF.text)
ky.push(["posts/" + (kF.ls || kG + ".lt"), kz.encode(await sealText(kF.text))]);
if (kF.photo && !safeMedia(kF.photo, "image"))
kD += 1;
else if (kF.photo)
ky.push(["posts/" + kG + "_picture" + extOf(kF.photo, ".jpg"), await bytesOf(kF.photo)]);
if (kF.video && !safeMedia(kF.video, "video"))
kD += 1;
else if (kF.video)
ky.push(["posts/" + kG + "_video" + extOf(kF.video, ".mp4"), await bytesOf(kF.video)]);
if (kF.audio && !safeMedia(kF.audio, "audio"))
kD += 1;
else if (kF.audio)
ky.push(["posts/" + kG + "_sound" + extOf(kF.audio, ".mp3"), await bytesOf(kF.audio)]);
if (kF.pdf && !safePdf(kF.pdf))
kD += 1;
else if (kF.pdf)
ky.push(["posts/" + kG + "_pdf.pdf", await bytesOf(kF.pdf)]);
}
for (const kH of ["scripts", "LainArchive", "lm"]) {
let kI = [];
try {
kI = await LainDB.all(kH);
}
catch {
kI = [];
}
for (const [kJ, kK] of kI) {
if (kH === "scripts" && kB.has(kJ))
continue;
const kL = typeof kK === "string" ? kz.encode(kK) : await bytesOf(kK.data);
ky.push(["ScriptFiles/" + kH + "/" + kJ, kL]);
}
}
return { files: ky, missing: kD };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kM) {
if (kM.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kM.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(kN, kO, kP, kQ) {
const kR = await crypto.subtle.importKey("raw", new TextEncoder().encode(kN), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: kO, iterations: kP, hash: "SHA-256" }, kR, { name: "AES-GCM", length: 256 }, false, [kQ]);
}
async function encryptBackup(kS, kT) {
const kU = new Uint8Array(BACKUP_HEADER);
kU.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(kU.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(kU.subarray(12, 28));
crypto.getRandomValues(kU.subarray(28, 40));
const kV = await deriveBackupKey(kT, kU.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const kW = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: kU.subarray(28, 40), additionalData: kU, tagLength: 128 }, kV, kS));
const kX = new Uint8Array(BACKUP_HEADER + kW.length);
kX.set(kU, 0);
kX.set(kW, BACKUP_HEADER);
return kX;
}
async function decryptBackup(kY, kZ) {
if (!isEncryptedBackup(kY))
throw new Error(t("notEncryptedBackup"));
const k_ = new DataView(kY.buffer, kY.byteOffset, kY.byteLength);
const k$ = k_.getUint32(8, false);
if (k$ < BACKUP_MIN_ITERATIONS || k$ > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const la = kY.subarray(0, BACKUP_HEADER);
const lb = await deriveBackupKey(kZ, kY.subarray(12, 28), k$, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: kY.subarray(28, 40), additionalData: la, tagLength: 128 }, lb, kY.subarray(BACKUP_HEADER)));
}
catch {
const lc = new Error(t("wrongPassword"));
lc.wrongPassword = true;
throw lc;
}
}
function askDialog(ld) {
const le = document.getElementById("dialogWrap");
const lf = document.getElementById("dialogCheck");
const lg = document.getElementById("dialogCheckRow");
const lh = document.getElementById("dialogPass");
const li = document.getElementById("dialogPass2");
const lj = document.getElementById("dialogPassWrap");
const lk = document.getElementById("dialogPass2Wrap");
const ll = [[document.getElementById("dialogEye"), lh], [document.getElementById("dialogEye2"), li]];
const ln = document.getElementById("dialogNote");
const lo = document.getElementById("dialogError");
const lp = document.getElementById("dialogOk");
const lq = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = ld.title;
document.getElementById("dialogText").textContent = ld.text;
document.getElementById("dialogCheckLabel").textContent = ld.checkLabel || "";
lg.hidden = !ld.checkLabel;
lf.checked = !!ld.checkDefault;
lp.textContent = ld.okLabel;
lq.textContent = t("cancel");
const lr = () => (ld.checkLabel ? lf.checked : true);
const lt = () => {
const lu = lr();
lh.disabled = !lu;
li.disabled = !lu;
lj.hidden = !lu;
lk.hidden = !lu || !ld.passTwice;
if (!lu) {
lh.value = "";
li.value = "";
}
ln.textContent = ld.checkLabel ? (lu ? ld.noteOn : ld.noteOff) : "";
lo.textContent = "";
};
const lv = () => ll.forEach(([lw, lx]) => { lx.type = "password"; lw.setAttribute("aria-pressed", "false"); lw.setAttribute("aria-label", lw === ll[0][0] ? t("showPassword") : t("showRepeated")); });
lv();
lt();
lo.textContent = ld.error || "";
return new Promise((ly) => {
const lz = () => lt();
const lA = (lB) => {
const [lC, lD] = ll.find(([lE]) => lE === lB.currentTarget);
const lF = lD.type === "password";
lD.type = lF ? "text" : "password";
lC.setAttribute("aria-pressed", lF ? "true" : "false");
lC.setAttribute("aria-label", (lC === ll[0][0] ? t(lF ? "hidePassword" : "showPassword") : t(lF ? "hideRepeated" : "showRepeated")));
};
const lG = () => {
if (!lr())
return lK({ password: "", encrypt: false });
if (lh.value.length < ld.minLength) {
lo.textContent = ld.tooShort;
return;
}
if (ld.passTwice && lh.value !== li.value) {
lo.textContent = t("passwordsDoNotMatch");
return;
}
lK({ password: lh.value, encrypt: true });
};
const lH = () => lK(null);
const lI = (lJ) => {
if (lJ.key === "Escape")
lH();
else if (lJ.key === "Enter" && lJ.target.tagName === "INPUT")
lG();
};
const lK = (lL) => {
le.hidden = true;
ll.forEach(([lM]) => lM.removeEventListener("click", lA));
lf.removeEventListener("change", lz);
lp.removeEventListener("click", lG);
lq.removeEventListener("click", lH);
le.removeEventListener("keydown", lI);
lh.value = "";
li.value = "";
lv();
ly(lL);
};
ll.forEach(([lN]) => lN.addEventListener("click", lA));
lf.addEventListener("change", lz);
lp.addEventListener("click", lG);
lq.addEventListener("click", lH);
le.addEventListener("keydown", lI);
le.hidden = false;
(lr() && !lj.hidden ? lh : lp).focus();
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
const lO = await askDialog(BACKUP_DIALOG);
if (!lO)
return;
try {
const { files: lP, missing: lQ } = await backupFiles();
if (lP.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (lQ)
alert(t(lQ === 1 ? "missingOne" : "missingMany").replace("{n}", lQ));
const lR = new Date();
const lS = (lT) => String(lT).padStart(2, "0");
const lU = lS(lR.getDate()) + lS(lR.getMonth() + 1) + lR.getFullYear() + lS(lR.getHours()) + lS(lR.getMinutes()) + lS(lR.getSeconds());
const lV = makeZip(lP.map(([lW, lX]) => ({ name: lW, data: lX })));
let lY;
if (lO.encrypt) {
const lZ = await encryptBackup(new Uint8Array(await lV.arrayBuffer()), lO.password);
lY = new File([lZ], "lainBackup_" + lU + ".enc", { type: "application/octet-stream" });
}
else {
lY = new File([lV], "lainBackup_" + lU + ".zip", { type: "application/zip" });
}
await shareOrDownload(lY);
}
catch (l_) {
alert(t("backupFailed") + (l_ && l_.message ? l_.message : l_));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(l$) {
const ma = new DataView(l$.buffer, l$.byteOffset, l$.byteLength);
const mb = 1024 * 1024 * 1024;
let mc = mb;
let md = -1;
for (let me = l$.length - 22; me >= Math.max(0, l$.length - 22 - 65557); me--) {
if (ma.getUint32(me, true) === 0x06054b50) {
md = me;
break;
}
}
if (md < 0)
throw new Error(t("notBackupZip"));
const mf = ma.getUint16(md + 10, true);
let mg = ma.getUint32(md + 16, true);
const mh = new TextDecoder();
const mi = new Map();
for (let mj = 0; mj < mf; mj++) {
if (ma.getUint32(mg, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mk = ma.getUint16(mg + 10, true);
const ml = ma.getUint32(mg + 20, true);
const mm = ma.getUint32(mg + 24, true);
if (mm > mc)
throw new Error(t("backupTooLarge"));
const mn = ma.getUint16(mg + 28, true);
const mo = ma.getUint16(mg + 30, true);
const mp = ma.getUint16(mg + 32, true);
const mq = ma.getUint32(mg + 42, true);
const mr = mh.decode(l$.subarray(mg + 46, mg + 46 + mn));
mg += 46 + mn + mo + mp;
if (ma.getUint32(mq, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mt = mq + 30 + ma.getUint16(mq + 26, true) + ma.getUint16(mq + 28, true);
const mu = l$.subarray(mt, mt + ml);
if (mk === 0) {
mc -= mu.length;
mi.set(mr, mu);
}
else if (mk === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mv = new Blob([mu]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mw = [];
let mx = 0;
for (;;) {
const { done: my, value: mz } = await mv.read();
if (my)
break;
mx += mz.length;
if (mx > mm || mx > mc)
throw new Error(t("zipDamagedLarge"));
mw.push(mz);
}
mc -= mx;
const mA = new Uint8Array(mx);
let mB = 0;
for (const mC of mw) {
mA.set(mC, mB);
mB += mC.length;
}
mi.set(mr, mA);
}
else
throw new Error(t("compressionUnsupported"));
}
return mi;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mD) {
const mE = mD.slice(mD.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mE] || "application/octet-stream";
}
function bytesToDataUrl(mF, mG) {
return new Promise((mH, mI) => {
const mJ = new FileReader();
mJ.onload = () => mH(mJ.result);
mJ.onerror = () => mI(mJ.error);
mJ.readAsDataURL(new Blob([mF], { type: mG }));
});
}
async function restoreBackup(mK) {
try {
let mL = new Uint8Array(await mK.arrayBuffer());
if (isEncryptedBackup(mL)) {
const mM = new DataView(mL.buffer, mL.byteOffset, mL.byteLength).getUint32(8, false);
if (mM < BACKUP_MIN_ITERATIONS || mM > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let mN = "";
for (;;) {
const mO = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: mN });
if (!mO)
return;
try {
mL = await decryptBackup(mL, mO.password);
break;
}
catch (mP) {
if (!mP.wrongPassword)
throw mP;
mN = mP.message;
}
}
}
const mQ = await readZip(mL);
const mR = loadEntries();
const mS = new Set(mR.map((mT) => mT.ls).filter(Boolean));
const mU = new TextDecoder();
const mV = [];
const mW = [];
const mX = new Map();
const mY = [];
let mZ = 0;
const m_ = (m$) => {
if (!mX.has(m$))
mX.set(m$, { id: m$, text: "", media: {} });
return mX.get(m$);
};
for (const [na, nb] of mQ) {
let nc;
if (na.includes("..") || na.startsWith("/")) {
mZ += 1;
continue;
}
if ((nc = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(na))) {
const nd = na.slice(6);
if (mS.has(nd))
continue;
const ne = nc[1], nf = nc[2];
const ng = new Date(+ne.slice(4), +ne.slice(2, 4) - 1, +ne.slice(0, 2), +nf.slice(0, 2), +nf.slice(2, 4), +nf.slice(4, 6));
const nh = mU.decode(nb);
mV.push([nd, nh]);
mW.push({ time: now(ng), text: await openText(nh), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nd });
}
else if ((nc = /^posts\/(post_\d{4})\.lt$/.exec(na))) {
m_(nc[1]).text = mU.decode(nb);
}
else if ((nc = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(na))) {
m_(nc[1]).media[nc[2]] = { bytes: nb, name: na.slice(na.lastIndexOf("/") + 1) };
}
else if ((nc = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(na))) {
mY.push([nc[2], nc[1], nb]);
}
else {
mZ += 1;
}
}
const ni = [];
for (const nj of [...mX.keys()].sort()) {
const nk = mX.get(nj);
const nm = { time: now(), text: await openText(nk.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nn = nk.media;
if (nn.picture)
nm.photo = await bytesToDataUrl(nn.picture.bytes, backupMime(nn.picture.name));
if (nn.video)
nm.video = await bytesToDataUrl(nn.video.bytes, backupMime(nn.video.name));
if (nn.sound) {
nm.audio = await bytesToDataUrl(nn.sound.bytes, backupMime(nn.sound.name));
nm.audioName = nn.sound.name;
}
if (nn.pdf) {
nm.pdf = await bytesToDataUrl(nn.pdf.bytes, "application/pdf");
nm.pdfName = "PDF from backup";
}
ni.push(nm);
}
let no = 0;
for (const [np, nq] of mV) {
await LainDB.put(np, nq, "scripts");
no += 1;
}
for (const [nr, ns, nt] of mY) {
const nu = await LainDB.get(nr, ns).catch(() => undefined);
if (nu !== undefined)
continue;
if (ns === "lm")
await LainDB.put(nr, { mime: backupMime(nr), data: new Blob([nt], { type: backupMime(nr) }) }, "lm");
else
await LainDB.put(nr, mU.decode(nt), ns);
no += 1;
}
const nv = [...mW, ...ni];
if (nv.length > 0) {
if (!saveEntries(mR.concat(nv), () => renderList()))
return;
renderList();
}
const nw = [];
nw.push(t(nv.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nv.length));
nw.push(t(no === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", no));
if (mZ)
nw.push(t(mZ === 1 ? "skippedOne" : "skippedMany").replace("{n}", mZ));
alert(nw.join(", ") + ".");
}
catch (nx) {
alert(t("restoreFailed") + (nx && nx.message ? nx.message : nx));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const ny = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (ny)
restoreBackup(ny);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nz, nA) {
return { mime: mimeOf(nz) || nA, data: nz };
}
const lmAddresses = new Map();
function lmAddress(nB, nC) {
if (!lmAddresses.has(nB)) {
const nD = URL.createObjectURL(nC);
lmAddresses.set(nB, nD);
mediaInfo.set(nD, { key: nB, mime: nC.type, blob: nC });
}
return lmAddresses.get(nB);
}
function codeBlocksOf(nE) {
const nF = String(nE || "").split("\n");
const nG = [];
for (let nH = 0; nH < nF.length; nH++) {
if (nF[nH].trim() !== "{{")
continue;
const nI = nF.findIndex((nJ, nK) => nK > nH && nJ.trim() === "}}");
if (nI > nH) {
nG.push(nF.slice(nH + 1, nI).join("\n"));
nH = nI;
}
}
return nG;
}
async function groupRows(nL) {
const nM = SCRIPT_GROUPS[nL];
let nN = [];
try {
nN = await LainDB.all(nM.store);
}
catch {
nN = [];
}
if (nM.ending)
nN = nN.filter(([nO]) => nO.endsWith(nM.ending));
const nP = new Set(loadEntries().filter((nQ) => nQ.ls && capsuleLocked(nQ.text)).map((nR) => nR.ls));
nN = nN.filter(([nS]) => !nP.has(nS));
nN = await Promise.all(nN.map(async ([nT, nU]) => [nT, typeof nU === "string" ? await openText(nU) : nU]));
nN = nN.map(([nV, nW]) => [nV, nW && nW.data instanceof Blob ? { mime: nW.mime, data: lmAddress(nV, nW.data) } : nW]);
nN.sort((nX, nY) => (lsSortKey(nX[0]) < lsSortKey(nY[0]) ? 1 : -1));
if (nL !== "media" && nL !== "codes")
return nN;
const nZ = [];
for (const n_ of loadEntries().reverse()) {
if (capsuleLocked(n_.text))
continue;
const n$ = n_.time || "";
if (nL === "codes") {
codeBlocksOf(n_.text).forEach((oa) => nZ.push(["Code in post " + n$ + ".lc", oa]));
continue;
}
if (safeMedia(n_.photo, "image"))
nZ.push(["Picture in post " + n$, mediaValue(n_.photo, "image/jpeg")]);
if (safeMedia(n_.video, "video"))
nZ.push(["Video in post " + n$, Object.assign(mediaValue(n_.video, "video/mp4"), { thumb: n_.videoThumb || null })]);
if (safePdf(n_.pdf))
nZ.push(["PDF in post " + n$, mediaValue(n_.pdf, "application/pdf")]);
if (safeMedia(n_.audio, "audio"))
nZ.push(["Music in post " + n$, Object.assign(mediaValue(n_.audio, "audio/mpeg"), { thumb: n_.audioCover || null })]);
}
return [...nZ, ...nN];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((ob, oc) => {
ob.forEach((od) => {
if (!od.isIntersecting)
return;
oc.unobserve(od.target);
od.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(oe, of) {
return new Promise((og, oh) => {
const oi = new Image();
oi.onload = () => {
const oj = Math.min(1, of / Math.max(oi.width, oi.height));
const ol = document.createElement("canvas");
ol.width = Math.max(1, Math.round(oi.width * oj));
ol.height = Math.max(1, Math.round(oi.height * oj));
ol.getContext("2d").drawImage(oi, 0, 0, ol.width, ol.height);
og(ol.toDataURL("image/jpeg", 0.8));
};
oi.onerror = () => oh(new Error("no picture"));
oi.src = oe;
});
}
function thumbOf(om) {
if (!thumbCache.has(om.data)) {
const oo = String(om.mime || "");
let op;
if (oo.startsWith("image/"))
op = Promise.resolve(om.data);
else if (oo.startsWith("video/"))
op = om.thumb ? Promise.resolve(om.thumb) : posterFor(om.data).catch(() => videoPlaceholder());
else if (oo.startsWith("audio/"))
op = om.thumb ? Promise.resolve(om.thumb) : audioPlaceholder();
else
op = lainPdfCache.has(om.data) ? Promise.resolve(lainPdfCache.get(om.data)) : renderFirstPage(om.data).then((oq) => { lainPdfCache.set(om.data, oq); return oq; });
const or = op.then((os) => scaleTo(os, 120));
or.catch(() => thumbCache.delete(om.data));
thumbCache.set(om.data, or);
}
return thumbCache.get(om.data);
}
function makeThumb(ot) {
const ou = document.createElement("div");
ou.className = "scriptThumb";
ou.setAttribute("aria-hidden", "true");
const ov = String(ot.mime || "").startsWith("video/") ? t("kindVideo") : String(ot.mime || "").startsWith("image/") ? t("kindPicture") : String(ot.mime || "").startsWith("audio/") ? t("music") : "PDF";
ou.__run = () => {
thumbOf(ot).then((ow) => {
const ox = document.createElement("img");
ox.alt = "";
ox.src = ow;
ou.replaceChildren(ox);
}).catch(() => { ou.textContent = ov; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(ou);
else
ou.__run();
return ou;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(oy) {
let oz = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(oy);
if (oz)
return { d: +oz[1], m: +oz[2], y: +oz[3] };
oz = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(oy);
if (oz)
return { d: +oz[1], m: MONTHS.indexOf(oz[2]) + 1, y: +oz[3] };
return null;
}
function previewOf(oA, oB) {
if (typeof oB === "object") {
const oC = String(oB.mime || "");
return oC.startsWith("video/") ? t("kindVideo") : oC.startsWith("image/") ? t("kindPicture") : oC.startsWith("audio/") ? t("music") : "PDF";
}
const oD = String(oB).split("\n").map((oE) => oE.trim()).filter((oF) => oF && oF !== "{{" && oF !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oG = oD || "(empty)";
return oA.endsWith(".lc") ? t("codeColon") + oG : oG;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oH of Object.keys(SCRIPT_GROUPS)) {
const oI = (await groupRows(oH)).length;
const oJ = document.createElement("button");
oJ.type = "button";
oJ.className = "scriptGroup";
oJ.textContent = SCRIPT_GROUPS[oH].title + " (" + oI + ")";
oJ.addEventListener("click", () => { scriptsGroup = oH; fillScripts(); });
scriptsList.appendChild(oJ);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oK = await groupRows(scriptsGroup);
if (oK.length === 0) {
const oL = document.createElement("div");
oL.className = "scriptsEmpty";
oL.textContent = t("noFilesHere");
scriptsList.appendChild(oL);
}
let oM = null;
let oN = null;
for (const [oO, oP] of oK) {
const oQ = dayOf(oO);
if (oQ) {
if (oQ.y !== oM) {
const oR = document.createElement("div");
oR.className = "yearMark";
oR.textContent = String(oQ.y);
scriptsList.appendChild(oR);
oM = oQ.y;
oN = null;
}
const oS = oQ.y * 10000 + oQ.m * 100 + oQ.d;
if (oS !== oN) {
const oT = document.createElement("div");
oT.className = "dayMark";
oT.textContent = dayOnScreen(oQ.y, oQ.m, oQ.d);
scriptsList.appendChild(oT);
oN = oS;
}
}
const oU = typeof oP === "object";
const oV = document.createElement("div");
oV.className = oU ? "scriptRow mediaRow" : "scriptRow";
const oW = document.createElement("div");
oW.className = "scriptMain";
oW.addEventListener("click", () => {
if (oU)
openMediaFile(oO, oP);
else
openScriptFile(oO, oP);
});
const oX = document.createElement("div");
oX.className = "scriptPreview";
oX.textContent = previewOf(oO, oP);
const oY = document.createElement("span");
oY.className = "scriptName";
oY.textContent = oO;
oW.append(oX, oY);
const oZ = document.createElement("span");
oZ.className = "md-codeTools";
const o_ = document.createElement("button");
o_.type = "button";
o_.setAttribute("aria-label", t("downloadWord") + oO);
o_.innerHTML = CODE_ICON_DOWNLOAD;
o_.addEventListener("click", async () => {
if (oU) {
const o$ = await (await fetch(oP.data)).blob();
shareOrDownload(new File([o$], oO, { type: oP.mime }));
}
else {
shareOrDownload(new File([oP], oO, { type: "text/plain" }));
}
});
oZ.appendChild(o_);
if (oU)
oV.append(makeThumb(oP));
oV.append(oW, oZ);
scriptsList.appendChild(oV);
}
}
function openScriptFile(pa, pb) {
const pc = document.createElement("div");
pc.className = "text";
const pd = document.createElement("div");
pd.className = "scriptFileTitle";
pd.textContent = pa;
pc.appendChild(pd);
if (pa.endsWith(".lc")) {
const pe = document.createElement("code");
pe.textContent = String(pb);
const pf = document.createElement("pre");
pf.className = "md-code language-arm";
pf.appendChild(pe);
pc.appendChild(codeBox(pf, pe));
}
else {
renderLainScript(pc, String(pb));
}
openFullPanel(pc);
}
function openMediaFile(pg, ph) {
const pi = document.createElement("div");
pi.className = "text";
const pj = document.createElement("div");
pj.className = "scriptFileTitle";
pj.textContent = pg;
pi.appendChild(pj);
if (ph.mime.startsWith("video/")) {
const pk = document.createElement("video");
pk.className = "codeFullMedia";
pk.controls = true;
pk.playsInline = true;
pk.src = videoSrc(ph.data);
pi.appendChild(pk);
}
else if (ph.mime.startsWith("image/")) {
const pl = document.createElement("img");
pl.className = "codeFullMedia";
pl.alt = pg;
pl.src = ph.data;
pi.appendChild(pl);
}
else if (ph.mime.startsWith("audio/")) {
const pm = document.createElement("audio");
pm.controls = true;
pm.src = videoSrc(ph.data);
pi.appendChild(pm);
}
else if (ph.mime === "application/pdf") {
const pn = document.createElement("iframe");
pn.className = "scriptPdf";
pn.title = pg;
pn.src = ph.data;
pi.appendChild(pn);
}
else {
const po = document.createElement("p");
po.textContent = t("fileNotShown");
pi.appendChild(po);
}
openFullPanel(pi);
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
const pp = txtInput.files[0];
txtInput.value = "";
if (!pp)
return;
scriptsMsg.textContent = "";
const pq = fileKind(pp);
if (!pq) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pp.size > pq.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pq.max / (1024 * 1024) * 10) / 10);
return;
}
if (pq.text) {
const pr = new Uint8Array(await pp.slice(0, 8192).arrayBuffer());
if (pr.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pp.slice(0, 16).arrayBuffer()), pq.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pq.mime);
return;
}
try {
const ps = lsNameNow(pq.ext);
if (pq.ext === ".lm") {
await LainDB.put(ps, { mime: pq.mime, data: new Blob([pp], { type: pq.mime }) }, "lm");
}
else {
await LainDB.put(ps, await pp.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pu) => {
pu.stopPropagation();
const pv = plusMenu.hidden;
plusMenu.hidden = !pv;
plusBtn.setAttribute("aria-expanded", String(pv));
closeSettings();
});
plusMenu.addEventListener("click", (pw) => {
if (pw.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (px) => {
if (!plusMenu.contains(px.target) && px.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const py = document.getElementById("capsuleWrap");
const pz = document.getElementById("capsuleDate");
const pA = document.getElementById("capsuleTime");
const pB = document.getElementById("capsuleError");
const pC = document.getElementById("capsuleOk");
const pD = document.getElementById("capsuleRemove");
const pE = document.getElementById("capsuleCancel");
const pF = capsuleOf(messageBox.value);
pz.value = (pF ? pF.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pA.value = pF && pF.hasTime ? pF.opens.toTimeString().slice(0, 5) : "00:00";
pD.hidden = !pF;
pB.textContent = "";
const pG = () => {
py.hidden = true;
pC.removeEventListener("click", pH);
pD.removeEventListener("click", pK);
pE.removeEventListener("click", pG);
};
const pH = () => {
const pI = visibleText(messageBox.value);
if (!pI.trim()) {
pB.textContent = t("writeThenTime");
return;
}
const pJ = new Date(pz.value + "T" + (pA.value || "00:00"));
if (!pz.value || isNaN(pJ.getTime())) {
pB.textContent = t("chooseDate");
return;
}
if (pJ.getTime() <= Date.now()) {
pB.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pz.value + (pA.value ? " " + pA.value : "") + "]\n" + pI;
messageBox.dispatchEvent(new Event("input"));
pG();
};
const pK = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pG();
};
pC.addEventListener("click", pH);
pD.addEventListener("click", pK);
pE.addEventListener("click", pG);
py.hidden = false;
pz.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pL) {
const pM = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pL || "");
if (!pM)
return null;
const pN = MONTH_NAMES.findIndex((pO) => pO.slice(0, 3) === pM[2].slice(0, 3));
return pN < 0 ? null : { year: +pM[3], month: pN };
}
function bookEl(pP, pQ, pR) {
const pS = document.createElement(pP);
if (pQ)
pS.className = pQ;
if (pR !== undefined)
pS.textContent = pR;
return pS;
}
async function printMonthlyBook(pT) {
const [pU, pV] = pT.split("-").map(Number);
const pW = loadEntries().filter((pX) => {
const pY = monthOfTime(pX.time);
return pY && pY.year === pU && pY.month === pV - 1 && !capsuleLocked(pX.text);
});
const pZ = document.getElementById("bookError");
if (!pW.length) {
pZ.textContent = t("noPostsIn").replace("{m}", monthOnScreen(pV - 1)).replace("{y}", pU);
return false;
}
const p_ = document.getElementById("bookView");
p_.textContent = "";
const p$ = bookEl("div", "bookCover");
p$.appendChild(bookEl("h1", "", "Wired"));
p$.appendChild(bookEl("h2", "", monthOnScreen(pV - 1) + " " + pU));
p$.appendChild(bookEl("p", "", pW.length + (pW.length === 1 ? t("postOne") : t("postMany"))));
p_.appendChild(p$);
const qa = [];
for (const qb of pW) {
const qc = bookEl("div", "bookPost");
qc.appendChild(bookEl("div", "bookDate", timeOnScreen(qb.time)));
const qd = visibleText(qb.text);
if (qd)
qc.appendChild(bookEl("div", "bookText", qd));
const qe = safeMedia(qb.photo, "image");
if (qe) {
const qf = document.createElement("img");
qf.src = qe;
qf.alt = t("photoFromPost");
qa.push(qf);
qc.appendChild(qf);
}
const qg = [];
if (safeMedia(qb.video, "video"))
qg.push(t("videoNotPrinted"));
if (safeMedia(qb.audio, "audio"))
qg.push(t("musicNotPrinted"));
if (safePdf(qb.pdf))
qg.push(t("pdfNotPrinted"));
if (qg.length)
qc.appendChild(bookEl("div", "bookNote", qg.join(" \u00B7 ")));
p_.appendChild(qc);
}
await Promise.all(qa.map((qh) => (qh.decode ? qh.decode().catch(() => { }) : Promise.resolve())));
const qi = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
p_.textContent = "";
window.removeEventListener("afterprint", qi);
};
window.addEventListener("afterprint", qi);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qj = document.getElementById("bookWrap");
const qk = document.getElementById("bookMonth");
const ql = document.getElementById("bookError");
const qm = document.getElementById("bookOk");
const qn = document.getElementById("bookCancel");
const qo = new Date();
qk.value = qo.getFullYear() + "-" + String(qo.getMonth() + 1).padStart(2, "0");
ql.textContent = "";
qj.hidden = false;
const qp = () => {
qj.hidden = true;
qm.removeEventListener("click", qq);
qn.removeEventListener("click", qp);
};
const qq = async () => {
if (!qk.value) {
ql.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qk.value))
qp();
};
qm.addEventListener("click", qq);
qn.addEventListener("click", qp);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TRANSFER_HEADER = "WIRED2";
const TRANSFER_INTERVAL_MS = 700;
function durationText(qs) {
const qt = Math.max(0, Math.round(qs));
if (qt < 60)
return t("lessThanMinute");
const qu = Math.floor(qt / 3600);
const qv = Math.round((qt % 3600) / 60);
const qw = (qx, qy, qz) => (qx === 1 ? t(qy) : t(qz)).replace("{n}", qx);
if (qu === 0)
return qw(qv, "aboutMinuteOne", "aboutMinuteMany");
const qA = qv === 60 ? [qu + 1, 0] : [qu, qv];
return qw(qA[0], "aboutHourOne", "aboutHourMany") + (qA[1] ? " " + qw(qA[1], "minuteOne", "minuteMany") : "");
}
async function transferCodes(qB) {
const { files: qC } = await backupFiles();
const qD = makeZip(qC.map(([qE, qF]) => ({ name: qE, data: qF })));
const qG = await encryptBackup(new Uint8Array(await qD.arrayBuffer()), qB);
const qH = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qI) => "0123456789abcdefghijklmnopqrstuvwxyz"[qI % 36]).join("");
const qJ = Math.max(1, Math.ceil(qG.length / TRANSFER_CHUNK));
const qK = [];
for (let qL = 0; qL < qJ; qL++) {
const qM = new TextEncoder().encode(TRANSFER_HEADER + "|" + qH + "|" + (qL + 1) + "|" + qJ + "|");
const qN = qG.subarray(qL * TRANSFER_CHUNK, (qL + 1) * TRANSFER_CHUNK);
const qO = new Uint8Array(qM.length + qN.length);
qO.set(qM, 0);
qO.set(qN, qM.length);
qK.push(qO);
}
return qK;
}
function codeImage(qP) {
let qQ = "";
for (const qR of qP)
qQ += String.fromCharCode(qR);
const qS = qrcode(0, "L");
qS.addData(qQ, "Byte");
qS.make();
return qS.createDataURL(6, 4);
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js"].map((qT) => new Promise((qU, qV) => {
const qW = document.createElement("script");
qW.src = qT;
qW.onload = qU;
qW.onerror = () => qV(new Error("Could not load " + qT));
document.head.appendChild(qW);
}))).catch((qX) => { qrLibsReady = null; throw qX; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const qY = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!qY)
return;
let qZ;
try {
await loadQrLibs();
qZ = await transferCodes(qY.password);
}
catch (q_) {
alert(t("couldNotMakeCodes") + (q_ && q_.message ? q_.message : q_));
return;
}
const q$ = durationText(qZ.length * TRANSFER_INTERVAL_MS / 1000);
document.getElementById("transferEstimate").textContent = t(qZ.length === 1 ? "wholeOne" : "wholeText").replace("{t}", q$).replace("{n}", qZ.length);
if (qZ.length > 400 && !confirm(t("confirmTransfer").replace("{n}", qZ.length).replace("{t}", q$)))
return;
const ra = document.getElementById("transferView");
const rb = document.getElementById("transferImg");
const rc = document.getElementById("transferCount");
const rd = document.getElementById("transferPlay");
let rf = 0;
let rg = null;
const rh = (ri) => {
rf = (ri + qZ.length) % qZ.length;
rb.src = codeImage(qZ[rf]);
const rj = durationText((qZ.length - rf - 1) * TRANSFER_INTERVAL_MS / 1000);
rc.textContent = t("codeCount").replace("{i}", rf + 1).replace("{n}", qZ.length) + (rf + 1 < qZ.length ? " \u00B7 " + t("leftText").replace("{t}", rj) : "");
};
const rk = () => { rg = setInterval(() => rh(rf + 1), TRANSFER_INTERVAL_MS); rd.textContent = t("pause"); };
const rl = () => { clearInterval(rg); rg = null; rd.textContent = t("play"); };
const rm = () => { rl(); ra.hidden = true; rb.removeAttribute("src"); };
document.getElementById("transferPrev").onclick = () => { rh(rf - 1); };
document.getElementById("transferNext").onclick = () => { rh(rf + 1); };
rd.onclick = () => (rg ? rl() : rk());
document.getElementById("transferClose").onclick = rm;
ra.hidden = false;
rh(0);
rk();
}
async function openReceiveDevice() {
closeSettings();
const rn = document.getElementById("receiveView");
const ro = document.getElementById("receiveVideo");
const rp = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (rq) {
alert(t("cannotUseCamera"));
return;
}
let rr;
try {
rr = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const rs = document.createElement("canvas");
const rt = rs.getContext("2d", { willReadFrequently: true });
const ru = new Map();
let rv = 0;
let rw = null;
let rx = 0;
let ry = true;
const rz = () => {
ry = false;
rr.getTracks().forEach((rA) => rA.stop());
ro.srcObject = null;
rn.hidden = true;
};
document.getElementById("receiveClose").onclick = rz;
const rB = async () => {
rz();
let rC;
try {
const rD = [...ru.keys()].sort((rE, rF) => rE - rF).map((rG) => ru.get(rG));
rC = new Uint8Array(rD.reduce((rH, rI) => rH + rI.length, 0));
let rJ = 0;
for (const rK of rD) {
rC.set(rK, rJ);
rJ += rK.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([rC], "transfer.enc", { type: "application/octet-stream" }));
};
const rL = (rM) => {
const rN = Uint8Array.from(rM);
const rO = [];
for (let rP = 0; rP < rN.length && rO.length < 4; rP++)
if (rN[rP] === 124)
rO.push(rP);
if (rO.length < 4)
return;
const rQ = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|$/.exec(new TextDecoder().decode(rN.subarray(0, rO[3] + 1)));
if (!rQ)
return;
const rR = +rQ[2];
const rS = +rQ[3];
if (rw === null) {
rw = rQ[1];
rx = rS;
}
else if (rQ[1] !== rw) {
rp.textContent = t("anotherSet");
return;
}
if (rS !== rx || rR < 1 || rR > rx)
return;
if (ru.has(rR))
return;
ru.set(rR, Uint8Array.from(rN.subarray(rO[3] + 1)));
if (ru.size === 1)
rv = Date.now();
const rT = (Date.now() - rv) / 1000;
const rU = ru.size >= 3 && ru.size < rx ? " " + t("aboutLeft").replace("{t}", durationText((rx - ru.size) * rT / ru.size)) : "";
rp.textContent = t("receivedText").replace("{k}", ru.size).replace("{n}", rx) + rU;
if (ru.size === rx)
rB();
};
rn.hidden = false;
rp.textContent = t("lookingForCodes");
ro.srcObject = rr;
try {
await ro.play();
}
catch { }
const rV = () => {
if (!ry)
return;
if (ro.readyState >= 2 && ro.videoWidth) {
const rW = Math.min(1, 640 / ro.videoWidth);
rs.width = Math.round(ro.videoWidth * rW);
rs.height = Math.round(ro.videoHeight * rW);
rt.drawImage(ro, 0, 0, rs.width, rs.height);
const rX = rt.getImageData(0, 0, rs.width, rs.height);
const rY = jsQR(rX.data, rX.width, rX.height);
if (rY && rY.binaryData)
rL(rY.binaryData);
}
setTimeout(rV, 250);
};
rV();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (rZ) => {
if (rZ.target.closest(".langRow"))
return;
if (rZ.target.closest("a[download]"))
return;
if (rZ.target.closest("a[href$='.html']"))
return;
if (rZ.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const r_ = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!r_)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(r_);
});
fileInput.addEventListener("change", async () => {
const r$ = fileInput.files && fileInput.files[0];
if (!r$)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (r$.type === "application/pdf") {
if (r$.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(r$);
currentPdfName = r$.name;
previewPdfName.textContent = r$.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(r$)) {
await attachSound(r$);
return;
}
if (r$.type.startsWith("video/")) {
if (r$.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const sa = await fileToDataUrl(r$);
let sb = null;
try {
sb = await withTimeout(videoThumbnail(r$), 5000);
}
catch {
sb = null;
}
currentVideo = sa;
currentVideoThumb = sb;
previewVideo.src = videoSrc(sa);
if (sb)
previewVideo.poster = sb;
else {
previewVideo.removeAttribute("poster");
posterFor(sa).catch(() => videoPlaceholder()).then((sc) => { if (currentVideo === sa)
previewVideo.poster = sc; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(r$);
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
const sd = messageBox.value.trim();
if (!sd && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const se = loadEntries();
if (editIndex !== null && !se[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const sf = composerDraft();
const sg = Object.assign({ time: now(), text: sd, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const sh = editIndex !== null ? se[editIndex] : null;
let si = null;
if (editIndex !== null && se[editIndex]) {
const sj = se[editIndex];
const sk = (sj.text || "") !== (sd || "") || (sj.photo || null) !== (currentPhoto || null) || (sj.video || null) !== (currentVideo || null) || (sj.pdf || null) !== (currentPdf || null) || (sj.audio || null) !== (currentAudio || null);
if (sk) {
sg.edited = true;
se[editIndex] = sg;
si = sh;
}
}
else {
se.push(sg);
}
if (se.includes(sg) && !!sd && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
sg.ls = lsNameNow();
if (!saveEntries(se, () => { restoreDraft(sf); renderList(); }))
return false;
if (se.includes(sg) && (sg.ls || si))
keepTextFile(sg, si);
clearComposer();
renderList(se);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(sl) {
editIndex = sl.editIndex;
messageBox.value = sl.text;
currentPhoto = sl.photo;
currentVideo = sl.video;
currentVideoThumb = sl.videoThumb;
currentPdf = sl.pdf;
currentPdfName = sl.pdfName;
currentAudio = sl.audio;
currentAudioMeta = sl.audioMeta;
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
openEditor(sl.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((sm) => {
for (const sn of sm)
for (const so of sn)
lsNames.add(so);
}).catch(() => { });
async function moveMediaToBlobs(sp) {
for (const sq of sp) {
if (typeof sq[1] !== "string" || !sq[1].startsWith("data:"))
continue;
sq[1] = dataUrlToBlob(sq[1]);
await LainDB.put(sq[0], sq[1]).catch(() => { });
}
let sr = [];
try {
sr = await LainDB.all("lm");
}
catch {
sr = [];
}
for (const [ss, st] of sr) {
if (!st || typeof st.data !== "string" || !st.data.startsWith("data:"))
continue;
await LainDB.put(ss, { mime: st.mime, data: dataUrlToBlob(st.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (su) => {
if (su) {
mediaOk = true;
await moveMediaToBlobs(su);
for (const [sv, sw] of su) {
if (sw instanceof Blob)
addMedia(sv, sw);
}
}
try {
await startPosts(su);
}
catch {
postsBackend = "local";
}
renderList();
});
