const APP_VERSION = "0.1.213";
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
let stickToBottom = true;
postList.addEventListener("scroll", () => {
stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
}, { passive: true });
postList.addEventListener("load", (B) => {
if (B.target.tagName === "IMG" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
postList.addEventListener("loadedmetadata", (C) => {
if (C.target.tagName === "VIDEO" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
let tapScrollKeep = null;
postList.addEventListener("pointerdown", (D) => {
tapScrollKeep = D.target.closest && D.target.closest("button") ? postList.scrollTop : null;
}, true);
postList.addEventListener("click", (E) => {
if (tapScrollKeep !== null && E.target.closest && E.target.closest("button"))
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
function fileToDataUrl(F) {
return new Promise((G, I) => {
const J = new FileReader();
J.onload = () => G(J.result);
J.onerror = I;
J.readAsDataURL(F);
});
}
let editIndex = null;
const LEGACY_KEY = "kurznachrichten_test";
function convertLegacyEntry(K) {
return {
time: K.time,
text: K.text,
emojis: K.emojis || [],
photo: K.photo || null,
video: K.video || null,
edited: !!K.edited
};
}
const LainDB = window.LainDB || { ready: Promise.resolve(null), put: () => Promise.reject(new Error("no LainDB")), del: () => Promise.resolve(), get: () => Promise.resolve(undefined), keys: () => Promise.resolve([]), move: () => Promise.resolve(), all: () => Promise.resolve([]) };
const VIDEO_REF = "lainDB:";
const MEDIA_FIELDS = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
const mediaUrls = new Map();
const mediaInfo = new Map();
const pendingMedia = [];
let mediaOk = false;
function mimeOf(L) {
if (L instanceof Blob)
return L.type;
if (mediaInfo.has(L))
return mediaInfo.get(L).mime;
const N = /^data:([^;,]+)/.exec(String(L));
return N ? N[1] : "";
}
function dataUrlToBlob(O) {
const P = atob(O.slice(O.indexOf(",") + 1));
const Q = new Uint8Array(P.length);
for (let R = 0; R < P.length; R++)
Q[R] = P.charCodeAt(R);
return new Blob([Q], { type: mimeOf(O) });
}
function addMedia(T, U) {
const V = URL.createObjectURL(U);
mediaUrls.set(T, V);
mediaInfo.set(V, { key: T, mime: U.type, blob: U });
return V;
}
function keyForMedia(X) {
if (mediaInfo.has(X))
return mediaInfo.get(X).key;
const Y = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const Z = dataUrlToBlob(X);
addMedia(Y, Z);
pendingMedia.push(LainDB.put(Y, Z).then(() => true, () => false));
return Y;
}
function flushMedia() {
return Promise.all(pendingMedia.splice(0)).then((_) => _.every(Boolean));
}
const lsNames = new Set();
function lsNameNow($ = ".lt") {
const aa = new Date();
const ab = (ac) => String(ac).padStart(2, "0");
const ad = ab(aa.getDate()) + ab(aa.getMonth() + 1) + aa.getFullYear() + ab(aa.getHours()) + ab(aa.getMinutes()) + ab(aa.getSeconds());
let ae = ad + $;
for (let af = 2; lsNames.has(ae); af++)
ae = ad + "-" + af + $;
lsNames.add(ae);
return ae;
}
function keepTextFile(ag, ah) {
const ai = ah ? ah.ls : null;
if (ai)
LainDB.move(ai, "scripts", "LainArchive").catch(() => { });
if (ag.ls)
sealText(ag.text).then((aj) => LainDB.put(ag.ls, aj, "scripts")).catch(() => { });
}
function resolveMedia(ak) {
for (const al of ak) {
for (const am of MEDIA_FIELDS) {
if (typeof al[am] === "string" && al[am].startsWith(VIDEO_REF)) {
const an = mediaUrls.get(al[am].slice(VIDEO_REF.length));
if (an)
al[am] = an;
}
}
}
return ak;
}
function mediaRefsOf(ao) {
let ap = ao;
for (const aq of MEDIA_FIELDS) {
const ar = ao[aq];
if (typeof ar !== "string" || !(ar.startsWith("data:") || mediaInfo.has(ar)))
continue;
ap = Object.assign({}, ap, { [aq]: VIDEO_REF + keyForMedia(ar) });
}
return ap;
}
function mediaKeysIn(as) {
const au = new Set();
for (const av of as) {
for (const aw of MEDIA_FIELDS) {
if (typeof av[aw] === "string" && av[aw].startsWith(VIDEO_REF))
au.add(av[aw].slice(VIDEO_REF.length));
}
}
return au;
}
function removeUnusedMedia() {
const ax = mediaKeysIn(postsCache);
for (const [ay, az] of [...mediaUrls]) {
if (ax.has(ay))
continue;
URL.revokeObjectURL(az);
mediaInfo.delete(az);
mediaUrls.delete(ay);
LainDB.del(ay).catch(() => { });
}
}
let storageUnreadable = false;
const POSTS_KEY = "list";
let postsBackend = "none";
let postsCache = [];
function readLocalPosts() {
const aA = localStorage.getItem(KEY);
if (aA !== null) {
const aB = JSON.parse(aA);
if (!Array.isArray(aB))
throw new Error("posts are not a list");
return aB;
}
const aC = localStorage.getItem(LEGACY_KEY);
if (aC === null)
return [];
return JSON.parse(aC).map(convertLegacyEntry);
}
async function startPosts(aD) {
if (aD === null) {
postsBackend = "local";
return;
}
let aE = await LainDB.get(POSTS_KEY, "posts");
const aF = !Array.isArray(aE);
if (aF)
aE = readLocalPosts();
const aG = aE;
if (mediaOk)
aE = aE.map((aH) => mediaRefsOf(aH));
const aI = aE.some((aJ, aK) => aJ !== aG[aK]);
if (aF || aI) {
const aL = (await flushMedia()) && (await sealPosts(aE).then((aM) => LainDB.put(POSTS_KEY, aM, "posts")).then(() => true, () => false));
if (!aL) {
if (aF)
throw new Error("media");
aE = aG;
errorMsg.textContent = t("errMediaUpdate");
}
else if (aF) {
const aN = await LainDB.get(POSTS_KEY, "posts");
if (Array.isArray(aN) && aN.length === aE.length && localStorage.getItem(KEY) !== null) {
localStorage.removeItem(KEY);
}
}
}
await renameLsFiles(aE).catch(() => { });
postsCache = await openPosts(aE);
postsBackend = "db";
}
function loadEntries() {
if (postsBackend === "db")
return resolveMedia(postsCache.map((aO) => Object.assign({}, aO)));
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
function saveEntries(aP, aQ, aR) {
if (storageUnreadable)
return false;
if (postsBackend === "none") {
errorMsg.textContent = t("stillLoading");
return false;
}
const aS = aP.map((aT) => (mediaOk ? mediaRefsOf(aT) : aT));
if (postsBackend === "db") {
const aU = postsCache;
postsCache = aS;
flushMedia().then((aV) => {
if (!aV)
throw new Error("media");
return sealPosts(aS);
}).then((aW) => LainDB.put(POSTS_KEY, aW, "posts")).then(() => { if (mediaOk)
removeUnusedMedia(); if (aR)
aR(); }).catch((aX) => {
const aY = postsCache === aS;
if (aY)
postsCache = aU;
if (aY && aQ)
aQ();
errorMsg.textContent = aX.message === "media" ? t("errMedia")
: aX.message === "seal" ? t("errSeal")
: t("errStorage");
});
}
else {
try {
localStorage.setItem(KEY, JSON.stringify(aS));
}
catch {
errorMsg.textContent = t("errStorage");
return false;
}
if (aR)
aR();
}
return true;
}
function safeMedia(aZ, a_) {
if (typeof aZ !== "string")
return "";
if (mediaInfo.has(aZ))
return mimeOf(aZ).startsWith(a_ + "/") ? aZ : "";
return aZ.startsWith("data:" + a_ + "/") ? aZ : "";
}
function userPostFooter(a$) {
const ba = [...a$].length;
const bb = Math.ceil(ba / 4);
const bc = document.createDocumentFragment();
const bd = document.createElement("div");
bd.className = "statRule";
const be = document.createElement("div");
be.className = "time userPostFooter";
be.textContent = t("tokensText").replace("{t}", bb).replace("{c}", ba);
bc.append(bd, be);
return bc;
}
function safePdf(bf) {
if (typeof bf !== "string")
return "";
if (mediaInfo.has(bf))
return mimeOf(bf) === "application/pdf" ? bf : "";
return bf.startsWith("data:application/pdf;") ? bf : "";
}
const videoAddresses = new Map();
function videoSrc(bg) {
if (mediaInfo.has(bg))
return bg;
if (videoAddresses.has(bg))
return videoAddresses.get(bg);
const bh = atob(bg.slice(bg.indexOf(",") + 1));
const bi = new Uint8Array(bh.length);
for (let bj = 0; bj < bh.length; bj++)
bi[bj] = bh.charCodeAt(bj);
const bk = URL.createObjectURL(new Blob([bi], { type: bg.slice(5, bg.indexOf(";")) }));
videoAddresses.set(bg, bk);
return bk;
}
function withTimeout(bl, bm) {
return new Promise((bn, bo) => {
const bp = setTimeout(() => bo(new Error("timeout")), bm);
bl.then((bq) => { clearTimeout(bp); bn(bq); }, (br) => { clearTimeout(bp); bo(br); });
});
}
function videoFrame(bs) {
return new Promise((bt, bu) => {
const bv = document.createElement("video");
bv.muted = true;
bv.playsInline = true;
bv.preload = "auto";
bv.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bv);
let bw = null;
const bx = (by, bz) => { clearTimeout(bw); bv.remove(); by(bz); };
bw = setTimeout(() => bx(bu, new Error("timeout")), 8000);
let bA = false;
const bB = () => {
if (bA)
return;
bA = true;
bv.currentTime = 0.1;
};
bv.onloadedmetadata = bB;
bv.onloadeddata = bB;
bv.onseeked = () => {
try {
const bC = Math.min(1, 480 / Math.max(bv.videoWidth, bv.videoHeight, 1));
const bD = document.createElement("canvas");
bD.width = Math.max(1, Math.round(bv.videoWidth * bC));
bD.height = Math.max(1, Math.round(bv.videoHeight * bC));
bD.getContext("2d").drawImage(bv, 0, 0, bD.width, bD.height);
bx(bt, bD.toDataURL("image/jpeg", 0.8));
}
catch (bE) {
bx(bu, bE);
}
};
bv.onerror = () => bx(bu, new Error("no video"));
bv.src = bs;
});
}
function videoThumbnail(bF) {
const bG = URL.createObjectURL(bF);
return videoFrame(bG).finally(() => URL.revokeObjectURL(bG));
}
function blankPicture(bH, bI) {
return new Promise((bJ) => {
const bK = document.createElement("canvas");
bK.width = bH;
bK.height = bI;
const bL = bK.getContext("2d");
bL.fillStyle = "#000000";
bL.fillRect(0, 0, bH, bI);
const bM = Math.round(bI * 0.156), bN = Math.round(bI * 0.044);
const bO = new Image();
bO.onload = () => { bL.drawImage(bO, bH - bM - bN, bN, bM, bM); bJ(bK.toDataURL("image/jpeg", 0.85)); };
bO.onerror = () => bJ(bK.toDataURL("image/jpeg", 0.85));
bO.src = "icon-180.png";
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
function posterFor(bP) {
if (!posterCache.has(bP))
posterCache.set(bP, videoFrame(videoSrc(bP)));
return posterCache.get(bP);
}
function makePoster(bQ) {
const bR = posterSource.get(bQ);
if (!bR)
return;
posterFor(bR).catch(() => videoPlaceholder()).then((bS) => { bQ.poster = bS; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bT, bU) => {
bT.forEach((bV) => {
if (!bV.isIntersecting)
return;
bU.unobserve(bV.target);
makePoster(bV.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bW, bX) {
if (!bX)
return;
posterSource.set(bW, bX);
if (posterObserver)
posterObserver.observe(bW);
else
makePoster(bW);
}
const lainPdfCache = new Map();
async function renderFirstPage(bY) {
const bZ = await import("./lainpdf.mjs");
bZ.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const b_ = await bytesOf(bY);
const b$ = await bZ.getDocument({ data: b_ }).promise;
const ca = await b$.getPage(1);
const cb = ca.getViewport({ scale: 1 });
const cc = ca.getViewport({ scale: 900 / cb.width });
const ce = document.createElement("canvas");
ce.width = Math.round(cc.width);
ce.height = Math.round(cc.height);
await ca.render({ canvasContext: ce.getContext("2d"), viewport: cc }).promise;
if (typeof b$.destroy === "function")
b$.destroy();
return ce.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(cf) {
const cg = safePdf(cf.pdf);
const ch = document.createElement("img");
ch.alt = t("firstPdfPage");
ch.className = "postImage";
if (lainPdfCache.has(cg)) {
ch.src = lainPdfCache.get(cg);
}
else {
renderFirstPage(cg).then((ci) => {
lainPdfCache.set(cg, ci);
ch.src = ci;
}).catch(() => {
ch.style.display = "none";
});
}
return ch;
}
function openPdfData(cj) {
try {
if (mediaInfo.has(cj)) {
if (!window.open(cj, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const ck = Uint8Array.from(atob(cj.slice(cj.indexOf(",") + 1)), (cl) => cl.charCodeAt(0));
const cm = URL.createObjectURL(new Blob([ck], { type: "application/pdf" }));
if (!window.open(cm, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cm), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cn) {
const co = safePdf(cn.pdf);
if (!co)
return null;
const cp = document.createElement("a");
cp.href = "#";
cp.textContent = t("openPdf") + (cn.pdfName ? ": " + cn.pdfName : "");
cp.className = "postLink";
cp.addEventListener("click", (cq) => {
cq.preventDefault();
openPdfData(co);
});
return cp;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(cr) {
return cr.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(cr.name);
}
function bytesToDataUrl(cs, ct) {
let cu = "";
for (let cv = 0; cv < cs.length; cv += 0x8000)
cu += String.fromCharCode.apply(null, cs.subarray(cv, cv + 0x8000));
return "data:" + ct + ";base64," + btoa(cu);
}
function id3Text(cw) {
const cx = cw[0];
const cy = cx === 1 ? "utf-16" : cx === 2 ? "utf-16be" : cx === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cy).decode(cw.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cz) {
const cA = cz[0];
const cB = cz.indexOf(0, 1);
if (cB < 0)
return null;
let cC = cB + 2;
if (cA === 1 || cA === 2) {
while (cC + 1 < cz.length && (cz[cC] !== 0 || cz[cC + 1] !== 0))
cC += 2;
cC += 2;
}
else {
while (cC < cz.length && cz[cC] !== 0)
cC++;
cC += 1;
}
const cD = cz.subarray(cC);
const cE = cD[0] === 0xFF && cD[1] === 0xD8 ? "image/jpeg" : cD[0] === 0x89 && cD[1] === 0x50 ? "image/png" : "";
return cE ? { mime: cE, bytes: cD } : null;
}
function readId3(cF) {
const cG = new Uint8Array(cF);
const cH = {};
if (cG.length < 10 || cG[0] !== 0x49 || cG[1] !== 0x44 || cG[2] !== 0x33)
return cH;
const cI = cG[3];
if (cI !== 3 && cI !== 4)
return cH;
const cJ = (cK) => (cG[cK] << 21) | (cG[cK + 1] << 14) | (cG[cK + 2] << 7) | cG[cK + 3];
const cL = (cM) => ((cG[cM] << 24) >>> 0) + (cG[cM + 1] << 16) + (cG[cM + 2] << 8) + cG[cM + 3];
const cN = cI === 4 ? cJ : cL;
const cO = Math.min(cG.length, 10 + cJ(6));
let cP = 10;
if (cG[5] & 0x40)
cP += cI === 4 ? cJ(10) : 4 + cL(10);
while (cP + 10 <= cO && cG[cP] !== 0) {
const cQ = String.fromCharCode(cG[cP], cG[cP + 1], cG[cP + 2], cG[cP + 3]);
const cR = cN(cP + 4);
const cS = cG[cP + 9];
const cT = cI === 4 ? cS & 0x0C : cS & 0xC0;
const cU = cP + 10;
const cV = cG.subarray(cU, Math.min(cO, cU + cR));
if (!cT && cV.length) {
if (cQ === "TIT2")
cH.title = id3Text(cV);
else if (cQ === "TPE1")
cH.artist = id3Text(cV);
else if (cQ === "TALB")
cH.album = id3Text(cV);
else if (cQ === "TYER" || cQ === "TDRC")
cH.year = id3Text(cV).slice(0, 4);
else if (cQ === "APIC" && !cH.cover)
cH.cover = id3Picture(cV);
}
cP = cU + cR;
}
return cH;
}
function audioLength(cW) {
return new Promise((cX) => {
const cY = URL.createObjectURL(cW);
const cZ = new Audio();
const c_ = (c$) => { URL.revokeObjectURL(cY); cX(c$); };
cZ.preload = "metadata";
cZ.onloadedmetadata = () => c_(isFinite(cZ.duration) ? cZ.duration : 0);
cZ.onerror = () => c_(0);
setTimeout(() => c_(0), 5000);
cZ.src = cY;
});
}
function durationText(da) {
if (!da || !isFinite(da))
return "";
return Math.floor(da / 60) + ":" + String(Math.floor(da % 60)).padStart(2, "0");
}
function audioFieldsOf(dc, dd) {
if (!dc || !dd)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dc, audioName: dd.name, audioTitle: dd.title, audioArtist: dd.artist, audioAlbum: dd.album, audioYear: dd.year, audioDuration: dd.duration, audioCover: dd.cover };
}
function showAudioPreview(df) {
previewAudioName.textContent = df ? [df.title, df.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = df ? "block" : "none";
previewAudioCover.hidden = !df;
if (!df) {
previewAudioCover.removeAttribute("src");
return;
}
if (df.cover)
previewAudioCover.src = df.cover;
else
audioPlaceholder().then((dg) => { if (currentAudioMeta === df)
previewAudioCover.src = dg; });
}
async function attachSound(dh) {
if (dh.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const di = await dh.arrayBuffer();
const dj = readId3(di);
const dk = dh.name.includes(".") ? dh.name.split(".").pop().toLowerCase() : "";
const dl = bytesToDataUrl(new Uint8Array(di), AUDIO_MIME[dk] || dh.type || "audio/mpeg");
const dm = dj.cover ? await scaleTo(bytesToDataUrl(dj.cover.bytes, dj.cover.mime), 480).catch(() => null) : null;
const dn = await audioLength(dh);
currentAudio = dl;
currentAudioMeta = {
name: dh.name,
title: dj.title || dh.name.replace(/\.[^.]+$/, ""),
artist: dj.artist || "",
album: dj.album || "",
year: dj.year || "",
duration: dn,
cover: dm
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
function audioCardFor(dp) {
const dq = safeMedia(dp.audio, "audio");
if (!dq)
return null;
const dr = document.createElement("div");
dr.className = "audioCard";
const ds = document.createElement("div");
ds.className = "audioCover";
const du = safeMedia(dp.audioCover, "image");
if (du) {
const dv = document.createElement("img");
dv.alt = t("coverOf") + (dp.audioTitle || t("thisTrack"));
dv.src = du;
ds.appendChild(dv);
}
else {
const dw = document.createElement("img");
dw.alt = t("coverOf") + (dp.audioTitle || t("thisTrack"));
audioPlaceholder().then((dz) => { dw.src = dz; });
ds.appendChild(dw);
}
const dA = document.createElement("button");
dA.type = "button";
dA.className = "send-btn audioPlay";
showAudioState(dA, false);
dA.addEventListener("click", (dB) => {
dB.stopPropagation();
toggleTrack(dq, dA);
});
ds.appendChild(dA);
const dC = document.createElement("div");
dC.className = "audioMeta";
const dD = [dp.audioArtist, dp.audioAlbum, dp.audioYear].filter(Boolean).join(", ");
[[dp.audioTitle || dp.audioName || t("music"), "audioTitle"], [dD, "audioArtist"], [durationText(dp.audioDuration), "audioInfo"]].forEach(([dE, dF]) => {
if (!dE)
return;
const dG = document.createElement("div");
dG.className = dF;
dG.textContent = dE;
dC.appendChild(dG);
});
dr.append(ds, dC);
return dr;
}
let currentTrack = null;
function showAudioState(dH, dI) {
dH.innerHTML = dI ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dH.setAttribute("aria-label", dI ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dJ, dK) {
if (!currentTrack || currentTrack.button !== dK) {
stopAudioTrack();
const dL = new Audio(videoSrc(dJ));
dL.addEventListener("ended", () => showAudioState(dK, false));
currentTrack = { audio: dL, button: dK };
}
const dM = currentTrack.audio;
if (dM.paused) {
dM.play().then(() => showAudioState(dK, true)).catch(() => showAudioState(dK, false));
}
else {
dM.pause();
showAudioState(dK, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dN, dO, dP) {
const dQ = document.createElement("div");
dQ.className = "swipeWrap";
const dR = document.createElement("button");
dR.className = "trash-btn";
dR.setAttribute("aria-label", t("deletePost"));
dR.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dR.addEventListener("click", (dS) => { dS.stopPropagation(); dO(); });
dN.classList.add("swipeCard");
dQ.appendChild(dR);
dQ.appendChild(dN);
let dT = false, dU = 0, dV = 0, dW = 0, dX = false, dY = 0, dZ = false;
const d_ = (d$, ea) => {
dN.style.transition = ea ? "transform 0.2s ease" : "none";
dN.style.transform = "translateX(" + d$ + "px)";
dY = d$;
};
dN.addEventListener("pointerdown", (eb) => {
dU = eb.clientX;
dV = eb.clientY;
dW = dY;
dX = false;
dZ = true;
});
dN.addEventListener("pointermove", (ec) => {
if (!dZ)
return;
const ed = ec.clientX - dU;
const ee = ec.clientY - dV;
if (!dX) {
if (Math.abs(ee) > 8 && Math.abs(ee) >= Math.abs(ed)) {
dZ = false;
return;
}
if (Math.abs(ed) > 8) {
dX = true;
dN.setPointerCapture(ec.pointerId);
}
}
if (dX)
d_(Math.max(-SWIPE_REVEAL, Math.min(0, dW + ed)), false);
});
const ef = () => {
dZ = false;
if (!dX)
return;
dT = dY < -SWIPE_REVEAL / 2;
d_(dT ? -SWIPE_REVEAL : 0, true);
};
dN.addEventListener("pointerup", ef);
dN.addEventListener("pointercancel", ef);
dN.addEventListener("click", (eg) => {
if (dX) {
eg.stopPropagation();
dX = false;
return;
}
if (dT) {
eg.stopPropagation();
dT = false;
d_(0, true);
return;
}
if (eg.target.closest && eg.target.closest("video"))
return;
dP();
});
return dQ;
}
function addInlineLainScript(eh, ei) {
const ej = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let ek = 0;
let eo;
while ((eo = ej.exec(ei))) {
const ep = eo[0];
if (/^[@#]/.test(ep) && /[\p{L}\p{N}_.&\/]/u.test(eo.index > 0 ? ei.charAt(eo.index - 1) : ""))
continue;
if (eo.index > ek)
eh.appendChild(document.createTextNode(ei.slice(ek, eo.index)));
let eq;
if (ep.startsWith("||")) {
eq = document.createElement("span");
eq.className = "spoiler";
eq.textContent = ep.slice(2, -2);
eq.addEventListener("click", (er) => {
er.stopPropagation();
eq.classList.toggle("revealed");
});
}
else if (ep.startsWith("**")) {
eq = document.createElement("strong");
eq.textContent = ep.slice(2, -2);
}
else if (ep.startsWith("~~")) {
eq = document.createElement("s");
eq.textContent = ep.slice(2, -2);
}
else if (ep.startsWith("{{")) {
eq = document.createElement("code");
eq.textContent = ep.slice(2, -2);
}
else if (ep.startsWith("[")) {
const et = ep.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
eq = document.createElement("a");
eq.href = et[2];
eq.target = "_blank";
eq.rel = "noopener noreferrer";
eq.textContent = et[1];
eq.addEventListener("click", (eu) => eu.stopPropagation());
}
else if (ep.startsWith("@") || ep.startsWith("#")) {
eq = document.createElement("a");
eq.href = "#";
eq.className = ep.startsWith("@") ? "mention" : "hashtag";
eq.textContent = ep;
eq.addEventListener("click", (ew) => {
ew.preventDefault();
ew.stopPropagation();
openTagPage(ep[0], ep.slice(1));
});
}
else {
eq = document.createElement("em");
eq.textContent = ep.slice(1, -1);
}
eh.appendChild(eq);
ek = eo.index + ep.length;
}
if (ek < ei.length)
eh.appendChild(document.createTextNode(ei.slice(ek)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(ex) {
const ey = CAPSULE_RE.exec(ex || "");
if (!ey)
return null;
const ez = +ey[2], eA = +ey[3];
const eB = new Date(+ey[1], ez - 1, eA, ey[4] ? +ey[4] : 0, ey[5] ? +ey[5] : 0);
if (eB.getMonth() !== ez - 1 || eB.getDate() !== eA)
return null;
return { opens: eB, hasTime: !!ey[4], body: ex.slice(ey[0].length) };
}
function capsuleLocked(eC) {
const eD = capsuleOf(eC);
return !!eD && (Date.now() < eD.opens.getTime() || isSealed(eC));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eE, eF) => {
const eG = indexedDB.open("wiredKeys", 1);
eG.onupgradeneeded = () => eG.result.createObjectStore("keys");
eG.onsuccess = () => eE(eG.result);
eG.onerror = () => eF(eG.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eH = await openKeyDb();
const eI = await new Promise((eJ, eK) => {
const eL = eH.transaction("keys").objectStore("keys").get("capsule");
eL.onsuccess = () => eJ(eL.result);
eL.onerror = () => eK(eL.error);
});
if (eI)
return eI;
const eM = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eN, eO) => {
const eP = eH.transaction("keys", "readwrite");
eP.objectStore("keys").put(eM, "capsule");
eP.oncomplete = () => eN();
eP.onerror = () => eO(eP.error);
});
return eM;
})().catch((eQ) => { capsuleKeyPromise = null; throw eQ; });
}
return capsuleKeyPromise;
}
function bytesToB64(eR) {
let eS = "";
for (const eT of eR)
eS += String.fromCharCode(eT);
return btoa(eS);
}
function b64ToBytes(eU) {
return Uint8Array.from(atob(eU), (eV) => eV.charCodeAt(0));
}
function isSealed(eW) {
const eX = CAPSULE_RE.exec(eW || "");
return !!eX && eX[0].endsWith("\n") && eW.slice(eX[0].length).startsWith(SEAL_MARK);
}
async function sealText(eY) {
const eZ = CAPSULE_RE.exec(eY || "");
if (!eZ || !eZ[0].endsWith("\n") || isSealed(eY))
return eY;
const e_ = eZ[0].slice(0, -1);
const e$ = await capsuleKey();
const fa = crypto.getRandomValues(new Uint8Array(12));
const fb = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fa, additionalData: new TextEncoder().encode(e_), tagLength: 128 }, e$, new TextEncoder().encode(eY.slice(eZ[0].length))));
const fc = new Uint8Array(12 + fb.length);
fc.set(fa, 0);
fc.set(fb, 12);
return e_ + "\n" + SEAL_MARK + bytesToB64(fc);
}
async function openText(fd) {
if (!isSealed(fd))
return fd;
const fe = CAPSULE_RE.exec(fd);
const ff = fe[0].slice(0, -1);
try {
const fg = await capsuleKey();
const fh = b64ToBytes(fd.slice(fe[0].length + SEAL_MARK.length));
const fi = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fh.subarray(0, 12), additionalData: new TextEncoder().encode(ff), tagLength: 128 }, fg, fh.subarray(12));
return ff + "\n" + new TextDecoder().decode(fi);
}
catch {
return fd;
}
}
async function openPosts(fj) {
return Promise.all(fj.map(async (fk) => (fk.text ? Object.assign({}, fk, { text: await openText(fk.text) }) : fk)));
}
async function sealPosts(fl) {
try {
return await Promise.all(fl.map(async (fm) => (fm.text && capsuleOf(fm.text) ? Object.assign({}, fm, { text: await sealText(fm.text) }) : fm)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fo) {
const fp = capsuleOf(fo);
return fp ? fp.body : (fo || "");
}
function tagsOf(fq, fs) {
const ft = fs === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...fq.matchAll(ft)].map((fu) => fu[1].toLowerCase());
}
function openTagPage(fv, fw) {
const fx = fw.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fy) => fy.remove());
const fz = loadEntries().filter((fA) => fA.text && !capsuleLocked(fA.text) && tagsOf(visibleText(fA.text), fv).includes(fx)).reverse();
const fB = document.createElement("div");
fB.className = "mentionPage";
const fC = document.createElement("div");
fC.className = "scriptFileTitle";
fC.textContent = fv + fw + " \u00B7 " + fz.length + (fz.length === 1 ? t("postOne") : t("postMany"));
fB.appendChild(fC);
if (fz.length === 0) {
const fD = document.createElement("div");
fD.className = "scriptsEmpty";
fD.textContent = t("noPostsWith").replace("{x}", fv + fw);
fB.appendChild(fD);
}
for (const fE of fz) {
const fF = document.createElement("div");
fF.className = "mentionPost";
const fG = document.createElement("div");
fG.className = "time";
fG.textContent = timeOnScreen(fE.time) + (fE.edited ? " \u00B7 " + t("editedMark") : "");
const fH = document.createElement("div");
fH.className = "text";
renderLainScript(fH, visibleText(fE.text));
fF.append(fG, fH);
fB.appendChild(fF);
}
openFullPanel(fB);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fI, fJ, fK) {
const fL = document.createElement("span");
fL.className = fJ;
fL.textContent = fK;
fI.appendChild(fL);
}
function highlightCode(fM, fN) {
CODE_TOKEN.lastIndex = 0;
let fO;
while ((fO = CODE_TOKEN.exec(fN)) !== null) {
const fP = fO[0];
const fQ = fN.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fP.startsWith("//") || fP.startsWith("/*")) {
addSpan(fM, "token comment", fP);
}
else if (fP[0] === '"' || fP[0] === "'") {
const fR = fP.split(/(\\.)/);
fR.forEach(fS => {
if (!fS)
return;
addSpan(fM, fS.startsWith("\\") ? "token regex" : "token string", fS);
});
}
else if (fP[0] === "#" || /^[ \t]+#/.test(fP)) {
const fT = fP.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fM, "token keyword", fT[1]);
fT[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fU => {
if (!fU)
return;
addSpan(fM, /^[<"]/.test(fU) ? "token string" : "", fU);
});
}
else if (/^\d/.test(fP)) {
addSpan(fM, "token number", fP);
}
else if (/^[A-Za-z_]/.test(fP)) {
if (CODE_KEYWORDS.has(fP))
addSpan(fM, "token keyword", fP);
else if (fQ && fQ[1] === "(")
addSpan(fM, "token function", fP);
else
fM.appendChild(document.createTextNode(fP));
}
else {
fM.appendChild(document.createTextNode(fP));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fV, fW) {
const fX = document.createElement("div");
fX.className = "md-codeBox";
const fY = document.createElement("div");
fY.className = "md-codeHead";
const fZ = document.createElement("span");
fZ.textContent = t("codeWord");
const f_ = document.createElement("span");
f_.className = "md-codeTools";
const f$ = document.createElement("button");
f$.type = "button";
f$.setAttribute("aria-label", t("copyCode"));
f$.innerHTML = CODE_ICON_COPY;
const ga = document.createElement("button");
ga.type = "button";
ga.setAttribute("aria-label", t("showCodeFull"));
ga.innerHTML = CODE_ICON_FULL;
f_.append(f$, ga);
fY.append(fZ, f_);
fX.append(fY, fV);
f$.addEventListener("click", async (gb) => {
gb.stopPropagation();
try {
await navigator.clipboard.writeText(fW.textContent);
fZ.textContent = t("copied");
setTimeout(() => { fZ.textContent = t("codeWord"); }, 1500);
}
catch { }
});
ga.addEventListener("click", (gc) => {
gc.stopPropagation();
openCodeFull(fW);
});
return fX;
}
function openCodeFull(gd) {
const ge = document.createElement("div");
ge.className = "md-codeBox";
const gf = document.createElement("div");
gf.className = "md-codeHead";
const gg = document.createElement("span");
gg.textContent = t("codeWord");
const gh = document.createElement("span");
gh.className = "md-codeTools";
const gi = document.createElement("button");
gi.type = "button";
gi.setAttribute("aria-label", t("copyCode"));
gi.innerHTML = CODE_ICON_COPY;
gi.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gd.textContent);
gg.textContent = t("copied");
setTimeout(() => { gg.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gh.appendChild(gi);
gf.append(gg, gh);
const gj = document.createElement("pre");
gj.className = "md-code language-arm codeFullText";
gj.appendChild(gd.cloneNode(true));
ge.append(gf, gj);
openFullPanel(ge);
}
function openFullPanel(gk) {
const gl = document.createElement("div");
gl.className = "codeFull";
const gm = document.createElement("button");
gm.type = "button";
gm.className = "plus-btn";
gm.setAttribute("aria-label", t("close"));
gm.innerHTML = CODE_ICON_BACK;
gl.append(gm, gk);
gm.addEventListener("click", (gn) => { gn.stopPropagation(); gl.remove(); });
document.body.appendChild(gl);
}
function pngBlobOf(go) {
return new Promise((gp, gq) => {
const gr = new Image();
gr.onload = () => {
const gs = document.createElement("canvas");
gs.width = gr.naturalWidth;
gs.height = gr.naturalHeight;
gs.getContext("2d").drawImage(gr, 0, 0);
gs.toBlob((gt) => (gt ? gp(gt) : gq(new Error("no image"))), "image/png");
};
gr.onerror = gq;
gr.src = go;
});
}
async function shareVideo(gu) {
const gv = await (await fetch(gu)).blob();
const gw = new File([gv], "wired-video.mp4", { type: gv.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gw] })) {
await navigator.share({ files: [gw], title: "Wired video" });
}
}
async function shareOrDownload(gx) {
if (navigator.canShare && navigator.canShare({ files: [gx] })) {
try {
await navigator.share({ files: [gx], title: gx.name });
return;
}
catch (gy) {
if (gy && gy.name === "AbortError")
return;
}
}
const gz = URL.createObjectURL(gx);
const gA = document.createElement("a");
gA.href = gz;
gA.download = gx.name;
document.body.appendChild(gA);
gA.click();
gA.remove();
setTimeout(() => URL.revokeObjectURL(gz), 1000);
}
async function downloadTextFile(gB) {
try {
let gC = gB.ls || null;
let gD = gC ? await LainDB.get(gC, "scripts") : undefined;
if (typeof gD === "string") {
gD = await openText(gD);
if (isSealed(gD))
return;
}
else {
gC = lsNameNow();
gD = gB.text;
await LainDB.put(gC, await sealText(gD), "scripts");
const gE = loadEntries();
const gF = gE.findIndex((gG) => gG.time === gB.time && gG.text === gB.text && !gG.photo && !gG.video && !gG.pdf);
if (gF >= 0) {
gE[gF].ls = gC;
saveEntries(gE);
}
}
await shareOrDownload(new File([gD], gC, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gH) {
const gI = safeMedia(gH.photo, "image");
if (gI)
return { src: gI, name: "picture" + extOf(gI, ".jpg"), label: "picture" };
const gJ = safeMedia(gH.video, "video");
if (gJ)
return { src: gJ, name: "video" + extOf(gJ, ".mp4"), label: "video" };
const gK = safePdf(gH.pdf);
if (gK)
return { src: gK, name: gH.pdfName || "document.pdf", label: "PDF" };
const gL = safeMedia(gH.audio, "audio");
if (gL)
return { src: gL, name: gH.audioName || "music" + extOf(gL, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gM, gN) {
const gO = mediaInfo.has(gM) ? mediaInfo.get(gM).blob : dataUrlToBlob(gM);
return new File([gO], gN, { type: mimeOf(gM) });
}
function sharePost(gP) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gQ = {};
if (gP.text)
gQ.text = gP.text;
const gR = postMediaFile(gP);
if (gR) {
let gS = null;
try {
gS = fileOfMedia(gR.src, gR.name);
}
catch {
gS = null;
}
if (gS && navigator.canShare && navigator.canShare({ files: [gS] }))
gQ.files = [gS];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gQ.text && !gQ.files)
return;
try {
navigator.share(gQ).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gT, gU) {
let gV;
try {
gV = fileOfMedia(gT, gU);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gV).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gW) {
const gX = document.createDocumentFragment();
const gY = safeMedia(gW.photo, "image");
const gZ = safeMedia(gW.video, "video");
const g_ = safePdf(gW.pdf);
const g$ = safeMedia(gW.audio, "audio");
const ha = document.createElement("div");
ha.className = "userPostHeader";
const hb = timeOnScreen(gW.time) + (gW.edited ? " \u00B7 " + t("editedMark") : "");
const hc = document.createElement("span");
hc.className = "time";
hc.textContent = hb;
ha.appendChild(hc);
if (gW.text || gY || gZ || g_ || g$) {
const hd = document.createElement("span");
hd.className = "md-codeTools";
const he = document.createElement("button");
he.type = "button";
he.setAttribute("aria-label", gW.text ? t("copyPost") : gY ? t("copyPicture") : gZ ? t("shareVideo") : g$ ? t("shareMusic") : t("sharePdf"));
he.innerHTML = CODE_ICON_COPY;
const hf = document.createElement("button");
hf.type = "button";
hf.setAttribute("aria-label", t("showPostFull"));
hf.innerHTML = CODE_ICON_FULL;
const hg = document.createElement("button");
hg.type = "button";
hg.setAttribute("aria-label", t("sharePost"));
hg.innerHTML = CODE_ICON_SHARE;
hg.addEventListener("click", (hh) => {
hh.stopPropagation();
sharePost(gW);
});
let hi = null;
const hj = postMediaFile(gW);
if (hj || gW.text) {
hi = document.createElement("button");
hi.type = "button";
hi.setAttribute("aria-label", hj ? t("downloadWord") + hj.label : t("downloadText"));
hi.innerHTML = CODE_ICON_DOWNLOAD;
hi.addEventListener("click", (hk) => {
hk.stopPropagation();
if (hj)
downloadMediaFile(hj.src, hj.name);
else
downloadTextFile(gW);
});
}
const hl = () => {
hc.textContent = t("copied");
setTimeout(() => { hc.textContent = hb; }, 1500);
};
he.addEventListener("click", async (hn) => {
hn.stopPropagation();
try {
if (gW.text) {
await navigator.clipboard.writeText(gW.text);
hl();
}
else if (gY) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gY) })]);
hl();
}
else if (gZ) {
await shareVideo(videoSrc(gZ));
}
else if (g_) {
const ho = await (await fetch(g_)).blob();
await shareOrDownload(new File([ho], gW.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (g$) {
const hp = await (await fetch(g$)).blob();
await shareOrDownload(new File([hp], gW.audioName || "sound.mp3", { type: hp.type || "audio/mpeg" }));
}
}
catch { }
});
hf.addEventListener("click", (hq) => {
hq.stopPropagation();
if (g$) {
const hr = document.createElement("div");
hr.className = "codeFullStack";
hr.appendChild(audioCardFor(gW));
if (gW.text) {
const hs = document.createElement("div");
hs.className = "text";
renderLainScript(hs, visibleText(gW.text));
hr.appendChild(hs);
}
openFullPanel(hr);
return;
}
if (gZ || gY) {
const ht = document.createElement("div");
ht.className = "codeFullStack";
if (gZ) {
const hu = document.createElement("video");
hu.className = "codeFullMedia";
hu.controls = true;
hu.playsInline = true;
hu.src = videoSrc(gZ);
ht.appendChild(hu);
}
else {
const hv = document.createElement("img");
hv.className = "codeFullMedia";
hv.alt = t("photoInPost");
hv.src = gY;
ht.appendChild(hv);
}
if (gW.text) {
const hw = document.createElement("div");
hw.className = "text";
renderLainScript(hw, visibleText(gW.text));
ht.appendChild(hw);
}
openFullPanel(ht);
}
else if (gW.text) {
const hx = document.createElement("div");
hx.className = "text";
renderLainScript(hx, visibleText(gW.text));
openFullPanel(hx);
}
else if (g_) {
openPdfData(g_);
}
});
hd.append(hg, he, ...(hi ? [hi] : []), hf);
ha.appendChild(hd);
}
const hy = document.createElement("div");
hy.className = "statRule headRule";
gX.append(ha, hy);
return gX;
}
function renderLainScript(hz, hA) {
const hB = hA.split("\n");
for (let hC = 0; hC < hB.length; hC++) {
const hD = hB[hC];
if (hD.trim() === "{{") {
const hE = hB.findIndex((hF, hG) => hG > hC && hF.trim() === "}}");
if (hE > hC) {
const hH = document.createElement("pre");
hH.className = "md-code language-arm";
const hI = document.createElement("code");
highlightCode(hI, hB.slice(hC + 1, hE).join("\n"));
hH.appendChild(hI);
hz.appendChild(codeBox(hH, hI));
hC = hE;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hD)) {
hz.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hJ = document.createElement("div");
hJ.className = "md-line";
let hK = hD;
let hL;
if ((hL = /^(#{1,4})\s+(.*)$/.exec(hD))) {
hJ.classList.add("md-heading", "md-h" + hL[1].length);
hK = hL[2];
}
else if ((hL = /^((?:>\s?)+)(.*)$/.exec(hD))) {
const hM = Math.min(4, (hL[1].match(/>/g) || []).length);
hJ.classList.add("md-quote", "md-quote-" + hM);
hK = hL[2];
}
else {
const hN = /^([ \t]*)(.*)$/.exec(hD);
const hO = Math.min(4, Math.floor(hN[1].replace(/\t/g, "  ").length / 2));
if (hO > 0)
hJ.classList.add("md-indent-" + hO);
hK = hN[2];
if ((hL = /^[-*+]\s+(.*)$/.exec(hK))) {
hK = "\u2022 " + hL[1];
hJ.classList.add("md-item");
}
}
addInlineLainScript(hJ, hK);
hz.appendChild(hJ);
}
}
function linkPreviewFor(hP) {
const hQ = /https:\/\/[^\s<>"']+/.exec(hP || "");
if (!hQ)
return null;
const hR = hQ[0].replace(/[.,;:!?)]+$/, "");
let hS = "";
try {
hS = new URL(hR).hostname;
}
catch (hT) {
return null;
}
if (!hS)
return null;
const hU = document.createElement("div");
hU.className = "linkPreview";
const hV = document.createElement("a");
hV.className = "linkPreviewPic";
hV.href = hR;
hV.target = "_blank";
hV.rel = "noopener noreferrer";
hV.setAttribute("aria-label", t("openLink"));
const hW = document.createElement("img");
hW.src = "link-default.png";
hW.alt = "";
hW.width = 1200;
hW.height = 630;
hW.loading = "lazy";
hV.appendChild(hW);
const hX = document.createElement("a");
hX.className = "linkPreviewDomain";
hX.href = hR;
hX.target = "_blank";
hX.rel = "noopener noreferrer";
hX.textContent = hS;
hU.append(hV, hX);
return hU;
}
function renderList(hY) {
stopAudioTrack();
const hZ = hY || loadEntries();
nextCapsuleAt = Math.min(...hZ.map((h_) => { const h$ = capsuleOf(h_.text); return h$ && Date.now() < h$.opens.getTime() ? h$.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (hZ.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const ia = document.createDocumentFragment();
hZ.map((ib, ic) => ({ e: ib, i: ic })).forEach(({ e: ie, i: ig }) => {
const ih = document.createElement("div");
ih.className = "entry";
const ii = capsuleOf(ie.text);
if (ii && capsuleLocked(ie.text)) {
const ij = isSealed(ie.text);
ih.classList.add("locked");
ih.appendChild(userPostHeader({ time: ie.time, edited: ie.edited }));
const ik = document.createElement("div");
ik.className = "capsuleNote";
ik.textContent = ij && Date.now() >= ii.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(ii.opens);
ih.appendChild(ik);
ia.appendChild(makeSwipeable(ih, () => deleteEntry(ig), () => { if (!ij)
editEntry(ig); }));
return;
}
ih.appendChild(userPostHeader(Object.assign({}, ie, { text: visibleText(ie.text) })));
if (safeMedia(ie.photo, "image")) {
const il = document.createElement("img");
il.src = safeMedia(ie.photo, "image");
il.alt = t("photoInPost");
il.className = "postMedia";
ih.classList.add("hasMedia");
ih.appendChild(il);
}
if (safeMedia(ie.video, "video")) {
const im = document.createElement("video");
im.src = videoSrc(safeMedia(ie.video, "video"));
im.controls = true;
im.preload = "metadata";
if (safeMedia(ie.videoThumb, "image"))
im.poster = safeMedia(ie.videoThumb, "image");
else
queuePoster(im, safeMedia(ie.video, "video"));
im.playsInline = true;
im.className = "postVideo postMedia";
ih.classList.add("hasMedia");
ih.appendChild(im);
}
const io = pdfLinkFor(ie);
if (io) {
ih.appendChild(pdfPreviewFor(ie));
ih.appendChild(io);
}
const ip = audioCardFor(ie);
if (ip)
ih.appendChild(ip);
const iq = visibleText(ie.text);
if (!safeMedia(ie.photo, "image") && !safeMedia(ie.video, "video")) {
const ir = linkPreviewFor(iq);
if (ir)
ih.appendChild(ir);
}
if (iq) {
const is = document.createElement("div");
is.className = "text";
renderLainScript(is, iq);
ih.appendChild(is);
ih.appendChild(userPostFooter(iq));
}
if (ie.emojis && ie.emojis.length) {
const iu = document.createElement("div");
iu.className = "emojis";
iu.textContent = ie.emojis.join(" ");
ih.appendChild(iu);
}
ia.appendChild(makeSwipeable(ih, () => deleteEntry(ig), () => editEntry(ig)));
});
postList.appendChild(ia);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iw) {
editArea.value = iw;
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
function editEntry(ix) {
const iy = loadEntries()[ix];
if (!iy)
return;
editIndex = ix;
const iz = [iy.text || "", ...(iy.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iy.photo || null;
currentVideo = iy.video || null;
currentVideoThumb = safeMedia(iy.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iy.pdf) || null;
currentPdfName = iy.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iy.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iy.audioName || "", title: iy.audioTitle || "", artist: iy.audioArtist || "", album: iy.audioAlbum || "", year: iy.audioYear || "", duration: iy.audioDuration || 0, cover: safeMedia(iy.audioCover, "image") || null } : null;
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
openEditor(iz);
}
function deleteEntry(iA) {
const iB = loadEntries();
const iC = iB[iA];
iB.splice(iA, 1);
const iD = () => { if (iC && iC.ls)
LainDB.del(iC.ls, "scripts").catch(() => { }); };
saveEntries(iB, () => renderList(), iD);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const iE = messageBox.scrollHeight;
const iF = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(iE, iF) + "px";
messageBox.style.overflowY = iE > iF ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const iG = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !iG;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(iH) {
const iI = iH || new Date();
const iJ = iI.toLocaleDateString("en-GB", { weekday: "short" });
const iK = iI.toLocaleDateString("en-GB", { month: "short" });
const iL = iI.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return iJ + " " + iI.getDate() + ". " + iK + " " + iI.getFullYear() + " @ " + iL;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(iM) { return iM.charAt(0).toUpperCase() + iM.slice(1); }
function dateTextOnScreen(iN) {
if (isEnglish())
return now(iN);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(iN);
}
function timeOnScreen(iO) {
const iP = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(iO || "");
const iQ = iP ? MONTHS_EN.indexOf(iP[2]) : -1;
if (!iP || iQ < 0 || isEnglish())
return iO;
const iR = (+iP[4] % 12) + (iP[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+iP[3], iQ, +iP[1], iR, +iP[5]));
}
function monthOnScreen(iS) {
if (isEnglish())
return MONTH_NAMES[iS];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, iS, 1)));
}
function dayOnScreen(iT, iU, iV) {
if (isEnglish())
return iV + " " + MONTHS_EN[iU - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(iT, iU - 1, iV));
}
function shrinkPhoto(iW) {
return new Promise((iX, iY) => {
const iZ = URL.createObjectURL(iW);
const i_ = new Image();
i_.onload = () => {
const i$ = 900;
const ja = Math.min(1, i$ / Math.max(i_.width, i_.height));
const jb = document.createElement("canvas");
jb.width = Math.round(i_.width * ja);
jb.height = Math.round(i_.height * ja);
const jc = jb.getContext("2d");
jc.fillStyle = "#ffffff";
jc.fillRect(0, 0, jb.width, jb.height);
jc.drawImage(i_, 0, 0, jb.width, jb.height);
URL.revokeObjectURL(iZ);
iX(jb.toDataURL("image/jpeg", 0.8));
};
i_.onerror = () => { URL.revokeObjectURL(iZ); iY(); };
i_.src = iZ;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jd = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jd && !searchOnlyEdited)
return;
const je = loadEntries().map((jf, jg) => ({ e: jf, i: jg })).filter(({ e: jh }) => {
if (searchOnlyEdited && !jh.edited)
return false;
if (capsuleLocked(jh.text))
return false;
if (!jd)
return true;
const ji = jh.pdf ? " open pdf " + (jh.pdfName || "") : "";
const jj = jh.audio ? " " + [jh.audioTitle, jh.audioArtist, jh.audioAlbum].filter(Boolean).join(" ") : "";
const jk = ((jh.time || "") + " " + visibleText(jh.text) + " " + (jh.emojis || []).join(" ") + ji + jj).toLowerCase();
return jk.includes(jd);
});
if (je.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
je.forEach(({ e: jl, i: jm }) => {
const jn = document.createElement("div");
jn.className = "entry";
jn.appendChild(userPostHeader(Object.assign({}, jl, { text: visibleText(jl.text) })));
if (safeMedia(jl.photo, "image")) {
const jo = document.createElement("img");
jo.src = safeMedia(jl.photo, "image");
jo.alt = t("photoInPost");
jo.className = "postMedia";
jn.classList.add("hasMedia");
jn.appendChild(jo);
}
if (safeMedia(jl.video, "video")) {
const jp = document.createElement("video");
jp.src = videoSrc(safeMedia(jl.video, "video"));
jp.controls = true;
jp.preload = "metadata";
if (safeMedia(jl.videoThumb, "image"))
jp.poster = safeMedia(jl.videoThumb, "image");
else
queuePoster(jp, safeMedia(jl.video, "video"));
jp.playsInline = true;
jp.className = "postVideo postMedia";
jn.classList.add("hasMedia");
jn.appendChild(jp);
}
const jq = pdfLinkFor(jl);
if (jq) {
jn.appendChild(pdfPreviewFor(jl));
jn.appendChild(jq);
}
const jr = audioCardFor(jl);
if (jr)
jn.appendChild(jr);
const js = visibleText(jl.text);
if (!safeMedia(jl.photo, "image") && !safeMedia(jl.video, "video")) {
const jt = linkPreviewFor(js);
if (jt)
jn.appendChild(jt);
}
if (js) {
const ju = document.createElement("div");
ju.className = "text";
renderLainScript(ju, js);
jn.appendChild(ju);
jn.appendChild(userPostFooter(js));
}
if (jl.emojis && jl.emojis.length) {
const jv = document.createElement("div");
jv.className = "emojis";
jv.textContent = jl.emojis.join(" ");
jn.appendChild(jv);
}
searchList.appendChild(makeSwipeable(jn, () => { deleteEntry(jm); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jm); }));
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
const jw = localStorage.getItem(THEME_KEY);
return jw && Object.prototype.hasOwnProperty.call(THEME_LOOK, jw) ? jw : null;
}
catch {
return null;
}
}
function currentMode() {
const jx = document.documentElement.getAttribute("data-theme");
if (jx)
return jx;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(jy) {
const jz = document.documentElement;
if (jy)
jz.setAttribute("data-theme", THEME_LOOK[jy]);
else
jz.removeAttribute("data-theme");
try {
if (jy)
localStorage.setItem(THEME_KEY, jy);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const jA = currentMode();
themeBtn.innerHTML = jA === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", jA === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = jA === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (jB) { }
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
navBtn.addEventListener("click", (jC) => {
jC.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(jD) {
return jD.slice(4, 8) + jD.slice(2, 4) + jD.slice(0, 2) + jD.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(jE, jF) {
const jG = (jH, jI) => jI.every((jJ, jK) => jE[jH + jK] === jJ);
const jL = (jM, jN) => [...jN].every((jO, jP) => jE[jM + jP] === jO.charCodeAt(0));
if (jF === "image/jpeg")
return jG(0, [0xff, 0xd8, 0xff]);
if (jF === "image/png")
return jG(0, [0x89, 0x50, 0x4e, 0x47]);
if (jF === "image/gif")
return jL(0, "GIF8");
if (jF === "image/webp")
return jL(0, "RIFF") && jL(8, "WEBP");
if (jF === "image/heic")
return jL(4, "ftyp");
if (jF === "application/pdf")
return jL(0, "%PDF");
if (jF === "video/webm")
return jG(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (jF.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((jQ) => jL(4, jQ));
return false;
}
function fileKind(jR) {
const jS = jR.name.includes(".") ? jR.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(jS))
return { ext: ".lt", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(jS))
return { ext: ".lc", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const jT = MEDIA_MIME[jS];
if (!jT)
return null;
const jU = jT === "application/pdf" ? MAX_PDF_BYTES : jT.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: ".lm", mime: jT, max: jU, text: false };
}
async function renameLsFiles(jV) {
let jW = false;
for (const jX of jV) {
if (typeof jX.ls === "string" && jX.ls.endsWith(".ls")) {
jX.ls = jX.ls.slice(0, -3) + ".lt";
jW = true;
}
}
for (const jY of ["scripts", "LainArchive"]) {
const jZ = (await LainDB.keys(jY)).filter((j_) => j_.endsWith(".ls"));
for (const j$ of jZ) {
const ka = await LainDB.get(j$, jY);
await LainDB.put(j$.slice(0, -3) + ".lt", ka, jY);
}
if (jZ.length)
jW = true;
}
if (jW)
await LainDB.put(POSTS_KEY, jV, "posts");
for (const kb of ["scripts", "LainArchive"]) {
const kc = (await LainDB.keys(kb)).filter((kd) => kd.endsWith(".ls"));
for (const ke of kc)
await LainDB.del(ke, kb);
}
}
function makeZip(kf) {
const kg = new TextEncoder();
const kh = new Uint32Array(256);
for (let ki = 0; ki < 256; ki++) {
let kj = ki;
for (let kk = 0; kk < 8; kk++)
kj = kj & 1 ? 0xEDB88320 ^ (kj >>> 1) : kj >>> 1;
kh[ki] = kj >>> 0;
}
const kl = (km) => {
let kn = 0xFFFFFFFF;
for (let ko = 0; ko < km.length; ko++)
kn = kh[(kn ^ km[ko]) & 0xFF] ^ (kn >>> 8);
return (kn ^ 0xFFFFFFFF) >>> 0;
};
const kp = new Date();
const kq = (kp.getHours() << 11) | (kp.getMinutes() << 5) | (kp.getSeconds() >> 1);
const kr = ((kp.getFullYear() - 1980) << 9) | ((kp.getMonth() + 1) << 5) | kp.getDate();
const ks = [];
const kt = [];
let ku = 0;
for (const kv of kf) {
const kw = kg.encode(kv.name);
const kx = kl(kv.data);
const ky = kv.data.length;
const kz = new DataView(new ArrayBuffer(30));
kz.setUint32(0, 0x04034b50, true);
kz.setUint16(4, 20, true);
kz.setUint16(6, 0x0800, true);
kz.setUint16(8, 0, true);
kz.setUint16(10, kq, true);
kz.setUint16(12, kr, true);
kz.setUint32(14, kx, true);
kz.setUint32(18, ky, true);
kz.setUint32(22, ky, true);
kz.setUint16(26, kw.length, true);
kz.setUint16(28, 0, true);
ks.push(new Uint8Array(kz.buffer), kw, kv.data);
const kA = new DataView(new ArrayBuffer(46));
kA.setUint32(0, 0x02014b50, true);
kA.setUint16(4, 20, true);
kA.setUint16(6, 20, true);
kA.setUint16(8, 0x0800, true);
kA.setUint16(10, 0, true);
kA.setUint16(12, kq, true);
kA.setUint16(14, kr, true);
kA.setUint32(16, kx, true);
kA.setUint32(20, ky, true);
kA.setUint32(24, ky, true);
kA.setUint16(28, kw.length, true);
kA.setUint16(30, 0, true);
kA.setUint16(32, 0, true);
kA.setUint16(34, 0, true);
kA.setUint16(36, 0, true);
kA.setUint32(38, 0, true);
kA.setUint32(42, ku, true);
kt.push(new Uint8Array(kA.buffer), kw);
ku += 30 + kw.length + ky;
}
const kB = kt.reduce((kC, kD) => kC + kD.length, 0);
const kE = new DataView(new ArrayBuffer(22));
kE.setUint32(0, 0x06054b50, true);
kE.setUint16(8, kf.length, true);
kE.setUint16(10, kf.length, true);
kE.setUint32(12, kB, true);
kE.setUint32(16, ku, true);
return new Blob([...ks, ...kt, new Uint8Array(kE.buffer)], { type: "application/zip" });
}
async function bytesOf(kF) {
if (kF instanceof Blob)
return new Uint8Array(await kF.arrayBuffer());
return new Uint8Array(await (await fetch(kF)).arrayBuffer());
}
function extOf(kG, kH) {
const kI = mimeOf(kG);
if (!kI)
return kH;
const kJ = kI.split("/")[1] || "bin";
return "." + kJ.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function backupFiles() {
const kK = [];
const kL = new TextEncoder();
const kM = loadEntries();
const kN = new Set(kM.map((kO) => kO.ls).filter(Boolean));
let kP = 0;
let kQ = 0;
for (const kR of kM) {
kQ += 1;
const kS = "post_" + String(kQ).padStart(4, "0");
if (kR.text)
kK.push(["posts/" + (kR.ls || kS + ".lt"), kL.encode(await sealText(kR.text))]);
if (kR.photo && !safeMedia(kR.photo, "image"))
kP += 1;
else if (kR.photo)
kK.push(["posts/" + kS + "_picture" + extOf(kR.photo, ".jpg"), await bytesOf(kR.photo)]);
if (kR.video && !safeMedia(kR.video, "video"))
kP += 1;
else if (kR.video)
kK.push(["posts/" + kS + "_video" + extOf(kR.video, ".mp4"), await bytesOf(kR.video)]);
if (kR.audio && !safeMedia(kR.audio, "audio"))
kP += 1;
else if (kR.audio)
kK.push(["posts/" + kS + "_sound" + extOf(kR.audio, ".mp3"), await bytesOf(kR.audio)]);
if (kR.pdf && !safePdf(kR.pdf))
kP += 1;
else if (kR.pdf)
kK.push(["posts/" + kS + "_pdf.pdf", await bytesOf(kR.pdf)]);
}
for (const kT of ["scripts", "LainArchive", "lm"]) {
let kU = [];
try {
kU = await LainDB.all(kT);
}
catch {
kU = [];
}
for (const [kV, kW] of kU) {
if (kT === "scripts" && kN.has(kV))
continue;
const kX = typeof kW === "string" ? kL.encode(kW) : await bytesOf(kW.data);
kK.push(["ScriptFiles/" + kT + "/" + kV, kX]);
}
}
return { files: kK, missing: kP };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(kY) {
if (kY.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(kY.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(kZ, k_, k$, la) {
const lb = await crypto.subtle.importKey("raw", new TextEncoder().encode(kZ), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: k_, iterations: k$, hash: "SHA-256" }, lb, { name: "AES-GCM", length: 256 }, false, [la]);
}
async function encryptBackup(lc, ld) {
const le = new Uint8Array(BACKUP_HEADER);
le.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(le.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(le.subarray(12, 28));
crypto.getRandomValues(le.subarray(28, 40));
const lf = await deriveBackupKey(ld, le.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lg = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: le.subarray(28, 40), additionalData: le, tagLength: 128 }, lf, lc));
const lh = new Uint8Array(BACKUP_HEADER + lg.length);
lh.set(le, 0);
lh.set(lg, BACKUP_HEADER);
return lh;
}
async function decryptBackup(li, lj) {
if (!isEncryptedBackup(li))
throw new Error(t("notEncryptedBackup"));
const lk = new DataView(li.buffer, li.byteOffset, li.byteLength);
const ll = lk.getUint32(8, false);
if (ll < BACKUP_MIN_ITERATIONS || ll > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const ln = li.subarray(0, BACKUP_HEADER);
const lo = await deriveBackupKey(lj, li.subarray(12, 28), ll, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: li.subarray(28, 40), additionalData: ln, tagLength: 128 }, lo, li.subarray(BACKUP_HEADER)));
}
catch {
const lp = new Error(t("wrongPassword"));
lp.wrongPassword = true;
throw lp;
}
}
function askDialog(lq) {
const lr = document.getElementById("dialogWrap");
const lt = document.getElementById("dialogCheck");
const lu = document.getElementById("dialogCheckRow");
const lv = document.getElementById("dialogPass");
const lw = document.getElementById("dialogPass2");
const lx = document.getElementById("dialogPassWrap");
const ly = document.getElementById("dialogPass2Wrap");
const lz = [[document.getElementById("dialogEye"), lv], [document.getElementById("dialogEye2"), lw]];
const lA = document.getElementById("dialogNote");
const lB = document.getElementById("dialogError");
const lC = document.getElementById("dialogOk");
const lD = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lq.title;
document.getElementById("dialogText").textContent = lq.text;
document.getElementById("dialogCheckLabel").textContent = lq.checkLabel || "";
lu.hidden = !lq.checkLabel;
lt.checked = !!lq.checkDefault;
lC.textContent = lq.okLabel;
lD.textContent = t("cancel");
const lE = () => (lq.checkLabel ? lt.checked : true);
const lF = () => {
const lG = lE();
lv.disabled = !lG;
lw.disabled = !lG;
lx.hidden = !lG;
ly.hidden = !lG || !lq.passTwice;
if (!lG) {
lv.value = "";
lw.value = "";
}
lA.textContent = lq.checkLabel ? (lG ? lq.noteOn : lq.noteOff) : "";
lB.textContent = "";
};
const lH = () => lz.forEach(([lI, lJ]) => { lJ.type = "password"; lI.setAttribute("aria-pressed", "false"); lI.setAttribute("aria-label", lI === lz[0][0] ? t("showPassword") : t("showRepeated")); });
lH();
lF();
lB.textContent = lq.error || "";
return new Promise((lK) => {
const lL = () => lF();
const lM = (lN) => {
const [lO, lP] = lz.find(([lQ]) => lQ === lN.currentTarget);
const lR = lP.type === "password";
lP.type = lR ? "text" : "password";
lO.setAttribute("aria-pressed", lR ? "true" : "false");
lO.setAttribute("aria-label", (lO === lz[0][0] ? t(lR ? "hidePassword" : "showPassword") : t(lR ? "hideRepeated" : "showRepeated")));
};
const lS = () => {
if (!lE())
return lW({ password: "", encrypt: false });
if (lv.value.length < lq.minLength) {
lB.textContent = lq.tooShort;
return;
}
if (lq.passTwice && lv.value !== lw.value) {
lB.textContent = t("passwordsDoNotMatch");
return;
}
lW({ password: lv.value, encrypt: true });
};
const lT = () => lW(null);
const lU = (lV) => {
if (lV.key === "Escape")
lT();
else if (lV.key === "Enter" && lV.target.tagName === "INPUT")
lS();
};
const lW = (lX) => {
lr.hidden = true;
lz.forEach(([lY]) => lY.removeEventListener("click", lM));
lt.removeEventListener("change", lL);
lC.removeEventListener("click", lS);
lD.removeEventListener("click", lT);
lr.removeEventListener("keydown", lU);
lv.value = "";
lw.value = "";
lH();
lK(lX);
};
lz.forEach(([lZ]) => lZ.addEventListener("click", lM));
lt.addEventListener("change", lL);
lC.addEventListener("click", lS);
lD.addEventListener("click", lT);
lr.addEventListener("keydown", lU);
lr.hidden = false;
(lE() && !lx.hidden ? lv : lC).focus();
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
const l_ = await askDialog(BACKUP_DIALOG);
if (!l_)
return;
try {
const { files: l$, missing: ma } = await backupFiles();
if (l$.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (ma)
alert(t(ma === 1 ? "missingOne" : "missingMany").replace("{n}", ma));
const mb = new Date();
const mc = (md) => String(md).padStart(2, "0");
const me = mc(mb.getDate()) + mc(mb.getMonth() + 1) + mb.getFullYear() + mc(mb.getHours()) + mc(mb.getMinutes()) + mc(mb.getSeconds());
const mf = makeZip(l$.map(([mg, mh]) => ({ name: mg, data: mh })));
let mi;
if (l_.encrypt) {
const mj = await encryptBackup(new Uint8Array(await mf.arrayBuffer()), l_.password);
mi = new File([mj], "lainBackup_" + me + ".enc", { type: "application/octet-stream" });
}
else {
mi = new File([mf], "lainBackup_" + me + ".zip", { type: "application/zip" });
}
await shareOrDownload(mi);
}
catch (mk) {
alert(t("backupFailed") + (mk && mk.message ? mk.message : mk));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(ml) {
const mm = new DataView(ml.buffer, ml.byteOffset, ml.byteLength);
const mn = 1024 * 1024 * 1024;
let mo = mn;
let mp = -1;
for (let mq = ml.length - 22; mq >= Math.max(0, ml.length - 22 - 65557); mq--) {
if (mm.getUint32(mq, true) === 0x06054b50) {
mp = mq;
break;
}
}
if (mp < 0)
throw new Error(t("notBackupZip"));
const mr = mm.getUint16(mp + 10, true);
let mt = mm.getUint32(mp + 16, true);
const mu = new TextDecoder();
const mv = new Map();
for (let mw = 0; mw < mr; mw++) {
if (mm.getUint32(mt, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const mx = mm.getUint16(mt + 10, true);
const my = mm.getUint32(mt + 20, true);
const mz = mm.getUint32(mt + 24, true);
if (mz > mo)
throw new Error(t("backupTooLarge"));
const mA = mm.getUint16(mt + 28, true);
const mB = mm.getUint16(mt + 30, true);
const mC = mm.getUint16(mt + 32, true);
const mD = mm.getUint32(mt + 42, true);
const mE = mu.decode(ml.subarray(mt + 46, mt + 46 + mA));
mt += 46 + mA + mB + mC;
if (mm.getUint32(mD, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mF = mD + 30 + mm.getUint16(mD + 26, true) + mm.getUint16(mD + 28, true);
const mG = ml.subarray(mF, mF + my);
if (mx === 0) {
mo -= mG.length;
mv.set(mE, mG);
}
else if (mx === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mH = new Blob([mG]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mI = [];
let mJ = 0;
for (;;) {
const { done: mK, value: mL } = await mH.read();
if (mK)
break;
mJ += mL.length;
if (mJ > mz || mJ > mo)
throw new Error(t("zipDamagedLarge"));
mI.push(mL);
}
mo -= mJ;
const mM = new Uint8Array(mJ);
let mN = 0;
for (const mO of mI) {
mM.set(mO, mN);
mN += mO.length;
}
mv.set(mE, mM);
}
else
throw new Error(t("compressionUnsupported"));
}
return mv;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mP) {
const mQ = mP.slice(mP.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mQ] || "application/octet-stream";
}
function bytesToDataUrl(mR, mS) {
return new Promise((mT, mU) => {
const mV = new FileReader();
mV.onload = () => mT(mV.result);
mV.onerror = () => mU(mV.error);
mV.readAsDataURL(new Blob([mR], { type: mS }));
});
}
async function restoreBackup(mW) {
try {
let mX = new Uint8Array(await mW.arrayBuffer());
if (isEncryptedBackup(mX)) {
const mY = new DataView(mX.buffer, mX.byteOffset, mX.byteLength).getUint32(8, false);
if (mY < BACKUP_MIN_ITERATIONS || mY > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let mZ = "";
for (;;) {
const m_ = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: mZ });
if (!m_)
return;
try {
mX = await decryptBackup(mX, m_.password);
break;
}
catch (m$) {
if (!m$.wrongPassword)
throw m$;
mZ = m$.message;
}
}
}
const na = await readZip(mX);
const nb = loadEntries();
const nc = new Set(nb.map((nd) => nd.ls).filter(Boolean));
const ne = new TextDecoder();
const nf = [];
const ng = [];
const nh = new Map();
const ni = [];
let nj = 0;
const nk = (nm) => {
if (!nh.has(nm))
nh.set(nm, { id: nm, text: "", media: {} });
return nh.get(nm);
};
for (const [nn, no] of na) {
let np;
if (nn.includes("..") || nn.startsWith("/")) {
nj += 1;
continue;
}
if ((np = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(nn))) {
const nq = nn.slice(6);
if (nc.has(nq))
continue;
const nr = np[1], ns = np[2];
const nt = new Date(+nr.slice(4), +nr.slice(2, 4) - 1, +nr.slice(0, 2), +ns.slice(0, 2), +ns.slice(2, 4), +ns.slice(4, 6));
const nu = ne.decode(no);
nf.push([nq, nu]);
ng.push({ time: now(nt), text: await openText(nu), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nq });
}
else if ((np = /^posts\/(post_\d{4})\.lt$/.exec(nn))) {
nk(np[1]).text = ne.decode(no);
}
else if ((np = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(nn))) {
nk(np[1]).media[np[2]] = { bytes: no, name: nn.slice(nn.lastIndexOf("/") + 1) };
}
else if ((np = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(nn))) {
ni.push([np[2], np[1], no]);
}
else {
nj += 1;
}
}
const nv = [];
for (const nw of [...nh.keys()].sort()) {
const nx = nh.get(nw);
const ny = { time: now(), text: await openText(nx.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nz = nx.media;
if (nz.picture)
ny.photo = await bytesToDataUrl(nz.picture.bytes, backupMime(nz.picture.name));
if (nz.video)
ny.video = await bytesToDataUrl(nz.video.bytes, backupMime(nz.video.name));
if (nz.sound) {
ny.audio = await bytesToDataUrl(nz.sound.bytes, backupMime(nz.sound.name));
ny.audioName = nz.sound.name;
}
if (nz.pdf) {
ny.pdf = await bytesToDataUrl(nz.pdf.bytes, "application/pdf");
ny.pdfName = "PDF from backup";
}
nv.push(ny);
}
let nA = 0;
for (const [nB, nC] of nf) {
await LainDB.put(nB, nC, "scripts");
nA += 1;
}
for (const [nD, nE, nF] of ni) {
const nG = await LainDB.get(nD, nE).catch(() => undefined);
if (nG !== undefined)
continue;
if (nE === "lm")
await LainDB.put(nD, { mime: backupMime(nD), data: new Blob([nF], { type: backupMime(nD) }) }, "lm");
else
await LainDB.put(nD, ne.decode(nF), nE);
nA += 1;
}
const nH = [...ng, ...nv];
if (nH.length > 0) {
if (!saveEntries(nb.concat(nH), () => renderList()))
return;
renderList();
}
const nI = [];
nI.push(t(nH.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nH.length));
nI.push(t(nA === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nA));
if (nj)
nI.push(t(nj === 1 ? "skippedOne" : "skippedMany").replace("{n}", nj));
alert(nI.join(", ") + ".");
}
catch (nJ) {
alert(t("restoreFailed") + (nJ && nJ.message ? nJ.message : nJ));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nK = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nK)
restoreBackup(nK);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nL, nM) {
return { mime: mimeOf(nL) || nM, data: nL };
}
const lmAddresses = new Map();
function lmAddress(nN, nO) {
if (!lmAddresses.has(nN)) {
const nP = URL.createObjectURL(nO);
lmAddresses.set(nN, nP);
mediaInfo.set(nP, { key: nN, mime: nO.type, blob: nO });
}
return lmAddresses.get(nN);
}
function codeBlocksOf(nQ) {
const nR = String(nQ || "").split("\n");
const nS = [];
for (let nT = 0; nT < nR.length; nT++) {
if (nR[nT].trim() !== "{{")
continue;
const nU = nR.findIndex((nV, nW) => nW > nT && nV.trim() === "}}");
if (nU > nT) {
nS.push(nR.slice(nT + 1, nU).join("\n"));
nT = nU;
}
}
return nS;
}
async function groupRows(nX) {
const nY = SCRIPT_GROUPS[nX];
let nZ = [];
try {
nZ = await LainDB.all(nY.store);
}
catch {
nZ = [];
}
if (nY.ending)
nZ = nZ.filter(([n_]) => n_.endsWith(nY.ending));
const n$ = new Set(loadEntries().filter((oa) => oa.ls && capsuleLocked(oa.text)).map((ob) => ob.ls));
nZ = nZ.filter(([oc]) => !n$.has(oc));
nZ = await Promise.all(nZ.map(async ([od, oe]) => [od, typeof oe === "string" ? await openText(oe) : oe]));
nZ = nZ.map(([of, og]) => [of, og && og.data instanceof Blob ? { mime: og.mime, data: lmAddress(of, og.data) } : og]);
nZ.sort((oh, oi) => (lsSortKey(oh[0]) < lsSortKey(oi[0]) ? 1 : -1));
if (nX !== "media" && nX !== "codes")
return nZ;
const oj = [];
for (const ol of loadEntries().reverse()) {
if (capsuleLocked(ol.text))
continue;
const om = ol.time || "";
if (nX === "codes") {
codeBlocksOf(ol.text).forEach((oo) => oj.push(["Code in post " + om + ".lc", oo]));
continue;
}
if (safeMedia(ol.photo, "image"))
oj.push(["Picture in post " + om, mediaValue(ol.photo, "image/jpeg")]);
if (safeMedia(ol.video, "video"))
oj.push(["Video in post " + om, Object.assign(mediaValue(ol.video, "video/mp4"), { thumb: ol.videoThumb || null })]);
if (safePdf(ol.pdf))
oj.push(["PDF in post " + om, mediaValue(ol.pdf, "application/pdf")]);
if (safeMedia(ol.audio, "audio"))
oj.push(["Music in post " + om, Object.assign(mediaValue(ol.audio, "audio/mpeg"), { thumb: ol.audioCover || null })]);
}
return [...oj, ...nZ];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((op, oq) => {
op.forEach((or) => {
if (!or.isIntersecting)
return;
oq.unobserve(or.target);
or.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(os, ot) {
return new Promise((ou, ov) => {
const ow = new Image();
ow.onload = () => {
const ox = Math.min(1, ot / Math.max(ow.width, ow.height));
const oy = document.createElement("canvas");
oy.width = Math.max(1, Math.round(ow.width * ox));
oy.height = Math.max(1, Math.round(ow.height * ox));
oy.getContext("2d").drawImage(ow, 0, 0, oy.width, oy.height);
ou(oy.toDataURL("image/jpeg", 0.8));
};
ow.onerror = () => ov(new Error("no picture"));
ow.src = os;
});
}
function thumbOf(oz) {
if (!thumbCache.has(oz.data)) {
const oA = String(oz.mime || "");
let oB;
if (oA.startsWith("image/"))
oB = Promise.resolve(oz.data);
else if (oA.startsWith("video/"))
oB = oz.thumb ? Promise.resolve(oz.thumb) : posterFor(oz.data).catch(() => videoPlaceholder());
else if (oA.startsWith("audio/"))
oB = oz.thumb ? Promise.resolve(oz.thumb) : audioPlaceholder();
else
oB = lainPdfCache.has(oz.data) ? Promise.resolve(lainPdfCache.get(oz.data)) : renderFirstPage(oz.data).then((oC) => { lainPdfCache.set(oz.data, oC); return oC; });
const oD = oB.then((oE) => scaleTo(oE, 120));
oD.catch(() => thumbCache.delete(oz.data));
thumbCache.set(oz.data, oD);
}
return thumbCache.get(oz.data);
}
function makeThumb(oF) {
const oG = document.createElement("div");
oG.className = "scriptThumb";
oG.setAttribute("aria-hidden", "true");
const oH = String(oF.mime || "").startsWith("video/") ? t("kindVideo") : String(oF.mime || "").startsWith("image/") ? t("kindPicture") : String(oF.mime || "").startsWith("audio/") ? t("music") : "PDF";
oG.__run = () => {
thumbOf(oF).then((oI) => {
const oJ = document.createElement("img");
oJ.alt = "";
oJ.src = oI;
oG.replaceChildren(oJ);
}).catch(() => { oG.textContent = oH; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(oG);
else
oG.__run();
return oG;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(oK) {
let oL = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(oK);
if (oL)
return { d: +oL[1], m: +oL[2], y: +oL[3] };
oL = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(oK);
if (oL)
return { d: +oL[1], m: MONTHS.indexOf(oL[2]) + 1, y: +oL[3] };
return null;
}
function previewOf(oM, oN) {
if (typeof oN === "object") {
const oO = String(oN.mime || "");
return oO.startsWith("video/") ? t("kindVideo") : oO.startsWith("image/") ? t("kindPicture") : oO.startsWith("audio/") ? t("music") : "PDF";
}
const oP = String(oN).split("\n").map((oQ) => oQ.trim()).filter((oR) => oR && oR !== "{{" && oR !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oS = oP || "(empty)";
return oM.endsWith(".lc") ? t("codeColon") + oS : oS;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oT of Object.keys(SCRIPT_GROUPS)) {
const oU = (await groupRows(oT)).length;
const oV = document.createElement("button");
oV.type = "button";
oV.className = "scriptGroup";
oV.textContent = SCRIPT_GROUPS[oT].title + " (" + oU + ")";
oV.addEventListener("click", () => { scriptsGroup = oT; fillScripts(); });
scriptsList.appendChild(oV);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oW = await groupRows(scriptsGroup);
if (oW.length === 0) {
const oX = document.createElement("div");
oX.className = "scriptsEmpty";
oX.textContent = t("noFilesHere");
scriptsList.appendChild(oX);
}
let oY = null;
let oZ = null;
for (const [o_, o$] of oW) {
const pa = dayOf(o_);
if (pa) {
if (pa.y !== oY) {
const pb = document.createElement("div");
pb.className = "yearMark";
pb.textContent = String(pa.y);
scriptsList.appendChild(pb);
oY = pa.y;
oZ = null;
}
const pc = pa.y * 10000 + pa.m * 100 + pa.d;
if (pc !== oZ) {
const pd = document.createElement("div");
pd.className = "dayMark";
pd.textContent = dayOnScreen(pa.y, pa.m, pa.d);
scriptsList.appendChild(pd);
oZ = pc;
}
}
const pe = typeof o$ === "object";
const pf = document.createElement("div");
pf.className = pe ? "scriptRow mediaRow" : "scriptRow";
const pg = document.createElement("div");
pg.className = "scriptMain";
pg.addEventListener("click", () => {
if (pe)
openMediaFile(o_, o$);
else
openScriptFile(o_, o$);
});
const ph = document.createElement("div");
ph.className = "scriptPreview";
ph.textContent = previewOf(o_, o$);
const pi = document.createElement("span");
pi.className = "scriptName";
pi.textContent = o_;
pg.append(ph, pi);
const pj = document.createElement("span");
pj.className = "md-codeTools";
const pk = document.createElement("button");
pk.type = "button";
pk.setAttribute("aria-label", t("downloadWord") + o_);
pk.innerHTML = CODE_ICON_DOWNLOAD;
pk.addEventListener("click", async () => {
if (pe) {
const pl = await (await fetch(o$.data)).blob();
shareOrDownload(new File([pl], o_, { type: o$.mime }));
}
else {
shareOrDownload(new File([o$], o_, { type: "text/plain" }));
}
});
pj.appendChild(pk);
if (pe)
pf.append(makeThumb(o$));
pf.append(pg, pj);
scriptsList.appendChild(pf);
}
}
function openScriptFile(pm, pn) {
const po = document.createElement("div");
po.className = "text";
const pp = document.createElement("div");
pp.className = "scriptFileTitle";
pp.textContent = pm;
po.appendChild(pp);
if (pm.endsWith(".lc")) {
const pq = document.createElement("code");
pq.textContent = String(pn);
const pr = document.createElement("pre");
pr.className = "md-code language-arm";
pr.appendChild(pq);
po.appendChild(codeBox(pr, pq));
}
else {
renderLainScript(po, String(pn));
}
openFullPanel(po);
}
function openMediaFile(ps, pu) {
const pv = document.createElement("div");
pv.className = "text";
const pw = document.createElement("div");
pw.className = "scriptFileTitle";
pw.textContent = ps;
pv.appendChild(pw);
if (pu.mime.startsWith("video/")) {
const py = document.createElement("video");
py.className = "codeFullMedia";
py.controls = true;
py.playsInline = true;
py.src = videoSrc(pu.data);
pv.appendChild(py);
}
else if (pu.mime.startsWith("image/")) {
const pz = document.createElement("img");
pz.className = "codeFullMedia";
pz.alt = ps;
pz.src = pu.data;
pv.appendChild(pz);
}
else if (pu.mime.startsWith("audio/")) {
const pA = document.createElement("audio");
pA.controls = true;
pA.src = videoSrc(pu.data);
pv.appendChild(pA);
}
else if (pu.mime === "application/pdf") {
const pB = document.createElement("iframe");
pB.className = "scriptPdf";
pB.title = ps;
pB.src = pu.data;
pv.appendChild(pB);
}
else {
const pC = document.createElement("p");
pC.textContent = t("fileNotShown");
pv.appendChild(pC);
}
openFullPanel(pv);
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
const pD = txtInput.files[0];
txtInput.value = "";
if (!pD)
return;
scriptsMsg.textContent = "";
const pE = fileKind(pD);
if (!pE) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pD.size > pE.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pE.max / (1024 * 1024) * 10) / 10);
return;
}
if (pE.text) {
const pF = new Uint8Array(await pD.slice(0, 8192).arrayBuffer());
if (pF.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pD.slice(0, 16).arrayBuffer()), pE.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pE.mime);
return;
}
try {
const pG = lsNameNow(pE.ext);
if (pE.ext === ".lm") {
await LainDB.put(pG, { mime: pE.mime, data: new Blob([pD], { type: pE.mime }) }, "lm");
}
else {
await LainDB.put(pG, await pD.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pH) => {
pH.stopPropagation();
const pI = plusMenu.hidden;
plusMenu.hidden = !pI;
plusBtn.setAttribute("aria-expanded", String(pI));
closeSettings();
});
plusMenu.addEventListener("click", (pJ) => {
if (pJ.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (pK) => {
if (!plusMenu.contains(pK.target) && pK.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const pL = document.getElementById("capsuleWrap");
const pM = document.getElementById("capsuleDate");
const pN = document.getElementById("capsuleTime");
const pO = document.getElementById("capsuleError");
const pP = document.getElementById("capsuleOk");
const pQ = document.getElementById("capsuleRemove");
const pR = document.getElementById("capsuleCancel");
const pS = capsuleOf(messageBox.value);
pM.value = (pS ? pS.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pN.value = pS && pS.hasTime ? pS.opens.toTimeString().slice(0, 5) : "00:00";
pQ.hidden = !pS;
pO.textContent = "";
const pT = () => {
pL.hidden = true;
pP.removeEventListener("click", pU);
pQ.removeEventListener("click", pX);
pR.removeEventListener("click", pT);
};
const pU = () => {
const pV = visibleText(messageBox.value);
if (!pV.trim()) {
pO.textContent = t("writeThenTime");
return;
}
const pW = new Date(pM.value + "T" + (pN.value || "00:00"));
if (!pM.value || isNaN(pW.getTime())) {
pO.textContent = t("chooseDate");
return;
}
if (pW.getTime() <= Date.now()) {
pO.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pM.value + (pN.value ? " " + pN.value : "") + "]\n" + pV;
messageBox.dispatchEvent(new Event("input"));
pT();
};
const pX = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pT();
};
pP.addEventListener("click", pU);
pQ.addEventListener("click", pX);
pR.addEventListener("click", pT);
pL.hidden = false;
pM.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pY) {
const pZ = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pY || "");
if (!pZ)
return null;
const p_ = MONTH_NAMES.findIndex((p$) => p$.slice(0, 3) === pZ[2].slice(0, 3));
return p_ < 0 ? null : { year: +pZ[3], month: p_ };
}
function bookEl(qa, qb, qc) {
const qd = document.createElement(qa);
if (qb)
qd.className = qb;
if (qc !== undefined)
qd.textContent = qc;
return qd;
}
async function printMonthlyBook(qe) {
const [qf, qg] = qe.split("-").map(Number);
const qh = loadEntries().filter((qi) => {
const qj = monthOfTime(qi.time);
return qj && qj.year === qf && qj.month === qg - 1 && !capsuleLocked(qi.text);
});
const qk = document.getElementById("bookError");
if (!qh.length) {
qk.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qg - 1)).replace("{y}", qf);
return false;
}
const ql = document.getElementById("bookView");
ql.textContent = "";
const qm = bookEl("div", "bookCover");
qm.appendChild(bookEl("h1", "", "Wired"));
qm.appendChild(bookEl("h2", "", monthOnScreen(qg - 1) + " " + qf));
qm.appendChild(bookEl("p", "", qh.length + (qh.length === 1 ? t("postOne") : t("postMany"))));
ql.appendChild(qm);
const qn = [];
for (const qo of qh) {
const qp = bookEl("div", "bookPost");
qp.appendChild(bookEl("div", "bookDate", timeOnScreen(qo.time)));
const qq = visibleText(qo.text);
if (qq)
qp.appendChild(bookEl("div", "bookText", qq));
const qs = safeMedia(qo.photo, "image");
if (qs) {
const qt = document.createElement("img");
qt.src = qs;
qt.alt = t("photoFromPost");
qn.push(qt);
qp.appendChild(qt);
}
const qu = [];
if (safeMedia(qo.video, "video"))
qu.push(t("videoNotPrinted"));
if (safeMedia(qo.audio, "audio"))
qu.push(t("musicNotPrinted"));
if (safePdf(qo.pdf))
qu.push(t("pdfNotPrinted"));
if (qu.length)
qp.appendChild(bookEl("div", "bookNote", qu.join(" \u00B7 ")));
ql.appendChild(qp);
}
await Promise.all(qn.map((qv) => (qv.decode ? qv.decode().catch(() => { }) : Promise.resolve())));
const qw = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
ql.textContent = "";
window.removeEventListener("afterprint", qw);
};
window.addEventListener("afterprint", qw);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qx = document.getElementById("bookWrap");
const qy = document.getElementById("bookMonth");
const qz = document.getElementById("bookError");
const qA = document.getElementById("bookOk");
const qB = document.getElementById("bookCancel");
const qC = new Date();
qy.value = qC.getFullYear() + "-" + String(qC.getMonth() + 1).padStart(2, "0");
qz.textContent = "";
qx.hidden = false;
const qD = () => {
qx.hidden = true;
qA.removeEventListener("click", qE);
qB.removeEventListener("click", qD);
};
const qE = async () => {
if (!qy.value) {
qz.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qy.value))
qD();
};
qA.addEventListener("click", qE);
qB.addEventListener("click", qD);
}
document.getElementById("bookBtn").addEventListener("click", () => {
closeSettings();
openBookDialog();
});
const TRANSFER_CHUNK = 976;
const TRANSFER_HEADER = "WIRED2";
const TRANSFER_MIN_FPS = 2;
const TRANSFER_MAX_FPS = 20;
const TRANSFER_START_FPS = 2;
const TRANSFER_GIF_SCALE = 4;
const ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
function durationText(qF) {
const qG = Math.max(0, Math.round(qF));
if (qG < 60)
return t("lessThanMinute");
const qH = Math.floor(qG / 3600);
const qI = Math.round((qG % 3600) / 60);
const qJ = (qK, qL, qM) => (qK === 1 ? t(qL) : t(qM)).replace("{n}", qK);
if (qH === 0)
return qJ(qI, "aboutMinuteOne", "aboutMinuteMany");
const qN = qI === 60 ? [qH + 1, 0] : [qH, qI];
return qJ(qN[0], "aboutHourOne", "aboutHourMany") + (qN[1] ? " " + qJ(qN[1], "minuteOne", "minuteMany") : "");
}
async function transferCodes(qO) {
const { files: qP } = await backupFiles();
const qQ = makeZip(qP.map(([qR, qS]) => ({ name: qR, data: qS })));
const qT = await encryptBackup(new Uint8Array(await qQ.arrayBuffer()), qO);
const qU = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qV) => "0123456789abcdefghijklmnopqrstuvwxyz"[qV % 36]).join("");
const qW = Math.max(1, Math.ceil(qT.length / TRANSFER_CHUNK));
const qX = [];
for (let qY = 0; qY < qW; qY++) {
const qZ = new TextEncoder().encode(TRANSFER_HEADER + "|" + qU + "|" + (qY + 1) + "|" + qW + "|");
const q_ = qT.subarray(qY * TRANSFER_CHUNK, (qY + 1) * TRANSFER_CHUNK);
const q$ = new Uint8Array(qZ.length + q_.length);
q$.set(qZ, 0);
q$.set(q_, qZ.length);
qX.push(q$);
}
return qX;
}
function clockText(ra) {
const rb = Math.max(0, Math.round(ra));
const rc = Math.floor(rb / 60);
const rd = rb % 60;
if (rc === 0)
return t("secOnly").replace("{s}", rd);
return t("minSec").replace("{m}", rc).replace("{s}", rd);
}
function makeQr(rf) {
let rg = "";
for (const rh of rf)
rg += String.fromCharCode(rh);
const ri = qrcode(0, "L");
ri.addData(rg, "Byte");
ri.make();
return ri;
}
function codeImage(rj) {
return makeQr(rj).createDataURL(6, 4);
}
function codePixels(rk, rl, rm) {
const rn = rk.getModuleCount();
const ro = new Uint8Array(rm * rm);
const rp = Math.floor((rm - rn * rl) / 2);
for (let rq = 0; rq < rn; rq++) {
for (let rr = 0; rr < rn; rr++) {
if (!rk.isDark(rq, rr))
continue;
for (let rs = 0; rs < rl; rs++) {
const rt = (rp + rq * rl + rs) * rm + rp + rr * rl;
ro.fill(1, rt, rt + rl);
}
}
}
return ro;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((ru) => new Promise((rv, rw) => {
const rx = document.createElement("script");
rx.src = ru;
rx.onload = rv;
rx.onerror = () => rw(new Error("Could not load " + ru));
document.head.appendChild(rx);
}))).catch((ry) => { qrLibsReady = null; throw ry; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const rz = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!rz)
return;
let rA;
try {
await loadQrLibs();
rA = await transferCodes(rz.password);
}
catch (rB) {
alert(t("couldNotMakeCodes") + (rB && rB.message ? rB.message : rB));
return;
}
const rC = new TextDecoder().decode(rA[0].subarray(7, 13));
if (rA.length > 400 && !confirm(t("confirmTransfer").replace("{n}", rA.length).replace("{t}", durationText(rA.length / TRANSFER_START_FPS))))
return;
const rD = document.getElementById("transferView");
const rE = document.getElementById("transferImg");
const rF = document.getElementById("transferCount");
const rG = document.getElementById("transferPlay");
const rH = document.getElementById("transferGif");
const rI = document.getElementById("transferFps");
const rJ = document.getElementById("transferFpsValue");
const rK = rA.reduce((rL, rM) => rL + rM.length, 0) / rA.length / 1000;
let rN = TRANSFER_START_FPS;
let rO = 0;
let rP = null;
const rQ = new Map();
const rR = (rS) => {
if (!rQ.has(rS))
rQ.set(rS, codeImage(rA[rS]));
return rQ.get(rS);
};
const rT = () => {
rF.textContent = t("frameLine").replace("{i}", rO + 1).replace("{n}", rA.length).replace("{kb}", (rN * rK).toFixed(1)).replace("{t}", clockText(rA.length / rN));
rJ.textContent = rN + " fps";
document.getElementById("transferEstimate").textContent = t(rA.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(rA.length / rN)).replace("{n}", rA.length);
};
const rU = (rV) => {
rO = (rV + rA.length) % rA.length;
rE.src = rR(rO);
if (rO === rA.length - 1)
rH.hidden = false;
rT();
};
const rW = (rX) => {
rG.innerHTML = rX ? ICON_PAUSE : ICON_PLAY;
rG.setAttribute("aria-label", t(rX ? "pause" : "play"));
};
const rY = () => {
clearInterval(rP);
rP = setInterval(() => rU(rO + 1), 1000 / rN);
rW(true);
};
const rZ = () => {
clearInterval(rP);
rP = null;
rW(false);
};
const r_ = () => {
rZ();
rD.hidden = true;
rE.removeAttribute("src");
rH.hidden = true;
};
const r$ = async () => {
rH.disabled = true;
rH.textContent = t("preparingGif");
try {
await loadQrLibs();
let sa = 0;
for (const sb of rA)
sa = Math.max(sa, makeQr(sb).getModuleCount());
const sc = (sa + 8) * TRANSFER_GIF_SCALE;
const sd = await encodeGif(sc, sc, rA.length, Math.max(2, Math.round(100 / rN)), (se) => codePixels(makeQr(rA[se]), TRANSFER_GIF_SCALE, sc));
const sf = URL.createObjectURL(sd);
const sg = document.createElement("a");
sg.href = sf;
sg.download = "wired-" + rC + ".gif";
document.body.appendChild(sg);
sg.click();
sg.remove();
setTimeout(() => URL.revokeObjectURL(sf), 300000);
}
catch (sh) {
alert(t("couldNotMakeGif") + (sh && sh.message ? sh.message : sh));
}
finally {
rH.disabled = false;
rH.textContent = t("downloadGif");
}
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => rU(rO - 1);
document.getElementById("transferNext").onclick = () => rU(rO + 1);
rG.onclick = () => (rP ? rZ() : rY());
rI.value = TRANSFER_START_FPS;
rI.oninput = () => {
rN = Number(rI.value);
rT();
if (rP)
rY();
};
rH.onclick = r$;
document.getElementById("transferClose").onclick = r_;
rD.hidden = false;
rH.hidden = true;
rU(0);
rY();
}
async function openReceiveDevice() {
closeSettings();
const si = document.getElementById("receiveView");
const sj = document.getElementById("receiveVideo");
const sk = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (sl) {
alert(t("cannotUseCamera"));
return;
}
let sm;
try {
sm = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const sn = document.createElement("canvas");
const so = sn.getContext("2d", { willReadFrequently: true });
const sp = new Map();
let sq = 0;
let sr = null;
let ss = 0;
let st = true;
const su = () => {
st = false;
sm.getTracks().forEach((sv) => sv.stop());
sj.srcObject = null;
si.hidden = true;
};
document.getElementById("receiveClose").onclick = su;
const sw = async () => {
su();
let sx;
try {
const sy = [...sp.keys()].sort((sz, sA) => sz - sA).map((sB) => sp.get(sB));
sx = new Uint8Array(sy.reduce((sC, sD) => sC + sD.length, 0));
let sE = 0;
for (const sF of sy) {
sx.set(sF, sE);
sE += sF.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([sx], "transfer.enc", { type: "application/octet-stream" }));
};
const sG = (sH) => {
const sI = Uint8Array.from(sH);
const sJ = [];
for (let sK = 0; sK < sI.length && sJ.length < 4; sK++)
if (sI[sK] === 124)
sJ.push(sK);
if (sJ.length < 4)
return;
const sL = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|$/.exec(new TextDecoder().decode(sI.subarray(0, sJ[3] + 1)));
if (!sL)
return;
const sM = +sL[2];
const sN = +sL[3];
if (sr === null) {
sr = sL[1];
ss = sN;
}
else if (sL[1] !== sr) {
sk.textContent = t("anotherSet");
return;
}
if (sN !== ss || sM < 1 || sM > ss)
return;
if (sp.has(sM))
return;
sp.set(sM, Uint8Array.from(sI.subarray(sJ[3] + 1)));
if (sp.size === 1)
sq = Date.now();
const sO = (Date.now() - sq) / 1000;
const sP = sp.size >= 3 && sp.size < ss ? " " + t("aboutLeft").replace("{t}", durationText((ss - sp.size) * sO / sp.size)) : "";
sk.textContent = t("receivedText").replace("{k}", sp.size).replace("{n}", ss) + sP;
if (sp.size === ss)
sw();
};
si.hidden = false;
sk.textContent = t("lookingForCodes");
sj.srcObject = sm;
try {
await sj.play();
}
catch { }
const sQ = () => {
if (!st)
return;
if (sj.readyState >= 2 && sj.videoWidth) {
const sR = Math.min(1, 640 / sj.videoWidth);
sn.width = Math.round(sj.videoWidth * sR);
sn.height = Math.round(sj.videoHeight * sR);
so.drawImage(sj, 0, 0, sn.width, sn.height);
const sS = so.getImageData(0, 0, sn.width, sn.height);
const sT = jsQR(sS.data, sS.width, sS.height);
if (sT && sT.binaryData)
sG(sT.binaryData);
}
setTimeout(sQ, 250);
};
sQ();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (sU) => {
if (sU.target.closest(".langRow"))
return;
if (sU.target.closest("a[download]"))
return;
if (sU.target.closest("a[href$='.html']"))
return;
if (sU.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const sV = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!sV)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(sV);
});
fileInput.addEventListener("change", async () => {
const sW = fileInput.files && fileInput.files[0];
if (!sW)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (sW.type === "application/pdf") {
if (sW.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(sW);
currentPdfName = sW.name;
previewPdfName.textContent = sW.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(sW)) {
await attachSound(sW);
return;
}
if (sW.type.startsWith("video/")) {
if (sW.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const sX = await fileToDataUrl(sW);
let sY = null;
try {
sY = await withTimeout(videoThumbnail(sW), 5000);
}
catch {
sY = null;
}
currentVideo = sX;
currentVideoThumb = sY;
previewVideo.src = videoSrc(sX);
if (sY)
previewVideo.poster = sY;
else {
previewVideo.removeAttribute("poster");
posterFor(sX).catch(() => videoPlaceholder()).then((sZ) => { if (currentVideo === sX)
previewVideo.poster = sZ; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(sW);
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
const s_ = messageBox.value.trim();
if (!s_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const s$ = loadEntries();
if (editIndex !== null && !s$[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const ta = composerDraft();
const tb = Object.assign({ time: now(), text: s_, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const tc = editIndex !== null ? s$[editIndex] : null;
let td = null;
if (editIndex !== null && s$[editIndex]) {
const te = s$[editIndex];
const tf = (te.text || "") !== (s_ || "") || (te.photo || null) !== (currentPhoto || null) || (te.video || null) !== (currentVideo || null) || (te.pdf || null) !== (currentPdf || null) || (te.audio || null) !== (currentAudio || null);
if (tf) {
tb.edited = true;
s$[editIndex] = tb;
td = tc;
}
}
else {
s$.push(tb);
}
if (s$.includes(tb) && !!s_ && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
tb.ls = lsNameNow();
if (!saveEntries(s$, () => { restoreDraft(ta); renderList(); }))
return false;
if (s$.includes(tb) && (tb.ls || td))
keepTextFile(tb, td);
clearComposer();
renderList(s$);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(tg) {
editIndex = tg.editIndex;
messageBox.value = tg.text;
currentPhoto = tg.photo;
currentVideo = tg.video;
currentVideoThumb = tg.videoThumb;
currentPdf = tg.pdf;
currentPdfName = tg.pdfName;
currentAudio = tg.audio;
currentAudioMeta = tg.audioMeta;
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
openEditor(tg.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((th) => {
for (const ti of th)
for (const tj of ti)
lsNames.add(tj);
}).catch(() => { });
async function moveMediaToBlobs(tk) {
for (const tl of tk) {
if (typeof tl[1] !== "string" || !tl[1].startsWith("data:"))
continue;
tl[1] = dataUrlToBlob(tl[1]);
await LainDB.put(tl[0], tl[1]).catch(() => { });
}
let tm = [];
try {
tm = await LainDB.all("lm");
}
catch {
tm = [];
}
for (const [tn, to] of tm) {
if (!to || typeof to.data !== "string" || !to.data.startsWith("data:"))
continue;
await LainDB.put(tn, { mime: to.mime, data: dataUrlToBlob(to.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (tp) => {
if (tp) {
mediaOk = true;
await moveMediaToBlobs(tp);
for (const [tq, tr] of tp) {
if (tr instanceof Blob)
addMedia(tq, tr);
}
}
try {
await startPosts(tp);
}
catch {
postsBackend = "local";
}
renderList();
});
