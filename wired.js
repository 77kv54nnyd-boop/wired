const APP_VERSION = "0.1.211";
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
function linkPreviewFor(hO) {
const hP = /https:\/\/[^\s<>"']+/.exec(hO || "");
if (!hP)
return null;
const hQ = hP[0].replace(/[.,;:!?)]+$/, "");
let hR = "";
try {
hR = new URL(hQ).hostname;
}
catch (hS) {
return null;
}
if (!hR)
return null;
const hT = document.createElement("div");
hT.className = "linkPreview";
const hU = document.createElement("a");
hU.className = "linkPreviewPic";
hU.href = hQ;
hU.target = "_blank";
hU.rel = "noopener noreferrer";
hU.setAttribute("aria-label", t("openLink"));
const hV = document.createElement("img");
hV.src = "link-default.png";
hV.alt = "";
hV.width = 1200;
hV.height = 630;
hV.loading = "lazy";
hU.appendChild(hV);
const hW = document.createElement("a");
hW.className = "linkPreviewDomain";
hW.href = hQ;
hW.target = "_blank";
hW.rel = "noopener noreferrer";
hW.textContent = hR;
hT.append(hU, hW);
return hT;
}
function renderList(hX) {
stopAudioTrack();
const hY = hX || loadEntries();
nextCapsuleAt = Math.min(...hY.map((hZ) => { const h_ = capsuleOf(hZ.text); return h_ && Date.now() < h_.opens.getTime() ? h_.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (hY.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const h$ = document.createDocumentFragment();
hY.map((ia, ib) => ({ e: ia, i: ib })).forEach(({ e: ic, i: ie }) => {
const ig = document.createElement("div");
ig.className = "entry";
const ih = capsuleOf(ic.text);
if (ih && capsuleLocked(ic.text)) {
const ii = isSealed(ic.text);
ig.classList.add("locked");
ig.appendChild(userPostHeader({ time: ic.time, edited: ic.edited }));
const ij = document.createElement("div");
ij.className = "capsuleNote";
ij.textContent = ii && Date.now() >= ih.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(ih.opens);
ig.appendChild(ij);
h$.appendChild(makeSwipeable(ig, () => deleteEntry(ie), () => { if (!ii)
editEntry(ie); }));
return;
}
ig.appendChild(userPostHeader(Object.assign({}, ic, { text: visibleText(ic.text) })));
if (safeMedia(ic.photo, "image")) {
const ik = document.createElement("img");
ik.src = safeMedia(ic.photo, "image");
ik.alt = t("photoInPost");
ik.className = "postMedia";
ig.classList.add("hasMedia");
ig.appendChild(ik);
}
if (safeMedia(ic.video, "video")) {
const il = document.createElement("video");
il.src = videoSrc(safeMedia(ic.video, "video"));
il.controls = true;
il.preload = "metadata";
if (safeMedia(ic.videoThumb, "image"))
il.poster = safeMedia(ic.videoThumb, "image");
else
queuePoster(il, safeMedia(ic.video, "video"));
il.playsInline = true;
il.className = "postVideo postMedia";
ig.classList.add("hasMedia");
ig.appendChild(il);
}
const im = pdfLinkFor(ic);
if (im) {
ig.appendChild(pdfPreviewFor(ic));
ig.appendChild(im);
}
const io = audioCardFor(ic);
if (io)
ig.appendChild(io);
const ip = visibleText(ic.text);
if (!safeMedia(ic.photo, "image") && !safeMedia(ic.video, "video")) {
const iq = linkPreviewFor(ip);
if (iq)
ig.appendChild(iq);
}
if (ip) {
const ir = document.createElement("div");
ir.className = "text";
renderLainScript(ir, ip);
ig.appendChild(ir);
ig.appendChild(userPostFooter(ip));
}
if (ic.emojis && ic.emojis.length) {
const is = document.createElement("div");
is.className = "emojis";
is.textContent = ic.emojis.join(" ");
ig.appendChild(is);
}
h$.appendChild(makeSwipeable(ig, () => deleteEntry(ie), () => editEntry(ie)));
});
postList.appendChild(h$);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iu) {
editArea.value = iu;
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
function editEntry(iw) {
const ix = loadEntries()[iw];
if (!ix)
return;
editIndex = iw;
const iy = [ix.text || "", ...(ix.emojis || [])].filter(Boolean).join(" ");
currentPhoto = ix.photo || null;
currentVideo = ix.video || null;
currentVideoThumb = safeMedia(ix.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(ix.pdf) || null;
currentPdfName = ix.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(ix.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: ix.audioName || "", title: ix.audioTitle || "", artist: ix.audioArtist || "", album: ix.audioAlbum || "", year: ix.audioYear || "", duration: ix.audioDuration || 0, cover: safeMedia(ix.audioCover, "image") || null } : null;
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
openEditor(iy);
}
function deleteEntry(iz) {
const iA = loadEntries();
const iB = iA[iz];
iA.splice(iz, 1);
const iC = () => { if (iB && iB.ls)
LainDB.del(iB.ls, "scripts").catch(() => { }); };
saveEntries(iA, () => renderList(), iC);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iD = messageBox.scrollHeight;
const iE = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iD, iE) + "px";
messageBox.style.overflowY = iD > iE ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iF = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iF;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iG) {
const iH = iG || new Date();
const iI = iH.toLocaleDateString("en-GB", { weekday: "short" });
const iJ = iH.toLocaleDateString("en-GB", { month: "short" });
const iK = iH.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return iI + " " + iH.getDate() + ". " + iJ + " " + iH.getFullYear() + " @ " + iK;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(iL) { return iL.charAt(0).toUpperCase() + iL.slice(1); }
function dateTextOnScreen(iM) {
if (isEnglish())
return now(iM);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(iM);
}
function timeOnScreen(iN) {
const iO = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(iN || "");
const iP = iO ? MONTHS_EN.indexOf(iO[2]) : -1;
if (!iO || iP < 0 || isEnglish())
return iN;
const iQ = (+iO[4] % 12) + (iO[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+iO[3], iP, +iO[1], iQ, +iO[5]));
}
function monthOnScreen(iR) {
if (isEnglish())
return MONTH_NAMES[iR];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, iR, 1)));
}
function dayOnScreen(iS, iT, iU) {
if (isEnglish())
return iU + " " + MONTHS_EN[iT - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(iS, iT - 1, iU));
}
function shrinkPhoto(iV) {
return new Promise((iW, iX) => {
const iY = URL.createObjectURL(iV);
const iZ = new Image();
iZ.onload = () => {
const i_ = 900;
const i$ = Math.min(1, i_ / Math.max(iZ.width, iZ.height));
const ja = document.createElement("canvas");
ja.width = Math.round(iZ.width * i$);
ja.height = Math.round(iZ.height * i$);
const jb = ja.getContext("2d");
jb.fillStyle = "#ffffff";
jb.fillRect(0, 0, ja.width, ja.height);
jb.drawImage(iZ, 0, 0, ja.width, ja.height);
URL.revokeObjectURL(iY);
iW(ja.toDataURL("image/jpeg", 0.8));
};
iZ.onerror = () => { URL.revokeObjectURL(iY); iX(); };
iZ.src = iY;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jc = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jc && !searchOnlyEdited)
return;
const jd = loadEntries().map((je, jf) => ({ e: je, i: jf })).filter(({ e: jg }) => {
if (searchOnlyEdited && !jg.edited)
return false;
if (capsuleLocked(jg.text))
return false;
if (!jc)
return true;
const jh = jg.pdf ? " open pdf " + (jg.pdfName || "") : "";
const ji = jg.audio ? " " + [jg.audioTitle, jg.audioArtist, jg.audioAlbum].filter(Boolean).join(" ") : "";
const jj = ((jg.time || "") + " " + visibleText(jg.text) + " " + (jg.emojis || []).join(" ") + jh + ji).toLowerCase();
return jj.includes(jc);
});
if (jd.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jd.forEach(({ e: jk, i: jl }) => {
const jm = document.createElement("div");
jm.className = "entry";
jm.appendChild(userPostHeader(Object.assign({}, jk, { text: visibleText(jk.text) })));
if (safeMedia(jk.photo, "image")) {
const jn = document.createElement("img");
jn.src = safeMedia(jk.photo, "image");
jn.alt = t("photoInPost");
jn.className = "postMedia";
jm.classList.add("hasMedia");
jm.appendChild(jn);
}
if (safeMedia(jk.video, "video")) {
const jo = document.createElement("video");
jo.src = videoSrc(safeMedia(jk.video, "video"));
jo.controls = true;
jo.preload = "metadata";
if (safeMedia(jk.videoThumb, "image"))
jo.poster = safeMedia(jk.videoThumb, "image");
else
queuePoster(jo, safeMedia(jk.video, "video"));
jo.playsInline = true;
jo.className = "postVideo postMedia";
jm.classList.add("hasMedia");
jm.appendChild(jo);
}
const jp = pdfLinkFor(jk);
if (jp) {
jm.appendChild(pdfPreviewFor(jk));
jm.appendChild(jp);
}
const jq = audioCardFor(jk);
if (jq)
jm.appendChild(jq);
const jr = visibleText(jk.text);
if (!safeMedia(jk.photo, "image") && !safeMedia(jk.video, "video")) {
const js = linkPreviewFor(jr);
if (js)
jm.appendChild(js);
}
if (jr) {
const jt = document.createElement("div");
jt.className = "text";
renderLainScript(jt, jr);
jm.appendChild(jt);
jm.appendChild(userPostFooter(jr));
}
if (jk.emojis && jk.emojis.length) {
const ju = document.createElement("div");
ju.className = "emojis";
ju.textContent = jk.emojis.join(" ");
jm.appendChild(ju);
}
searchList.appendChild(makeSwipeable(jm, () => { deleteEntry(jl); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jl); }));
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
const jv = localStorage.getItem(THEME_KEY);
return jv && Object.prototype.hasOwnProperty.call(THEME_LOOK, jv) ? jv : null;
}
catch {
return null;
}
}
function currentMode() {
const jw = document.documentElement.getAttribute("data-theme");
if (jw)
return jw;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jx) {
const jy = document.documentElement;
if (jx)
jy.setAttribute("data-theme", THEME_LOOK[jx]);
else
jy.removeAttribute("data-theme");
try {
if (jx)
localStorage.setItem(THEME_KEY, jx);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jz = currentMode();
themeBtn.innerHTML = jz === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jz === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jz === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jA) { }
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
navBtn.addEventListener("click", (jB) => {
jB.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jC) {
return jC.slice(4, 8) + jC.slice(2, 4) + jC.slice(0, 2) + jC.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jD, jE) {
const jF = (jG, jH) => jH.every((jI, jJ) => jD[jG + jJ] === jI);
const jK = (jL, jM) => [...jM].every((jN, jO) => jD[jL + jO] === jN.charCodeAt(0));
if (jE === "image/jpeg")
return jF(0, [0xff, 0xd8, 0xff]);
if (jE === "image/png")
return jF(0, [0x89, 0x50, 0x4e, 0x47]);
if (jE === "image/gif")
return jK(0, "GIF8");
if (jE === "image/webp")
return jK(0, "RIFF") && jK(8, "WEBP");
if (jE === "image/heic")
return jK(4, "ftyp");
if (jE === "application/pdf")
return jK(0, "%PDF");
if (jE === "video/webm")
return jF(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jE.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jP) => jK(4, jP));
return false;
}
function fileKind(jQ) {
const jR = jQ.name.includes(".") ? jQ.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jR))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jR))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jS = MEDIA_MIME[jR];
if (!jS)
return null;
const jT = jS === "application/pdf" ? MAX_PDF_BYTES : jS.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jS, max: jT, text: false };
}
async function renameLsFiles(jU) {
let jV = false;
for (const jW of jU) {
if (typeof jW.ls === "string" && jW.ls.endsWith(".ls")) {
jW.ls = jW.ls.slice(0, -3) + ".lt";
jV = true;
}
}
for (const jX of ["scripts", "LainArchive"]) {
const jY = (await LainDB.keys(jX)).filter((jZ) => jZ.endsWith(".ls"));
for (const j_ of jY) {
const j$ = await LainDB.get(j_, jX);
await LainDB.put(j_.slice(0, -3) + ".lt", j$, jX);
}
if (jY.length)
jV = true;
}
if (jV)
await LainDB.put(POSTS_KEY, jU, "posts");
for (const ka of ["scripts", "LainArchive"]) {
const kb = (await LainDB.keys(ka)).filter((kc) => kc.endsWith(".ls"));
for (const kd of kb)
await LainDB.del(kd, ka);
}
}
function makeZip(ke) {
const kf = new TextEncoder();
const kg = new Uint32Array(256);
for (let kh = 0; kh < 256; kh++) {
let ki = kh;
for (let kj = 0; kj < 8; kj++)
ki = ki & 1 ? 0xEDB88320 ^ (ki >>> 1) : ki >>> 1;
kg[kh] = ki >>> 0;
}
const kk = (kl) => {
let km = 0xFFFFFFFF;
for (let kn = 0; kn < kl.length; kn++)
km = kg[(km ^ kl[kn]) & 0xFF] ^ (km >>> 8);
return (km ^ 0xFFFFFFFF) >>> 0;
};
const ko = new Date();
const kp = (ko.getHours() << 11) | (ko.getMinutes() << 5) | (ko.getSeconds() >> 1);
const kq = ((ko.getFullYear() - 1980) << 9) | ((ko.getMonth() + 1) << 5) | ko.getDate();
const kr = [];
const ks = [];
let kt = 0;
for (const ku of ke) {
const kv = kf.encode(ku.name);
const kw = kk(ku.data);
const kx = ku.data.length;
const ky = new DataView(new ArrayBuffer(30));
ky.setUint32(0, 0x04034b50, true);
ky.setUint16(4, 20, true);
ky.setUint16(6, 0x0800, true);
ky.setUint16(8, 0, true);
ky.setUint16(10, kp, true);
ky.setUint16(12, kq, true);
ky.setUint32(14, kw, true);
ky.setUint32(18, kx, true);
ky.setUint32(22, kx, true);
ky.setUint16(26, kv.length, true);
ky.setUint16(28, 0, true);
kr.push(new Uint8Array(ky.buffer), kv, ku.data);
const kz = new DataView(new ArrayBuffer(46));
kz.setUint32(0, 0x02014b50, true);
kz.setUint16(4, 20, true);
kz.setUint16(6, 20, true);
kz.setUint16(8, 0x0800, true);
kz.setUint16(10, 0, true);
kz.setUint16(12, kp, true);
kz.setUint16(14, kq, true);
kz.setUint32(16, kw, true);
kz.setUint32(20, kx, true);
kz.setUint32(24, kx, true);
kz.setUint16(28, kv.length, true);
kz.setUint16(30, 0, true);
kz.setUint16(32, 0, true);
kz.setUint16(34, 0, true);
kz.setUint16(36, 0, true);
kz.setUint32(38, 0, true);
kz.setUint32(42, kt, true);
ks.push(new Uint8Array(kz.buffer), kv);
kt += 30 + kv.length + kx;
}
const kA = ks.reduce((kB, kC) => kB + kC.length, 0);
const kD = new DataView(new ArrayBuffer(22));
kD.setUint32(0, 0x06054b50, true);
kD.setUint16(8, ke.length, true);
kD.setUint16(10, ke.length, true);
kD.setUint32(12, kA, true);
kD.setUint32(16, kt, true);
return new Blob([...kr, ...ks, new Uint8Array(kD.buffer)], { type: "application/zip" });
}
async function bytesOf(kE) {
if (kE instanceof Blob)
return new Uint8Array(await kE.arrayBuffer());
return new Uint8Array(await (await fetch(kE)).arrayBuffer());
}
function extOf(kF, kG) {
const kH = mimeOf(kF);
if (!kH)
return kG;
const kI = kH.split("/")[1] || "bin";
return "." + kI.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const kJ = [];
const kK = new TextEncoder();
const kL = loadEntries();
const kM = new Set(kL.map((kN) => kN.ls).filter(Boolean));
let kO = 0;
let kP = 0;
for (const kQ of kL) {
kP += 1;
const kR = "post_" + String(kP).padStart(4, "0");
if (kQ.text)
kJ.push(["posts/" + (kQ.ls || kR + ".lt"), kK.encode(await sealText(kQ.text))]);
if (kQ.photo && !safeMedia(kQ.photo, "image"))
kO += 1;
else if (kQ.photo)
kJ.push(["posts/" + kR + "_picture" + extOf(kQ.photo, ".jpg"), await bytesOf(kQ.photo)]);
if (kQ.video && !safeMedia(kQ.video, "video"))
kO += 1;
else if (kQ.video)
kJ.push(["posts/" + kR + "_video" + extOf(kQ.video, ".mp4"), await bytesOf(kQ.video)]);
if (kQ.audio && !safeMedia(kQ.audio, "audio"))
kO += 1;
else if (kQ.audio)
kJ.push(["posts/" + kR + "_sound" + extOf(kQ.audio, ".mp3"), await bytesOf(kQ.audio)]);
if (kQ.pdf && !safePdf(kQ.pdf))
kO += 1;
else if (kQ.pdf)
kJ.push(["posts/" + kR + "_pdf.pdf", await bytesOf(kQ.pdf)]);
}
for (const kS of ["scripts", "LainArchive", "lm"]) {
let kT = [];
try {
kT = await LainDB.all(kS);
}
catch {
kT = [];
}
for (const [kU, kV] of kT) {
if (kS === "scripts" && kM.has(kU))
continue;
const kW = typeof kV === "string" ? kK.encode(kV) : await bytesOf(kV.data);
kJ.push(["ScriptFiles/" + kS + "/" + kU, kW]);
}
}
return { files: kJ, missing: kO };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kX) {
if (kX.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kX.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(kY, kZ, k_, k$) {
const la = await crypto.subtle.importKey("raw", new TextEncoder().encode(kY), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: kZ, iterations: k_, hash: "SHA-256" }, la, { name: "AES-GCM", length: 256 }, false, [k$]);
}
async function encryptBackup(lb, lc) {
const ld = new Uint8Array(BACKUP_HEADER);
ld.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(ld.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(ld.subarray(12, 28));
crypto.getRandomValues(ld.subarray(28, 40));
const le = await deriveBackupKey(lc, ld.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lf = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: ld.subarray(28, 40), additionalData: ld, tagLength: 128 }, le, lb));
const lg = new Uint8Array(BACKUP_HEADER + lf.length);
lg.set(ld, 0);
lg.set(lf, BACKUP_HEADER);
return lg;
}
async function decryptBackup(lh, li) {
if (!isEncryptedBackup(lh))
throw new Error(t("notEncryptedBackup"));
const lj = new DataView(lh.buffer, lh.byteOffset, lh.byteLength);
const lk = lj.getUint32(8, false);
if (lk < BACKUP_MIN_ITERATIONS || lk > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const ll = lh.subarray(0, BACKUP_HEADER);
const ln = await deriveBackupKey(li, lh.subarray(12, 28), lk, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lh.subarray(28, 40), additionalData: ll, tagLength: 128 }, ln, lh.subarray(BACKUP_HEADER)));
}
catch {
const lo = new Error(t("wrongPassword"));
lo.wrongPassword = true;
throw lo;
}
}
function askDialog(lp) {
const lq = document.getElementById("dialogWrap");
const lr = document.getElementById("dialogCheck");
const lt = document.getElementById("dialogCheckRow");
const lu = document.getElementById("dialogPass");
const lv = document.getElementById("dialogPass2");
const lw = document.getElementById("dialogPassWrap");
const lx = document.getElementById("dialogPass2Wrap");
const ly = [[document.getElementById("dialogEye"), lu], [document.getElementById("dialogEye2"), lv]];
const lz = document.getElementById("dialogNote");
const lA = document.getElementById("dialogError");
const lB = document.getElementById("dialogOk");
const lC = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lp.title;
document.getElementById("dialogText").textContent = lp.text;
document.getElementById("dialogCheckLabel").textContent = lp.checkLabel || "";
lt.hidden = !lp.checkLabel;
lr.checked = !!lp.checkDefault;
lB.textContent = lp.okLabel;
lC.textContent = t("cancel");
const lD = () => (lp.checkLabel ? lr.checked : true);
const lE = () => {
const lF = lD();
lu.disabled = !lF;
lv.disabled = !lF;
lw.hidden = !lF;
lx.hidden = !lF || !lp.passTwice;
if (!lF) {
lu.value = "";
lv.value = "";
}
lz.textContent = lp.checkLabel ? (lF ? lp.noteOn : lp.noteOff) : "";
lA.textContent = "";
};
const lG = () => ly.forEach(([lH, lI]) => { lI.type = "password"; lH.setAttribute("aria-pressed", "false"); lH.setAttribute("aria-label", lH === ly[0][0] ? t("showPassword") : t("showRepeated")); });
lG();
lE();
lA.textContent = lp.error || "";
return new Promise((lJ) => {
const lK = () => lE();
const lL = (lM) => {
const [lN, lO] = ly.find(([lP]) => lP === lM.currentTarget);
const lQ = lO.type === "password";
lO.type = lQ ? "text" : "password";
lN.setAttribute("aria-pressed", lQ ? "true" : "false");
lN.setAttribute("aria-label", (lN === ly[0][0] ? t(lQ ? "hidePassword" : "showPassword") : t(lQ ? "hideRepeated" : "showRepeated")));
};
const lR = () => {
if (!lD())
return lV({ password: "", encrypt: false });
if (lu.value.length < lp.minLength) {
lA.textContent = lp.tooShort;
return;
}
if (lp.passTwice && lu.value !== lv.value) {
lA.textContent = t("passwordsDoNotMatch");
return;
}
lV({ password: lu.value, encrypt: true });
};
const lS = () => lV(null);
const lT = (lU) => {
if (lU.key === "Escape")
lS();
else if (lU.key === "Enter" && lU.target.tagName === "INPUT")
lR();
};
const lV = (lW) => {
lq.hidden = true;
ly.forEach(([lX]) => lX.removeEventListener("click", lL));
lr.removeEventListener("change", lK);
lB.removeEventListener("click", lR);
lC.removeEventListener("click", lS);
lq.removeEventListener("keydown", lT);
lu.value = "";
lv.value = "";
lG();
lJ(lW);
};
ly.forEach(([lY]) => lY.addEventListener("click", lL));
lr.addEventListener("change", lK);
lB.addEventListener("click", lR);
lC.addEventListener("click", lS);
lq.addEventListener("keydown", lT);
lq.hidden = false;
(lD() && !lw.hidden ? lu : lB).focus();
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
const lZ = await askDialog(BACKUP_DIALOG);
if (!lZ)
return;
try {
const { files: l_, missing: l$ } = await backupFiles();
if (l_.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (l$)
alert(t(l$ === 1 ? "missingOne" : "missingMany").replace("{n}", l$));
const ma = new Date();
const mb = (mc) => String(mc).padStart(2, "0");
const md = mb(ma.getDate()) + mb(ma.getMonth() + 1) + ma.getFullYear() + mb(ma.getHours()) + mb(ma.getMinutes()) + mb(ma.getSeconds());
const me = makeZip(l_.map(([mf, mg]) => ({ name: mf, data: mg })));
let mh;
if (lZ.encrypt) {
const mi = await encryptBackup(new Uint8Array(await me.arrayBuffer()), lZ.password);
mh = new File([mi], "lainBackup_" + md + ".enc", { type: "application/octet-stream" });
}
else {
mh = new File([me], "lainBackup_" + md + ".zip", { type: "application/zip" });
}
await shareOrDownload(mh);
}
catch (mj) {
alert(t("backupFailed") + (mj && mj.message ? mj.message : mj));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mk) {
const ml = new DataView(mk.buffer, mk.byteOffset, mk.byteLength);
const mm = 1024 * 1024 * 1024;
let mn = mm;
let mo = -1;
for (let mp = mk.length - 22; mp >= Math.max(0, mk.length - 22 - 65557); mp--) {
if (ml.getUint32(mp, true) === 0x06054b50) {
mo = mp;
break;
}
}
if (mo < 0)
throw new Error(t("notBackupZip"));
const mq = ml.getUint16(mo + 10, true);
let mr = ml.getUint32(mo + 16, true);
const mt = new TextDecoder();
const mu = new Map();
for (let mv = 0; mv < mq; mv++) {
if (ml.getUint32(mr, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mw = ml.getUint16(mr + 10, true);
const mx = ml.getUint32(mr + 20, true);
const my = ml.getUint32(mr + 24, true);
if (my > mn)
throw new Error(t("backupTooLarge"));
const mz = ml.getUint16(mr + 28, true);
const mA = ml.getUint16(mr + 30, true);
const mB = ml.getUint16(mr + 32, true);
const mC = ml.getUint32(mr + 42, true);
const mD = mt.decode(mk.subarray(mr + 46, mr + 46 + mz));
mr += 46 + mz + mA + mB;
if (ml.getUint32(mC, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mE = mC + 30 + ml.getUint16(mC + 26, true) + ml.getUint16(mC + 28, true);
const mF = mk.subarray(mE, mE + mx);
if (mw === 0) {
mn -= mF.length;
mu.set(mD, mF);
}
else if (mw === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mG = new Blob([mF]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mH = [];
let mI = 0;
for (;;) {
const { done: mJ, value: mK } = await mG.read();
if (mJ)
break;
mI += mK.length;
if (mI > my || mI > mn)
throw new Error(t("zipDamagedLarge"));
mH.push(mK);
}
mn -= mI;
const mL = new Uint8Array(mI);
let mM = 0;
for (const mN of mH) {
mL.set(mN, mM);
mM += mN.length;
}
mu.set(mD, mL);
}
else
throw new Error(t("compressionUnsupported"));
}
return mu;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mO) {
const mP = mO.slice(mO.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mP] || "application/octet-stream";
}
function bytesToDataUrl(mQ, mR) {
return new Promise((mS, mT) => {
const mU = new FileReader();
mU.onload = () => mS(mU.result);
mU.onerror = () => mT(mU.error);
mU.readAsDataURL(new Blob([mQ], { type: mR }));
});
}
async function restoreBackup(mV) {
try {
let mW = new Uint8Array(await mV.arrayBuffer());
if (isEncryptedBackup(mW)) {
const mX = new DataView(mW.buffer, mW.byteOffset, mW.byteLength).getUint32(8, false);
if (mX < BACKUP_MIN_ITERATIONS || mX > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let mY = "";
for (;;) {
const mZ = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: mY });
if (!mZ)
return;
try {
mW = await decryptBackup(mW, mZ.password);
break;
}
catch (m_) {
if (!m_.wrongPassword)
throw m_;
mY = m_.message;
}
}
}
const m$ = await readZip(mW);
const na = loadEntries();
const nb = new Set(na.map((nc) => nc.ls).filter(Boolean));
const nd = new TextDecoder();
const ne = [];
const nf = [];
const ng = new Map();
const nh = [];
let ni = 0;
const nj = (nk) => {
if (!ng.has(nk))
ng.set(nk, { id: nk, text: "", media: {} });
return ng.get(nk);
};
for (const [nm, nn] of m$) {
let no;
if (nm.includes("..") || nm.startsWith("/")) {
ni += 1;
continue;
}
if ((no = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(nm))) {
const np = nm.slice(6);
if (nb.has(np))
continue;
const nq = no[1], nr = no[2];
const ns = new Date(+nq.slice(4), +nq.slice(2, 4) - 1, +nq.slice(0, 2), +nr.slice(0, 2), +nr.slice(2, 4), +nr.slice(4, 6));
const nt = nd.decode(nn);
ne.push([np, nt]);
nf.push({ time: now(ns), text: await openText(nt), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: np });
}
else if ((no = /^posts\/(post_\d{4})\.lt$/.exec(nm))) {
nj(no[1]).text = nd.decode(nn);
}
else if ((no = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nm))) {
nj(no[1]).media[no[2]] = { bytes: nn, name: nm.slice(nm.lastIndexOf("/") + 1) };
}
else if ((no = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nm))) {
nh.push([no[2], no[1], nn]);
}
else {
ni += 1;
}
}
const nu = [];
for (const nv of [...ng.keys()].sort()) {
const nw = ng.get(nv);
const nx = { time: now(), text: await openText(nw.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const ny = nw.media;
if (ny.picture)
nx.photo = await bytesToDataUrl(ny.picture.bytes, backupMime(ny.picture.name));
if (ny.video)
nx.video = await bytesToDataUrl(ny.video.bytes, backupMime(ny.video.name));
if (ny.sound) {
nx.audio = await bytesToDataUrl(ny.sound.bytes, backupMime(ny.sound.name));
nx.audioName = ny.sound.name;
}
if (ny.pdf) {
nx.pdf = await bytesToDataUrl(ny.pdf.bytes, "application/pdf");
nx.pdfName = "PDF from backup";
}
nu.push(nx);
}
let nz = 0;
for (const [nA, nB] of ne) {
await LainDB.put(nA, nB, "scripts");
nz += 1;
}
for (const [nC, nD, nE] of nh) {
const nF = await LainDB.get(nC, nD).catch(() => undefined);
if (nF !== undefined)
continue;
if (nD === "lm")
await LainDB.put(nC, { mime: backupMime(nC), data: new Blob([nE], { type: backupMime(nC) }) }, "lm");
else
await LainDB.put(nC, nd.decode(nE), nD);
nz += 1;
}
const nG = [...nf, ...nu];
if (nG.length > 0) {
if (!saveEntries(na.concat(nG), () => renderList()))
return;
renderList();
}
const nH = [];
nH.push(t(nG.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nG.length));
nH.push(t(nz === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nz));
if (ni)
nH.push(t(ni === 1 ? "skippedOne" : "skippedMany").replace("{n}", ni));
alert(nH.join(", ") + ".");
}
catch (nI) {
alert(t("restoreFailed") + (nI && nI.message ? nI.message : nI));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nJ = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nJ)
restoreBackup(nJ);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nK, nL) {
return { mime: mimeOf(nK) || nL, data: nK };
}
const lmAddresses = new Map();
function lmAddress(nM, nN) {
if (!lmAddresses.has(nM)) {
const nO = URL.createObjectURL(nN);
lmAddresses.set(nM, nO);
mediaInfo.set(nO, { key: nM, mime: nN.type, blob: nN });
}
return lmAddresses.get(nM);
}
function codeBlocksOf(nP) {
const nQ = String(nP || "").split("\n");
const nR = [];
for (let nS = 0; nS < nQ.length; nS++) {
if (nQ[nS].trim() !== "{{")
continue;
const nT = nQ.findIndex((nU, nV) => nV > nS && nU.trim() === "}}");
if (nT > nS) {
nR.push(nQ.slice(nS + 1, nT).join("\n"));
nS = nT;
}
}
return nR;
}
async function groupRows(nW) {
const nX = SCRIPT_GROUPS[nW];
let nY = [];
try {
nY = await LainDB.all(nX.store);
}
catch {
nY = [];
}
if (nX.ending)
nY = nY.filter(([nZ]) => nZ.endsWith(nX.ending));
const n_ = new Set(loadEntries().filter((n$) => n$.ls && capsuleLocked(n$.text)).map((oa) => oa.ls));
nY = nY.filter(([ob]) => !n_.has(ob));
nY = await Promise.all(nY.map(async ([oc, od]) => [oc, typeof od === "string" ? await openText(od) : od]));
nY = nY.map(([oe, of]) => [oe, of && of.data instanceof Blob ? { mime: of.mime, data: lmAddress(oe, of.data) } : of]);
nY.sort((og, oh) => (lsSortKey(og[0]) < lsSortKey(oh[0]) ? 1 : -1));
if (nW !== "media" && nW !== "codes")
return nY;
const oi = [];
for (const oj of loadEntries().reverse()) {
if (capsuleLocked(oj.text))
continue;
const ol = oj.time || "";
if (nW === "codes") {
codeBlocksOf(oj.text).forEach((om) => oi.push(["Code in post " + ol + ".lc", om]));
continue;
}
if (safeMedia(oj.photo, "image"))
oi.push(["Picture in post " + ol, mediaValue(oj.photo, "image/jpeg")]);
if (safeMedia(oj.video, "video"))
oi.push(["Video in post " + ol, Object.assign(mediaValue(oj.video, "video/mp4"), { thumb: oj.videoThumb || null })]);
if (safePdf(oj.pdf))
oi.push(["PDF in post " + ol, mediaValue(oj.pdf, "application/pdf")]);
if (safeMedia(oj.audio, "audio"))
oi.push(["Music in post " + ol, Object.assign(mediaValue(oj.audio, "audio/mpeg"), { thumb: oj.audioCover || null })]);
}
return [...oi, ...nY];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((oo, op) => {
oo.forEach((oq) => {
if (!oq.isIntersecting)
return;
op.unobserve(oq.target);
oq.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(or, os) {
return new Promise((ot, ou) => {
const ov = new Image();
ov.onload = () => {
const ow = Math.min(1, os / Math.max(ov.width, ov.height));
const ox = document.createElement("canvas");
ox.width = Math.max(1, Math.round(ov.width * ow));
ox.height = Math.max(1, Math.round(ov.height * ow));
ox.getContext("2d").drawImage(ov, 0, 0, ox.width, ox.height);
ot(ox.toDataURL("image/jpeg", 0.8));
};
ov.onerror = () => ou(new Error("no picture"));
ov.src = or;
});
}
function thumbOf(oy) {
if (!thumbCache.has(oy.data)) {
const oz = String(oy.mime || "");
let oA;
if (oz.startsWith("image/"))
oA = Promise.resolve(oy.data);
else if (oz.startsWith("video/"))
oA = oy.thumb ? Promise.resolve(oy.thumb) : posterFor(oy.data).catch(() => videoPlaceholder());
else if (oz.startsWith("audio/"))
oA = oy.thumb ? Promise.resolve(oy.thumb) : audioPlaceholder();
else
oA = lainPdfCache.has(oy.data) ? Promise.resolve(lainPdfCache.get(oy.data)) : renderFirstPage(oy.data).then((oB) => { lainPdfCache.set(oy.data, oB); return oB; });
const oC = oA.then((oD) => scaleTo(oD, 120));
oC.catch(() => thumbCache.delete(oy.data));
thumbCache.set(oy.data, oC);
}
return thumbCache.get(oy.data);
}
function makeThumb(oE) {
const oF = document.createElement("div");
oF.className = "scriptThumb";
oF.setAttribute("aria-hidden", "true");
const oG = String(oE.mime || "").startsWith("video/") ? t("kindVideo") : String(oE.mime || "").startsWith("image/") ? t("kindPicture") : String(oE.mime || "").startsWith("audio/") ? t("music") : "PDF";
oF.__run = () => {
thumbOf(oE).then((oH) => {
const oI = document.createElement("img");
oI.alt = "";
oI.src = oH;
oF.replaceChildren(oI);
}).catch(() => { oF.textContent = oG; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(oF);
else
oF.__run();
return oF;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(oJ) {
let oK = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(oJ);
if (oK)
return { d: +oK[1], m: +oK[2], y: +oK[3] };
oK = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(oJ);
if (oK)
return { d: +oK[1], m: MONTHS.indexOf(oK[2]) + 1, y: +oK[3] };
return null;
}
function previewOf(oL, oM) {
if (typeof oM === "object") {
const oN = String(oM.mime || "");
return oN.startsWith("video/") ? t("kindVideo") : oN.startsWith("image/") ? t("kindPicture") : oN.startsWith("audio/") ? t("music") : "PDF";
}
const oO = String(oM).split("\n").map((oP) => oP.trim()).filter((oQ) => oQ && oQ !== "{{" && oQ !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oR = oO || "(empty)";
return oL.endsWith(".lc") ? t("codeColon") + oR : oR;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oS of Object.keys(SCRIPT_GROUPS)) {
const oT = (await groupRows(oS)).length;
const oU = document.createElement("button");
oU.type = "button";
oU.className = "scriptGroup";
oU.textContent = SCRIPT_GROUPS[oS].title + " (" + oT + ")";
oU.addEventListener("click", () => { scriptsGroup = oS; fillScripts(); });
scriptsList.appendChild(oU);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oV = await groupRows(scriptsGroup);
if (oV.length === 0) {
const oW = document.createElement("div");
oW.className = "scriptsEmpty";
oW.textContent = t("noFilesHere");
scriptsList.appendChild(oW);
}
let oX = null;
let oY = null;
for (const [oZ, o_] of oV) {
const o$ = dayOf(oZ);
if (o$) {
if (o$.y !== oX) {
const pa = document.createElement("div");
pa.className = "yearMark";
pa.textContent = String(o$.y);
scriptsList.appendChild(pa);
oX = o$.y;
oY = null;
}
const pb = o$.y * 10000 + o$.m * 100 + o$.d;
if (pb !== oY) {
const pc = document.createElement("div");
pc.className = "dayMark";
pc.textContent = dayOnScreen(o$.y, o$.m, o$.d);
scriptsList.appendChild(pc);
oY = pb;
}
}
const pd = typeof o_ === "object";
const pe = document.createElement("div");
pe.className = pd ? "scriptRow mediaRow" : "scriptRow";
const pf = document.createElement("div");
pf.className = "scriptMain";
pf.addEventListener("click", () => {
if (pd)
openMediaFile(oZ, o_);
else
openScriptFile(oZ, o_);
});
const pg = document.createElement("div");
pg.className = "scriptPreview";
pg.textContent = previewOf(oZ, o_);
const ph = document.createElement("span");
ph.className = "scriptName";
ph.textContent = oZ;
pf.append(pg, ph);
const pi = document.createElement("span");
pi.className = "md-codeTools";
const pj = document.createElement("button");
pj.type = "button";
pj.setAttribute("aria-label", t("downloadWord") + oZ);
pj.innerHTML = CODE_ICON_DOWNLOAD;
pj.addEventListener("click", async () => {
if (pd) {
const pk = await (await fetch(o_.data)).blob();
shareOrDownload(new File([pk], oZ, { type: o_.mime }));
}
else {
shareOrDownload(new File([o_], oZ, { type: "text/plain" }));
}
});
pi.appendChild(pj);
if (pd)
pe.append(makeThumb(o_));
pe.append(pf, pi);
scriptsList.appendChild(pe);
}
}
function openScriptFile(pl, pm) {
const pn = document.createElement("div");
pn.className = "text";
const po = document.createElement("div");
po.className = "scriptFileTitle";
po.textContent = pl;
pn.appendChild(po);
if (pl.endsWith(".lc")) {
const pp = document.createElement("code");
pp.textContent = String(pm);
const pq = document.createElement("pre");
pq.className = "md-code language-arm";
pq.appendChild(pp);
pn.appendChild(codeBox(pq, pp));
}
else {
renderLainScript(pn, String(pm));
}
openFullPanel(pn);
}
function openMediaFile(pr, ps) {
const pu = document.createElement("div");
pu.className = "text";
const pv = document.createElement("div");
pv.className = "scriptFileTitle";
pv.textContent = pr;
pu.appendChild(pv);
if (ps.mime.startsWith("video/")) {
const pw = document.createElement("video");
pw.className = "codeFullMedia";
pw.controls = true;
pw.playsInline = true;
pw.src = videoSrc(ps.data);
pu.appendChild(pw);
}
else if (ps.mime.startsWith("image/")) {
const px = document.createElement("img");
px.className = "codeFullMedia";
px.alt = pr;
px.src = ps.data;
pu.appendChild(px);
}
else if (ps.mime.startsWith("audio/")) {
const py = document.createElement("audio");
py.controls = true;
py.src = videoSrc(ps.data);
pu.appendChild(py);
}
else if (ps.mime === "application/pdf") {
const pz = document.createElement("iframe");
pz.className = "scriptPdf";
pz.title = pr;
pz.src = ps.data;
pu.appendChild(pz);
}
else {
const pA = document.createElement("p");
pA.textContent = t("fileNotShown");
pu.appendChild(pA);
}
openFullPanel(pu);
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
const pB = txtInput.files[0];
txtInput.value = "";
if (!pB)
return;
scriptsMsg.textContent = "";
const pC = fileKind(pB);
if (!pC) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pB.size > pC.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pC.max / (1024 * 1024) * 10) / 10);
return;
}
if (pC.text) {
const pD = new Uint8Array(await pB.slice(0, 8192).arrayBuffer());
if (pD.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pB.slice(0, 16).arrayBuffer()), pC.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pC.mime);
return;
}
try {
const pE = lsNameNow(pC.ext);
if (pC.ext === ".lm") {
await LainDB.put(pE, { mime: pC.mime, data: new Blob([pB], { type: pC.mime }) }, "lm");
}
else {
await LainDB.put(pE, await pB.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pF) => {
pF.stopPropagation();
const pG = plusMenu.hidden;
plusMenu.hidden = !pG;
plusBtn.setAttribute("aria-expanded", String(pG));
closeSettings();
});
plusMenu.addEventListener("click", (pH) => {
if (pH.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (pI) => {
if (!plusMenu.contains(pI.target) && pI.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const pJ = document.getElementById("capsuleWrap");
const pK = document.getElementById("capsuleDate");
const pL = document.getElementById("capsuleTime");
const pM = document.getElementById("capsuleError");
const pN = document.getElementById("capsuleOk");
const pO = document.getElementById("capsuleRemove");
const pP = document.getElementById("capsuleCancel");
const pQ = capsuleOf(messageBox.value);
pK.value = (pQ ? pQ.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pL.value = pQ && pQ.hasTime ? pQ.opens.toTimeString().slice(0, 5) : "00:00";
pO.hidden = !pQ;
pM.textContent = "";
const pR = () => {
pJ.hidden = true;
pN.removeEventListener("click", pS);
pO.removeEventListener("click", pV);
pP.removeEventListener("click", pR);
};
const pS = () => {
const pT = visibleText(messageBox.value);
if (!pT.trim()) {
pM.textContent = t("writeThenTime");
return;
}
const pU = new Date(pK.value + "T" + (pL.value || "00:00"));
if (!pK.value || isNaN(pU.getTime())) {
pM.textContent = t("chooseDate");
return;
}
if (pU.getTime() <= Date.now()) {
pM.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pK.value + (pL.value ? " " + pL.value : "") + "]\n" + pT;
messageBox.dispatchEvent(new Event("input"));
pR();
};
const pV = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pR();
};
pN.addEventListener("click", pS);
pO.addEventListener("click", pV);
pP.addEventListener("click", pR);
pJ.hidden = false;
pK.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pW) {
const pX = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pW || "");
if (!pX)
return null;
const pY = MONTH_NAMES.findIndex((pZ) => pZ.slice(0, 3) === pX[2].slice(0, 3));
return pY < 0 ? null : { year: +pX[3], month: pY };
}
function bookEl(p_, p$, qa) {
const qb = document.createElement(p_);
if (p$)
qb.className = p$;
if (qa !== undefined)
qb.textContent = qa;
return qb;
}
async function printMonthlyBook(qc) {
const [qd, qe] = qc.split("-").map(Number);
const qf = loadEntries().filter((qg) => {
const qh = monthOfTime(qg.time);
return qh && qh.year === qd && qh.month === qe - 1 && !capsuleLocked(qg.text);
});
const qi = document.getElementById("bookError");
if (!qf.length) {
qi.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qe - 1)).replace("{y}", qd);
return false;
}
const qj = document.getElementById("bookView");
qj.textContent = "";
const qk = bookEl("div", "bookCover");
qk.appendChild(bookEl("h1", "", "Wired"));
qk.appendChild(bookEl("h2", "", monthOnScreen(qe - 1) + " " + qd));
qk.appendChild(bookEl("p", "", qf.length + (qf.length === 1 ? t("postOne") : t("postMany"))));
qj.appendChild(qk);
const ql = [];
for (const qm of qf) {
const qn = bookEl("div", "bookPost");
qn.appendChild(bookEl("div", "bookDate", timeOnScreen(qm.time)));
const qo = visibleText(qm.text);
if (qo)
qn.appendChild(bookEl("div", "bookText", qo));
const qp = safeMedia(qm.photo, "image");
if (qp) {
const qq = document.createElement("img");
qq.src = qp;
qq.alt = t("photoFromPost");
ql.push(qq);
qn.appendChild(qq);
}
const qs = [];
if (safeMedia(qm.video, "video"))
qs.push(t("videoNotPrinted"));
if (safeMedia(qm.audio, "audio"))
qs.push(t("musicNotPrinted"));
if (safePdf(qm.pdf))
qs.push(t("pdfNotPrinted"));
if (qs.length)
qn.appendChild(bookEl("div", "bookNote", qs.join(" \u00B7 ")));
qj.appendChild(qn);
}
await Promise.all(ql.map((qt) => (qt.decode ? qt.decode().catch(() => { }) : Promise.resolve())));
const qu = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qj.textContent = "";
window.removeEventListener("afterprint", qu);
};
window.addEventListener("afterprint", qu);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qv = document.getElementById("bookWrap");
const qw = document.getElementById("bookMonth");
const qx = document.getElementById("bookError");
const qy = document.getElementById("bookOk");
const qz = document.getElementById("bookCancel");
const qA = new Date();
qw.value = qA.getFullYear() + "-" + String(qA.getMonth() + 1).padStart(2, "0");
qx.textContent = "";
qv.hidden = false;
const qB = () => {
qv.hidden = true;
qy.removeEventListener("click", qC);
qz.removeEventListener("click", qB);
};
const qC = async () => {
if (!qw.value) {
qx.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qw.value))
qB();
};
qy.addEventListener("click", qC);
qz.addEventListener("click", qB);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TRANSFER_HEADER = "WIRED2";
const TRANSFER_INTERVAL_MS = 700;
function durationText(qD) {
const qE = Math.max(0, Math.round(qD));
if (qE < 60)
return t("lessThanMinute");
const qF = Math.floor(qE / 3600);
const qG = Math.round((qE % 3600) / 60);
const qH = (qI, qJ, qK) => (qI === 1 ? t(qJ) : t(qK)).replace("{n}", qI);
if (qF === 0)
return qH(qG, "aboutMinuteOne", "aboutMinuteMany");
const qL = qG === 60 ? [qF + 1, 0] : [qF, qG];
return qH(qL[0], "aboutHourOne", "aboutHourMany") + (qL[1] ? " " + qH(qL[1], "minuteOne", "minuteMany") : "");
}
async function transferCodes(qM) {
const { files: qN } = await backupFiles();
const qO = makeZip(qN.map(([qP, qQ]) => ({ name: qP, data: qQ })));
const qR = await encryptBackup(new Uint8Array(await qO.arrayBuffer()), qM);
const qS = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qT) => "0123456789abcdefghijklmnopqrstuvwxyz"[qT % 36]).join("");
const qU = Math.max(1, Math.ceil(qR.length / TRANSFER_CHUNK));
const qV = [];
for (let qW = 0; qW < qU; qW++) {
const qX = new TextEncoder().encode(TRANSFER_HEADER + "|" + qS + "|" + (qW + 1) + "|" + qU + "|");
const qY = qR.subarray(qW * TRANSFER_CHUNK, (qW + 1) * TRANSFER_CHUNK);
const qZ = new Uint8Array(qX.length + qY.length);
qZ.set(qX, 0);
qZ.set(qY, qX.length);
qV.push(qZ);
}
return qV;
}
function codeImage(q_) {
let q$ = "";
for (const ra of q_)
q$ += String.fromCharCode(ra);
const rb = qrcode(0, "L");
rb.addData(q$, "Byte");
rb.make();
return rb.createDataURL(6, 4);
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js"].map((rc) => new Promise((rd, rf) => {
const rg = document.createElement("script");
rg.src = rc;
rg.onload = rd;
rg.onerror = () => rf(new Error("Could not load " + rc));
document.head.appendChild(rg);
}))).catch((rh) => { qrLibsReady = null; throw rh; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const ri = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!ri)
return;
let rj;
try {
await loadQrLibs();
rj = await transferCodes(ri.password);
}
catch (rk) {
alert(t("couldNotMakeCodes") + (rk && rk.message ? rk.message : rk));
return;
}
const rl = durationText(rj.length * TRANSFER_INTERVAL_MS / 1000);
document.getElementById("transferEstimate").textContent = t(rj.length === 1 ? "wholeOne" : "wholeText").replace("{t}", rl).replace("{n}", rj.length);
if (rj.length > 400 && !confirm(t("confirmTransfer").replace("{n}", rj.length).replace("{t}", rl)))
return;
const rm = document.getElementById("transferView");
const rn = document.getElementById("transferImg");
const ro = document.getElementById("transferCount");
const rp = document.getElementById("transferPlay");
let rq = 0;
let rr = null;
const rs = (rt) => {
rq = (rt + rj.length) % rj.length;
rn.src = codeImage(rj[rq]);
const ru = durationText((rj.length - rq - 1) * TRANSFER_INTERVAL_MS / 1000);
ro.textContent = t("codeCount").replace("{i}", rq + 1).replace("{n}", rj.length) + (rq + 1 < rj.length ? " \u00B7 " + t("leftText").replace("{t}", ru) : "");
};
const rv = () => { rr = setInterval(() => rs(rq + 1), TRANSFER_INTERVAL_MS); rp.textContent = t("pause"); };
const rw = () => { clearInterval(rr); rr = null; rp.textContent = t("play"); };
const rx = () => { rw(); rm.hidden = true; rn.removeAttribute("src"); };
document.getElementById("transferPrev").onclick = () => { rs(rq - 1); };
document.getElementById("transferNext").onclick = () => { rs(rq + 1); };
rp.onclick = () => (rr ? rw() : rv());
document.getElementById("transferClose").onclick = rx;
rm.hidden = false;
rs(0);
rv();
}
async function openReceiveDevice() {
closeSettings();
const ry = document.getElementById("receiveView");
const rz = document.getElementById("receiveVideo");
const rA = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (rB) {
alert(t("cannotUseCamera"));
return;
}
let rC;
try {
rC = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const rD = document.createElement("canvas");
const rE = rD.getContext("2d", { willReadFrequently: true });
const rF = new Map();
let rG = 0;
let rH = null;
let rI = 0;
let rJ = true;
const rK = () => {
rJ = false;
rC.getTracks().forEach((rL) => rL.stop());
rz.srcObject = null;
ry.hidden = true;
};
document.getElementById("receiveClose").onclick = rK;
const rM = async () => {
rK();
let rN;
try {
const rO = [...rF.keys()].sort((rP, rQ) => rP - rQ).map((rR) => rF.get(rR));
rN = new Uint8Array(rO.reduce((rS, rT) => rS + rT.length, 0));
let rU = 0;
for (const rV of rO) {
rN.set(rV, rU);
rU += rV.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([rN], "transfer.enc", { type: "application/octet-stream" }));
};
const rW = (rX) => {
const rY = Uint8Array.from(rX);
const rZ = [];
for (let r_ = 0; r_ < rY.length && rZ.length < 4; r_++)
if (rY[r_] === 124)
rZ.push(r_);
if (rZ.length < 4)
return;
const r$ = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|$/.exec(new TextDecoder().decode(rY.subarray(0, rZ[3] + 1)));
if (!r$)
return;
const sa = +r$[2];
const sb = +r$[3];
if (rH === null) {
rH = r$[1];
rI = sb;
}
else if (r$[1] !== rH) {
rA.textContent = t("anotherSet");
return;
}
if (sb !== rI || sa < 1 || sa > rI)
return;
if (rF.has(sa))
return;
rF.set(sa, Uint8Array.from(rY.subarray(rZ[3] + 1)));
if (rF.size === 1)
rG = Date.now();
const sc = (Date.now() - rG) / 1000;
const sd = rF.size >= 3 && rF.size < rI ? " " + t("aboutLeft").replace("{t}", durationText((rI - rF.size) * sc / rF.size)) : "";
rA.textContent = t("receivedText").replace("{k}", rF.size).replace("{n}", rI) + sd;
if (rF.size === rI)
rM();
};
ry.hidden = false;
rA.textContent = t("lookingForCodes");
rz.srcObject = rC;
try {
await rz.play();
}
catch { }
const se = () => {
if (!rJ)
return;
if (rz.readyState >= 2 && rz.videoWidth) {
const sf = Math.min(1, 640 / rz.videoWidth);
rD.width = Math.round(rz.videoWidth * sf);
rD.height = Math.round(rz.videoHeight * sf);
rE.drawImage(rz, 0, 0, rD.width, rD.height);
const sg = rE.getImageData(0, 0, rD.width, rD.height);
const sh = jsQR(sg.data, sg.width, sg.height);
if (sh && sh.binaryData)
rW(sh.binaryData);
}
setTimeout(se, 250);
};
se();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (si) => {
if (si.target.closest(".langRow"))
return;
if (si.target.closest("a[download]"))
return;
if (si.target.closest("a[href$='.html']"))
return;
if (si.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const sj = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!sj)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(sj);
});
fileInput.addEventListener("change", async () => {
const sk = fileInput.files && fileInput.files[0];
if (!sk)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (sk.type === "application/pdf") {
if (sk.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(sk);
currentPdfName = sk.name;
previewPdfName.textContent = sk.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(sk)) {
await attachSound(sk);
return;
}
if (sk.type.startsWith("video/")) {
if (sk.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const sl = await fileToDataUrl(sk);
let sm = null;
try {
sm = await withTimeout(videoThumbnail(sk), 5000);
}
catch {
sm = null;
}
currentVideo = sl;
currentVideoThumb = sm;
previewVideo.src = videoSrc(sl);
if (sm)
previewVideo.poster = sm;
else {
previewVideo.removeAttribute("poster");
posterFor(sl).catch(() => videoPlaceholder()).then((sn) => { if (currentVideo === sl)
previewVideo.poster = sn; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(sk);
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
const so = messageBox.value.trim();
if (!so && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const sp = loadEntries();
if (editIndex !== null && !sp[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const sq = composerDraft();
const sr = Object.assign({ time: now(), text: so, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const ss = editIndex !== null ? sp[editIndex] : null;
let st = null;
if (editIndex !== null && sp[editIndex]) {
const su = sp[editIndex];
const sv = (su.text || "") !== (so || "") || (su.photo || null) !== (currentPhoto || null) || (su.video || null) !== (currentVideo || null) || (su.pdf || null) !== (currentPdf || null) || (su.audio || null) !== (currentAudio || null);
if (sv) {
sr.edited = true;
sp[editIndex] = sr;
st = ss;
}
}
else {
sp.push(sr);
}
if (sp.includes(sr) && !!so && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
sr.ls = lsNameNow();
if (!saveEntries(sp, () => { restoreDraft(sq); renderList(); }))
return false;
if (sp.includes(sr) && (sr.ls || st))
keepTextFile(sr, st);
clearComposer();
renderList(sp);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(sw) {
editIndex = sw.editIndex;
messageBox.value = sw.text;
currentPhoto = sw.photo;
currentVideo = sw.video;
currentVideoThumb = sw.videoThumb;
currentPdf = sw.pdf;
currentPdfName = sw.pdfName;
currentAudio = sw.audio;
currentAudioMeta = sw.audioMeta;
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
openEditor(sw.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((sx) => {
for (const sy of sx)
for (const sz of sy)
lsNames.add(sz);
}).catch(() => { });
async function moveMediaToBlobs(sA) {
for (const sB of sA) {
if (typeof sB[1] !== "string" || !sB[1].startsWith("data:"))
continue;
sB[1] = dataUrlToBlob(sB[1]);
await LainDB.put(sB[0], sB[1]).catch(() => { });
}
let sC = [];
try {
sC = await LainDB.all("lm");
}
catch {
sC = [];
}
for (const [sD, sE] of sC) {
if (!sE || typeof sE.data !== "string" || !sE.data.startsWith("data:"))
continue;
await LainDB.put(sD, { mime: sE.mime, data: dataUrlToBlob(sE.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (sF) => {
if (sF) {
mediaOk = true;
await moveMediaToBlobs(sF);
for (const [sG, sH] of sF) {
if (sH instanceof Blob)
addMedia(sG, sH);
}
}
try {
await startPosts(sF);
}
catch {
postsBackend = "local";
}
renderList();
});
