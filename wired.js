const APP_VERSION = "0.1.206";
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
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jl) { }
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
navBtn.addEventListener("click", (jm) => {
jm.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jn) {
return jn.slice(4, 8) + jn.slice(2, 4) + jn.slice(0, 2) + jn.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jo, jp) {
const jq = (jr, js) => js.every((jt, ju) => jo[jr + ju] === jt);
const jv = (jw, jx) => [...jx].every((jy, jz) => jo[jw + jz] === jy.charCodeAt(0));
if (jp === "image/jpeg")
return jq(0, [0xff, 0xd8, 0xff]);
if (jp === "image/png")
return jq(0, [0x89, 0x50, 0x4e, 0x47]);
if (jp === "image/gif")
return jv(0, "GIF8");
if (jp === "image/webp")
return jv(0, "RIFF") && jv(8, "WEBP");
if (jp === "image/heic")
return jv(4, "ftyp");
if (jp === "application/pdf")
return jv(0, "%PDF");
if (jp === "video/webm")
return jq(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jp.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jA) => jv(4, jA));
return false;
}
function fileKind(jB) {
const jC = jB.name.includes(".") ? jB.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jC))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jC))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jD = MEDIA_MIME[jC];
if (!jD)
return null;
const jE = jD === "application/pdf" ? MAX_PDF_BYTES : jD.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jD, max: jE, text: false };
}
async function renameLsFiles(jF) {
let jG = false;
for (const jH of jF) {
if (typeof jH.ls === "string" && jH.ls.endsWith(".ls")) {
jH.ls = jH.ls.slice(0, -3) + ".lt";
jG = true;
}
}
for (const jI of ["scripts", "LainArchive"]) {
const jJ = (await LainDB.keys(jI)).filter((jK) => jK.endsWith(".ls"));
for (const jL of jJ) {
const jM = await LainDB.get(jL, jI);
await LainDB.put(jL.slice(0, -3) + ".lt", jM, jI);
}
if (jJ.length)
jG = true;
}
if (jG)
await LainDB.put(POSTS_KEY, jF, "posts");
for (const jN of ["scripts", "LainArchive"]) {
const jO = (await LainDB.keys(jN)).filter((jP) => jP.endsWith(".ls"));
for (const jQ of jO)
await LainDB.del(jQ, jN);
}
}
function makeZip(jR) {
const jS = new TextEncoder();
const jT = new Uint32Array(256);
for (let jU = 0; jU < 256; jU++) {
let jV = jU;
for (let jW = 0; jW < 8; jW++)
jV = jV & 1 ? 0xEDB88320 ^ (jV >>> 1) : jV >>> 1;
jT[jU] = jV >>> 0;
}
const jX = (jY) => {
let jZ = 0xFFFFFFFF;
for (let j_ = 0; j_ < jY.length; j_++)
jZ = jT[(jZ ^ jY[j_]) & 0xFF] ^ (jZ >>> 8);
return (jZ ^ 0xFFFFFFFF) >>> 0;
};
const j$ = new Date();
const ka = (j$.getHours() << 11) | (j$.getMinutes() << 5) | (j$.getSeconds() >> 1);
const kb = ((j$.getFullYear() - 1980) << 9) | ((j$.getMonth() + 1) << 5) | j$.getDate();
const kc = [];
const kd = [];
let ke = 0;
for (const kf of jR) {
const kg = jS.encode(kf.name);
const kh = jX(kf.data);
const ki = kf.data.length;
const kj = new DataView(new ArrayBuffer(30));
kj.setUint32(0, 0x04034b50, true);
kj.setUint16(4, 20, true);
kj.setUint16(6, 0x0800, true);
kj.setUint16(8, 0, true);
kj.setUint16(10, ka, true);
kj.setUint16(12, kb, true);
kj.setUint32(14, kh, true);
kj.setUint32(18, ki, true);
kj.setUint32(22, ki, true);
kj.setUint16(26, kg.length, true);
kj.setUint16(28, 0, true);
kc.push(new Uint8Array(kj.buffer), kg, kf.data);
const kk = new DataView(new ArrayBuffer(46));
kk.setUint32(0, 0x02014b50, true);
kk.setUint16(4, 20, true);
kk.setUint16(6, 20, true);
kk.setUint16(8, 0x0800, true);
kk.setUint16(10, 0, true);
kk.setUint16(12, ka, true);
kk.setUint16(14, kb, true);
kk.setUint32(16, kh, true);
kk.setUint32(20, ki, true);
kk.setUint32(24, ki, true);
kk.setUint16(28, kg.length, true);
kk.setUint16(30, 0, true);
kk.setUint16(32, 0, true);
kk.setUint16(34, 0, true);
kk.setUint16(36, 0, true);
kk.setUint32(38, 0, true);
kk.setUint32(42, ke, true);
kd.push(new Uint8Array(kk.buffer), kg);
ke += 30 + kg.length + ki;
}
const kl = kd.reduce((km, kn) => km + kn.length, 0);
const ko = new DataView(new ArrayBuffer(22));
ko.setUint32(0, 0x06054b50, true);
ko.setUint16(8, jR.length, true);
ko.setUint16(10, jR.length, true);
ko.setUint32(12, kl, true);
ko.setUint32(16, ke, true);
return new Blob([...kc, ...kd, new Uint8Array(ko.buffer)], { type: "application/zip" });
}
async function bytesOf(kp) {
if (kp instanceof Blob)
return new Uint8Array(await kp.arrayBuffer());
return new Uint8Array(await (await fetch(kp)).arrayBuffer());
}
function extOf(kq, kr) {
const ks = mimeOf(kq);
if (!ks)
return kr;
const kt = ks.split("/")[1] || "bin";
return "." + kt.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const ku = [];
const kv = new TextEncoder();
const kw = loadEntries();
const kx = new Set(kw.map((ky) => ky.ls).filter(Boolean));
let kz = 0;
let kA = 0;
for (const kB of kw) {
kA += 1;
const kC = "post_" + String(kA).padStart(4, "0");
if (kB.text)
ku.push(["posts/" + (kB.ls || kC + ".lt"), kv.encode(await sealText(kB.text))]);
if (kB.photo && !safeMedia(kB.photo, "image"))
kz += 1;
else if (kB.photo)
ku.push(["posts/" + kC + "_picture" + extOf(kB.photo, ".jpg"), await bytesOf(kB.photo)]);
if (kB.video && !safeMedia(kB.video, "video"))
kz += 1;
else if (kB.video)
ku.push(["posts/" + kC + "_video" + extOf(kB.video, ".mp4"), await bytesOf(kB.video)]);
if (kB.audio && !safeMedia(kB.audio, "audio"))
kz += 1;
else if (kB.audio)
ku.push(["posts/" + kC + "_sound" + extOf(kB.audio, ".mp3"), await bytesOf(kB.audio)]);
if (kB.pdf && !safePdf(kB.pdf))
kz += 1;
else if (kB.pdf)
ku.push(["posts/" + kC + "_pdf.pdf", await bytesOf(kB.pdf)]);
}
for (const kD of ["scripts", "LainArchive", "lm"]) {
let kE = [];
try {
kE = await LainDB.all(kD);
}
catch {
kE = [];
}
for (const [kF, kG] of kE) {
if (kD === "scripts" && kx.has(kF))
continue;
const kH = typeof kG === "string" ? kv.encode(kG) : await bytesOf(kG.data);
ku.push(["ScriptFiles/" + kD + "/" + kF, kH]);
}
}
return { files: ku, missing: kz };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kI) {
if (kI.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kI.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(kJ, kK, kL, kM) {
const kN = await crypto.subtle.importKey("raw", new TextEncoder().encode(kJ), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: kK, iterations: kL, hash: "SHA-256" }, kN, { name: "AES-GCM", length: 256 }, false, [kM]);
}
async function encryptBackup(kO, kP) {
const kQ = new Uint8Array(BACKUP_HEADER);
kQ.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(kQ.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(kQ.subarray(12, 28));
crypto.getRandomValues(kQ.subarray(28, 40));
const kR = await deriveBackupKey(kP, kQ.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const kS = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: kQ.subarray(28, 40), additionalData: kQ, tagLength: 128 }, kR, kO));
const kT = new Uint8Array(BACKUP_HEADER + kS.length);
kT.set(kQ, 0);
kT.set(kS, BACKUP_HEADER);
return kT;
}
async function decryptBackup(kU, kV) {
if (!isEncryptedBackup(kU))
throw new Error(t("notEncryptedBackup"));
const kW = new DataView(kU.buffer, kU.byteOffset, kU.byteLength);
const kX = kW.getUint32(8, false);
if (kX < BACKUP_MIN_ITERATIONS || kX > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const kY = kU.subarray(0, BACKUP_HEADER);
const kZ = await deriveBackupKey(kV, kU.subarray(12, 28), kX, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: kU.subarray(28, 40), additionalData: kY, tagLength: 128 }, kZ, kU.subarray(BACKUP_HEADER)));
}
catch {
const k_ = new Error(t("wrongPassword"));
k_.wrongPassword = true;
throw k_;
}
}
function askDialog(k$) {
const la = document.getElementById("dialogWrap");
const lb = document.getElementById("dialogCheck");
const lc = document.getElementById("dialogCheckRow");
const ld = document.getElementById("dialogPass");
const le = document.getElementById("dialogPass2");
const lf = document.getElementById("dialogPassWrap");
const lg = document.getElementById("dialogPass2Wrap");
const lh = [[document.getElementById("dialogEye"), ld], [document.getElementById("dialogEye2"), le]];
const li = document.getElementById("dialogNote");
const lj = document.getElementById("dialogError");
const lk = document.getElementById("dialogOk");
const ll = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = k$.title;
document.getElementById("dialogText").textContent = k$.text;
document.getElementById("dialogCheckLabel").textContent = k$.checkLabel || "";
lc.hidden = !k$.checkLabel;
lb.checked = !!k$.checkDefault;
lk.textContent = k$.okLabel;
ll.textContent = t("cancel");
const ln = () => (k$.checkLabel ? lb.checked : true);
const lo = () => {
const lp = ln();
ld.disabled = !lp;
le.disabled = !lp;
lf.hidden = !lp;
lg.hidden = !lp || !k$.passTwice;
if (!lp) {
ld.value = "";
le.value = "";
}
li.textContent = k$.checkLabel ? (lp ? k$.noteOn : k$.noteOff) : "";
lj.textContent = "";
};
const lq = () => lh.forEach(([lr, lt]) => { lt.type = "password"; lr.setAttribute("aria-pressed", "false"); lr.setAttribute("aria-label", lr === lh[0][0] ? t("showPassword") : t("showRepeated")); });
lq();
lo();
lj.textContent = k$.error || "";
return new Promise((lu) => {
const lv = () => lo();
const lw = (lx) => {
const [ly, lz] = lh.find(([lA]) => lA === lx.currentTarget);
const lB = lz.type === "password";
lz.type = lB ? "text" : "password";
ly.setAttribute("aria-pressed", lB ? "true" : "false");
ly.setAttribute("aria-label", (ly === lh[0][0] ? t(lB ? "hidePassword" : "showPassword") : t(lB ? "hideRepeated" : "showRepeated")));
};
const lC = () => {
if (!ln())
return lG({ password: "", encrypt: false });
if (ld.value.length < k$.minLength) {
lj.textContent = k$.tooShort;
return;
}
if (k$.passTwice && ld.value !== le.value) {
lj.textContent = t("passwordsDoNotMatch");
return;
}
lG({ password: ld.value, encrypt: true });
};
const lD = () => lG(null);
const lE = (lF) => {
if (lF.key === "Escape")
lD();
else if (lF.key === "Enter" && lF.target.tagName === "INPUT")
lC();
};
const lG = (lH) => {
la.hidden = true;
lh.forEach(([lI]) => lI.removeEventListener("click", lw));
lb.removeEventListener("change", lv);
lk.removeEventListener("click", lC);
ll.removeEventListener("click", lD);
la.removeEventListener("keydown", lE);
ld.value = "";
le.value = "";
lq();
lu(lH);
};
lh.forEach(([lJ]) => lJ.addEventListener("click", lw));
lb.addEventListener("change", lv);
lk.addEventListener("click", lC);
ll.addEventListener("click", lD);
la.addEventListener("keydown", lE);
la.hidden = false;
(ln() && !lf.hidden ? ld : lk).focus();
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
const lK = await askDialog(BACKUP_DIALOG);
if (!lK)
return;
try {
const { files: lL, missing: lM } = await backupFiles();
if (lL.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (lM)
alert(t(lM === 1 ? "missingOne" : "missingMany").replace("{n}", lM));
const lN = new Date();
const lO = (lP) => String(lP).padStart(2, "0");
const lQ = lO(lN.getDate()) + lO(lN.getMonth() + 1) + lN.getFullYear() + lO(lN.getHours()) + lO(lN.getMinutes()) + lO(lN.getSeconds());
const lR = makeZip(lL.map(([lS, lT]) => ({ name: lS, data: lT })));
let lU;
if (lK.encrypt) {
const lV = await encryptBackup(new Uint8Array(await lR.arrayBuffer()), lK.password);
lU = new File([lV], "lainBackup_" + lQ + ".enc", { type: "application/octet-stream" });
}
else {
lU = new File([lR], "lainBackup_" + lQ + ".zip", { type: "application/zip" });
}
await shareOrDownload(lU);
}
catch (lW) {
alert(t("backupFailed") + (lW && lW.message ? lW.message : lW));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(lX) {
const lY = new DataView(lX.buffer, lX.byteOffset, lX.byteLength);
const lZ = 1024 * 1024 * 1024;
let l_ = lZ;
let l$ = -1;
for (let ma = lX.length - 22; ma >= Math.max(0, lX.length - 22 - 65557); ma--) {
if (lY.getUint32(ma, true) === 0x06054b50) {
l$ = ma;
break;
}
}
if (l$ < 0)
throw new Error(t("notBackupZip"));
const mb = lY.getUint16(l$ + 10, true);
let mc = lY.getUint32(l$ + 16, true);
const md = new TextDecoder();
const me = new Map();
for (let mf = 0; mf < mb; mf++) {
if (lY.getUint32(mc, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mg = lY.getUint16(mc + 10, true);
const mh = lY.getUint32(mc + 20, true);
const mi = lY.getUint32(mc + 24, true);
if (mi > l_)
throw new Error(t("backupTooLarge"));
const mj = lY.getUint16(mc + 28, true);
const mk = lY.getUint16(mc + 30, true);
const ml = lY.getUint16(mc + 32, true);
const mm = lY.getUint32(mc + 42, true);
const mn = md.decode(lX.subarray(mc + 46, mc + 46 + mj));
mc += 46 + mj + mk + ml;
if (lY.getUint32(mm, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mo = mm + 30 + lY.getUint16(mm + 26, true) + lY.getUint16(mm + 28, true);
const mp = lX.subarray(mo, mo + mh);
if (mg === 0) {
l_ -= mp.length;
me.set(mn, mp);
}
else if (mg === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mq = new Blob([mp]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mr = [];
let mt = 0;
for (;;) {
const { done: mu, value: mv } = await mq.read();
if (mu)
break;
mt += mv.length;
if (mt > mi || mt > l_)
throw new Error(t("zipDamagedLarge"));
mr.push(mv);
}
l_ -= mt;
const mw = new Uint8Array(mt);
let mx = 0;
for (const my of mr) {
mw.set(my, mx);
mx += my.length;
}
me.set(mn, mw);
}
else
throw new Error(t("compressionUnsupported"));
}
return me;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mz) {
const mA = mz.slice(mz.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mA] || "application/octet-stream";
}
function bytesToDataUrl(mB, mC) {
return new Promise((mD, mE) => {
const mF = new FileReader();
mF.onload = () => mD(mF.result);
mF.onerror = () => mE(mF.error);
mF.readAsDataURL(new Blob([mB], { type: mC }));
});
}
async function restoreBackup(mG) {
try {
let mH = new Uint8Array(await mG.arrayBuffer());
if (isEncryptedBackup(mH)) {
const mI = new DataView(mH.buffer, mH.byteOffset, mH.byteLength).getUint32(8, false);
if (mI < BACKUP_MIN_ITERATIONS || mI > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let mJ = "";
for (;;) {
const mK = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: mJ });
if (!mK)
return;
try {
mH = await decryptBackup(mH, mK.password);
break;
}
catch (mL) {
if (!mL.wrongPassword)
throw mL;
mJ = mL.message;
}
}
}
const mM = await readZip(mH);
const mN = loadEntries();
const mO = new Set(mN.map((mP) => mP.ls).filter(Boolean));
const mQ = new TextDecoder();
const mR = [];
const mS = [];
const mT = new Map();
const mU = [];
let mV = 0;
const mW = (mX) => {
if (!mT.has(mX))
mT.set(mX, { id: mX, text: "", media: {} });
return mT.get(mX);
};
for (const [mY, mZ] of mM) {
let m_;
if (mY.includes("..") || mY.startsWith("/")) {
mV += 1;
continue;
}
if ((m_ = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(mY))) {
const m$ = mY.slice(6);
if (mO.has(m$))
continue;
const na = m_[1], nb = m_[2];
const nc = new Date(+na.slice(4), +na.slice(2, 4) - 1, +na.slice(0, 2), +nb.slice(0, 2), +nb.slice(2, 4), +nb.slice(4, 6));
const nd = mQ.decode(mZ);
mR.push([m$, nd]);
mS.push({ time: now(nc), text: await openText(nd), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: m$ });
}
else if ((m_ = /^posts\/(post_\d{4})\.lt$/.exec(mY))) {
mW(m_[1]).text = mQ.decode(mZ);
}
else if ((m_ = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(mY))) {
mW(m_[1]).media[m_[2]] = { bytes: mZ, name: mY.slice(mY.lastIndexOf("/") + 1) };
}
else if ((m_ = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(mY))) {
mU.push([m_[2], m_[1], mZ]);
}
else {
mV += 1;
}
}
const ne = [];
for (const nf of [...mT.keys()].sort()) {
const ng = mT.get(nf);
const nh = { time: now(), text: await openText(ng.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const ni = ng.media;
if (ni.picture)
nh.photo = await bytesToDataUrl(ni.picture.bytes, backupMime(ni.picture.name));
if (ni.video)
nh.video = await bytesToDataUrl(ni.video.bytes, backupMime(ni.video.name));
if (ni.sound) {
nh.audio = await bytesToDataUrl(ni.sound.bytes, backupMime(ni.sound.name));
nh.audioName = ni.sound.name;
}
if (ni.pdf) {
nh.pdf = await bytesToDataUrl(ni.pdf.bytes, "application/pdf");
nh.pdfName = "PDF from backup";
}
ne.push(nh);
}
let nj = 0;
for (const [nk, nm] of mR) {
await LainDB.put(nk, nm, "scripts");
nj += 1;
}
for (const [nn, no, np] of mU) {
const nq = await LainDB.get(nn, no).catch(() => undefined);
if (nq !== undefined)
continue;
if (no === "lm")
await LainDB.put(nn, { mime: backupMime(nn), data: new Blob([np], { type: backupMime(nn) }) }, "lm");
else
await LainDB.put(nn, mQ.decode(np), no);
nj += 1;
}
const nr = [...mS, ...ne];
if (nr.length > 0) {
if (!saveEntries(mN.concat(nr), () => renderList()))
return;
renderList();
}
const ns = [];
ns.push(t(nr.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nr.length));
ns.push(t(nj === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nj));
if (mV)
ns.push(t(mV === 1 ? "skippedOne" : "skippedMany").replace("{n}", mV));
alert(ns.join(", ") + ".");
}
catch (nt) {
alert(t("restoreFailed") + (nt && nt.message ? nt.message : nt));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nu = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nu)
restoreBackup(nu);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nv, nw) {
return { mime: mimeOf(nv) || nw, data: nv };
}
const lmAddresses = new Map();
function lmAddress(nx, ny) {
if (!lmAddresses.has(nx)) {
const nz = URL.createObjectURL(ny);
lmAddresses.set(nx, nz);
mediaInfo.set(nz, { key: nx, mime: ny.type, blob: ny });
}
return lmAddresses.get(nx);
}
function codeBlocksOf(nA) {
const nB = String(nA || "").split("\n");
const nC = [];
for (let nD = 0; nD < nB.length; nD++) {
if (nB[nD].trim() !== "{{")
continue;
const nE = nB.findIndex((nF, nG) => nG > nD && nF.trim() === "}}");
if (nE > nD) {
nC.push(nB.slice(nD + 1, nE).join("\n"));
nD = nE;
}
}
return nC;
}
async function groupRows(nH) {
const nI = SCRIPT_GROUPS[nH];
let nJ = [];
try {
nJ = await LainDB.all(nI.store);
}
catch {
nJ = [];
}
if (nI.ending)
nJ = nJ.filter(([nK]) => nK.endsWith(nI.ending));
const nL = new Set(loadEntries().filter((nM) => nM.ls && capsuleLocked(nM.text)).map((nN) => nN.ls));
nJ = nJ.filter(([nO]) => !nL.has(nO));
nJ = await Promise.all(nJ.map(async ([nP, nQ]) => [nP, typeof nQ === "string" ? await openText(nQ) : nQ]));
nJ = nJ.map(([nR, nS]) => [nR, nS && nS.data instanceof Blob ? { mime: nS.mime, data: lmAddress(nR, nS.data) } : nS]);
nJ.sort((nT, nU) => (lsSortKey(nT[0]) < lsSortKey(nU[0]) ? 1 : -1));
if (nH !== "media" && nH !== "codes")
return nJ;
const nV = [];
for (const nW of loadEntries().reverse()) {
if (capsuleLocked(nW.text))
continue;
const nX = nW.time || "";
if (nH === "codes") {
codeBlocksOf(nW.text).forEach((nY) => nV.push(["Code in post " + nX + ".lc", nY]));
continue;
}
if (safeMedia(nW.photo, "image"))
nV.push(["Picture in post " + nX, mediaValue(nW.photo, "image/jpeg")]);
if (safeMedia(nW.video, "video"))
nV.push(["Video in post " + nX, Object.assign(mediaValue(nW.video, "video/mp4"), { thumb: nW.videoThumb || null })]);
if (safePdf(nW.pdf))
nV.push(["PDF in post " + nX, mediaValue(nW.pdf, "application/pdf")]);
if (safeMedia(nW.audio, "audio"))
nV.push(["Music in post " + nX, Object.assign(mediaValue(nW.audio, "audio/mpeg"), { thumb: nW.audioCover || null })]);
}
return [...nV, ...nJ];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((nZ, n_) => {
nZ.forEach((n$) => {
if (!n$.isIntersecting)
return;
n_.unobserve(n$.target);
n$.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(oa, ob) {
return new Promise((oc, od) => {
const oe = new Image();
oe.onload = () => {
const of = Math.min(1, ob / Math.max(oe.width, oe.height));
const og = document.createElement("canvas");
og.width = Math.max(1, Math.round(oe.width * of));
og.height = Math.max(1, Math.round(oe.height * of));
og.getContext("2d").drawImage(oe, 0, 0, og.width, og.height);
oc(og.toDataURL("image/jpeg", 0.8));
};
oe.onerror = () => od(new Error("no picture"));
oe.src = oa;
});
}
function thumbOf(oh) {
if (!thumbCache.has(oh.data)) {
const oi = String(oh.mime || "");
let oj;
if (oi.startsWith("image/"))
oj = Promise.resolve(oh.data);
else if (oi.startsWith("video/"))
oj = oh.thumb ? Promise.resolve(oh.thumb) : posterFor(oh.data).catch(() => videoPlaceholder());
else if (oi.startsWith("audio/"))
oj = oh.thumb ? Promise.resolve(oh.thumb) : audioPlaceholder();
else
oj = lainPdfCache.has(oh.data) ? Promise.resolve(lainPdfCache.get(oh.data)) : renderFirstPage(oh.data).then((ol) => { lainPdfCache.set(oh.data, ol); return ol; });
const om = oj.then((oo) => scaleTo(oo, 120));
om.catch(() => thumbCache.delete(oh.data));
thumbCache.set(oh.data, om);
}
return thumbCache.get(oh.data);
}
function makeThumb(op) {
const oq = document.createElement("div");
oq.className = "scriptThumb";
oq.setAttribute("aria-hidden", "true");
const or = String(op.mime || "").startsWith("video/") ? t("kindVideo") : String(op.mime || "").startsWith("image/") ? t("kindPicture") : String(op.mime || "").startsWith("audio/") ? t("music") : "PDF";
oq.__run = () => {
thumbOf(op).then((os) => {
const ot = document.createElement("img");
ot.alt = "";
ot.src = os;
oq.replaceChildren(ot);
}).catch(() => { oq.textContent = or; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(oq);
else
oq.__run();
return oq;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(ou) {
let ov = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(ou);
if (ov)
return { d: +ov[1], m: +ov[2], y: +ov[3] };
ov = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(ou);
if (ov)
return { d: +ov[1], m: MONTHS.indexOf(ov[2]) + 1, y: +ov[3] };
return null;
}
function previewOf(ow, ox) {
if (typeof ox === "object") {
const oy = String(ox.mime || "");
return oy.startsWith("video/") ? t("kindVideo") : oy.startsWith("image/") ? t("kindPicture") : oy.startsWith("audio/") ? t("music") : "PDF";
}
const oz = String(ox).split("\n").map((oA) => oA.trim()).filter((oB) => oB && oB !== "{{" && oB !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oC = oz || "(empty)";
return ow.endsWith(".lc") ? t("codeColon") + oC : oC;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oD of Object.keys(SCRIPT_GROUPS)) {
const oE = (await groupRows(oD)).length;
const oF = document.createElement("button");
oF.type = "button";
oF.className = "scriptGroup";
oF.textContent = SCRIPT_GROUPS[oD].title + " (" + oE + ")";
oF.addEventListener("click", () => { scriptsGroup = oD; fillScripts(); });
scriptsList.appendChild(oF);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oG = await groupRows(scriptsGroup);
if (oG.length === 0) {
const oH = document.createElement("div");
oH.className = "scriptsEmpty";
oH.textContent = t("noFilesHere");
scriptsList.appendChild(oH);
}
let oI = null;
let oJ = null;
for (const [oK, oL] of oG) {
const oM = dayOf(oK);
if (oM) {
if (oM.y !== oI) {
const oN = document.createElement("div");
oN.className = "yearMark";
oN.textContent = String(oM.y);
scriptsList.appendChild(oN);
oI = oM.y;
oJ = null;
}
const oO = oM.y * 10000 + oM.m * 100 + oM.d;
if (oO !== oJ) {
const oP = document.createElement("div");
oP.className = "dayMark";
oP.textContent = dayOnScreen(oM.y, oM.m, oM.d);
scriptsList.appendChild(oP);
oJ = oO;
}
}
const oQ = typeof oL === "object";
const oR = document.createElement("div");
oR.className = oQ ? "scriptRow mediaRow" : "scriptRow";
const oS = document.createElement("div");
oS.className = "scriptMain";
oS.addEventListener("click", () => {
if (oQ)
openMediaFile(oK, oL);
else
openScriptFile(oK, oL);
});
const oT = document.createElement("div");
oT.className = "scriptPreview";
oT.textContent = previewOf(oK, oL);
const oU = document.createElement("span");
oU.className = "scriptName";
oU.textContent = oK;
oS.append(oT, oU);
const oV = document.createElement("span");
oV.className = "md-codeTools";
const oW = document.createElement("button");
oW.type = "button";
oW.setAttribute("aria-label", t("downloadWord") + oK);
oW.innerHTML = CODE_ICON_DOWNLOAD;
oW.addEventListener("click", async () => {
if (oQ) {
const oX = await (await fetch(oL.data)).blob();
shareOrDownload(new File([oX], oK, { type: oL.mime }));
}
else {
shareOrDownload(new File([oL], oK, { type: "text/plain" }));
}
});
oV.appendChild(oW);
if (oQ)
oR.append(makeThumb(oL));
oR.append(oS, oV);
scriptsList.appendChild(oR);
}
}
function openScriptFile(oY, oZ) {
const o_ = document.createElement("div");
o_.className = "text";
const o$ = document.createElement("div");
o$.className = "scriptFileTitle";
o$.textContent = oY;
o_.appendChild(o$);
if (oY.endsWith(".lc")) {
const pa = document.createElement("code");
pa.textContent = String(oZ);
const pb = document.createElement("pre");
pb.className = "md-code language-arm";
pb.appendChild(pa);
o_.appendChild(codeBox(pb, pa));
}
else {
renderLainScript(o_, String(oZ));
}
openFullPanel(o_);
}
function openMediaFile(pc, pd) {
const pe = document.createElement("div");
pe.className = "text";
const pf = document.createElement("div");
pf.className = "scriptFileTitle";
pf.textContent = pc;
pe.appendChild(pf);
if (pd.mime.startsWith("video/")) {
const pg = document.createElement("video");
pg.className = "codeFullMedia";
pg.controls = true;
pg.playsInline = true;
pg.src = videoSrc(pd.data);
pe.appendChild(pg);
}
else if (pd.mime.startsWith("image/")) {
const ph = document.createElement("img");
ph.className = "codeFullMedia";
ph.alt = pc;
ph.src = pd.data;
pe.appendChild(ph);
}
else if (pd.mime.startsWith("audio/")) {
const pi = document.createElement("audio");
pi.controls = true;
pi.src = videoSrc(pd.data);
pe.appendChild(pi);
}
else if (pd.mime === "application/pdf") {
const pj = document.createElement("iframe");
pj.className = "scriptPdf";
pj.title = pc;
pj.src = pd.data;
pe.appendChild(pj);
}
else {
const pk = document.createElement("p");
pk.textContent = t("fileNotShown");
pe.appendChild(pk);
}
openFullPanel(pe);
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
const pl = txtInput.files[0];
txtInput.value = "";
if (!pl)
return;
scriptsMsg.textContent = "";
const pm = fileKind(pl);
if (!pm) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pl.size > pm.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pm.max / (1024 * 1024) * 10) / 10);
return;
}
if (pm.text) {
const pn = new Uint8Array(await pl.slice(0, 8192).arrayBuffer());
if (pn.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pl.slice(0, 16).arrayBuffer()), pm.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pm.mime);
return;
}
try {
const po = lsNameNow(pm.ext);
if (pm.ext === ".lm") {
await LainDB.put(po, { mime: pm.mime, data: new Blob([pl], { type: pm.mime }) }, "lm");
}
else {
await LainDB.put(po, await pl.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pp) => {
pp.stopPropagation();
const pq = plusMenu.hidden;
plusMenu.hidden = !pq;
plusBtn.setAttribute("aria-expanded", String(pq));
closeSettings();
});
plusMenu.addEventListener("click", (pr) => {
if (pr.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (ps) => {
if (!plusMenu.contains(ps.target) && ps.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const pu = document.getElementById("capsuleWrap");
const pv = document.getElementById("capsuleDate");
const pw = document.getElementById("capsuleTime");
const px = document.getElementById("capsuleError");
const py = document.getElementById("capsuleOk");
const pz = document.getElementById("capsuleRemove");
const pA = document.getElementById("capsuleCancel");
const pB = capsuleOf(messageBox.value);
pv.value = (pB ? pB.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pw.value = pB && pB.hasTime ? pB.opens.toTimeString().slice(0, 5) : "00:00";
pz.hidden = !pB;
px.textContent = "";
const pC = () => {
pu.hidden = true;
py.removeEventListener("click", pD);
pz.removeEventListener("click", pG);
pA.removeEventListener("click", pC);
};
const pD = () => {
const pE = visibleText(messageBox.value);
if (!pE.trim()) {
px.textContent = t("writeThenTime");
return;
}
const pF = new Date(pv.value + "T" + (pw.value || "00:00"));
if (!pv.value || isNaN(pF.getTime())) {
px.textContent = t("chooseDate");
return;
}
if (pF.getTime() <= Date.now()) {
px.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pv.value + (pw.value ? " " + pw.value : "") + "]\n" + pE;
messageBox.dispatchEvent(new Event("input"));
pC();
};
const pG = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pC();
};
py.addEventListener("click", pD);
pz.addEventListener("click", pG);
pA.addEventListener("click", pC);
pu.hidden = false;
pv.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pH) {
const pI = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pH || "");
if (!pI)
return null;
const pJ = MONTH_NAMES.findIndex((pK) => pK.slice(0, 3) === pI[2].slice(0, 3));
return pJ < 0 ? null : { year: +pI[3], month: pJ };
}
function bookEl(pL, pM, pN) {
const pO = document.createElement(pL);
if (pM)
pO.className = pM;
if (pN !== undefined)
pO.textContent = pN;
return pO;
}
async function printMonthlyBook(pP) {
const [pQ, pR] = pP.split("-").map(Number);
const pS = loadEntries().filter((pT) => {
const pU = monthOfTime(pT.time);
return pU && pU.year === pQ && pU.month === pR - 1 && !capsuleLocked(pT.text);
});
const pV = document.getElementById("bookError");
if (!pS.length) {
pV.textContent = t("noPostsIn").replace("{m}", monthOnScreen(pR - 1)).replace("{y}", pQ);
return false;
}
const pW = document.getElementById("bookView");
pW.textContent = "";
const pX = bookEl("div", "bookCover");
pX.appendChild(bookEl("h1", "", "Wired"));
pX.appendChild(bookEl("h2", "", monthOnScreen(pR - 1) + " " + pQ));
pX.appendChild(bookEl("p", "", pS.length + (pS.length === 1 ? t("postOne") : t("postMany"))));
pW.appendChild(pX);
const pY = [];
for (const pZ of pS) {
const p_ = bookEl("div", "bookPost");
p_.appendChild(bookEl("div", "bookDate", timeOnScreen(pZ.time)));
const p$ = visibleText(pZ.text);
if (p$)
p_.appendChild(bookEl("div", "bookText", p$));
const qa = safeMedia(pZ.photo, "image");
if (qa) {
const qb = document.createElement("img");
qb.src = qa;
qb.alt = t("photoFromPost");
pY.push(qb);
p_.appendChild(qb);
}
const qc = [];
if (safeMedia(pZ.video, "video"))
qc.push(t("videoNotPrinted"));
if (safeMedia(pZ.audio, "audio"))
qc.push(t("musicNotPrinted"));
if (safePdf(pZ.pdf))
qc.push(t("pdfNotPrinted"));
if (qc.length)
p_.appendChild(bookEl("div", "bookNote", qc.join(" \u00B7 ")));
pW.appendChild(p_);
}
await Promise.all(pY.map((qd) => (qd.decode ? qd.decode().catch(() => { }) : Promise.resolve())));
const qe = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
pW.textContent = "";
window.removeEventListener("afterprint", qe);
};
window.addEventListener("afterprint", qe);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qf = document.getElementById("bookWrap");
const qg = document.getElementById("bookMonth");
const qh = document.getElementById("bookError");
const qi = document.getElementById("bookOk");
const qj = document.getElementById("bookCancel");
const qk = new Date();
qg.value = qk.getFullYear() + "-" + String(qk.getMonth() + 1).padStart(2, "0");
qh.textContent = "";
qf.hidden = false;
const ql = () => {
qf.hidden = true;
qi.removeEventListener("click", qm);
qj.removeEventListener("click", ql);
};
const qm = async () => {
if (!qg.value) {
qh.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qg.value))
ql();
};
qi.addEventListener("click", qm);
qj.addEventListener("click", ql);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TRANSFER_HEADER = "WIRED2";
const TRANSFER_INTERVAL_MS = 700;
function durationText(qn) {
const qo = Math.max(0, Math.round(qn));
if (qo < 60)
return t("lessThanMinute");
const qp = Math.floor(qo / 3600);
const qq = Math.round((qo % 3600) / 60);
const qs = (qt, qu, qv) => (qt === 1 ? t(qu) : t(qv)).replace("{n}", qt);
if (qp === 0)
return qs(qq, "aboutMinuteOne", "aboutMinuteMany");
const qw = qq === 60 ? [qp + 1, 0] : [qp, qq];
return qs(qw[0], "aboutHourOne", "aboutHourMany") + (qw[1] ? " " + qs(qw[1], "minuteOne", "minuteMany") : "");
}
async function transferCodes(qx) {
const { files: qy } = await backupFiles();
const qz = makeZip(qy.map(([qA, qB]) => ({ name: qA, data: qB })));
const qC = await encryptBackup(new Uint8Array(await qz.arrayBuffer()), qx);
const qD = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qE) => "0123456789abcdefghijklmnopqrstuvwxyz"[qE % 36]).join("");
const qF = Math.max(1, Math.ceil(qC.length / TRANSFER_CHUNK));
const qG = [];
for (let qH = 0; qH < qF; qH++) {
const qI = new TextEncoder().encode(TRANSFER_HEADER + "|" + qD + "|" + (qH + 1) + "|" + qF + "|");
const qJ = qC.subarray(qH * TRANSFER_CHUNK, (qH + 1) * TRANSFER_CHUNK);
const qK = new Uint8Array(qI.length + qJ.length);
qK.set(qI, 0);
qK.set(qJ, qI.length);
qG.push(qK);
}
return qG;
}
function codeImage(qL) {
let qM = "";
for (const qN of qL)
qM += String.fromCharCode(qN);
const qO = qrcode(0, "L");
qO.addData(qM, "Byte");
qO.make();
return qO.createDataURL(6, 4);
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js"].map((qP) => new Promise((qQ, qR) => {
const qS = document.createElement("script");
qS.src = qP;
qS.onload = qQ;
qS.onerror = () => qR(new Error("Could not load " + qP));
document.head.appendChild(qS);
}))).catch((qT) => { qrLibsReady = null; throw qT; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const qU = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!qU)
return;
let qV;
try {
await loadQrLibs();
qV = await transferCodes(qU.password);
}
catch (qW) {
alert(t("couldNotMakeCodes") + (qW && qW.message ? qW.message : qW));
return;
}
const qX = durationText(qV.length * TRANSFER_INTERVAL_MS / 1000);
document.getElementById("transferEstimate").textContent = t(qV.length === 1 ? "wholeOne" : "wholeText").replace("{t}", qX).replace("{n}", qV.length);
if (qV.length > 400 && !confirm(t("confirmTransfer").replace("{n}", qV.length).replace("{t}", qX)))
return;
const qY = document.getElementById("transferView");
const qZ = document.getElementById("transferImg");
const q_ = document.getElementById("transferCount");
const q$ = document.getElementById("transferPlay");
let ra = 0;
let rb = null;
const rc = (rd) => {
ra = (rd + qV.length) % qV.length;
qZ.src = codeImage(qV[ra]);
const rf = durationText((qV.length - ra - 1) * TRANSFER_INTERVAL_MS / 1000);
q_.textContent = t("codeCount").replace("{i}", ra + 1).replace("{n}", qV.length) + (ra + 1 < qV.length ? " \u00B7 " + t("leftText").replace("{t}", rf) : "");
};
const rg = () => { rb = setInterval(() => rc(ra + 1), TRANSFER_INTERVAL_MS); q$.textContent = t("pause"); };
const rh = () => { clearInterval(rb); rb = null; q$.textContent = t("play"); };
const ri = () => { rh(); qY.hidden = true; qZ.removeAttribute("src"); };
document.getElementById("transferPrev").onclick = () => { rc(ra - 1); };
document.getElementById("transferNext").onclick = () => { rc(ra + 1); };
q$.onclick = () => (rb ? rh() : rg());
document.getElementById("transferClose").onclick = ri;
qY.hidden = false;
rc(0);
rg();
}
async function openReceiveDevice() {
closeSettings();
const rj = document.getElementById("receiveView");
const rk = document.getElementById("receiveVideo");
const rl = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (rm) {
alert(t("cannotUseCamera"));
return;
}
let rn;
try {
rn = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const ro = document.createElement("canvas");
const rp = ro.getContext("2d", { willReadFrequently: true });
const rq = new Map();
let rr = 0;
let rs = null;
let rt = 0;
let ru = true;
const rv = () => {
ru = false;
rn.getTracks().forEach((rw) => rw.stop());
rk.srcObject = null;
rj.hidden = true;
};
document.getElementById("receiveClose").onclick = rv;
const rx = async () => {
rv();
let ry;
try {
const rz = [...rq.keys()].sort((rA, rB) => rA - rB).map((rC) => rq.get(rC));
ry = new Uint8Array(rz.reduce((rD, rE) => rD + rE.length, 0));
let rF = 0;
for (const rG of rz) {
ry.set(rG, rF);
rF += rG.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([ry], "transfer.enc", { type: "application/octet-stream" }));
};
const rH = (rI) => {
const rJ = Uint8Array.from(rI);
const rK = [];
for (let rL = 0; rL < rJ.length && rK.length < 4; rL++)
if (rJ[rL] === 124)
rK.push(rL);
if (rK.length < 4)
return;
const rM = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|$/.exec(new TextDecoder().decode(rJ.subarray(0, rK[3] + 1)));
if (!rM)
return;
const rN = +rM[2];
const rO = +rM[3];
if (rs === null) {
rs = rM[1];
rt = rO;
}
else if (rM[1] !== rs) {
rl.textContent = t("anotherSet");
return;
}
if (rO !== rt || rN < 1 || rN > rt)
return;
if (rq.has(rN))
return;
rq.set(rN, Uint8Array.from(rJ.subarray(rK[3] + 1)));
if (rq.size === 1)
rr = Date.now();
const rP = (Date.now() - rr) / 1000;
const rQ = rq.size >= 3 && rq.size < rt ? " " + t("aboutLeft").replace("{t}", durationText((rt - rq.size) * rP / rq.size)) : "";
rl.textContent = t("receivedText").replace("{k}", rq.size).replace("{n}", rt) + rQ;
if (rq.size === rt)
rx();
};
rj.hidden = false;
rl.textContent = t("lookingForCodes");
rk.srcObject = rn;
try {
await rk.play();
}
catch { }
const rR = () => {
if (!ru)
return;
if (rk.readyState >= 2 && rk.videoWidth) {
const rS = Math.min(1, 640 / rk.videoWidth);
ro.width = Math.round(rk.videoWidth * rS);
ro.height = Math.round(rk.videoHeight * rS);
rp.drawImage(rk, 0, 0, ro.width, ro.height);
const rT = rp.getImageData(0, 0, ro.width, ro.height);
const rU = jsQR(rT.data, rT.width, rT.height);
if (rU && rU.binaryData)
rH(rU.binaryData);
}
setTimeout(rR, 250);
};
rR();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (rV) => {
if (rV.target.closest(".langRow"))
return;
if (rV.target.closest("a[download]"))
return;
if (rV.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const rW = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!rW)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(rW);
});
fileInput.addEventListener("change", async () => {
const rX = fileInput.files && fileInput.files[0];
if (!rX)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (rX.type === "application/pdf") {
if (rX.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(rX);
currentPdfName = rX.name;
previewPdfName.textContent = rX.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(rX)) {
await attachSound(rX);
return;
}
if (rX.type.startsWith("video/")) {
if (rX.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const rY = await fileToDataUrl(rX);
let rZ = null;
try {
rZ = await withTimeout(videoThumbnail(rX), 5000);
}
catch {
rZ = null;
}
currentVideo = rY;
currentVideoThumb = rZ;
previewVideo.src = videoSrc(rY);
if (rZ)
previewVideo.poster = rZ;
else {
previewVideo.removeAttribute("poster");
posterFor(rY).catch(() => videoPlaceholder()).then((r_) => { if (currentVideo === rY)
previewVideo.poster = r_; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(rX);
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
const r$ = messageBox.value.trim();
if (!r$ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const sa = loadEntries();
if (editIndex !== null && !sa[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const sb = composerDraft();
const sc = Object.assign({ time: now(), text: r$, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const sd = editIndex !== null ? sa[editIndex] : null;
let se = null;
if (editIndex !== null && sa[editIndex]) {
const sf = sa[editIndex];
const sg = (sf.text || "") !== (r$ || "") || (sf.photo || null) !== (currentPhoto || null) || (sf.video || null) !== (currentVideo || null) || (sf.pdf || null) !== (currentPdf || null) || (sf.audio || null) !== (currentAudio || null);
if (sg) {
sc.edited = true;
sa[editIndex] = sc;
se = sd;
}
}
else {
sa.push(sc);
}
if (sa.includes(sc) && !!r$ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
sc.ls = lsNameNow();
if (!saveEntries(sa, () => { restoreDraft(sb); renderList(); }))
return false;
if (sa.includes(sc) && (sc.ls || se))
keepTextFile(sc, se);
clearComposer();
renderList(sa);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(sh) {
editIndex = sh.editIndex;
messageBox.value = sh.text;
currentPhoto = sh.photo;
currentVideo = sh.video;
currentVideoThumb = sh.videoThumb;
currentPdf = sh.pdf;
currentPdfName = sh.pdfName;
currentAudio = sh.audio;
currentAudioMeta = sh.audioMeta;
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
openEditor(sh.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((si) => {
for (const sj of si)
for (const sk of sj)
lsNames.add(sk);
}).catch(() => { });
async function moveMediaToBlobs(sl) {
for (const sm of sl) {
if (typeof sm[1] !== "string" || !sm[1].startsWith("data:"))
continue;
sm[1] = dataUrlToBlob(sm[1]);
await LainDB.put(sm[0], sm[1]).catch(() => { });
}
let sn = [];
try {
sn = await LainDB.all("lm");
}
catch {
sn = [];
}
for (const [so, sp] of sn) {
if (!sp || typeof sp.data !== "string" || !sp.data.startsWith("data:"))
continue;
await LainDB.put(so, { mime: sp.mime, data: dataUrlToBlob(sp.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (sq) => {
if (sq) {
mediaOk = true;
await moveMediaToBlobs(sq);
for (const [sr, ss] of sq) {
if (ss instanceof Blob)
addMedia(sr, ss);
}
}
try {
await startPosts(sq);
}
catch {
postsBackend = "local";
}
renderList();
});
