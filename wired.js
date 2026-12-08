const APP_VERSION = "0.1.251";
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
const w = o ? o.height : window.innerHeight;
const z = o ? o.offsetTop : 0;
const A = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
const B = document.documentElement.style;
if (B.getPropertyValue("--app-h") !== w + "px")
B.setProperty("--app-h", w + "px");
if (B.getPropertyValue("--app-top") !== z + "px")
B.setProperty("--app-top", z + "px");
if (window.scrollX || window.scrollY)
window.scrollTo(0, 0);
if (A)
postList.scrollTop = postList.scrollHeight;
}
if (window.visualViewport) {
window.visualViewport.addEventListener("resize", fitToViewport);
window.visualViewport.addEventListener("scroll", fitToViewport);
}
window.addEventListener("resize", fitToViewport);
document.addEventListener("focusin", (C) => {
if (C.target.closest && C.target.closest(".dialogBox"))
setTimeout(() => C.target.scrollIntoView({ block: "center" }), 350);
});
let stickToBottom = true;
postList.addEventListener("scroll", () => {
stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
}, { passive: true });
postList.addEventListener("load", (D) => {
if (D.target.tagName === "IMG" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
postList.addEventListener("loadedmetadata", (E) => {
if (E.target.tagName === "VIDEO" && stickToBottom)
postList.scrollTop = postList.scrollHeight;
}, true);
let tapScrollKeep = null;
postList.addEventListener("pointerdown", (F) => {
tapScrollKeep = F.target.closest && F.target.closest("button") ? postList.scrollTop : null;
}, true);
postList.addEventListener("click", (G) => {
if (tapScrollKeep !== null && G.target.closest && G.target.closest("button"))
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
function fileToDataUrl(I) {
return new Promise((J, K) => {
const L = new FileReader();
L.onload = () => J(L.result);
L.onerror = K;
L.readAsDataURL(I);
});
}
let editIndex = null;
const LEGACY_KEY = "kurznachrichten_test";
function convertLegacyEntry(N) {
return {
time: N.time,
text: N.text,
emojis: N.emojis || [],
photo: N.photo || null,
video: N.video || null,
edited: !!N.edited
};
}
const LainDB = window.LainDB || { ready: Promise.resolve(null), put: () => Promise.reject(new Error("no LainDB")), del: () => Promise.resolve(), get: () => Promise.resolve(undefined), keys: () => Promise.resolve([]), move: () => Promise.resolve(), all: () => Promise.resolve([]) };
const VIDEO_REF = "lainDB:";
const MEDIA_FIELDS = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
const mediaUrls = new Map();
const mediaInfo = new Map();
const pendingMedia = [];
let mediaOk = false;
function mimeOf(O) {
if (O instanceof Blob)
return O.type;
if (mediaInfo.has(O))
return mediaInfo.get(O).mime;
const P = /^data:([^;,]+)/.exec(String(O));
return P ? P[1] : "";
}
function dataUrlToBlob(Q) {
const R = atob(Q.slice(Q.indexOf(",") + 1));
const T = new Uint8Array(R.length);
for (let U = 0; U < R.length; U++)
T[U] = R.charCodeAt(U);
return new Blob([T], { type: mimeOf(Q) });
}
function addMedia(V, X) {
const Y = URL.createObjectURL(X);
mediaUrls.set(V, Y);
mediaInfo.set(Y, { key: V, mime: X.type, blob: X });
return Y;
}
function keyForMedia(Z) {
if (mediaInfo.has(Z))
return mediaInfo.get(Z).key;
const _ = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const $ = dataUrlToBlob(Z);
addMedia(_, $);
pendingMedia.push(LainDB.put(_, $).then(() => true, () => false));
return _;
}
function flushMedia() {
return Promise.all(pendingMedia.splice(0)).then((aa) => aa.every(Boolean));
}
const lsNames = new Set();
function lsNameNow(ab = ".ltext") {
const ac = new Date();
const ad = (ae) => String(ae).padStart(2, "0");
const af = ad(ac.getDate()) + ad(ac.getMonth() + 1) + ac.getFullYear() + ad(ac.getHours()) + ad(ac.getMinutes()) + ad(ac.getSeconds());
let ag = af + ab;
for (let ah = 2; lsNames.has(ag); ah++)
ag = af + "-" + ah + ab;
lsNames.add(ag);
return ag;
}
function keepTextFile(ai, aj) {
const ak = aj ? aj.ls : null;
if (ak)
LainDB.move(ak, "scripts", "LainArchive").catch(() => { });
if (ai.ls)
sealText(ai.text).then((al) => LainDB.put(ai.ls, al, "scripts")).catch(() => { });
}
function resolveMedia(am) {
for (const an of am) {
for (const ao of MEDIA_FIELDS) {
if (typeof an[ao] === "string" && an[ao].startsWith(VIDEO_REF)) {
const ap = mediaUrls.get(an[ao].slice(VIDEO_REF.length));
if (ap)
an[ao] = ap;
}
}
}
return am;
}
function mediaRefsOf(aq) {
let ar = aq;
for (const as of MEDIA_FIELDS) {
const au = aq[as];
if (typeof au !== "string" || !(au.startsWith("data:") || mediaInfo.has(au)))
continue;
ar = Object.assign({}, ar, { [as]: VIDEO_REF + keyForMedia(au) });
}
return ar;
}
function mediaKeysIn(av) {
const aw = new Set();
for (const ax of av) {
for (const ay of MEDIA_FIELDS) {
if (typeof ax[ay] === "string" && ax[ay].startsWith(VIDEO_REF))
aw.add(ax[ay].slice(VIDEO_REF.length));
}
}
return aw;
}
function removeUnusedMedia() {
const az = mediaKeysIn(postsCache);
for (const [aA, aB] of [...mediaUrls]) {
if (az.has(aA))
continue;
URL.revokeObjectURL(aB);
mediaInfo.delete(aB);
mediaUrls.delete(aA);
LainDB.del(aA).catch(() => { });
}
}
let storageUnreadable = false;
const POSTS_KEY = "list";
let postsBackend = "none";
let postsCache = [];
function readLocalPosts() {
const aC = localStorage.getItem(KEY);
if (aC !== null) {
const aD = JSON.parse(aC);
if (!Array.isArray(aD))
throw new Error("posts are not a list");
return aD;
}
const aE = localStorage.getItem(LEGACY_KEY);
if (aE === null)
return [];
return JSON.parse(aE).map(convertLegacyEntry);
}
async function startPosts(aF) {
if (aF === null) {
postsBackend = "local";
return;
}
let aG = await LainDB.get(POSTS_KEY, "posts");
const aH = !Array.isArray(aG);
if (aH)
aG = readLocalPosts();
const aI = aG;
if (mediaOk)
aG = aG.map((aJ) => mediaRefsOf(aJ));
const aK = aG.some((aL, aM) => aL !== aI[aM]);
if (aH || aK) {
const aN = (await flushMedia()) && (await sealPosts(aG).then((aO) => LainDB.put(POSTS_KEY, aO, "posts")).then(() => true, () => false));
if (!aN) {
if (aH)
throw new Error("media");
aG = aI;
errorMsg.textContent = t("errMediaUpdate");
}
else if (aH) {
const aP = await LainDB.get(POSTS_KEY, "posts");
if (Array.isArray(aP) && aP.length === aG.length && localStorage.getItem(KEY) !== null) {
localStorage.removeItem(KEY);
}
}
}
await renameLsFiles(aG).catch(() => { });
await renameMediaFiles().catch(() => { });
postsCache = await openPosts(aG);
postsBackend = "db";
}
function loadEntries() {
if (postsBackend === "db")
return resolveMedia(postsCache.map((aQ) => Object.assign({}, aQ)));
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
function saveEntries(aR, aS, aT) {
if (storageUnreadable)
return false;
if (postsBackend === "none") {
errorMsg.textContent = t("stillLoading");
return false;
}
const aU = aR.map((aV) => (mediaOk ? mediaRefsOf(aV) : aV));
if (postsBackend === "db") {
const aW = postsCache;
postsCache = aU;
flushMedia().then((aX) => {
if (!aX)
throw new Error("media");
return sealPosts(aU);
}).then((aY) => LainDB.put(POSTS_KEY, aY, "posts")).then(() => { if (mediaOk)
removeUnusedMedia(); if (aT)
aT(); }).catch((aZ) => {
const a_ = postsCache === aU;
if (a_)
postsCache = aW;
if (a_ && aS)
aS();
errorMsg.textContent = aZ.message === "media" ? t("errMedia")
: aZ.message === "seal" ? t("errSeal")
: t("errStorage");
});
}
else {
try {
localStorage.setItem(KEY, JSON.stringify(aU));
}
catch {
errorMsg.textContent = t("errStorage");
return false;
}
if (aT)
aT();
}
return true;
}
function safeMedia(a$, ba) {
if (typeof a$ !== "string")
return "";
if (mediaInfo.has(a$))
return mimeOf(a$).startsWith(ba + "/") ? a$ : "";
return a$.startsWith("data:" + ba + "/") ? a$ : "";
}
function postToolsFooter(bb, bc, bd) {
const be = document.createDocumentFragment();
if (!bb)
return be;
if (bc) {
const bf = document.createElement("button");
bf.type = "button";
bf.setAttribute("aria-label", t("sendToDevice"));
bf.innerHTML = CODE_ICON_SEND;
for (const bg of ["pointerdown", "pointerup", "touchstart", "touchend"])
bf.addEventListener(bg, (bh) => bh.stopPropagation());
bf.addEventListener("click", (bi) => {
bi.stopPropagation();
openSendDevice(async () => (await postEntriesOf(bc, bd + 1)).files);
});
bb.appendChild(bf);
}
const bj = document.createElement("div");
bj.className = "statRule";
const bk = document.createElement("div");
bk.className = "postToolsFooter";
bk.appendChild(bb);
be.append(bj, bk);
return be;
}
function safePdf(bl) {
if (typeof bl !== "string")
return "";
if (mediaInfo.has(bl))
return mimeOf(bl) === "application/pdf" ? bl : "";
return bl.startsWith("data:application/pdf;") ? bl : "";
}
const videoAddresses = new Map();
function videoSrc(bm) {
if (mediaInfo.has(bm))
return bm;
if (videoAddresses.has(bm))
return videoAddresses.get(bm);
const bn = atob(bm.slice(bm.indexOf(",") + 1));
const bo = new Uint8Array(bn.length);
for (let bp = 0; bp < bn.length; bp++)
bo[bp] = bn.charCodeAt(bp);
const bq = URL.createObjectURL(new Blob([bo], { type: bm.slice(5, bm.indexOf(";")) }));
videoAddresses.set(bm, bq);
return bq;
}
function withTimeout(br, bs) {
return new Promise((bt, bu) => {
const bv = setTimeout(() => bu(new Error("timeout")), bs);
br.then((bw) => { clearTimeout(bv); bt(bw); }, (bx) => { clearTimeout(bv); bu(bx); });
});
}
function isTrustedVideoSrc(by) {
try {
return new URL(by, window.location.href).protocol === "blob:";
}
catch (bz) {
return false;
}
}
function videoFrame(bA) {
return new Promise((bB, bC) => {
const bD = document.createElement("video");
bD.muted = true;
bD.playsInline = true;
bD.preload = "auto";
bD.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(bD);
let bE = null;
const bF = (bG, bH) => { clearTimeout(bE); bD.remove(); bG(bH); };
bE = setTimeout(() => bF(bC, new Error("timeout")), 8000);
let bI = false;
const bJ = () => {
if (bI)
return;
bI = true;
bD.currentTime = 0.1;
};
bD.onloadedmetadata = bJ;
bD.onloadeddata = bJ;
bD.onseeked = () => {
try {
const bK = Math.min(1, 480 / Math.max(bD.videoWidth, bD.videoHeight, 1));
const bL = document.createElement("canvas");
bL.width = Math.max(1, Math.round(bD.videoWidth * bK));
bL.height = Math.max(1, Math.round(bD.videoHeight * bK));
bL.getContext("2d").drawImage(bD, 0, 0, bL.width, bL.height);
bF(bB, bL.toDataURL("image/jpeg", 0.8));
}
catch (bM) {
bF(bC, bM);
}
};
bD.onerror = () => bF(bC, new Error("no video"));
if (!isTrustedVideoSrc(bA)) {
bF(bC, new Error("invalid video src"));
return;
}
bD.src = bA;
});
}
function videoThumbnail(bN) {
const bO = URL.createObjectURL(bN);
return videoFrame(bO).finally(() => URL.revokeObjectURL(bO));
}
function blankPicture(bP, bQ) {
return new Promise((bR) => {
const bS = document.createElement("canvas");
bS.width = bP;
bS.height = bQ;
const bT = bS.getContext("2d");
bT.fillStyle = "#000000";
bT.fillRect(0, 0, bP, bQ);
const bU = Math.round(bQ * 0.156), bV = Math.round(bQ * 0.044);
const bW = new Image();
bW.onload = () => { bT.drawImage(bW, bP - bU - bV, bV, bU, bU); bR(bS.toDataURL("image/jpeg", 0.85)); };
bW.onerror = () => bR(bS.toDataURL("image/jpeg", 0.85));
bW.src = "icon-180.png";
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
function posterFor(bX) {
if (!posterCache.has(bX))
posterCache.set(bX, videoFrame(videoSrc(bX)));
return posterCache.get(bX);
}
function makePoster(bY) {
const bZ = posterSource.get(bY);
if (!bZ)
return;
posterFor(bZ).catch(() => videoPlaceholder()).then((b_) => { bY.poster = b_; }).catch(() => { });
}
const posterObserver = "IntersectionObserver" in window
? new IntersectionObserver((b$, ca) => {
b$.forEach((cb) => {
if (!cb.isIntersecting)
return;
ca.unobserve(cb.target);
makePoster(cb.target);
});
}, { root: postList, rootMargin: "300px" })
: null;
function queuePoster(cc, ce) {
if (!ce)
return;
posterSource.set(cc, ce);
if (posterObserver)
posterObserver.observe(cc);
else
makePoster(cc);
}
const lainPdfCache = new Map();
async function renderFirstPage(cf) {
const cg = await import("./lainpdf.mjs");
cg.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
const ch = await bytesOf(cf);
const ci = await cg.getDocument({ data: ch }).promise;
const cj = await ci.getPage(1);
const ck = cj.getViewport({ scale: 1 });
const cl = cj.getViewport({ scale: 900 / ck.width });
const cm = document.createElement("canvas");
cm.width = Math.round(cl.width);
cm.height = Math.round(cl.height);
await cj.render({ canvasContext: cm.getContext("2d"), viewport: cl }).promise;
if (typeof ci.destroy === "function")
ci.destroy();
return cm.toDataURL("image/jpeg", 0.85);
}
function pdfPreviewFor(cn) {
const co = safePdf(cn.pdf);
const cp = document.createElement("img");
cp.alt = t("firstPdfPage");
cp.className = "postImage";
if (lainPdfCache.has(co)) {
cp.src = lainPdfCache.get(co);
}
else {
renderFirstPage(co).then((cq) => {
lainPdfCache.set(co, cq);
cp.src = cq;
}).catch(() => {
cp.style.display = "none";
});
}
return cp;
}
function openPdfData(cr) {
try {
if (mediaInfo.has(cr)) {
if (!window.open(cr, "_blank"))
errorMsg.textContent = t("allowPopups");
return;
}
const cs = Uint8Array.from(atob(cr.slice(cr.indexOf(",") + 1)), (ct) => ct.charCodeAt(0));
const cu = URL.createObjectURL(new Blob([cs], { type: "application/pdf" }));
if (!window.open(cu, "_blank"))
errorMsg.textContent = t("allowPopups");
setTimeout(() => URL.revokeObjectURL(cu), 300000);
}
catch {
errorMsg.textContent = t("couldNotOpenPdf");
}
}
function pdfLinkFor(cv) {
const cw = safePdf(cv.pdf);
if (!cw)
return null;
const cx = document.createElement("a");
cx.href = "#";
cx.textContent = t("openPdf") + (cv.pdfName ? ": " + cv.pdfName : "");
cx.className = "postLink";
cx.addEventListener("click", (cy) => {
cy.preventDefault();
openPdfData(cw);
});
return cx;
}
const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function bytesToDataUrl(cz, cA) {
let cB = "";
for (let cC = 0; cC < cz.length; cC += 0x8000)
cB += String.fromCharCode.apply(null, cz.subarray(cC, cC + 0x8000));
return "data:" + cA + ";base64," + btoa(cB);
}
function id3Text(cD) {
const cE = cD[0];
const cF = cE === 1 ? "utf-16" : cE === 2 ? "utf-16be" : cE === 3 ? "utf-8" : "iso-8859-1";
return new TextDecoder(cF).decode(cD.subarray(1)).split("\u0000")[0].trim();
}
function id3Picture(cG) {
const cH = cG[0];
const cI = cG.indexOf(0, 1);
if (cI < 0)
return null;
let cJ = cI + 2;
if (cH === 1 || cH === 2) {
while (cJ + 1 < cG.length && (cG[cJ] !== 0 || cG[cJ + 1] !== 0))
cJ += 2;
cJ += 2;
}
else {
while (cJ < cG.length && cG[cJ] !== 0)
cJ++;
cJ += 1;
}
const cK = cG.subarray(cJ);
const cL = cK[0] === 0xFF && cK[1] === 0xD8 ? "image/jpeg" : cK[0] === 0x89 && cK[1] === 0x50 ? "image/png" : "";
return cL ? { mime: cL, bytes: cK } : null;
}
function readId3(cM) {
const cN = new Uint8Array(cM);
const cO = {};
if (cN.length < 10 || cN[0] !== 0x49 || cN[1] !== 0x44 || cN[2] !== 0x33)
return cO;
const cP = cN[3];
if (cP !== 3 && cP !== 4)
return cO;
const cQ = (cR) => (cN[cR] << 21) | (cN[cR + 1] << 14) | (cN[cR + 2] << 7) | cN[cR + 3];
const cS = (cT) => ((cN[cT] << 24) >>> 0) + (cN[cT + 1] << 16) + (cN[cT + 2] << 8) + cN[cT + 3];
const cU = cP === 4 ? cQ : cS;
const cV = Math.min(cN.length, 10 + cQ(6));
let cW = 10;
if (cN[5] & 0x40)
cW += cP === 4 ? cQ(10) : 4 + cS(10);
while (cW + 10 <= cV && cN[cW] !== 0) {
const cX = String.fromCharCode(cN[cW], cN[cW + 1], cN[cW + 2], cN[cW + 3]);
const cY = cU(cW + 4);
const cZ = cN[cW + 9];
const c_ = cP === 4 ? cZ & 0x0C : cZ & 0xC0;
const c$ = cW + 10;
const da = cN.subarray(c$, Math.min(cV, c$ + cY));
if (!c_ && da.length) {
if (cX === "TIT2")
cO.title = id3Text(da);
else if (cX === "TPE1")
cO.artist = id3Text(da);
else if (cX === "TALB")
cO.album = id3Text(da);
else if (cX === "TYER" || cX === "TDRC")
cO.year = id3Text(da).slice(0, 4);
else if (cX === "APIC" && !cO.cover)
cO.cover = id3Picture(da);
}
cW = c$ + cY;
}
return cO;
}
function audioLength(dc) {
return new Promise((dd) => {
const df = URL.createObjectURL(dc);
const dg = new Audio();
const dh = (di) => { URL.revokeObjectURL(df); dd(di); };
dg.preload = "metadata";
dg.onloadedmetadata = () => dh(isFinite(dg.duration) ? dg.duration : 0);
dg.onerror = () => dh(0);
setTimeout(() => dh(0), 5000);
dg.src = df;
});
}
function durationText(dj) {
if (!dj || !isFinite(dj))
return "";
return Math.floor(dj / 60) + ":" + String(Math.floor(dj % 60)).padStart(2, "0");
}
function audioFieldsOf(dk, dl) {
if (!dk || !dl)
return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
return { audio: dk, audioName: dl.name, audioTitle: dl.title, audioArtist: dl.artist, audioAlbum: dl.album, audioYear: dl.year, audioDuration: dl.duration, audioCover: dl.cover };
}
function showAudioPreview(dm) {
previewAudioName.textContent = dm ? [dm.title, dm.artist].filter(Boolean).join(" – ") : "";
previewAudioBox.style.display = dm ? "block" : "none";
previewAudioCover.hidden = !dm;
if (!dm) {
previewAudioCover.removeAttribute("src");
return;
}
if (dm.cover)
previewAudioCover.src = dm.cover;
else
audioPlaceholder().then((dn) => { if (currentAudioMeta === dm)
previewAudioCover.src = dn; });
}
async function attachSound(dp) {
if (dp.size > MAX_AUDIO_BYTES) {
errorMsg.textContent = t("musicTooLarge");
return;
}
try {
const dq = await dp.arrayBuffer();
const dr = readId3(dq);
const ds = dp.name.includes(".") ? dp.name.split(".").pop().toLowerCase() : "";
const du = bytesToDataUrl(new Uint8Array(dq), AUDIO_MIME[ds] || dp.type || "audio/mpeg");
const dv = dr.cover ? await scaleTo(bytesToDataUrl(dr.cover.bytes, dr.cover.mime), 480).catch(() => null) : null;
const dw = await audioLength(dp);
currentAudio = du;
currentAudioMeta = {
name: dp.name,
title: dr.title || dp.name.replace(/\.[^.]+$/, ""),
artist: dr.artist || "",
album: dr.album || "",
year: dr.year || "",
duration: dw,
cover: dv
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
function audioCardFor(dz) {
const dA = safeMedia(dz.audio, "audio");
if (!dA)
return null;
const dB = document.createElement("div");
dB.className = "audioCard";
const dC = document.createElement("div");
dC.className = "audioCover";
const dD = safeMedia(dz.audioCover, "image");
if (dD) {
const dE = document.createElement("img");
dE.alt = t("coverOf") + (dz.audioTitle || t("thisTrack"));
dE.src = dD;
dC.appendChild(dE);
}
else {
const dF = document.createElement("img");
dF.alt = t("coverOf") + (dz.audioTitle || t("thisTrack"));
audioPlaceholder().then((dG) => { dF.src = dG; });
dC.appendChild(dF);
}
const dH = document.createElement("button");
dH.type = "button";
dH.className = "send-btn audioPlay";
showAudioState(dH, false);
dH.addEventListener("click", (dI) => {
dI.stopPropagation();
toggleTrack(dA, dH);
});
dC.appendChild(dH);
const dJ = document.createElement("div");
dJ.className = "audioMeta";
const dK = [dz.audioArtist, dz.audioAlbum, dz.audioYear].filter(Boolean).join(", ");
[[dz.audioTitle || dz.audioName || t("music"), "audioTitle"], [dK, "audioArtist"], [durationText(dz.audioDuration), "audioInfo"]].forEach(([dL, dM]) => {
if (!dL)
return;
const dN = document.createElement("div");
dN.className = dM;
dN.textContent = dL;
dJ.appendChild(dN);
});
dB.append(dC, dJ);
return dB;
}
let currentTrack = null;
function showAudioState(dO, dP) {
dO.innerHTML = dP ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
dO.setAttribute("aria-label", dP ? t("pause") : t("play"));
}
function stopAudioTrack() {
if (!currentTrack)
return;
currentTrack.audio.pause();
showAudioState(currentTrack.button, false);
currentTrack = null;
}
function toggleTrack(dQ, dR) {
if (!currentTrack || currentTrack.button !== dR) {
stopAudioTrack();
const dS = new Audio(videoSrc(dQ));
dS.addEventListener("ended", () => showAudioState(dR, false));
currentTrack = { audio: dS, button: dR };
}
const dT = currentTrack.audio;
if (dT.paused) {
dT.play().then(() => showAudioState(dR, true)).catch(() => showAudioState(dR, false));
}
else {
dT.pause();
showAudioState(dR, false);
}
}
const SWIPE_REVEAL = 60;
function makeSwipeable(dU, dV, dW) {
const dX = document.createElement("div");
dX.className = "swipeWrap";
const dY = document.createElement("button");
dY.className = "trash-btn";
dY.setAttribute("aria-label", t("deletePost"));
dY.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
dY.addEventListener("click", (dZ) => { dZ.stopPropagation(); dV(); });
dU.classList.add("swipeCard");
dX.appendChild(dY);
dX.appendChild(dU);
let d_ = false, d$ = 0, ea = 0, eb = 0, ec = false, ed = 0, ee = false;
const ef = (eg, eh) => {
dU.style.transition = eh ? "transform 0.2s ease" : "none";
dU.style.transform = "translateX(" + eg + "px)";
ed = eg;
};
dU.addEventListener("pointerdown", (ei) => {
d$ = ei.clientX;
ea = ei.clientY;
eb = ed;
ec = false;
ee = true;
});
dU.addEventListener("pointermove", (ej) => {
if (!ee)
return;
const ek = ej.clientX - d$;
const eo = ej.clientY - ea;
if (!ec) {
if (Math.abs(eo) > 8 && Math.abs(eo) >= Math.abs(ek)) {
ee = false;
return;
}
if (Math.abs(ek) > 8) {
ec = true;
dU.setPointerCapture(ej.pointerId);
}
}
if (ec)
ef(Math.max(-SWIPE_REVEAL, Math.min(0, eb + ek)), false);
});
const ep = () => {
ee = false;
if (!ec)
return;
d_ = ed < -SWIPE_REVEAL / 2;
ef(d_ ? -SWIPE_REVEAL : 0, true);
};
dU.addEventListener("pointerup", ep);
dU.addEventListener("pointercancel", ep);
dU.addEventListener("click", (eq) => {
if (ec) {
eq.stopPropagation();
ec = false;
return;
}
if (d_) {
eq.stopPropagation();
d_ = false;
ef(0, true);
return;
}
if (eq.target.closest && eq.target.closest("video"))
return;
dW();
});
return dX;
}
function safeWebUrl(er) {
try {
const et = new URL(er);
return et.protocol === "https:" || et.protocol === "http:" ? et.href : "";
}
catch (eu) {
return "";
}
}
function addInlineLainScript(ew, ex) {
const ey = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
let ez = 0;
let eA;
while ((eA = ey.exec(ex))) {
const eB = eA[0];
if (/^[@#]/.test(eB) && /[\p{L}\p{N}_.&\/]/u.test(eA.index > 0 ? ex.charAt(eA.index - 1) : ""))
continue;
if (eA.index > ez)
ew.appendChild(document.createTextNode(ex.slice(ez, eA.index)));
let eC;
if (eB.startsWith("||")) {
eC = document.createElement("span");
eC.className = "spoiler";
eC.textContent = eB.slice(2, -2);
eC.addEventListener("click", (eD) => {
eD.stopPropagation();
eC.classList.toggle("revealed");
});
}
else if (eB.startsWith("**")) {
eC = document.createElement("strong");
eC.textContent = eB.slice(2, -2);
}
else if (eB.startsWith("~~")) {
eC = document.createElement("s");
eC.textContent = eB.slice(2, -2);
}
else if (eB.startsWith("{{")) {
eC = document.createElement("code");
eC.textContent = eB.slice(2, -2);
}
else if (eB.startsWith("[")) {
const eE = eB.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
const eF = eE ? safeWebUrl(eE[2]) : "";
if (eF) {
eC = document.createElement("a");
eC.href = eF;
eC.target = "_blank";
eC.rel = "noopener noreferrer";
eC.textContent = eE[1];
eC.addEventListener("click", (eG) => eG.stopPropagation());
}
else {
eC = document.createElement("span");
eC.textContent = eB;
}
}
else if (eB.startsWith("@") || eB.startsWith("#")) {
eC = document.createElement("a");
eC.href = "#";
eC.className = eB.startsWith("@") ? "mention" : "hashtag";
eC.textContent = eB;
eC.addEventListener("click", (eH) => {
eH.preventDefault();
eH.stopPropagation();
openTagPage(eB[0], eB.slice(1));
});
}
else {
eC = document.createElement("em");
eC.textContent = eB.slice(1, -1);
}
ew.appendChild(eC);
ez = eA.index + eB.length;
}
if (ez < ex.length)
ew.appendChild(document.createTextNode(ex.slice(ez)));
}
let nextCapsuleAt = 0;
function capsuleLocked(eI) {
const eJ = capsuleOf(eI);
return !!eJ && (Date.now() < eJ.opens.getTime() || isSealed(eI));
}
const SEAL_MARK = "\u2063sealed1:";
let capsuleKeyPromise = null;
function openKeyDb() {
return new Promise((eK, eL) => {
const eM = indexedDB.open("wiredKeys", 1);
eM.onupgradeneeded = () => eM.result.createObjectStore("keys");
eM.onsuccess = () => eK(eM.result);
eM.onerror = () => eL(eM.error);
});
}
function capsuleKey() {
if (!capsuleKeyPromise) {
capsuleKeyPromise = (async () => {
const eN = await openKeyDb();
const eO = await new Promise((eP, eQ) => {
const eR = eN.transaction("keys").objectStore("keys").get("capsule");
eR.onsuccess = () => eP(eR.result);
eR.onerror = () => eQ(eR.error);
});
if (eO)
return eO;
const eS = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
await new Promise((eT, eU) => {
const eV = eN.transaction("keys", "readwrite");
eV.objectStore("keys").put(eS, "capsule");
eV.oncomplete = () => eT();
eV.onerror = () => eU(eV.error);
});
return eS;
})().catch((eW) => { capsuleKeyPromise = null; throw eW; });
}
return capsuleKeyPromise;
}
function bytesToB64(eX) {
let eY = "";
for (const eZ of eX)
eY += String.fromCharCode(eZ);
return btoa(eY);
}
function b64ToBytes(e_) {
return Uint8Array.from(atob(e_), (e$) => e$.charCodeAt(0));
}
function isSealed(fa) {
const fb = CAPSULE_RE.exec(fa || "");
return !!fb && fb[0].endsWith("\n") && fa.slice(fb[0].length).startsWith(SEAL_MARK);
}
async function sealText(fc) {
const fd = CAPSULE_RE.exec(fc || "");
if (!fd || !fd[0].endsWith("\n") || isSealed(fc))
return fc;
const fe = fd[0].slice(0, -1);
const ff = await capsuleKey();
const fg = crypto.getRandomValues(new Uint8Array(12));
const fh = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: fg, additionalData: new TextEncoder().encode(fe), tagLength: 128 }, ff, new TextEncoder().encode(fc.slice(fd[0].length))));
const fi = new Uint8Array(12 + fh.length);
fi.set(fg, 0);
fi.set(fh, 12);
return fe + "\n" + SEAL_MARK + bytesToB64(fi);
}
async function openText(fj) {
if (!isSealed(fj))
return fj;
const fk = CAPSULE_RE.exec(fj);
const fl = fk[0].slice(0, -1);
try {
const fm = await capsuleKey();
const fo = b64ToBytes(fj.slice(fk[0].length + SEAL_MARK.length));
const fp = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fo.subarray(0, 12), additionalData: new TextEncoder().encode(fl), tagLength: 128 }, fm, fo.subarray(12));
return fl + "\n" + new TextDecoder().decode(fp);
}
catch {
return fj;
}
}
async function openPosts(fq) {
return Promise.all(fq.map(async (fs) => (fs.text ? Object.assign({}, fs, { text: await openText(fs.text) }) : fs)));
}
async function sealPosts(ft) {
try {
return await Promise.all(ft.map(async (fu) => (fu.text && capsuleOf(fu.text) ? Object.assign({}, fu, { text: await sealText(fu.text) }) : fu)));
}
catch {
throw new Error("seal");
}
}
function visibleText(fv) {
const fw = capsuleOf(fv);
return fw ? fw.body : (fv || "");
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
const MAIL_LIMIT = 2000;
const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
function mailLinkOf(hT) {
return "mailto:" + encodeURIComponent(hT.to) + "?subject=" + encodeURIComponent(hT.subject) + "&body=" + encodeURIComponent(hT.body);
}
function mailHeaderButton(hU) {
const hV = mailOf(hU);
if (!hV || mailLinkOf(hV).length > MAIL_LIMIT)
return null;
const hW = document.createElement("button");
hW.type = "button";
hW.className = "mailHeaderBtn";
hW.setAttribute("aria-label", t("sendMail"));
hW.innerHTML = MAIL_ICON;
hW.addEventListener("click", (hX) => {
hX.stopPropagation();
window.location.href = mailLinkOf(hV);
});
return hW;
}
function mailWarningFor(hY) {
const hZ = mailOf(hY);
if (!hZ || mailLinkOf(hZ).length <= MAIL_LIMIT)
return null;
const h_ = document.createElement("div");
h_.className = "mailWarning";
h_.textContent = t("mailTooLong");
return h_;
}
function blogHeadFor(h$) {
const ia = document.createElement("div");
ia.className = "blogHead";
const ib = document.createElement("div");
ib.className = "blogTitle";
ib.textContent = h$.title;
const ic = document.createElement("div");
ic.className = "blogMeta";
const ie = document.createElement("a");
ie.href = "#";
ie.className = "mention";
ie.textContent = h$.author;
ie.addEventListener("click", (ig) => {
ig.preventDefault();
ig.stopPropagation();
openTagPage("@", h$.author.slice(1));
});
const ih = document.createElement("span");
ih.textContent = " \u00B7 " + h$.date;
ic.append(ie, ih);
ia.append(ib, ic);
return ia;
}
function mailHeadFor(ii) {
const ij = document.createElement("div");
ij.className = "blogHead mailHead";
const ik = document.createElement("div");
ik.className = "blogTitle";
ik.textContent = ii.subject;
const il = document.createElement("div");
il.className = "blogMeta";
il.textContent = ii.to;
ij.append(ik, il);
return ij;
}
const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
function blogHeaderButton(im) {
if (!blogOf(im))
return null;
const io = document.createElement("button");
io.type = "button";
io.className = "blogHeaderBtn";
io.setAttribute("aria-label", t("blogPost"));
io.innerHTML = BLOG_ICON;
return io;
}
function linkPreviewFor(ip) {
const iq = /https:\/\/[^\s<>"']+/.exec(ip || "");
if (!iq)
return null;
const ir = iq[0].replace(/[.,;:!?)]+$/, "");
let is = "";
try {
is = new URL(ir).hostname;
}
catch (iu) {
return null;
}
if (!is)
return null;
const iw = document.createElement("div");
iw.className = "linkPreview";
const ix = document.createElement("a");
ix.className = "linkPreviewPic";
ix.href = ir;
ix.target = "_blank";
ix.rel = "noopener noreferrer";
ix.setAttribute("aria-label", t("openLink"));
const iy = document.createElement("img");
iy.src = "link-default.png";
iy.alt = "";
iy.width = 1200;
iy.height = 630;
iy.loading = "lazy";
ix.appendChild(iy);
const iz = document.createElement("a");
iz.className = "linkPreviewDomain";
iz.href = ir;
iz.target = "_blank";
iz.rel = "noopener noreferrer";
iz.textContent = is;
iw.append(ix, iz);
return iw;
}
function renderList(iA) {
stopAudioTrack();
const iB = iA || loadEntries();
nextCapsuleAt = Math.min(...iB.map((iC) => { const iD = capsuleOf(iC.text); return iD && Date.now() < iD.opens.getTime() ? iD.opens.getTime() : Infinity; }));
if (nextCapsuleAt === Infinity)
nextCapsuleAt = 0;
postList.innerHTML = "";
if (iB.length === 0) {
postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
return;
}
const iE = document.createDocumentFragment();
iB.map((iF, iG) => ({ e: iF, i: iG })).forEach(({ e: iH, i: iI }) => {
const iJ = document.createElement("div");
iJ.className = "entry";
const iK = capsuleOf(iH.text);
if (iK && capsuleLocked(iH.text)) {
const iL = isSealed(iH.text);
iJ.classList.add("locked");
iJ.appendChild(userPostHeader({ time: iH.time, edited: iH.edited }));
const iM = document.createElement("div");
iM.className = "capsuleNote";
iM.textContent = iL && Date.now() >= iK.opens.getTime()
? t("capsuleLocked")
: t("capsuleOpens") + dateTextOnScreen(iK.opens);
iJ.appendChild(iM);
iE.appendChild(makeSwipeable(iJ, () => deleteEntry(iI), () => { if (!iL)
editEntry(iI); }));
return;
}
const iN = userPostHeader(Object.assign({}, iH, { text: visibleText(iH.text) }));
iJ.appendChild(iN);
if (safeMedia(iH.photo, "image")) {
const iO = document.createElement("img");
iO.src = safeMedia(iH.photo, "image");
iO.alt = t("photoInPost");
iO.className = "postMedia";
iJ.classList.add("hasMedia");
iJ.appendChild(iO);
}
if (safeMedia(iH.video, "video")) {
const iP = document.createElement("video");
iP.src = videoSrc(safeMedia(iH.video, "video"));
iP.controls = true;
iP.preload = "metadata";
if (safeMedia(iH.videoThumb, "image"))
iP.poster = safeMedia(iH.videoThumb, "image");
else
queuePoster(iP, safeMedia(iH.video, "video"));
iP.playsInline = true;
iP.className = "postVideo postMedia";
iJ.classList.add("hasMedia");
iJ.appendChild(iP);
}
const iQ = pdfLinkFor(iH);
if (iQ) {
iJ.appendChild(pdfPreviewFor(iH));
iJ.appendChild(iQ);
}
const iR = audioCardFor(iH);
if (iR)
iJ.appendChild(iR);
const iS = visibleText(iH.text);
if (!safeMedia(iH.photo, "image") && !safeMedia(iH.video, "video")) {
const iT = linkPreviewFor(iS);
if (iT)
iJ.appendChild(iT);
}
if (iS) {
const iU = blogOf(iS);
const iV = iU ? null : mailOf(iS);
if (iU)
iJ.appendChild(blogHeadFor(iU));
else if (iV)
iJ.appendChild(mailHeadFor(iV));
const iW = document.createElement("div");
iW.className = "text";
renderLainScript(iW, iU ? iU.body : iV ? iV.body : iS);
iJ.appendChild(iW);
const iX = mailWarningFor(iS);
if (iX)
iJ.appendChild(iX);
}
iJ.appendChild(postToolsFooter(iN.toolsRow, iH, iI));
if (iH.emojis && iH.emojis.length) {
const iY = document.createElement("div");
iY.className = "emojis";
iY.textContent = iH.emojis.join(" ");
iJ.appendChild(iY);
}
iE.appendChild(makeSwipeable(iJ, () => deleteEntry(iI), () => editEntry(iI)));
});
postList.appendChild(iE);
postList.scrollTop = postList.scrollHeight;
stickToBottom = true;
}
setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt)
renderList(); }, 15000);
function openEditor(iZ) {
editArea.value = iZ;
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
function editEntry(i_) {
const i$ = loadEntries()[i_];
if (!i$)
return;
editIndex = i_;
const ja = [i$.text || "", ...(i$.emojis || [])].filter(Boolean).join(" ");
currentPhoto = i$.photo || null;
currentVideo = i$.video || null;
currentVideoThumb = safeMedia(i$.videoThumb, "image") || null;
if (currentVideoThumb)
previewVideo.poster = currentVideoThumb;
else
previewVideo.removeAttribute("poster");
currentPdf = safePdf(i$.pdf) || null;
currentPdfName = i$.pdfName || "";
previewPdfName.textContent = currentPdfName;
previewPdfBox.style.display = currentPdf ? "block" : "none";
currentAudio = safeMedia(i$.audio, "audio") || null;
currentAudioMeta = currentAudio ? { name: i$.audioName || "", title: i$.audioTitle || "", artist: i$.audioArtist || "", album: i$.audioAlbum || "", year: i$.audioYear || "", duration: i$.audioDuration || 0, cover: safeMedia(i$.audioCover, "image") || null } : null;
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
openEditor(ja);
}
function deleteEntry(jb) {
const jc = loadEntries();
const jd = jc[jb];
jc.splice(jb, 1);
const je = () => { if (jd && jd.ls)
LainDB.del(jd.ls, "scripts").catch(() => { }); };
saveEntries(jc, () => renderList(), je);
editIndex = null;
renderList();
}
function autoResizeComposer() {
messageBox.style.height = "auto";
const jf = messageBox.scrollHeight;
const jg = Math.round(window.innerHeight * 0.4);
messageBox.style.height = Math.min(jf, jg) + "px";
messageBox.style.overflowY = jf > jg ? "auto" : "hidden";
}
function updateState() {
autoResizeComposer();
const jh = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
sendBtn.disabled = !jh;
messageBox.classList.toggle("hasVideo", currentVideo !== null);
}
function now(ji) {
const jj = ji || new Date();
const jk = jj.toLocaleDateString("en-GB", { weekday: "short" });
const jl = jj.toLocaleDateString("en-GB", { month: "short" });
const jm = jj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
return jk + " " + jj.getDate() + ". " + jl + " " + jj.getFullYear() + " @ " + jm;
}
const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
function capitalized(jn) { return jn.charAt(0).toUpperCase() + jn.slice(1); }
function dateTextOnScreen(jo) {
if (isEnglish())
return now(jo);
return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(jo);
}
function timeOnScreen(jp) {
const jq = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(jp || "");
const jr = jq ? MONTHS_EN.indexOf(jq[2]) : -1;
if (!jq || jr < 0 || isEnglish())
return jp;
const js = (+jq[4] % 12) + (jq[6] === "PM" ? 12 : 0);
return dateTextOnScreen(new Date(+jq[3], jr, +jq[1], js, +jq[5]));
}
function monthOnScreen(jt) {
if (isEnglish())
return MONTH_NAMES[jt];
return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, jt, 1)));
}
function dayOnScreen(ju, jv, jw) {
if (isEnglish())
return jw + " " + MONTHS_EN[jv - 1];
return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(ju, jv - 1, jw));
}
function shrinkPhoto(jx) {
return new Promise((jy, jz) => {
const jA = URL.createObjectURL(jx);
const jB = new Image();
jB.onload = () => {
const jC = 900;
const jD = Math.min(1, jC / Math.max(jB.width, jB.height));
const jE = document.createElement("canvas");
jE.width = Math.round(jB.width * jD);
jE.height = Math.round(jB.height * jD);
const jF = jE.getContext("2d");
jF.fillStyle = "#ffffff";
jF.fillRect(0, 0, jE.width, jE.height);
jF.drawImage(jB, 0, 0, jE.width, jE.height);
URL.revokeObjectURL(jA);
jy(jE.toDataURL("image/jpeg", 0.8));
};
jB.onerror = () => { URL.revokeObjectURL(jA); jz(); };
jB.src = jA;
});
}
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const searchField = document.getElementById("searchField");
const searchList = document.getElementById("searchList");
const searchClose = document.getElementById("searchClose");
function renderSearch() {
stopAudioTrack();
const jG = searchField.value.trim().toLowerCase();
searchList.innerHTML = "";
if (!jG && !searchOnlyEdited)
return;
const jH = loadEntries().map((jI, jJ) => ({ e: jI, i: jJ })).filter(({ e: jK }) => {
if (searchOnlyEdited && !jK.edited)
return false;
if (capsuleLocked(jK.text))
return false;
if (!jG)
return true;
const jL = jK.pdf ? " open pdf " + (jK.pdfName || "") : "";
const jM = jK.audio ? " " + [jK.audioTitle, jK.audioArtist, jK.audioAlbum].filter(Boolean).join(" ") : "";
const jN = ((jK.time || "") + " " + visibleText(jK.text) + " " + (jK.emojis || []).join(" ") + jL + jM).toLowerCase();
return jN.includes(jG);
});
if (jH.length === 0) {
searchList.innerHTML = '<div class="empty">No matches</div>';
return;
}
jH.forEach(({ e: jO, i: jP }) => {
const jQ = document.createElement("div");
jQ.className = "entry";
const jR = userPostHeader(Object.assign({}, jO, { text: visibleText(jO.text) }));
jQ.appendChild(jR);
if (safeMedia(jO.photo, "image")) {
const jS = document.createElement("img");
jS.src = safeMedia(jO.photo, "image");
jS.alt = t("photoInPost");
jS.className = "postMedia";
jQ.classList.add("hasMedia");
jQ.appendChild(jS);
}
if (safeMedia(jO.video, "video")) {
const jT = document.createElement("video");
jT.src = videoSrc(safeMedia(jO.video, "video"));
jT.controls = true;
jT.preload = "metadata";
if (safeMedia(jO.videoThumb, "image"))
jT.poster = safeMedia(jO.videoThumb, "image");
else
queuePoster(jT, safeMedia(jO.video, "video"));
jT.playsInline = true;
jT.className = "postVideo postMedia";
jQ.classList.add("hasMedia");
jQ.appendChild(jT);
}
const jU = pdfLinkFor(jO);
if (jU) {
jQ.appendChild(pdfPreviewFor(jO));
jQ.appendChild(jU);
}
const jV = audioCardFor(jO);
if (jV)
jQ.appendChild(jV);
const jW = visibleText(jO.text);
if (!safeMedia(jO.photo, "image") && !safeMedia(jO.video, "video")) {
const jX = linkPreviewFor(jW);
if (jX)
jQ.appendChild(jX);
}
if (jW) {
const jY = blogOf(jW);
const jZ = jY ? null : mailOf(jW);
if (jY)
jQ.appendChild(blogHeadFor(jY));
else if (jZ)
jQ.appendChild(mailHeadFor(jZ));
const j_ = document.createElement("div");
j_.className = "text";
renderLainScript(j_, jY ? jY.body : jZ ? jZ.body : jW);
jQ.appendChild(j_);
const j$ = mailWarningFor(jW);
if (j$)
jQ.appendChild(j$);
}
jQ.appendChild(postToolsFooter(jR.toolsRow, jO, jP));
if (jO.emojis && jO.emojis.length) {
const ka = document.createElement("div");
ka.className = "emojis";
ka.textContent = jO.emojis.join(" ");
jQ.appendChild(ka);
}
searchList.appendChild(makeSwipeable(jQ, () => { deleteEntry(jP); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(jP); }));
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
const kb = localStorage.getItem(THEME_KEY);
return kb && Object.prototype.hasOwnProperty.call(THEME_LOOK, kb) ? kb : null;
}
catch {
return null;
}
}
function currentMode() {
const kc = document.documentElement.getAttribute("data-theme");
if (kc)
return kc;
return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function setTheme(kd) {
const ke = document.documentElement;
if (kd)
ke.setAttribute("data-theme", THEME_LOOK[kd]);
else
ke.removeAttribute("data-theme");
try {
if (kd)
localStorage.setItem(THEME_KEY, kd);
else
localStorage.removeItem(THEME_KEY);
}
catch { }
const kf = currentMode();
themeBtn.innerHTML = kf === "dark" ? MOON_ICON : SUN_ICON;
themeBtn.setAttribute("aria-label", kf === "dark" ? t("darkMode") : t("lightMode"));
themeBtn.title = kf === "dark" ? t("darkMode") : t("lightMode");
}
setTheme(savedTheme());
function syncSettingsState() {
try {
if (settingsView.hidden)
sessionStorage.removeItem("wired_open_settings");
else
sessionStorage.setItem("wired_open_settings", "1");
}
catch (kg) { }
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
navBtn.addEventListener("click", (kh) => {
kh.stopPropagation();
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
settingsView.hidden = false;
syncSettingsState();
navBtn.setAttribute("aria-expanded", "true");
});
const scriptsOverlay = document.getElementById("scriptsOverlay");
const scriptsList = document.getElementById("scriptsList");
const scriptsMsg = document.getElementById("scriptsMsg");
function lsSortKey(ki) {
return ki.slice(4, 8) + ki.slice(2, 4) + ki.slice(0, 2) + ki.slice(8);
}
const MAX_TXT_BYTES = 1024 * 1024;
const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
const TEXT_ENDINGS = ["txt", "md"];
const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
function signatureMatches(kj, kk) {
const kl = (km, kn) => kn.every((ko, kp) => kj[km + kp] === ko);
const kq = (kr, ks) => [...ks].every((kt, ku) => kj[kr + ku] === kt.charCodeAt(0));
if (kk === "image/jpeg")
return kl(0, [0xff, 0xd8, 0xff]);
if (kk === "image/png")
return kl(0, [0x89, 0x50, 0x4e, 0x47]);
if (kk === "image/gif")
return kq(0, "GIF8");
if (kk === "image/webp")
return kq(0, "RIFF") && kq(8, "WEBP");
if (kk === "image/heic")
return kq(4, "ftyp");
if (kk === "application/pdf")
return kq(0, "%PDF");
if (kk === "video/webm")
return kl(0, [0x1a, 0x45, 0xdf, 0xa3]);
if (kk.startsWith("video/"))
return ["ftyp", "moov", "mdat", "wide", "free"].some((kv) => kq(4, kv));
return false;
}
function mediaEndingOf(kw) {
if (kw === "application/pdf")
return ".lpdf";
if (kw.startsWith("image/"))
return ".lpic";
if (kw.startsWith("video/"))
return ".lvideo";
if (kw.startsWith("audio/"))
return ".lmusic";
return null;
}
function fileKind(kx) {
const ky = kx.name.includes(".") ? kx.name.split(".").pop().toLowerCase() : "";
if (TEXT_ENDINGS.includes(ky))
return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
if (CODE_ENDINGS.includes(ky))
return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
const kz = MEDIA_MIME[ky];
if (!kz)
return null;
const kA = kz === "application/pdf" ? MAX_PDF_BYTES : kz.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
return { ext: mediaEndingOf(kz), mime: kz, max: kA, text: false };
}
async function renameLsFiles(kB) {
let kC = false;
const kD = new Map();
for (const kE of kB) {
if (typeof kE.ls !== "string" || !/\.(ls|lt|ltext)$/.test(kE.ls))
continue;
const kF = kE.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(kE.text);
if (kF === kE.ls)
continue;
kD.set(kE.ls, kF);
kE.ls = kF;
kC = true;
}
const kG = [];
for (const kH of ["scripts", "LainArchive"]) {
const kI = (await LainDB.keys(kH)).filter((kJ) => /\.(ls|lt|lc)$/.test(kJ) || (kH === "scripts" && kD.has(kJ)));
for (const kK of kI) {
const kL = (kH === "scripts" && kD.get(kK)) || kK.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
const kM = await LainDB.get(kK, kH);
if (kM === undefined)
continue;
await LainDB.put(kL, kM, kH);
kG.push([kK, kH]);
kC = true;
}
}
if (kC)
await LainDB.put(POSTS_KEY, kB, "posts");
for (const [kN, kO] of kG)
await LainDB.del(kN, kO).catch(() => { });
}
async function renameMediaFiles() {
const kP = await LainDB.all("lm");
for (const [kQ, kR] of kP) {
if (!kQ.endsWith(".lm"))
continue;
const kS = mediaEndingOf(String((kR && kR.mime) || ""));
if (!kS)
continue;
const kT = kQ.slice(0, -3) + kS;
await LainDB.put(kT, kR, "lm");
await LainDB.del(kQ, "lm");
lsNames.add(kT);
}
}
function makeZip(kU) {
const kV = new TextEncoder();
const kW = new Uint32Array(256);
for (let kX = 0; kX < 256; kX++) {
let kY = kX;
for (let kZ = 0; kZ < 8; kZ++)
kY = kY & 1 ? 0xEDB88320 ^ (kY >>> 1) : kY >>> 1;
kW[kX] = kY >>> 0;
}
const k_ = (k$) => {
let la = 0xFFFFFFFF;
for (let lb = 0; lb < k$.length; lb++)
la = kW[(la ^ k$[lb]) & 0xFF] ^ (la >>> 8);
return (la ^ 0xFFFFFFFF) >>> 0;
};
const lc = new Date();
const ld = (lc.getHours() << 11) | (lc.getMinutes() << 5) | (lc.getSeconds() >> 1);
const le = ((lc.getFullYear() - 1980) << 9) | ((lc.getMonth() + 1) << 5) | lc.getDate();
const lf = [];
const lg = [];
let lh = 0;
for (const lj of kU) {
const lk = kV.encode(lj.name);
const ll = k_(lj.data);
const ln = lj.data.length;
const lo = new DataView(new ArrayBuffer(30));
lo.setUint32(0, 0x04034b50, true);
lo.setUint16(4, 20, true);
lo.setUint16(6, 0x0800, true);
lo.setUint16(8, 0, true);
lo.setUint16(10, ld, true);
lo.setUint16(12, le, true);
lo.setUint32(14, ll, true);
lo.setUint32(18, ln, true);
lo.setUint32(22, ln, true);
lo.setUint16(26, lk.length, true);
lo.setUint16(28, 0, true);
lf.push(new Uint8Array(lo.buffer), lk, lj.data);
const lp = new DataView(new ArrayBuffer(46));
lp.setUint32(0, 0x02014b50, true);
lp.setUint16(4, 20, true);
lp.setUint16(6, 20, true);
lp.setUint16(8, 0x0800, true);
lp.setUint16(10, 0, true);
lp.setUint16(12, ld, true);
lp.setUint16(14, le, true);
lp.setUint32(16, ll, true);
lp.setUint32(20, ln, true);
lp.setUint32(24, ln, true);
lp.setUint16(28, lk.length, true);
lp.setUint16(30, 0, true);
lp.setUint16(32, 0, true);
lp.setUint16(34, 0, true);
lp.setUint16(36, 0, true);
lp.setUint32(38, 0, true);
lp.setUint32(42, lh, true);
lg.push(new Uint8Array(lp.buffer), lk);
lh += 30 + lk.length + ln;
}
const lq = lg.reduce((lr, lt) => lr + lt.length, 0);
const lu = new DataView(new ArrayBuffer(22));
lu.setUint32(0, 0x06054b50, true);
lu.setUint16(8, kU.length, true);
lu.setUint16(10, kU.length, true);
lu.setUint32(12, lq, true);
lu.setUint32(16, lh, true);
return new Blob([...lf, ...lg, new Uint8Array(lu.buffer)], { type: "application/zip" });
}
async function bytesOf(lv) {
if (lv instanceof Blob)
return new Uint8Array(await lv.arrayBuffer());
return new Uint8Array(await (await fetch(lv)).arrayBuffer());
}
function extOf(lw, lx) {
const ly = mimeOf(lw);
if (!ly)
return lx;
const lz = ly.split("/")[1] || "bin";
return "." + lz.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
}
async function postEntriesOf(lA, lB) {
const lC = [];
let lD = 0;
const lE = new TextEncoder();
const lF = "post_" + String(lB).padStart(4, "0");
if (lA.text)
lC.push(["posts/" + (lA.ls || lF + ".ltext"), lE.encode(await sealText(lA.text))]);
if (lA.photo && !safeMedia(lA.photo, "image"))
lD += 1;
else if (lA.photo)
lC.push(["posts/" + lF + "_picture" + extOf(lA.photo, ".jpg"), await bytesOf(lA.photo)]);
if (lA.video && !safeMedia(lA.video, "video"))
lD += 1;
else if (lA.video)
lC.push(["posts/" + lF + "_video" + extOf(lA.video, ".mp4"), await bytesOf(lA.video)]);
if (lA.audio && !safeMedia(lA.audio, "audio"))
lD += 1;
else if (lA.audio)
lC.push(["posts/" + lF + "_sound" + extOf(lA.audio, ".mp3"), await bytesOf(lA.audio)]);
if (lA.pdf && !safePdf(lA.pdf))
lD += 1;
else if (lA.pdf)
lC.push(["posts/" + lF + "_pdf.pdf", await bytesOf(lA.pdf)]);
return { files: lC, missing: lD };
}
async function backupFiles() {
const lG = [];
const lH = new TextEncoder();
const lI = loadEntries();
const lJ = new Set(lI.map((lK) => lK.ls).filter(Boolean));
let lL = 0;
let lM = 0;
for (const lN of lI) {
lM += 1;
const lO = await postEntriesOf(lN, lM);
lG.push(...lO.files);
lL += lO.missing;
}
for (const lP of ["scripts", "LainArchive", "lm"]) {
let lQ = [];
try {
lQ = await LainDB.all(lP);
}
catch {
lQ = [];
}
for (const [lR, lS] of lQ) {
if (lP === "scripts" && lJ.has(lR))
continue;
if (lP === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(lR))
continue;
const lT = typeof lS === "string" ? lH.encode(lS) : await bytesOf(lS.data);
lG.push(["ScriptFiles/" + lP + "/" + lR, lT]);
}
}
return { files: lG, missing: lL };
}
const BACKUP_MAGIC = "LAINENC1";
const BACKUP_HEADER = 40;
const BACKUP_ITERATIONS = 600000;
const BACKUP_MIN_ITERATIONS = 100000;
const BACKUP_MAX_ITERATIONS = 2000000;
function isEncryptedBackup(lU) {
if (lU.length < BACKUP_HEADER + 16)
return false;
return new TextDecoder().decode(lU.subarray(0, 8)) === BACKUP_MAGIC;
}
async function deriveBackupKey(lV, lW, lX, lY) {
const lZ = await crypto.subtle.importKey("raw", new TextEncoder().encode(lV), "PBKDF2", false, ["deriveKey"]);
return crypto.subtle.deriveKey({ name: "PBKDF2", salt: lW, iterations: lX, hash: "SHA-256" }, lZ, { name: "AES-GCM", length: 256 }, false, [lY]);
}
async function encryptBackup(l_, l$) {
const ma = new Uint8Array(BACKUP_HEADER);
ma.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
new DataView(ma.buffer).setUint32(8, BACKUP_ITERATIONS, false);
crypto.getRandomValues(ma.subarray(12, 28));
crypto.getRandomValues(ma.subarray(28, 40));
const mb = await deriveBackupKey(l$, ma.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
const mc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: ma.subarray(28, 40), additionalData: ma, tagLength: 128 }, mb, l_));
const md = new Uint8Array(BACKUP_HEADER + mc.length);
md.set(ma, 0);
md.set(mc, BACKUP_HEADER);
return md;
}
async function decryptBackup(me, mf) {
if (!isEncryptedBackup(me))
throw new Error(t("notEncryptedBackup"));
const mg = new DataView(me.buffer, me.byteOffset, me.byteLength);
const mh = mg.getUint32(8, false);
if (mh < BACKUP_MIN_ITERATIONS || mh > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
const mi = me.subarray(0, BACKUP_HEADER);
const mj = await deriveBackupKey(mf, me.subarray(12, 28), mh, "decrypt");
try {
return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: me.subarray(28, 40), additionalData: mi, tagLength: 128 }, mj, me.subarray(BACKUP_HEADER)));
}
catch {
const mk = new Error(t("wrongPassword"));
mk.wrongPassword = true;
throw mk;
}
}
function askDialog(ml) {
const mm = document.getElementById("dialogWrap");
const mn = document.getElementById("dialogCheck");
const mo = document.getElementById("dialogCheckRow");
const mp = document.getElementById("dialogPass");
const mq = document.getElementById("dialogPass2");
const mr = document.getElementById("dialogPassWrap");
const mt = document.getElementById("dialogPass2Wrap");
const mu = [[document.getElementById("dialogEye"), mp], [document.getElementById("dialogEye2"), mq]];
const mv = document.getElementById("dialogNote");
const mw = document.getElementById("dialogError");
const mx = document.getElementById("dialogOk");
const my = document.getElementById("dialogCancel");
document.getElementById("dialogTitle").textContent = ml.title;
document.getElementById("dialogText").textContent = ml.text;
document.getElementById("dialogCheckLabel").textContent = ml.checkLabel || "";
mo.hidden = !ml.checkLabel;
mn.checked = !!ml.checkDefault;
mx.textContent = ml.okLabel;
my.textContent = t("cancel");
const mz = () => (ml.checkLabel ? mn.checked : true);
const mA = () => {
const mB = mz();
mp.disabled = !mB;
mq.disabled = !mB;
mr.hidden = !mB;
mt.hidden = !mB || !ml.passTwice;
if (!mB) {
mp.value = "";
mq.value = "";
}
mv.textContent = ml.checkLabel ? (mB ? ml.noteOn : ml.noteOff) : "";
mw.textContent = "";
};
const mC = () => mu.forEach(([mD, mE]) => { mE.type = "password"; mD.setAttribute("aria-pressed", "false"); mD.setAttribute("aria-label", mD === mu[0][0] ? t("showPassword") : t("showRepeated")); });
mC();
mA();
mw.textContent = ml.error || "";
return new Promise((mF) => {
const mG = () => mA();
const mH = (mI) => {
const [mJ, mK] = mu.find(([mL]) => mL === mI.currentTarget);
const mM = mK.type === "password";
mK.type = mM ? "text" : "password";
mJ.setAttribute("aria-pressed", mM ? "true" : "false");
mJ.setAttribute("aria-label", (mJ === mu[0][0] ? t(mM ? "hidePassword" : "showPassword") : t(mM ? "hideRepeated" : "showRepeated")));
};
const mN = () => {
if (!mz())
return mR({ password: "", encrypt: false });
if (mp.value.length < ml.minLength) {
mw.textContent = ml.tooShort;
return;
}
if (ml.passTwice && mp.value !== mq.value) {
mw.textContent = t("passwordsDoNotMatch");
return;
}
mR({ password: mp.value, encrypt: true });
};
const mO = () => mR(null);
const mP = (mQ) => {
if (mQ.key === "Escape")
mO();
else if (mQ.key === "Enter" && mQ.target.tagName === "INPUT")
mN();
};
const mR = (mS) => {
mm.hidden = true;
mu.forEach(([mT]) => mT.removeEventListener("click", mH));
mn.removeEventListener("change", mG);
mx.removeEventListener("click", mN);
my.removeEventListener("click", mO);
mm.removeEventListener("keydown", mP);
mp.value = "";
mq.value = "";
mC();
mF(mS);
};
mu.forEach(([mU]) => mU.addEventListener("click", mH));
mn.addEventListener("change", mG);
mx.addEventListener("click", mN);
my.addEventListener("click", mO);
mm.addEventListener("keydown", mP);
mm.hidden = false;
(mz() && !mr.hidden ? mp : mx).focus();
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
const mV = await askDialog(BACKUP_DIALOG);
if (!mV)
return;
try {
const { files: mW, missing: mX } = await backupFiles();
if (mW.length === 0) {
alert(t("noFilesBackup"));
return;
}
if (mX)
alert(t(mX === 1 ? "missingOne" : "missingMany").replace("{n}", mX));
const mY = new Date();
const mZ = (m_) => String(m_).padStart(2, "0");
const m$ = mZ(mY.getDate()) + mZ(mY.getMonth() + 1) + mY.getFullYear() + mZ(mY.getHours()) + mZ(mY.getMinutes()) + mZ(mY.getSeconds());
const na = makeZip(mW.map(([nb, nc]) => ({ name: nb, data: nc })));
let nd;
if (mV.encrypt) {
const ne = await encryptBackup(new Uint8Array(await na.arrayBuffer()), mV.password);
nd = new File([ne], "lainBackup_" + m$ + ".enc", { type: "application/octet-stream" });
}
else {
nd = new File([na], "lainBackup_" + m$ + ".zip", { type: "application/zip" });
}
await shareOrDownload(nd);
}
catch (nf) {
alert(t("backupFailed") + (nf && nf.message ? nf.message : nf));
}
}
document.getElementById("backupBtn").addEventListener("click", backupAll);
async function readZip(ng) {
const nh = new DataView(ng.buffer, ng.byteOffset, ng.byteLength);
const ni = 1024 * 1024 * 1024;
let nj = ni;
let nk = -1;
for (let nm = ng.length - 22; nm >= Math.max(0, ng.length - 22 - 65557); nm--) {
if (nh.getUint32(nm, true) === 0x06054b50) {
nk = nm;
break;
}
}
if (nk < 0)
throw new Error(t("notBackupZip"));
const nn = nh.getUint16(nk + 10, true);
let no = nh.getUint32(nk + 16, true);
const np = new TextDecoder();
const nq = new Map();
const nr = (ns, nt) => { if (ns < 0 || ns + nt > ng.length)
throw new Error(t("zipDamaged")); };
for (let nu = 0; nu < nn; nu++) {
nr(no, 46);
if (nh.getUint32(no, true) !== 0x02014b50)
throw new Error(t("zipDamaged"));
const nv = nh.getUint16(no + 10, true);
const nw = nh.getUint32(no + 20, true);
const nx = nh.getUint32(no + 24, true);
if (nx > nj)
throw new Error(t("backupTooLarge"));
const ny = nh.getUint16(no + 28, true);
const nz = nh.getUint16(no + 30, true);
const nA = nh.getUint16(no + 32, true);
const nB = nh.getUint32(no + 42, true);
nr(no + 46, ny);
const nC = np.decode(ng.subarray(no + 46, no + 46 + ny));
no += 46 + ny + nz + nA;
nr(nB, 30);
if (nh.getUint32(nB, true) !== 0x04034b50)
throw new Error(t("zipDamaged"));
const nD = nB + 30 + nh.getUint16(nB + 26, true) + nh.getUint16(nB + 28, true);
nr(nD, nw);
const nE = ng.subarray(nD, nD + nw);
if (nv === 0) {
nj -= nE.length;
nq.set(nC, nE);
}
else if (nv === 8) {
if (typeof DecompressionStream === "undefined")
throw new Error(t("browserCannotOpenBackup"));
const nF = new Blob([nE]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
const nG = [];
let nH = 0;
for (;;) {
const { done: nI, value: nJ } = await nF.read();
if (nI)
break;
nH += nJ.length;
if (nH > nx || nH > nj)
throw new Error(t("zipDamagedLarge"));
nG.push(nJ);
}
nj -= nH;
const nK = new Uint8Array(nH);
let nL = 0;
for (const nM of nG) {
nK.set(nM, nL);
nL += nM.length;
}
nq.set(nC, nK);
}
else
throw new Error(t("compressionUnsupported"));
}
return nq;
}
const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
function sniffMime(nN) {
const nO = nN.subarray(0, 16);
return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
.find((nP) => signatureMatches(nO, nP)) || null;
}
function backupMime(nQ) {
const nR = nQ.slice(nQ.lastIndexOf(".") + 1).toLowerCase();
return BACKUP_MIME[nR] || "application/octet-stream";
}
function bytesToDataUrl(nS, nT) {
return new Promise((nU, nV) => {
const nW = new FileReader();
nW.onload = () => nU(nW.result);
nW.onerror = () => nV(nW.error);
nW.readAsDataURL(new Blob([nS], { type: nT }));
});
}
async function restoreBackup(nX) {
try {
let nY = new Uint8Array(await nX.arrayBuffer());
if (isEncryptedBackup(nY)) {
const nZ = new DataView(nY.buffer, nY.byteOffset, nY.byteLength).getUint32(8, false);
if (nZ < BACKUP_MIN_ITERATIONS || nZ > BACKUP_MAX_ITERATIONS)
throw new Error(t("backupDamaged"));
let n_ = "";
for (;;) {
const n$ = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: n_ });
if (!n$)
return;
try {
nY = await decryptBackup(nY, n$.password);
break;
}
catch (oa) {
if (!oa.wrongPassword)
throw oa;
n_ = oa.message;
}
}
}
const ob = await readZip(nY);
const oc = loadEntries();
const od = new Set(oc.map((oe) => oe.ls).filter(Boolean));
const of = new TextDecoder();
const og = [];
const oh = [];
const oi = new Map();
const oj = [];
let ol = 0;
const om = (oo) => {
if (!oi.has(oo))
oi.set(oo, { id: oo, text: "", media: {} });
return oi.get(oo);
};
for (const [op, oq] of ob) {
let or;
if (op.includes("..") || op.startsWith("/")) {
ol += 1;
continue;
}
if ((or = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(op))) {
const os = or[1], ot = or[2];
const ou = new Date(+os.slice(4), +os.slice(2, 4) - 1, +os.slice(0, 2), +ot.slice(0, 2), +ot.slice(2, 4), +ot.slice(4, 6));
const ov = of.decode(oq);
const ow = await openText(ov);
const ox = op.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(ow);
if (od.has(ox))
continue;
og.push([ox, ov]);
oh.push({ time: now(ou), text: ow, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: ox });
}
else if ((or = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(op))) {
om(or[1]).text = of.decode(oq);
}
else if ((or = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(op))) {
om(or[1]).media[or[2]] = { bytes: oq, name: op.slice(op.lastIndexOf("/") + 1) };
}
else if ((or = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(op))) {
oj.push([or[2], or[1], oq]);
}
else {
ol += 1;
}
}
const oy = [];
for (const oz of [...oi.keys()].sort()) {
const oA = oi.get(oz);
const oB = { time: now(), text: await openText(oA.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
const oC = oA.media;
if (oC.picture)
oB.photo = await bytesToDataUrl(oC.picture.bytes, backupMime(oC.picture.name));
if (oC.video)
oB.video = await bytesToDataUrl(oC.video.bytes, backupMime(oC.video.name));
if (oC.sound) {
oB.audio = await bytesToDataUrl(oC.sound.bytes, backupMime(oC.sound.name));
oB.audioName = oC.sound.name;
}
if (oC.pdf) {
oB.pdf = await bytesToDataUrl(oC.pdf.bytes, "application/pdf");
oB.pdfName = "PDF from backup";
}
oy.push(oB);
}
let oD = 0;
for (const [oE, oF] of og) {
await LainDB.put(oE, oF, "scripts");
oD += 1;
}
for (const [oG, oH, oI] of oj) {
let oJ = oG;
if (oH !== "lm")
oJ = oG.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
if (oH === "lm") {
if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(oG))
continue;
const oK = sniffMime(oI) || backupMime(oG);
const oL = mediaEndingOf(oK);
if (!oL)
continue;
oJ = oG.slice(0, oG.lastIndexOf(".")) + oL;
}
const oM = await LainDB.get(oJ, oH).catch(() => undefined);
if (oM !== undefined)
continue;
if (oH === "lm") {
const oN = sniffMime(oI) || backupMime(oG);
await LainDB.put(oJ, { mime: oN, data: new Blob([oI], { type: oN }) }, "lm");
}
else
await LainDB.put(oJ, of.decode(oI), oH);
oD += 1;
}
const oO = [...oh, ...oy];
if (oO.length > 0) {
if (!saveEntries(oc.concat(oO), () => renderList()))
return;
renderList();
}
const oP = [];
oP.push(t(oO.length === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", oO.length));
oP.push(t(oD === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", oD));
if (ol)
oP.push(t(ol === 1 ? "skippedOne" : "skippedMany").replace("{n}", ol));
alert(oP.join(", ") + ".");
}
catch (oQ) {
alert(t("restoreFailed") + (oQ && oQ.message ? oQ.message : oQ));
}
}
document.getElementById("restoreBtn").addEventListener("click", () => {
closeSettings();
backupInput.click();
});
backupInput.addEventListener("change", () => {
const oR = backupInput.files && backupInput.files[0];
backupInput.value = "";
if (oR)
restoreBackup(oR);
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
const fileSvg = (oS) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + oS + "</svg>";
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
function fileIconOf(oT) {
const oU = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(oT);
const oV = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
return oV[oU ? oU[1] : ""] || "archive";
}
function iconSpan(oW) {
const oX = document.createElement("span");
oX.className = "fileIcon";
oX.setAttribute("aria-hidden", "true");
oX.innerHTML = FILE_ICONS[oW];
return oX;
}
function mediaValue(oY, oZ) {
return { mime: mimeOf(oY) || oZ, data: oY };
}
const lmAddresses = new Map();
function lmAddress(o_, o$) {
if (!lmAddresses.has(o_)) {
const pa = URL.createObjectURL(o$);
lmAddresses.set(o_, pa);
mediaInfo.set(pa, { key: o_, mime: o$.type, blob: o$ });
}
return lmAddresses.get(o_);
}
function codeBlocksOf(pb) {
const pc = String(pb || "").split("\n");
const pd = [];
for (let pe = 0; pe < pc.length; pe++) {
if (pc[pe].trim() !== "{{")
continue;
const pf = pc.findIndex((pg, ph) => ph > pe && pg.trim() === "}}");
if (pf > pe) {
pd.push(pc.slice(pe + 1, pf).join("\n"));
pe = pf;
}
}
return pd;
}
async function backupEntryOf(pi, pj, pk) {
const pl = SCRIPT_GROUPS[pi];
const pm = new TextEncoder();
if (pj.startsWith("Code in post "))
return ["ScriptFiles/scripts/" + pj, pm.encode(await sealText(String(pk)))];
if (/^(Picture|Video|PDF|Music) in post /.test(pj))
return ["ScriptFiles/lm/" + pj, await bytesOf(pk.data)];
const pn = await LainDB.get(pj, pl.store).catch(() => undefined);
if (pn === undefined || pn === null)
return null;
if (typeof pn === "string") {
const po = pl.store === "scripts" && loadEntries().some((pp) => pp.ls === pj);
return [(po ? "posts/" : "ScriptFiles/" + pl.store + "/") + pj, pm.encode(pn)];
}
return ["ScriptFiles/" + pl.store + "/" + pj, await bytesOf(pn.data)];
}
async function groupRows(pq) {
const pr = SCRIPT_GROUPS[pq];
let ps = [];
try {
ps = await LainDB.all(pr.store);
}
catch {
ps = [];
}
if (pr.ending)
ps = ps.filter(([pu]) => pu.endsWith(pr.ending));
const pv = new Set(loadEntries().filter((pw) => pw.ls && capsuleLocked(pw.text)).map((py) => py.ls));
ps = ps.filter(([pz]) => !pv.has(pz));
ps = await Promise.all(ps.map(async ([pA, pB]) => [pA, typeof pB === "string" ? await openText(pB) : pB]));
ps = ps.map(([pC, pD]) => [pC, pD && pD.data instanceof Blob ? { mime: pD.mime, data: lmAddress(pC, pD.data) } : pD]);
ps.sort((pE, pF) => (lsSortKey(pE[0]) < lsSortKey(pF[0]) ? 1 : -1));
const pG = pr.fromPosts;
if (!pG)
return ps;
const pH = [];
for (const pI of loadEntries().reverse()) {
if (capsuleLocked(pI.text))
continue;
const pJ = pI.time || "";
if (pG === "code") {
codeBlocksOf(pI.text).forEach((pK) => pH.push(["Code in post " + pJ + ".lcode", pK]));
continue;
}
if (pG === "picture" && safeMedia(pI.photo, "image"))
pH.push(["Picture in post " + pJ + ".lpic", mediaValue(pI.photo, "image/jpeg")]);
if (pG === "video" && safeMedia(pI.video, "video"))
pH.push(["Video in post " + pJ + ".lvideo", Object.assign(mediaValue(pI.video, "video/mp4"), { thumb: pI.videoThumb || null })]);
if (pG === "pdf" && safePdf(pI.pdf))
pH.push(["PDF in post " + pJ + ".lpdf", mediaValue(pI.pdf, "application/pdf")]);
if (pG === "music" && safeMedia(pI.audio, "audio"))
pH.push(["Music in post " + pJ + ".lmusic", Object.assign(mediaValue(pI.audio, "audio/mpeg"), { thumb: pI.audioCover || null })]);
}
return [...pH, ...ps];
}
const thumbCache = new Map();
const scriptThumbObserver = "IntersectionObserver" in window
? new IntersectionObserver((pL, pM) => {
pL.forEach((pN) => {
if (!pN.isIntersecting)
return;
pM.unobserve(pN.target);
pN.target.__run();
});
}, { root: scriptsList, rootMargin: "200px" })
: null;
function scaleTo(pO, pP) {
return new Promise((pQ, pR) => {
const pS = new Image();
pS.onload = () => {
const pT = Math.min(1, pP / Math.max(pS.width, pS.height));
const pU = document.createElement("canvas");
pU.width = Math.max(1, Math.round(pS.width * pT));
pU.height = Math.max(1, Math.round(pS.height * pT));
pU.getContext("2d").drawImage(pS, 0, 0, pU.width, pU.height);
pQ(pU.toDataURL("image/jpeg", 0.8));
};
pS.onerror = () => pR(new Error("no picture"));
pS.src = pO;
});
}
function thumbOf(pV) {
if (!thumbCache.has(pV.data)) {
const pW = String(pV.mime || "");
let pX;
if (pW.startsWith("image/"))
pX = Promise.resolve(pV.data);
else if (pW.startsWith("video/"))
pX = pV.thumb ? Promise.resolve(pV.thumb) : posterFor(pV.data).catch(() => videoPlaceholder());
else if (pW.startsWith("audio/"))
pX = pV.thumb ? Promise.resolve(pV.thumb) : audioPlaceholder();
else
pX = lainPdfCache.has(pV.data) ? Promise.resolve(lainPdfCache.get(pV.data)) : renderFirstPage(pV.data).then((pY) => { lainPdfCache.set(pV.data, pY); return pY; });
const pZ = pX.then((p_) => scaleTo(p_, 120));
pZ.catch(() => thumbCache.delete(pV.data));
thumbCache.set(pV.data, pZ);
}
return thumbCache.get(pV.data);
}
function makeThumb(p$) {
const qa = document.createElement("div");
qa.className = "scriptThumb";
qa.setAttribute("aria-hidden", "true");
const qb = String(p$.mime || "").startsWith("video/") ? t("kindVideo") : String(p$.mime || "").startsWith("image/") ? t("kindPicture") : String(p$.mime || "").startsWith("audio/") ? t("music") : "PDF";
qa.__run = () => {
thumbOf(p$).then((qc) => {
const qd = document.createElement("img");
qd.alt = "";
qd.src = qc;
qa.replaceChildren(qd);
}).catch(() => { qa.textContent = qb; });
};
if (scriptThumbObserver)
scriptThumbObserver.observe(qa);
else
qa.__run();
return qa;
}
function previewOf(qe, qf) {
if (typeof qf === "object") {
const qg = String(qf.mime || "");
return qg.startsWith("video/") ? t("kindVideo") : qg.startsWith("image/") ? t("kindPicture") : qg.startsWith("audio/") ? t("music") : "PDF";
}
const qh = String(qf).split("\n").map((qi) => qi.trim()).filter((qj) => qj && qj !== "{{" && qj !== "}}").join(" ")
.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
.replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
.replace(/^[#>-]\s*/, "")
.trim();
const qk = qh || "(empty)";
return qe.endsWith(".lcode") ? t("codeColon") + qk : qk;
}
async function groupSendEntries(ql) {
const qm = [];
for (const [qn, qo] of await groupRows(ql)) {
const qp = await backupEntryOf(ql, qn, qo);
if (qp)
qm.push(qp);
}
return qm;
}
async function fillScripts() {
scriptsList.textContent = "";
document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
if (scriptsGroup === null) {
scriptsTitle.textContent = t("files");
for (const qq of Object.keys(SCRIPT_GROUPS)) {
const qs = (await groupRows(qq)).length;
const qt = document.createElement("div");
qt.className = "scriptGroup groupRow";
const qu = document.createElement("button");
qu.type = "button";
qu.className = "groupOpen";
qu.append(iconSpan(GROUP_ICON[qq]), document.createTextNode(SCRIPT_GROUPS[qq].title + " (" + qs + ")"));
qu.addEventListener("click", () => { scriptsGroup = qq; fillScripts(); });
const qv = document.createElement("button");
qv.type = "button";
qv.className = "groupSend";
qv.setAttribute("aria-label", t("sendToDevice"));
qv.innerHTML = CODE_ICON_SEND;
qv.addEventListener("click", () => openSendDevice(() => groupSendEntries(qq)));
qt.append(qu, qv);
scriptsList.appendChild(qt);
}
return;
}
scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
const qw = await groupRows(scriptsGroup);
if (qw.length === 0) {
const qx = document.createElement("div");
qx.className = "scriptsEmpty";
qx.textContent = t("noFilesHere");
scriptsList.appendChild(qx);
}
let qy = null;
let qz = null;
for (const [qA, qB] of qw) {
const qC = dayOf(qA);
if (qC) {
if (qC.y !== qy) {
const qD = document.createElement("div");
qD.className = "yearMark";
qD.textContent = String(qC.y);
scriptsList.appendChild(qD);
qy = qC.y;
qz = null;
}
const qE = qC.y * 10000 + qC.m * 100 + qC.d;
if (qE !== qz) {
const qF = document.createElement("div");
qF.className = "dayMark";
qF.textContent = dayOnScreen(qC.y, qC.m, qC.d);
scriptsList.appendChild(qF);
qz = qE;
}
}
const qG = typeof qB === "object";
const qH = document.createElement("div");
qH.className = qG ? "scriptRow mediaRow" : "scriptRow";
const qI = document.createElement("div");
qI.className = "scriptMain";
qI.addEventListener("click", () => {
if (qG)
openMediaFile(qA, qB);
else
openScriptFile(qA, qB);
});
const qJ = document.createElement("div");
qJ.className = "scriptPreview";
qJ.textContent = previewOf(qA, qB);
const qK = document.createElement("span");
qK.className = "scriptName";
const qL = document.createElement("span");
qL.className = "scriptFileName";
qL.textContent = qA;
qK.append(qL, iconSpan(fileIconOf(qA)));
qI.append(qJ, qK);
const qM = document.createElement("span");
qM.className = "md-codeTools";
const qN = document.createElement("button");
qN.type = "button";
qN.setAttribute("aria-label", t("downloadWord") + qA);
qN.innerHTML = CODE_ICON_DOWNLOAD;
qN.addEventListener("click", async () => {
if (qG) {
const qO = await (await fetch(qB.data)).blob();
shareOrDownload(new File([qO], qA, { type: qB.mime }));
}
else {
shareOrDownload(new File([qB], qA, { type: "text/plain" }));
}
});
qM.appendChild(qN);
if (qG)
qH.append(makeThumb(qB));
qH.append(qI, qM);
scriptsList.appendChild(qH);
}
}
function openScriptFile(qP, qQ) {
const qR = document.createElement("div");
qR.className = "text";
const qS = document.createElement("div");
qS.className = "scriptFileTitle";
qS.textContent = qP;
qR.appendChild(qS);
if (qP.endsWith(".lcode")) {
const qT = document.createElement("code");
qT.textContent = String(qQ);
const qU = document.createElement("pre");
qU.className = "md-code language-arm";
qU.appendChild(qT);
qR.appendChild(codeBox(qU, qT));
}
else {
renderLainScript(qR, String(qQ));
}
openFullPanel(qR);
}
function openMediaFile(qV, qW) {
const qX = document.createElement("div");
qX.className = "text";
const qY = document.createElement("div");
qY.className = "scriptFileTitle";
qY.textContent = qV;
qX.appendChild(qY);
const qZ = safeMedia(qW.data, "image");
const q_ = safeMedia(qW.data, "video");
const q$ = safeMedia(qW.data, "audio");
const ra = safePdf(qW.data);
if (qW.mime.startsWith("video/") && q_) {
const rb = document.createElement("video");
rb.className = "codeFullMedia";
rb.controls = true;
rb.playsInline = true;
rb.src = videoSrc(q_);
qX.appendChild(rb);
}
else if (qW.mime.startsWith("image/") && qZ) {
const rc = document.createElement("img");
rc.className = "codeFullMedia";
rc.alt = qV;
rc.src = qZ;
qX.appendChild(rc);
}
else if (qW.mime.startsWith("audio/") && q$) {
const rd = document.createElement("audio");
rd.controls = true;
rd.src = videoSrc(q$);
qX.appendChild(rd);
}
else if (qW.mime === "application/pdf" && ra) {
const re = document.createElement("iframe");
re.className = "scriptPdf";
re.title = qV;
re.src = ra;
qX.appendChild(re);
}
else {
const rf = document.createElement("p");
rf.textContent = t("fileNotShown");
qX.appendChild(rf);
}
openFullPanel(qX);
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
const rg = txtInput.files[0];
txtInput.value = "";
if (!rg)
return;
scriptsMsg.textContent = "";
const rh = fileKind(rg);
if (!rh) {
scriptsMsg.textContent = t("fileNotUploaded");
return;
}
if (rg.size > rh.max) {
scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(rh.max / (1024 * 1024) * 10) / 10);
return;
}
if (rh.text) {
const ri = new Uint8Array(await rg.slice(0, 8192).arrayBuffer());
if (ri.includes(0)) {
scriptsMsg.textContent = t("notTextFile");
return;
}
}
else if (!signatureMatches(new Uint8Array(await rg.slice(0, 16).arrayBuffer()), rh.mime)) {
scriptsMsg.textContent = t("notLookLike").replace("{m}", rh.mime);
return;
}
try {
const rj = lsNameNow(rh.ext);
if (!rh.text) {
await LainDB.put(rj, { mime: rh.mime, data: new Blob([rg], { type: rh.mime }) }, "lm");
}
else {
await LainDB.put(rj, await rg.text(), "scripts");
}
await fillScripts();
}
catch {
scriptsMsg.textContent = t("couldNotSaveFileShort");
}
});
plusBtn.addEventListener("click", (rk) => {
rk.stopPropagation();
const rl = plusMenu.hidden;
plusMenu.hidden = !rl;
plusBtn.setAttribute("aria-expanded", String(rl));
closeSettings();
});
plusMenu.addEventListener("click", (rm) => {
if (rm.target.closest("button")) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
document.addEventListener("click", (rn) => {
if (!plusMenu.contains(rn.target) && rn.target !== plusBtn) {
plusMenu.hidden = true;
plusBtn.setAttribute("aria-expanded", "false");
}
});
photoBtn.addEventListener("click", () => fileInput.click());
function openCapsuleDialog() {
const ro = document.getElementById("capsuleWrap");
const rp = document.getElementById("capsuleDate");
const rq = document.getElementById("capsuleTime");
const rr = document.getElementById("capsuleError");
const rs = document.getElementById("capsuleOk");
const rt = document.getElementById("capsuleRemove");
const ru = document.getElementById("capsuleCancel");
const rv = capsuleOf(messageBox.value);
rp.value = (rv ? rv.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
rq.value = rv && rv.hasTime ? rv.opens.toTimeString().slice(0, 5) : "00:00";
rt.hidden = !rv;
rr.textContent = "";
const rw = () => {
ro.hidden = true;
rs.removeEventListener("click", rx);
rt.removeEventListener("click", rA);
ru.removeEventListener("click", rw);
};
const rx = () => {
const ry = visibleText(messageBox.value);
if (!ry.trim()) {
rr.textContent = t("writeThenTime");
return;
}
const rz = new Date(rp.value + "T" + (rq.value || "00:00"));
if (!rp.value || isNaN(rz.getTime())) {
rr.textContent = t("chooseDate");
return;
}
if (rz.getTime() <= Date.now()) {
rr.textContent = t("chooseFuture");
return;
}
messageBox.value = "[capsule " + rp.value + (rq.value ? " " + rq.value : "") + "]\n" + ry;
messageBox.dispatchEvent(new Event("input"));
rw();
};
const rA = () => {
messageBox.value = visibleText(messageBox.value);
messageBox.dispatchEvent(new Event("input"));
rw();
};
rs.addEventListener("click", rx);
rt.addEventListener("click", rA);
ru.addEventListener("click", rw);
ro.hidden = false;
rp.focus();
}
document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function monthOfTime(rB) {
const rC = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(rB || "");
if (!rC)
return null;
const rD = MONTH_NAMES.findIndex((rE) => rE.slice(0, 3) === rC[2].slice(0, 3));
return rD < 0 ? null : { year: +rC[3], month: rD };
}
function bookEl(rF, rG, rH) {
const rI = document.createElement(rF);
if (rG)
rI.className = rG;
if (rH !== undefined)
rI.textContent = rH;
return rI;
}
async function printMonthlyBook(rJ) {
const [rK, rL] = rJ.split("-").map(Number);
const rM = loadEntries().filter((rN) => {
const rO = monthOfTime(rN.time);
return rO && rO.year === rK && rO.month === rL - 1 && !capsuleLocked(rN.text);
});
const rP = document.getElementById("bookError");
if (!rM.length) {
rP.textContent = t("noPostsIn").replace("{m}", monthOnScreen(rL - 1)).replace("{y}", rK);
return false;
}
const rQ = document.getElementById("bookView");
rQ.textContent = "";
const rR = bookEl("div", "bookCover");
rR.appendChild(bookEl("h1", "", "Wired"));
rR.appendChild(bookEl("h2", "", monthOnScreen(rL - 1) + " " + rK));
rR.appendChild(bookEl("p", "", rM.length + (rM.length === 1 ? t("postOne") : t("postMany"))));
rQ.appendChild(rR);
const rS = [];
for (const rT of rM) {
const rU = bookEl("div", "bookPost");
rU.appendChild(bookEl("div", "bookDate", timeOnScreen(rT.time)));
const rV = visibleText(rT.text);
if (rV)
rU.appendChild(bookEl("div", "bookText", rV));
const rW = safeMedia(rT.photo, "image");
if (rW) {
const rX = document.createElement("img");
rX.src = rW;
rX.alt = t("photoFromPost");
rS.push(rX);
rU.appendChild(rX);
}
const rY = [];
if (safeMedia(rT.video, "video"))
rY.push(t("videoNotPrinted"));
if (safeMedia(rT.audio, "audio"))
rY.push(t("musicNotPrinted"));
if (safePdf(rT.pdf))
rY.push(t("pdfNotPrinted"));
if (rY.length)
rU.appendChild(bookEl("div", "bookNote", rY.join(" \u00B7 ")));
rQ.appendChild(rU);
}
await Promise.all(rS.map((rZ) => (rZ.decode ? rZ.decode().catch(() => { }) : Promise.resolve())));
const r_ = () => {
document.documentElement.classList.remove("printing");
document.body.classList.remove("printing");
rQ.textContent = "";
window.removeEventListener("afterprint", r_);
};
window.addEventListener("afterprint", r_);
document.documentElement.classList.add("printing");
document.body.classList.add("printing");
window.print();
return true;
}
function openBookDialog() {
const r$ = document.getElementById("bookWrap");
const sa = document.getElementById("bookMonth");
const sb = document.getElementById("bookError");
const sc = document.getElementById("bookOk");
const sd = document.getElementById("bookCancel");
const se = new Date();
sa.value = se.getFullYear() + "-" + String(se.getMonth() + 1).padStart(2, "0");
sb.textContent = "";
r$.hidden = false;
const sf = () => {
r$.hidden = true;
sc.removeEventListener("click", sg);
sd.removeEventListener("click", sf);
};
const sg = async () => {
if (!sa.value) {
sb.textContent = t("chooseMonth");
return;
}
if (await printMonthlyBook(sa.value))
sf();
};
sc.addEventListener("click", sg);
sd.addEventListener("click", sf);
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
function durationText(sh) {
const si = Math.max(0, Math.round(sh));
if (si < 60)
return t("lessThanMinute");
const sj = Math.floor(si / 3600);
const sk = Math.round((si % 3600) / 60);
const sl = (sm, sn, so) => (sm === 1 ? t(sn) : t(so)).replace("{n}", sm);
if (sj === 0)
return sl(sk, "aboutMinuteOne", "aboutMinuteMany");
const sp = sk === 60 ? [sj + 1, 0] : [sj, sk];
return sl(sp[0], "aboutHourOne", "aboutHourMany") + (sp[1] ? " " + sl(sp[1], "minuteOne", "minuteMany") : "");
}
async function sealBackup(sq, sr) {
const ss = makeZip(sr.map(([st, su]) => ({ name: st, data: su })));
const sv = await encryptBackup(new Uint8Array(await ss.arrayBuffer()), sq);
const sw = Array.from(crypto.getRandomValues(new Uint8Array(6)), (sx) => "0123456789abcdefghijklmnopqrstuvwxyz"[sx % 36]).join("");
return { bytes: sv, session: sw };
}
function buildCodes(sy, sz) {
const { bytes: sA, session: sB } = sy;
const sC = Math.max(1, Math.ceil(sA.length / TRANSFER_CHUNK));
const sD = [];
for (let sE = 0; sE < sC; sE++) {
const sF = sz === null
? "WIRED2|" + sB + "|" + (sE + 1) + "|" + sC + "|"
: "WIRED3|" + sB + "|" + (sE + 1) + "|" + sC + "|" + sz + "|";
const sG = new TextEncoder().encode(sF);
const sH = sA.subarray(sE * TRANSFER_CHUNK, (sE + 1) * TRANSFER_CHUNK);
const sI = new Uint8Array(sG.length + sH.length);
sI.set(sG, 0);
sI.set(sH, sG.length);
sD.push(sI);
}
let sJ = 0;
for (const sK of sD)
sJ = Math.max(sJ, makeQr(sK).getModuleCount());
sD.typeNumber = (sJ - 17) / 4;
return sD;
}
function clockText(sL) {
const sM = Math.max(0, Math.round(sL));
const sN = Math.floor(sM / 60);
const sO = sM % 60;
if (sN === 0)
return t("secOnly").replace("{s}", sO);
return t("minSec").replace("{m}", sN).replace("{s}", sO);
}
function makeQr(sP, sQ = 0) {
let sR = "";
for (const sS of sP)
sR += String.fromCharCode(sS);
const sT = qrcode(sQ, "L");
sT.addData(sR, "Byte");
sT.make();
return sT;
}
function codeImage(sU, sV) {
return makeQr(sU, sV).createDataURL(6, 4);
}
function codePixels(sW, sX, sY) {
const sZ = sW.getModuleCount();
const s_ = new Uint8Array(sY * sY);
const s$ = Math.floor((sY - sZ * sX) / 2);
for (let ta = 0; ta < sZ; ta++) {
for (let tb = 0; tb < sZ; tb++) {
if (!sW.isDark(ta, tb))
continue;
for (let tc = 0; tc < sX; tc++) {
const td = (s$ + ta * sX + tc) * sY + s$ + tb * sX;
s_.fill(1, td, td + sX);
}
}
}
return s_;
}
let qrLibsReady = null;
function loadQrLibs() {
if (!qrLibsReady) {
qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((te) => new Promise((tf, tg) => {
const th = document.createElement("script");
th.src = te;
th.onload = tf;
th.onerror = () => tg(new Error("Could not load " + te));
document.head.appendChild(th);
}))).catch((ti) => { qrLibsReady = null; throw ti; });
}
return qrLibsReady;
}
async function openSendDevice(tj) {
const tk = typeof tj === "function" ? tj : null;
closeSettings();
const tl = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
if (!tl)
return;
let tm;
let tn;
try {
await loadQrLibs();
const tp = tk ? await tk() : (await backupFiles()).files;
if (tp.length === 0) {
alert(t("noFilesBackup"));
return;
}
tm = await sealBackup(tl.password, tp);
tn = buildCodes(tm, null);
}
catch (tq) {
alert(t("couldNotMakeCodes") + (tq && tq.message ? tq.message : tq));
return;
}
if (tn.length > 400 && !confirm(t("confirmTransfer").replace("{n}", tn.length).replace("{t}", durationText(tn.length / TRANSFER_START_FPS))))
return;
scriptsOverlay.hidden = true;
const tr = document.getElementById("transferView");
const ts = document.getElementById("transferImg");
const tt = document.getElementById("transferCount");
const tu = document.getElementById("transferTestInfo");
const tv = document.getElementById("transferPlay");
const tw = document.getElementById("transferTest");
const ty = document.getElementById("transferGif");
const tz = document.getElementById("transferVideo");
const tA = document.getElementById("transferFps");
const tB = document.getElementById("transferFpsValue");
const tC = document.getElementById("transferEstimate");
const tD = tn.reduce((tE, tF) => tE + tF.length, 0) / tn.length / 1000;
let tG = TRANSFER_START_FPS;
let tH = 0;
let tI = null;
let tJ = -1;
let tK = tn;
let tL = new Map();
const tM = (tN) => {
if (!tL.has(tN))
tL.set(tN, codeImage(tK[tN], tK.typeNumber));
return tL.get(tN);
};
const tO = () => {
tt.textContent = t("frameLine").replace("{i}", tH + 1).replace("{n}", tK.length).replace("{kb}", (tG * tD).toFixed(1)).replace("{t}", clockText(tK.length / tG));
tB.textContent = tG + " fps";
tC.textContent = t(tn.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(tn.length / tG)).replace("{n}", tn.length);
if (tJ >= 0)
tu.textContent = t("testStep").replace("{k}", tJ + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", tG);
};
const tP = (tQ) => {
if (tQ >= tK.length && tJ >= 0) {
tV();
return;
}
tH = (tQ + tK.length) % tK.length;
ts.src = tM(tH);
if (tH === tK.length - 1) {
ty.hidden = false;
tz.hidden = ue().length === 0;
}
tO();
};
const tR = (tS) => {
tv.innerHTML = tS ? ICON_PAUSE : ICON_PLAY;
tv.setAttribute("aria-label", t(tS ? "pause" : "play"));
};
const tT = () => {
clearInterval(tI);
tI = setInterval(() => tP(tH + 1), 1000 / tG);
tR(true);
};
const tU = () => {
clearInterval(tI);
tI = null;
tR(false);
};
const tV = () => {
tJ++;
if (tJ >= TEST_SPEEDS.length) {
tW(true);
return;
}
tG = TEST_SPEEDS[tJ];
tA.value = tG;
tK = buildCodes(tm, tG);
tL = new Map();
tP(0);
tT();
};
const tW = (tX) => {
tJ = -1;
tK = tn;
tL = new Map();
tG = TRANSFER_START_FPS;
tA.value = tG;
tU();
tw.textContent = t("speedTest");
tP(0);
tu.hidden = !tX;
tu.textContent = tX ? t("testDone") : "";
};
const tY = () => {
tu.hidden = false;
tw.textContent = t("stopTest");
tJ = -1;
tV();
};
const tZ = () => {
tU();
tJ = -1;
tr.hidden = true;
ts.removeAttribute("src");
ty.hidden = true;
tz.hidden = true;
tu.hidden = true;
tw.textContent = t("speedTest");
};
const t_ = async () => {
ty.disabled = true;
ty.textContent = t("preparingGif");
try {
await loadQrLibs();
const t$ = (makeQr(tn[0], tn.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
const ua = await encodeGif(t$, t$, tn.length, Math.max(2, Math.round(100 / tG)), (ub) => codePixels(makeQr(tn[ub], tn.typeNumber), TRANSFER_GIF_SCALE, t$));
uE(ua, "wired-" + tm.session + ".gif");
}
catch (uc) {
alert(t("couldNotMakeGif") + (uc && uc.message ? uc.message : uc));
}
finally {
ty.disabled = false;
ty.textContent = t("downloadGif");
}
};
const ud = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
function ue() {
if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
return [];
return ud.filter((uf) => MediaRecorder.isTypeSupported(uf));
}
const ug = async () => {
const uh = ue();
if (uh.length === 0) {
alert(t("videoUnsupported"));
return;
}
tz.disabled = true;
tz.textContent = t("preparingVideo");
try {
await loadQrLibs();
const ui = (makeQr(tn[0], tn.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
const uj = document.createElement("canvas");
uj.width = ui;
uj.height = ui;
const uk = uj.getContext("2d");
const ul = uk.createImageData(ui, ui);
let um = null;
let un = null;
for (const uo of uh) {
try {
um = new MediaRecorder(uj.captureStream(tG), { mimeType: uo, videoBitsPerSecond: 8000000 });
un = uo;
break;
}
catch { }
}
if (!um)
throw new Error(t("videoUnsupported"));
const up = [];
um.ondataavailable = (uq) => { if (uq.data && uq.data.size)
up.push(uq.data); };
const ur = new Promise((us) => { um.onstop = us; });
um.start();
const ut = 1000 / tG;
const uu = performance.now();
for (let uv = 0; uv < tn.length; uv++) {
await new Promise((uw) => setTimeout(uw, Math.max(0, uu + uv * ut - performance.now())));
const ux = codePixels(makeQr(tn[uv], tn.typeNumber), TRANSFER_VIDEO_SCALE, ui);
const uy = ul.data;
for (let uz = 0; uz < ux.length; uz++) {
const uA = ux[uz] ? 0 : 255;
uy[uz * 4] = uA;
uy[uz * 4 + 1] = uA;
uy[uz * 4 + 2] = uA;
uy[uz * 4 + 3] = 255;
}
uk.putImageData(ul, 0, 0);
}
await new Promise((uB) => setTimeout(uB, ut));
um.stop();
await ur;
const uC = un.startsWith("video/mp4") ? "mp4" : "webm";
uE(new Blob(up, { type: un.split(";")[0] }), "wired-" + tm.session + "." + uC);
}
catch (uD) {
alert(t("couldNotMakeVideo") + (uD && uD.message ? uD.message : uD));
}
finally {
tz.disabled = false;
tz.textContent = t("downloadVideo");
}
};
const uE = (uF, uG) => {
const uH = URL.createObjectURL(uF);
const uI = document.createElement("a");
uI.href = uH;
uI.download = uG;
document.body.appendChild(uI);
uI.click();
uI.remove();
setTimeout(() => URL.revokeObjectURL(uH), 300000);
};
document.getElementById("transferPrev").innerHTML = ICON_PREV;
document.getElementById("transferNext").innerHTML = ICON_NEXT;
document.getElementById("transferPrev").onclick = () => tP(tH - 1);
document.getElementById("transferNext").onclick = () => tP(tH + 1);
tv.onclick = () => (tI ? tU() : tT());
tw.onclick = () => (tJ >= 0 ? tW(false) : tY());
tA.oninput = () => {
if (tJ >= 0) {
tA.value = tG;
return;
}
tG = Number(tA.value);
tO();
if (tI)
tT();
};
ty.onclick = t_;
tz.onclick = ug;
document.getElementById("transferClose").onclick = tZ;
tr.hidden = false;
ty.hidden = true;
tz.hidden = true;
tu.hidden = true;
tA.min = TRANSFER_MIN_FPS;
tA.max = TRANSFER_MAX_FPS;
tA.value = TRANSFER_START_FPS;
tP(0);
tT();
}
async function openReceiveDevice() {
closeSettings();
const uJ = document.getElementById("receiveView");
const uK = document.getElementById("receiveVideo");
const uL = document.getElementById("receiveStatus");
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert(t("cannotUseCamera"));
return;
}
try {
await loadQrLibs();
}
catch (uM) {
alert(t("cannotUseCamera"));
return;
}
let uN;
try {
uN = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
}
catch {
alert(t("cameraAllow"));
return;
}
const uO = document.createElement("canvas");
const uP = uO.getContext("2d", { willReadFrequently: true });
const uQ = new Map();
let uR = 0;
let uS = null;
let uT = 0;
let uU = true;
const uV = () => {
uU = false;
uN.getTracks().forEach((uW) => uW.stop());
uK.srcObject = null;
uJ.hidden = true;
};
document.getElementById("receiveClose").onclick = uV;
const uX = async () => {
uV();
let uY;
try {
const uZ = [...uQ.keys()].sort((u_, u$) => u_ - u$).map((va) => uQ.get(va));
uY = new Uint8Array(uZ.reduce((vb, vc) => vb + vc.length, 0));
let vd = 0;
for (const ve of uZ) {
uY.set(ve, vd);
vd += ve.length;
}
}
catch {
alert(t("codesNotRead"));
return;
}
await restoreBackup(new File([uY], "transfer.enc", { type: "application/octet-stream" }));
};
const vf = [];
let vg = null;
const vh = () => {
const vi = document.getElementById("receivePasses");
vi.replaceChildren();
for (const vj of vf) {
if (!vj.ended || vj.firstIndex !== 1)
continue;
const vk = Math.max(0.001, (vj.last - vj.first) / 1000);
const vl = vj.seen.size > 1 ? (vj.seen.size - 1) / vk : 0;
const vm = document.createElement("li");
vm.textContent = t("passStats")
.replace("{f}", vj.fps ? vj.fps + " fps" : t("speedNotMarked"))
.replace("{r}", vj.seen.size)
.replace("{n}", uT)
.replace("{m}", uT - vj.seen.size)
.replace("{s}", vl.toFixed(1));
vi.appendChild(vm);
}
};
const vn = (vo, vp) => {
const vq = Date.now();
if (!vg || vo < vg.lastIndex) {
if (vg)
vg.ended = true;
vg = { fps: vp, seen: new Set(), first: vq, last: vq, lastIndex: 0, firstIndex: vo, ended: false };
vf.push(vg);
vh();
}
if (vp !== null)
vg.fps = vp;
if (vg.seen.has(vo))
return;
vg.seen.add(vo);
vg.lastIndex = vo;
vg.last = vq;
};
const vr = () => {
if (!vg || vg.ended)
return;
document.getElementById("receiveLive").textContent = t("passLive")
.replace("{k}", vf.length)
.replace("{r}", vg.seen.size)
.replace("{n}", uT)
.replace("{m}", vg.lastIndex - vg.seen.size);
};
const vs = (vt) => {
const vu = Uint8Array.from(vt);
const vw = new TextDecoder().decode(vu.subarray(0, 48));
const vx = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(vw);
const vy = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(vw);
const vz = vx || vy;
if (!vz)
return;
const vA = vy ? +vz[4] : null;
const vB = +vz[2];
const vC = +vz[3];
if (uS === null) {
uS = vz[1];
uT = vC;
}
else if (vz[1] !== uS) {
uL.textContent = t("anotherSet");
return;
}
if (vC !== uT || vB < 1 || vB > uT)
return;
vn(vB, vA);
vr();
if (uQ.has(vB))
return;
uQ.set(vB, Uint8Array.from(vu.subarray(vz[0].length)));
if (uQ.size === 1)
uR = Date.now();
const vD = (Date.now() - uR) / 1000;
const vE = uQ.size >= 3 && uQ.size < uT ? " " + t("aboutLeft").replace("{t}", durationText((uT - uQ.size) * vD / uQ.size)) : "";
uL.textContent = t("receivedText").replace("{k}", uQ.size).replace("{n}", uT) + vE;
if (uQ.size === uT && !document.getElementById("receiveMeasure").checked)
uX();
};
document.getElementById("receivePasses").replaceChildren();
document.getElementById("receiveLive").textContent = "";
uJ.hidden = false;
uL.textContent = t("lookingForCodes");
uK.srcObject = uN;
try {
await uK.play();
}
catch { }
const vF = () => {
if (!uU)
return;
if (uK.readyState >= 2 && uK.videoWidth) {
const vG = Math.min(1, 640 / uK.videoWidth);
uO.width = Math.round(uK.videoWidth * vG);
uO.height = Math.round(uK.videoHeight * vG);
uP.drawImage(uK, 0, 0, uO.width, uO.height);
const vH = uP.getImageData(0, 0, uO.width, uO.height);
const vI = jsQR(vH.data, vH.width, vH.height);
if (vI && vI.binaryData)
vs(vI.binaryData);
}
setTimeout(vF, SCAN_INTERVAL_MS);
};
vF();
}
document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
settingsView.addEventListener("click", (vJ) => {
if (vJ.target.closest(".langRow"))
return;
if (vJ.target.closest("a[download]"))
return;
if (vJ.target.closest("a[href$='.html']"))
return;
if (vJ.target.closest(".scriptGroup")) {
settingsView.hidden = true;
syncSettingsState();
}
});
document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);
const soundBtn = document.getElementById("soundBtn");
const soundInput = document.getElementById("soundInput");
soundBtn.addEventListener("click", () => soundInput.click());
soundInput.addEventListener("change", async () => {
const vK = soundInput.files && soundInput.files[0];
soundInput.value = "";
if (!vK)
return;
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
await attachSound(vK);
});
fileInput.addEventListener("change", async () => {
const vL = fileInput.files && fileInput.files[0];
if (!vL)
return;
fileInput.value = "";
if (currentPhoto || currentVideo || currentPdf || currentAudio) {
errorMsg.textContent = t("onlyOneAttachment");
return;
}
if (vL.type === "application/pdf") {
if (vL.size > MAX_PDF_BYTES) {
errorMsg.textContent = t("pdfTooLarge");
return;
}
try {
currentPdf = await fileToDataUrl(vL);
currentPdfName = vL.name;
previewPdfName.textContent = vL.name;
previewPdfBox.style.display = "block";
errorMsg.textContent = "";
}
catch {
errorMsg.textContent = t("couldNotLoadPdf");
}
updateState();
return;
}
if (isSoundFile(vL)) {
await attachSound(vL);
return;
}
if (vL.type.startsWith("video/")) {
if (vL.size > MAX_VIDEO_BYTES) {
errorMsg.textContent = t("videoTooLarge");
return;
}
try {
const vM = await fileToDataUrl(vL);
let vN = null;
try {
vN = await withTimeout(videoThumbnail(vL), 5000);
}
catch {
vN = null;
}
currentVideo = vM;
currentVideoThumb = vN;
previewVideo.src = videoSrc(vM);
if (vN)
previewVideo.poster = vN;
else {
previewVideo.removeAttribute("poster");
posterFor(vM).catch(() => videoPlaceholder()).then((vO) => { if (currentVideo === vM)
previewVideo.poster = vO; }).catch(() => { });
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
currentPhoto = await shrinkPhoto(vL);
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
const vP = messageBox.value.trim();
if (!vP && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
return false;
const vQ = loadEntries();
if (editIndex !== null && !vQ[editIndex]) {
errorMsg.textContent = t("postGone");
return false;
}
const vR = composerDraft();
const vS = Object.assign({ time: now(), text: vP, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
const vT = editIndex !== null ? vQ[editIndex] : null;
let vU = null;
if (editIndex !== null && vQ[editIndex]) {
const vV = vQ[editIndex];
const vW = (vV.text || "") !== (vP || "") || (vV.photo || null) !== (currentPhoto || null) || (vV.video || null) !== (currentVideo || null) || (vV.pdf || null) !== (currentPdf || null) || (vV.audio || null) !== (currentAudio || null);
if (vW) {
vS.edited = true;
vQ[editIndex] = vS;
vU = vT;
}
}
else {
vQ.push(vS);
}
if (vQ.includes(vS) && !!vP && !currentPhoto && !currentVideo && !currentPdf && !currentAudio)
vS.ls = lsNameNow(textEndingOf(vP));
if (!saveEntries(vQ, () => { restoreDraft(vR); renderList(); }))
return false;
if (vQ.includes(vS) && (vS.ls || vU))
keepTextFile(vS, vU);
clearComposer();
renderList(vQ);
return true;
}
function composerDraft() {
return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
}
function restoreDraft(vX) {
editIndex = vX.editIndex;
messageBox.value = vX.text;
currentPhoto = vX.photo;
currentVideo = vX.video;
currentVideoThumb = vX.videoThumb;
currentPdf = vX.pdf;
currentPdfName = vX.pdfName;
currentAudio = vX.audio;
currentAudioMeta = vX.audioMeta;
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
openEditor(vX.text);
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
Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((vY) => {
for (const vZ of vY)
for (const v_ of vZ)
lsNames.add(v_);
}).catch(() => { });
async function moveMediaToBlobs(v$) {
for (const wa of v$) {
if (typeof wa[1] !== "string" || !wa[1].startsWith("data:"))
continue;
wa[1] = dataUrlToBlob(wa[1]);
await LainDB.put(wa[0], wa[1]).catch(() => { });
}
let wb = [];
try {
wb = await LainDB.all("lm");
}
catch {
wb = [];
}
for (const [wc, wd] of wb) {
if (!wd || typeof wd.data !== "string" || !wd.data.startsWith("data:"))
continue;
await LainDB.put(wc, { mime: wd.mime, data: dataUrlToBlob(wd.data) }, "lm").catch(() => { });
}
}
LainDB.ready.then(async (we) => {
if (we) {
mediaOk = true;
await moveMediaToBlobs(we);
for (const [wf, wg] of we) {
if (wg instanceof Blob)
addMedia(wf, wg);
}
}
try {
await startPosts(we);
}
catch {
postsBackend = "local";
}
renderList();
});
