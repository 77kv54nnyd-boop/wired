const APP_VERSION = "0.1.236";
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
be.addEventListener("click", () => openSendDevice(async () => (await postEntriesOf(bb, bc + 1)).files));
ba.appendChild(be);
}
const bf = document.createElement("div");
bf.className = "statRule";
const bg = document.createElement("div");
bg.className = "postToolsFooter";
bg.appendChild(ba);
bd.append(bf, bg);
return bd;
}
function safePdf(bh) {
if (typeof bh !== "string")
return "";
if (mediaInfo.has(bh))
return mimeOf(bh) === "application/pdf" ? bh : "";
return bh.startsWith("data:application/pdf;") ? bh : "";
}
const videoAddresses = new Map();
function videoSrc(bi) {
if (mediaInfo.has(bi))
return bi;
if (videoAddresses.has(bi))
return videoAddresses.get(bi);
const bj = atob(bi.slice(bi.indexOf(",") + 1));
const bk = new Uint8Array(bj.length);
for (let bl = 0; bl < bj.length; bl++)
bk[bl] = bj.charCodeAt(bl);
const bm = URL.createObjectURL(new Blob([bk], { type: bi.slice(5, bi.indexOf(";")) }));
videoAddresses.set(bi, bm);
return bm;
}
function withTimeout(bn, bo) {
return new Promise((bp, bq) => {
const br = setTimeout(() => bq(new Error("timeout")), bo);
bn.then((bs) => { clearTimeout(br); bp(bs); }, (bt) => { clearTimeout(br); bq(bt); });
});
}
function videoFrame(bu) {
return new Promise((bv, bw) => {
const bx = document.createElement("video");
bx.muted = true;
bx.playsInline = true;
bx.preload = "auto";
bx.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bx);
let by = null;
const bz = (bA, bB) => { clearTimeout(by); bx.remove(); bA(bB); };
by = setTimeout(() => bz(bw, new Error("timeout")), 8000);
let bC = false;
const bD = () => {
if (bC)
return;
bC = true;
bx.currentTime = 0.1;
};
bx.onloadedmetadata = bD;
bx.onloadeddata = bD;
bx.onseeked = () => {
try {
const bE = Math.min(1, 480 / Math.max(bx.videoWidth, bx.videoHeight, 1));
const bF = document.createElement("canvas");
bF.width = Math.max(1, Math.round(bx.videoWidth * bE));
bF.height = Math.max(1, Math.round(bx.videoHeight * bE));
bF.getContext("2d").drawImage(bx, 0, 0, bF.width, bF.height);
bz(bv, bF.toDataURL("image/jpeg", 0.8));
}
catch (bG) {
bz(bw, bG);
}
};
bx.onerror = () => bz(bw, new Error("no video"));
bx.src = bu;
});
}
function videoThumbnail(bH) {
const bI = URL.createObjectURL(bH);
return videoFrame(bI).finally(() => URL.revokeObjectURL(bI));
}
function blankPicture(bJ, bK) {
return new Promise((bL) => {
const bM = document.createElement("canvas");
bM.width = bJ;
bM.height = bK;
const bN = bM.getContext("2d");
bN.fillStyle = "#000000";
bN.fillRect(0, 0, bJ, bK);
const bO = Math.round(bK * 0.156), bP = Math.round(bK * 0.044);
const bQ = new Image();
bQ.onload = () => { bN.drawImage(bQ, bJ - bO - bP, bP, bO, bO); bL(bM.toDataURL("image/jpeg", 0.85)); };
bQ.onerror = () => bL(bM.toDataURL("image/jpeg", 0.85));
bQ.src = "icon-180.png";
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
function posterFor(bR) {
if (!posterCache.has(bR))
posterCache.set(bR, videoFrame(videoSrc(bR)));
return posterCache.get(bR);
}
function makePoster(bS) {
const bT = posterSource.get(bS);
if (!bT)
return;
posterFor(bT).catch(() => videoPlaceholder()).then((bU) => { bS.poster = bU; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((bV, bW) => {
bV.forEach((bX) => {
if (!bX.isIntersecting)
return;
bW.unobserve(bX.target);
makePoster(bX.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(bY, bZ) {
if (!bZ)
return;
posterSource.set(bY, bZ);
if (posterObserver)
posterObserver.observe(bY);
else
makePoster(bY);
}
const lainPdfCache = new Map();
async function renderFirstPage(b_) {
const b$ = await import("./lainpdf.mjs");
b$.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const ca = await bytesOf(b_);
const cb = await b$.getDocument({ data: ca }).promise;
const cc = await cb.getPage(1);
const ce = cc.getViewport({ scale: 1 });
const cf = cc.getViewport({ scale: 900 / ce.width });
const cg = document.createElement("canvas");
cg.width = Math.round(cf.width);
cg.height = Math.round(cf.height);
await cc.render({ canvasContext: cg.getContext("2d"), viewport: cf }).promise;
if (typeof cb.destroy === "function")
cb.destroy();
return cg.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(ch) {
const ci = safePdf(ch.pdf);
const cj = document.createElement("img");
cj.alt = t("firstPdfPage");
cj.className = "postImage";
if (lainPdfCache.has(ci)) {
cj.src = lainPdfCache.get(ci);
}
else {
renderFirstPage(ci).then((ck) => {
lainPdfCache.set(ci, ck);
cj.src = ck;
}).catch(() => {
cj.style.display = "none";
});
}
return cj;
}
function openPdfData(cl) {
try {
if (mediaInfo.has(cl)) {
if (!window.open(cl, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cm = Uint8Array.from(atob(cl.slice(cl.indexOf(",") + 1)), (cn) => cn.charCodeAt(0));
const co = URL.createObjectURL(new Blob([cm], { type: "application/pdf" }));
if (!window.open(co, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(co), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cp) {
const cq = safePdf(cp.pdf);
if (!cq)
return null;
const cr = document.createElement("a");
cr.href = "#";
cr.textContent = t("openPdf") + (cp.pdfName ? ": " + cp.pdfName : "");
cr.className = "postLink";
cr.addEventListener("click", (cs) => {
cs.preventDefault();
openPdfData(cq);
});
return cr;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function isSoundFile(ct) {
return ct.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(ct.name);
}
function bytesToDataUrl(cu, cv) {
let cw = "";
for (let cx = 0; cx < cu.length; cx += 0x8000)
cw += String.fromCharCode.apply(null, cu.subarray(cx, cx + 0x8000));
return "data:" + cv + ";base64," + btoa(cw);
}
function id3Text(cy) {
const cz = cy[0];
const cA = cz === 1 ? "utf-16" : cz === 2 ? "utf-16be" : cz === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cA).decode(cy.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cB) {
const cC = cB[0];
const cD = cB.indexOf(0, 1);
if (cD < 0)
return null;
let cE = cD + 2;
if (cC === 1 || cC === 2) {
while (cE + 1 < cB.length && (cB[cE] !== 0 || cB[cE + 1] !== 0))
cE += 2;
cE += 2;
}
else {
while (cE < cB.length && cB[cE] !== 0)
cE++;
cE += 1;
}
const cF = cB.subarray(cE);
const cG = cF[0] === 0xFF && cF[1] === 0xD8 ? "image/jpeg" : cF[0] === 0x89 && cF[1] === 0x50 ? "image/png" : "";
return cG ? { mime: cG, bytes: cF } : null;
}
function readId3(cH) {
const cI = new Uint8Array(cH);
const cJ = {};
if (cI.length < 10 || cI[0] !== 0x49 || cI[1] !== 0x44 || cI[2] !== 0x33)
return cJ;
const cK = cI[3];
if (cK !== 3 && cK !== 4)
return cJ;
const cL = (cM) => (cI[cM] << 21) | (cI[cM + 1] << 14) | (cI[cM + 2] << 7) | cI[cM + 3];
const cN = (cO) => ((cI[cO] << 24) >>> 0) + (cI[cO + 1] << 16) + (cI[cO + 2] << 8) + cI[cO + 3];
const cP = cK === 4 ? cL : cN;
const cQ = Math.min(cI.length, 10 + cL(6));
let cR = 10;
if (cI[5] & 0x40)
cR += cK === 4 ? cL(10) : 4 + cN(10);
while (cR + 10 <= cQ && cI[cR] !== 0) {
const cS = String.fromCharCode(cI[cR], cI[cR + 1], cI[cR + 2], cI[cR + 3]);
const cT = cP(cR + 4);
const cU = cI[cR + 9];
const cV = cK === 4 ? cU & 0x0C : cU & 0xC0;
const cW = cR + 10;
const cX = cI.subarray(cW, Math.min(cQ, cW + cT));
if (!cV && cX.length) {
if (cS === "TIT2")
cJ.title = id3Text(cX);
else if (cS === "TPE1")
cJ.artist = id3Text(cX);
else if (cS === "TALB")
cJ.album = id3Text(cX);
else if (cS === "TYER" || cS === "TDRC")
cJ.year = id3Text(cX).slice(0, 4);
else if (cS === "APIC" && !cJ.cover)
cJ.cover = id3Picture(cX);
}
cR = cW + cT;
}
return cJ;
}
function audioLength(cY) {
return new Promise((cZ) => {
const c_ = URL.createObjectURL(cY);
const c$ = new Audio();
const da = (dc) => { URL.revokeObjectURL(c_); cZ(dc); };
c$.preload = "metadata";
c$.onloadedmetadata = () => da(isFinite(c$.duration) ? c$.duration : 0);
c$.onerror = () => da(0);
setTimeout(() => da(0), 5000);
c$.src = c_;
});
}
function durationText(dd) {
if (!dd || !isFinite(dd))
return "";
return Math.floor(dd / 60) + ":" + String(Math.floor(dd % 60)).padStart(2, "0");
}
function audioFieldsOf(df, dg) {
if (!df || !dg)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: df, audioName: dg.name, audioTitle: dg.title, audioArtist: dg.artist, audioAlbum: dg.album, audioYear: dg.year, audioDuration: dg.duration, audioCover: dg.cover };
}
function showAudioPreview(dh) {
previewAudioName.textContent = dh ? [dh.title, dh.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dh ? "block" : "none";
previewAudioCover.hidden = !dh;
if (!dh) {
previewAudioCover.removeAttribute("src");
return;
}
if (dh.cover)
previewAudioCover.src = dh.cover;
else
audioPlaceholder().then((di) => { if (currentAudioMeta === dh)
previewAudioCover.src = di; });
}
async function attachSound(dj) {
if (dj.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dk = await dj.arrayBuffer();
const dl = readId3(dk);
const dm = dj.name.includes(".") ? dj.name.split(".").pop().toLowerCase() : "";
const dn = bytesToDataUrl(new Uint8Array(dk), AUDIO_MIME[dm] || dj.type || "audio/mpeg");
const dp = dl.cover ? await scaleTo(bytesToDataUrl(dl.cover.bytes, dl.cover.mime), 480).catch(() => null) : null;
const dq = await audioLength(dj);
currentAudio = dn;
currentAudioMeta = {
name: dj.name,
title: dl.title || dj.name.replace(/\.[^.]+$/, ""),
artist: dl.artist || "",
album: dl.album || "",
year: dl.year || "",
duration: dq,
cover: dp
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
function audioCardFor(dr) {
const ds = safeMedia(dr.audio, "audio");
if (!ds)
return null;
const du = document.createElement("div");
du.className = "audioCard";
const dv = document.createElement("div");
dv.className = "audioCover";
const dw = safeMedia(dr.audioCover, "image");
if (dw) {
const dz = document.createElement("img");
dz.alt = t("coverOf") + (dr.audioTitle || t("thisTrack"));
dz.src = dw;
dv.appendChild(dz);
}
else {
const dA = document.createElement("img");
dA.alt = t("coverOf") + (dr.audioTitle || t("thisTrack"));
audioPlaceholder().then((dB) => { dA.src = dB; });
dv.appendChild(dA);
}
const dC = document.createElement("button");
dC.type = "button";
dC.className = "send-btn audioPlay";
showAudioState(dC, false);
dC.addEventListener("click", (dD) => {
dD.stopPropagation();
toggleTrack(ds, dC);
});
dv.appendChild(dC);
const dE = document.createElement("div");
dE.className = "audioMeta";
const dF = [dr.audioArtist, dr.audioAlbum, dr.audioYear].filter(Boolean).join(", ");
[[dr.audioTitle || dr.audioName || t("music"), "audioTitle"], [dF, "audioArtist"], [durationText(dr.audioDuration), "audioInfo"]].forEach(([dG, dH]) => {
if (!dG)
return;
const dI = document.createElement("div");
dI.className = dH;
dI.textContent = dG;
dE.appendChild(dI);
});
du.append(dv, dE);
return du;
}
let currentTrack = null;
function showAudioState(dJ, dK) {
dJ.innerHTML = dK ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dJ.setAttribute("aria-label", dK ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dL, dM) {
if (!currentTrack || currentTrack.button !== dM) {
stopAudioTrack();
const dN = new Audio(videoSrc(dL));
dN.addEventListener("ended", () => showAudioState(dM, false));
currentTrack = { audio: dN, button: dM };
}
const dO = currentTrack.audio;
if (dO.paused) {
dO.play().then(() => showAudioState(dM, true)).catch(() => showAudioState(dM, false));
}
else {
dO.pause();
showAudioState(dM, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dP, dQ, dR) {
const dS = document.createElement("div");
dS.className = "swipeWrap";
const dT = document.createElement("button");
dT.className = "trash-btn";
dT.setAttribute("aria-label", t("deletePost"));
dT.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dT.addEventListener("click", (dU) => { dU.stopPropagation(); dQ(); });
dP.classList.add("swipeCard");
dS.appendChild(dT);
dS.appendChild(dP);
let dV = false, dW = 0, dX = 0, dY = 0, dZ = false, d_ = 0, d$ = false;
const ea = (eb, ec) => {
dP.style.transition = ec ? "transform 0.2s ease" : "none";
dP.style.transform = "translateX(" + eb + "px)";
d_ = eb;
};
dP.addEventListener("pointerdown", (ed) => {
dW = ed.clientX;
dX = ed.clientY;
dY = d_;
dZ = false;
d$ = true;
});
dP.addEventListener("pointermove", (ee) => {
if (!d$)
return;
const ef = ee.clientX - dW;
const eg = ee.clientY - dX;
if (!dZ) {
if (Math.abs(eg) > 8 && Math.abs(eg) >= Math.abs(ef)) {
d$ = false;
return;
}
if (Math.abs(ef) > 8) {
dZ = true;
dP.setPointerCapture(ee.pointerId);
}
}
if (dZ)
ea(Math.max(-SWIPE_REVEAL, Math.min(0, dY + ef)), false);
});
const eh = () => {
d$ = false;
if (!dZ)
return;
dV = d_ < -SWIPE_REVEAL / 2;
ea(dV ? -SWIPE_REVEAL : 0, true);
};
dP.addEventListener("pointerup", eh);
dP.addEventListener("pointercancel", eh);
dP.addEventListener("click", (ei) => {
if (dZ) {
ei.stopPropagation();
dZ = false;
return;
}
if (dV) {
ei.stopPropagation();
dV = false;
ea(0, true);
return;
}
if (ei.target.closest && ei.target.closest("video"))
return;
dR();
});
return dS;
}
function addInlineLainScript(ej, ek) {
const eo = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let ep = 0;
let eq;
while ((eq = eo.exec(ek))) {
const er = eq[0];
if (/^[@#]/.test(er) && /[\p{L}\p{N}_.&\/]/u.test(eq.index > 0 ? ek.charAt(eq.index - 1) : ""))
continue;
if (eq.index > ep)
ej.appendChild(document.createTextNode(ek.slice(ep, eq.index)));
let et;
if (er.startsWith("||")) {
et = document.createElement("span");
et.className = "spoiler";
et.textContent = er.slice(2, -2);
et.addEventListener("click", (eu) => {
eu.stopPropagation();
et.classList.toggle("revealed");
});
}
else if (er.startsWith("**")) {
et = document.createElement("strong");
et.textContent = er.slice(2, -2);
}
else if (er.startsWith("~~")) {
et = document.createElement("s");
et.textContent = er.slice(2, -2);
}
else if (er.startsWith("{{")) {
et = document.createElement("code");
et.textContent = er.slice(2, -2);
}
else if (er.startsWith("[")) {
const ew = er.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
et = document.createElement("a");
et.href = ew[2];
et.target = "_blank";
et.rel = "noopener noreferrer";
et.textContent = ew[1];
et.addEventListener("click", (ex) => ex.stopPropagation());
}
else if (er.startsWith("@") || er.startsWith("#")) {
et = document.createElement("a");
et.href = "#";
et.className = er.startsWith("@") ? "mention" : "hashtag";
et.textContent = er;
et.addEventListener("click", (ey) => {
ey.preventDefault();
ey.stopPropagation();
openTagPage(er[0], er.slice(1));
});
}
else {
et = document.createElement("em");
et.textContent = er.slice(1, -1);
}
ej.appendChild(et);
ep = eq.index + er.length;
}
if (ep < ek.length)
ej.appendChild(document.createTextNode(ek.slice(ep)));
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
let nextCapsuleAt = 0;
function capsuleOf(ez) {
const eA = CAPSULE_RE.exec(ez || "");
if (!eA)
return null;
const eB = +eA[2], eC = +eA[3];
const eD = new Date(+eA[1], eB - 1, eC, eA[4] ? +eA[4] : 0, eA[5] ? +eA[5] : 0);
if (eD.getMonth() !== eB - 1 || eD.getDate() !== eC)
return null;
return { opens: eD, hasTime: !!eA[4], body: ez.slice(eA[0].length) };
}
function capsuleLocked(eE) {
const eF = capsuleOf(eE);
return !!eF && (Date.now() < eF.opens.getTime() || isSealed(eE));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eG, eH) => {
const eI = indexedDB.open("wiredKeys", 1);
eI.onupgradeneeded = () => eI.result.createObjectStore("keys");
eI.onsuccess = () => eG(eI.result);
eI.onerror = () => eH(eI.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eJ = await openKeyDb();
const eK = await new Promise((eL, eM) => {
const eN = eJ.transaction("keys").objectStore("keys").get("capsule");
eN.onsuccess = () => eL(eN.result);
eN.onerror = () => eM(eN.error);
});
if (eK)
return eK;
const eO = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eP, eQ) => {
const eR = eJ.transaction("keys", "readwrite");
eR.objectStore("keys").put(eO, "capsule");
eR.oncomplete = () => eP();
eR.onerror = () => eQ(eR.error);
});
return eO;
})().catch((eS) => { capsuleKeyPromise = null; throw eS; });
}
return capsuleKeyPromise;
}
function bytesToB64(eT) {
let eU = "";
for (const eV of eT)
eU += String.fromCharCode(eV);
return btoa(eU);
}
function b64ToBytes(eW) {
return Uint8Array.from(atob(eW), (eX) => eX.charCodeAt(0));
}
function isSealed(eY) {
const eZ = CAPSULE_RE.exec(eY || "");
return !!eZ && eZ[0].endsWith("\n") && eY.slice(eZ[0].length).startsWith(SEAL_MARK);
}
async function sealText(e_) {
const e$ = CAPSULE_RE.exec(e_ || "");
if (!e$ || !e$[0].endsWith("\n") || isSealed(e_))
return e_;
const fa = e$[0].slice(0, -1);
const fb = await capsuleKey();
const fc = crypto.getRandomValues(new Uint8Array(12));
const fd = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fc, additionalData: new TextEncoder().encode(fa), tagLength: 128 }, fb, new TextEncoder().encode(e_.slice(e$[0].length))));
const fe = new Uint8Array(12 + fd.length);
fe.set(fc, 0);
fe.set(fd, 12);
return fa + "\n" + SEAL_MARK + bytesToB64(fe);
}
async function openText(ff) {
if (!isSealed(ff))
return ff;
const fg = CAPSULE_RE.exec(ff);
const fh = fg[0].slice(0, -1);
try {
const fi = await capsuleKey();
const fj = b64ToBytes(ff.slice(fg[0].length + SEAL_MARK.length));
const fk = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fj.subarray(0, 12), additionalData: new TextEncoder().encode(fh), tagLength: 128 }, fi, fj.subarray(12));
return fh + "\n" + new TextDecoder().decode(fk);
}
catch {
return ff;
}
}
async function openPosts(fl) {
return Promise.all(fl.map(async (fm) => (fm.text ? Object.assign({}, fm, { text: await openText(fm.text) }) : fm)));
}
async function sealPosts(fo) {
try {
return await Promise.all(fo.map(async (fp) => (fp.text && capsuleOf(fp.text) ? Object.assign({}, fp, { text: await sealText(fp.text) }) : fp)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fq) {
const fs = capsuleOf(fq);
return fs ? fs.body : (fq || "");
}
function tagsOf(ft, fu) {
const fv = fu === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...ft.matchAll(fv)].map((fw) => fw[1].toLowerCase());
}
function openTagPage(fx, fy) {
const fz = fy.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fA) => fA.remove());
const fB = loadEntries().filter((fC) => fC.text && !capsuleLocked(fC.text) && tagsOf(visibleText(fC.text), fx).includes(fz)).reverse();
const fD = document.createElement("div");
fD.className = "mentionPage";
const fE = document.createElement("div");
fE.className = "scriptFileTitle";
fE.textContent = fx + fy + " \u00B7 " + fB.length + (fB.length === 1 ? t("postOne") : t("postMany"));
fD.appendChild(fE);
if (fB.length === 0) {
const fF = document.createElement("div");
fF.className = "scriptsEmpty";
fF.textContent = t("noPostsWith").replace("{x}", fx + fy);
fD.appendChild(fF);
}
for (const fG of fB) {
const fH = document.createElement("div");
fH.className = "mentionPost";
const fI = document.createElement("div");
fI.className = "time";
fI.textContent = timeOnScreen(fG.time) + (fG.edited ? " \u00B7 " + t("editedMark") : "");
const fJ = document.createElement("div");
fJ.className = "text";
renderLainScript(fJ, visibleText(fG.text));
fH.append(fI, fJ);
fD.appendChild(fH);
}
openFullPanel(fD);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fK, fL, fM) {
const fN = document.createElement("span");
fN.className = fL;
fN.textContent = fM;
fK.appendChild(fN);
}
function highlightCode(fO, fP) {
CODE_TOKEN.lastIndex = 0;
let fQ;
while ((fQ = CODE_TOKEN.exec(fP)) !== null) {
const fR = fQ[0];
const fS = fP.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fR.startsWith("//") || fR.startsWith("/*")) {
addSpan(fO, "token comment", fR);
}
else if (fR[0] === '"' || fR[0] === "'") {
const fT = fR.split(/(\\.)/);
fT.forEach(fU => {
if (!fU)
return;
addSpan(fO, fU.startsWith("\\") ? "token regex" : "token string", fU);
});
}
else if (fR[0] === "#" || /^[ \t]+#/.test(fR)) {
const fV = fR.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fO, "token keyword", fV[1]);
fV[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fW => {
if (!fW)
return;
addSpan(fO, /^[<"]/.test(fW) ? "token string" : "", fW);
});
}
else if (/^\d/.test(fR)) {
addSpan(fO, "token number", fR);
}
else if (/^[A-Za-z_]/.test(fR)) {
if (CODE_KEYWORDS.has(fR))
addSpan(fO, "token keyword", fR);
else if (fS && fS[1] === "(")
addSpan(fO, "token function", fR);
else
fO.appendChild(document.createTextNode(fR));
}
else {
fO.appendChild(document.createTextNode(fR));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fX, fY) {
const fZ = document.createElement("div");
fZ.className = "md-codeBox";
const f_ = document.createElement("div");
f_.className = "md-codeHead";
const f$ = document.createElement("span");
f$.textContent = t("codeWord");
const ga = document.createElement("span");
ga.className = "md-codeTools";
const gb = document.createElement("button");
gb.type = "button";
gb.setAttribute("aria-label", t("copyCode"));
gb.innerHTML = CODE_ICON_COPY;
const gc = document.createElement("button");
gc.type = "button";
gc.setAttribute("aria-label", t("showCodeFull"));
gc.innerHTML = CODE_ICON_FULL;
ga.append(gb, gc);
f_.append(f$, ga);
fZ.append(f_, fX);
gb.addEventListener("click", async (gd) => {
gd.stopPropagation();
try {
await navigator.clipboard.writeText(fY.textContent);
f$.textContent = t("copied");
setTimeout(() => { f$.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gc.addEventListener("click", (ge) => {
ge.stopPropagation();
openCodeFull(fY);
});
return fZ;
}
function openCodeFull(gf) {
const gg = document.createElement("div");
gg.className = "md-codeBox";
const gh = document.createElement("div");
gh.className = "md-codeHead";
const gi = document.createElement("span");
gi.textContent = t("codeWord");
const gj = document.createElement("span");
gj.className = "md-codeTools";
const gk = document.createElement("button");
gk.type = "button";
gk.setAttribute("aria-label", t("copyCode"));
gk.innerHTML = CODE_ICON_COPY;
gk.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(gf.textContent);
gi.textContent = t("copied");
setTimeout(() => { gi.textContent = t("codeWord"); }, 1500);
}
catch { }
});
gj.appendChild(gk);
gh.append(gi, gj);
const gl = document.createElement("pre");
gl.className = "md-code language-arm codeFullText";
gl.appendChild(gf.cloneNode(true));
gg.append(gh, gl);
openFullPanel(gg);
}
function openFullPanel(gm) {
const gn = document.createElement("div");
gn.className = "codeFull";
const go = document.createElement("button");
go.type = "button";
go.className = "plus-btn";
go.setAttribute("aria-label", t("close"));
go.innerHTML = CODE_ICON_BACK;
gn.append(go, gm);
go.addEventListener("click", (gp) => { gp.stopPropagation(); gn.remove(); });
document.body.appendChild(gn);
}
function pngBlobOf(gq) {
return new Promise((gr, gs) => {
const gt = new Image();
gt.onload = () => {
const gu = document.createElement("canvas");
gu.width = gt.naturalWidth;
gu.height = gt.naturalHeight;
gu.getContext("2d").drawImage(gt, 0, 0);
gu.toBlob((gv) => (gv ? gr(gv) : gs(new Error("no image"))), "image/png");
};
gt.onerror = gs;
gt.src = gq;
});
}
async function shareVideo(gw) {
const gx = await (await fetch(gw)).blob();
const gy = new File([gx], "wired-video.mp4", { type: gx.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gy] })) {
await navigator.share({ files: [gy], title: "Wired video" });
}
}
async function shareOrDownload(gz) {
if (navigator.canShare && navigator.canShare({ files: [gz] })) {
try {
await navigator.share({ files: [gz], title: gz.name });
return;
}
catch (gA) {
if (gA && gA.name === "AbortError")
return;
}
}
const gB = URL.createObjectURL(gz);
const gC = document.createElement("a");
gC.href = gB;
gC.download = gz.name;
document.body.appendChild(gC);
gC.click();
gC.remove();
setTimeout(() => URL.revokeObjectURL(gB), 1000);
}
async function downloadTextFile(gD) {
try {
let gE = gD.ls || null;
let gF = gE ? await LainDB.get(gE, "scripts") : undefined;
if (typeof gF === "string") {
gF = await openText(gF);
if (isSealed(gF))
return;
}
else {
gE = lsNameNow();
gF = gD.text;
await LainDB.put(gE, await sealText(gF), "scripts");
const gG = loadEntries();
const gH = gG.findIndex((gI) => gI.time === gD.time && gI.text === gD.text && !gI.photo && !gI.video && !gI.pdf);
if (gH >= 0) {
gG[gH].ls = gE;
saveEntries(gG);
}
}
await shareOrDownload(new File([gF], gE, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gJ) {
const gK = safeMedia(gJ.photo, "image");
if (gK)
return { src: gK, name: "picture" + extOf(gK, ".jpg"), label: "picture" };
const gL = safeMedia(gJ.video, "video");
if (gL)
return { src: gL, name: "video" + extOf(gL, ".mp4"), label: "video" };
const gM = safePdf(gJ.pdf);
if (gM)
return { src: gM, name: gJ.pdfName || "document.pdf", label: "PDF" };
const gN = safeMedia(gJ.audio, "audio");
if (gN)
return { src: gN, name: gJ.audioName || "music" + extOf(gN, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gO, gP) {
const gQ = mediaInfo.has(gO) ? mediaInfo.get(gO).blob : dataUrlToBlob(gO);
return new File([gQ], gP, { type: mimeOf(gO) });
}
function sharePost(gR) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gS = {};
if (gR.text)
gS.text = gR.text;
const gT = postMediaFile(gR);
if (gT) {
let gU = null;
try {
gU = fileOfMedia(gT.src, gT.name);
}
catch {
gU = null;
}
if (gU && navigator.canShare && navigator.canShare({ files: [gU] }))
gS.files = [gU];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gS.text && !gS.files)
return;
try {
navigator.share(gS).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gV, gW) {
let gX;
try {
gX = fileOfMedia(gV, gW);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gX).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gY) {
const gZ = document.createDocumentFragment();
const g_ = safeMedia(gY.photo, "image");
const g$ = safeMedia(gY.video, "video");
const ha = safePdf(gY.pdf);
const hb = safeMedia(gY.audio, "audio");
const hc = document.createElement("div");
hc.className = "userPostHeader";
const hd = timeOnScreen(gY.time) + (gY.edited ? " \u00B7 " + t("editedMark") : "");
const he = document.createElement("span");
he.className = "time";
he.textContent = hd;
hc.appendChild(he);
if (gY.text || g_ || g$ || ha || hb) {
const hf = document.createElement("span");
hf.className = "md-codeTools";
const hg = document.createElement("button");
hg.type = "button";
hg.setAttribute("aria-label", gY.text ? t("copyPost") : g_ ? t("copyPicture") : g$ ? t("shareVideo") : hb ? t("shareMusic") : t("sharePdf"));
hg.innerHTML = CODE_ICON_COPY;
const hh = document.createElement("button");
hh.type = "button";
hh.setAttribute("aria-label", t("showPostFull"));
hh.innerHTML = CODE_ICON_FULL;
const hi = document.createElement("button");
hi.type = "button";
hi.setAttribute("aria-label", t("sharePost"));
hi.innerHTML = CODE_ICON_SHARE;
hi.addEventListener("click", (hj) => {
hj.stopPropagation();
sharePost(gY);
});
let hk = null;
const hl = postMediaFile(gY);
if (hl || gY.text) {
hk = document.createElement("button");
hk.type = "button";
hk.setAttribute("aria-label", hl ? t("downloadWord") + hl.label : t("downloadText"));
hk.innerHTML = CODE_ICON_DOWNLOAD;
hk.addEventListener("click", (hn) => {
hn.stopPropagation();
if (hl)
downloadMediaFile(hl.src, hl.name);
else
downloadTextFile(gY);
});
}
const ho = () => {
he.textContent = t("copied");
setTimeout(() => { he.textContent = hd; }, 1500);
};
hg.addEventListener("click", async (hp) => {
hp.stopPropagation();
try {
if (gY.text) {
await navigator.clipboard.writeText(gY.text);
ho();
}
else if (g_) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(g_) })]);
ho();
}
else if (g$) {
await shareVideo(videoSrc(g$));
}
else if (ha) {
const hq = await (await fetch(ha)).blob();
await shareOrDownload(new File([hq], gY.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (hb) {
const hr = await (await fetch(hb)).blob();
await shareOrDownload(new File([hr], gY.audioName || "sound.mp3", { type: hr.type || "audio/mpeg" }));
}
}
catch { }
});
hh.addEventListener("click", (hs) => {
hs.stopPropagation();
if (hb) {
const ht = document.createElement("div");
ht.className = "codeFullStack";
ht.appendChild(audioCardFor(gY));
if (gY.text) {
const hu = document.createElement("div");
hu.className = "text";
renderLainScript(hu, visibleText(gY.text));
ht.appendChild(hu);
}
openFullPanel(ht);
return;
}
if (g$ || g_) {
const hv = document.createElement("div");
hv.className = "codeFullStack";
if (g$) {
const hw = document.createElement("video");
hw.className = "codeFullMedia";
hw.controls = true;
hw.playsInline = true;
hw.src = videoSrc(g$);
hv.appendChild(hw);
}
else {
const hx = document.createElement("img");
hx.className = "codeFullMedia";
hx.alt = t("photoInPost");
hx.src = g_;
hv.appendChild(hx);
}
if (gY.text) {
const hy = document.createElement("div");
hy.className = "text";
renderLainScript(hy, visibleText(gY.text));
hv.appendChild(hy);
}
openFullPanel(hv);
}
else if (gY.text) {
const hz = document.createElement("div");
hz.className = "text";
renderLainScript(hz, visibleText(gY.text));
openFullPanel(hz);
}
else if (ha) {
openPdfData(ha);
}
});
const hA = mailHeaderButton(visibleText(gY.text));
const hB = blogHeaderButton(visibleText(gY.text));
hf.append(hi, hg, ...(hk ? [hk] : []), ...(hA ? [hA] : []), ...(hB ? [hB] : []), hh);
gZ.toolsRow = hf;
}
const hC = document.createElement("div");
hC.className = "statRule headRule";
gZ.append(hc, hC);
return gZ;
}
function renderLainScript(hD, hE) {
const hF = hE.split("\n");
for (let hG = 0; hG < hF.length; hG++) {
const hH = hF[hG];
if (hH.trim() === "{{") {
const hI = hF.findIndex((hJ, hK) => hK > hG && hJ.trim() === "}}");
if (hI > hG) {
const hL = document.createElement("pre");
hL.className = "md-code language-arm";
const hM = document.createElement("code");
highlightCode(hM, hF.slice(hG + 1, hI).join("\n"));
hL.appendChild(hM);
hD.appendChild(codeBox(hL, hM));
hG = hI;
continue;
}
}
if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(hH)) {
hD.appendChild(document.createElement("hr")).className = "md-rule";
continue;
}
const hN = document.createElement("div");
hN.className = "md-line";
let hO = hH;
let hP;
if ((hP = /^(#{1,4})\s+(.*)$/.exec(hH))) {
hN.classList.add("md-heading", "md-h" + hP[1].length);
hO = hP[2];
}
else if ((hP = /^((?:>\s?)+)(.*)$/.exec(hH))) {
const hQ = Math.min(4, (hP[1].match(/>/g) || []).length);
hN.classList.add("md-quote", "md-quote-" + hQ);
hO = hP[2];
}
else {
const hR = /^([ \t]*)(.*)$/.exec(hH);
const hS = Math.min(4, Math.floor(hR[1].replace(/\t/g, "  ").length / 2));
if (hS > 0)
hN.classList.add("md-indent-" + hS);
hO = hR[2];
if ((hP = /^[-*+]\s+(.*)$/.exec(hO))) {
hO = "\u2022 " + hP[1];
hN.classList.add("md-item");
}
}
addInlineLainScript(hN, hO);
hD.appendChild(hN);
}
}
function mailOf(hT) {
const hU = (hT || "").replace(/\r/g, "").split("\n");
const hV = /^\s*[-\u2014]{2,}\s*$/;
if (hU.length < 4 || !hV.test(hU[0]))
return null;
const hW = {};
let hX = 1;
for (; hX < hU.length && !hV.test(hU[hX]); hX++) {
const hY = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(hU[hX]);
if (!hY)
return null;
hW[hY[1].toLowerCase()] = hY[2];
}
if (hX >= hU.length)
return null;
const hZ = hW.to || "";
const h_ = hW.subject || "";
if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(hZ) || !h_)
return null;
const h$ = hU.slice(hX + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: hZ, subject: h_, body: h$ };
}
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(ia) {
return "mailto:" + encodeURIComponent(ia.to) + "?subject=" + encodeURIComponent(ia.subject) + "&body=" + encodeURIComponent(ia.body);
}
function mailHeaderButton(ib) {
const ic = mailOf(ib);
if (!ic || mailLinkOf(ic).length > MAIL_LIMIT)
return null;
const ie = document.createElement("button");
ie.type = "button";
ie.className = "mailHeaderBtn";
ie.setAttribute("aria-label", t("sendMail"));
ie.innerHTML = MAIL_ICON;
ie.addEventListener("click", (ig) => {
ig.stopPropagation();
window.location.href = mailLinkOf(ic);
});
return ie;
}
function mailWarningFor(ih) {
const ii = mailOf(ih);
if (!ii || mailLinkOf(ii).length <= MAIL_LIMIT)
return null;
const ij = document.createElement("div");
ij.className = "mailWarning";
ij.textContent = t("mailTooLong");
return ij;
}
function webOnlyOf(ik) {
return /^https:\/\/[^\s<>"']+$/.test(String(ik || "").trim());
}
function textEndingOf(il) {
return mailOf(il) ? ".lmail" : webOnlyOf(il) ? ".lweb" : blogOf(il) ? ".lblog" : ".ltext";
}
function blogOf(im) {
const io = (im || "").replace(/\r/g, "").split("\n");
const ip = /^\s*[-\u2014]{2,}\s*$/;
if (io.length < 5 || !ip.test(io[0]))
return null;
const iq = {};
let ir = 1;
for (; ir < io.length && !ip.test(io[ir]); ir++) {
const is = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(io[ir]);
if (!is)
return null;
iq[is[1].toLowerCase()] = is[2];
}
if (ir >= io.length)
return null;
const iu = iq.author || "";
const iw = iq.title || "";
const ix = iq.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(iu) || !iw || !/^\d{4}-\d{2}-\d{2}$/.test(ix))
return null;
const iy = io.slice(ir + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: iu, title: iw, date: ix, body: iy };
}
function blogHeadFor(iz) {
const iA = document.createElement("div");
iA.className = "blogHead";
const iB = document.createElement("div");
iB.className = "blogTitle";
iB.textContent = iz.title;
const iC = document.createElement("div");
iC.className = "blogMeta";
const iD = document.createElement("a");
iD.href = "#";
iD.className = "mention";
iD.textContent = iz.author;
iD.addEventListener("click", (iE) => {
iE.preventDefault();
iE.stopPropagation();
openTagPage("@", iz.author.slice(1));
});
const iF = document.createElement("span");
iF.textContent = " \u00B7 " + iz.date;
iC.append(iD, iF);
iA.append(iB, iC);
return iA;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(iG) {
if (!blogOf(iG))
return null;
const iH = document.createElement("button");
iH.type = "button";
iH.className = "blogHeaderBtn";
iH.setAttribute("aria-label", t("blogPost"));
iH.innerHTML = BLOG_ICON;
return iH;
}
function linkPreviewFor(iI) {
const iJ = /https:\/\/[^\s<>"']+/.exec(iI || "");
if (!iJ)
return null;
const iK = iJ[0].replace(/[.,;:!?)]+$/, "");
let iL = "";
try {
iL = new URL(iK).hostname;
}
catch (iM) {
return null;
}
if (!iL)
return null;
const iN = document.createElement("div");
iN.className = "linkPreview";
const iO = document.createElement("a");
iO.className = "linkPreviewPic";
iO.href = iK;
iO.target = "_blank";
iO.rel = "noopener noreferrer";
iO.setAttribute("aria-label", t("openLink"));
const iP = document.createElement("img");
iP.src = "link-default.png";
iP.alt = "";
iP.width = 1200;
iP.height = 630;
iP.loading = "lazy";
iO.appendChild(iP);
const iQ = document.createElement("a");
iQ.className = "linkPreviewDomain";
iQ.href = iK;
iQ.target = "_blank";
iQ.rel = "noopener noreferrer";
iQ.textContent = iL;
iN.append(iO, iQ);
return iN;
}
function renderList(iR) {
stopAudioTrack();
const iS = iR || loadEntries();
nextCapsuleAt = Math.min(...iS.map((iT) => { const iU = capsuleOf(iT.text); return iU && Date.now() < iU.opens.getTime() ? iU.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iS.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iV = document.createDocumentFragment();
iS.map((iW, iX) => ({ e: iW, i: iX })).forEach(({ e: iY, i: iZ }) => {
const i_ = document.createElement("div");
i_.className = "entry";
const i$ = capsuleOf(iY.text);
if (i$ && capsuleLocked(iY.text)) {
const ja = isSealed(iY.text);
i_.classList.add("locked");
i_.appendChild(userPostHeader({ time: iY.time, edited: iY.edited }));
const jb = document.createElement("div");
jb.className = "capsuleNote";
jb.textContent = ja && Date.now() >= i$.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(i$.opens);
i_.appendChild(jb);
iV.appendChild(makeSwipeable(i_, () => deleteEntry(iZ), () => { if (!ja)
editEntry(iZ); }));
return;
}
const jc = userPostHeader(Object.assign({}, iY, { text: visibleText(iY.text) }));
i_.appendChild(jc);
if (safeMedia(iY.photo, "image")) {
const jd = document.createElement("img");
jd.src = safeMedia(iY.photo, "image");
jd.alt = t("photoInPost");
jd.className = "postMedia";
i_.classList.add("hasMedia");
i_.appendChild(jd);
}
if (safeMedia(iY.video, "video")) {
const je = document.createElement("video");
je.src = videoSrc(safeMedia(iY.video, "video"));
je.controls = true;
je.preload = "metadata";
if (safeMedia(iY.videoThumb, "image"))
je.poster = safeMedia(iY.videoThumb, "image");
else
queuePoster(je, safeMedia(iY.video, "video"));
je.playsInline = true;
je.className = "postVideo postMedia";
i_.classList.add("hasMedia");
i_.appendChild(je);
}
const jf = pdfLinkFor(iY);
if (jf) {
i_.appendChild(pdfPreviewFor(iY));
i_.appendChild(jf);
}
const jg = audioCardFor(iY);
if (jg)
i_.appendChild(jg);
const jh = visibleText(iY.text);
if (!safeMedia(iY.photo, "image") && !safeMedia(iY.video, "video")) {
const ji = linkPreviewFor(jh);
if (ji)
i_.appendChild(ji);
}
if (jh) {
const jj = blogOf(jh);
if (jj)
i_.appendChild(blogHeadFor(jj));
const jk = document.createElement("div");
jk.className = "text";
renderLainScript(jk, jj ? jj.body : jh);
i_.appendChild(jk);
const jl = mailWarningFor(jh);
if (jl)
i_.appendChild(jl);
}
i_.appendChild(postToolsFooter(jc.toolsRow, iY, iZ));
if (iY.emojis && iY.emojis.length) {
const jm = document.createElement("div");
jm.className = "emojis";
jm.textContent = iY.emojis.join(" ");
i_.appendChild(jm);
}
iV.appendChild(makeSwipeable(i_, () => deleteEntry(iZ), () => editEntry(iZ)));
});
postList.appendChild(iV);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(jn) {
editArea.value = jn;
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
function editEntry(jo) {
const jp = loadEntries()[jo];
if (!jp)
return;
editIndex = jo;
const jq = [jp.text || "", ...(jp.emojis || [])].filter(Boolean).join(" ");
currentPhoto = jp.photo || null;
currentVideo = jp.video || null;
currentVideoThumb = safeMedia(jp.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(jp.pdf) || null;
currentPdfName = jp.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(jp.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: jp.audioName || "", title: jp.audioTitle || "", artist: jp.audioArtist || "", album: jp.audioAlbum || "", year: jp.audioYear || "", duration: jp.audioDuration || 0, cover: safeMedia(jp.audioCover, "image") || null } : null;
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
openEditor(jq);
}
function deleteEntry(jr) {
const js = loadEntries();
const jt = js[jr];
js.splice(jr, 1);
const ju = () => { if (jt && jt.ls)
LainDB.del(jt.ls, "scripts").catch(() => { }); };
saveEntries(js, () => renderList(), ju);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const jv = messageBox.scrollHeight;
const jw = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(jv, jw) + "px";
messageBox.style.overflowY = jv > jw ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jx = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jx;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jy) {
const jz = jy || new Date();
const jA = jz.toLocaleDateString("en-GB", { weekday: "short" });
const jB = jz.toLocaleDateString("en-GB", { month: "short" });
const jC = jz.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jA + " " + jz.getDate() + ". " + jB + " " + jz.getFullYear() + " @ " + jC;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jD) { return jD.charAt(0).toUpperCase() + jD.slice(1); }
function dateTextOnScreen(jE) {
if (isEnglish())
return now(jE);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jE);
}
function timeOnScreen(jF) {
const jG = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jF || "");
const jH = jG ? MONTHS_EN.indexOf(jG[2]) : -1;
if (!jG || jH < 0 || isEnglish())
return jF;
const jI = (+jG[4] % 12) + (jG[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jG[3], jH, +jG[1], jI, +jG[5]));
}
function monthOnScreen(jJ) {
if (isEnglish())
return MONTH_NAMES[jJ];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jJ, 1)));
}
function dayOnScreen(jK, jL, jM) {
if (isEnglish())
return jM + " " + MONTHS_EN[jL - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jK, jL - 1, jM));
}
function shrinkPhoto(jN) {
return new Promise((jO, jP) => {
const jQ = URL.createObjectURL(jN);
const jR = new Image();
jR.onload = () => {
const jS = 900;
const jT = Math.min(1, jS / Math.max(jR.width, jR.height));
const jU = document.createElement("canvas");
jU.width = Math.round(jR.width * jT);
jU.height = Math.round(jR.height * jT);
const jV = jU.getContext("2d");
jV.fillStyle = "#ffffff";
jV.fillRect(0, 0, jU.width, jU.height);
jV.drawImage(jR, 0, 0, jU.width, jU.height);
URL.revokeObjectURL(jQ);
jO(jU.toDataURL("image/jpeg", 0.8));
};
jR.onerror = () => { URL.revokeObjectURL(jQ); jP(); };
jR.src = jQ;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jW = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jW && !searchOnlyEdited)
return;
const jX = loadEntries().map((jY, jZ) => ({ e: jY, i: jZ })).filter(({ e: j_ }) => {
if (searchOnlyEdited && !j_.edited)
return false;
if (capsuleLocked(j_.text))
return false;
if (!jW)
return true;
const j$ = j_.pdf ? " open pdf " + (j_.pdfName || "") : "";
const ka = j_.audio ? " " + [j_.audioTitle, j_.audioArtist, j_.audioAlbum].filter(Boolean).join(" ") : "";
const kb = ((j_.time || "") + " " + visibleText(j_.text) + " " + (j_.emojis || []).join(" ") + j$ + ka).toLowerCase();
return kb.includes(jW);
});
if (jX.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jX.forEach(({ e: kc, i: kd }) => {
const ke = document.createElement("div");
ke.className = "entry";
const kf = userPostHeader(Object.assign({}, kc, { text: visibleText(kc.text) }));
ke.appendChild(kf);
if (safeMedia(kc.photo, "image")) {
const kg = document.createElement("img");
kg.src = safeMedia(kc.photo, "image");
kg.alt = t("photoInPost");
kg.className = "postMedia";
ke.classList.add("hasMedia");
ke.appendChild(kg);
}
if (safeMedia(kc.video, "video")) {
const kh = document.createElement("video");
kh.src = videoSrc(safeMedia(kc.video, "video"));
kh.controls = true;
kh.preload = "metadata";
if (safeMedia(kc.videoThumb, "image"))
kh.poster = safeMedia(kc.videoThumb, "image");
else
queuePoster(kh, safeMedia(kc.video, "video"));
kh.playsInline = true;
kh.className = "postVideo postMedia";
ke.classList.add("hasMedia");
ke.appendChild(kh);
}
const ki = pdfLinkFor(kc);
if (ki) {
ke.appendChild(pdfPreviewFor(kc));
ke.appendChild(ki);
}
const kj = audioCardFor(kc);
if (kj)
ke.appendChild(kj);
const kk = visibleText(kc.text);
if (!safeMedia(kc.photo, "image") && !safeMedia(kc.video, "video")) {
const kl = linkPreviewFor(kk);
if (kl)
ke.appendChild(kl);
}
if (kk) {
const km = blogOf(kk);
if (km)
ke.appendChild(blogHeadFor(km));
const kn = document.createElement("div");
kn.className = "text";
renderLainScript(kn, km ? km.body : kk);
ke.appendChild(kn);
const ko = mailWarningFor(kk);
if (ko)
ke.appendChild(ko);
}
ke.appendChild(postToolsFooter(kf.toolsRow, kc, kd));
if (kc.emojis && kc.emojis.length) {
const kp = document.createElement("div");
kp.className = "emojis";
kp.textContent = kc.emojis.join(" ");
ke.appendChild(kp);
}
searchList.appendChild(makeSwipeable(ke, () => { deleteEntry(kd); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(kd); }));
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
const kq = localStorage.getItem(THEME_KEY);
return kq && Object.prototype.hasOwnProperty.call(THEME_LOOK, kq) ? kq : null;
}
catch {
return null;
}
}
function currentMode() {
const kr = document.documentElement.getAttribute("data-theme");
if (kr)
return kr;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(ks) {
const kt = document.documentElement;
if (ks)
kt.setAttribute("data-theme", THEME_LOOK[ks]);
else
kt.removeAttribute("data-theme");
try {
if (ks)
localStorage.setItem(THEME_KEY, ks);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const ku = currentMode();
themeBtn.innerHTML = ku === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", ku === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = ku === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (kv) { }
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
navBtn.addEventListener("click", (kw) => {
kw.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(kx) {
return kx.slice(4, 8) + kx.slice(2, 4) + kx.slice(0, 2) + kx.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(ky, kz) {
const kA = (kB, kC) => kC.every((kD, kE) => ky[kB + kE] === kD);
const kF = (kG, kH) => [...kH].every((kI, kJ) => ky[kG + kJ] === kI.charCodeAt(0));
if (kz === "image/jpeg")
return kA(0, [0xff, 0xd8, 0xff]);
if (kz === "image/png")
return kA(0, [0x89, 0x50, 0x4e, 0x47]);
if (kz === "image/gif")
return kF(0, "GIF8");
if (kz === "image/webp")
return kF(0, "RIFF") && kF(8, "WEBP");
if (kz === "image/heic")
return kF(4, "ftyp");
if (kz === "application/pdf")
return kF(0, "%PDF");
if (kz === "video/webm")
return kA(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kz.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kK) => kF(4, kK));
return false;
}
function mediaEndingOf(kL) {
if (kL === "application/pdf")
return ".lpdf";
if (kL.startsWith("image/"))
return ".lpic";
if (kL.startsWith("video/"))
return ".lvideo";
if (kL.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kM) {
const kN = kM.name.includes(".") ? kM.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kN))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kN))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kO = MEDIA_MIME[kN];
if (!kO)
return null;
const kP = kO === "application/pdf" ? MAX_PDF_BYTES : kO.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kO), mime: kO, max: kP, text: false };
}
async function renameLsFiles(kQ) {
let kR = false;
const kS = new Map();
for (const kT of kQ) {
if (typeof kT.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kT.ls))
continue;
const kU = kT.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kT.text);
if (kU === kT.ls)
continue;
kS.set(kT.ls, kU);
kT.ls = kU;
kR = true;
}
const kV = [];
for (const kW of ["scripts", "LainArchive"]) {
const kX = (await LainDB.keys(kW)).filter((kY) => /\.(ls|lt|lc)$/.test(kY) || (kW === "scripts" && kS.has(kY)));
for (const kZ of kX) {
const k_ = (kW === "scripts" && kS.get(kZ)) || kZ.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const k$ = await LainDB.get(kZ, kW);
if (k$ === undefined)
continue;
await LainDB.put(k_, k$, kW);
kV.push([kZ, kW]);
kR = true;
}
}
if (kR)
await LainDB.put(POSTS_KEY, kQ, "posts");
for (const [la, lb] of kV)
await LainDB.del(la, lb).catch(() => { });
}
async function renameMediaFiles() {
const lc = await LainDB.all("lm");
for (const [ld, le] of lc) {
if (!ld.endsWith(".lm"))
continue;
const lf = mediaEndingOf(String((le && le.mime) || ""));
if (!lf)
continue;
const lg = ld.slice(0, -3) + lf;
await LainDB.put(lg, le, "lm");
await LainDB.del(ld, "lm");
lsNames.add(lg);
}
}
function makeZip(lh) {
const lj = new TextEncoder();
const lk = new Uint32Array(256);
for (let ll = 0; ll < 256; ll++) {
let ln = ll;
for (let lo = 0; lo < 8; lo++)
ln = ln & 1 ? 0xEDB88320 ^ (ln >>> 1) : ln >>> 1;
lk[ll] = ln >>> 0;
}
const lp = (lq) => {
let lr = 0xFFFFFFFF;
for (let lt = 0; lt < lq.length; lt++)
lr = lk[(lr ^ lq[lt]) & 0xFF] ^ (lr >>> 8);
return (lr ^ 0xFFFFFFFF) >>> 0;
};
const lu = new Date();
const lv = (lu.getHours() << 11) | (lu.getMinutes() << 5) | (lu.getSeconds() >> 1);
const lw = ((lu.getFullYear() - 1980) << 9) | ((lu.getMonth() + 1) << 5) | lu.getDate();
const lx = [];
const ly = [];
let lz = 0;
for (const lA of lh) {
const lB = lj.encode(lA.name);
const lC = lp(lA.data);
const lD = lA.data.length;
const lE = new DataView(new ArrayBuffer(30));
lE.setUint32(0, 0x04034b50, true);
lE.setUint16(4, 20, true);
lE.setUint16(6, 0x0800, true);
lE.setUint16(8, 0, true);
lE.setUint16(10, lv, true);
lE.setUint16(12, lw, true);
lE.setUint32(14, lC, true);
lE.setUint32(18, lD, true);
lE.setUint32(22, lD, true);
lE.setUint16(26, lB.length, true);
lE.setUint16(28, 0, true);
lx.push(new Uint8Array(lE.buffer), lB, lA.data);
const lF = new DataView(new ArrayBuffer(46));
lF.setUint32(0, 0x02014b50, true);
lF.setUint16(4, 20, true);
lF.setUint16(6, 20, true);
lF.setUint16(8, 0x0800, true);
lF.setUint16(10, 0, true);
lF.setUint16(12, lv, true);
lF.setUint16(14, lw, true);
lF.setUint32(16, lC, true);
lF.setUint32(20, lD, true);
lF.setUint32(24, lD, true);
lF.setUint16(28, lB.length, true);
lF.setUint16(30, 0, true);
lF.setUint16(32, 0, true);
lF.setUint16(34, 0, true);
lF.setUint16(36, 0, true);
lF.setUint32(38, 0, true);
lF.setUint32(42, lz, true);
ly.push(new Uint8Array(lF.buffer), lB);
lz += 30 + lB.length + lD;
}
const lG = ly.reduce((lH, lI) => lH + lI.length, 0);
const lJ = new DataView(new ArrayBuffer(22));
lJ.setUint32(0, 0x06054b50, true);
lJ.setUint16(8, lh.length, true);
lJ.setUint16(10, lh.length, true);
lJ.setUint32(12, lG, true);
lJ.setUint32(16, lz, true);
return new Blob([...lx, ...ly, new Uint8Array(lJ.buffer)], { type: "application/zip" });
}
async function bytesOf(lK) {
if (lK instanceof Blob)
return new Uint8Array(await lK.arrayBuffer());
return new Uint8Array(await (await fetch(lK)).arrayBuffer());
}
function extOf(lL, lM) {
const lN = mimeOf(lL);
if (!lN)
return lM;
const lO = lN.split("/")[1] || "bin";
return "." + lO.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lP, lQ) {
const lR = [];
let lS = 0;
const lT = new TextEncoder();
const lU = "post_" + String(lQ).padStart(4, "0");
if (lP.text)
lR.push(["posts/" + (lP.ls || lU + ".ltext"), lT.encode(await sealText(lP.text))]);
if (lP.photo && !safeMedia(lP.photo, "image"))
lS += 1;
else if (lP.photo)
lR.push(["posts/" + lU + "_picture" + extOf(lP.photo, ".jpg"), await bytesOf(lP.photo)]);
if (lP.video && !safeMedia(lP.video, "video"))
lS += 1;
else if (lP.video)
lR.push(["posts/" + lU + "_video" + extOf(lP.video, ".mp4"), await bytesOf(lP.video)]);
if (lP.audio && !safeMedia(lP.audio, "audio"))
lS += 1;
else if (lP.audio)
lR.push(["posts/" + lU + "_sound" + extOf(lP.audio, ".mp3"), await bytesOf(lP.audio)]);
if (lP.pdf && !safePdf(lP.pdf))
lS += 1;
else if (lP.pdf)
lR.push(["posts/" + lU + "_pdf.pdf", await bytesOf(lP.pdf)]);
return { files: lR, missing: lS };
}
async function backupFiles() {
const lV = [];
const lW = new TextEncoder();
const lX = loadEntries();
const lY = new Set(lX.map((lZ) => lZ.ls).filter(Boolean));
let l_ = 0;
let l$ = 0;
for (const ma of lX) {
l$ += 1;
const mb = await postEntriesOf(ma, l$);
lV.push(...mb.files);
l_ += mb.missing;
}
for (const mc of ["scripts", "LainArchive", "lm"]) {
let md = [];
try {
md = await LainDB.all(mc);
}
catch {
md = [];
}
for (const [me, mf] of md) {
if (mc === "scripts" && lY.has(me))
continue;
if (mc === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(me))
continue;
const mg = typeof mf === "string" ? lW.encode(mf) : await bytesOf(mf.data);
lV.push(["ScriptFiles/" + mc + "/" + me, mg]);
}
}
return { files: lV, missing: l_ };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(mh) {
if (mh.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(mh.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(mi, mj, mk, ml) {
const mm = await crypto.subtle.importKey("raw", new TextEncoder().encode(mi), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: mj, iterations: mk, hash: "SHA-256" }, mm, { name: "AES-GCM", length: 256 }, false, [ml]);
}
async function encryptBackup(mn, mo) {
const mp = new Uint8Array(BACKUP_HEADER);
mp.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(mp.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(mp.subarray(12, 28));
crypto.getRandomValues(mp.subarray(28, 40));
const mq = await deriveBackupKey(mo, mp.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const mr = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: mp.subarray(28, 40), additionalData: mp, tagLength: 128 }, mq, mn));
const mt = new Uint8Array(BACKUP_HEADER + mr.length);
mt.set(mp, 0);
mt.set(mr, BACKUP_HEADER);
return mt;
}
async function decryptBackup(mu, mv) {
if (!isEncryptedBackup(mu))
throw new Error(t("notEncryptedBackup"));
const mw = new DataView(mu.buffer, mu.byteOffset, mu.byteLength);
const mx = mw.getUint32(8, false);
if (mx < BACKUP_MIN_ITERATIONS || mx > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const my = mu.subarray(0, BACKUP_HEADER);
const mz = await deriveBackupKey(mv, mu.subarray(12, 28), mx, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: mu.subarray(28, 40), additionalData: my, tagLength: 128 }, mz, mu.subarray(BACKUP_HEADER)));
}
catch {
const mA = new Error(t("wrongPassword"));
mA.wrongPassword = true;
throw mA;
}
}
function askDialog(mB) {
const mC = document.getElementById("dialogWrap");
const mD = document.getElementById("dialogCheck");
const mE = document.getElementById("dialogCheckRow");
const mF = document.getElementById("dialogPass");
const mG = document.getElementById("dialogPass2");
const mH = document.getElementById("dialogPassWrap");
const mI = document.getElementById("dialogPass2Wrap");
const mJ = [[document.getElementById("dialogEye"), mF], [document.getElementById("dialogEye2"), mG]];
const mK = document.getElementById("dialogNote");
const mL = document.getElementById("dialogError");
const mM = document.getElementById("dialogOk");
const mN = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = mB.title;
document.getElementById("dialogText").textContent = mB.text;
document.getElementById("dialogCheckLabel").textContent = mB.checkLabel || "";
mE.hidden = !mB.checkLabel;
mD.checked = !!mB.checkDefault;
mM.textContent = mB.okLabel;
mN.textContent = t("cancel");
const mO = () => (mB.checkLabel ? mD.checked : true);
const mP = () => {
const mQ = mO();
mF.disabled = !mQ;
mG.disabled = !mQ;
mH.hidden = !mQ;
mI.hidden = !mQ || !mB.passTwice;
if (!mQ) {
mF.value = "";
mG.value = "";
}
mK.textContent = mB.checkLabel ? (mQ ? mB.noteOn : mB.noteOff) : "";
mL.textContent = "";
};
const mR = () => mJ.forEach(([mS, mT]) => { mT.type = "password"; mS.setAttribute("aria-pressed", "false"); mS.setAttribute("aria-label", mS === mJ[0][0] ? t("showPassword") : t("showRepeated")); });
mR();
mP();
mL.textContent = mB.error || "";
return new Promise((mU) => {
const mV = () => mP();
const mW = (mX) => {
const [mY, mZ] = mJ.find(([m_]) => m_ === mX.currentTarget);
const m$ = mZ.type === "password";
mZ.type = m$ ? "text" : "password";
mY.setAttribute("aria-pressed", m$ ? "true" : "false");
mY.setAttribute("aria-label", (mY === mJ[0][0] ? t(m$ ? "hidePassword" : "showPassword") : t(m$ ? "hideRepeated" : "showRepeated")));
};
const na = () => {
if (!mO())
return ne({ password: "", encrypt: false });
if (mF.value.length < mB.minLength) {
mL.textContent = mB.tooShort;
return;
}
if (mB.passTwice && mF.value !== mG.value) {
mL.textContent = t("passwordsDoNotMatch");
return;
}
ne({ password: mF.value, encrypt: true });
};
const nb = () => ne(null);
const nc = (nd) => {
if (nd.key === "Escape")
nb();
else if (nd.key === "Enter" && nd.target.tagName === "INPUT")
na();
};
const ne = (nf) => {
mC.hidden = true;
mJ.forEach(([ng]) => ng.removeEventListener("click", mW));
mD.removeEventListener("change", mV);
mM.removeEventListener("click", na);
mN.removeEventListener("click", nb);
mC.removeEventListener("keydown", nc);
mF.value = "";
mG.value = "";
mR();
mU(nf);
};
mJ.forEach(([nh]) => nh.addEventListener("click", mW));
mD.addEventListener("change", mV);
mM.addEventListener("click", na);
mN.addEventListener("click", nb);
mC.addEventListener("keydown", nc);
mC.hidden = false;
(mO() && !mH.hidden ? mF : mM).focus();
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
const ni = await askDialog(BACKUP_DIALOG);
if (!ni)
return;
try {
const { files: nj, missing: nk } = await backupFiles();
if (nj.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (nk)
alert(t(nk === 1 ? "missingOne" : "missingMany").replace("{n}", nk));
const nm = new Date();
const nn = (no) => String(no).padStart(2, "0");
const np = nn(nm.getDate()) + nn(nm.getMonth() + 1) + nm.getFullYear() + nn(nm.getHours()) + nn(nm.getMinutes()) + nn(nm.getSeconds());
const nq = makeZip(nj.map(([nr, ns]) => ({ name: nr, data: ns })));
let nt;
if (ni.encrypt) {
const nu = await encryptBackup(new Uint8Array(await nq.arrayBuffer()), ni.password);
nt = new File([nu], "lainBackup_" + np + ".enc", { type: "application/octet-stream" });
}
else {
nt = new File([nq], "lainBackup_" + np + ".zip", { type: "application/zip" });
}
await shareOrDownload(nt);
}
catch (nv) {
alert(t("backupFailed") + (nv && nv.message ? nv.message : nv));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(nw) {
const nx = new DataView(nw.buffer, nw.byteOffset, nw.byteLength);
const ny = 1024 * 1024 * 1024;
let nz = ny;
let nA = -1;
for (let nB = nw.length - 22; nB >= Math.max(0, nw.length - 22 - 65557); nB--) {
if (nx.getUint32(nB, true) === 0x06054b50) {
nA = nB;
break;
}
}
if (nA < 0)
throw new Error(t("notBackupZip"));
const nC = nx.getUint16(nA + 10, true);
let nD = nx.getUint32(nA + 16, true);
const nE = new TextDecoder();
const nF = new Map();
const nG = (nH, nI) => { if (nH < 0 || nH + nI > nw.length)
throw new Error(t("zipDamaged")); };
for (let nJ = 0; nJ < nC; nJ++) {
nG(nD, 46);
if (nx.getUint32(nD, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nK = nx.getUint16(nD + 10, true);
const nL = nx.getUint32(nD + 20, true);
const nM = nx.getUint32(nD + 24, true);
if (nM > nz)
throw new Error(t("backupTooLarge"));
const nN = nx.getUint16(nD + 28, true);
const nO = nx.getUint16(nD + 30, true);
const nP = nx.getUint16(nD + 32, true);
const nQ = nx.getUint32(nD + 42, true);
nG(nD + 46, nN);
const nR = nE.decode(nw.subarray(nD + 46, nD + 46 + nN));
nD += 46 + nN + nO + nP;
nG(nQ, 30);
if (nx.getUint32(nQ, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nS = nQ + 30 + nx.getUint16(nQ + 26, true) + nx.getUint16(nQ + 28, true);
nG(nS, nL);
const nT = nw.subarray(nS, nS + nL);
if (nK === 0) {
nz -= nT.length;
nF.set(nR, nT);
}
else if (nK === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nU = new Blob([nT]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nV = [];
let nW = 0;
for (;;) {
const { done: nX, value: nY } = await nU.read();
if (nX)
break;
nW += nY.length;
if (nW > nM || nW > nz)
throw new Error(t("zipDamagedLarge"));
nV.push(nY);
}
nz -= nW;
const nZ = new Uint8Array(nW);
let n_ = 0;
for (const n$ of nV) {
nZ.set(n$, n_);
n_ += n$.length;
}
nF.set(nR, nZ);
}
else
throw new Error(t("compressionUnsupported"));
}
return nF;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(oa) {
const ob = oa.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((oc) => signatureMatches(ob, oc)) || null;
}
function backupMime(od) {
const oe = od.slice(od.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[oe] || "application/octet-stream";
}
function bytesToDataUrl(of, og) {
return new Promise((oh, oi) => {
const oj = new FileReader();
oj.onload = () => oh(oj.result);
oj.onerror = () => oi(oj.error);
oj.readAsDataURL(new Blob([of], { type: og }));
});
}
async function restoreBackup(ol) {
try {
let om = new Uint8Array(await ol.arrayBuffer());
if (isEncryptedBackup(om)) {
const oo = new DataView(om.buffer, om.byteOffset, om.byteLength).getUint32(8, false);
if (oo < BACKUP_MIN_ITERATIONS || oo > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let op = "";
for (;;) {
const oq = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: op });
if (!oq)
return;
try {
om = await decryptBackup(om, oq.password);
break;
}
catch (or) {
if (!or.wrongPassword)
throw or;
op = or.message;
}
}
}
const os = await readZip(om);
const ot = loadEntries();
const ou = new Set(ot.map((ov) => ov.ls).filter(Boolean));
const ow = new TextDecoder();
const ox = [];
const oy = [];
const oz = new Map();
const oA = [];
let oB = 0;
const oC = (oD) => {
if (!oz.has(oD))
oz.set(oD, { id: oD, text: "", media: {} });
return oz.get(oD);
};
for (const [oE, oF] of os) {
let oG;
if (oE.includes("..") || oE.startsWith("/")) {
oB += 1;
continue;
}
if ((oG = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(oE))) {
const oH = oG[1], oI = oG[2];
const oJ = new Date(+oH.slice(4), +oH.slice(2, 4) - 1, +oH.slice(0, 2), +oI.slice(0, 2), +oI.slice(2, 4), +oI.slice(4, 6));
const oK = ow.decode(oF);
const oL = await openText(oK);
const oM = oE.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(oL);
if (ou.has(oM))
continue;
ox.push([oM, oK]);
oy.push({ time: now(oJ), text: oL, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: oM });
}
else if ((oG = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(oE))) {
oC(oG[1]).text = ow.decode(oF);
}
else if ((oG = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(oE))) {
oC(oG[1]).media[oG[2]] = { bytes: oF, name: oE.slice(oE.lastIndexOf("/") + 1) };
}
else if ((oG = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(oE))) {
oA.push([oG[2], oG[1], oF]);
}
else {
oB += 1;
}
}
const oN = [];
for (const oO of [...oz.keys()].sort()) {
const oP = oz.get(oO);
const oQ = { time: now(), text: await openText(oP.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oR = oP.media;
if (oR.picture)
oQ.photo = await bytesToDataUrl(oR.picture.bytes, backupMime(oR.picture.name));
if (oR.video)
oQ.video = await bytesToDataUrl(oR.video.bytes, backupMime(oR.video.name));
if (oR.sound) {
oQ.audio = await bytesToDataUrl(oR.sound.bytes, backupMime(oR.sound.name));
oQ.audioName = oR.sound.name;
}
if (oR.pdf) {
oQ.pdf = await bytesToDataUrl(oR.pdf.bytes, "application/pdf");
oQ.pdfName = "PDF from backup";
}
oN.push(oQ);
}
let oS = 0;
for (const [oT, oU] of ox) {
await LainDB.put(oT, oU, "scripts");
oS += 1;
}
for (const [oV, oW, oX] of oA) {
let oY = oV;
if (oW !== "lm")
oY = oV.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oW === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oV))
continue;
const oZ = sniffMime(oX) || backupMime(oV);
const o_ = mediaEndingOf(oZ);
if (!o_)
continue;
oY = oV.slice(0, oV.lastIndexOf(".")) + o_;
}
const o$ = await LainDB.get(oY, oW).catch(() => undefined);
if (o$ !== undefined)
continue;
if (oW === "lm") {
const pa = sniffMime(oX) || backupMime(oV);
await LainDB.put(oY, { mime: pa, data: new Blob([oX], { type: pa }) }, "lm");
}
else
await LainDB.put(oY, ow.decode(oX), oW);
oS += 1;
}
const pb = [...oy, ...oN];
if (pb.length > 0) {
if (!saveEntries(ot.concat(pb), () => renderList()))
return;
renderList();
}
const pc = [];
pc.push(t(pb.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", pb.length));
pc.push(t(oS === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oS));
if (oB)
pc.push(t(oB === 1 ? "skippedOne" : "skippedMany").replace("{n}", oB));
alert(pc.join(", ") + ".");
}
catch (pd) {
alert(t("restoreFailed") + (pd && pd.message ? pd.message : pd));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const pe = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (pe)
restoreBackup(pe);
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
function mediaValue(pf, pg) {
return { mime: mimeOf(pf) || pg, data: pf };
}
const lmAddresses = new Map();
function lmAddress(ph, pi) {
if (!lmAddresses.has(ph)) {
const pj = URL.createObjectURL(pi);
lmAddresses.set(ph, pj);
mediaInfo.set(pj, { key: ph, mime: pi.type, blob: pi });
}
return lmAddresses.get(ph);
}
function codeBlocksOf(pk) {
const pl = String(pk || "").split("\n");
const pm = [];
for (let pn = 0; pn < pl.length; pn++) {
if (pl[pn].trim() !== "{{")
continue;
const po = pl.findIndex((pp, pq) => pq > pn && pp.trim() === "}}");
if (po > pn) {
pm.push(pl.slice(pn + 1, po).join("\n"));
pn = po;
}
}
return pm;
}
async function backupEntryOf(pr, ps, pu) {
const pv = SCRIPT_GROUPS[pr];
const pw = new TextEncoder();
if (ps.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + ps, pw.encode(await sealText(String(pu)))];
if (/^(Picture|Video|PDF|Music) in post /.test(ps))
return ["ScriptFiles/lm/" + ps, await bytesOf(pu.data)];
const py = await LainDB.get(ps, pv.store).catch(() => undefined);
if (py === undefined || py === null)
return null;
if (typeof py === "string") {
const pz = pv.store === "scripts" && loadEntries().some((pA) => pA.ls === ps);
return [(pz ? "posts/" : "ScriptFiles/" + pv.store + "/") + ps, pw.encode(py)];
}
return ["ScriptFiles/" + pv.store + "/" + ps, await bytesOf(py.data)];
}
async function groupRows(pB) {
const pC = SCRIPT_GROUPS[pB];
let pD = [];
try {
pD = await LainDB.all(pC.store);
}
catch {
pD = [];
}
if (pC.ending)
pD = pD.filter(([pE]) => pE.endsWith(pC.ending));
const pF = new Set(loadEntries().filter((pG) => pG.ls && capsuleLocked(pG.text)).map((pH) => pH.ls));
pD = pD.filter(([pI]) => !pF.has(pI));
pD = await Promise.all(pD.map(async ([pJ, pK]) => [pJ, typeof pK === "string" ? await openText(pK) : pK]));
pD = pD.map(([pL, pM]) => [pL, pM && pM.data instanceof Blob ? { mime: pM.mime, data: lmAddress(pL, pM.data) } : pM]);
pD.sort((pN, pO) => (lsSortKey(pN[0]) < lsSortKey(pO[0]) ? 1 : -1));
const pP = pC.fromPosts;
if (!pP)
return pD;
const pQ = [];
for (const pR of loadEntries().reverse()) {
if (capsuleLocked(pR.text))
continue;
const pS = pR.time || "";
if (pP === "code") {
codeBlocksOf(pR.text).forEach((pT) => pQ.push(["Code in post " + pS + ".lcode", pT]));
continue;
}
if (pP === "picture" && safeMedia(pR.photo, "image"))
pQ.push(["Picture in post " + pS + ".lpic", mediaValue(pR.photo, "image/jpeg")]);
if (pP === "video" && safeMedia(pR.video, "video"))
pQ.push(["Video in post " + pS + ".lvideo", Object.assign(mediaValue(pR.video, "video/mp4"), { thumb: pR.videoThumb || null })]);
if (pP === "pdf" && safePdf(pR.pdf))
pQ.push(["PDF in post " + pS + ".lpdf", mediaValue(pR.pdf, "application/pdf")]);
if (pP === "music" && safeMedia(pR.audio, "audio"))
pQ.push(["Music in post " + pS + ".lmusic", Object.assign(mediaValue(pR.audio, "audio/mpeg"), { thumb: pR.audioCover || null })]);
}
return [...pQ, ...pD];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pU, pV) => {
pU.forEach((pW) => {
if (!pW.isIntersecting)
return;
pV.unobserve(pW.target);
pW.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pX, pY) {
return new Promise((pZ, p_) => {
const p$ = new Image();
p$.onload = () => {
const qa = Math.min(1, pY / Math.max(p$.width, p$.height));
const qb = document.createElement("canvas");
qb.width = Math.max(1, Math.round(p$.width * qa));
qb.height = Math.max(1, Math.round(p$.height * qa));
qb.getContext("2d").drawImage(p$, 0, 0, qb.width, qb.height);
pZ(qb.toDataURL("image/jpeg", 0.8));
};
p$.onerror = () => p_(new Error("no picture"));
p$.src = pX;
});
}
function thumbOf(qc) {
if (!thumbCache.has(qc.data)) {
const qd = String(qc.mime || "");
let qe;
if (qd.startsWith("image/"))
qe = Promise.resolve(qc.data);
else if (qd.startsWith("video/"))
qe = qc.thumb ? Promise.resolve(qc.thumb) : posterFor(qc.data).catch(() => videoPlaceholder());
else if (qd.startsWith("audio/"))
qe = qc.thumb ? Promise.resolve(qc.thumb) : audioPlaceholder();
else
qe = lainPdfCache.has(qc.data) ? Promise.resolve(lainPdfCache.get(qc.data)) : renderFirstPage(qc.data).then((qf) => { lainPdfCache.set(qc.data, qf); return qf; });
const qg = qe.then((qh) => scaleTo(qh, 120));
qg.catch(() => thumbCache.delete(qc.data));
thumbCache.set(qc.data, qg);
}
return thumbCache.get(qc.data);
}
function makeThumb(qi) {
const qj = document.createElement("div");
qj.className = "scriptThumb";
qj.setAttribute("aria-hidden", "true");
const qk = String(qi.mime || "").startsWith("video/") ? t("kindVideo") : String(qi.mime || "").startsWith("image/") ? t("kindPicture") : String(qi.mime || "").startsWith("audio/") ? t("music") : "PDF";
qj.__run = () => {
thumbOf(qi).then((ql) => {
const qm = document.createElement("img");
qm.alt = "";
qm.src = ql;
qj.replaceChildren(qm);
}).catch(() => { qj.textContent = qk; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(qj);
else
qj.__run();
return qj;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(qn) {
let qo = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(qn);
if (qo)
return { d: +qo[1], m: +qo[2], y: +qo[3] };
qo = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(qn);
if (qo)
return { d: +qo[1], m: MONTHS.indexOf(qo[2]) + 1, y: +qo[3] };
return null;
}
function previewOf(qp, qq) {
if (typeof qq === "object") {
const qs = String(qq.mime || "");
return qs.startsWith("video/") ? t("kindVideo") : qs.startsWith("image/") ? t("kindPicture") : qs.startsWith("audio/") ? t("music") : "PDF";
}
const qt = String(qq).split("\n").map((qu) => qu.trim()).filter((qv) => qv && qv !== "{{" && qv !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qw = qt || "(empty)";
return qp.endsWith(".lcode") ? t("codeColon") + qw : qw;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
document.getElementById("scriptsSend").hidden = scriptsGroup === null;
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qx of Object.keys(SCRIPT_GROUPS)) {
const qy = (await groupRows(qx)).length;
const qz = document.createElement("button");
qz.type = "button";
qz.className = "scriptGroup";
qz.textContent = SCRIPT_GROUPS[qx].title + " (" + qy + ")";
qz.addEventListener("click", () => { scriptsGroup = qx; fillScripts(); });
scriptsList.appendChild(qz);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qA = await groupRows(scriptsGroup);
if (qA.length === 0) {
const qB = document.createElement("div");
qB.className = "scriptsEmpty";
qB.textContent = t("noFilesHere");
scriptsList.appendChild(qB);
}
let qC = null;
let qD = null;
for (const [qE, qF] of qA) {
const qG = dayOf(qE);
if (qG) {
if (qG.y !== qC) {
const qH = document.createElement("div");
qH.className = "yearMark";
qH.textContent = String(qG.y);
scriptsList.appendChild(qH);
qC = qG.y;
qD = null;
}
const qI = qG.y * 10000 + qG.m * 100 + qG.d;
if (qI !== qD) {
const qJ = document.createElement("div");
qJ.className = "dayMark";
qJ.textContent = dayOnScreen(qG.y, qG.m, qG.d);
scriptsList.appendChild(qJ);
qD = qI;
}
}
const qK = typeof qF === "object";
const qL = document.createElement("div");
qL.className = qK ? "scriptRow mediaRow" : "scriptRow";
const qM = document.createElement("div");
qM.className = "scriptMain";
qM.addEventListener("click", () => {
if (qK)
openMediaFile(qE, qF);
else
openScriptFile(qE, qF);
});
const qN = document.createElement("div");
qN.className = "scriptPreview";
qN.textContent = previewOf(qE, qF);
const qO = document.createElement("span");
qO.className = "scriptName";
qO.textContent = qE;
qM.append(qN, qO);
const qP = document.createElement("span");
qP.className = "md-codeTools";
const qQ = document.createElement("button");
qQ.type = "button";
qQ.setAttribute("aria-label", t("downloadWord") + qE);
qQ.innerHTML = CODE_ICON_DOWNLOAD;
qQ.addEventListener("click", async () => {
if (qK) {
const qR = await (await fetch(qF.data)).blob();
shareOrDownload(new File([qR], qE, { type: qF.mime }));
}
else {
shareOrDownload(new File([qF], qE, { type: "text/plain" }));
}
});
qP.appendChild(qQ);
if (qK)
qL.append(makeThumb(qF));
qL.append(qM, qP);
scriptsList.appendChild(qL);
}
}
function openScriptFile(qS, qT) {
const qU = document.createElement("div");
qU.className = "text";
const qV = document.createElement("div");
qV.className = "scriptFileTitle";
qV.textContent = qS;
qU.appendChild(qV);
if (qS.endsWith(".lcode")) {
const qW = document.createElement("code");
qW.textContent = String(qT);
const qX = document.createElement("pre");
qX.className = "md-code language-arm";
qX.appendChild(qW);
qU.appendChild(codeBox(qX, qW));
}
else {
renderLainScript(qU, String(qT));
}
openFullPanel(qU);
}
function openMediaFile(qY, qZ) {
const q_ = document.createElement("div");
q_.className = "text";
const q$ = document.createElement("div");
q$.className = "scriptFileTitle";
q$.textContent = qY;
q_.appendChild(q$);
const ra = safeMedia(qZ.data, "image");
const rb = safeMedia(qZ.data, "video");
const rc = safeMedia(qZ.data, "audio");
const rd = safePdf(qZ.data);
if (qZ.mime.startsWith("video/") && rb) {
const rf = document.createElement("video");
rf.className = "codeFullMedia";
rf.controls = true;
rf.playsInline = true;
rf.src = videoSrc(rb);
q_.appendChild(rf);
}
else if (qZ.mime.startsWith("image/") && ra) {
const rg = document.createElement("img");
rg.className = "codeFullMedia";
rg.alt = qY;
rg.src = ra;
q_.appendChild(rg);
}
else if (qZ.mime.startsWith("audio/") && rc) {
const rh = document.createElement("audio");
rh.controls = true;
rh.src = videoSrc(rc);
q_.appendChild(rh);
}
else if (qZ.mime === "application/pdf" && rd) {
const ri = document.createElement("iframe");
ri.className = "scriptPdf";
ri.title = qY;
ri.src = rd;
q_.appendChild(ri);
}
else {
const rj = document.createElement("p");
rj.textContent = t("fileNotShown");
q_.appendChild(rj);
}
openFullPanel(q_);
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
const rk = txtInput.files[0];
txtInput.value = "";
if (!rk)
return;
scriptsMsg.textContent = "";
const rl = fileKind(rk);
if (!rl) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rk.size > rl.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(rl.max / (1024 * 1024) * 10) / 10);
return;
}
if (rl.text) {
const rm = new Uint8Array(await rk.slice(0, 8192).arrayBuffer());
if (rm.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rk.slice(0, 16).arrayBuffer()), rl.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", rl.mime);
return;
}
try {
const rn = lsNameNow(rl.ext);
if (!rl.text) {
await LainDB.put(rn, { mime: rl.mime, data: new Blob([rk], { type: rl.mime }) }, "lm");
}
else {
await LainDB.put(rn, await rk.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (ro) => {
ro.stopPropagation();
const rp = plusMenu.hidden;
plusMenu.hidden = !rp;
plusBtn.setAttribute("aria-expanded", String(rp));
closeSettings();
});
plusMenu.addEventListener("click", (rq) => {
if (rq.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (rr) => {
if (!plusMenu.contains(rr.target) && rr.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rs = document.getElementById("capsuleWrap");
const rt = document.getElementById("capsuleDate");
const ru = document.getElementById("capsuleTime");
const rv = document.getElementById("capsuleError");
const rw = document.getElementById("capsuleOk");
const rx = document.getElementById("capsuleRemove");
const ry = document.getElementById("capsuleCancel");
const rz = capsuleOf(messageBox.value);
rt.value = (rz ? rz.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
ru.value = rz && rz.hasTime ? rz.opens.toTimeString().slice(0, 5) : "00:00";
rx.hidden = !rz;
rv.textContent = "";
const rA = () => {
rs.hidden = true;
rw.removeEventListener("click", rB);
rx.removeEventListener("click", rE);
ry.removeEventListener("click", rA);
};
const rB = () => {
const rC = visibleText(messageBox.value);
if (!rC.trim()) {
rv.textContent = t("writeThenTime");
return;
}
const rD = new Date(rt.value + "T" + (ru.value || "00:00"));
if (!rt.value || isNaN(rD.getTime())) {
rv.textContent = t("chooseDate");
return;
}
if (rD.getTime() <= Date.now()) {
rv.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rt.value + (ru.value ? " " + ru.value : "") + "]\n" + rC;
messageBox.dispatchEvent(new Event("input"));
rA();
};
const rE = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rA();
};
rw.addEventListener("click", rB);
rx.addEventListener("click", rE);
ry.addEventListener("click", rA);
rs.hidden = false;
rt.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(rF) {
const rG = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(rF || "");
if (!rG)
return null;
const rH = MONTH_NAMES.findIndex((rI) => rI.slice(0, 3) === rG[2].slice(0, 3));
return rH < 0 ? null : { year: +rG[3], month: rH };
}
function bookEl(rJ, rK, rL) {
const rM = document.createElement(rJ);
if (rK)
rM.className = rK;
if (rL !== undefined)
rM.textContent = rL;
return rM;
}
async function printMonthlyBook(rN) {
const [rO, rP] = rN.split("-").map(Number);
const rQ = loadEntries().filter((rR) => {
const rS = monthOfTime(rR.time);
return rS && rS.year === rO && rS.month === rP - 1 && !capsuleLocked(rR.text);
});
const rT = document.getElementById("bookError");
if (!rQ.length) {
rT.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rP - 1)).replace("{y}", rO);
return false;
}
const rU = document.getElementById("bookView");
rU.textContent = "";
const rV = bookEl("div", "bookCover");
rV.appendChild(bookEl("h1", "", "Wired"));
rV.appendChild(bookEl("h2", "", monthOnScreen(rP - 1) + " " + rO));
rV.appendChild(bookEl("p", "", rQ.length + (rQ.length === 1 ? t("postOne") : t("postMany"))));
rU.appendChild(rV);
const rW = [];
for (const rX of rQ) {
const rY = bookEl("div", "bookPost");
rY.appendChild(bookEl("div", "bookDate", timeOnScreen(rX.time)));
const rZ = visibleText(rX.text);
if (rZ)
rY.appendChild(bookEl("div", "bookText", rZ));
const r_ = safeMedia(rX.photo, "image");
if (r_) {
const r$ = document.createElement("img");
r$.src = r_;
r$.alt = t("photoFromPost");
rW.push(r$);
rY.appendChild(r$);
}
const sa = [];
if (safeMedia(rX.video, "video"))
sa.push(t("videoNotPrinted"));
if (safeMedia(rX.audio, "audio"))
sa.push(t("musicNotPrinted"));
if (safePdf(rX.pdf))
sa.push(t("pdfNotPrinted"));
if (sa.length)
rY.appendChild(bookEl("div", "bookNote", sa.join(" \u00B7 ")));
rU.appendChild(rY);
}
await Promise.all(rW.map((sb) => (sb.decode ? sb.decode().catch(() => { }) : Promise.resolve())));
const sc = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rU.textContent = "";
window.removeEventListener("afterprint", sc);
};
window.addEventListener("afterprint", sc);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const sd = document.getElementById("bookWrap");
const se = document.getElementById("bookMonth");
const sf = document.getElementById("bookError");
const sg = document.getElementById("bookOk");
const sh = document.getElementById("bookCancel");
const si = new Date();
se.value = si.getFullYear() + "-" + String(si.getMonth() + 1).padStart(2, "0");
sf.textContent = "";
sd.hidden = false;
const sj = () => {
sd.hidden = true;
sg.removeEventListener("click", sk);
sh.removeEventListener("click", sj);
};
const sk = async () => {
if (!se.value) {
sf.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(se.value))
sj();
};
sg.addEventListener("click", sk);
sh.addEventListener("click", sj);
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
function durationText(sl) {
const sm = Math.max(0, Math.round(sl));
if (sm < 60)
return t("lessThanMinute");
const sn = Math.floor(sm / 3600);
const so = Math.round((sm % 3600) / 60);
const sp = (sq, sr, ss) => (sq === 1 ? t(sr) : t(ss)).replace("{n}", sq);
if (sn === 0)
return sp(so, "aboutMinuteOne", "aboutMinuteMany");
const st = so === 60 ? [sn + 1, 0] : [sn, so];
return sp(st[0], "aboutHourOne", "aboutHourMany") + (st[1] ? " " + sp(st[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(su, sv) {
const sw = makeZip(sv.map(([sx, sy]) => ({ name: sx, data: sy })));
const sz = await encryptBackup(new Uint8Array(await sw.arrayBuffer()), su);
const sA = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sB) => "0123456789abcdefghijklmnopqrstuvwxyz"[sB % 36]).join("");
return { bytes: sz, session: sA };
}
function buildCodes(sC, sD) {
const { bytes: sE, session: sF } = sC;
const sG = Math.max(1, Math.ceil(sE.length / TRANSFER_CHUNK));
const sH = [];
for (let sI = 0; sI < sG; sI++) {
const sJ = sD === null
? "WIRED2|" + sF + "|" + (sI + 1) + "|" + sG + "|"
: "WIRED3|" + sF + "|" + (sI + 1) + "|" + sG + "|" + sD + "|";
const sK = new TextEncoder().encode(sJ);
const sL = sE.subarray(sI * TRANSFER_CHUNK, (sI + 1) * TRANSFER_CHUNK);
const sM = new Uint8Array(sK.length + sL.length);
sM.set(sK, 0);
sM.set(sL, sK.length);
sH.push(sM);
}
let sN = 0;
for (const sO of sH)
sN = Math.max(sN, makeQr(sO).getModuleCount());
sH.typeNumber = (sN - 17) / 4;
return sH;
}
function clockText(sP) {
const sQ = Math.max(0, Math.round(sP));
const sR = Math.floor(sQ / 60);
const sS = sQ % 60;
if (sR === 0)
return t("secOnly").replace("{s}", sS);
return t("minSec").replace("{m}", sR).replace("{s}", sS);
}
function makeQr(sT, sU = 0) {
let sV = "";
for (const sW of sT)
sV += String.fromCharCode(sW);
const sX = qrcode(sU, "L");
sX.addData(sV, "Byte");
sX.make();
return sX;
}
function codeImage(sY, sZ) {
return makeQr(sY, sZ).createDataURL(6, 4);
}
function codePixels(s_, s$, ta) {
const tb = s_.getModuleCount();
const tc = new Uint8Array(ta * ta);
const td = Math.floor((ta - tb * s$) / 2);
for (let te = 0; te < tb; te++) {
for (let tf = 0; tf < tb; tf++) {
if (!s_.isDark(te, tf))
continue;
for (let tg = 0; tg < s$; tg++) {
const th = (td + te * s$ + tg) * ta + td + tf * s$;
tc.fill(1, th, th + s$);
}
}
}
return tc;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((ti) => new Promise((tj, tk) => {
const tl = document.createElement("script");
tl.src = ti;
tl.onload = tj;
tl.onerror = () => tk(new Error("Could not load " + ti));
document.head.appendChild(tl);
}))).catch((tm) => { qrLibsReady = null; throw tm; });
}
return qrLibsReady;
}
async function openSendDevice(tn) {
const tp = typeof tn === "function" ? tn : null;
closeSettings();
const tq = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!tq)
return;
let tr;
let ts;
try {
await loadQrLibs();
const tt = tp ? await tp() : (await backupFiles()).files;
if (tt.length === 0) {
alert(t("noFilesBackup"));
return;
}
tr = await sealBackup(tq.password, tt);
ts = buildCodes(tr, null);
}
catch (tu) {
alert(t("couldNotMakeCodes") + (tu && tu.message ? tu.message : tu));
return;
}
if (ts.length > 400 && !confirm(t("confirmTransfer").replace("{n}", ts.length).replace("{t}", durationText(ts.length / TRANSFER_START_FPS))))
return;
const tv = document.getElementById("transferView");
const tw = document.getElementById("transferImg");
const ty = document.getElementById("transferCount");
const tz = document.getElementById("transferTestInfo");
const tA = document.getElementById("transferPlay");
const tB = document.getElementById("transferTest");
const tC = document.getElementById("transferGif");
const tD = document.getElementById("transferVideo");
const tE = document.getElementById("transferFps");
const tF = document.getElementById("transferFpsValue");
const tG = document.getElementById("transferEstimate");
const tH = ts.reduce((tI, tJ) => tI + tJ.length, 0) / ts.length / 1000;
let tK = TRANSFER_START_FPS;
let tL = 0;
let tM = null;
let tN = -1;
let tO = ts;
let tP = new Map();
const tQ = (tR) => {
if (!tP.has(tR))
tP.set(tR, codeImage(tO[tR], tO.typeNumber));
return tP.get(tR);
};
const tS = () => {
ty.textContent = t("frameLine").replace("{i}", tL + 1).replace("{n}", tO.length).replace("{kb}", (tK * tH).toFixed(1)).replace("{t}", clockText(tO.length / tK));
tF.textContent = tK + " fps";
tG.textContent = t(ts.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(ts.length / tK)).replace("{n}", ts.length);
if (tN >= 0)
tz.textContent = t("testStep").replace("{k}", tN + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tK);
};
const tT = (tU) => {
if (tU >= tO.length && tN >= 0) {
tZ();
return;
}
tL = (tU + tO.length) % tO.length;
tw.src = tQ(tL);
if (tL === tO.length - 1) {
tC.hidden = false;
tD.hidden = ui().length === 0;
}
tS();
};
const tV = (tW) => {
tA.innerHTML = tW ? ICON_PAUSE : ICON_PLAY;
tA.setAttribute("aria-label", t(tW ? "pause" : "play"));
};
const tX = () => {
clearInterval(tM);
tM = setInterval(() => tT(tL + 1), 1000 / tK);
tV(true);
};
const tY = () => {
clearInterval(tM);
tM = null;
tV(false);
};
const tZ = () => {
tN++;
if (tN >= TEST_SPEEDS.length) {
t_(true);
return;
}
tK = TEST_SPEEDS[tN];
tE.value = tK;
tO = buildCodes(tr, tK);
tP = new Map();
tT(0);
tX();
};
const t_ = (t$) => {
tN = -1;
tO = ts;
tP = new Map();
tK = TRANSFER_START_FPS;
tE.value = tK;
tY();
tB.textContent = t("speedTest");
tT(0);
tz.hidden = !t$;
tz.textContent = t$ ? t("testDone") : "";
};
const ua = () => {
tz.hidden = false;
tB.textContent = t("stopTest");
tN = -1;
tZ();
};
const ub = () => {
tY();
tN = -1;
tv.hidden = true;
tw.removeAttribute("src");
tC.hidden = true;
tD.hidden = true;
tz.hidden = true;
tB.textContent = t("speedTest");
};
const uc = async () => {
tC.disabled = true;
tC.textContent = t("preparingGif");
try {
await loadQrLibs();
const ud = (makeQr(ts[0], ts.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const ue = await encodeGif(ud, ud, ts.length, Math.max(2, Math.round(100 / tK)), (uf) => codePixels(makeQr(ts[uf], ts.typeNumber), TRANSFER_GIF_SCALE, ud));
uI(ue, "wired-" + tr.session + ".gif");
}
catch (ug) {
alert(t("couldNotMakeGif") + (ug && ug.message ? ug.message : ug));
}
finally {
tC.disabled = false;
tC.textContent = t("downloadGif");
}
};
const uh = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function ui() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return uh.filter((uj) => MediaRecorder.isTypeSupported(uj));
}
const uk = async () => {
const ul = ui();
if (ul.length === 0) {
alert(t("videoUnsupported"));
return;
}
tD.disabled = true;
tD.textContent = t("preparingVideo");
try {
await loadQrLibs();
const um = (makeQr(ts[0], ts.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const un = document.createElement("canvas");
un.width = um;
un.height = um;
const uo = un.getContext("2d");
const up = uo.createImageData(um, um);
let uq = null;
let ur = null;
for (const us of ul) {
try {
uq = new MediaRecorder(un.captureStream(tK), { mimeType: us, videoBitsPerSecond: 8000000 });
ur = us;
break;
}
catch { }
}
if (!uq)
throw new Error(t("videoUnsupported"));
const ut = [];
uq.ondataavailable = (uu) => { if (uu.data && uu.data.size)
ut.push(uu.data); };
const uv = new Promise((uw) => { uq.onstop = uw; });
uq.start();
const ux = 1000 / tK;
const uy = performance.now();
for (let uz = 0; uz < ts.length; uz++) {
await new Promise((uA) => setTimeout(uA, Math.max(0, uy + uz * ux - performance.now())));
const uB = codePixels(makeQr(ts[uz], ts.typeNumber), TRANSFER_VIDEO_SCALE, um);
const uC = up.data;
for (let uD = 0; uD < uB.length; uD++) {
const uE = uB[uD] ? 0 : 255;
uC[uD * 4] = uE;
uC[uD * 4 + 1] = uE;
uC[uD * 4 + 2] = uE;
uC[uD * 4 + 3] = 255;
}
uo.putImageData(up, 0, 0);
}
await new Promise((uF) => setTimeout(uF, ux));
uq.stop();
await uv;
const uG = ur.startsWith("video/mp4") ? "mp4" : "webm";
uI(new Blob(ut, { type: ur.split(";")[0] }), "wired-" + tr.session + "." + uG);
}
catch (uH) {
alert(t("couldNotMakeVideo") + (uH && uH.message ? uH.message : uH));
}
finally {
tD.disabled = false;
tD.textContent = t("downloadVideo");
}
};
const uI = (uJ, uK) => {
const uL = URL.createObjectURL(uJ);
const uM = document.createElement("a");
uM.href = uL;
uM.download = uK;
document.body.appendChild(uM);
uM.click();
uM.remove();
setTimeout(() => URL.revokeObjectURL(uL), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tT(tL - 1);
document.getElementById("transferNext").onclick = () => tT(tL + 1);
tA.onclick = () => (tM ? tY() : tX());
tB.onclick = () => (tN >= 0 ? t_(false) : ua());
tE.oninput = () => {
if (tN >= 0) {
tE.value = tK;
return;
}
tK = Number(tE.value);
tS();
if (tM)
tX();
};
tC.onclick = uc;
tD.onclick = uk;
document.getElementById("transferClose").onclick = ub;
tv.hidden = false;
tC.hidden = true;
tD.hidden = true;
tz.hidden = true;
tE.min = TRANSFER_MIN_FPS;
tE.max = TRANSFER_MAX_FPS;
tE.value = TRANSFER_START_FPS;
tT(0);
tX();
}
async function openReceiveDevice() {
closeSettings();
const uN = document.getElementById("receiveView");
const uO = document.getElementById("receiveVideo");
const uP = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uQ) {
alert(t("cannotUseCamera"));
return;
}
let uR;
try {
uR = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uS = document.createElement("canvas");
const uT = uS.getContext("2d", { willReadFrequently: true });
const uU = new Map();
let uV = 0;
let uW = null;
let uX = 0;
let uY = true;
const uZ = () => {
uY = false;
uR.getTracks().forEach((u_) => u_.stop());
uO.srcObject = null;
uN.hidden = true;
};
document.getElementById("receiveClose").onclick = uZ;
const u$ = async () => {
uZ();
let va;
try {
const vb = [...uU.keys()].sort((vc, vd) => vc - vd).map((ve) => uU.get(ve));
va = new Uint8Array(vb.reduce((vf, vg) => vf + vg.length, 0));
let vh = 0;
for (const vi of vb) {
va.set(vi, vh);
vh += vi.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([va], "transfer.enc", { type: "application/octet-stream" }));
};
const vj = [];
let vk = null;
const vl = () => {
const vm = document.getElementById("receivePasses");
vm.replaceChildren();
for (const vn of vj) {
if (!vn.ended || vn.firstIndex !== 1)
continue;
const vo = Math.max(0.001, (vn.last - vn.first) / 1000);
const vp = vn.seen.size > 1 ? (vn.seen.size - 1) / vo : 0;
const vq = document.createElement("li");
vq.textContent = t("passStats")
.replace("{f}", vn.fps ? vn.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vn.seen.size)
.replace("{n}", uX)
.replace("{m}", uX - vn.seen.size)
.replace("{s}", vp.toFixed(1));
vm.appendChild(vq);
}
};
const vr = (vs, vt) => {
const vu = Date.now();
if (!vk || vs < vk.lastIndex) {
if (vk)
vk.ended = true;
vk = { fps: vt, seen: new Set(), first: vu, last: vu, lastIndex: 0, firstIndex: vs, ended: false };
vj.push(vk);
vl();
}
if (vt !== null)
vk.fps = vt;
if (vk.seen.has(vs))
return;
vk.seen.add(vs);
vk.lastIndex = vs;
vk.last = vu;
};
const vw = () => {
if (!vk || vk.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", vj.length)
.replace("{r}", vk.seen.size)
.replace("{n}", uX)
.replace("{m}", vk.lastIndex - vk.seen.size);
};
const vx = (vy) => {
const vz = Uint8Array.from(vy);
const vA = new TextDecoder().decode(vz.subarray(0, 48));
const vB = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vA);
const vC = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vA);
const vD = vB || vC;
if (!vD)
return;
const vE = vC ? +vD[4] : null;
const vF = +vD[2];
const vG = +vD[3];
if (uW === null) {
uW = vD[1];
uX = vG;
}
else if (vD[1] !== uW) {
uP.textContent = t("anotherSet");
return;
}
if (vG !== uX || vF < 1 || vF > uX)
return;
vr(vF, vE);
vw();
if (uU.has(vF))
return;
uU.set(vF, Uint8Array.from(vz.subarray(vD[0].length)));
if (uU.size === 1)
uV = Date.now();
const vH = (Date.now() - uV) / 1000;
const vI = uU.size >= 3 && uU.size < uX ? " " + t("aboutLeft").replace("{t}", durationText((uX - uU.size) * vH / uU.size)) : "";
uP.textContent = t("receivedText").replace("{k}", uU.size).replace("{n}", uX) + vI;
if (uU.size === uX && !document.getElementById("receiveMeasure").checked)
u$();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uN.hidden = false;
uP.textContent = t("lookingForCodes");
uO.srcObject = uR;
try {
await uO.play();
}
catch { }
const vJ = () => {
if (!uY)
return;
if (uO.readyState >= 2 && uO.videoWidth) {
const vK = Math.min(1, 640 / uO.videoWidth);
uS.width = Math.round(uO.videoWidth * vK);
uS.height = Math.round(uO.videoHeight * vK);
uT.drawImage(uO, 0, 0, uS.width, uS.height);
const vL = uT.getImageData(0, 0, uS.width, uS.height);
const vM = jsQR(vL.data, vL.width, vL.height);
if (vM && vM.binaryData)
vx(vM.binaryData);
}
setTimeout(vJ, SCAN_INTERVAL_MS);
};
vJ();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("scriptsSend").innerHTML = CODE_ICON_SEND;
document.getElementById("scriptsSend").addEventListener("click", () => openSendDevice(async () => {
const vN = [];
for (const [vO, vP] of await groupRows(scriptsGroup)) {
const vQ = await backupEntryOf(scriptsGroup, vO, vP);
if (vQ)
vN.push(vQ);
}
return vN;
}));
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vR) => {
if (vR.target.closest(".langRow"))
return;
if (vR.target.closest("a[download]"))
return;
if (vR.target.closest("a[href$='.html']"))
return;
if (vR.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vS = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vS)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vS);
});
fileInput.addEventListener("change", async () => {
const vT = fileInput.files && fileInput.files[0];
if (!vT)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vT.type === "application/pdf") {
if (vT.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vT);
currentPdfName = vT.name;
previewPdfName.textContent = vT.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vT)) {
await attachSound(vT);
return;
}
if (vT.type.startsWith("video/")) {
if (vT.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vU = await fileToDataUrl(vT);
let vV = null;
try {
vV = await withTimeout(videoThumbnail(vT), 5000);
}
catch {
vV = null;
}
currentVideo = vU;
currentVideoThumb = vV;
previewVideo.src = videoSrc(vU);
if (vV)
previewVideo.poster = vV;
else {
previewVideo.removeAttribute("poster");
posterFor(vU).catch(() => videoPlaceholder()).then((vW) => { if (currentVideo === vU)
previewVideo.poster = vW; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vT);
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
const vX = messageBox.value.trim();
if (!vX && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vY = loadEntries();
if (editIndex !== null && !vY[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vZ = composerDraft();
const v_ = Object.assign({ time: now(), text: vX, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const v$ = editIndex !== null ? vY[editIndex] : null;
let wa = null;
if (editIndex !== null && vY[editIndex]) {
const wb = vY[editIndex];
const wc = (wb.text || "") !== (vX || "") || (wb.photo || null) !== (currentPhoto || null) || (wb.video || null) !== (currentVideo || null) || (wb.pdf || null) !== (currentPdf || null) || (wb.audio || null) !== (currentAudio || null);
if (wc) {
v_.edited = true;
vY[editIndex] = v_;
wa = v$;
}
}
else {
vY.push(v_);
}
if (vY.includes(v_) && !!vX && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
v_.ls = lsNameNow(textEndingOf(vX));
if (!saveEntries(vY, () => { restoreDraft(vZ); renderList(); }))
return false;
if (vY.includes(v_) && (v_.ls || wa))
keepTextFile(v_, wa);
clearComposer();
renderList(vY);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(wd) {
editIndex = wd.editIndex;
messageBox.value = wd.text;
currentPhoto = wd.photo;
currentVideo = wd.video;
currentVideoThumb = wd.videoThumb;
currentPdf = wd.pdf;
currentPdfName = wd.pdfName;
currentAudio = wd.audio;
currentAudioMeta = wd.audioMeta;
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
openEditor(wd.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((we) => {
for (const wf of we)
for (const wg of wf)
lsNames.add(wg);
}).catch(() => { });
async function moveMediaToBlobs(wh) {
for (const wi of wh) {
if (typeof wi[1] !== "string" || !wi[1].startsWith("data:"))
continue;
wi[1] = dataUrlToBlob(wi[1]);
await LainDB.put(wi[0], wi[1]).catch(() => { });
}
let wj = [];
try {
wj = await LainDB.all("lm");
}
catch {
wj = [];
}
for (const [wk, wl] of wj) {
if (!wl || typeof wl.data !== "string" || !wl.data.startsWith("data:"))
continue;
await LainDB.put(wk, { mime: wl.mime, data: dataUrlToBlob(wl.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (wm) => {
if (wm) {
mediaOk = true;
await moveMediaToBlobs(wm);
for (const [wn, wo] of wm) {
if (wo instanceof Blob)
addMedia(wn, wo);
}
}
try {
await startPosts(wm);
}
catch {
postsBackend = "local";
}
renderList();
});
