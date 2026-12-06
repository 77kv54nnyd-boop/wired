const APP_VERSION = "0.1.215";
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
async function decryptBackup(lj, lk) {
if (!isEncryptedBackup(lj))
throw new Error(t("notEncryptedBackup"));
const ll = new DataView(lj.buffer, lj.byteOffset, lj.byteLength);
const ln = ll.getUint32(8, false);
if (ln < BACKUP_MIN_ITERATIONS || ln > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const lo = lj.subarray(0, BACKUP_HEADER);
const lp = await deriveBackupKey(lk, lj.subarray(12, 28), ln, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: lj.subarray(28, 40), additionalData: lo, tagLength: 128 }, lp, lj.subarray(BACKUP_HEADER)));
}
catch {
const lq = new Error(t("wrongPassword"));
lq.wrongPassword = true;
throw lq;
}
}
function askDialog(lr) {
const lt = document.getElementById("dialogWrap");
const lu = document.getElementById("dialogCheck");
const lv = document.getElementById("dialogCheckRow");
const lw = document.getElementById("dialogPass");
const lx = document.getElementById("dialogPass2");
const ly = document.getElementById("dialogPassWrap");
const lz = document.getElementById("dialogPass2Wrap");
const lA = [[document.getElementById("dialogEye"), lw], [document.getElementById("dialogEye2"), lx]];
const lB = document.getElementById("dialogNote");
const lC = document.getElementById("dialogError");
const lD = document.getElementById("dialogOk");
const lE = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = lr.title;
document.getElementById("dialogText").textContent = lr.text;
document.getElementById("dialogCheckLabel").textContent = lr.checkLabel || "";
lv.hidden = !lr.checkLabel;
lu.checked = !!lr.checkDefault;
lD.textContent = lr.okLabel;
lE.textContent = t("cancel");
const lF = () => (lr.checkLabel ? lu.checked : true);
const lG = () => {
const lH = lF();
lw.disabled = !lH;
lx.disabled = !lH;
ly.hidden = !lH;
lz.hidden = !lH || !lr.passTwice;
if (!lH) {
lw.value = "";
lx.value = "";
}
lB.textContent = lr.checkLabel ? (lH ? lr.noteOn : lr.noteOff) : "";
lC.textContent = "";
};
const lI = () => lA.forEach(([lJ, lK]) => { lK.type = "password"; lJ.setAttribute("aria-pressed", "false"); lJ.setAttribute("aria-label", lJ === lA[0][0] ? t("showPassword") : t("showRepeated")); });
lI();
lG();
lC.textContent = lr.error || "";
return new Promise((lL) => {
const lM = () => lG();
const lN = (lO) => {
const [lP, lQ] = lA.find(([lR]) => lR === lO.currentTarget);
const lS = lQ.type === "password";
lQ.type = lS ? "text" : "password";
lP.setAttribute("aria-pressed", lS ? "true" : "false");
lP.setAttribute("aria-label", (lP === lA[0][0] ? t(lS ? "hidePassword" : "showPassword") : t(lS ? "hideRepeated" : "showRepeated")));
};
const lT = () => {
if (!lF())
return lX({ password: "", encrypt: false });
if (lw.value.length < lr.minLength) {
lC.textContent = lr.tooShort;
return;
}
if (lr.passTwice && lw.value !== lx.value) {
lC.textContent = t("passwordsDoNotMatch");
return;
}
lX({ password: lw.value, encrypt: true });
};
const lU = () => lX(null);
const lV = (lW) => {
if (lW.key === "Escape")
lU();
else if (lW.key === "Enter" && lW.target.tagName === "INPUT")
lT();
};
const lX = (lY) => {
lt.hidden = true;
lA.forEach(([lZ]) => lZ.removeEventListener("click", lN));
lu.removeEventListener("change", lM);
lD.removeEventListener("click", lT);
lE.removeEventListener("click", lU);
lt.removeEventListener("keydown", lV);
lw.value = "";
lx.value = "";
lI();
lL(lY);
};
lA.forEach(([l_]) => l_.addEventListener("click", lN));
lu.addEventListener("change", lM);
lD.addEventListener("click", lT);
lE.addEventListener("click", lU);
lt.addEventListener("keydown", lV);
lt.hidden = false;
(lF() && !ly.hidden ? lw : lD).focus();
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
const l$ = await askDialog(BACKUP_DIALOG);
if (!l$)
return;
try {
const { files: ma, missing: mb } = await backupFiles();
if (ma.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mb)
alert(t(mb === 1 ? "missingOne" : "missingMany").replace("{n}", mb));
const mc = new Date();
const md = (me) => String(me).padStart(2, "0");
const mf = md(mc.getDate()) + md(mc.getMonth() + 1) + mc.getFullYear() + md(mc.getHours()) + md(mc.getMinutes()) + md(mc.getSeconds());
const mg = makeZip(ma.map(([mh, mi]) => ({ name: mh, data: mi })));
let mj;
if (l$.encrypt) {
const mk = await encryptBackup(new Uint8Array(await mg.arrayBuffer()), l$.password);
mj = new File([mk], "lainBackup_" + mf + ".enc", { type: "application/octet-stream" });
}
else {
mj = new File([mg], "lainBackup_" + mf + ".zip", { type: "application/zip" });
}
await shareOrDownload(mj);
}
catch (ml) {
alert(t("backupFailed") + (ml && ml.message ? ml.message : ml));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(mm) {
const mn = new DataView(mm.buffer, mm.byteOffset, mm.byteLength);
const mo = 1024 * 1024 * 1024;
let mp = mo;
let mq = -1;
for (let mr = mm.length - 22; mr >= Math.max(0, mm.length - 22 - 65557); mr--) {
if (mn.getUint32(mr, true) === 0x06054b50) {
mq = mr;
break;
}
}
if (mq < 0)
throw new Error(t("notBackupZip"));
const mt = mn.getUint16(mq + 10, true);
let mu = mn.getUint32(mq + 16, true);
const mv = new TextDecoder();
const mw = new Map();
for (let mx = 0; mx < mt; mx++) {
if (mn.getUint32(mu, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const my = mn.getUint16(mu + 10, true);
const mz = mn.getUint32(mu + 20, true);
const mA = mn.getUint32(mu + 24, true);
if (mA > mp)
throw new Error(t("backupTooLarge"));
const mB = mn.getUint16(mu + 28, true);
const mC = mn.getUint16(mu + 30, true);
const mD = mn.getUint16(mu + 32, true);
const mE = mn.getUint32(mu + 42, true);
const mF = mv.decode(mm.subarray(mu + 46, mu + 46 + mB));
mu += 46 + mB + mC + mD;
if (mn.getUint32(mE, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const mG = mE + 30 + mn.getUint16(mE + 26, true) + mn.getUint16(mE + 28, true);
const mH = mm.subarray(mG, mG + mz);
if (my === 0) {
mp -= mH.length;
mw.set(mF, mH);
}
else if (my === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const mI = new Blob([mH]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const mJ = [];
let mK = 0;
for (;;) {
const { done: mL, value: mM } = await mI.read();
if (mL)
break;
mK += mM.length;
if (mK > mA || mK > mp)
throw new Error(t("zipDamagedLarge"));
mJ.push(mM);
}
mp -= mK;
const mN = new Uint8Array(mK);
let mO = 0;
for (const mP of mJ) {
mN.set(mP, mO);
mO += mP.length;
}
mw.set(mF, mN);
}
else
throw new Error(t("compressionUnsupported"));
}
return mw;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function backupMime(mQ) {
const mR = mQ.slice(mQ.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[mR] || "application/octet-stream";
}
function bytesToDataUrl(mS, mT) {
return new Promise((mU, mV) => {
const mW = new FileReader();
mW.onload = () => mU(mW.result);
mW.onerror = () => mV(mW.error);
mW.readAsDataURL(new Blob([mS], { type: mT }));
});
}
async function restoreBackup(mX) {
try {
let mY = new Uint8Array(await mX.arrayBuffer());
if (isEncryptedBackup(mY)) {
const mZ = new DataView(mY.buffer, mY.byteOffset, mY.byteLength).getUint32(8, false);
if (mZ < BACKUP_MIN_ITERATIONS || mZ > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let m_ = "";
for (;;) {
const m$ = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: m_ });
if (!m$)
return;
try {
mY = await decryptBackup(mY, m$.password);
break;
}
catch (na) {
if (!na.wrongPassword)
throw na;
m_ = na.message;
}
}
}
const nb = await readZip(mY);
const nc = loadEntries();
const nd = new Set(nc.map((ne) => ne.ls).filter(Boolean));
const nf = new TextDecoder();
const ng = [];
const nh = [];
const ni = new Map();
const nj = [];
let nk = 0;
const nm = (nn) => {
if (!ni.has(nn))
ni.set(nn, { id: nn, text: "", media: {} });
return ni.get(nn);
};
for (const [no, np] of nb) {
let nq;
if (no.includes("..") || no.startsWith("/")) {
nk += 1;
continue;
}
if ((nq = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.lt$/.exec(no))) {
const nr = no.slice(6);
if (nd.has(nr))
continue;
const ns = nq[1], nt = nq[2];
const nu = new Date(+ns.slice(4), +ns.slice(2, 4) - 1, +ns.slice(0, 2), +nt.slice(0, 2), +nt.slice(2, 4), +nt.slice(4, 6));
const nv = nf.decode(np);
ng.push([nr, nv]);
nh.push({ time: now(nu), text: await openText(nv), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: nr });
}
else if ((nq = /^posts\/(post_\d{4})\.lt$/.exec(no))) {
nm(nq[1]).text = nf.decode(np);
}
else if ((nq = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(no))) {
nm(nq[1]).media[nq[2]] = { bytes: np, name: no.slice(no.lastIndexOf("/") + 1) };
}
else if ((nq = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(no))) {
nj.push([nq[2], nq[1], np]);
}
else {
nk += 1;
}
}
const nw = [];
for (const nx of [...ni.keys()].sort()) {
const ny = ni.get(nx);
const nz = { time: now(), text: await openText(ny.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const nA = ny.media;
if (nA.picture)
nz.photo = await bytesToDataUrl(nA.picture.bytes, backupMime(nA.picture.name));
if (nA.video)
nz.video = await bytesToDataUrl(nA.video.bytes, backupMime(nA.video.name));
if (nA.sound) {
nz.audio = await bytesToDataUrl(nA.sound.bytes, backupMime(nA.sound.name));
nz.audioName = nA.sound.name;
}
if (nA.pdf) {
nz.pdf = await bytesToDataUrl(nA.pdf.bytes, "application/pdf");
nz.pdfName = "PDF from backup";
}
nw.push(nz);
}
let nB = 0;
for (const [nC, nD] of ng) {
await LainDB.put(nC, nD, "scripts");
nB += 1;
}
for (const [nE, nF, nG] of nj) {
const nH = await LainDB.get(nE, nF).catch(() => undefined);
if (nH !== undefined)
continue;
if (nF === "lm")
await LainDB.put(nE, { mime: backupMime(nE), data: new Blob([nG], { type: backupMime(nE) }) }, "lm");
else
await LainDB.put(nE, nf.decode(nG), nF);
nB += 1;
}
const nI = [...nh, ...nw];
if (nI.length > 0) {
if (!saveEntries(nc.concat(nI), () => renderList()))
return;
renderList();
}
const nJ = [];
nJ.push(t(nI.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", nI.length));
nJ.push(t(nB === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", nB));
if (nk)
nJ.push(t(nk === 1 ? "skippedOne" : "skippedMany").replace("{n}", nk));
alert(nJ.join(", ") + ".");
}
catch (nK) {
alert(t("restoreFailed") + (nK && nK.message ? nK.message : nK));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const nL = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (nL)
restoreBackup(nL);
});
const scriptsTitle = document.querySelector(".scriptsTitle");
const SCRIPT_GROUPS = {
texts: { title: "LainTexts", store: "scripts", ending: ".lt" },
codes: { title: "LainCodes", store: "scripts", ending: ".lc" },
archive: { title: "LainArchive", store: "LainArchive", ending: "" },
media: { title: "LainMedia", store: "lm", ending: "" }
};
let scriptsGroup = null;
function mediaValue(nM, nN) {
return { mime: mimeOf(nM) || nN, data: nM };
}
const lmAddresses = new Map();
function lmAddress(nO, nP) {
if (!lmAddresses.has(nO)) {
const nQ = URL.createObjectURL(nP);
lmAddresses.set(nO, nQ);
mediaInfo.set(nQ, { key: nO, mime: nP.type, blob: nP });
}
return lmAddresses.get(nO);
}
function codeBlocksOf(nR) {
const nS = String(nR || "").split("\n");
const nT = [];
for (let nU = 0; nU < nS.length; nU++) {
if (nS[nU].trim() !== "{{")
continue;
const nV = nS.findIndex((nW, nX) => nX > nU && nW.trim() === "}}");
if (nV > nU) {
nT.push(nS.slice(nU + 1, nV).join("\n"));
nU = nV;
}
}
return nT;
}
async function groupRows(nY) {
const nZ = SCRIPT_GROUPS[nY];
let n_ = [];
try {
n_ = await LainDB.all(nZ.store);
}
catch {
n_ = [];
}
if (nZ.ending)
n_ = n_.filter(([n$]) => n$.endsWith(nZ.ending));
const oa = new Set(loadEntries().filter((ob) => ob.ls && capsuleLocked(ob.text)).map((oc) => oc.ls));
n_ = n_.filter(([od]) => !oa.has(od));
n_ = await Promise.all(n_.map(async ([oe, of]) => [oe, typeof of === "string" ? await openText(of) : of]));
n_ = n_.map(([og, oh]) => [og, oh && oh.data instanceof Blob ? { mime: oh.mime, data: lmAddress(og, oh.data) } : oh]);
n_.sort((oi, oj) => (lsSortKey(oi[0]) < lsSortKey(oj[0]) ? 1 : -1));
if (nY !== "media" && nY !== "codes")
return n_;
const ol = [];
for (const om of loadEntries().reverse()) {
if (capsuleLocked(om.text))
continue;
const oo = om.time || "";
if (nY === "codes") {
codeBlocksOf(om.text).forEach((op) => ol.push(["Code in post " + oo + ".lc", op]));
continue;
}
if (safeMedia(om.photo, "image"))
ol.push(["Picture in post " + oo, mediaValue(om.photo, "image/jpeg")]);
if (safeMedia(om.video, "video"))
ol.push(["Video in post " + oo, Object.assign(mediaValue(om.video, "video/mp4"), { thumb: om.videoThumb || null })]);
if (safePdf(om.pdf))
ol.push(["PDF in post " + oo, mediaValue(om.pdf, "application/pdf")]);
if (safeMedia(om.audio, "audio"))
ol.push(["Music in post " + oo, Object.assign(mediaValue(om.audio, "audio/mpeg"), { thumb: om.audioCover || null })]);
}
return [...ol, ...n_];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((oq, or) => {
oq.forEach((os) => {
if (!os.isIntersecting)
return;
or.unobserve(os.target);
os.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(ot, ou) {
return new Promise((ov, ow) => {
const ox = new Image();
ox.onload = () => {
const oy = Math.min(1, ou / Math.max(ox.width, ox.height));
const oz = document.createElement("canvas");
oz.width = Math.max(1, Math.round(ox.width * oy));
oz.height = Math.max(1, Math.round(ox.height * oy));
oz.getContext("2d").drawImage(ox, 0, 0, oz.width, oz.height);
ov(oz.toDataURL("image/jpeg", 0.8));
};
ox.onerror = () => ow(new Error("no picture"));
ox.src = ot;
});
}
function thumbOf(oA) {
if (!thumbCache.has(oA.data)) {
const oB = String(oA.mime || "");
let oC;
if (oB.startsWith("image/"))
oC = Promise.resolve(oA.data);
else if (oB.startsWith("video/"))
oC = oA.thumb ? Promise.resolve(oA.thumb) : posterFor(oA.data).catch(() => videoPlaceholder());
else if (oB.startsWith("audio/"))
oC = oA.thumb ? Promise.resolve(oA.thumb) : audioPlaceholder();
else
oC = lainPdfCache.has(oA.data) ? Promise.resolve(lainPdfCache.get(oA.data)) : renderFirstPage(oA.data).then((oD) => { lainPdfCache.set(oA.data, oD); return oD; });
const oE = oC.then((oF) => scaleTo(oF, 120));
oE.catch(() => thumbCache.delete(oA.data));
thumbCache.set(oA.data, oE);
}
return thumbCache.get(oA.data);
}
function makeThumb(oG) {
const oH = document.createElement("div");
oH.className = "scriptThumb";
oH.setAttribute("aria-hidden", "true");
const oI = String(oG.mime || "").startsWith("video/") ? t("kindVideo") : String(oG.mime || "").startsWith("image/") ? t("kindPicture") : String(oG.mime || "").startsWith("audio/") ? t("music") : "PDF";
oH.__run = () => {
thumbOf(oG).then((oJ) => {
const oK = document.createElement("img");
oK.alt = "";
oK.src = oJ;
oH.replaceChildren(oK);
}).catch(() => { oH.textContent = oI; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(oH);
else
oH.__run();
return oH;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(oL) {
let oM = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(oL);
if (oM)
return { d: +oM[1], m: +oM[2], y: +oM[3] };
oM = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(oL);
if (oM)
return { d: +oM[1], m: MONTHS.indexOf(oM[2]) + 1, y: +oM[3] };
return null;
}
function previewOf(oN, oO) {
if (typeof oO === "object") {
const oP = String(oO.mime || "");
return oP.startsWith("video/") ? t("kindVideo") : oP.startsWith("image/") ? t("kindPicture") : oP.startsWith("audio/") ? t("music") : "PDF";
}
const oQ = String(oO).split("\n").map((oR) => oR.trim()).filter((oS) => oS && oS !== "{{" && oS !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const oT = oQ || "(empty)";
return oN.endsWith(".lc") ? t("codeColon") + oT : oT;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const oU of Object.keys(SCRIPT_GROUPS)) {
const oV = (await groupRows(oU)).length;
const oW = document.createElement("button");
oW.type = "button";
oW.className = "scriptGroup";
oW.textContent = SCRIPT_GROUPS[oU].title + " (" + oV + ")";
oW.addEventListener("click", () => { scriptsGroup = oU; fillScripts(); });
scriptsList.appendChild(oW);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const oX = await groupRows(scriptsGroup);
if (oX.length === 0) {
const oY = document.createElement("div");
oY.className = "scriptsEmpty";
oY.textContent = t("noFilesHere");
scriptsList.appendChild(oY);
}
let oZ = null;
let o_ = null;
for (const [o$, pa] of oX) {
const pb = dayOf(o$);
if (pb) {
if (pb.y !== oZ) {
const pc = document.createElement("div");
pc.className = "yearMark";
pc.textContent = String(pb.y);
scriptsList.appendChild(pc);
oZ = pb.y;
o_ = null;
}
const pd = pb.y * 10000 + pb.m * 100 + pb.d;
if (pd !== o_) {
const pe = document.createElement("div");
pe.className = "dayMark";
pe.textContent = dayOnScreen(pb.y, pb.m, pb.d);
scriptsList.appendChild(pe);
o_ = pd;
}
}
const pf = typeof pa === "object";
const pg = document.createElement("div");
pg.className = pf ? "scriptRow mediaRow" : "scriptRow";
const ph = document.createElement("div");
ph.className = "scriptMain";
ph.addEventListener("click", () => {
if (pf)
openMediaFile(o$, pa);
else
openScriptFile(o$, pa);
});
const pi = document.createElement("div");
pi.className = "scriptPreview";
pi.textContent = previewOf(o$, pa);
const pj = document.createElement("span");
pj.className = "scriptName";
pj.textContent = o$;
ph.append(pi, pj);
const pk = document.createElement("span");
pk.className = "md-codeTools";
const pl = document.createElement("button");
pl.type = "button";
pl.setAttribute("aria-label", t("downloadWord") + o$);
pl.innerHTML = CODE_ICON_DOWNLOAD;
pl.addEventListener("click", async () => {
if (pf) {
const pm = await (await fetch(pa.data)).blob();
shareOrDownload(new File([pm], o$, { type: pa.mime }));
}
else {
shareOrDownload(new File([pa], o$, { type: "text/plain" }));
}
});
pk.appendChild(pl);
if (pf)
pg.append(makeThumb(pa));
pg.append(ph, pk);
scriptsList.appendChild(pg);
}
}
function openScriptFile(pn, po) {
const pp = document.createElement("div");
pp.className = "text";
const pq = document.createElement("div");
pq.className = "scriptFileTitle";
pq.textContent = pn;
pp.appendChild(pq);
if (pn.endsWith(".lc")) {
const pr = document.createElement("code");
pr.textContent = String(po);
const ps = document.createElement("pre");
ps.className = "md-code language-arm";
ps.appendChild(pr);
pp.appendChild(codeBox(ps, pr));
}
else {
renderLainScript(pp, String(po));
}
openFullPanel(pp);
}
function openMediaFile(pu, pv) {
const pw = document.createElement("div");
pw.className = "text";
const py = document.createElement("div");
py.className = "scriptFileTitle";
py.textContent = pu;
pw.appendChild(py);
if (pv.mime.startsWith("video/")) {
const pz = document.createElement("video");
pz.className = "codeFullMedia";
pz.controls = true;
pz.playsInline = true;
pz.src = videoSrc(pv.data);
pw.appendChild(pz);
}
else if (pv.mime.startsWith("image/")) {
const pA = document.createElement("img");
pA.className = "codeFullMedia";
pA.alt = pu;
pA.src = pv.data;
pw.appendChild(pA);
}
else if (pv.mime.startsWith("audio/")) {
const pB = document.createElement("audio");
pB.controls = true;
pB.src = videoSrc(pv.data);
pw.appendChild(pB);
}
else if (pv.mime === "application/pdf") {
const pC = document.createElement("iframe");
pC.className = "scriptPdf";
pC.title = pu;
pC.src = pv.data;
pw.appendChild(pC);
}
else {
const pD = document.createElement("p");
pD.textContent = t("fileNotShown");
pw.appendChild(pD);
}
openFullPanel(pw);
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
const pE = txtInput.files[0];
txtInput.value = "";
if (!pE)
return;
scriptsMsg.textContent = "";
const pF = fileKind(pE);
if (!pF) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (pE.size > pF.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(pF.max / (1024 * 1024) * 10) / 10);
return;
}
if (pF.text) {
const pG = new Uint8Array(await pE.slice(0, 8192).arrayBuffer());
if (pG.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await pE.slice(0, 16).arrayBuffer()), pF.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", pF.mime);
return;
}
try {
const pH = lsNameNow(pF.ext);
if (pF.ext === ".lm") {
await LainDB.put(pH, { mime: pF.mime, data: new Blob([pE], { type: pF.mime }) }, "lm");
}
else {
await LainDB.put(pH, await pE.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (pI) => {
pI.stopPropagation();
const pJ = plusMenu.hidden;
plusMenu.hidden = !pJ;
plusBtn.setAttribute("aria-expanded", String(pJ));
closeSettings();
});
plusMenu.addEventListener("click", (pK) => {
if (pK.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (pL) => {
if (!plusMenu.contains(pL.target) && pL.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const pM = document.getElementById("capsuleWrap");
const pN = document.getElementById("capsuleDate");
const pO = document.getElementById("capsuleTime");
const pP = document.getElementById("capsuleError");
const pQ = document.getElementById("capsuleOk");
const pR = document.getElementById("capsuleRemove");
const pS = document.getElementById("capsuleCancel");
const pT = capsuleOf(messageBox.value);
pN.value = (pT ? pT.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
pO.value = pT && pT.hasTime ? pT.opens.toTimeString().slice(0, 5) : "00:00";
pR.hidden = !pT;
pP.textContent = "";
const pU = () => {
pM.hidden = true;
pQ.removeEventListener("click", pV);
pR.removeEventListener("click", pY);
pS.removeEventListener("click", pU);
};
const pV = () => {
const pW = visibleText(messageBox.value);
if (!pW.trim()) {
pP.textContent = t("writeThenTime");
return;
}
const pX = new Date(pN.value + "T" + (pO.value || "00:00"));
if (!pN.value || isNaN(pX.getTime())) {
pP.textContent = t("chooseDate");
return;
}
if (pX.getTime() <= Date.now()) {
pP.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + pN.value + (pO.value ? " " + pO.value : "") + "]\n" + pW;
messageBox.dispatchEvent(new Event("input"));
pU();
};
const pY = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
pU();
};
pQ.addEventListener("click", pV);
pR.addEventListener("click", pY);
pS.addEventListener("click", pU);
pM.hidden = false;
pN.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(pZ) {
const p_ = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(pZ || "");
if (!p_)
return null;
const p$ = MONTH_NAMES.findIndex((qa) => qa.slice(0, 3) === p_[2].slice(0, 3));
return p$ < 0 ? null : { year: +p_[3], month: p$ };
}
function bookEl(qb, qc, qd) {
const qe = document.createElement(qb);
if (qc)
qe.className = qc;
if (qd !== undefined)
qe.textContent = qd;
return qe;
}
async function printMonthlyBook(qf) {
const [qg, qh] = qf.split("-").map(Number);
const qi = loadEntries().filter((qj) => {
const qk = monthOfTime(qj.time);
return qk && qk.year === qg && qk.month === qh - 1 && !capsuleLocked(qj.text);
});
const ql = document.getElementById("bookError");
if (!qi.length) {
ql.textContent = t("noPostsIn").replace("{m}", monthOnScreen(qh - 1)).replace("{y}", qg);
return false;
}
const qm = document.getElementById("bookView");
qm.textContent = "";
const qn = bookEl("div", "bookCover");
qn.appendChild(bookEl("h1", "", "Wired"));
qn.appendChild(bookEl("h2", "", monthOnScreen(qh - 1) + " " + qg));
qn.appendChild(bookEl("p", "", qi.length + (qi.length === 1 ? t("postOne") : t("postMany"))));
qm.appendChild(qn);
const qo = [];
for (const qp of qi) {
const qq = bookEl("div", "bookPost");
qq.appendChild(bookEl("div", "bookDate", timeOnScreen(qp.time)));
const qs = visibleText(qp.text);
if (qs)
qq.appendChild(bookEl("div", "bookText", qs));
const qt = safeMedia(qp.photo, "image");
if (qt) {
const qu = document.createElement("img");
qu.src = qt;
qu.alt = t("photoFromPost");
qo.push(qu);
qq.appendChild(qu);
}
const qv = [];
if (safeMedia(qp.video, "video"))
qv.push(t("videoNotPrinted"));
if (safeMedia(qp.audio, "audio"))
qv.push(t("musicNotPrinted"));
if (safePdf(qp.pdf))
qv.push(t("pdfNotPrinted"));
if (qv.length)
qq.appendChild(bookEl("div", "bookNote", qv.join(" \u00B7 ")));
qm.appendChild(qq);
}
await Promise.all(qo.map((qw) => (qw.decode ? qw.decode().catch(() => { }) : Promise.resolve())));
const qx = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
qm.textContent = "";
window.removeEventListener("afterprint", qx);
};
window.addEventListener("afterprint", qx);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const qy = document.getElementById("bookWrap");
const qz = document.getElementById("bookMonth");
const qA = document.getElementById("bookError");
const qB = document.getElementById("bookOk");
const qC = document.getElementById("bookCancel");
const qD = new Date();
qz.value = qD.getFullYear() + "-" + String(qD.getMonth() + 1).padStart(2, "0");
qA.textContent = "";
qy.hidden = false;
const qE = () => {
qy.hidden = true;
qB.removeEventListener("click", qF);
qC.removeEventListener("click", qE);
};
const qF = async () => {
if (!qz.value) {
qA.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(qz.value))
qE();
};
qB.addEventListener("click", qF);
qC.addEventListener("click", qE);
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
function durationText(qG) {
const qH = Math.max(0, Math.round(qG));
if (qH < 60)
return t("lessThanMinute");
const qI = Math.floor(qH / 3600);
const qJ = Math.round((qH % 3600) / 60);
const qK = (qL, qM, qN) => (qL === 1 ? t(qM) : t(qN)).replace("{n}", qL);
if (qI === 0)
return qK(qJ, "aboutMinuteOne", "aboutMinuteMany");
const qO = qJ === 60 ? [qI + 1, 0] : [qI, qJ];
return qK(qO[0], "aboutHourOne", "aboutHourMany") + (qO[1] ? " " + qK(qO[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(qP) {
const { files: qQ } = await backupFiles();
const qR = makeZip(qQ.map(([qS, qT]) => ({ name: qS, data: qT })));
const qU = await encryptBackup(new Uint8Array(await qR.arrayBuffer()), qP);
const qV = Array.from(crypto.getRandomValues(new Uint8Array(6)), (qW) => "0123456789abcdefghijklmnopqrstuvwxyz"[qW % 36]).join("");
return { bytes: qU, session: qV };
}
function buildCodes(qX, qY) {
const { bytes: qZ, session: q_ } = qX;
const q$ = Math.max(1, Math.ceil(qZ.length / TRANSFER_CHUNK));
const ra = [];
for (let rb = 0; rb < q$; rb++) {
const rc = qY === null
? "WIRED2|" + q_ + "|" + (rb + 1) + "|" + q$ + "|"
: "WIRED3|" + q_ + "|" + (rb + 1) + "|" + q$ + "|" + qY + "|";
const rd = new TextEncoder().encode(rc);
const rf = qZ.subarray(rb * TRANSFER_CHUNK, (rb + 1) * TRANSFER_CHUNK);
const rg = new Uint8Array(rd.length + rf.length);
rg.set(rd, 0);
rg.set(rf, rd.length);
ra.push(rg);
}
return ra;
}
function clockText(rh) {
const ri = Math.max(0, Math.round(rh));
const rj = Math.floor(ri / 60);
const rk = ri % 60;
if (rj === 0)
return t("secOnly").replace("{s}", rk);
return t("minSec").replace("{m}", rj).replace("{s}", rk);
}
function makeQr(rl) {
let rm = "";
for (const rn of rl)
rm += String.fromCharCode(rn);
const ro = qrcode(0, "L");
ro.addData(rm, "Byte");
ro.make();
return ro;
}
function codeImage(rp) {
return makeQr(rp).createDataURL(6, 4);
}
function codePixels(rq, rr, rs) {
const rt = rq.getModuleCount();
const ru = new Uint8Array(rs * rs);
const rv = Math.floor((rs - rt * rr) / 2);
for (let rw = 0; rw < rt; rw++) {
for (let rx = 0; rx < rt; rx++) {
if (!rq.isDark(rw, rx))
continue;
for (let ry = 0; ry < rr; ry++) {
const rz = (rv + rw * rr + ry) * rs + rv + rx * rr;
ru.fill(1, rz, rz + rr);
}
}
}
return ru;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((rA) => new Promise((rB, rC) => {
const rD = document.createElement("script");
rD.src = rA;
rD.onload = rB;
rD.onerror = () => rC(new Error("Could not load " + rA));
document.head.appendChild(rD);
}))).catch((rE) => { qrLibsReady = null; throw rE; });
}
return qrLibsReady;
}
async function openSendDevice() {
closeSettings();
const rF = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!rF)
return;
let rG;
let rH;
try {
await loadQrLibs();
rG = await sealBackup(rF.password);
rH = buildCodes(rG, null);
}
catch (rI) {
alert(t("couldNotMakeCodes") + (rI && rI.message ? rI.message : rI));
return;
}
if (rH.length > 400 && !confirm(t("confirmTransfer").replace("{n}", rH.length).replace("{t}", durationText(rH.length / TRANSFER_START_FPS))))
return;
const rJ = document.getElementById("transferView");
const rK = document.getElementById("transferImg");
const rL = document.getElementById("transferCount");
const rM = document.getElementById("transferTestInfo");
const rN = document.getElementById("transferPlay");
const rO = document.getElementById("transferTest");
const rP = document.getElementById("transferGif");
const rQ = document.getElementById("transferVideo");
const rR = document.getElementById("transferFps");
const rS = document.getElementById("transferFpsValue");
const rT = document.getElementById("transferEstimate");
const rU = rH.reduce((rV, rW) => rV + rW.length, 0) / rH.length / 1000;
let rX = TRANSFER_START_FPS;
let rY = 0;
let rZ = null;
let r_ = -1;
let r$ = rH;
let sa = new Map();
const sb = (sc) => {
if (!sa.has(sc))
sa.set(sc, codeImage(r$[sc]));
return sa.get(sc);
};
const sd = () => {
rL.textContent = t("frameLine").replace("{i}", rY + 1).replace("{n}", r$.length).replace("{kb}", (rX * rU).toFixed(1)).replace("{t}", clockText(r$.length / rX));
rS.textContent = rX + " fps";
rT.textContent = t(rH.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(rH.length / rX)).replace("{n}", rH.length);
if (r_ >= 0)
rM.textContent = t("testStep").replace("{k}", r_ + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", rX);
};
const se = (sf) => {
if (sf >= r$.length && r_ >= 0) {
sk();
return;
}
rY = (sf + r$.length) % r$.length;
rK.src = sb(rY);
if (rY === r$.length - 1) {
rP.hidden = false;
rQ.hidden = sx().length === 0;
}
sd();
};
const sg = (sh) => {
rN.innerHTML = sh ? ICON_PAUSE : ICON_PLAY;
rN.setAttribute("aria-label", t(sh ? "pause" : "play"));
};
const si = () => {
clearInterval(rZ);
rZ = setInterval(() => se(rY + 1), 1000 / rX);
sg(true);
};
const sj = () => {
clearInterval(rZ);
rZ = null;
sg(false);
};
const sk = () => {
r_++;
if (r_ >= TEST_SPEEDS.length) {
sl(true);
return;
}
rX = TEST_SPEEDS[r_];
rR.value = rX;
r$ = buildCodes(rG, rX);
sa = new Map();
se(0);
si();
};
const sl = (sm) => {
r_ = -1;
r$ = rH;
sa = new Map();
rX = TRANSFER_START_FPS;
rR.value = rX;
sj();
rO.textContent = t("speedTest");
se(0);
rM.hidden = !sm;
rM.textContent = sm ? t("testDone") : "";
};
const sn = () => {
rM.hidden = false;
rO.textContent = t("stopTest");
r_ = -1;
sk();
};
const so = () => {
sj();
r_ = -1;
rJ.hidden = true;
rK.removeAttribute("src");
rP.hidden = true;
rQ.hidden = true;
rM.hidden = true;
rO.textContent = t("speedTest");
};
const sp = async () => {
rP.disabled = true;
rP.textContent = t("preparingGif");
try {
await loadQrLibs();
let sq = 0;
for (const sr of rH)
sq = Math.max(sq, makeQr(sr).getModuleCount());
const ss = (sq + 8) * TRANSFER_GIF_SCALE;
const st = await encodeGif(ss, ss, rH.length, Math.max(2, Math.round(100 / rX)), (su) => codePixels(makeQr(rH[su]), TRANSFER_GIF_SCALE, ss));
sZ(st, "wired-" + rG.session + ".gif");
}
catch (sv) {
alert(t("couldNotMakeGif") + (sv && sv.message ? sv.message : sv));
}
finally {
rP.disabled = false;
rP.textContent = t("downloadGif");
}
};
const sw = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function sx() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return sw.filter((sy) => MediaRecorder.isTypeSupported(sy));
}
const sz = async () => {
const sA = sx();
if (sA.length === 0) {
alert(t("videoUnsupported"));
return;
}
rQ.disabled = true;
rQ.textContent = t("preparingVideo");
try {
await loadQrLibs();
let sB = 0;
for (const sC of rH)
sB = Math.max(sB, makeQr(sC).getModuleCount());
const sD = (sB + 8) * TRANSFER_VIDEO_SCALE;
const sE = document.createElement("canvas");
sE.width = sD;
sE.height = sD;
const sF = sE.getContext("2d");
const sG = sF.createImageData(sD, sD);
let sH = null;
let sI = null;
for (const sJ of sA) {
try {
sH = new MediaRecorder(sE.captureStream(rX), { mimeType: sJ, videoBitsPerSecond: 8000000 });
sI = sJ;
break;
}
catch { }
}
if (!sH)
throw new Error(t("videoUnsupported"));
const sK = [];
sH.ondataavailable = (sL) => { if (sL.data && sL.data.size)
sK.push(sL.data); };
const sM = new Promise((sN) => { sH.onstop = sN; });
sH.start();
const sO = 1000 / rX;
const sP = performance.now();
for (let sQ = 0; sQ < rH.length; sQ++) {
await new Promise((sR) => setTimeout(sR, Math.max(0, sP + sQ * sO - performance.now())));
const sS = codePixels(makeQr(rH[sQ]), TRANSFER_VIDEO_SCALE, sD);
const sT = sG.data;
for (let sU = 0; sU < sS.length; sU++) {
const sV = sS[sU] ? 0 : 255;
sT[sU * 4] = sV;
sT[sU * 4 + 1] = sV;
sT[sU * 4 + 2] = sV;
sT[sU * 4 + 3] = 255;
}
sF.putImageData(sG, 0, 0);
}
await new Promise((sW) => setTimeout(sW, sO));
sH.stop();
await sM;
const sX = sI.startsWith("video/mp4") ? "mp4" : "webm";
sZ(new Blob(sK, { type: sI.split(";")[0] }), "wired-" + rG.session + "." + sX);
}
catch (sY) {
alert(t("couldNotMakeVideo") + (sY && sY.message ? sY.message : sY));
}
finally {
rQ.disabled = false;
rQ.textContent = t("downloadVideo");
}
};
const sZ = (s_, s$) => {
const ta = URL.createObjectURL(s_);
const tb = document.createElement("a");
tb.href = ta;
tb.download = s$;
document.body.appendChild(tb);
tb.click();
tb.remove();
setTimeout(() => URL.revokeObjectURL(ta), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => se(rY - 1);
document.getElementById("transferNext").onclick = () => se(rY + 1);
rN.onclick = () => (rZ ? sj() : si());
rO.onclick = () => (r_ >= 0 ? sl(false) : sn());
rR.oninput = () => {
if (r_ >= 0) {
rR.value = rX;
return;
}
rX = Number(rR.value);
sd();
if (rZ)
si();
};
rP.onclick = sp;
rQ.onclick = sz;
document.getElementById("transferClose").onclick = so;
rJ.hidden = false;
rP.hidden = true;
rQ.hidden = true;
rM.hidden = true;
rR.value = TRANSFER_START_FPS;
se(0);
si();
}
async function openReceiveDevice() {
closeSettings();
const tc = document.getElementById("receiveView");
const td = document.getElementById("receiveVideo");
const te = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (tf) {
alert(t("cannotUseCamera"));
return;
}
let tg;
try {
tg = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const th = document.createElement("canvas");
const ti = th.getContext("2d", { willReadFrequently: true });
const tj = new Map();
let tk = 0;
let tl = null;
let tm = 0;
let tn = true;
const to = () => {
tn = false;
tg.getTracks().forEach((tp) => tp.stop());
td.srcObject = null;
tc.hidden = true;
};
document.getElementById("receiveClose").onclick = to;
const tq = async () => {
to();
let tr;
try {
const ts = [...tj.keys()].sort((tt, tu) => tt - tu).map((tv) => tj.get(tv));
tr = new Uint8Array(ts.reduce((tw, ty) => tw + ty.length, 0));
let tz = 0;
for (const tA of ts) {
tr.set(tA, tz);
tz += tA.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([tr], "transfer.enc", { type: "application/octet-stream" }));
};
const tB = [];
let tC = null;
const tD = () => {
const tE = document.getElementById("receivePasses");
tE.replaceChildren();
for (const tF of tB) {
if (!tF.ended || tF.firstIndex !== 1)
continue;
const tG = Math.max(0.001, (tF.last - tF.first) / 1000);
const tH = tF.seen.size > 1 ? (tF.seen.size - 1) / tG : 0;
const tI = document.createElement("li");
tI.textContent = t("passStats")
.replace("{f}", tF.fps ? tF.fps + " fps" : t("speedNotMarked"))
.replace("{r}", tF.seen.size)
.replace("{n}", tm)
.replace("{m}", tm - tF.seen.size)
.replace("{s}", tH.toFixed(1));
tE.appendChild(tI);
}
};
const tJ = (tK, tL) => {
const tM = Date.now();
if (!tC || tK < tC.lastIndex) {
if (tC)
tC.ended = true;
tC = { fps: tL, seen: new Set(), first: tM, last: tM, lastIndex: 0, firstIndex: tK, ended: false };
tB.push(tC);
tD();
}
if (tL !== null)
tC.fps = tL;
if (tC.seen.has(tK))
return;
tC.seen.add(tK);
tC.lastIndex = tK;
tC.last = tM;
};
const tN = () => {
if (!tC || tC.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", tB.length)
.replace("{r}", tC.seen.size)
.replace("{n}", tm)
.replace("{m}", tC.lastIndex - tC.seen.size);
};
const tO = (tP) => {
const tQ = Uint8Array.from(tP);
const tR = new TextDecoder().decode(tQ.subarray(0, 48));
const tS = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(tR);
const tT = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(tR);
const tU = tS || tT;
if (!tU)
return;
const tV = tT ? +tU[4] : null;
const tW = +tU[2];
const tX = +tU[3];
if (tl === null) {
tl = tU[1];
tm = tX;
}
else if (tU[1] !== tl) {
te.textContent = t("anotherSet");
return;
}
if (tX !== tm || tW < 1 || tW > tm)
return;
tJ(tW, tV);
tN();
if (tj.has(tW))
return;
tj.set(tW, Uint8Array.from(tQ.subarray(tU[0].length)));
if (tj.size === 1)
tk = Date.now();
const tY = (Date.now() - tk) / 1000;
const tZ = tj.size >= 3 && tj.size < tm ? " " + t("aboutLeft").replace("{t}", durationText((tm - tj.size) * tY / tj.size)) : "";
te.textContent = t("receivedText").replace("{k}", tj.size).replace("{n}", tm) + tZ;
if (tj.size === tm && !document.getElementById("receiveMeasure").checked)
tq();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
tc.hidden = false;
te.textContent = t("lookingForCodes");
td.srcObject = tg;
try {
await td.play();
}
catch { }
const t_ = () => {
if (!tn)
return;
if (td.readyState >= 2 && td.videoWidth) {
const t$ = Math.min(1, 640 / td.videoWidth);
th.width = Math.round(td.videoWidth * t$);
th.height = Math.round(td.videoHeight * t$);
ti.drawImage(td, 0, 0, th.width, th.height);
const ua = ti.getImageData(0, 0, th.width, th.height);
const ub = jsQR(ua.data, ua.width, ua.height);
if (ub && ub.binaryData)
tO(ub.binaryData);
}
setTimeout(t_, SCAN_INTERVAL_MS);
};
t_();
}
document.getElementById("sendDeviceBtn").addEventListener("click", openSendDevice);
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (uc) => {
if (uc.target.closest(".langRow"))
return;
if (uc.target.closest("a[download]"))
return;
if (uc.target.closest("a[href$='.html']"))
return;
if (uc.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const ud = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!ud)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(ud);
});
fileInput.addEventListener("change", async () => {
const ue = fileInput.files && fileInput.files[0];
if (!ue)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (ue.type === "application/pdf") {
if (ue.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(ue);
currentPdfName = ue.name;
previewPdfName.textContent = ue.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(ue)) {
await attachSound(ue);
return;
}
if (ue.type.startsWith("video/")) {
if (ue.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const uf = await fileToDataUrl(ue);
let ug = null;
try {
ug = await withTimeout(videoThumbnail(ue), 5000);
}
catch {
ug = null;
}
currentVideo = uf;
currentVideoThumb = ug;
previewVideo.src = videoSrc(uf);
if (ug)
previewVideo.poster = ug;
else {
previewVideo.removeAttribute("poster");
posterFor(uf).catch(() => videoPlaceholder()).then((uh) => { if (currentVideo === uf)
previewVideo.poster = uh; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(ue);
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
const ui = messageBox.value.trim();
if (!ui && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const uj = loadEntries();
if (editIndex !== null && !uj[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const uk = composerDraft();
const ul = Object.assign({ time: now(), text: ui, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const um = editIndex !== null ? uj[editIndex] : null;
let un = null;
if (editIndex !== null && uj[editIndex]) {
const uo = uj[editIndex];
const up = (uo.text || "") !== (ui || "") || (uo.photo || null) !== (currentPhoto || null) || (uo.video || null) !== (currentVideo || null) || (uo.pdf || null) !== (currentPdf || null) || (uo.audio || null) !== (currentAudio || null);
if (up) {
ul.edited = true;
uj[editIndex] = ul;
un = um;
}
}
else {
uj.push(ul);
}
if (uj.includes(ul) && !!ui && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
ul.ls = lsNameNow();
if (!saveEntries(uj, () => { restoreDraft(uk); renderList(); }))
return false;
if (uj.includes(ul) && (ul.ls || un))
keepTextFile(ul, un);
clearComposer();
renderList(uj);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(uq) {
editIndex = uq.editIndex;
messageBox.value = uq.text;
currentPhoto = uq.photo;
currentVideo = uq.video;
currentVideoThumb = uq.videoThumb;
currentPdf = uq.pdf;
currentPdfName = uq.pdfName;
currentAudio = uq.audio;
currentAudioMeta = uq.audioMeta;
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
openEditor(uq.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((ur) => {
for (const us of ur)
for (const ut of us)
lsNames.add(ut);
}).catch(() => { });
async function moveMediaToBlobs(uu) {
for (const uv of uu) {
if (typeof uv[1] !== "string" || !uv[1].startsWith("data:"))
continue;
uv[1] = dataUrlToBlob(uv[1]);
await LainDB.put(uv[0], uv[1]).catch(() => { });
}
let uw = [];
try {
uw = await LainDB.all("lm");
}
catch {
uw = [];
}
for (const [ux, uy] of uw) {
if (!uy || typeof uy.data !== "string" || !uy.data.startsWith("data:"))
continue;
await LainDB.put(ux, { mime: uy.mime, data: dataUrlToBlob(uy.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (uz) => {
if (uz) {
mediaOk = true;
await moveMediaToBlobs(uz);
for (const [uA, uB] of uz) {
if (uB instanceof Blob)
addMedia(uA, uB);
}
}
try {
await startPosts(uz);
}
catch {
postsBackend = "local";
}
renderList();
});
