const APP_VERSION = "0.1.249";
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
function isTrustedVideoSrc(bx) {
try {
return new URL(bx, window.location.href).protocol === "blob:";
}
catch (by) {
return false;
}
}
function videoFrame(bz) {
return new Promise((bA, bB) => {
const bC = document.createElement("video");
bC.muted = true;
bC.playsInline = true;
bC.preload = "auto";
bC.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bC);
let bD = null;
const bE = (bF, bG) => { clearTimeout(bD); bC.remove(); bF(bG); };
bD = setTimeout(() => bE(bB, new Error("timeout")), 8000);
let bH = false;
const bI = () => {
if (bH)
return;
bH = true;
bC.currentTime = 0.1;
};
bC.onloadedmetadata = bI;
bC.onloadeddata = bI;
bC.onseeked = () => {
try {
const bJ = Math.min(1, 480 / Math.max(bC.videoWidth, bC.videoHeight, 1));
const bK = document.createElement("canvas");
bK.width = Math.max(1, Math.round(bC.videoWidth * bJ));
bK.height = Math.max(1, Math.round(bC.videoHeight * bJ));
bK.getContext("2d").drawImage(bC, 0, 0, bK.width, bK.height);
bE(bA, bK.toDataURL("image/jpeg", 0.8));
}
catch (bL) {
bE(bB, bL);
}
};
bC.onerror = () => bE(bB, new Error("no video"));
if (!isTrustedVideoSrc(bz)) {
bE(bB, new Error("invalid video src"));
return;
}
bC.src = bz;
});
}
function videoThumbnail(bM) {
const bN = URL.createObjectURL(bM);
return videoFrame(bN).finally(() => URL.revokeObjectURL(bN));
}
function blankPicture(bO, bP) {
return new Promise((bQ) => {
const bR = document.createElement("canvas");
bR.width = bO;
bR.height = bP;
const bS = bR.getContext("2d");
bS.fillStyle = "#000000";
bS.fillRect(0, 0, bO, bP);
const bT = Math.round(bP * 0.156), bU = Math.round(bP * 0.044);
const bV = new Image();
bV.onload = () => { bS.drawImage(bV, bO - bT - bU, bU, bT, bT); bQ(bR.toDataURL("image/jpeg", 0.85)); };
bV.onerror = () => bQ(bR.toDataURL("image/jpeg", 0.85));
bV.src = "icon-180.png";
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
function posterFor(bW) {
if (!posterCache.has(bW))
posterCache.set(bW, videoFrame(videoSrc(bW)));
return posterCache.get(bW);
}
function makePoster(bX) {
const bY = posterSource.get(bX);
if (!bY)
return;
posterFor(bY).catch(() => videoPlaceholder()).then((bZ) => { bX.poster = bZ; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((b_, b$) => {
b_.forEach((ca) => {
if (!ca.isIntersecting)
return;
b$.unobserve(ca.target);
makePoster(ca.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(cb, cc) {
if (!cc)
return;
posterSource.set(cb, cc);
if (posterObserver)
posterObserver.observe(cb);
else
makePoster(cb);
}
const lainPdfCache = new Map();
async function renderFirstPage(ce) {
const cf = await import("./lainpdf.mjs");
cf.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const cg = await bytesOf(ce);
const ch = await cf.getDocument({ data: cg }).promise;
const ci = await ch.getPage(1);
const cj = ci.getViewport({ scale: 1 });
const ck = ci.getViewport({ scale: 900 / cj.width });
const cl = document.createElement("canvas");
cl.width = Math.round(ck.width);
cl.height = Math.round(ck.height);
await ci.render({ canvasContext: cl.getContext("2d"), viewport: ck }).promise;
if (typeof ch.destroy === "function")
ch.destroy();
return cl.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(cm) {
const cn = safePdf(cm.pdf);
const co = document.createElement("img");
co.alt = t("firstPdfPage");
co.className = "postImage";
if (lainPdfCache.has(cn)) {
co.src = lainPdfCache.get(cn);
}
else {
renderFirstPage(cn).then((cp) => {
lainPdfCache.set(cn, cp);
co.src = cp;
}).catch(() => {
co.style.display = "none";
});
}
return co;
}
function openPdfData(cq) {
try {
if (mediaInfo.has(cq)) {
if (!window.open(cq, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cr = Uint8Array.from(atob(cq.slice(cq.indexOf(",") + 1)), (cs) => cs.charCodeAt(0));
const ct = URL.createObjectURL(new Blob([cr], { type: "application/pdf" }));
if (!window.open(ct, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(ct), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cu) {
const cv = safePdf(cu.pdf);
if (!cv)
return null;
const cw = document.createElement("a");
cw.href = "#";
cw.textContent = t("openPdf") + (cu.pdfName ? ": " + cu.pdfName : "");
cw.className = "postLink";
cw.addEventListener("click", (cx) => {
cx.preventDefault();
openPdfData(cv);
});
return cw;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function bytesToDataUrl(cy, cz) {
let cA = "";
for (let cB = 0; cB < cy.length; cB += 0x8000)
cA += String.fromCharCode.apply(null, cy.subarray(cB, cB + 0x8000));
return "data:" + cz + ";base64," + btoa(cA);
}
function id3Text(cC) {
const cD = cC[0];
const cE = cD === 1 ? "utf-16" : cD === 2 ? "utf-16be" : cD === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cE).decode(cC.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cF) {
const cG = cF[0];
const cH = cF.indexOf(0, 1);
if (cH < 0)
return null;
let cI = cH + 2;
if (cG === 1 || cG === 2) {
while (cI + 1 < cF.length && (cF[cI] !== 0 || cF[cI + 1] !== 0))
cI += 2;
cI += 2;
}
else {
while (cI < cF.length && cF[cI] !== 0)
cI++;
cI += 1;
}
const cJ = cF.subarray(cI);
const cK = cJ[0] === 0xFF && cJ[1] === 0xD8 ? "image/jpeg" : cJ[0] === 0x89 && cJ[1] === 0x50 ? "image/png" : "";
return cK ? { mime: cK, bytes: cJ } : null;
}
function readId3(cL) {
const cM = new Uint8Array(cL);
const cN = {};
if (cM.length < 10 || cM[0] !== 0x49 || cM[1] !== 0x44 || cM[2] !== 0x33)
return cN;
const cO = cM[3];
if (cO !== 3 && cO !== 4)
return cN;
const cP = (cQ) => (cM[cQ] << 21) | (cM[cQ + 1] << 14) | (cM[cQ + 2] << 7) | cM[cQ + 3];
const cR = (cS) => ((cM[cS] << 24) >>> 0) + (cM[cS + 1] << 16) + (cM[cS + 2] << 8) + cM[cS + 3];
const cT = cO === 4 ? cP : cR;
const cU = Math.min(cM.length, 10 + cP(6));
let cV = 10;
if (cM[5] & 0x40)
cV += cO === 4 ? cP(10) : 4 + cR(10);
while (cV + 10 <= cU && cM[cV] !== 0) {
const cW = String.fromCharCode(cM[cV], cM[cV + 1], cM[cV + 2], cM[cV + 3]);
const cX = cT(cV + 4);
const cY = cM[cV + 9];
const cZ = cO === 4 ? cY & 0x0C : cY & 0xC0;
const c_ = cV + 10;
const c$ = cM.subarray(c_, Math.min(cU, c_ + cX));
if (!cZ && c$.length) {
if (cW === "TIT2")
cN.title = id3Text(c$);
else if (cW === "TPE1")
cN.artist = id3Text(c$);
else if (cW === "TALB")
cN.album = id3Text(c$);
else if (cW === "TYER" || cW === "TDRC")
cN.year = id3Text(c$).slice(0, 4);
else if (cW === "APIC" && !cN.cover)
cN.cover = id3Picture(c$);
}
cV = c_ + cX;
}
return cN;
}
function audioLength(da) {
return new Promise((dc) => {
const dd = URL.createObjectURL(da);
const df = new Audio();
const dg = (dh) => { URL.revokeObjectURL(dd); dc(dh); };
df.preload = "metadata";
df.onloadedmetadata = () => dg(isFinite(df.duration) ? df.duration : 0);
df.onerror = () => dg(0);
setTimeout(() => dg(0), 5000);
df.src = dd;
});
}
function durationText(di) {
if (!di || !isFinite(di))
return "";
return Math.floor(di / 60) + ":" + String(Math.floor(di % 60)).padStart(2, "0");
}
function audioFieldsOf(dj, dk) {
if (!dj || !dk)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dj, audioName: dk.name, audioTitle: dk.title, audioArtist: dk.artist, audioAlbum: dk.album, audioYear: dk.year, audioDuration: dk.duration, audioCover: dk.cover };
}
function showAudioPreview(dl) {
previewAudioName.textContent = dl ? [dl.title, dl.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dl ? "block" : "none";
previewAudioCover.hidden = !dl;
if (!dl) {
previewAudioCover.removeAttribute("src");
return;
}
if (dl.cover)
previewAudioCover.src = dl.cover;
else
audioPlaceholder().then((dm) => { if (currentAudioMeta === dl)
previewAudioCover.src = dm; });
}
async function attachSound(dn) {
if (dn.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dp = await dn.arrayBuffer();
const dq = readId3(dp);
const dr = dn.name.includes(".") ? dn.name.split(".").pop().toLowerCase() : "";
const ds = bytesToDataUrl(new Uint8Array(dp), AUDIO_MIME[dr] || dn.type || "audio/mpeg");
const du = dq.cover ? await scaleTo(bytesToDataUrl(dq.cover.bytes, dq.cover.mime), 480).catch(() => null) : null;
const dv = await audioLength(dn);
currentAudio = ds;
currentAudioMeta = {
name: dn.name,
title: dq.title || dn.name.replace(/\.[^.]+$/, ""),
artist: dq.artist || "",
album: dq.album || "",
year: dq.year || "",
duration: dv,
cover: du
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
function audioCardFor(dw) {
const dz = safeMedia(dw.audio, "audio");
if (!dz)
return null;
const dA = document.createElement("div");
dA.className = "audioCard";
const dB = document.createElement("div");
dB.className = "audioCover";
const dC = safeMedia(dw.audioCover, "image");
if (dC) {
const dD = document.createElement("img");
dD.alt = t("coverOf") + (dw.audioTitle || t("thisTrack"));
dD.src = dC;
dB.appendChild(dD);
}
else {
const dE = document.createElement("img");
dE.alt = t("coverOf") + (dw.audioTitle || t("thisTrack"));
audioPlaceholder().then((dF) => { dE.src = dF; });
dB.appendChild(dE);
}
const dG = document.createElement("button");
dG.type = "button";
dG.className = "send-btn audioPlay";
showAudioState(dG, false);
dG.addEventListener("click", (dH) => {
dH.stopPropagation();
toggleTrack(dz, dG);
});
dB.appendChild(dG);
const dI = document.createElement("div");
dI.className = "audioMeta";
const dJ = [dw.audioArtist, dw.audioAlbum, dw.audioYear].filter(Boolean).join(", ");
[[dw.audioTitle || dw.audioName || t("music"), "audioTitle"], [dJ, "audioArtist"], [durationText(dw.audioDuration), "audioInfo"]].forEach(([dK, dL]) => {
if (!dK)
return;
const dM = document.createElement("div");
dM.className = dL;
dM.textContent = dK;
dI.appendChild(dM);
});
dA.append(dB, dI);
return dA;
}
let currentTrack = null;
function showAudioState(dN, dO) {
dN.innerHTML = dO ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dN.setAttribute("aria-label", dO ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dP, dQ) {
if (!currentTrack || currentTrack.button !== dQ) {
stopAudioTrack();
const dR = new Audio(videoSrc(dP));
dR.addEventListener("ended", () => showAudioState(dQ, false));
currentTrack = { audio: dR, button: dQ };
}
const dS = currentTrack.audio;
if (dS.paused) {
dS.play().then(() => showAudioState(dQ, true)).catch(() => showAudioState(dQ, false));
}
else {
dS.pause();
showAudioState(dQ, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dT, dU, dV) {
const dW = document.createElement("div");
dW.className = "swipeWrap";
const dX = document.createElement("button");
dX.className = "trash-btn";
dX.setAttribute("aria-label", t("deletePost"));
dX.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dX.addEventListener("click", (dY) => { dY.stopPropagation(); dU(); });
dT.classList.add("swipeCard");
dW.appendChild(dX);
dW.appendChild(dT);
let dZ = false, d_ = 0, d$ = 0, ea = 0, eb = false, ec = 0, ed = false;
const ee = (ef, eg) => {
dT.style.transition = eg ? "transform 0.2s ease" : "none";
dT.style.transform = "translateX(" + ef + "px)";
ec = ef;
};
dT.addEventListener("pointerdown", (eh) => {
d_ = eh.clientX;
d$ = eh.clientY;
ea = ec;
eb = false;
ed = true;
});
dT.addEventListener("pointermove", (ei) => {
if (!ed)
return;
const ej = ei.clientX - d_;
const ek = ei.clientY - d$;
if (!eb) {
if (Math.abs(ek) > 8 && Math.abs(ek) >= Math.abs(ej)) {
ed = false;
return;
}
if (Math.abs(ej) > 8) {
eb = true;
dT.setPointerCapture(ei.pointerId);
}
}
if (eb)
ee(Math.max(-SWIPE_REVEAL, Math.min(0, ea + ej)), false);
});
const eo = () => {
ed = false;
if (!eb)
return;
dZ = ec < -SWIPE_REVEAL / 2;
ee(dZ ? -SWIPE_REVEAL : 0, true);
};
dT.addEventListener("pointerup", eo);
dT.addEventListener("pointercancel", eo);
dT.addEventListener("click", (ep) => {
if (eb) {
ep.stopPropagation();
eb = false;
return;
}
if (dZ) {
ep.stopPropagation();
dZ = false;
ee(0, true);
return;
}
if (ep.target.closest && ep.target.closest("video"))
return;
dV();
});
return dW;
}
function addInlineLainScript(eq, er) {
const et = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let eu = 0;
let ew;
while ((ew = et.exec(er))) {
const ex = ew[0];
if (/^[@#]/.test(ex) && /[\p{L}\p{N}_.&\/]/u.test(ew.index > 0 ? er.charAt(ew.index - 1) : ""))
continue;
if (ew.index > eu)
eq.appendChild(document.createTextNode(er.slice(eu, ew.index)));
let ey;
if (ex.startsWith("||")) {
ey = document.createElement("span");
ey.className = "spoiler";
ey.textContent = ex.slice(2, -2);
ey.addEventListener("click", (ez) => {
ez.stopPropagation();
ey.classList.toggle("revealed");
});
}
else if (ex.startsWith("**")) {
ey = document.createElement("strong");
ey.textContent = ex.slice(2, -2);
}
else if (ex.startsWith("~~")) {
ey = document.createElement("s");
ey.textContent = ex.slice(2, -2);
}
else if (ex.startsWith("{{")) {
ey = document.createElement("code");
ey.textContent = ex.slice(2, -2);
}
else if (ex.startsWith("[")) {
const eA = ex.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
ey = document.createElement("a");
ey.href = eA[2];
ey.target = "_blank";
ey.rel = "noopener noreferrer";
ey.textContent = eA[1];
ey.addEventListener("click", (eB) => eB.stopPropagation());
}
else if (ex.startsWith("@") || ex.startsWith("#")) {
ey = document.createElement("a");
ey.href = "#";
ey.className = ex.startsWith("@") ? "mention" : "hashtag";
ey.textContent = ex;
ey.addEventListener("click", (eC) => {
eC.preventDefault();
eC.stopPropagation();
openTagPage(ex[0], ex.slice(1));
});
}
else {
ey = document.createElement("em");
ey.textContent = ex.slice(1, -1);
}
eq.appendChild(ey);
eu = ew.index + ex.length;
}
if (eu < er.length)
eq.appendChild(document.createTextNode(er.slice(eu)));
}
let nextCapsuleAt = 0;
function capsuleLocked(eD) {
const eE = capsuleOf(eD);
return !!eE && (Date.now() < eE.opens.getTime() || isSealed(eD));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eF, eG) => {
const eH = indexedDB.open("wiredKeys", 1);
eH.onupgradeneeded = () => eH.result.createObjectStore("keys");
eH.onsuccess = () => eF(eH.result);
eH.onerror = () => eG(eH.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eI = await openKeyDb();
const eJ = await new Promise((eK, eL) => {
const eM = eI.transaction("keys").objectStore("keys").get("capsule");
eM.onsuccess = () => eK(eM.result);
eM.onerror = () => eL(eM.error);
});
if (eJ)
return eJ;
const eN = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eO, eP) => {
const eQ = eI.transaction("keys", "readwrite");
eQ.objectStore("keys").put(eN, "capsule");
eQ.oncomplete = () => eO();
eQ.onerror = () => eP(eQ.error);
});
return eN;
})().catch((eR) => { capsuleKeyPromise = null; throw eR; });
}
return capsuleKeyPromise;
}
function bytesToB64(eS) {
let eT = "";
for (const eU of eS)
eT += String.fromCharCode(eU);
return btoa(eT);
}
function b64ToBytes(eV) {
return Uint8Array.from(atob(eV), (eW) => eW.charCodeAt(0));
}
function isSealed(eX) {
const eY = CAPSULE_RE.exec(eX || "");
return !!eY && eY[0].endsWith("\n") && eX.slice(eY[0].length).startsWith(SEAL_MARK);
}
async function sealText(eZ) {
const e_ = CAPSULE_RE.exec(eZ || "");
if (!e_ || !e_[0].endsWith("\n") || isSealed(eZ))
return eZ;
const e$ = e_[0].slice(0, -1);
const fa = await capsuleKey();
const fb = crypto.getRandomValues(new Uint8Array(12));
const fc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fb, additionalData: new TextEncoder().encode(e$), tagLength: 128 }, fa, new TextEncoder().encode(eZ.slice(e_[0].length))));
const fd = new Uint8Array(12 + fc.length);
fd.set(fb, 0);
fd.set(fc, 12);
return e$ + "\n" + SEAL_MARK + bytesToB64(fd);
}
async function openText(fe) {
if (!isSealed(fe))
return fe;
const ff = CAPSULE_RE.exec(fe);
const fg = ff[0].slice(0, -1);
try {
const fh = await capsuleKey();
const fi = b64ToBytes(fe.slice(ff[0].length + SEAL_MARK.length));
const fj = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fi.subarray(0, 12), additionalData: new TextEncoder().encode(fg), tagLength: 128 }, fh, fi.subarray(12));
return fg + "\n" + new TextDecoder().decode(fj);
}
catch {
return fe;
}
}
async function openPosts(fk) {
return Promise.all(fk.map(async (fl) => (fl.text ? Object.assign({}, fl, { text: await openText(fl.text) }) : fl)));
}
async function sealPosts(fm) {
try {
return await Promise.all(fm.map(async (fo) => (fo.text && capsuleOf(fo.text) ? Object.assign({}, fo, { text: await sealText(fo.text) }) : fo)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fp) {
const fq = capsuleOf(fp);
return fq ? fq.body : (fp || "");
}
function openTagPage(fs, ft) {
const fu = ft.toLowerCase();
document.querySelectorAll(".codeFull").forEach((fv) => fv.remove());
const fw = loadEntries().filter((fx) => fx.text && !capsuleLocked(fx.text) && tagsOf(visibleText(fx.text), fs).includes(fu)).reverse();
const fy = document.createElement("div");
fy.className = "mentionPage";
const fz = document.createElement("div");
fz.className = "scriptFileTitle";
fz.textContent = fs + ft + " \u00B7 " + fw.length + (fw.length === 1 ? t("postOne") : t("postMany"));
fy.appendChild(fz);
if (fw.length === 0) {
const fA = document.createElement("div");
fA.className = "scriptsEmpty";
fA.textContent = t("noPostsWith").replace("{x}", fs + ft);
fy.appendChild(fA);
}
for (const fB of fw) {
const fC = document.createElement("div");
fC.className = "mentionPost";
const fD = document.createElement("div");
fD.className = "time";
fD.textContent = timeOnScreen(fB.time) + (fB.edited ? " \u00B7 " + t("editedMark") : "");
const fE = document.createElement("div");
fE.className = "text";
renderLainScript(fE, visibleText(fB.text));
fC.append(fD, fE);
fy.appendChild(fC);
}
openFullPanel(fy);
}
const CODE_KEYWORDS = new Set(["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while", "bool", "true", "false", "NULL", "then", "elsif", "end", "when", "otherwise", "to", "downto", "repeat", "until", "func", "let", "var", "constant", "integer", "bits", "boolean", "enumeration", "record", "array", "type", "of", "in", "and", "or", "not", "assert", "TRUE", "FALSE", "DIV", "MOD", "EOR", "UNDEFINED", "UNPREDICTABLE", "IMPLEMENTATION_DEFINED", "SEE"]);
const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
function addSpan(fF, fG, fH) {
const fI = document.createElement("span");
fI.className = fG;
fI.textContent = fH;
fF.appendChild(fI);
}
function highlightCode(fJ, fK) {
CODE_TOKEN.lastIndex = 0;
let fL;
while ((fL = CODE_TOKEN.exec(fK)) !== null) {
const fM = fL[0];
const fN = fK.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
if (fM.startsWith("//") || fM.startsWith("/*")) {
addSpan(fJ, "token comment", fM);
}
else if (fM[0] === '"' || fM[0] === "'") {
const fO = fM.split(/(\\.)/);
fO.forEach(fP => {
if (!fP)
return;
addSpan(fJ, fP.startsWith("\\") ? "token regex" : "token string", fP);
});
}
else if (fM[0] === "#" || /^[ \t]+#/.test(fM)) {
const fQ = fM.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
addSpan(fJ, "token keyword", fQ[1]);
fQ[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(fR => {
if (!fR)
return;
addSpan(fJ, /^[<"]/.test(fR) ? "token string" : "", fR);
});
}
else if (/^\d/.test(fM)) {
addSpan(fJ, "token number", fM);
}
else if (/^[A-Za-z_]/.test(fM)) {
if (CODE_KEYWORDS.has(fM))
addSpan(fJ, "token keyword", fM);
else if (fN && fN[1] === "(")
addSpan(fJ, "token function", fM);
else
fJ.appendChild(document.createTextNode(fM));
}
else {
fJ.appendChild(document.createTextNode(fM));
}
}
}
const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
function codeBox(fS, fT) {
const fU = document.createElement("div");
fU.className = "md-codeBox";
const fV = document.createElement("div");
fV.className = "md-codeHead";
const fW = document.createElement("span");
fW.textContent = t("codeWord");
const fX = document.createElement("span");
fX.className = "md-codeTools";
const fY = document.createElement("button");
fY.type = "button";
fY.setAttribute("aria-label", t("copyCode"));
fY.innerHTML = CODE_ICON_COPY;
const fZ = document.createElement("button");
fZ.type = "button";
fZ.setAttribute("aria-label", t("showCodeFull"));
fZ.innerHTML = CODE_ICON_FULL;
fX.append(fY, fZ);
fV.append(fW, fX);
fU.append(fV, fS);
fY.addEventListener("click", async (f_) => {
f_.stopPropagation();
try {
await navigator.clipboard.writeText(fT.textContent);
fW.textContent = t("copied");
setTimeout(() => { fW.textContent = t("codeWord"); }, 1500);
}
catch { }
});
fZ.addEventListener("click", (f$) => {
f$.stopPropagation();
openCodeFull(fT);
});
return fU;
}
function openCodeFull(ga) {
const gb = document.createElement("div");
gb.className = "md-codeBox";
const gc = document.createElement("div");
gc.className = "md-codeHead";
const gd = document.createElement("span");
gd.textContent = t("codeWord");
const ge = document.createElement("span");
ge.className = "md-codeTools";
const gf = document.createElement("button");
gf.type = "button";
gf.setAttribute("aria-label", t("copyCode"));
gf.innerHTML = CODE_ICON_COPY;
gf.addEventListener("click", async () => {
try {
await navigator.clipboard.writeText(ga.textContent);
gd.textContent = t("copied");
setTimeout(() => { gd.textContent = t("codeWord"); }, 1500);
}
catch { }
});
ge.appendChild(gf);
gc.append(gd, ge);
const gg = document.createElement("pre");
gg.className = "md-code language-arm codeFullText";
gg.appendChild(ga.cloneNode(true));
gb.append(gc, gg);
openFullPanel(gb);
}
function openFullPanel(gh) {
const gi = document.createElement("div");
gi.className = "codeFull";
const gj = document.createElement("button");
gj.type = "button";
gj.className = "plus-btn";
gj.setAttribute("aria-label", t("close"));
gj.innerHTML = CODE_ICON_BACK;
gi.append(gj, gh);
gj.addEventListener("click", (gk) => { gk.stopPropagation(); gi.remove(); });
document.body.appendChild(gi);
}
function pngBlobOf(gl) {
return new Promise((gm, gn) => {
const go = new Image();
go.onload = () => {
const gp = document.createElement("canvas");
gp.width = go.naturalWidth;
gp.height = go.naturalHeight;
gp.getContext("2d").drawImage(go, 0, 0);
gp.toBlob((gq) => (gq ? gm(gq) : gn(new Error("no image"))), "image/png");
};
go.onerror = gn;
go.src = gl;
});
}
async function shareVideo(gr) {
const gs = await (await fetch(gr)).blob();
const gt = new File([gs], "wired-video.mp4", { type: gs.type || "video/mp4" });
if (navigator.canShare && navigator.canShare({ files: [gt] })) {
await navigator.share({ files: [gt], title: "Wired video" });
}
}
async function shareOrDownload(gu) {
if (navigator.canShare && navigator.canShare({ files: [gu] })) {
try {
await navigator.share({ files: [gu], title: gu.name });
return;
}
catch (gv) {
if (gv && gv.name === "AbortError")
return;
}
}
const gw = URL.createObjectURL(gu);
const gx = document.createElement("a");
gx.href = gw;
gx.download = gu.name;
document.body.appendChild(gx);
gx.click();
gx.remove();
setTimeout(() => URL.revokeObjectURL(gw), 1000);
}
async function downloadTextFile(gy) {
try {
let gz = gy.ls || null;
let gA = gz ? await LainDB.get(gz, "scripts") : undefined;
if (typeof gA === "string") {
gA = await openText(gA);
if (isSealed(gA))
return;
}
else {
gz = lsNameNow();
gA = gy.text;
await LainDB.put(gz, await sealText(gA), "scripts");
const gB = loadEntries();
const gC = gB.findIndex((gD) => gD.time === gy.time && gD.text === gy.text && !gD.photo && !gD.video && !gD.pdf);
if (gC >= 0) {
gB[gC].ls = gz;
saveEntries(gB);
}
}
await shareOrDownload(new File([gA], gz, { type: "text/plain" }));
}
catch {
errorMsg.textContent = t("couldNotDownload");
}
}
function postMediaFile(gE) {
const gF = safeMedia(gE.photo, "image");
if (gF)
return { src: gF, name: "picture" + extOf(gF, ".jpg"), label: "picture" };
const gG = safeMedia(gE.video, "video");
if (gG)
return { src: gG, name: "video" + extOf(gG, ".mp4"), label: "video" };
const gH = safePdf(gE.pdf);
if (gH)
return { src: gH, name: gE.pdfName || "document.pdf", label: "PDF" };
const gI = safeMedia(gE.audio, "audio");
if (gI)
return { src: gI, name: gE.audioName || "music" + extOf(gI, ".mp3"), label: "music" };
return null;
}
function fileOfMedia(gJ, gK) {
const gL = mediaInfo.has(gJ) ? mediaInfo.get(gJ).blob : dataUrlToBlob(gJ);
return new File([gL], gK, { type: mimeOf(gJ) });
}
function sharePost(gM) {
if (!navigator.share) {
errorMsg.textContent = t("sharingNotSupported");
return;
}
const gN = {};
if (gM.text)
gN.text = gM.text;
const gO = postMediaFile(gM);
if (gO) {
let gP = null;
try {
gP = fileOfMedia(gO.src, gO.name);
}
catch {
gP = null;
}
if (gP && navigator.canShare && navigator.canShare({ files: [gP] }))
gN.files = [gP];
else
errorMsg.textContent = t("cannotShareFile");
}
if (!gN.text && !gN.files)
return;
try {
navigator.share(gN).catch(() => { });
}
catch {
errorMsg.textContent = t("sharingNotSupported");
}
}
function downloadMediaFile(gQ, gR) {
let gS;
try {
gS = fileOfMedia(gQ, gR);
}
catch {
errorMsg.textContent = t("couldNotSaveFile");
return;
}
shareOrDownload(gS).catch(() => { errorMsg.textContent = t("couldNotSaveFile"); });
}
function userPostHeader(gT) {
const gU = document.createDocumentFragment();
const gV = safeMedia(gT.photo, "image");
const gW = safeMedia(gT.video, "video");
const gX = safePdf(gT.pdf);
const gY = safeMedia(gT.audio, "audio");
const gZ = document.createElement("div");
gZ.className = "userPostHeader";
const g_ = timeOnScreen(gT.time) + (gT.edited ? " \u00B7 " + t("editedMark") : "");
const g$ = document.createElement("span");
g$.className = "time";
g$.textContent = g_;
gZ.appendChild(g$);
if (gT.text || gV || gW || gX || gY) {
const ha = document.createElement("span");
ha.className = "md-codeTools";
const hb = document.createElement("button");
hb.type = "button";
hb.setAttribute("aria-label", gT.text ? t("copyPost") : gV ? t("copyPicture") : gW ? t("shareVideo") : gY ? t("shareMusic") : t("sharePdf"));
hb.innerHTML = CODE_ICON_COPY;
const hc = document.createElement("button");
hc.type = "button";
hc.setAttribute("aria-label", t("showPostFull"));
hc.innerHTML = CODE_ICON_FULL;
const hd = document.createElement("button");
hd.type = "button";
hd.setAttribute("aria-label", t("sharePost"));
hd.innerHTML = CODE_ICON_SHARE;
hd.addEventListener("click", (he) => {
he.stopPropagation();
sharePost(gT);
});
let hf = null;
const hg = postMediaFile(gT);
if (hg || gT.text) {
hf = document.createElement("button");
hf.type = "button";
hf.setAttribute("aria-label", hg ? t("downloadWord") + hg.label : t("downloadText"));
hf.innerHTML = CODE_ICON_DOWNLOAD;
hf.addEventListener("click", (hh) => {
hh.stopPropagation();
if (hg)
downloadMediaFile(hg.src, hg.name);
else
downloadTextFile(gT);
});
}
const hi = () => {
g$.textContent = t("copied");
setTimeout(() => { g$.textContent = g_; }, 1500);
};
hb.addEventListener("click", async (hj) => {
hj.stopPropagation();
try {
if (gT.text) {
await navigator.clipboard.writeText(gT.text);
hi();
}
else if (gV) {
await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(gV) })]);
hi();
}
else if (gW) {
await shareVideo(videoSrc(gW));
}
else if (gX) {
const hk = await (await fetch(gX)).blob();
await shareOrDownload(new File([hk], gT.pdfName || "document.pdf", { type: "application/pdf" }));
}
else if (gY) {
const hl = await (await fetch(gY)).blob();
await shareOrDownload(new File([hl], gT.audioName || "sound.mp3", { type: hl.type || "audio/mpeg" }));
}
}
catch { }
});
hc.addEventListener("click", (hn) => {
hn.stopPropagation();
if (gY) {
const ho = document.createElement("div");
ho.className = "codeFullStack";
ho.appendChild(audioCardFor(gT));
if (gT.text) {
const hp = document.createElement("div");
hp.className = "text";
renderLainScript(hp, visibleText(gT.text));
ho.appendChild(hp);
}
openFullPanel(ho);
return;
}
if (gW || gV) {
const hq = document.createElement("div");
hq.className = "codeFullStack";
if (gW) {
const hr = document.createElement("video");
hr.className = "codeFullMedia";
hr.controls = true;
hr.playsInline = true;
hr.src = videoSrc(gW);
hq.appendChild(hr);
}
else {
const hs = document.createElement("img");
hs.className = "codeFullMedia";
hs.alt = t("photoInPost");
hs.src = gV;
hq.appendChild(hs);
}
if (gT.text) {
const ht = document.createElement("div");
ht.className = "text";
renderLainScript(ht, visibleText(gT.text));
hq.appendChild(ht);
}
openFullPanel(hq);
}
else if (gT.text) {
const hu = document.createElement("div");
hu.className = "text";
renderLainScript(hu, visibleText(gT.text));
openFullPanel(hu);
}
else if (gX) {
openPdfData(gX);
}
});
const hv = mailHeaderButton(visibleText(gT.text));
const hw = blogHeaderButton(visibleText(gT.text));
ha.append(hd, hb, ...(hf ? [hf] : []), ...(hv ? [hv] : []), ...(hw ? [hw] : []), hc);
gU.toolsRow = ha;
}
const hx = document.createElement("div");
hx.className = "statRule headRule";
gU.append(gZ, hx);
return gU;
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
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(hO) {
return "mailto:" + encodeURIComponent(hO.to) + "?subject=" + encodeURIComponent(hO.subject) + "&body=" + encodeURIComponent(hO.body);
}
function mailHeaderButton(hP) {
const hQ = mailOf(hP);
if (!hQ || mailLinkOf(hQ).length > MAIL_LIMIT)
return null;
const hR = document.createElement("button");
hR.type = "button";
hR.className = "mailHeaderBtn";
hR.setAttribute("aria-label", t("sendMail"));
hR.innerHTML = MAIL_ICON;
hR.addEventListener("click", (hS) => {
hS.stopPropagation();
window.location.href = mailLinkOf(hQ);
});
return hR;
}
function mailWarningFor(hT) {
const hU = mailOf(hT);
if (!hU || mailLinkOf(hU).length <= MAIL_LIMIT)
return null;
const hV = document.createElement("div");
hV.className = "mailWarning";
hV.textContent = t("mailTooLong");
return hV;
}
function blogHeadFor(hW) {
const hX = document.createElement("div");
hX.className = "blogHead";
const hY = document.createElement("div");
hY.className = "blogTitle";
hY.textContent = hW.title;
const hZ = document.createElement("div");
hZ.className = "blogMeta";
const h_ = document.createElement("a");
h_.href = "#";
h_.className = "mention";
h_.textContent = hW.author;
h_.addEventListener("click", (h$) => {
h$.preventDefault();
h$.stopPropagation();
openTagPage("@", hW.author.slice(1));
});
const ia = document.createElement("span");
ia.textContent = " \u00B7 " + hW.date;
hZ.append(h_, ia);
hX.append(hY, hZ);
return hX;
}
function mailHeadFor(ib) {
const ic = document.createElement("div");
ic.className = "blogHead mailHead";
const ie = document.createElement("div");
ie.className = "blogTitle";
ie.textContent = ib.subject;
const ig = document.createElement("div");
ig.className = "blogMeta";
ig.textContent = ib.to;
ic.append(ie, ig);
return ic;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(ih) {
if (!blogOf(ih))
return null;
const ii = document.createElement("button");
ii.type = "button";
ii.className = "blogHeaderBtn";
ii.setAttribute("aria-label", t("blogPost"));
ii.innerHTML = BLOG_ICON;
return ii;
}
function linkPreviewFor(ij) {
const ik = /https:\/\/[^\s<>"']+/.exec(ij || "");
if (!ik)
return null;
const il = ik[0].replace(/[.,;:!?)]+$/, "");
let im = "";
try {
im = new URL(il).hostname;
}
catch (io) {
return null;
}
if (!im)
return null;
const ip = document.createElement("div");
ip.className = "linkPreview";
const iq = document.createElement("a");
iq.className = "linkPreviewPic";
iq.href = il;
iq.target = "_blank";
iq.rel = "noopener noreferrer";
iq.setAttribute("aria-label", t("openLink"));
const ir = document.createElement("img");
ir.src = "link-default.png";
ir.alt = "";
ir.width = 1200;
ir.height = 630;
ir.loading = "lazy";
iq.appendChild(ir);
const is = document.createElement("a");
is.className = "linkPreviewDomain";
is.href = il;
is.target = "_blank";
is.rel = "noopener noreferrer";
is.textContent = im;
ip.append(iq, is);
return ip;
}
function renderList(iu) {
stopAudioTrack();
const iw = iu || loadEntries();
nextCapsuleAt = Math.min(...iw.map((ix) => { const iy = capsuleOf(ix.text); return iy && Date.now() < iy.opens.getTime() ? iy.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iw.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iz = document.createDocumentFragment();
iw.map((iA, iB) => ({ e: iA, i: iB })).forEach(({ e: iC, i: iD }) => {
const iE = document.createElement("div");
iE.className = "entry";
const iF = capsuleOf(iC.text);
if (iF && capsuleLocked(iC.text)) {
const iG = isSealed(iC.text);
iE.classList.add("locked");
iE.appendChild(userPostHeader({ time: iC.time, edited: iC.edited }));
const iH = document.createElement("div");
iH.className = "capsuleNote";
iH.textContent = iG && Date.now() >= iF.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iF.opens);
iE.appendChild(iH);
iz.appendChild(makeSwipeable(iE, () => deleteEntry(iD), () => { if (!iG)
editEntry(iD); }));
return;
}
const iI = userPostHeader(Object.assign({}, iC, { text: visibleText(iC.text) }));
iE.appendChild(iI);
if (safeMedia(iC.photo, "image")) {
const iJ = document.createElement("img");
iJ.src = safeMedia(iC.photo, "image");
iJ.alt = t("photoInPost");
iJ.className = "postMedia";
iE.classList.add("hasMedia");
iE.appendChild(iJ);
}
if (safeMedia(iC.video, "video")) {
const iK = document.createElement("video");
iK.src = videoSrc(safeMedia(iC.video, "video"));
iK.controls = true;
iK.preload = "metadata";
if (safeMedia(iC.videoThumb, "image"))
iK.poster = safeMedia(iC.videoThumb, "image");
else
queuePoster(iK, safeMedia(iC.video, "video"));
iK.playsInline = true;
iK.className = "postVideo postMedia";
iE.classList.add("hasMedia");
iE.appendChild(iK);
}
const iL = pdfLinkFor(iC);
if (iL) {
iE.appendChild(pdfPreviewFor(iC));
iE.appendChild(iL);
}
const iM = audioCardFor(iC);
if (iM)
iE.appendChild(iM);
const iN = visibleText(iC.text);
if (!safeMedia(iC.photo, "image") && !safeMedia(iC.video, "video")) {
const iO = linkPreviewFor(iN);
if (iO)
iE.appendChild(iO);
}
if (iN) {
const iP = blogOf(iN);
const iQ = iP ? null : mailOf(iN);
if (iP)
iE.appendChild(blogHeadFor(iP));
else if (iQ)
iE.appendChild(mailHeadFor(iQ));
const iR = document.createElement("div");
iR.className = "text";
renderLainScript(iR, iP ? iP.body : iQ ? iQ.body : iN);
iE.appendChild(iR);
const iS = mailWarningFor(iN);
if (iS)
iE.appendChild(iS);
}
iE.appendChild(postToolsFooter(iI.toolsRow, iC, iD));
if (iC.emojis && iC.emojis.length) {
const iT = document.createElement("div");
iT.className = "emojis";
iT.textContent = iC.emojis.join(" ");
iE.appendChild(iT);
}
iz.appendChild(makeSwipeable(iE, () => deleteEntry(iD), () => editEntry(iD)));
});
postList.appendChild(iz);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iU) {
editArea.value = iU;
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
function editEntry(iV) {
const iW = loadEntries()[iV];
if (!iW)
return;
editIndex = iV;
const iX = [iW.text || "", ...(iW.emojis || [])].filter(Boolean).join(" ");
currentPhoto = iW.photo || null;
currentVideo = iW.video || null;
currentVideoThumb = safeMedia(iW.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(iW.pdf) || null;
currentPdfName = iW.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(iW.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: iW.audioName || "", title: iW.audioTitle || "", artist: iW.audioArtist || "", album: iW.audioAlbum || "", year: iW.audioYear || "", duration: iW.audioDuration || 0, cover: safeMedia(iW.audioCover, "image") || null } : null;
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
openEditor(iX);
}
function deleteEntry(iY) {
const iZ = loadEntries();
const i_ = iZ[iY];
iZ.splice(iY, 1);
const i$ = () => { if (i_ && i_.ls)
LainDB.del(i_.ls, "scripts").catch(() => { }); };
saveEntries(iZ, () => renderList(), i$);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const ja = messageBox.scrollHeight;
const jb = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(ja, jb) + "px";
messageBox.style.overflowY = ja > jb ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jc = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jc;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(jd) {
const je = jd || new Date();
const jf = je.toLocaleDateString("en-GB", { weekday: "short" });
const jg = je.toLocaleDateString("en-GB", { month: "short" });
const jh = je.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jf + " " + je.getDate() + ". " + jg + " " + je.getFullYear() + " @ " + jh;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(ji) { return ji.charAt(0).toUpperCase() + ji.slice(1); }
function dateTextOnScreen(jj) {
if (isEnglish())
return now(jj);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jj);
}
function timeOnScreen(jk) {
const jl = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jk || "");
const jm = jl ? MONTHS_EN.indexOf(jl[2]) : -1;
if (!jl || jm < 0 || isEnglish())
return jk;
const jn = (+jl[4] % 12) + (jl[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jl[3], jm, +jl[1], jn, +jl[5]));
}
function monthOnScreen(jo) {
if (isEnglish())
return MONTH_NAMES[jo];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jo, 1)));
}
function dayOnScreen(jp, jq, jr) {
if (isEnglish())
return jr + " " + MONTHS_EN[jq - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(jp, jq - 1, jr));
}
function shrinkPhoto(js) {
return new Promise((jt, ju) => {
const jv = URL.createObjectURL(js);
const jw = new Image();
jw.onload = () => {
const jx = 900;
const jy = Math.min(1, jx / Math.max(jw.width, jw.height));
const jz = document.createElement("canvas");
jz.width = Math.round(jw.width * jy);
jz.height = Math.round(jw.height * jy);
const jA = jz.getContext("2d");
jA.fillStyle = "#ffffff";
jA.fillRect(0, 0, jz.width, jz.height);
jA.drawImage(jw, 0, 0, jz.width, jz.height);
URL.revokeObjectURL(jv);
jt(jz.toDataURL("image/jpeg", 0.8));
};
jw.onerror = () => { URL.revokeObjectURL(jv); ju(); };
jw.src = jv;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jB = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jB && !searchOnlyEdited)
return;
const jC = loadEntries().map((jD, jE) => ({ e: jD, i: jE })).filter(({ e: jF }) => {
if (searchOnlyEdited && !jF.edited)
return false;
if (capsuleLocked(jF.text))
return false;
if (!jB)
return true;
const jG = jF.pdf ? " open pdf " + (jF.pdfName || "") : "";
const jH = jF.audio ? " " + [jF.audioTitle, jF.audioArtist, jF.audioAlbum].filter(Boolean).join(" ") : "";
const jI = ((jF.time || "") + " " + visibleText(jF.text) + " " + (jF.emojis || []).join(" ") + jG + jH).toLowerCase();
return jI.includes(jB);
});
if (jC.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jC.forEach(({ e: jJ, i: jK }) => {
const jL = document.createElement("div");
jL.className = "entry";
const jM = userPostHeader(Object.assign({}, jJ, { text: visibleText(jJ.text) }));
jL.appendChild(jM);
if (safeMedia(jJ.photo, "image")) {
const jN = document.createElement("img");
jN.src = safeMedia(jJ.photo, "image");
jN.alt = t("photoInPost");
jN.className = "postMedia";
jL.classList.add("hasMedia");
jL.appendChild(jN);
}
if (safeMedia(jJ.video, "video")) {
const jO = document.createElement("video");
jO.src = videoSrc(safeMedia(jJ.video, "video"));
jO.controls = true;
jO.preload = "metadata";
if (safeMedia(jJ.videoThumb, "image"))
jO.poster = safeMedia(jJ.videoThumb, "image");
else
queuePoster(jO, safeMedia(jJ.video, "video"));
jO.playsInline = true;
jO.className = "postVideo postMedia";
jL.classList.add("hasMedia");
jL.appendChild(jO);
}
const jP = pdfLinkFor(jJ);
if (jP) {
jL.appendChild(pdfPreviewFor(jJ));
jL.appendChild(jP);
}
const jQ = audioCardFor(jJ);
if (jQ)
jL.appendChild(jQ);
const jR = visibleText(jJ.text);
if (!safeMedia(jJ.photo, "image") && !safeMedia(jJ.video, "video")) {
const jS = linkPreviewFor(jR);
if (jS)
jL.appendChild(jS);
}
if (jR) {
const jT = blogOf(jR);
const jU = jT ? null : mailOf(jR);
if (jT)
jL.appendChild(blogHeadFor(jT));
else if (jU)
jL.appendChild(mailHeadFor(jU));
const jV = document.createElement("div");
jV.className = "text";
renderLainScript(jV, jT ? jT.body : jU ? jU.body : jR);
jL.appendChild(jV);
const jW = mailWarningFor(jR);
if (jW)
jL.appendChild(jW);
}
jL.appendChild(postToolsFooter(jM.toolsRow, jJ, jK));
if (jJ.emojis && jJ.emojis.length) {
const jX = document.createElement("div");
jX.className = "emojis";
jX.textContent = jJ.emojis.join(" ");
jL.appendChild(jX);
}
searchList.appendChild(makeSwipeable(jL, () => { deleteEntry(jK); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jK); }));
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
const jY = localStorage.getItem(THEME_KEY);
return jY && Object.prototype.hasOwnProperty.call(THEME_LOOK, jY) ? jY : null;
}
catch {
return null;
}
}
function currentMode() {
const jZ = document.documentElement.getAttribute("data-theme");
if (jZ)
return jZ;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(j_) {
const j$ = document.documentElement;
if (j_)
j$.setAttribute("data-theme", THEME_LOOK[j_]);
else
j$.removeAttribute("data-theme");
try {
if (j_)
localStorage.setItem(THEME_KEY, j_);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const ka = currentMode();
themeBtn.innerHTML = ka === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", ka === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = ka === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (kb) { }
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
navBtn.addEventListener("click", (kc) => {
kc.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(kd) {
return kd.slice(4, 8) + kd.slice(2, 4) + kd.slice(0, 2) + kd.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(ke, kf) {
const kg = (kh, ki) => ki.every((kj, kk) => ke[kh + kk] === kj);
const kl = (km, kn) => [...kn].every((ko, kp) => ke[km + kp] === ko.charCodeAt(0));
if (kf === "image/jpeg")
return kg(0, [0xff, 0xd8, 0xff]);
if (kf === "image/png")
return kg(0, [0x89, 0x50, 0x4e, 0x47]);
if (kf === "image/gif")
return kl(0, "GIF8");
if (kf === "image/webp")
return kl(0, "RIFF") && kl(8, "WEBP");
if (kf === "image/heic")
return kl(4, "ftyp");
if (kf === "application/pdf")
return kl(0, "%PDF");
if (kf === "video/webm")
return kg(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kf.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kq) => kl(4, kq));
return false;
}
function mediaEndingOf(kr) {
if (kr === "application/pdf")
return ".lpdf";
if (kr.startsWith("image/"))
return ".lpic";
if (kr.startsWith("video/"))
return ".lvideo";
if (kr.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(ks) {
const kt = ks.name.includes(".") ? ks.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(kt))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(kt))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const ku = MEDIA_MIME[kt];
if (!ku)
return null;
const kv = ku === "application/pdf" ? MAX_PDF_BYTES : ku.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(ku), mime: ku, max: kv, text: false };
}
async function renameLsFiles(kw) {
let kx = false;
const ky = new Map();
for (const kz of kw) {
if (typeof kz.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kz.ls))
continue;
const kA = kz.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kz.text);
if (kA === kz.ls)
continue;
ky.set(kz.ls, kA);
kz.ls = kA;
kx = true;
}
const kB = [];
for (const kC of ["scripts", "LainArchive"]) {
const kD = (await LainDB.keys(kC)).filter((kE) => /\.(ls|lt|lc)$/.test(kE) || (kC === "scripts" && ky.has(kE)));
for (const kF of kD) {
const kG = (kC === "scripts" && ky.get(kF)) || kF.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kH = await LainDB.get(kF, kC);
if (kH === undefined)
continue;
await LainDB.put(kG, kH, kC);
kB.push([kF, kC]);
kx = true;
}
}
if (kx)
await LainDB.put(POSTS_KEY, kw, "posts");
for (const [kI, kJ] of kB)
await LainDB.del(kI, kJ).catch(() => { });
}
async function renameMediaFiles() {
const kK = await LainDB.all("lm");
for (const [kL, kM] of kK) {
if (!kL.endsWith(".lm"))
continue;
const kN = mediaEndingOf(String((kM && kM.mime) || ""));
if (!kN)
continue;
const kO = kL.slice(0, -3) + kN;
await LainDB.put(kO, kM, "lm");
await LainDB.del(kL, "lm");
lsNames.add(kO);
}
}
function makeZip(kP) {
const kQ = new TextEncoder();
const kR = new Uint32Array(256);
for (let kS = 0; kS < 256; kS++) {
let kT = kS;
for (let kU = 0; kU < 8; kU++)
kT = kT & 1 ? 0xEDB88320 ^ (kT >>> 1) : kT >>> 1;
kR[kS] = kT >>> 0;
}
const kV = (kW) => {
let kX = 0xFFFFFFFF;
for (let kY = 0; kY < kW.length; kY++)
kX = kR[(kX ^ kW[kY]) & 0xFF] ^ (kX >>> 8);
return (kX ^ 0xFFFFFFFF) >>> 0;
};
const kZ = new Date();
const k_ = (kZ.getHours() << 11) | (kZ.getMinutes() << 5) | (kZ.getSeconds() >> 1);
const k$ = ((kZ.getFullYear() - 1980) << 9) | ((kZ.getMonth() + 1) << 5) | kZ.getDate();
const la = [];
const lb = [];
let lc = 0;
for (const ld of kP) {
const le = kQ.encode(ld.name);
const lf = kV(ld.data);
const lg = ld.data.length;
const lh = new DataView(new ArrayBuffer(30));
lh.setUint32(0, 0x04034b50, true);
lh.setUint16(4, 20, true);
lh.setUint16(6, 0x0800, true);
lh.setUint16(8, 0, true);
lh.setUint16(10, k_, true);
lh.setUint16(12, k$, true);
lh.setUint32(14, lf, true);
lh.setUint32(18, lg, true);
lh.setUint32(22, lg, true);
lh.setUint16(26, le.length, true);
lh.setUint16(28, 0, true);
la.push(new Uint8Array(lh.buffer), le, ld.data);
const lj = new DataView(new ArrayBuffer(46));
lj.setUint32(0, 0x02014b50, true);
lj.setUint16(4, 20, true);
lj.setUint16(6, 20, true);
lj.setUint16(8, 0x0800, true);
lj.setUint16(10, 0, true);
lj.setUint16(12, k_, true);
lj.setUint16(14, k$, true);
lj.setUint32(16, lf, true);
lj.setUint32(20, lg, true);
lj.setUint32(24, lg, true);
lj.setUint16(28, le.length, true);
lj.setUint16(30, 0, true);
lj.setUint16(32, 0, true);
lj.setUint16(34, 0, true);
lj.setUint16(36, 0, true);
lj.setUint32(38, 0, true);
lj.setUint32(42, lc, true);
lb.push(new Uint8Array(lj.buffer), le);
lc += 30 + le.length + lg;
}
const lk = lb.reduce((ll, ln) => ll + ln.length, 0);
const lo = new DataView(new ArrayBuffer(22));
lo.setUint32(0, 0x06054b50, true);
lo.setUint16(8, kP.length, true);
lo.setUint16(10, kP.length, true);
lo.setUint32(12, lk, true);
lo.setUint32(16, lc, true);
return new Blob([...la, ...lb, new Uint8Array(lo.buffer)], { type: "application/zip" });
}
async function bytesOf(lp) {
if (lp instanceof Blob)
return new Uint8Array(await lp.arrayBuffer());
return new Uint8Array(await (await fetch(lp)).arrayBuffer());
}
function extOf(lq, lr) {
const lt = mimeOf(lq);
if (!lt)
return lr;
const lu = lt.split("/")[1] || "bin";
return "." + lu.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lv, lw) {
const lx = [];
let ly = 0;
const lz = new TextEncoder();
const lA = "post_" + String(lw).padStart(4, "0");
if (lv.text)
lx.push(["posts/" + (lv.ls || lA + ".ltext"), lz.encode(await sealText(lv.text))]);
if (lv.photo && !safeMedia(lv.photo, "image"))
ly += 1;
else if (lv.photo)
lx.push(["posts/" + lA + "_picture" + extOf(lv.photo, ".jpg"), await bytesOf(lv.photo)]);
if (lv.video && !safeMedia(lv.video, "video"))
ly += 1;
else if (lv.video)
lx.push(["posts/" + lA + "_video" + extOf(lv.video, ".mp4"), await bytesOf(lv.video)]);
if (lv.audio && !safeMedia(lv.audio, "audio"))
ly += 1;
else if (lv.audio)
lx.push(["posts/" + lA + "_sound" + extOf(lv.audio, ".mp3"), await bytesOf(lv.audio)]);
if (lv.pdf && !safePdf(lv.pdf))
ly += 1;
else if (lv.pdf)
lx.push(["posts/" + lA + "_pdf.pdf", await bytesOf(lv.pdf)]);
return { files: lx, missing: ly };
}
async function backupFiles() {
const lB = [];
const lC = new TextEncoder();
const lD = loadEntries();
const lE = new Set(lD.map((lF) => lF.ls).filter(Boolean));
let lG = 0;
let lH = 0;
for (const lI of lD) {
lH += 1;
const lJ = await postEntriesOf(lI, lH);
lB.push(...lJ.files);
lG += lJ.missing;
}
for (const lK of ["scripts", "LainArchive", "lm"]) {
let lL = [];
try {
lL = await LainDB.all(lK);
}
catch {
lL = [];
}
for (const [lM, lN] of lL) {
if (lK === "scripts" && lE.has(lM))
continue;
if (lK === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lM))
continue;
const lO = typeof lN === "string" ? lC.encode(lN) : await bytesOf(lN.data);
lB.push(["ScriptFiles/" + lK + "/" + lM, lO]);
}
}
return { files: lB, missing: lG };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lP) {
if (lP.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lP.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lQ, lR, lS, lT) {
const lU = await crypto.subtle.importKey("raw", new TextEncoder().encode(lQ), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lR, iterations: lS, hash: "SHA-256" }, lU, { name: "AES-GCM", length: 256 }, false, [lT]);
}
async function encryptBackup(lV, lW) {
const lX = new Uint8Array(BACKUP_HEADER);
lX.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(lX.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(lX.subarray(12, 28));
crypto.getRandomValues(lX.subarray(28, 40));
const lY = await deriveBackupKey(lW, lX.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const lZ = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: lX.subarray(28, 40), additionalData: lX, tagLength: 128 }, lY, lV));
const l_ = new Uint8Array(BACKUP_HEADER + lZ.length);
l_.set(lX, 0);
l_.set(lZ, BACKUP_HEADER);
return l_;
}
async function decryptBackup(l$, ma) {
if (!isEncryptedBackup(l$))
throw new Error(t("notEncryptedBackup"));
const mb = new DataView(l$.buffer, l$.byteOffset, l$.byteLength);
const mc = mb.getUint32(8, false);
if (mc < BACKUP_MIN_ITERATIONS || mc > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const md = l$.subarray(0, BACKUP_HEADER);
const me = await deriveBackupKey(ma, l$.subarray(12, 28), mc, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: l$.subarray(28, 40), additionalData: md, tagLength: 128 }, me, l$.subarray(BACKUP_HEADER)));
}
catch {
const mf = new Error(t("wrongPassword"));
mf.wrongPassword = true;
throw mf;
}
}
function askDialog(mg) {
const mh = document.getElementById("dialogWrap");
const mi = document.getElementById("dialogCheck");
const mj = document.getElementById("dialogCheckRow");
const mk = document.getElementById("dialogPass");
const ml = document.getElementById("dialogPass2");
const mm = document.getElementById("dialogPassWrap");
const mn = document.getElementById("dialogPass2Wrap");
const mo = [[document.getElementById("dialogEye"), mk], [document.getElementById("dialogEye2"), ml]];
const mp = document.getElementById("dialogNote");
const mq = document.getElementById("dialogError");
const mr = document.getElementById("dialogOk");
const mt = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = mg.title;
document.getElementById("dialogText").textContent = mg.text;
document.getElementById("dialogCheckLabel").textContent = mg.checkLabel || "";
mj.hidden = !mg.checkLabel;
mi.checked = !!mg.checkDefault;
mr.textContent = mg.okLabel;
mt.textContent = t("cancel");
const mu = () => (mg.checkLabel ? mi.checked : true);
const mv = () => {
const mw = mu();
mk.disabled = !mw;
ml.disabled = !mw;
mm.hidden = !mw;
mn.hidden = !mw || !mg.passTwice;
if (!mw) {
mk.value = "";
ml.value = "";
}
mp.textContent = mg.checkLabel ? (mw ? mg.noteOn : mg.noteOff) : "";
mq.textContent = "";
};
const mx = () => mo.forEach(([my, mz]) => { mz.type = "password"; my.setAttribute("aria-pressed", "false"); my.setAttribute("aria-label", my === mo[0][0] ? t("showPassword") : t("showRepeated")); });
mx();
mv();
mq.textContent = mg.error || "";
return new Promise((mA) => {
const mB = () => mv();
const mC = (mD) => {
const [mE, mF] = mo.find(([mG]) => mG === mD.currentTarget);
const mH = mF.type === "password";
mF.type = mH ? "text" : "password";
mE.setAttribute("aria-pressed", mH ? "true" : "false");
mE.setAttribute("aria-label", (mE === mo[0][0] ? t(mH ? "hidePassword" : "showPassword") : t(mH ? "hideRepeated" : "showRepeated")));
};
const mI = () => {
if (!mu())
return mM({ password: "", encrypt: false });
if (mk.value.length < mg.minLength) {
mq.textContent = mg.tooShort;
return;
}
if (mg.passTwice && mk.value !== ml.value) {
mq.textContent = t("passwordsDoNotMatch");
return;
}
mM({ password: mk.value, encrypt: true });
};
const mJ = () => mM(null);
const mK = (mL) => {
if (mL.key === "Escape")
mJ();
else if (mL.key === "Enter" && mL.target.tagName === "INPUT")
mI();
};
const mM = (mN) => {
mh.hidden = true;
mo.forEach(([mO]) => mO.removeEventListener("click", mC));
mi.removeEventListener("change", mB);
mr.removeEventListener("click", mI);
mt.removeEventListener("click", mJ);
mh.removeEventListener("keydown", mK);
mk.value = "";
ml.value = "";
mx();
mA(mN);
};
mo.forEach(([mP]) => mP.addEventListener("click", mC));
mi.addEventListener("change", mB);
mr.addEventListener("click", mI);
mt.addEventListener("click", mJ);
mh.addEventListener("keydown", mK);
mh.hidden = false;
(mu() && !mm.hidden ? mk : mr).focus();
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
const mQ = await askDialog(BACKUP_DIALOG);
if (!mQ)
return;
try {
const { files: mR, missing: mS } = await backupFiles();
if (mR.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mS)
alert(t(mS === 1 ? "missingOne" : "missingMany").replace("{n}", mS));
const mT = new Date();
const mU = (mV) => String(mV).padStart(2, "0");
const mW = mU(mT.getDate()) + mU(mT.getMonth() + 1) + mT.getFullYear() + mU(mT.getHours()) + mU(mT.getMinutes()) + mU(mT.getSeconds());
const mX = makeZip(mR.map(([mY, mZ]) => ({ name: mY, data: mZ })));
let m_;
if (mQ.encrypt) {
const m$ = await encryptBackup(new Uint8Array(await mX.arrayBuffer()), mQ.password);
m_ = new File([m$], "lainBackup_" + mW + ".enc", { type: "application/octet-stream" });
}
else {
m_ = new File([mX], "lainBackup_" + mW + ".zip", { type: "application/zip" });
}
await shareOrDownload(m_);
}
catch (na) {
alert(t("backupFailed") + (na && na.message ? na.message : na));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(nb) {
const nc = new DataView(nb.buffer, nb.byteOffset, nb.byteLength);
const nd = 1024 * 1024 * 1024;
let ne = nd;
let nf = -1;
for (let ng = nb.length - 22; ng >= Math.max(0, nb.length - 22 - 65557); ng--) {
if (nc.getUint32(ng, true) === 0x06054b50) {
nf = ng;
break;
}
}
if (nf < 0)
throw new Error(t("notBackupZip"));
const nh = nc.getUint16(nf + 10, true);
let ni = nc.getUint32(nf + 16, true);
const nj = new TextDecoder();
const nk = new Map();
const nm = (nn, no) => { if (nn < 0 || nn + no > nb.length)
throw new Error(t("zipDamaged")); };
for (let np = 0; np < nh; np++) {
nm(ni, 46);
if (nc.getUint32(ni, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nq = nc.getUint16(ni + 10, true);
const nr = nc.getUint32(ni + 20, true);
const ns = nc.getUint32(ni + 24, true);
if (ns > ne)
throw new Error(t("backupTooLarge"));
const nt = nc.getUint16(ni + 28, true);
const nu = nc.getUint16(ni + 30, true);
const nv = nc.getUint16(ni + 32, true);
const nw = nc.getUint32(ni + 42, true);
nm(ni + 46, nt);
const nx = nj.decode(nb.subarray(ni + 46, ni + 46 + nt));
ni += 46 + nt + nu + nv;
nm(nw, 30);
if (nc.getUint32(nw, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const ny = nw + 30 + nc.getUint16(nw + 26, true) + nc.getUint16(nw + 28, true);
nm(ny, nr);
const nz = nb.subarray(ny, ny + nr);
if (nq === 0) {
ne -= nz.length;
nk.set(nx, nz);
}
else if (nq === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nA = new Blob([nz]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nB = [];
let nC = 0;
for (;;) {
const { done: nD, value: nE } = await nA.read();
if (nD)
break;
nC += nE.length;
if (nC > ns || nC > ne)
throw new Error(t("zipDamagedLarge"));
nB.push(nE);
}
ne -= nC;
const nF = new Uint8Array(nC);
let nG = 0;
for (const nH of nB) {
nF.set(nH, nG);
nG += nH.length;
}
nk.set(nx, nF);
}
else
throw new Error(t("compressionUnsupported"));
}
return nk;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nI) {
const nJ = nI.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nK) => signatureMatches(nJ, nK)) || null;
}
function backupMime(nL) {
const nM = nL.slice(nL.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nM] || "application/octet-stream";
}
function bytesToDataUrl(nN, nO) {
return new Promise((nP, nQ) => {
const nR = new FileReader();
nR.onload = () => nP(nR.result);
nR.onerror = () => nQ(nR.error);
nR.readAsDataURL(new Blob([nN], { type: nO }));
});
}
async function restoreBackup(nS) {
try {
let nT = new Uint8Array(await nS.arrayBuffer());
if (isEncryptedBackup(nT)) {
const nU = new DataView(nT.buffer, nT.byteOffset, nT.byteLength).getUint32(8, false);
if (nU < BACKUP_MIN_ITERATIONS || nU > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let nV = "";
for (;;) {
const nW = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: nV });
if (!nW)
return;
try {
nT = await decryptBackup(nT, nW.password);
break;
}
catch (nX) {
if (!nX.wrongPassword)
throw nX;
nV = nX.message;
}
}
}
const nY = await readZip(nT);
const nZ = loadEntries();
const n_ = new Set(nZ.map((n$) => n$.ls).filter(Boolean));
const oa = new TextDecoder();
const ob = [];
const oc = [];
const od = new Map();
const oe = [];
let of = 0;
const og = (oh) => {
if (!od.has(oh))
od.set(oh, { id: oh, text: "", media: {} });
return od.get(oh);
};
for (const [oi, oj] of nY) {
let ol;
if (oi.includes("..") || oi.startsWith("/")) {
of += 1;
continue;
}
if ((ol = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(oi))) {
const om = ol[1], oo = ol[2];
const op = new Date(+om.slice(4), +om.slice(2, 4) - 1, +om.slice(0, 2), +oo.slice(0, 2), +oo.slice(2, 4), +oo.slice(4, 6));
const oq = oa.decode(oj);
const or = await openText(oq);
const os = oi.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(or);
if (n_.has(os))
continue;
ob.push([os, oq]);
oc.push({ time: now(op), text: or, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: os });
}
else if ((ol = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(oi))) {
og(ol[1]).text = oa.decode(oj);
}
else if ((ol = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(oi))) {
og(ol[1]).media[ol[2]] = { bytes: oj, name: oi.slice(oi.lastIndexOf("/") + 1) };
}
else if ((ol = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(oi))) {
oe.push([ol[2], ol[1], oj]);
}
else {
of += 1;
}
}
const ot = [];
for (const ou of [...od.keys()].sort()) {
const ov = od.get(ou);
const ow = { time: now(), text: await openText(ov.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const ox = ov.media;
if (ox.picture)
ow.photo = await bytesToDataUrl(ox.picture.bytes, backupMime(ox.picture.name));
if (ox.video)
ow.video = await bytesToDataUrl(ox.video.bytes, backupMime(ox.video.name));
if (ox.sound) {
ow.audio = await bytesToDataUrl(ox.sound.bytes, backupMime(ox.sound.name));
ow.audioName = ox.sound.name;
}
if (ox.pdf) {
ow.pdf = await bytesToDataUrl(ox.pdf.bytes, "application/pdf");
ow.pdfName = "PDF from backup";
}
ot.push(ow);
}
let oy = 0;
for (const [oz, oA] of ob) {
await LainDB.put(oz, oA, "scripts");
oy += 1;
}
for (const [oB, oC, oD] of oe) {
let oE = oB;
if (oC !== "lm")
oE = oB.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oC === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oB))
continue;
const oF = sniffMime(oD) || backupMime(oB);
const oG = mediaEndingOf(oF);
if (!oG)
continue;
oE = oB.slice(0, oB.lastIndexOf(".")) + oG;
}
const oH = await LainDB.get(oE, oC).catch(() => undefined);
if (oH !== undefined)
continue;
if (oC === "lm") {
const oI = sniffMime(oD) || backupMime(oB);
await LainDB.put(oE, { mime: oI, data: new Blob([oD], { type: oI }) }, "lm");
}
else
await LainDB.put(oE, oa.decode(oD), oC);
oy += 1;
}
const oJ = [...oc, ...ot];
if (oJ.length > 0) {
if (!saveEntries(nZ.concat(oJ), () => renderList()))
return;
renderList();
}
const oK = [];
oK.push(t(oJ.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oJ.length));
oK.push(t(oy === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oy));
if (of)
oK.push(t(of === 1 ? "skippedOne" : "skippedMany").replace("{n}", of));
alert(oK.join(", ") + ".");
}
catch (oL) {
alert(t("restoreFailed") + (oL && oL.message ? oL.message : oL));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oM = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oM)
restoreBackup(oM);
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
const fileSvg = (oN) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + oN + "</svg>";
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
function fileIconOf(oO) {
const oP = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(oO);
const oQ = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
return oQ[oP ? oP[1] : ""] || "archive";
}
function iconSpan(oR) {
const oS = document.createElement("span");
oS.className = "fileIcon";
oS.setAttribute("aria-hidden", "true");
oS.innerHTML = FILE_ICONS[oR];
return oS;
}
function mediaValue(oT, oU) {
return { mime: mimeOf(oT) || oU, data: oT };
}
const lmAddresses = new Map();
function lmAddress(oV, oW) {
if (!lmAddresses.has(oV)) {
const oX = URL.createObjectURL(oW);
lmAddresses.set(oV, oX);
mediaInfo.set(oX, { key: oV, mime: oW.type, blob: oW });
}
return lmAddresses.get(oV);
}
function codeBlocksOf(oY) {
const oZ = String(oY || "").split("\n");
const o_ = [];
for (let o$ = 0; o$ < oZ.length; o$++) {
if (oZ[o$].trim() !== "{{")
continue;
const pa = oZ.findIndex((pb, pc) => pc > o$ && pb.trim() === "}}");
if (pa > o$) {
o_.push(oZ.slice(o$ + 1, pa).join("\n"));
o$ = pa;
}
}
return o_;
}
async function backupEntryOf(pd, pe, pf) {
const pg = SCRIPT_GROUPS[pd];
const ph = new TextEncoder();
if (pe.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pe, ph.encode(await sealText(String(pf)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pe))
return ["ScriptFiles/lm/" + pe, await bytesOf(pf.data)];
const pi = await LainDB.get(pe, pg.store).catch(() => undefined);
if (pi === undefined || pi === null)
return null;
if (typeof pi === "string") {
const pj = pg.store === "scripts" && loadEntries().some((pk) => pk.ls === pe);
return [(pj ? "posts/" : "ScriptFiles/" + pg.store + "/") + pe, ph.encode(pi)];
}
return ["ScriptFiles/" + pg.store + "/" + pe, await bytesOf(pi.data)];
}
async function groupRows(pl) {
const pm = SCRIPT_GROUPS[pl];
let pn = [];
try {
pn = await LainDB.all(pm.store);
}
catch {
pn = [];
}
if (pm.ending)
pn = pn.filter(([po]) => po.endsWith(pm.ending));
const pp = new Set(loadEntries().filter((pq) => pq.ls && capsuleLocked(pq.text)).map((pr) => pr.ls));
pn = pn.filter(([ps]) => !pp.has(ps));
pn = await Promise.all(pn.map(async ([pu, pv]) => [pu, typeof pv === "string" ? await openText(pv) : pv]));
pn = pn.map(([pw, py]) => [pw, py && py.data instanceof Blob ? { mime: py.mime, data: lmAddress(pw, py.data) } : py]);
pn.sort((pz, pA) => (lsSortKey(pz[0]) < lsSortKey(pA[0]) ? 1 : -1));
const pB = pm.fromPosts;
if (!pB)
return pn;
const pC = [];
for (const pD of loadEntries().reverse()) {
if (capsuleLocked(pD.text))
continue;
const pE = pD.time || "";
if (pB === "code") {
codeBlocksOf(pD.text).forEach((pF) => pC.push(["Code in post " + pE + ".lcode", pF]));
continue;
}
if (pB === "picture" && safeMedia(pD.photo, "image"))
pC.push(["Picture in post " + pE + ".lpic", mediaValue(pD.photo, "image/jpeg")]);
if (pB === "video" && safeMedia(pD.video, "video"))
pC.push(["Video in post " + pE + ".lvideo", Object.assign(mediaValue(pD.video, "video/mp4"), { thumb: pD.videoThumb || null })]);
if (pB === "pdf" && safePdf(pD.pdf))
pC.push(["PDF in post " + pE + ".lpdf", mediaValue(pD.pdf, "application/pdf")]);
if (pB === "music" && safeMedia(pD.audio, "audio"))
pC.push(["Music in post " + pE + ".lmusic", Object.assign(mediaValue(pD.audio, "audio/mpeg"), { thumb: pD.audioCover || null })]);
}
return [...pC, ...pn];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pG, pH) => {
pG.forEach((pI) => {
if (!pI.isIntersecting)
return;
pH.unobserve(pI.target);
pI.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pJ, pK) {
return new Promise((pL, pM) => {
const pN = new Image();
pN.onload = () => {
const pO = Math.min(1, pK / Math.max(pN.width, pN.height));
const pP = document.createElement("canvas");
pP.width = Math.max(1, Math.round(pN.width * pO));
pP.height = Math.max(1, Math.round(pN.height * pO));
pP.getContext("2d").drawImage(pN, 0, 0, pP.width, pP.height);
pL(pP.toDataURL("image/jpeg", 0.8));
};
pN.onerror = () => pM(new Error("no picture"));
pN.src = pJ;
});
}
function thumbOf(pQ) {
if (!thumbCache.has(pQ.data)) {
const pR = String(pQ.mime || "");
let pS;
if (pR.startsWith("image/"))
pS = Promise.resolve(pQ.data);
else if (pR.startsWith("video/"))
pS = pQ.thumb ? Promise.resolve(pQ.thumb) : posterFor(pQ.data).catch(() => videoPlaceholder());
else if (pR.startsWith("audio/"))
pS = pQ.thumb ? Promise.resolve(pQ.thumb) : audioPlaceholder();
else
pS = lainPdfCache.has(pQ.data) ? Promise.resolve(lainPdfCache.get(pQ.data)) : renderFirstPage(pQ.data).then((pT) => { lainPdfCache.set(pQ.data, pT); return pT; });
const pU = pS.then((pV) => scaleTo(pV, 120));
pU.catch(() => thumbCache.delete(pQ.data));
thumbCache.set(pQ.data, pU);
}
return thumbCache.get(pQ.data);
}
function makeThumb(pW) {
const pX = document.createElement("div");
pX.className = "scriptThumb";
pX.setAttribute("aria-hidden", "true");
const pY = String(pW.mime || "").startsWith("video/") ? t("kindVideo") : String(pW.mime || "").startsWith("image/") ? t("kindPicture") : String(pW.mime || "").startsWith("audio/") ? t("music") : "PDF";
pX.__run = () => {
thumbOf(pW).then((pZ) => {
const p_ = document.createElement("img");
p_.alt = "";
p_.src = pZ;
pX.replaceChildren(p_);
}).catch(() => { pX.textContent = pY; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(pX);
else
pX.__run();
return pX;
}
function previewOf(p$, qa) {
if (typeof qa === "object") {
const qb = String(qa.mime || "");
return qb.startsWith("video/") ? t("kindVideo") : qb.startsWith("image/") ? t("kindPicture") : qb.startsWith("audio/") ? t("music") : "PDF";
}
const qc = String(qa).split("\n").map((qd) => qd.trim()).filter((qe) => qe && qe !== "{{" && qe !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qf = qc || "(empty)";
return p$.endsWith(".lcode") ? t("codeColon") + qf : qf;
}
async function groupSendEntries(qg) {
const qh = [];
for (const [qi, qj] of await groupRows(qg)) {
const qk = await backupEntryOf(qg, qi, qj);
if (qk)
qh.push(qk);
}
return qh;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const ql of Object.keys(SCRIPT_GROUPS)) {
const qm = (await groupRows(ql)).length;
const qn = document.createElement("div");
qn.className = "scriptGroup groupRow";
const qo = document.createElement("button");
qo.type = "button";
qo.className = "groupOpen";
qo.append(iconSpan(GROUP_ICON[ql]), document.createTextNode(SCRIPT_GROUPS[ql].title + " (" + qm + ")"));
qo.addEventListener("click", () => { scriptsGroup = ql; fillScripts(); });
const qp = document.createElement("button");
qp.type = "button";
qp.className = "groupSend";
qp.setAttribute("aria-label", t("sendToDevice"));
qp.innerHTML = CODE_ICON_SEND;
qp.addEventListener("click", () => openSendDevice(() => groupSendEntries(ql)));
qn.append(qo, qp);
scriptsList.appendChild(qn);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qq = await groupRows(scriptsGroup);
if (qq.length === 0) {
const qs = document.createElement("div");
qs.className = "scriptsEmpty";
qs.textContent = t("noFilesHere");
scriptsList.appendChild(qs);
}
let qt = null;
let qu = null;
for (const [qv, qw] of qq) {
const qx = dayOf(qv);
if (qx) {
if (qx.y !== qt) {
const qy = document.createElement("div");
qy.className = "yearMark";
qy.textContent = String(qx.y);
scriptsList.appendChild(qy);
qt = qx.y;
qu = null;
}
const qz = qx.y * 10000 + qx.m * 100 + qx.d;
if (qz !== qu) {
const qA = document.createElement("div");
qA.className = "dayMark";
qA.textContent = dayOnScreen(qx.y, qx.m, qx.d);
scriptsList.appendChild(qA);
qu = qz;
}
}
const qB = typeof qw === "object";
const qC = document.createElement("div");
qC.className = qB ? "scriptRow mediaRow" : "scriptRow";
const qD = document.createElement("div");
qD.className = "scriptMain";
qD.addEventListener("click", () => {
if (qB)
openMediaFile(qv, qw);
else
openScriptFile(qv, qw);
});
const qE = document.createElement("div");
qE.className = "scriptPreview";
qE.textContent = previewOf(qv, qw);
const qF = document.createElement("span");
qF.className = "scriptName";
const qG = document.createElement("span");
qG.className = "scriptFileName";
qG.textContent = qv;
qF.append(qG, iconSpan(fileIconOf(qv)));
qD.append(qE, qF);
const qH = document.createElement("span");
qH.className = "md-codeTools";
const qI = document.createElement("button");
qI.type = "button";
qI.setAttribute("aria-label", t("downloadWord") + qv);
qI.innerHTML = CODE_ICON_DOWNLOAD;
qI.addEventListener("click", async () => {
if (qB) {
const qJ = await (await fetch(qw.data)).blob();
shareOrDownload(new File([qJ], qv, { type: qw.mime }));
}
else {
shareOrDownload(new File([qw], qv, { type: "text/plain" }));
}
});
qH.appendChild(qI);
if (qB)
qC.append(makeThumb(qw));
qC.append(qD, qH);
scriptsList.appendChild(qC);
}
}
function openScriptFile(qK, qL) {
const qM = document.createElement("div");
qM.className = "text";
const qN = document.createElement("div");
qN.className = "scriptFileTitle";
qN.textContent = qK;
qM.appendChild(qN);
if (qK.endsWith(".lcode")) {
const qO = document.createElement("code");
qO.textContent = String(qL);
const qP = document.createElement("pre");
qP.className = "md-code language-arm";
qP.appendChild(qO);
qM.appendChild(codeBox(qP, qO));
}
else {
renderLainScript(qM, String(qL));
}
openFullPanel(qM);
}
function openMediaFile(qQ, qR) {
const qS = document.createElement("div");
qS.className = "text";
const qT = document.createElement("div");
qT.className = "scriptFileTitle";
qT.textContent = qQ;
qS.appendChild(qT);
const qU = safeMedia(qR.data, "image");
const qV = safeMedia(qR.data, "video");
const qW = safeMedia(qR.data, "audio");
const qX = safePdf(qR.data);
if (qR.mime.startsWith("video/") && qV) {
const qY = document.createElement("video");
qY.className = "codeFullMedia";
qY.controls = true;
qY.playsInline = true;
qY.src = videoSrc(qV);
qS.appendChild(qY);
}
else if (qR.mime.startsWith("image/") && qU) {
const qZ = document.createElement("img");
qZ.className = "codeFullMedia";
qZ.alt = qQ;
qZ.src = qU;
qS.appendChild(qZ);
}
else if (qR.mime.startsWith("audio/") && qW) {
const q_ = document.createElement("audio");
q_.controls = true;
q_.src = videoSrc(qW);
qS.appendChild(q_);
}
else if (qR.mime === "application/pdf" && qX) {
const q$ = document.createElement("iframe");
q$.className = "scriptPdf";
q$.title = qQ;
q$.src = qX;
qS.appendChild(q$);
}
else {
const ra = document.createElement("p");
ra.textContent = t("fileNotShown");
qS.appendChild(ra);
}
openFullPanel(qS);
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
const rb = txtInput.files[0];
txtInput.value = "";
if (!rb)
return;
scriptsMsg.textContent = "";
const rc = fileKind(rb);
if (!rc) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rb.size > rc.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(rc.max / (1024 * 1024) * 10) / 10);
return;
}
if (rc.text) {
const rd = new Uint8Array(await rb.slice(0, 8192).arrayBuffer());
if (rd.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rb.slice(0, 16).arrayBuffer()), rc.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", rc.mime);
return;
}
try {
const re = lsNameNow(rc.ext);
if (!rc.text) {
await LainDB.put(re, { mime: rc.mime, data: new Blob([rb], { type: rc.mime }) }, "lm");
}
else {
await LainDB.put(re, await rb.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rf) => {
rf.stopPropagation();
const rg = plusMenu.hidden;
plusMenu.hidden = !rg;
plusBtn.setAttribute("aria-expanded", String(rg));
closeSettings();
});
plusMenu.addEventListener("click", (rh) => {
if (rh.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (ri) => {
if (!plusMenu.contains(ri.target) && ri.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const rj = document.getElementById("capsuleWrap");
const rk = document.getElementById("capsuleDate");
const rl = document.getElementById("capsuleTime");
const rm = document.getElementById("capsuleError");
const rn = document.getElementById("capsuleOk");
const ro = document.getElementById("capsuleRemove");
const rp = document.getElementById("capsuleCancel");
const rq = capsuleOf(messageBox.value);
rk.value = (rq ? rq.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rl.value = rq && rq.hasTime ? rq.opens.toTimeString().slice(0, 5) : "00:00";
ro.hidden = !rq;
rm.textContent = "";
const rr = () => {
rj.hidden = true;
rn.removeEventListener("click", rs);
ro.removeEventListener("click", rv);
rp.removeEventListener("click", rr);
};
const rs = () => {
const rt = visibleText(messageBox.value);
if (!rt.trim()) {
rm.textContent = t("writeThenTime");
return;
}
const ru = new Date(rk.value + "T" + (rl.value || "00:00"));
if (!rk.value || isNaN(ru.getTime())) {
rm.textContent = t("chooseDate");
return;
}
if (ru.getTime() <= Date.now()) {
rm.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rk.value + (rl.value ? " " + rl.value : "") + "]\n" + rt;
messageBox.dispatchEvent(new Event("input"));
rr();
};
const rv = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rr();
};
rn.addEventListener("click", rs);
ro.addEventListener("click", rv);
rp.addEventListener("click", rr);
rj.hidden = false;
rk.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(rw) {
const rx = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(rw || "");
if (!rx)
return null;
const ry = MONTH_NAMES.findIndex((rz) => rz.slice(0, 3) === rx[2].slice(0, 3));
return ry < 0 ? null : { year: +rx[3], month: ry };
}
function bookEl(rA, rB, rC) {
const rD = document.createElement(rA);
if (rB)
rD.className = rB;
if (rC !== undefined)
rD.textContent = rC;
return rD;
}
async function printMonthlyBook(rE) {
const [rF, rG] = rE.split("-").map(Number);
const rH = loadEntries().filter((rI) => {
const rJ = monthOfTime(rI.time);
return rJ && rJ.year === rF && rJ.month === rG - 1 && !capsuleLocked(rI.text);
});
const rK = document.getElementById("bookError");
if (!rH.length) {
rK.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rG - 1)).replace("{y}", rF);
return false;
}
const rL = document.getElementById("bookView");
rL.textContent = "";
const rM = bookEl("div", "bookCover");
rM.appendChild(bookEl("h1", "", "Wired"));
rM.appendChild(bookEl("h2", "", monthOnScreen(rG - 1) + " " + rF));
rM.appendChild(bookEl("p", "", rH.length + (rH.length === 1 ? t("postOne") : t("postMany"))));
rL.appendChild(rM);
const rN = [];
for (const rO of rH) {
const rP = bookEl("div", "bookPost");
rP.appendChild(bookEl("div", "bookDate", timeOnScreen(rO.time)));
const rQ = visibleText(rO.text);
if (rQ)
rP.appendChild(bookEl("div", "bookText", rQ));
const rR = safeMedia(rO.photo, "image");
if (rR) {
const rS = document.createElement("img");
rS.src = rR;
rS.alt = t("photoFromPost");
rN.push(rS);
rP.appendChild(rS);
}
const rT = [];
if (safeMedia(rO.video, "video"))
rT.push(t("videoNotPrinted"));
if (safeMedia(rO.audio, "audio"))
rT.push(t("musicNotPrinted"));
if (safePdf(rO.pdf))
rT.push(t("pdfNotPrinted"));
if (rT.length)
rP.appendChild(bookEl("div", "bookNote", rT.join(" \u00B7 ")));
rL.appendChild(rP);
}
await Promise.all(rN.map((rU) => (rU.decode ? rU.decode().catch(() => { }) : Promise.resolve())));
const rV = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rL.textContent = "";
window.removeEventListener("afterprint", rV);
};
window.addEventListener("afterprint", rV);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const rW = document.getElementById("bookWrap");
const rX = document.getElementById("bookMonth");
const rY = document.getElementById("bookError");
const rZ = document.getElementById("bookOk");
const r_ = document.getElementById("bookCancel");
const r$ = new Date();
rX.value = r$.getFullYear() + "-" + String(r$.getMonth() + 1).padStart(2, "0");
rY.textContent = "";
rW.hidden = false;
const sa = () => {
rW.hidden = true;
rZ.removeEventListener("click", sb);
r_.removeEventListener("click", sa);
};
const sb = async () => {
if (!rX.value) {
rY.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(rX.value))
sa();
};
rZ.addEventListener("click", sb);
r_.addEventListener("click", sa);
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
function durationText(sc) {
const sd = Math.max(0, Math.round(sc));
if (sd < 60)
return t("lessThanMinute");
const se = Math.floor(sd / 3600);
const sf = Math.round((sd % 3600) / 60);
const sg = (sh, si, sj) => (sh === 1 ? t(si) : t(sj)).replace("{n}", sh);
if (se === 0)
return sg(sf, "aboutMinuteOne", "aboutMinuteMany");
const sk = sf === 60 ? [se + 1, 0] : [se, sf];
return sg(sk[0], "aboutHourOne", "aboutHourMany") + (sk[1] ? " " + sg(sk[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sl, sm) {
const sn = makeZip(sm.map(([so, sp]) => ({ name: so, data: sp })));
const sq = await encryptBackup(new Uint8Array(await sn.arrayBuffer()), sl);
const sr = Array.from(crypto.getRandomValues(new Uint8Array(6)), (ss) => "0123456789abcdefghijklmnopqrstuvwxyz"[ss % 36]).join("");
return { bytes: sq, session: sr };
}
function buildCodes(st, su) {
const { bytes: sv, session: sw } = st;
const sx = Math.max(1, Math.ceil(sv.length / TRANSFER_CHUNK));
const sy = [];
for (let sz = 0; sz < sx; sz++) {
const sA = su === null
? "WIRED2|" + sw + "|" + (sz + 1) + "|" + sx + "|"
: "WIRED3|" + sw + "|" + (sz + 1) + "|" + sx + "|" + su + "|";
const sB = new TextEncoder().encode(sA);
const sC = sv.subarray(sz * TRANSFER_CHUNK, (sz + 1) * TRANSFER_CHUNK);
const sD = new Uint8Array(sB.length + sC.length);
sD.set(sB, 0);
sD.set(sC, sB.length);
sy.push(sD);
}
let sE = 0;
for (const sF of sy)
sE = Math.max(sE, makeQr(sF).getModuleCount());
sy.typeNumber = (sE - 17) / 4;
return sy;
}
function clockText(sG) {
const sH = Math.max(0, Math.round(sG));
const sI = Math.floor(sH / 60);
const sJ = sH % 60;
if (sI === 0)
return t("secOnly").replace("{s}", sJ);
return t("minSec").replace("{m}", sI).replace("{s}", sJ);
}
function makeQr(sK, sL = 0) {
let sM = "";
for (const sN of sK)
sM += String.fromCharCode(sN);
const sO = qrcode(sL, "L");
sO.addData(sM, "Byte");
sO.make();
return sO;
}
function codeImage(sP, sQ) {
return makeQr(sP, sQ).createDataURL(6, 4);
}
function codePixels(sR, sS, sT) {
const sU = sR.getModuleCount();
const sV = new Uint8Array(sT * sT);
const sW = Math.floor((sT - sU * sS) / 2);
for (let sX = 0; sX < sU; sX++) {
for (let sY = 0; sY < sU; sY++) {
if (!sR.isDark(sX, sY))
continue;
for (let sZ = 0; sZ < sS; sZ++) {
const s_ = (sW + sX * sS + sZ) * sT + sW + sY * sS;
sV.fill(1, s_, s_ + sS);
}
}
}
return sV;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((s$) => new Promise((ta, tb) => {
const tc = document.createElement("script");
tc.src = s$;
tc.onload = ta;
tc.onerror = () => tb(new Error("Could not load " + s$));
document.head.appendChild(tc);
}))).catch((td) => { qrLibsReady = null; throw td; });
}
return qrLibsReady;
}
async function openSendDevice(te) {
const tf = typeof te === "function" ? te : null;
closeSettings();
const tg = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!tg)
return;
let th;
let ti;
try {
await loadQrLibs();
const tj = tf ? await tf() : (await backupFiles()).files;
if (tj.length === 0) {
alert(t("noFilesBackup"));
return;
}
th = await sealBackup(tg.password, tj);
ti = buildCodes(th, null);
}
catch (tk) {
alert(t("couldNotMakeCodes") + (tk && tk.message ? tk.message : tk));
return;
}
if (ti.length > 400 && !confirm(t("confirmTransfer").replace("{n}", ti.length).replace("{t}", durationText(ti.length / TRANSFER_START_FPS))))
return;
scriptsOverlay.hidden = true;
const tl = document.getElementById("transferView");
const tm = document.getElementById("transferImg");
const tn = document.getElementById("transferCount");
const tp = document.getElementById("transferTestInfo");
const tq = document.getElementById("transferPlay");
const tr = document.getElementById("transferTest");
const ts = document.getElementById("transferGif");
const tt = document.getElementById("transferVideo");
const tu = document.getElementById("transferFps");
const tv = document.getElementById("transferFpsValue");
const tw = document.getElementById("transferEstimate");
const ty = ti.reduce((tz, tA) => tz + tA.length, 0) / ti.length / 1000;
let tB = TRANSFER_START_FPS;
let tC = 0;
let tD = null;
let tE = -1;
let tF = ti;
let tG = new Map();
const tH = (tI) => {
if (!tG.has(tI))
tG.set(tI, codeImage(tF[tI], tF.typeNumber));
return tG.get(tI);
};
const tJ = () => {
tn.textContent = t("frameLine").replace("{i}", tC + 1).replace("{n}", tF.length).replace("{kb}", (tB * ty).toFixed(1)).replace("{t}", clockText(tF.length / tB));
tv.textContent = tB + " fps";
tw.textContent = t(ti.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(ti.length / tB)).replace("{n}", ti.length);
if (tE >= 0)
tp.textContent = t("testStep").replace("{k}", tE + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tB);
};
const tK = (tL) => {
if (tL >= tF.length && tE >= 0) {
tQ();
return;
}
tC = (tL + tF.length) % tF.length;
tm.src = tH(tC);
if (tC === tF.length - 1) {
ts.hidden = false;
tt.hidden = t$().length === 0;
}
tJ();
};
const tM = (tN) => {
tq.innerHTML = tN ? ICON_PAUSE : ICON_PLAY;
tq.setAttribute("aria-label", t(tN ? "pause" : "play"));
};
const tO = () => {
clearInterval(tD);
tD = setInterval(() => tK(tC + 1), 1000 / tB);
tM(true);
};
const tP = () => {
clearInterval(tD);
tD = null;
tM(false);
};
const tQ = () => {
tE++;
if (tE >= TEST_SPEEDS.length) {
tR(true);
return;
}
tB = TEST_SPEEDS[tE];
tu.value = tB;
tF = buildCodes(th, tB);
tG = new Map();
tK(0);
tO();
};
const tR = (tS) => {
tE = -1;
tF = ti;
tG = new Map();
tB = TRANSFER_START_FPS;
tu.value = tB;
tP();
tr.textContent = t("speedTest");
tK(0);
tp.hidden = !tS;
tp.textContent = tS ? t("testDone") : "";
};
const tT = () => {
tp.hidden = false;
tr.textContent = t("stopTest");
tE = -1;
tQ();
};
const tU = () => {
tP();
tE = -1;
tl.hidden = true;
tm.removeAttribute("src");
ts.hidden = true;
tt.hidden = true;
tp.hidden = true;
tr.textContent = t("speedTest");
};
const tV = async () => {
ts.disabled = true;
ts.textContent = t("preparingGif");
try {
await loadQrLibs();
const tW = (makeQr(ti[0], ti.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const tX = await encodeGif(tW, tW, ti.length, Math.max(2, Math.round(100 / tB)), (tY) => codePixels(makeQr(ti[tY], ti.typeNumber), TRANSFER_GIF_SCALE, tW));
uz(tX, "wired-" + th.session + ".gif");
}
catch (tZ) {
alert(t("couldNotMakeGif") + (tZ && tZ.message ? tZ.message : tZ));
}
finally {
ts.disabled = false;
ts.textContent = t("downloadGif");
}
};
const t_ = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function t$() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return t_.filter((ua) => MediaRecorder.isTypeSupported(ua));
}
const ub = async () => {
const uc = t$();
if (uc.length === 0) {
alert(t("videoUnsupported"));
return;
}
tt.disabled = true;
tt.textContent = t("preparingVideo");
try {
await loadQrLibs();
const ud = (makeQr(ti[0], ti.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const ue = document.createElement("canvas");
ue.width = ud;
ue.height = ud;
const uf = ue.getContext("2d");
const ug = uf.createImageData(ud, ud);
let uh = null;
let ui = null;
for (const uj of uc) {
try {
uh = new MediaRecorder(ue.captureStream(tB), { mimeType: uj, videoBitsPerSecond: 8000000 });
ui = uj;
break;
}
catch { }
}
if (!uh)
throw new Error(t("videoUnsupported"));
const uk = [];
uh.ondataavailable = (ul) => { if (ul.data && ul.data.size)
uk.push(ul.data); };
const um = new Promise((un) => { uh.onstop = un; });
uh.start();
const uo = 1000 / tB;
const up = performance.now();
for (let uq = 0; uq < ti.length; uq++) {
await new Promise((ur) => setTimeout(ur, Math.max(0, up + uq * uo - performance.now())));
const us = codePixels(makeQr(ti[uq], ti.typeNumber), TRANSFER_VIDEO_SCALE, ud);
const ut = ug.data;
for (let uu = 0; uu < us.length; uu++) {
const uv = us[uu] ? 0 : 255;
ut[uu * 4] = uv;
ut[uu * 4 + 1] = uv;
ut[uu * 4 + 2] = uv;
ut[uu * 4 + 3] = 255;
}
uf.putImageData(ug, 0, 0);
}
await new Promise((uw) => setTimeout(uw, uo));
uh.stop();
await um;
const ux = ui.startsWith("video/mp4") ? "mp4" : "webm";
uz(new Blob(uk, { type: ui.split(";")[0] }), "wired-" + th.session + "." + ux);
}
catch (uy) {
alert(t("couldNotMakeVideo") + (uy && uy.message ? uy.message : uy));
}
finally {
tt.disabled = false;
tt.textContent = t("downloadVideo");
}
};
const uz = (uA, uB) => {
const uC = URL.createObjectURL(uA);
const uD = document.createElement("a");
uD.href = uC;
uD.download = uB;
document.body.appendChild(uD);
uD.click();
uD.remove();
setTimeout(() => URL.revokeObjectURL(uC), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tK(tC - 1);
document.getElementById("transferNext").onclick = () => tK(tC + 1);
tq.onclick = () => (tD ? tP() : tO());
tr.onclick = () => (tE >= 0 ? tR(false) : tT());
tu.oninput = () => {
if (tE >= 0) {
tu.value = tB;
return;
}
tB = Number(tu.value);
tJ();
if (tD)
tO();
};
ts.onclick = tV;
tt.onclick = ub;
document.getElementById("transferClose").onclick = tU;
tl.hidden = false;
ts.hidden = true;
tt.hidden = true;
tp.hidden = true;
tu.min = TRANSFER_MIN_FPS;
tu.max = TRANSFER_MAX_FPS;
tu.value = TRANSFER_START_FPS;
tK(0);
tO();
}
async function openReceiveDevice() {
closeSettings();
const uE = document.getElementById("receiveView");
const uF = document.getElementById("receiveVideo");
const uG = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uH) {
alert(t("cannotUseCamera"));
return;
}
let uI;
try {
uI = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uJ = document.createElement("canvas");
const uK = uJ.getContext("2d", { willReadFrequently: true });
const uL = new Map();
let uM = 0;
let uN = null;
let uO = 0;
let uP = true;
const uQ = () => {
uP = false;
uI.getTracks().forEach((uR) => uR.stop());
uF.srcObject = null;
uE.hidden = true;
};
document.getElementById("receiveClose").onclick = uQ;
const uS = async () => {
uQ();
let uT;
try {
const uU = [...uL.keys()].sort((uV, uW) => uV - uW).map((uX) => uL.get(uX));
uT = new Uint8Array(uU.reduce((uY, uZ) => uY + uZ.length, 0));
let u_ = 0;
for (const u$ of uU) {
uT.set(u$, u_);
u_ += u$.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uT], "transfer.enc", { type: "application/octet-stream" }));
};
const va = [];
let vb = null;
const vc = () => {
const vd = document.getElementById("receivePasses");
vd.replaceChildren();
for (const ve of va) {
if (!ve.ended || ve.firstIndex !== 1)
continue;
const vf = Math.max(0.001, (ve.last - ve.first) / 1000);
const vg = ve.seen.size > 1 ? (ve.seen.size - 1) / vf : 0;
const vh = document.createElement("li");
vh.textContent = t("passStats")
.replace("{f}", ve.fps ? ve.fps + " fps" : t("speedNotMarked"))
.replace("{r}", ve.seen.size)
.replace("{n}", uO)
.replace("{m}", uO - ve.seen.size)
.replace("{s}", vg.toFixed(1));
vd.appendChild(vh);
}
};
const vi = (vj, vk) => {
const vl = Date.now();
if (!vb || vj < vb.lastIndex) {
if (vb)
vb.ended = true;
vb = { fps: vk, seen: new Set(), first: vl, last: vl, lastIndex: 0, firstIndex: vj, ended: false };
va.push(vb);
vc();
}
if (vk !== null)
vb.fps = vk;
if (vb.seen.has(vj))
return;
vb.seen.add(vj);
vb.lastIndex = vj;
vb.last = vl;
};
const vm = () => {
if (!vb || vb.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", va.length)
.replace("{r}", vb.seen.size)
.replace("{n}", uO)
.replace("{m}", vb.lastIndex - vb.seen.size);
};
const vn = (vo) => {
const vp = Uint8Array.from(vo);
const vq = new TextDecoder().decode(vp.subarray(0, 48));
const vr = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vq);
const vs = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vq);
const vt = vr || vs;
if (!vt)
return;
const vu = vs ? +vt[4] : null;
const vw = +vt[2];
const vx = +vt[3];
if (uN === null) {
uN = vt[1];
uO = vx;
}
else if (vt[1] !== uN) {
uG.textContent = t("anotherSet");
return;
}
if (vx !== uO || vw < 1 || vw > uO)
return;
vi(vw, vu);
vm();
if (uL.has(vw))
return;
uL.set(vw, Uint8Array.from(vp.subarray(vt[0].length)));
if (uL.size === 1)
uM = Date.now();
const vy = (Date.now() - uM) / 1000;
const vz = uL.size >= 3 && uL.size < uO ? " " + t("aboutLeft").replace("{t}", durationText((uO - uL.size) * vy / uL.size)) : "";
uG.textContent = t("receivedText").replace("{k}", uL.size).replace("{n}", uO) + vz;
if (uL.size === uO && !document.getElementById("receiveMeasure").checked)
uS();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uE.hidden = false;
uG.textContent = t("lookingForCodes");
uF.srcObject = uI;
try {
await uF.play();
}
catch { }
const vA = () => {
if (!uP)
return;
if (uF.readyState >= 2 && uF.videoWidth) {
const vB = Math.min(1, 640 / uF.videoWidth);
uJ.width = Math.round(uF.videoWidth * vB);
uJ.height = Math.round(uF.videoHeight * vB);
uK.drawImage(uF, 0, 0, uJ.width, uJ.height);
const vC = uK.getImageData(0, 0, uJ.width, uJ.height);
const vD = jsQR(vC.data, vC.width, vC.height);
if (vD && vD.binaryData)
vn(vD.binaryData);
}
setTimeout(vA, SCAN_INTERVAL_MS);
};
vA();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vE) => {
if (vE.target.closest(".langRow"))
return;
if (vE.target.closest("a[download]"))
return;
if (vE.target.closest("a[href$='.html']"))
return;
if (vE.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vF = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vF)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vF);
});
fileInput.addEventListener("change", async () => {
const vG = fileInput.files && fileInput.files[0];
if (!vG)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vG.type === "application/pdf") {
if (vG.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vG);
currentPdfName = vG.name;
previewPdfName.textContent = vG.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vG)) {
await attachSound(vG);
return;
}
if (vG.type.startsWith("video/")) {
if (vG.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vH = await fileToDataUrl(vG);
let vI = null;
try {
vI = await withTimeout(videoThumbnail(vG), 5000);
}
catch {
vI = null;
}
currentVideo = vH;
currentVideoThumb = vI;
previewVideo.src = videoSrc(vH);
if (vI)
previewVideo.poster = vI;
else {
previewVideo.removeAttribute("poster");
posterFor(vH).catch(() => videoPlaceholder()).then((vJ) => { if (currentVideo === vH)
previewVideo.poster = vJ; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vG);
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
const vK = messageBox.value.trim();
if (!vK && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vL = loadEntries();
if (editIndex !== null && !vL[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vM = composerDraft();
const vN = Object.assign({ time: now(), text: vK, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vO = editIndex !== null ? vL[editIndex] : null;
let vP = null;
if (editIndex !== null && vL[editIndex]) {
const vQ = vL[editIndex];
const vR = (vQ.text || "") !== (vK || "") || (vQ.photo || null) !== (currentPhoto || null) || (vQ.video || null) !== (currentVideo || null) || (vQ.pdf || null) !== (currentPdf || null) || (vQ.audio || null) !== (currentAudio || null);
if (vR) {
vN.edited = true;
vL[editIndex] = vN;
vP = vO;
}
}
else {
vL.push(vN);
}
if (vL.includes(vN) && !!vK && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vN.ls = lsNameNow(textEndingOf(vK));
if (!saveEntries(vL, () => { restoreDraft(vM); renderList(); }))
return false;
if (vL.includes(vN) && (vN.ls || vP))
keepTextFile(vN, vP);
clearComposer();
renderList(vL);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vS) {
editIndex = vS.editIndex;
messageBox.value = vS.text;
currentPhoto = vS.photo;
currentVideo = vS.video;
currentVideoThumb = vS.videoThumb;
currentPdf = vS.pdf;
currentPdfName = vS.pdfName;
currentAudio = vS.audio;
currentAudioMeta = vS.audioMeta;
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
openEditor(vS.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vT) => {
for (const vU of vT)
for (const vV of vU)
lsNames.add(vV);
}).catch(() => { });
async function moveMediaToBlobs(vW) {
for (const vX of vW) {
if (typeof vX[1] !== "string" || !vX[1].startsWith("data:"))
continue;
vX[1] = dataUrlToBlob(vX[1]);
await LainDB.put(vX[0], vX[1]).catch(() => { });
}
let vY = [];
try {
vY = await LainDB.all("lm");
}
catch {
vY = [];
}
for (const [vZ, v_] of vY) {
if (!v_ || typeof v_.data !== "string" || !v_.data.startsWith("data:"))
continue;
await LainDB.put(vZ, { mime: v_.mime, data: dataUrlToBlob(v_.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (v$) => {
if (v$) {
mediaOk = true;
await moveMediaToBlobs(v$);
for (const [wa, wb] of v$) {
if (wb instanceof Blob)
addMedia(wa, wb);
}
}
try {
await startPosts(v$);
}
catch {
postsBackend = "local";
}
renderList();
});
