const APP_VERSION = "0.1.205";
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
const hI = document.createElement("div");
hI.className = "md-line";
let hJ = hC;
if (/^#\s+/.test(hC)) {
hI.classList.add("md-heading");
hJ = hC.replace(/^#\s+/, "");
}
else if (/^>\s?/.test(hC)) {
hI.classList.add("md-quote");
hJ = hC.replace(/^>\s?/, "");
}
else if (/^[-*]\s+/.test(hC)) {
hJ = "\u2022 " + hC.replace(/^[-*]\s+/, "");
}
addInlineLainScript(hI, hJ);
hy.appendChild(hI);
}
}
function renderList(hK) {
stopAudioTrack();
const hL = hK || loadEntries();
nextCapsuleAt = Math.min(...hL.map((hM) => { const hN = capsuleOf(hM.text); return hN && Date.now() < hN.opens.getTime() ? hN.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (hL.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const hO = document.createDocumentFragment();
hL.map((hP, hQ) => ({ e: hP, i: hQ })).forEach(({ e: hR, i: hS }) => {
const hT = document.createElement("div");
hT.className = "entry";
const hU = capsuleOf(hR.text);
if (hU && capsuleLocked(hR.text)) {
const hV = isSealed(hR.text);
hT.classList.add("locked");
hT.appendChild(userPostHeader({ time: hR.time, edited: hR.edited }));
const hW = document.createElement("div");
hW.className = "capsuleNote";
hW.textContent = hV && Date.now() >= hU.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(hU.opens);
hT.appendChild(hW);
hO.appendChild(makeSwipeable(hT, () => deleteEntry(hS), () => { if (!hV)
editEntry(hS); }));
return;
}
hT.appendChild(userPostHeader(Object.assign({}, hR, { text: visibleText(hR.text) })));
if (safeMedia(hR.photo, "image")) {
const hX = document.createElement("img");
hX.src = safeMedia(hR.photo, "image");
hX.alt = t("photoInPost");
hX.className = "postMedia";
hT.classList.add("hasMedia");
hT.appendChild(hX);
}
if (safeMedia(hR.video, "video")) {
const hY = document.createElement("video");
hY.src = videoSrc(safeMedia(hR.video, "video"));
hY.controls = true;
hY.preload = "metadata";
if (safeMedia(hR.videoThumb, "image"))
hY.poster = safeMedia(hR.videoThumb, "image");
else
queuePoster(hY, safeMedia(hR.video, "video"));
hY.playsInline = true;
hY.className = "postVideo postMedia";
hT.classList.add("hasMedia");
hT.appendChild(hY);
}
const hZ = pdfLinkFor(hR);
if (hZ) {
hT.appendChild(pdfPreviewFor(hR));
hT.appendChild(hZ);
}
const h_ = audioCardFor(hR);
if (h_)
hT.appendChild(h_);
const h$ = visibleText(hR.text);
if (h$) {
const ia = document.createElement("div");
ia.className = "text";
renderLainScript(ia, h$);
hT.appendChild(ia);
hT.appendChild(userPostFooter(h$));
}
if (hR.emojis && hR.emojis.length) {
const ib = document.createElement("div");
ib.className = "emojis";
ib.textContent = hR.emojis.join(" ");
hT.appendChild(ib);
}
hO.appendChild(makeSwipeable(hT, () => deleteEntry(hS), () => editEntry(hS)));
});
postList.appendChild(hO);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(ic) {
editArea.value = ic;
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
function editEntry(ie) {
const ig = loadEntries()[ie];
if (!ig)
return;
editIndex = ie;
const ih = [ig.text || "", ...(ig.emojis || [])].filter(Boolean).join(" ");
currentPhoto = ig.photo || null;
currentVideo = ig.video || null;
currentVideoThumb = safeMedia(ig.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(ig.pdf) || null;
currentPdfName = ig.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(ig.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: ig.audioName || "", title: ig.audioTitle || "", artist: ig.audioArtist || "", album: ig.audioAlbum || "", year: ig.audioYear || "", duration: ig.audioDuration || 0, cover: safeMedia(ig.audioCover, "image") || null } : null;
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
openEditor(ih);
}
function deleteEntry(ii) {
const ij = loadEntries();
const ik = ij[ii];
ij.splice(ii, 1);
const il = () => { if (ik && ik.ls)
LainDB.del(ik.ls, "scripts").catch(() => { }); };
saveEntries(ij, () => renderList(), il);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const im = messageBox.scrollHeight;
const io = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(im, io) + "px";
messageBox.style.overflowY = im > io ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const ip = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !ip;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iq) {
const ir = iq || new Date();
const is = ir.toLocaleDateString("en-GB", { weekday: "short" });
const iu = ir.toLocaleDateString("en-GB", { month: "short" });
const iw = ir.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return is + " " + ir.getDate() + ". " + iu + " " + ir.getFullYear() + " @ " + iw;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(ix) { return ix.charAt(0).toUpperCase() + ix.slice(1); }
function dateTextOnScreen(iy) {
if (isEnglish())
return now(iy);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(iy);
}
function timeOnScreen(iz) {
const iA = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(iz || "");
const iB = iA ? MONTHS_EN.indexOf(iA[2]) : -1;
if (!iA || iB < 0 || isEnglish())
return iz;
const iC = (+iA[4] % 12) + (iA[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+iA[3], iB, +iA[1], iC, +iA[5]));
}
function monthOnScreen(iD) {
if (isEnglish())
return MONTH_NAMES[iD];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, iD, 1)));
}
function dayOnScreen(iE, iF, iG) {
if (isEnglish())
return iG + " " + MONTHS_EN[iF - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(iE, iF - 1, iG));
}
function shrinkPhoto(iH) {
return new Promise((iI, iJ) => {
const iK = URL.createObjectURL(iH);
const iL = new Image();
iL.onload = () => {
const iM = 900;
const iN = Math.min(1, iM / Math.max(iL.width, iL.height));
const iO = document.createElement("canvas");
iO.width = Math.round(iL.width * iN);
iO.height = Math.round(iL.height * iN);
const iP = iO.getContext("2d");
iP.fillStyle = "#ffffff";
iP.fillRect(0, 0, iO.width, iO.height);
iP.drawImage(iL, 0, 0, iO.width, iO.height);
URL.revokeObjectURL(iK);
iI(iO.toDataURL("image/jpeg", 0.8));
};
iL.onerror = () => { URL.revokeObjectURL(iK); iJ(); };
iL.src = iK;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const iQ = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!iQ && !searchOnlyEdited)
return;
const iR = loadEntries().map((iS, iT) => ({ e: iS, i: iT })).filter(({ e: iU }) => {
if (searchOnlyEdited && !iU.edited)
return false;
if (capsuleLocked(iU.text))
return false;
if (!iQ)
return true;
const iV = iU.pdf ? " open pdf " + (iU.pdfName || "") : "";
const iW = iU.audio ? " " + [iU.audioTitle, iU.audioArtist, iU.audioAlbum].filter(Boolean).join(" ") : "";
const iX = ((iU.time || "") + " " + visibleText(iU.text) + " " + (iU.emojis || []).join(" ") + iV + iW).toLowerCase();
return iX.includes(iQ);
});
if (iR.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
iR.forEach(({ e: iY, i: iZ }) => {
const i_ = document.createElement("div");
i_.className = "entry";
i_.appendChild(userPostHeader(Object.assign({}, iY, { text: visibleText(iY.text) })));
if (safeMedia(iY.photo, "image")) {
const i$ = document.createElement("img");
i$.src = safeMedia(iY.photo, "image");
i$.alt = t("photoInPost");
i$.className = "postMedia";
i_.classList.add("hasMedia");
i_.appendChild(i$);
}
if (safeMedia(iY.video, "video")) {
const ja = document.createElement("video");
ja.src = videoSrc(safeMedia(iY.video, "video"));
ja.controls = true;
ja.preload = "metadata";
if (safeMedia(iY.videoThumb, "image"))
ja.poster = safeMedia(iY.videoThumb, "image");
else
queuePoster(ja, safeMedia(iY.video, "video"));
ja.playsInline = true;
ja.className = "postVideo postMedia";
i_.classList.add("hasMedia");
i_.appendChild(ja);
}
const jb = pdfLinkFor(iY);
if (jb) {
i_.appendChild(pdfPreviewFor(iY));
i_.appendChild(jb);
}
const jc = audioCardFor(iY);
if (jc)
i_.appendChild(jc);
const jd = visibleText(iY.text);
if (jd) {
const je = document.createElement("div");
je.className = "text";
renderLainScript(je, jd);
i_.appendChild(je);
i_.appendChild(userPostFooter(jd));
}
if (iY.emojis && iY.emojis.length) {
const jf = document.createElement("div");
jf.className = "emojis";
jf.textContent = iY.emojis.join(" ");
i_.appendChild(jf);
}
searchList.appendChild(makeSwipeable(i_, () => { deleteEntry(iZ); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(iZ); }));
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
const jg = localStorage.getItem(THEME_KEY);
return jg && Object.prototype.hasOwnProperty.call(THEME_LOOK, jg) ? jg : null;
}
catch {
return null;
}
}
function currentMode() {
const jh = document.documentElement.getAttribute("data-theme");
if (jh)
return jh;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(ji) {
const jj = document.documentElement;
if (ji)
jj.setAttribute("data-theme", THEME_LOOK[ji]);
else
jj.removeAttribute("data-theme");
try {
if (ji)
localStorage.setItem(THEME_KEY, ji);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jk = currentMode();
themeBtn.innerHTML = jk === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jk === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jk === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function closeSettings() {
settingsView.hidden = true;
navBtn.setAttribute("aria-expanded", "false");
}
themeBtn.addEventListener("click", () => {
setTheme(currentMode() === "dark" ? "light" : "dark");
location.reload();
});
navBtn.addEventListener("click", (jl) => {
jl.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jm) {
return jm.slice(4, 8) + jm.slice(2, 4) + jm.slice(0, 2) + jm.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jn, jo) {
const jp = (jq, jr) => jr.every((js, jt) => jn[jq + jt] === js);
const ju = (jv, jw) => [...jw].every((jx, jy) => jn[jv + jy] === jx.charCodeAt(0));
if (jo === "image/jpeg")
return jp(0, [0xff, 0xd8, 0xff]);
if (jo === "image/png")
return jp(0, [0x89, 0x50, 0x4e, 0x47]);
if (jo === "image/gif")
return ju(0, "GIF8");
if (jo === "image/webp")
return ju(0, "RIFF") && ju(8, "WEBP");
if (jo === "image/heic")
return ju(4, "ftyp");
if (jo === "application/pdf")
return ju(0, "%PDF");
if (jo === "video/webm")
return jp(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jo.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jz) => ju(4, jz));
return false;
}
function fileKind(jA) {
const jB = jA.name.includes(".") ? jA.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jB))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jB))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jC = MEDIA_MIME[jB];
if (!jC)
return null;
const jD = jC === "application/pdf" ? MAX_PDF_BYTES : jC.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jC, max: jD, text: false };
}
async function renameLsFiles(jE) {
let jF = false;
for (const jG of jE) {
if (typeof jG.ls === "string" && jG.ls.endsWith(".ls")) {
jG.ls = jG.ls.slice(0, -3) + ".lt";
jF = true;
}
}
for (const jH of ["scripts", "LainArchive"]) {
const jI = (await LainDB.keys(jH)).filter((jJ) => jJ.endsWith(".ls"));
for (const jK of jI) {
const jL = await LainDB.get(jK, jH);
await LainDB.put(jK.slice(0, -3) + ".lt", jL, jH);
}
if (jI.length)
jF = true;
}
if (jF)
await LainDB.put(POSTS_KEY, jE, "posts");
for (const jM of ["scripts", "LainArchive"]) {
const jN = (await LainDB.keys(jM)).filter((jO) => jO.endsWith(".ls"));
for (const jP of jN)
await LainDB.del(jP, jM);
}
}
function makeZip(jQ) {
const jR = new TextEncoder();
const jS = new Uint32Array(256);
for (let jT = 0; jT < 256; jT++) {
let jU = jT;
for (let jV = 0; jV < 8; jV++)
jU = jU & 1 ? 0xEDB88320 ^ (jU >>> 1) : jU >>> 1;
jS[jT] = jU >>> 0;
}
const jW = (jX) => {
let jY = 0xFFFFFFFF;
for (let jZ = 0; jZ < jX.length; jZ++)
jY = jS[(jY ^ jX[jZ]) & 0xFF] ^ (jY >>> 8);
return (jY ^ 0xFFFFFFFF) >>> 0;
};
const j_ = new Date();
const j$ = (j_.getHours() << 11) | (j_.getMinutes() << 5) | (j_.getSeconds() >> 1);
const ka = ((j_.getFullYear() - 1980) << 9) | ((j_.getMonth() + 1) << 5) | j_.getDate();
const kb = [];
const kc = [];
let kd = 0;
for (const ke of jQ) {
const kf = jR.encode(ke.name);
const kg = jW(ke.data);
const kh = ke.data.length;
const ki = new DataView(new ArrayBuffer(30));
ki.setUint32(0, 0x04034b50, true);
ki.setUint16(4, 20, true);
ki.setUint16(6, 0x0800, true);
ki.setUint16(8, 0, true);
ki.setUint16(10, j$, true);
ki.setUint16(12, ka, true);
ki.setUint32(14, kg, true);
ki.setUint32(18, kh, true);
ki.setUint32(22, kh, true);
ki.setUint16(26, kf.length, true);
ki.setUint16(28, 0, true);
kb.push(new Uint8Array(ki.buffer), kf, ke.data);
const kj = new DataView(new ArrayBuffer(46));
kj.setUint32(0, 0x02014b50, true);
kj.setUint16(4, 20, true);
kj.setUint16(6, 20, true);
kj.setUint16(8, 0x0800, true);
kj.setUint16(10, 0, true);
kj.setUint16(12, j$, true);
kj.setUint16(14, ka, true);
kj.setUint32(16, kg, true);
kj.setUint32(20, kh, true);
kj.setUint32(24, kh, true);
kj.setUint16(28, kf.length, true);
kj.setUint16(30, 0, true);
kj.setUint16(32, 0, true);
kj.setUint16(34, 0, true);
kj.setUint16(36, 0, true);
kj.setUint32(38, 0, true);
kj.setUint32(42, kd, true);
kc.push(new Uint8Array(kj.buffer), kf);
kd += 30 + kf.length + kh;
}
const kk = kc.reduce((kl, km) => kl + km.length, 0);
const kn = new DataView(new ArrayBuffer(22));
kn.setUint32(0, 0x06054b50, true);
kn.setUint16(8, jQ.length, true);
kn.setUint16(10, jQ.length, true);
kn.setUint32(12, kk, true);
kn.setUint32(16, kd, true);
return new Blob([...kb, ...kc, new Uint8Array(kn.buffer)], { type: "application/zip" });
}
async function bytesOf(ko) {
if (ko instanceof Blob)
return new Uint8Array(await ko.arrayBuffer());
return new Uint8Array(await (await fetch(ko)).arrayBuffer());
}
function extOf(kp, kq) {
const kr = mimeOf(kp);
if (!kr)
return kq;
const ks = kr.split("/")[1] || "bin";
return "." + ks.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const kt = [];
const ku = new TextEncoder();
const kv = loadEntries();
const kw = new Set(kv.map((kx) => kx.ls).filter(Boolean));
let ky = 0;
let kz = 0;
for (const kA of kv) {
kz += 1;
const kB = "post_" + String(kz).padStart(4, "0");
if (kA.text)
kt.push(["posts/" + (kA.ls || kB + ".lt"), ku.encode(await sealText(kA.text))]);
if (kA.photo && !safeMedia(kA.photo, "image"))
ky += 1;
else if (kA.photo)
kt.push(["posts/" + kB + "_picture" + extOf(kA.photo, ".jpg"), await bytesOf(kA.photo)]);
if (kA.video && !safeMedia(kA.video, "video"))
ky += 1;
else if (kA.video)
kt.push(["posts/" + kB + "_video" + extOf(kA.video, ".mp4"), await bytesOf(kA.video)]);
if (kA.audio && !safeMedia(kA.audio, "audio"))
ky += 1;
else if (kA.audio)
kt.push(["posts/" + kB + "_sound" + extOf(kA.audio, ".mp3"), await bytesOf(kA.audio)]);
if (kA.pdf && !safePdf(kA.pdf))
ky += 1;
else if (kA.pdf)
kt.push(["posts/" + kB + "_pdf.pdf", await bytesOf(kA.pdf)]);
}
for (const kC of ["scripts", "LainArchive", "lm"]) {
let kD = [];
try {
kD = await LainDB.all(kC);
}
catch {
kD = [];
}
for (const [kE, kF] of kD) {
if (kC === "scripts" && kw.has(kE))
continue;
const kG = typeof kF === "string" ? ku.encode(kF) : await bytesOf(kF.data);
kt.push(["ScriptFiles/" + kC + "/" + kE, kG]);
}
}
return { files: kt, missing: ky };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kH) {
if (kH.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kH.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(kI, kJ, kK, kL) {
const kM = await crypto.subtle.importKey("raw", new TextEncoder().encode(kI), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: kJ, iterations: kK, hash: "SHA-256" }, kM, { name: "AES-GCM", length: 256 }, false, [kL]);
}
async function encryptBackup(kN, kO) {
const kP = new Uint8Array(BACKUP_HEADER);
kP.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(kP.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(kP.subarray(12, 28));
crypto.getRandomValues(kP.subarray(28, 40));
const kQ = await deriveBackupKey(kO, kP.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const kR = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: kP.subarray(28, 40), additionalData: kP, tagLength: 128 }, kQ, kN));
const kS = new Uint8Array(BACKUP_HEADER + kR.length);
kS.set(kP, 0);
kS.set(kR, BACKUP_HEADER);
return kS;
}
async function decryptBackup(kT, kU) {
if (!isEncryptedBackup(kT))
throw new Error(t("notEncryptedBackup"));
const kV = new DataView(kT.buffer, kT.byteOffset, kT.byteLength);
const kW = kV.getUint32(8, false);
if (kW < BACKUP_MIN_ITERATIONS || kW > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const kX = kT.subarray(0, BACKUP_HEADER);
const kY = await deriveBackupKey(kU, kT.subarray(12, 28), kW, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: kT.subarray(28, 40), additionalData: kX, tagLength: 128 }, kY, kT.subarray(BACKUP_HEADER)));
}
catch {
const kZ = new Error(t("wrongPassword"));
kZ.wrongPassword = true;
throw kZ;
}
}
function askDialog(k_) {
const k$ = document.getElementById("dialogWrap");
const la = document.getElementById("dialogCheck");
const lb = document.getElementById("dialogCheckRow");
const lc = document.getElementById("dialogPass");
const ld = document.getElementById("dialogPass2");
const le = document.getElementById("dialogPassWrap");
const lf = document.getElementById("dialogPass2Wrap");
const lg = [[document.getElementById("dialogEye"), lc], [document.getElementById("dialogEye2"), ld]];
const lh = document.getElementById("dialogNote");
const li = document.getElementById("dialogError");
const lj = document.getElementById("dialogOk");
const lk = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = k_.title;
document.getElementById("dialogText").textContent = k_.text;
document.getElementById("dialogCheckLabel").textContent = k_.checkLabel || "";
lb.hidden = !k_.checkLabel;
la.checked = !!k_.checkDefault;
lj.textContent = k_.okLabel;
lk.textContent = t("cancel");
const ll = () => (k_.checkLabel ? la.checked : true);
const ln = () => {
const lo = ll();
lc.disabled = !lo;
ld.disabled = !lo;
le.hidden = !lo;
lf.hidden = !lo || !k_.passTwice;
if (!lo) {
lc.value = "";
ld.value = "";
}
lh.textContent = k_.checkLabel ? (lo ? k_.noteOn : k_.noteOff) : "";
li.textContent = "";
};
const lp = () => lg.forEach(([lq, lr]) => { lr.type = "password"; lq.setAttribute("aria-pressed", "false"); lq.setAttribute("aria-label", lq === lg[0][0] ? t("showPassword") : t("showRepeated")); });
lp();
ln();
li.textContent = k_.error || "";
return new Promise((lt) => {
const lu = () => ln();
const lv = (lw) => {
const [lx, ly] = lg.find(([lz]) => lz === lw.currentTarget);
const lA = ly.type === "password";
ly.type = lA ? "text" : "password";
lx.setAttribute("aria-pressed", lA ? "true" : "false");
lx.setAttribute("aria-label", (lx === lg[0][0] ? t(lA ? "hidePassword" : "showPassword") : t(lA ? "hideRepeated" : "showRepeated")));
};
const lB = () => {
if (!ll())
return lF({ password: "", encrypt: false });
if (lc.value.length < k_.minLength) {
li.textContent = k_.tooShort;
return;
}
if (k_.passTwice && lc.value !== ld.value) {
li.textContent = t("passwordsDoNotMatch");
return;
}
lF({ password: lc.value, encrypt: true });
};
const lC = () => lF(null);
const lD = (lE) => {
if (lE.key === "Escape")
lC();
else if (lE.key === "Enter" && lE.target.tagName === "INPUT")
lB();
};
const lF = (lG) => {
k$.hidden = true;
lg.forEach(([lH]) => lH.removeEventListener("click", lv));
la.removeEventListener("change", lu);
lj.removeEventListener("click", lB);
lk.removeEventListener("click", lC);
k$.removeEventListener("keydown", lD);
lc.value = "";
ld.value = "";
lp();
lt(lG);
};
lg.forEach(([lI]) => lI.addEventListener("click", lv));
la.addEventListener("change", lu);
lj.addEventListener("click", lB);
lk.addEventListener("click", lC);
k$.addEventListener("keydown", lD);
k$.hidden = false;
(ll() && !le.hidden ? lc : lj).focus();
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
const lJ = await askDialog(BACKUP_DIALOG);
if (!lJ)
return;
try {
const { files: lK, missing: lL } = await backupFiles();
if (lK.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (lL)
alert(t(lL === 1 ? "missingOne" : "missingMany").replace("{n}", lL));
const lM = new Date();
const lN = (lO) => String(lO).padStart(2, "0");
const lP = lN(lM.getDate()) + lN(lM.getMonth() + 1) + lM.getFullYear() + lN(lM.getHours()) + lN(lM.getMinutes()) + lN(lM.getSeconds());
const lQ = makeZip(lK.map(([lR, lS]) => ({ name: lR, data: lS })));
let lT;
if (lJ.encrypt) {
const lU = await encryptBackup(new Uint8Array(await lQ.arrayBuffer()), lJ.password);
lT = new File([lU], "lainBackup_" + lP + ".enc", { type: "application/octet-stream" });
}
else {
lT = new File([lQ], "lainBackup_" + lP + ".zip", { type: "application/zip" });
}
await shareOrDownload(lT);
}
catch (lV) {
alert(t("backupFailed") + (lV && lV.message ? lV.message : lV));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(lW) {
const lX = new DataView(lW.buffer, lW.byteOffset, lW.byteLength);
const lY = 1024 * 1024 * 1024;
let lZ = lY;
let l_ = -1;
for (let l$ = lW.length - 22; l$ >= Math.max(0, lW.length - 22 - 65557); l$--) {
if (lX.getUint32(l$, true) === 0x06054b50) {
l_ = l$;
break;
}
}
if (l_ < 0)
throw new Error(t("notBackupZip"));
const ma = lX.getUint16(l_ + 10, true);
let mb = lX.getUint32(l_ + 16, true);
const mc = new TextDecoder();
const md = new Map();
for (let me = 0; me < ma; me++) {
if (lX.getUint32(mb, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mf = lX.getUint16(mb + 10, true);
const mg = lX.getUint32(mb + 20, true);
const mh = lX.getUint32(mb + 24, true);
if (mh > lZ)
throw new Error(t("backupTooLarge"));
const mi = lX.getUint16(mb + 28, true);
const mj = lX.getUint16(mb + 30, true);
const mk = lX.getUint16(mb + 32, true);
const ml = lX.getUint32(mb + 42, true);
const mm = mc.decode(lW.subarray(mb + 46, mb + 46 + mi));
mb += 46 + mi + mj + mk;
if (lX.getUint32(ml, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mn = ml + 30 + lX.getUint16(ml + 26, true) + lX.getUint16(ml + 28, true);
const mo = lW.subarray(mn, mn + mg);
if (mf === 0) {
lZ -= mo.length;
md.set(mm, mo);
}
else if (mf === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mp = new Blob([mo]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mq = [];
let mr = 0;
for (;;) {
const { done: mt, value: mu } = await mp.read();
if (mt)
break;
mr += mu.length;
if (mr > mh || mr > lZ)
throw new Error(t("zipDamagedLarge"));
mq.push(mu);
}
lZ -= mr;
const mv = new Uint8Array(mr);
let mw = 0;
for (const mx of mq) {
mv.set(mx, mw);
mw += mx.length;
}
md.set(mm, mv);
}
else
throw new Error(t("compressionUnsupported"));
}
return md;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(my) {
const mz = my.slice(my.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mz] || "application/octet-stream";
}
function bytesToDataUrl(mA, mB) {
return new Promise((mC, mD) => {
const mE = new FileReader();
mE.onload = () => mC(mE.result);
mE.onerror = () => mD(mE.error);
mE.readAsDataURL(new Blob([mA], { type: mB }));
});
}
async function restoreBackup(mF) {
try {
let mG = new Uint8Array(await mF.arrayBuffer());
if (isEncryptedBackup(mG)) {
const mH = new DataView(mG.buffer, mG.byteOffset, mG.byteLength).getUint32(8, false);
if (mH < BACKUP_MIN_ITERATIONS || mH > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let mI = "";
for (;;) {
const mJ = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: mI });
if (!mJ)
return;
try {
mG = await decryptBackup(mG, mJ.password);
break;
}
catch (mK) {
if (!mK.wrongPassword)
throw mK;
mI = mK.message;
}
}
}
const mL = await readZip(mG);
const mM = loadEntries();
const mN = new Set(mM.map((mO) => mO.ls).filter(Boolean));
const mP = new TextDecoder();
const mQ = [];
const mR = [];
const mS = new Map();
const mT = [];
let mU = 0;
const mV = (mW) => {
if (!mS.has(mW))
mS.set(mW, { id: mW, text: "", media: {} });
return mS.get(mW);
};
for (const [mX, mY] of mL) {
let mZ;
if (mX.includes("..") || mX.startsWith("/")) {
mU += 1;
continue;
}
if ((mZ = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(mX))) {
const m_ = mX.slice(6);
if (mN.has(m_))
continue;
const m$ = mZ[1], na = mZ[2];
const nb = new Date(+m$.slice(4), +m$.slice(2, 4) - 1, +m$.slice(0, 2), +na.slice(0, 2), +na.slice(2, 4), +na.slice(4, 6));
const nc = mP.decode(mY);
mQ.push([m_, nc]);
mR.push({ time: now(nb), text: await openText(nc), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: m_ });
}
else if ((mZ = /^posts\/(post_\d{4})\.lt$/.exec(mX))) {
mV(mZ[1]).text = mP.decode(mY);
}
else if ((mZ = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(mX))) {
mV(mZ[1]).media[mZ[2]] = { bytes: mY, name: mX.slice(mX.lastIndexOf("/") + 1) };
}
else if ((mZ = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(mX))) {
mT.push([mZ[2], mZ[1], mY]);
}
else {
mU += 1;
}
}
const nd = [];
for (const ne of [...mS.keys()].sort()) {
const nf = mS.get(ne);
const ng = { time: now(), text: await openText(nf.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nh = nf.media;
if (nh.picture)
ng.photo = await bytesToDataUrl(nh.picture.bytes, backupMime(nh.picture.name));
if (nh.video)
ng.video = await bytesToDataUrl(nh.video.bytes, backupMime(nh.video.name));
if (nh.sound) {
ng.audio = await bytesToDataUrl(nh.sound.bytes, backupMime(nh.sound.name));
ng.audioName = nh.sound.name;
}
if (nh.pdf) {
ng.pdf = await bytesToDataUrl(nh.pdf.bytes, "application/pdf");
ng.pdfName = "PDF from backup";
}
nd.push(ng);
}
let ni = 0;
for (const [nj, nk] of mQ) {
await LainDB.put(nj, nk, "scripts");
ni += 1;
}
for (const [nm, nn, no] of mT) {
const np = await LainDB.get(nm, nn).catch(() => undefined);
if (np !== undefined)
continue;
if (nn === "lm")
await LainDB.put(nm, { mime: backupMime(nm), data: new Blob([no], { type: backupMime(nm) }) }, "lm");
else
await LainDB.put(nm, mP.decode(no), nn);
ni += 1;
}
const nq = [...mR, ...nd];
if (nq.length > 0) {
if (!saveEntries(mM.concat(nq), () => renderList()))
return;
renderList();
}
const nr = [];
nr.push(t(nq.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nq.length));
nr.push(t(ni === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", ni));
if (mU)
nr.push(t(mU === 1 ? "skippedOne" : "skippedMany").replace("{n}", mU));
alert(nr.join(", ") + ".");
}
catch (ns) {
alert(t("restoreFailed") + (ns && ns.message ? ns.message : ns));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nt = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nt)
restoreBackup(nt);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nu, nv) {
return { mime: mimeOf(nu) || nv, data: nu };
}
const lmAddresses = new Map();
function lmAddress(nw, nx) {
if (!lmAddresses.has(nw)) {
const ny = URL.createObjectURL(nx);
lmAddresses.set(nw, ny);
mediaInfo.set(ny, { key: nw, mime: nx.type, blob: nx });
}
return lmAddresses.get(nw);
}
function codeBlocksOf(nz) {
const nA = String(nz || "").split("\n");
const nB = [];
for (let nC = 0; nC < nA.length; nC++) {
if (nA[nC].trim() !== "{{")
continue;
const nD = nA.findIndex((nE, nF) => nF > nC && nE.trim() === "}}");
if (nD > nC) {
nB.push(nA.slice(nC + 1, nD).join("\n"));
nC = nD;
}
}
return nB;
}
async function groupRows(nG) {
const nH = SCRIPT_GROUPS[nG];
let nI = [];
try {
nI = await LainDB.all(nH.store);
}
catch {
nI = [];
}
if (nH.ending)
nI = nI.filter(([nJ]) => nJ.endsWith(nH.ending));
const nK = new Set(loadEntries().filter((nL) => nL.ls && capsuleLocked(nL.text)).map((nM) => nM.ls));
nI = nI.filter(([nN]) => !nK.has(nN));
nI = await Promise.all(nI.map(async ([nO, nP]) => [nO, typeof nP === "string" ? await openText(nP) : nP]));
nI = nI.map(([nQ, nR]) => [nQ, nR && nR.data instanceof Blob ? { mime: nR.mime, data: lmAddress(nQ, nR.data) } : nR]);
nI.sort((nS, nT) => (lsSortKey(nS[0]) < lsSortKey(nT[0]) ? 1 : -1));
if (nG !== "media" && nG !== "codes")
return nI;
const nU = [];
for (const nV of loadEntries().reverse()) {
if (capsuleLocked(nV.text))
continue;
const nW = nV.time || "";
if (nG === "codes") {
codeBlocksOf(nV.text).forEach((nX) => nU.push(["Code in post " + nW + ".lc", nX]));
continue;
}
if (safeMedia(nV.photo, "image"))
nU.push(["Picture in post " + nW, mediaValue(nV.photo, "image/jpeg")]);
if (safeMedia(nV.video, "video"))
nU.push(["Video in post " + nW, Object.assign(mediaValue(nV.video, "video/mp4"), { thumb: nV.videoThumb || null })]);
if (safePdf(nV.pdf))
nU.push(["PDF in post " + nW, mediaValue(nV.pdf, "application/pdf")]);
if (safeMedia(nV.audio, "audio"))
nU.push(["Music in post " + nW, Object.assign(mediaValue(nV.audio, "audio/mpeg"), { thumb: nV.audioCover || null })]);
}
return [...nU, ...nI];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((nY, nZ) => {
nY.forEach((n_) => {
if (!n_.isIntersecting)
return;
nZ.unobserve(n_.target);
n_.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(n$, oa) {
return new Promise((ob, oc) => {
const od = new Image();
od.onload = () => {
const oe = Math.min(1, oa / Math.max(od.width, od.height));
const of = document.createElement("canvas");
of.width = Math.max(1, Math.round(od.width * oe));
of.height = Math.max(1, Math.round(od.height * oe));
of.getContext("2d").drawImage(od, 0, 0, of.width, of.height);
ob(of.toDataURL("image/jpeg", 0.8));
};
od.onerror = () => oc(new Error("no picture"));
od.src = n$;
});
}
function thumbOf(og) {
if (!thumbCache.has(og.data)) {
const oh = String(og.mime || "");
let oi;
if (oh.startsWith("image/"))
oi = Promise.resolve(og.data);
else if (oh.startsWith("video/"))
oi = og.thumb ? Promise.resolve(og.thumb) : posterFor(og.data).catch(() => videoPlaceholder());
else if (oh.startsWith("audio/"))
oi = og.thumb ? Promise.resolve(og.thumb) : audioPlaceholder();
else
oi = lainPdfCache.has(og.data) ? Promise.resolve(lainPdfCache.get(og.data)) : renderFirstPage(og.data).then((oj) => { lainPdfCache.set(og.data, oj); return oj; });
const ol = oi.then((om) => scaleTo(om, 120));
ol.catch(() => thumbCache.delete(og.data));
thumbCache.set(og.data, ol);
}
return thumbCache.get(og.data);
}
function makeThumb(oo) {
const op = document.createElement("div");
op.className = "scriptThumb";
op.setAttribute("aria-hidden", "true");
const oq = String(oo.mime || "").startsWith("video/") ? t("kindVideo") : String(oo.mime || "").startsWith("image/") ? t("kindPicture") : String(oo.mime || "").startsWith("audio/") ? t("music") : "PDF";
op.__run = () => {
thumbOf(oo).then((or) => {
const os = document.createElement("img");
os.alt = "";
os.src = or;
op.replaceChildren(os);
}).catch(() => { op.textContent = oq; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(op);
else
op.__run();
return op;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(ot) {
let ou = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(ot);
if (ou)
return { d: +ou[1], m: +ou[2], y: +ou[3] };
ou = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(ot);
if (ou)
return { d: +ou[1], m: MONTHS.indexOf(ou[2]) + 1, y: +ou[3] };
return null;
}
function previewOf(ov, ow) {
if (typeof ow === "object") {
const ox = String(ow.mime || "");
return ox.startsWith("video/") ? t("kindVideo") : ox.startsWith("image/") ? t("kindPicture") : ox.startsWith("audio/") ? t("music") : "PDF";
}
const oy = String(ow).split("\n").map((oz) => oz.trim()).filter((oA) => oA && oA !== "{{" && oA !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oB = oy || "(empty)";
return ov.endsWith(".lc") ? t("codeColon") + oB : oB;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oC of Object.keys(SCRIPT_GROUPS)) {
const oD = (await groupRows(oC)).length;
const oE = document.createElement("button");
oE.type = "button";
oE.className = "scriptGroup";
oE.textContent = SCRIPT_GROUPS[oC].title + " (" + oD + ")";
oE.addEventListener("click", () => { scriptsGroup = oC; fillScripts(); });
scriptsList.appendChild(oE);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oF = await groupRows(scriptsGroup);
if (oF.length === 0) {
const oG = document.createElement("div");
oG.className = "scriptsEmpty";
oG.textContent = t("noFilesHere");
scriptsList.appendChild(oG);
}
let oH = null;
let oI = null;
for (const [oJ, oK] of oF) {
const oL = dayOf(oJ);
if (oL) {
if (oL.y !== oH) {
const oM = document.createElement("div");
oM.className = "yearMark";
oM.textContent = String(oL.y);
scriptsList.appendChild(oM);
oH = oL.y;
oI = null;
}
const oN = oL.y * 10000 + oL.m * 100 + oL.d;
if (oN !== oI) {
const oO = document.createElement("div");
oO.className = "dayMark";
oO.textContent = dayOnScreen(oL.y, oL.m, oL.d);
scriptsList.appendChild(oO);
oI = oN;
}
}
const oP = typeof oK === "object";
const oQ = document.createElement("div");
oQ.className = oP ? "scriptRow mediaRow" : "scriptRow";
const oR = document.createElement("div");
oR.className = "scriptMain";
oR.addEventListener("click", () => {
if (oP)
openMediaFile(oJ, oK);
else
openScriptFile(oJ, oK);
});
const oS = document.createElement("div");
oS.className = "scriptPreview";
oS.textContent = previewOf(oJ, oK);
const oT = document.createElement("span");
oT.className = "scriptName";
oT.textContent = oJ;
oR.append(oS, oT);
const oU = document.createElement("span");
oU.className = "md-codeTools";
const oV = document.createElement("button");
oV.type = "button";
oV.setAttribute("aria-label", t("downloadWord") + oJ);
oV.innerHTML = CODE_ICON_DOWNLOAD;
oV.addEventListener("click", async () => {
if (oP) {
const oW = await (await fetch(oK.data)).blob();
shareOrDownload(new File([oW], oJ, { type: oK.mime }));
}
else {
shareOrDownload(new File([oK], oJ, { type: "text/plain" }));
}
});
oU.appendChild(oV);
if (oP)
oQ.append(makeThumb(oK));
oQ.append(oR, oU);
scriptsList.appendChild(oQ);
}
}
function openScriptFile(oX, oY) {
const oZ = document.createElement("div");
oZ.className = "text";
const o_ = document.createElement("div");
o_.className = "scriptFileTitle";
o_.textContent = oX;
oZ.appendChild(o_);
if (oX.endsWith(".lc")) {
const o$ = document.createElement("code");
o$.textContent = String(oY);
const pa = document.createElement("pre");
pa.className = "md-code language-arm";
pa.appendChild(o$);
oZ.appendChild(codeBox(pa, o$));
}
else {
renderLainScript(oZ, String(oY));
}
openFullPanel(oZ);
}
function openMediaFile(pb, pc) {
const pd = document.createElement("div");
pd.className = "text";
const pe = document.createElement("div");
pe.className = "scriptFileTitle";
pe.textContent = pb;
pd.appendChild(pe);
if (pc.mime.startsWith("video/")) {
const pf = document.createElement("video");
pf.className = "codeFullMedia";
pf.controls = true;
pf.playsInline = true;
pf.src = videoSrc(pc.data);
pd.appendChild(pf);
}
else if (pc.mime.startsWith("image/")) {
const pg = document.createElement("img");
pg.className = "codeFullMedia";
pg.alt = pb;
pg.src = pc.data;
pd.appendChild(pg);
}
else if (pc.mime.startsWith("audio/")) {
const ph = document.createElement("audio");
ph.controls = true;
ph.src = videoSrc(pc.data);
pd.appendChild(ph);
}
else if (pc.mime === "application/pdf") {
const pi = document.createElement("iframe");
pi.className = "scriptPdf";
pi.title = pb;
pi.src = pc.data;
pd.appendChild(pi);
}
else {
const pj = document.createElement("p");
pj.textContent = t("fileNotShown");
pd.appendChild(pj);
}
openFullPanel(pd);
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
const pk = txtInput.files[0];
txtInput.value = "";
if (!pk)
return;
scriptsMsg.textContent = "";
const pl = fileKind(pk);
if (!pl) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pk.size > pl.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pl.max / (1024 * 1024) * 10) / 10);
return;
}
if (pl.text) {
const pm = new Uint8Array(await pk.slice(0, 8192).arrayBuffer());
if (pm.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pk.slice(0, 16).arrayBuffer()), pl.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pl.mime);
return;
}
try {
const pn = lsNameNow(pl.ext);
if (pl.ext === ".lm") {
await LainDB.put(pn, { mime: pl.mime, data: new Blob([pk], { type: pl.mime }) }, "lm");
}
else {
await LainDB.put(pn, await pk.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (po) => {
po.stopPropagation();
const pp = plusMenu.hidden;
plusMenu.hidden = !pp;
plusBtn.setAttribute("aria-expanded", String(pp));
closeSettings();
});
plusMenu.addEventListener("click", (pq) => {
if (pq.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (pr) => {
if (!plusMenu.contains(pr.target) && pr.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const ps = document.getElementById("capsuleWrap");
const pu = document.getElementById("capsuleDate");
const pv = document.getElementById("capsuleTime");
const pw = document.getElementById("capsuleError");
const px = document.getElementById("capsuleOk");
const py = document.getElementById("capsuleRemove");
const pz = document.getElementById("capsuleCancel");
const pA = capsuleOf(messageBox.value);
pu.value = (pA ? pA.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pv.value = pA && pA.hasTime ? pA.opens.toTimeString().slice(0, 5) : "00:00";
py.hidden = !pA;
pw.textContent = "";
const pB = () => {
ps.hidden = true;
px.removeEventListener("click", pC);
py.removeEventListener("click", pF);
pz.removeEventListener("click", pB);
};
const pC = () => {
const pD = visibleText(messageBox.value);
if (!pD.trim()) {
pw.textContent = t("writeThenTime");
return;
}
const pE = new Date(pu.value + "T" + (pv.value || "00:00"));
if (!pu.value || isNaN(pE.getTime())) {
pw.textContent = t("chooseDate");
return;
}
if (pE.getTime() <= Date.now()) {
pw.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pu.value + (pv.value ? " " + pv.value : "") + "]\n" + pD;
messageBox.dispatchEvent(new Event("input"));
pB();
};
const pF = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pB();
};
px.addEventListener("click", pC);
py.addEventListener("click", pF);
pz.addEventListener("click", pB);
ps.hidden = false;
pu.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pG) {
const pH = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pG || "");
if (!pH)
return null;
const pI = MONTH_NAMES.findIndex((pJ) => pJ.slice(0, 3) === pH[2].slice(0, 3));
return pI < 0 ? null : { year: +pH[3], month: pI };
}
function bookEl(pK, pL, pM) {
const pN = document.createElement(pK);
if (pL)
pN.className = pL;
if (pM !== undefined)
pN.textContent = pM;
return pN;
}
async function printMonthlyBook(pO) {
const [pP, pQ] = pO.split("-").map(Number);
const pR = loadEntries().filter((pS) => {
const pT = monthOfTime(pS.time);
return pT && pT.year === pP && pT.month === pQ - 1 && !capsuleLocked(pS.text);
});
const pU = document.getElementById("bookError");
if (!pR.length) {
pU.textContent = t("noPostsIn").replace("{m}", monthOnScreen(pQ - 1)).replace("{y}", pP);
return false;
}
const pV = document.getElementById("bookView");
pV.textContent = "";
const pW = bookEl("div", "bookCover");
pW.appendChild(bookEl("h1", "", "Wired"));
pW.appendChild(bookEl("h2", "", monthOnScreen(pQ - 1) + " " + pP));
pW.appendChild(bookEl("p", "", pR.length + (pR.length === 1 ? t("postOne") : t("postMany"))));
pV.appendChild(pW);
const pX = [];
for (const pY of pR) {
const pZ = bookEl("div", "bookPost");
pZ.appendChild(bookEl("div", "bookDate", timeOnScreen(pY.time)));
const p_ = visibleText(pY.text);
if (p_)
pZ.appendChild(bookEl("div", "bookText", p_));
const p$ = safeMedia(pY.photo, "image");
if (p$) {
const qa = document.createElement("img");
qa.src = p$;
qa.alt = t("photoFromPost");
pX.push(qa);
pZ.appendChild(qa);
}
const qb = [];
if (safeMedia(pY.video, "video"))
qb.push(t("videoNotPrinted"));
if (safeMedia(pY.audio, "audio"))
qb.push(t("musicNotPrinted"));
if (safePdf(pY.pdf))
qb.push(t("pdfNotPrinted"));
if (qb.length)
pZ.appendChild(bookEl("div", "bookNote", qb.join(" \u00B7 ")));
pV.appendChild(pZ);
}
await Promise.all(pX.map((qc) => (qc.decode ? qc.decode().catch(() => { }) : Promise.resolve())));
const qd = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
pV.textContent = "";
window.removeEventListener("afterprint", qd);
};
window.addEventListener("afterprint", qd);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qe = document.getElementById("bookWrap");
const qf = document.getElementById("bookMonth");
const qg = document.getElementById("bookError");
const qh = document.getElementById("bookOk");
const qi = document.getElementById("bookCancel");
const qj = new Date();
qf.value = qj.getFullYear() + "-" + String(qj.getMonth() + 1).padStart(2, "0");
qg.textContent = "";
qe.hidden = false;
const qk = () => {
qe.hidden = true;
qh.removeEventListener("click", ql);
qi.removeEventListener("click", qk);
};
const ql = async () => {
if (!qf.value) {
qg.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qf.value))
qk();
};
qh.addEventListener("click", ql);
qi.addEventListener("click", qk);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TRANSFER_HEADER = "WIRED2";
const TRANSFER_INTERVAL_MS = 700;
function durationText(qm) {
const qn = Math.max(0, Math.round(qm));
if (qn < 60)
return t("lessThanMinute");
const qo = Math.floor(qn / 3600);
const qp = Math.round((qn % 3600) / 60);
const qq = (qs, qt, qu) => (qs === 1 ? t(qt) : t(qu)).replace("{n}", qs);
if (qo === 0)
return qq(qp, "aboutMinuteOne", "aboutMinuteMany");
const qv = qp === 60 ? [qo + 1, 0] : [qo, qp];
return qq(qv[0], "aboutHourOne", "aboutHourMany") + (qv[1] ? " " + qq(qv[1], "minuteOne", "minuteMany") : "");
}
async function transferCodes(qw) {
const { files: qx } = await backupFiles();
const qy = makeZip(qx.map(([qz, qA]) => ({ name: qz, data: qA })));
const qB = await encryptBackup(new Uint8Array(await qy.arrayBuffer()), qw);
const qC = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qD) => "0123456789abcdefghijklmnopqrstuvwxyz"[qD % 36]).join("");
const qE = Math.max(1, Math.ceil(qB.length / TRANSFER_CHUNK));
const qF = [];
for (let qG = 0; qG < qE; qG++) {
const qH = new TextEncoder().encode(TRANSFER_HEADER + "|" + qC + "|" + (qG + 1) + "|" + qE + "|");
const qI = qB.subarray(qG * TRANSFER_CHUNK, (qG + 1) * TRANSFER_CHUNK);
const qJ = new Uint8Array(qH.length + qI.length);
qJ.set(qH, 0);
qJ.set(qI, qH.length);
qF.push(qJ);
}
return qF;
}
function codeImage(qK) {
let qL = "";
for (const qM of qK)
qL += String.fromCharCode(qM);
const qN = qrcode(0, "L");
qN.addData(qL, "Byte");
qN.make();
return qN.createDataURL(6, 4);
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js"].map((qO) => new Promise((qP, qQ) => {
const qR = document.createElement("script");
qR.src = qO;
qR.onload = qP;
qR.onerror = () => qQ(new Error("Could not load " + qO));
document.head.appendChild(qR);
}))).catch((qS) => { qrLibsReady = null; throw qS; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const qT = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!qT)
return;
let qU;
try {
await loadQrLibs();
qU = await transferCodes(qT.password);
}
catch (qV) {
alert(t("couldNotMakeCodes") + (qV && qV.message ? qV.message : qV));
return;
}
const qW = durationText(qU.length * TRANSFER_INTERVAL_MS / 1000);
document.getElementById("transferEstimate").textContent = t(qU.length === 1 ? "wholeOne" : "wholeText").replace("{t}", qW).replace("{n}", qU.length);
if (qU.length > 400 && !confirm(t("confirmTransfer").replace("{n}", qU.length).replace("{t}", qW)))
return;
const qX = document.getElementById("transferView");
const qY = document.getElementById("transferImg");
const qZ = document.getElementById("transferCount");
const q_ = document.getElementById("transferPlay");
let q$ = 0;
let ra = null;
const rb = (rc) => {
q$ = (rc + qU.length) % qU.length;
qY.src = codeImage(qU[q$]);
const rd = durationText((qU.length - q$ - 1) * TRANSFER_INTERVAL_MS / 1000);
qZ.textContent = t("codeCount").replace("{i}", q$ + 1).replace("{n}", qU.length) + (q$ + 1 < qU.length ? " \u00B7 " + t("leftText").replace("{t}", rd) : "");
};
const rf = () => { ra = setInterval(() => rb(q$ + 1), TRANSFER_INTERVAL_MS); q_.textContent = t("pause"); };
const rg = () => { clearInterval(ra); ra = null; q_.textContent = t("play"); };
const rh = () => { rg(); qX.hidden = true; qY.removeAttribute("src"); };
document.getElementById("transferPrev").onclick = () => { rb(q$ - 1); };
document.getElementById("transferNext").onclick = () => { rb(q$ + 1); };
q_.onclick = () => (ra ? rg() : rf());
document.getElementById("transferClose").onclick = rh;
qX.hidden = false;
rb(0);
rf();
}
async function openReceiveDevice() {
closeSettings();
const ri = document.getElementById("receiveView");
const rj = document.getElementById("receiveVideo");
const rk = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (rl) {
alert(t("cannotUseCamera"));
return;
}
let rm;
try {
rm = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const rn = document.createElement("canvas");
const ro = rn.getContext("2d", { willReadFrequently: true });
const rp = new Map();
let rq = 0;
let rr = null;
let rs = 0;
let rt = true;
const ru = () => {
rt = false;
rm.getTracks().forEach((rv) => rv.stop());
rj.srcObject = null;
ri.hidden = true;
};
document.getElementById("receiveClose").onclick = ru;
const rw = async () => {
ru();
let rx;
try {
const ry = [...rp.keys()].sort((rz, rA) => rz - rA).map((rB) => rp.get(rB));
rx = new Uint8Array(ry.reduce((rC, rD) => rC + rD.length, 0));
let rE = 0;
for (const rF of ry) {
rx.set(rF, rE);
rE += rF.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([rx], "transfer.enc", { type: "application/octet-stream" }));
};
const rG = (rH) => {
const rI = Uint8Array.from(rH);
const rJ = [];
for (let rK = 0; rK < rI.length && rJ.length < 4; rK++)
if (rI[rK] === 124)
rJ.push(rK);
if (rJ.length < 4)
return;
const rL = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|$/.exec(new TextDecoder().decode(rI.subarray(0, rJ[3] + 1)));
if (!rL)
return;
const rM = +rL[2];
const rN = +rL[3];
if (rr === null) {
rr = rL[1];
rs = rN;
}
else if (rL[1] !== rr) {
rk.textContent = t("anotherSet");
return;
}
if (rN !== rs || rM < 1 || rM > rs)
return;
if (rp.has(rM))
return;
rp.set(rM, Uint8Array.from(rI.subarray(rJ[3] + 1)));
if (rp.size === 1)
rq = Date.now();
const rO = (Date.now() - rq) / 1000;
const rP = rp.size >= 3 && rp.size < rs ? " " + t("aboutLeft").replace("{t}", durationText((rs - rp.size) * rO / rp.size)) : "";
rk.textContent = t("receivedText").replace("{k}", rp.size).replace("{n}", rs) + rP;
if (rp.size === rs)
rw();
};
ri.hidden = false;
rk.textContent = t("lookingForCodes");
rj.srcObject = rm;
try {
await rj.play();
}
catch { }
const rQ = () => {
if (!rt)
return;
if (rj.readyState >= 2 && rj.videoWidth) {
const rR = Math.min(1, 640 / rj.videoWidth);
rn.width = Math.round(rj.videoWidth * rR);
rn.height = Math.round(rj.videoHeight * rR);
ro.drawImage(rj, 0, 0, rn.width, rn.height);
const rS = ro.getImageData(0, 0, rn.width, rn.height);
const rT = jsQR(rS.data, rS.width, rS.height);
if (rT && rT.binaryData)
rG(rT.binaryData);
}
setTimeout(rQ, 250);
};
rQ();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; });
settingsView.addEventListener("click", (rU) => {
if (rU.target.closest(".langRow"))
return;
if (rU.target.closest(".scriptGroup"))
settingsView.hidden = true;
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const rV = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!rV)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(rV);
});
fileInput.addEventListener("change", async () => {
const rW = fileInput.files && fileInput.files[0];
if (!rW)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (rW.type === "application/pdf") {
if (rW.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(rW);
currentPdfName = rW.name;
previewPdfName.textContent = rW.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(rW)) {
await attachSound(rW);
return;
}
if (rW.type.startsWith("video/")) {
if (rW.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const rX = await fileToDataUrl(rW);
let rY = null;
try {
rY = await withTimeout(videoThumbnail(rW), 5000);
}
catch {
rY = null;
}
currentVideo = rX;
currentVideoThumb = rY;
previewVideo.src = videoSrc(rX);
if (rY)
previewVideo.poster = rY;
else {
previewVideo.removeAttribute("poster");
posterFor(rX).catch(() => videoPlaceholder()).then((rZ) => { if (currentVideo === rX)
previewVideo.poster = rZ; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(rW);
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
const r_ = messageBox.value.trim();
if (!r_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const r$ = loadEntries();
if (editIndex !== null && !r$[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const sa = composerDraft();
const sb = Object.assign({ time: now(), text: r_, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const sc = editIndex !== null ? r$[editIndex] : null;
let sd = null;
if (editIndex !== null && r$[editIndex]) {
const se = r$[editIndex];
const sf = (se.text || "") !== (r_ || "") || (se.photo || null) !== (currentPhoto || null) || (se.video || null) !== (currentVideo || null) || (se.pdf || null) !== (currentPdf || null) || (se.audio || null) !== (currentAudio || null);
if (sf) {
sb.edited = true;
r$[editIndex] = sb;
sd = sc;
}
}
else {
r$.push(sb);
}
if (r$.includes(sb) && !!r_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
sb.ls = lsNameNow();
if (!saveEntries(r$, () => { restoreDraft(sa); renderList(); }))
return false;
if (r$.includes(sb) && (sb.ls || sd))
keepTextFile(sb, sd);
clearComposer();
renderList(r$);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(sg) {
editIndex = sg.editIndex;
messageBox.value = sg.text;
currentPhoto = sg.photo;
currentVideo = sg.video;
currentVideoThumb = sg.videoThumb;
currentPdf = sg.pdf;
currentPdfName = sg.pdfName;
currentAudio = sg.audio;
currentAudioMeta = sg.audioMeta;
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
openEditor(sg.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((sh) => {
for (const si of sh)
for (const sj of si)
lsNames.add(sj);
}).catch(() => { });
async function moveMediaToBlobs(sk) {
for (const sl of sk) {
if (typeof sl[1] !== "string" || !sl[1].startsWith("data:"))
continue;
sl[1] = dataUrlToBlob(sl[1]);
await LainDB.put(sl[0], sl[1]).catch(() => { });
}
let sm = [];
try {
sm = await LainDB.all("lm");
}
catch {
sm = [];
}
for (const [sn, so] of sm) {
if (!so || typeof so.data !== "string" || !so.data.startsWith("data:"))
continue;
await LainDB.put(sn, { mime: so.mime, data: dataUrlToBlob(so.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (sp) => {
if (sp) {
mediaOk = true;
await moveMediaToBlobs(sp);
for (const [sq, sr] of sp) {
if (sr instanceof Blob)
addMedia(sq, sr);
}
}
try {
await startPosts(sp);
}
catch {
postsBackend = "local";
}
renderList();
});
