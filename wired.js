  // Version: SemVer for the Layer:01 stage (0.x = work in progress). Raise the patch number (0.1.1, 0.1.2 ...) on every new build.
  const APP_VERSION = "0.1.287";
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

  // When the on-screen keyboard opens, some iPhone browsers (Firefox among them) do not shrink the page.
  // The page is therefore sized to the visible area, and the post list stays at the newest post if it was there.
  function fitToViewport() {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    const wasAtBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
    const root = document.documentElement.style;
    if (root.getPropertyValue("--app-h") !== h + "px") root.setProperty("--app-h", h + "px");
    if (root.getPropertyValue("--app-top") !== top + "px") root.setProperty("--app-top", top + "px");
    // iPhone can pan the whole page to show the text box. The page is fixed to the visible area, so any pan is undone here.
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    if (wasAtBottom) postList.scrollTop = postList.scrollHeight;
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitToViewport);
    window.visualViewport.addEventListener("scroll", fitToViewport);
  }
  window.addEventListener("resize", fitToViewport);
  // When the keyboard opens for a field in a dialog, the field is moved into the middle of the visible area
  document.addEventListener("focusin", (e) => {
    if (e.target.closest && e.target.closest(".dialogBox")) setTimeout(() => e.target.scrollIntoView({ block: "center" }), 350);
  });
  // Pictures (photos, PDF previews) finish loading after the list has been scrolled. If the list was at the newest post, it stays there.
  let stickToBottom = true;
  postList.addEventListener("scroll", () => {
    stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
  }, { passive: true });
  postList.addEventListener("load", (ev) => {
    if (ev.target.tagName === "IMG" && stickToBottom) postList.scrollTop = postList.scrollHeight;
  }, true);
  // A video gets its size when its metadata has loaded, which can push the newest post up
  postList.addEventListener("loadedmetadata", (ev) => {
    if (ev.target.tagName === "VIDEO" && stickToBottom) postList.scrollTop = postList.scrollHeight;
  }, true);
  // A tapped button in the list (Copy, full screen, Play) gets focus, and the browser then scrolls the list to the top.
  // The list keeps the place it had before the tap.
  let tapScrollKeep = null;
  postList.addEventListener("pointerdown", (ev) => {
    tapScrollKeep = ev.target.closest && ev.target.closest("button") ? postList.scrollTop : null;
  }, true);
  postList.addEventListener("click", (ev) => {
    if (tapScrollKeep !== null && ev.target.closest && ev.target.closest("button")) postList.scrollTop = tapScrollKeep;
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
  let currentVideoThumb = null; // first frame of the attached video, shown before it is played
  let currentPdfName = "";
  let currentAudio = null; // data URL of the attached sound file
  let currentAudioMeta = null; // its tags: name, title, artist, album, year, duration, cover
  // Videos are kept in the browser's storage, so they must stay small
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

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  let editIndex = null; // index of the entry being edited, null = new entry

  // Posts of the first test versions were saved under this key
  const LEGACY_KEY = "kurznachrichten_test";
  // Converts a post saved under the legacy key into the current format
  function convertLegacyEntry(e) {
    return {
      time: e.time,
      text: e.text,
      emojis: e.emojis || [],
      photo: e.photo || null,
      video: e.video || null,
      edited: !!e.edited
    };
  }

  // Media of the posts (pictures, videos, music files, PDFs and their small pictures) is kept as Blobs in LainDB (IndexedDB).
  // The saved posts hold only a short reference to each one.
  const LainDB = window.LainDB || { ready: Promise.resolve(null), put: () => Promise.reject(new Error("no LainDB")), del: () => Promise.resolve(), get: () => Promise.resolve(undefined), keys: () => Promise.resolve([]), move: () => Promise.resolve(), all: () => Promise.resolve([]) };
  const VIDEO_REF = "lainDB:";
  const MEDIA_FIELDS = ["photo", "videoThumb", "video", "pdf", "audio", "audioCover"];
  const mediaUrls = new Map(); // key -> Blob address (blob:) of the media, loaded at start and kept while the page is open
  const mediaInfo = new Map(); // Blob address -> { key, mime, blob }
  const pendingMedia = [];     // LainDB writes of new media; the posts are saved after they are done
  let mediaOk = false; // true once LainDB is open; until then media is stored inline, as before
  // The type of a data URL, a Blob address or a Blob
  function mimeOf(src) {
    if (src instanceof Blob) return src.type;
    if (mediaInfo.has(src)) return mediaInfo.get(src).mime;
    const m = /^data:([^;,]+)/.exec(String(src));
    return m ? m[1] : "";
  }
  // A data URL as a Blob
  function dataUrlToBlob(dataUrl) {
    const raw = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new Blob([bytes], { type: mimeOf(dataUrl) });
  }
  // Media is encrypted in LainDB with the same key as the posts. A stored record is { mime, enc: 1, data: ciphertext Blob }.
  // Older records (plain Blobs, or { mime, data: Blob }) are sealed again at start.
  const MEDIA_AD = new TextEncoder().encode("media");
  async function sealedMedia(blob, mime = blob.type) {
    const key = await capsuleKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: MEDIA_AD, tagLength: 128 }, key, await blob.arrayBuffer()));
    const out = new Uint8Array(12 + cipher.length);
    out.set(iv, 0);
    out.set(cipher, 12);
    return { mime: mime, enc: 1, data: new Blob([out], { type: "application/octet-stream" }) };
  }
  // The plain Blob of a stored media record; null when the record holds no media
  async function openMediaRecord(value) {
    if (value instanceof Blob) return value;
    if (!value || !(value.data instanceof Blob)) return null;
    if (!value.enc) return value.data;
    const bytes = new Uint8Array(await value.data.arrayBuffer());
    const plain = await decryptFirst({ name: "AES-GCM", iv: bytes.subarray(0, 12), additionalData: MEDIA_AD, tagLength: 128 }, bytes.subarray(12));
    return new Blob([plain], { type: value.mime || "" });
  }
  // A Blob gets its Blob address, which is what the page shows and what a post keeps while the page is open
  function addMedia(key, blob) {
    const url = URL.createObjectURL(blob);
    mediaUrls.set(key, url);
    mediaInfo.set(url, { key: key, mime: blob.type, blob: blob });
    return url;
  }
  // The key of a media value (a data URL from the composer, or a Blob address); a new one is written to LainDB at once
  function keyForMedia(src) {
    if (mediaInfo.has(src)) return mediaInfo.get(src).key;
    const key = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const blob = dataUrlToBlob(src);
    addMedia(key, blob);
    pendingMedia.push(sealedMedia(blob).then((record) => LainDB.put(key, record)).then(() => true, () => false));
    return key;
  }
  // Waits for the media written so far. Resolves to false when one of them could not be saved.
  function flushMedia() {
    return Promise.all(pendingMedia.splice(0)).then((oks) => oks.every(Boolean));
  }
  // LainFiles of the text posts: the name is the date and time to the second, e.g. 30112026101907.ls
  const lsNames = new Set(); // every name in use (files and archive)
  function lsNameNow(ext = ".ltext") {
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const base = p2(d.getDate()) + p2(d.getMonth() + 1) + d.getFullYear() + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds());
    let name = base + ext;
    for (let n = 2; lsNames.has(name); n++) name = base + "-" + n + ext; // two saves in the same second
    lsNames.add(name);
    return name;
  }
  // Keeps the text of a text-only post as a file. An edited post gets a new file; its old file goes to LainArchive.
  function keepTextFile(entry, replaced) {
    const oldName = replaced ? replaced.ls : null;
    if (oldName) LainDB.move(oldName, "scripts", "LainArchive").catch(() => { /* the old file stays where it is */ });
    if (entry.ls) sealStored(entry.text).then((text) => LainDB.put(entry.ls, text, "scripts")).catch(() => { /* the post itself is saved */ });
  }
  // A reference is replaced by its media address; one that cannot be found stays a reference, so it is kept on save
  function resolveMedia(list) {
    for (const e of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof e[field] === "string" && e[field].startsWith(VIDEO_REF)) {
          const url = mediaUrls.get(e[field].slice(VIDEO_REF.length));
          if (url) e[field] = url;
        }
      }
    }
    return list;
  }
  // The media of a post is kept in LainDB; the post keeps a short reference to each one. Returns the entry with references.
  function mediaRefsOf(e) {
    let out = e;
    for (const field of MEDIA_FIELDS) {
      const src = e[field];
      if (typeof src !== "string" || !(src.startsWith("data:") || mediaInfo.has(src))) continue;
      out = Object.assign({}, out, { [field]: VIDEO_REF + keyForMedia(src) });
    }
    return out;
  }
  // The keys of the media that the posts refer to
  function mediaKeysIn(list) {
    const keys = new Set();
    for (const e of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof e[field] === "string" && e[field].startsWith(VIDEO_REF)) keys.add(e[field].slice(VIDEO_REF.length));
      }
    }
    return keys;
  }
  // Removes the media that no post refers to any more, from the page and from LainDB
  function removeUnusedMedia() {
    const used = mediaKeysIn(postsCache);
    for (const [key, url] of [...mediaUrls]) {
      if (used.has(key)) continue;
      URL.revokeObjectURL(url);
      mediaInfo.delete(url);
      mediaUrls.delete(key);
      LainDB.del(key).catch(() => { /* the record stays until the next save */ });
    }
  }

  // Set when the saved posts cannot be read. Saving is then refused, so the old data is not overwritten.
  let storageUnreadable = false;
  // The posts are kept in LainDB. postsCache holds them at start and after every save (videos as references),
  // so reading and saving stay simple. Without IndexedDB the posts stay in localStorage, as before.
  const POSTS_KEY = "list";
  let postsBackend = "none"; // "none" while loading, then "db" or "local"
  let postsCache = [];
  // The version of the posts record this tab last read or wrote; a save from an older version is refused
  let postsVersion = 0;
  // The posts as they are kept in localStorage (or by the first version of the app)
  function readLocalPosts() {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("posts are not a list");
      return parsed;
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy === null) return [];
    return JSON.parse(legacy).map(convertLegacyEntry);
  }
  // Loads the posts at start. Posts in localStorage move to LainDB once; the old copy is removed only after the move is checked.
  // Media still kept inline (from before the Blob change, or from localStorage) is moved to Blobs here.
  async function startPosts(rows) {
    if (rows === null) {
      postsBackend = "local";
      return;
    }
    let list = await LainDB.get(POSTS_KEY, "posts");
    const fromLocal = !Array.isArray(list);
    if (fromLocal) list = readLocalPosts();
    const before = list;
    if (mediaOk) list = list.map((e) => mediaRefsOf(e));
    const moved = list.some((e, i) => e !== before[i]);
    // Posts that are still plain text (from localStorage or an older version) are saved sealed
    const plain = list.some((e) => e.text && !isDbSealed(e.text) && !isSealed(e.text));
    if (fromLocal || moved || plain) {
      const written = (await flushMedia()) && (await sealPosts(list).then((sealed) => LainDB.put(POSTS_KEY, sealed, "posts")).then(() => true, () => false));
      if (!written) {
        // Posts still in localStorage stay there; saved posts in LainDB keep their inline media for now
        if (fromLocal) throw new Error("media");
        list = before;
        setNotice(errorMsg, "failure", t("errMediaUpdate"));
      } else if (fromLocal) {
        const check = await LainDB.get(POSTS_KEY, "posts");
        if (Array.isArray(check) && check.length === list.length && localStorage.getItem(KEY) !== null) {
          localStorage.removeItem(KEY);
        }
      }
    }
    // Old .ls, .lt and .lc names are renamed to .ltext and .lcode; a failure here leaves the names as they are
    await renameLsFiles(list).catch(() => { /* names stay as they are */ });
    await renameMediaFiles().catch(() => { /* names stay as they are */ });
    postsVersion = (await LainDB.get(POSTS_KEY + ".v", "posts")) || 0;
    postsCache = await openPosts(list);
    postsBackend = "db";
  }
  function loadEntries() {
    if (postsBackend === "db") return resolveMedia(postsCache.map((e) => Object.assign({}, e)));
    if (postsBackend === "none") return [];
    try {
      return resolveMedia(readLocalPosts());
    } catch {
      storageUnreadable = true;
      setNotice(errorMsg, "failure", t("savedUnreadable"));
      return [];
    }
  }

  // Reads the posts saved by any tab and shows them
  async function reloadPostsFromDb() {
    const list = await LainDB.get(POSTS_KEY, "posts");
    postsVersion = (await LainDB.get(POSTS_KEY + ".v", "posts")) || 0;
    postsCache = await openPosts(Array.isArray(list) ? list : []);
    renderList();
  }
  // onFail runs after a rollback in the database, so the list and the composer can show the saved state again
  // onDone runs once the save is in storage (at once when posts are kept in localStorage)
  function saveEntries(entries, onFail, onDone) {
    if (storageUnreadable) return false;
    if (postsBackend === "none") {
      setNotice(errorMsg, "error", t("stillLoading"));
      return false;
    }
    const stored = entries.map((e) => (mediaOk ? mediaRefsOf(e) : e));
    if (postsBackend === "db") {
      const previous = postsCache;
      postsCache = stored;
      // The posts are written after their new media, so a post never refers to media that is not in LainDB.
      // When that fails, the posts go back to the saved version, so the page and LainDB agree again.
      flushMedia().then((ok) => {
        if (!ok) throw new Error("media");
        return sealPosts(stored);
      }).then((sealed) => LainDB.compareAndPut(POSTS_KEY, sealed, "posts", postsVersion)).then((next) => {
        if (next === null) throw new Error("conflict");
        postsVersion = next;
        if (mediaOk) removeUnusedMedia();
        if (onDone) onDone();
      }).catch((err) => {
        const rolledBack = postsCache === stored;
        if (rolledBack) postsCache = previous;
        // Restore the screen first: reopening the editor clears the error text
        if (rolledBack && onFail) onFail();
        if (err.message === "conflict") {
          // Another tab saved first: show its posts instead of overwriting them
          setNotice(errorMsg, "failure", t("errConflict"));
          reloadPostsFromDb().catch(() => { /* the screen keeps the rolled back posts */ });
          return;
        }
        setNotice(errorMsg, "failure", err.message === "media" ? t("errMedia")
          : err.message === "seal" ? t("errSeal")
          : t("errStorage"));
      });
    } else {
      // Without LainDB a time capsule cannot be encrypted, so a new capsule is refused here (see the FAQ)
      let known = null;
      try { known = readLocalPosts(); } catch { known = null; }
      const newCapsule = entries.some((e) => e.text && capsuleOf(e.text) && !(known && known.some((x) => x.text === e.text)));
      if (newCapsule) {
        setNotice(errorMsg, "failure", t("errCapsuleLocal"));
        return false;
      }
      // Security (CWE-312): this branch writes plain text to localStorage. A new time capsule never reaches it,
      // because the check above refuses it, so capsule text is not stored unencrypted here. Normal posts are plain
      // text in this browser by design (documented in the FAQ). False positive for the new capsules, since they are refused.
      try {
        localStorage.setItem(KEY, JSON.stringify(stored));
      } catch {
        setNotice(errorMsg, "failure", t("errStorage"));
        return false;
      }
      if (onDone) onDone();
    }
    return true;
  }

  // Pictures, videos and music files are only shown when they are of the right type (stored text must not point elsewhere)
  function safeMedia(src, kind) {
    if (typeof src !== "string") return "";
    if (mediaInfo.has(src)) return mimeOf(src).startsWith(kind + "/") ? src : "";
    return src.startsWith("data:" + kind + "/") ? src : "";
  }

  // Shown under a text: characters (code points, so an emoji counts as one) and a rough token estimate
  // The icon buttons of a post are in its footer, under the text, so the header has room for the date and time
  function postToolsFooter(tools, entry, index) {
    const frag = document.createDocumentFragment();
    if (!tools) return frag;
    if (entry) {
      const sendBtn = document.createElement("button");
      sendBtn.type = "button";
      sendBtn.setAttribute("aria-label", t("sendToDevice"));
      sendBtn.innerHTML = CODE_ICON_SEND;
      // The press itself stays with the button: the card of the post also reacts to press and release, not only to the click
      for (const type of ["pointerdown", "pointerup", "touchstart", "touchend"]) sendBtn.addEventListener(type, (ev) => ev.stopPropagation());
      sendBtn.addEventListener("click", (ev) => {
        ev.stopPropagation(); // the post is not opened for editing
        openSendDevice(async () => (await postEntriesOf(entry, index + 1)).files);
      });
      tools.appendChild(sendBtn);
    }
    const rule = document.createElement("div");
    rule.className = "statRule";
    const row = document.createElement("div");
    row.className = "postToolsFooter";
    row.appendChild(tools);
    frag.append(rule, row);
    return frag;
  }

  // A PDF is only shown when it is a PDF data URL
  function safePdf(src) {
    if (typeof src !== "string") return "";
    if (mediaInfo.has(src)) return mimeOf(src) === "application/pdf" ? src : "";
    return src.startsWith("data:application/pdf;") ? src : "";
  }
  // Videos are played from a short Blob address instead of the long data text, which Safari handles slowly
  const videoAddresses = new Map(); // data URL -> Blob address, kept while the page is open
  function videoSrc(dataUrl) {
    if (mediaInfo.has(dataUrl)) return dataUrl; // already a Blob address
    if (videoAddresses.has(dataUrl)) return videoAddresses.get(dataUrl);
    const raw = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const address = URL.createObjectURL(new Blob([bytes], { type: dataUrl.slice(5, dataUrl.indexOf(";")) }));
    videoAddresses.set(dataUrl, address);
    return address;
  }
  // The Blob behind a saved video: a Blob address the app already made, or the data text decoded
  function videoBlob(dataUrl) {
    return mediaInfo.has(dataUrl) ? mediaInfo.get(dataUrl).blob : dataUrlToBlob(dataUrl);
  }
  // Gives up on a promise after a while, so a file the browser cannot show never blocks attaching
  function withTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), ms);
      promise.then((value) => { clearTimeout(timer); resolve(value); }, (err) => { clearTimeout(timer); reject(err); });
    });
  }
  // Draws one frame of a video (a blob or data URL) as a small JPEG, used as its picture (poster). The video is in the page while it works, so iPhone Safari decodes the frame.
  // Only blob addresses are played for a picture: videoSrc makes them from the video the app saved
  function videoFrame(blob) {
    return new Promise((resolve, reject) => {
      // The address is made here from the Blob and removed when the picture is taken or given up
      const url = URL.createObjectURL(blob);
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
      document.body.appendChild(v);
      let timer = null;
      const finish = (fn, value) => { clearTimeout(timer); v.remove(); URL.revokeObjectURL(url); fn(value); };
      // Without an answer in 8 seconds the picture is given up, so the post does not wait forever
      timer = setTimeout(() => finish(reject, new Error("timeout")), 8000);
      // Some browsers report only the length at first, so the frame is taken as soon as the length or the first data is there
      let seeking = false;
      const ready = () => {
        if (seeking) return;
        seeking = true;
        v.currentTime = 0.1;
      };
      v.onloadedmetadata = ready;
      v.onloadeddata = ready;
      v.onseeked = () => {
        try {
          const scale = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight, 1));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(v.videoWidth * scale));
          c.height = Math.max(1, Math.round(v.videoHeight * scale));
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          finish(resolve, c.toDataURL("image/jpeg", 0.8));
        } catch (err) {
          finish(reject, err);
        }
      };
      v.onerror = () => finish(reject, new Error("no video"));
      // Security note (CodeQL "DOM text reinterpreted as HTML"): a false positive.
      // The address is made here with URL.createObjectURL from a Blob that the app built from its own
      // stored video. No page text or HTML is written into the page, the address is a blob: address
      // for this video element only, and it is removed when the picture is taken or given up.
      v.src = url;
    });
  }
  function videoThumbnail(file) {
    return videoFrame(file);
  }
  // A blank black picture with the Wired logo in the top right corner, in the given size
  function blankPicture(W, H) {
    return new Promise((resolve) => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);
      const S = Math.round(H * 0.156), M = Math.round(H * 0.044); // logo size and margin
      const logo = new Image();
      logo.onload = () => { ctx.drawImage(logo, W - S - M, M, S, S); resolve(c.toDataURL("image/jpeg", 0.85)); };
      logo.onerror = () => resolve(c.toDataURL("image/jpeg", 0.85)); // without the logo the blank picture is still shown
      logo.src = "icon-180.png";
    });
  }
  // The default picture of a video (16:9), used when the video has no picture of its own
  let placeholderPromise = null;
  function videoPlaceholder() {
    if (!placeholderPromise) placeholderPromise = blankPicture(640, 360);
    return placeholderPromise;
  }
  // The default picture of a music file (square), used when the track has no cover
  let audioPlaceholderPromise = null;
  function audioPlaceholder() {
    if (!audioPlaceholderPromise) audioPlaceholderPromise = blankPicture(480, 480);
    return audioPlaceholderPromise;
  }
  // Posts saved without a picture: the first frame is made when the post comes into view
  const posterSource = new WeakMap();
  const posterCache = new Map();
  function posterFor(dataUrl) {
    if (!posterCache.has(dataUrl)) posterCache.set(dataUrl, Promise.resolve().then(() => videoBlob(dataUrl)).then(videoFrame));
    return posterCache.get(dataUrl);
  }
  function makePoster(vid) {
    const dataUrl = posterSource.get(vid);
    if (!dataUrl) return;
    posterFor(dataUrl).catch(() => videoPlaceholder()).then((poster) => { vid.poster = poster; }).catch(() => { /* the player shows its own */ });
  }
  const posterObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((items, obs) => {
        items.forEach((it) => {
          if (!it.isIntersecting) return;
          obs.unobserve(it.target);
          makePoster(it.target);
        });
      }, { root: postList, rootMargin: "300px" })
    : null;
  function queuePoster(vid, dataUrl) {
    if (!dataUrl) return;
    posterSource.set(vid, dataUrl);
    if (posterObserver) posterObserver.observe(vid);
    else makePoster(vid);
  }

  // LainPDF: shows the first page of a PDF post as a picture. The PDF library is loaded only when a PDF post is shown.
  const lainPdfCache = new Map(); // data URL -> rendered picture, kept while the page is open
  async function renderFirstPage(src) {
    const lib = await import("./lainpdf.mjs");
    lib.GlobalWorkerOptions.workerSrc = "./lainpdf.worker.mjs";
    const bytes = await bytesOf(src);
    const doc = await lib.getDocument({ data: bytes }).promise;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 900 / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;
    if (typeof doc.destroy === "function") doc.destroy();
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  // Picture of the first PDF page, shown above the "Open PDF" link. Hidden if the PDF cannot be drawn.
  function pdfPreviewFor(e) {
    const src = safePdf(e.pdf);
    const img = document.createElement("img");
    img.alt = t("firstPdfPage");
    img.className = "postImage";
    if (lainPdfCache.has(src)) {
      img.src = lainPdfCache.get(src);
    } else {
      renderFirstPage(src).then((url) => {
        lainPdfCache.set(src, url);
        img.src = url;
      }).catch(() => {
        img.style.display = "none";
      });
    }
    return img;
  }

  // Opens a PDF (a data URL) in a new tab. Safari does not open a PDF from a data: link, so it is turned into a Blob first
  function openPdfData(src) {
    try {
      if (mediaInfo.has(src)) {
        if (!window.open(src, "_blank")) setNotice(errorMsg, "failure", t("allowPopups"));
        return;
      }
      const bytes = Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      if (!window.open(url, "_blank")) setNotice(errorMsg, "failure", t("allowPopups"));
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch {
      setNotice(errorMsg, "failure", t("couldNotOpenPdf"));
    }
  }
  // Safari does not open a PDF from a data: link, so the stored data is turned into a Blob when the link is tapped
  function pdfLinkFor(e) {
    const src = safePdf(e.pdf);
    if (!src) return null;
    const a = document.createElement("a");
    a.href = "#";
    a.textContent = t("openPdf") + (e.pdfName ? ": " + e.pdfName : "");
    a.className = "postLink";
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      openPdfData(src);
    });
    return a;
  }

  // ---- Music files (mp3 and similar): the ID3 tags give the title, artist, album, year and cover picture ----
  const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
  const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
  const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  // Bytes as a data URL of the given type
  function bytesToDataUrl(bytes, mime) {
    let s = "";
    for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000));
    return "data:" + mime + ";base64," + btoa(s);
  }
  // The text of an ID3 frame; its first byte is the encoding (0 Latin-1, 1 and 2 UTF-16, 3 UTF-8)
  function id3Text(bytes) {
    const enc = bytes[0];
    const label = enc === 1 ? "utf-16" : enc === 2 ? "utf-16be" : enc === 3 ? "utf-8" : "iso-8859-1";
    return new TextDecoder(label).decode(bytes.subarray(1)).split("\u0000")[0].trim();
  }
  // The cover picture of an APIC frame: encoding, MIME type, picture type, description, then the image
  function id3Picture(bytes) {
    const enc = bytes[0];
    const i = bytes.indexOf(0, 1); // the MIME type ends with a zero byte
    if (i < 0) return null;
    let j = i + 2; // after the picture type byte
    if (enc === 1 || enc === 2) {
      while (j + 1 < bytes.length && (bytes[j] !== 0 || bytes[j + 1] !== 0)) j += 2;
      j += 2;
    } else {
      while (j < bytes.length && bytes[j] !== 0) j++;
      j += 1;
    }
    const image = bytes.subarray(j);
    const mime = image[0] === 0xFF && image[1] === 0xD8 ? "image/jpeg" : image[0] === 0x89 && image[1] === 0x50 ? "image/png" : "";
    return mime ? { mime: mime, bytes: image } : null;
  }
  // Reads the ID3 tags (versions 2.3 and 2.4) at the start of a file. Missing tags are left out.
  function readId3(buf) {
    const b = new Uint8Array(buf);
    const tags = {};
    if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return tags; // "ID3"
    const major = b[3];
    if (major !== 3 && major !== 4) return tags;
    const syncsafe = (i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];
    const plain = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const sizeOf = major === 4 ? syncsafe : plain;
    const end = Math.min(b.length, 10 + syncsafe(6));
    let pos = 10;
    if (b[5] & 0x40) pos += major === 4 ? syncsafe(10) : 4 + plain(10); // extended header
    while (pos + 10 <= end && b[pos] !== 0) {
      const id = String.fromCharCode(b[pos], b[pos + 1], b[pos + 2], b[pos + 3]);
      const size = sizeOf(pos + 4);
      const flags = b[pos + 9];
      const packed = major === 4 ? flags & 0x0C : flags & 0xC0; // compressed or encrypted frames are skipped
      const dataStart = pos + 10;
      const data = b.subarray(dataStart, Math.min(end, dataStart + size));
      if (!packed && data.length) {
        if (id === "TIT2") tags.title = id3Text(data);
        else if (id === "TPE1") tags.artist = id3Text(data);
        else if (id === "TALB") tags.album = id3Text(data);
        else if (id === "TYER" || id === "TDRC") tags.year = id3Text(data).slice(0, 4);
        else if (id === "APIC" && !tags.cover) tags.cover = id3Picture(data);
      }
      pos = dataStart + size;
    }
    return tags;
  }
  // The length of a music file in seconds (0 when the browser cannot tell)
  function audioLength(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const a = new Audio();
      const done = (seconds) => { URL.revokeObjectURL(url); resolve(seconds); };
      a.preload = "metadata";
      a.onloadedmetadata = () => done(isFinite(a.duration) ? a.duration : 0);
      a.onerror = () => done(0);
      setTimeout(() => done(0), 5000);
      a.src = url;
    });
  }
  function durationText(seconds) {
    if (!seconds || !isFinite(seconds)) return "";
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }
  // The fields a post keeps for its music file (empty when it has none)
  function audioFieldsOf(audio, meta) {
    if (!audio || !meta) return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
    return { audio: audio, audioName: meta.name, audioTitle: meta.title, audioArtist: meta.artist, audioAlbum: meta.album, audioYear: meta.year, audioDuration: meta.duration, audioCover: meta.cover };
  }
  // Shows the attached music file in the text box: its cover (when it has one), its title and its artist
  function showAudioPreview(meta) {
    previewAudioName.textContent = meta ? [meta.title, meta.artist].filter(Boolean).join(" – ") : "";
    previewAudioBox.style.display = meta ? "block" : "none";
    previewAudioCover.hidden = !meta;
    if (!meta) { previewAudioCover.removeAttribute("src"); return; }
    if (meta.cover) previewAudioCover.src = meta.cover;
    else audioPlaceholder().then((url) => { if (currentAudioMeta === meta) previewAudioCover.src = url; });
  }
  // A music file is attached like a video: its tags are read now, and the file is kept in LainDB when the post is saved
  async function attachSound(file) {
    if (file.size > MAX_AUDIO_BYTES) {
      setNotice(errorMsg, "failure", t("musicTooLarge"));
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const tags = readId3(buf);
      const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
      const dataUrl = bytesToDataUrl(new Uint8Array(buf), AUDIO_MIME[ext] || file.type || "audio/mpeg");
      const cover = tags.cover ? await scaleTo(bytesToDataUrl(tags.cover.bytes, tags.cover.mime), 480).catch(() => null) : null;
      const duration = await audioLength(file);
      currentAudio = dataUrl;
      currentAudioMeta = {
        name: file.name,
        title: tags.title || file.name.replace(/\.[^.]+$/, ""),
        artist: tags.artist || "",
        album: tags.album || "",
        year: tags.year || "",
        duration: duration,
        cover: cover
      };
      showAudioPreview(currentAudioMeta);
      errorMsg.textContent = "";
    } catch {
      currentAudio = null;
      currentAudioMeta = null;
      setNotice(errorMsg, "failure", t("couldNotLoadMusic"));
    }
    updateState();
  }
  // The music file of a post: its cover with a play button in the bottom right corner, and the tags under the cover
  function audioCardFor(e) {
    const src = safeMedia(e.audio, "audio");
    if (!src) return null;
    const card = document.createElement("div");
    card.className = "audioCard";
    const cover = document.createElement("div");
    cover.className = "audioCover";
    const picture = safeMedia(e.audioCover, "image");
    if (picture) {
      const img = document.createElement("img");
      img.alt = t("coverOf") + (e.audioTitle || t("thisTrack"));
      img.src = picture;
      cover.appendChild(img);
    } else {
      const img = document.createElement("img");
      img.alt = t("coverOf") + (e.audioTitle || t("thisTrack"));
      audioPlaceholder().then((url) => { img.src = url; });
      cover.appendChild(img);
    }
    const play = document.createElement("button");
    play.type = "button";
    play.className = "send-btn audioPlay";
    showAudioState(play, false);
    play.addEventListener("click", (ev) => {
      ev.stopPropagation(); // the post is not opened for editing
      toggleTrack(src, play);
    });
    cover.appendChild(play);
    const meta = document.createElement("div");
    meta.className = "audioMeta";
    // The title, then the artist, album and year in one row (the artist's size), then the length
    const artistRow = [e.audioArtist, e.audioAlbum, e.audioYear].filter(Boolean).join(", ");
    [[e.audioTitle || e.audioName || t("music"), "audioTitle"], [artistRow, "audioArtist"], [durationText(e.audioDuration), "audioInfo"]].forEach(([text, cls]) => {
      if (!text) return;
      const line = document.createElement("div");
      line.className = cls;
      line.textContent = text;
      meta.appendChild(line);
    });
    card.append(cover, meta);
    return card;
  }
  // The track that was played last. Only one track plays at a time, and it stops when the list is drawn again.
  let currentTrack = null; // { audio, button }
  function showAudioState(button, playing) {
    button.innerHTML = playing ? AUDIO_ICON_PAUSE : AUDIO_ICON_PLAY;
    button.setAttribute("aria-label", playing ? t("pause") : t("play"));
  }
  function stopAudioTrack() {
    if (!currentTrack) return;
    currentTrack.audio.pause();
    showAudioState(currentTrack.button, false);
    currentTrack = null;
  }
  // Plays or pauses the track of a play button; the button shows a pause button while the track plays
  function toggleTrack(src, button) {
    if (!currentTrack || currentTrack.button !== button) {
      stopAudioTrack();
      const audio = new Audio(videoSrc(src));
      audio.addEventListener("ended", () => showAudioState(button, false));
      currentTrack = { audio: audio, button: button };
    }
    const audio = currentTrack.audio;
    if (audio.paused) {
      audio.play().then(() => showAudioState(button, true)).catch(() => showAudioState(button, false));
    } else {
      audio.pause();
      showAudioState(button, false);
    }
  }

  // Swipe a post to the left to reveal the red trash button
  const SWIPE_REVEAL = 60;
  function makeSwipeable(card, onDelete, onTap) {
    const wrapper = document.createElement("div");
    wrapper.className = "swipeWrap";
    const trash = document.createElement("button");
    trash.className = "trash-btn";
    trash.setAttribute("aria-label", t("deletePost"));
    trash.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>';
    trash.addEventListener("click", (ev) => { ev.stopPropagation(); onDelete(); });
    card.classList.add("swipeCard");
    wrapper.appendChild(trash);
    wrapper.appendChild(card);

    let open = false, startX = 0, startY = 0, basePos = 0, moved = false, current = 0, tracking = false;
    const setPosition = (x, animiert) => {
      card.style.transition = animiert ? "transform 0.2s ease" : "none";
      card.style.transform = "translateX(" + x + "px)";
      current = x;
    };
    // Only a horizontal swipe takes over the touch; vertical movement stays a normal scroll of the list
    card.addEventListener("pointerdown", (ev) => {
      startX = ev.clientX; startY = ev.clientY; basePos = current; moved = false; tracking = true;
    });
    card.addEventListener("pointermove", (ev) => {
      if (!tracking) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved) {
        if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { tracking = false; return; }
        if (Math.abs(dx) > 8) {
          moved = true;
          card.setPointerCapture(ev.pointerId);
        }
      }
      if (moved) setPosition(Math.max(-SWIPE_REVEAL, Math.min(0, basePos + dx)), false);
    });
    const end = () => {
      tracking = false;
      if (!moved) return;
      open = current < -SWIPE_REVEAL / 2;
      setPosition(open ? -SWIPE_REVEAL : 0, true);
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
    card.addEventListener("click", (ev) => {
      if (moved) { ev.stopPropagation(); moved = false; return; }
      if (open) { ev.stopPropagation(); open = false; setPosition(0, true); return; }
      // Taps on a video (play, pause, its controls) play the video; they do not open the post for editing
      if (ev.target.closest && ev.target.closest("video")) return;
      onTap();
    });
    return wrapper;
  }

  // The normalized address when it parses as an http or https address, otherwise an empty text
  function safeWebUrl(text) {
    try {
      const u = new URL(text);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch (err) {
      return "";
    }
  }
  // LainScript for posts: built from DOM nodes (never raw HTML), so typed HTML shows as plain text
  function addInlineLainScript(parent, s) {
    // Security note (CWE-1333): the link label and the address are both limited in length, so a line of many "[" or
    // "[a](https://" without a closing bracket or space cannot make the scan quadratic. Longer links show as plain text.
    const pattern = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]{1,200}\]\(https?:\/\/[^)\s]{1,2000}\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
    let last = 0;
    let m;
    while ((m = pattern.exec(s))) {
      const t = m[0];
      // An @ inside an address such as name@host is plain text, not a mention
      if (/^[@#]/.test(t) && /[\p{L}\p{N}_.&\/]/u.test(m.index > 0 ? s.charAt(m.index - 1) : "")) continue;
      if (m.index > last) parent.appendChild(document.createTextNode(s.slice(last, m.index)));
      let el;
      if (t.startsWith("||")) {
        // A spoiler: hidden until it is tapped, tapped again hides it
        el = document.createElement("span");
        el.className = "spoiler";
        el.textContent = t.slice(2, -2);
        el.addEventListener("click", (ev) => {
          ev.stopPropagation(); // the post is not opened for editing
          el.classList.toggle("revealed");
        });
      }
      else if (t.startsWith("**")) { el = document.createElement("strong"); el.textContent = t.slice(2, -2); }
      else if (t.startsWith("~~")) { el = document.createElement("s"); el.textContent = t.slice(2, -2); }
      else if (t.startsWith("{{")) { el = document.createElement("code"); el.textContent = t.slice(2, -2); }
      else if (t.startsWith("[")) {
        const parts = t.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
        const safe = parts ? safeWebUrl(parts[2]) : "";
        if (safe) {
          el = document.createElement("a");
          el.href = safe; // the normalized address, only after it was parsed as http or https
          el.target = "_blank";
          el.rel = "noopener noreferrer";
          el.textContent = parts[1];
          el.addEventListener("click", (ev) => ev.stopPropagation()); // do not also load the post into the text box
        } else {
          // A malformed or other address is not a link: the text stays as plain text
          el = document.createElement("span");
          el.textContent = t;
        }
      }
      else if (t.startsWith("@") || t.startsWith("#")) {
        // A mention (@name) or a hashtag (#word): tapping it opens every post that uses it
        el = document.createElement("a");
        el.href = "#";
        el.className = t.startsWith("@") ? "mention" : "hashtag";
        el.textContent = t;
        el.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation(); // the post is not opened for editing
          openTagPage(t[0], t.slice(1));
        });
      }
      else { el = document.createElement("em"); el.textContent = t.slice(1, -1); }
      parent.appendChild(el);
      last = m.index + t.length;
    }
    if (last < s.length) parent.appendChild(document.createTextNode(s.slice(last)));
  }

  // Time capsule: a post whose first line is [capsule YYYY-MM-DD] or [capsule YYYY-MM-DD HH:MM] stays hidden until then
  let nextCapsuleAt = 0; // when the first hidden post opens (0 when none is hidden)
  // A hidden post: its time has not come, or its text could not be read on this device
  function capsuleLocked(text) {
    const c = capsuleOf(text);
    return !!c && (Date.now() < c.opens.getTime() || isSealed(text));
  }
  // Time capsule text is encrypted at rest (AES-256-GCM). The key is made once in this browser and cannot be exported,
  // so a backup holds only ciphertext. The first line (the date) stays readable and is bound to the ciphertext.
  const SEAL_MARK = "\u2063sealed1:";
  let capsuleKeyPromise = null;
  // Resolved with the data key after Face ID (or the recovery key) when protection is on
  let unlockResolve = null;
  let dataKeyReady = null;
  // Makes the data key wait again (when the data is locked)
  function waitForUnlock() { dataKeyReady = new Promise((resolve) => { unlockResolve = resolve; }); }
  waitForUnlock();
  let openKeyCandidates = null; // while the data moves to a new key: [new key, old key]
  function openKeyDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("wiredKeys", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("keys");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function capsuleKey() {
    if (!capsuleKeyPromise) {
      capsuleKeyPromise = (async () => {
        const db = await openKeyDb();
        const stored = await new Promise((resolve, reject) => {
          const req = db.transaction("keys").objectStore("keys").get("capsule");
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const mode = await keysRead("mode");
        if (mode && mode !== "off") return dataKeyReady;
        if (stored) return stored;
        const fresh = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
        // Security note (CWE-362): two tabs must not store two different capsule keys. The check and the write run in one
        // readwrite transaction, which IndexedDB runs one after another across tabs. Each tab then uses the key that was stored.
        // The alert quoting the earlier code is outdated: this version is the fix.
        return new Promise((resolve, reject) => {
          const tx = db.transaction("keys", "readwrite");
          const store = tx.objectStore("keys");
          let key = fresh;
          const req = store.get("capsule");
          req.onsuccess = () => {
            if (req.result) key = req.result;
            else store.put(fresh, "capsule");
          };
          tx.oncomplete = () => resolve(key);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error("aborted"));
        });
      })().catch((err) => { capsuleKeyPromise = null; throw err; });
    }
    return capsuleKeyPromise;
  }
  function bytesToB64(bytes) {
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  }
  function b64ToBytes(s) {
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  }
  // A sealed text: the capsule line, a newline, the mark, then iv (12 bytes) and ciphertext in base64
  function isSealed(text) {
    const c = CAPSULE_RE.exec(text || "");
    return !!c && c[0].endsWith("\n") && text.slice(c[0].length).startsWith(SEAL_MARK);
  }
  async function sealText(text) {
    const c = CAPSULE_RE.exec(text || "");
    if (!c || !c[0].endsWith("\n") || isSealed(text)) return text;
    const head = c[0].slice(0, -1);
    const key = await capsuleKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: new TextEncoder().encode(head), tagLength: 128 }, key, new TextEncoder().encode(text.slice(c[0].length))));
    const payload = new Uint8Array(12 + cipher.length);
    payload.set(iv, 0);
    payload.set(cipher, 12);
    return head + "\n" + SEAL_MARK + bytesToB64(payload);
  }
  // Returns the readable text, or the sealed text itself when it cannot be opened on this device
  async function openText(text) {
    if (!isSealed(text)) return text;
    const c = CAPSULE_RE.exec(text);
    const head = c[0].slice(0, -1);
    try {
      const payload = b64ToBytes(text.slice(c[0].length + SEAL_MARK.length));
      const plain = await decryptFirst({ name: "AES-GCM", iv: payload.subarray(0, 12), additionalData: new TextEncoder().encode(head), tagLength: 128 }, payload.subarray(12));
      return head + "\n" + new TextDecoder().decode(plain);
    } catch {
      return text;
    }
  }
  // Other post text (not a time capsule) is encrypted in LainDB with the same key. The mark tells a sealed text from a plain one.
  const DB_MARK = "⁣db1:";
  function isDbSealed(text) {
    return typeof text === "string" && text.startsWith(DB_MARK);
  }
  async function sealAny(text) {
    if (typeof text !== "string" || isDbSealed(text)) return text;
    const key = await capsuleKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: new TextEncoder().encode("post"), tagLength: 128 }, key, new TextEncoder().encode(text)));
    const payload = new Uint8Array(12 + cipher.length);
    payload.set(iv, 0);
    payload.set(cipher, 12);
    return DB_MARK + bytesToB64(payload);
  }
  async function openAny(text) {
    if (!isDbSealed(text)) return text;
    try {
      const payload = b64ToBytes(text.slice(DB_MARK.length));
      const plain = await decryptFirst({ name: "AES-GCM", iv: payload.subarray(0, 12), additionalData: new TextEncoder().encode("post"), tagLength: 128 }, payload.subarray(12));
      return new TextDecoder().decode(plain);
    } catch {
      return text;
    }
  }
  // Text files (posts as files, LainTexts, LainCodes and the rest) are sealed like the posts. A time capsule keeps its date line.
  function sealStored(text) {
    return capsuleOf(text) ? sealText(text) : sealAny(text);
  }
  async function openStored(text) {
    return openAny(await openText(text));
  }
  // The text as a backup holds it: plain, except a time capsule, which stays encrypted
  async function exportTextOf(text) {
    return sealText(await openStored(text));
  }
  // Text files saved before this change are sealed on start
  async function sealTextFiles() {
    for (const store of ["scripts", "LainArchive"]) {
      let rows = [];
      try { rows = await LainDB.all(store); } catch { return; }
      for (const [name, value] of rows) {
        if (typeof value !== "string" || isDbSealed(value) || isSealed(value)) continue;
        await LainDB.put(name, await sealStored(value), store).catch(() => { /* kept as it is */ });
      }
    }
  }
  // ---- Passkey protection (opt-in, in Settings) ----
  // The data key is wrapped by the passkey and by a recovery key. Only the wrapped forms are stored.
  // Mode in the keys store: missing or "off" (default), "pending" (turning on: data moves to the passkey key),
  // "on" (locked by the passkey), "pendingOff" (turning off: data moves back to the standard key).
  const PRF_SALT = new TextEncoder().encode("wired-data-key-v1");
  const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const lockOverlay = document.getElementById("lockOverlay");
  async function keysRead(name) {
    const db = await openKeyDb();
    return new Promise((resolve, reject) => {
      const req = db.transaction("keys").objectStore("keys").get(name);
      req.onsuccess = () => { db.close(); resolve(req.result); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  }
  async function keysWrite(name, value) {
    const db = await openKeyDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readwrite");
      tx.objectStore("keys").put(value, name);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  async function keysDelete(name) {
    const db = await openKeyDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readwrite");
      tx.objectStore("keys").delete(name);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  // Tries each candidate key; during a move the new key and the old keys are all accepted
  async function decryptFirst(params, data) {
    const keys = openKeyCandidates || [await capsuleKey()];
    let err = null;
    for (const k of keys) {
      try { return await crypto.subtle.decrypt(params, k, data); } catch (e) { err = e; }
    }
    throw err;
  }
  async function passkeyUsable() {
    if (!window.PublicKeyCredential || !navigator.credentials) return false;
    try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
  }
  // Face ID or passcode, then the passkey's PRF output as an AES key. It only wraps or unwraps the data key.
  async function passkeyWrapKey(credentialId) {
    const cred = await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rpId: location.hostname,
        allowCredentials: [{ type: "public-key", id: credentialId }],
        userVerification: "required",
        timeout: 60000,
        extensions: { prf: { eval: { first: PRF_SALT } } }
      }
    });
    const ext = cred.getClientExtensionResults();
    const first = ext.prf && ext.prf.results && ext.prf.results.first;
    if (!first) throw new Error("no-prf");
    return crypto.subtle.importKey("raw", first, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  // A 16-byte recovery key, written as 26 letters and digits in groups of four
  function recoveryText(bytes) {
    let bits = 0, value = 0, out = "";
    for (const b of bytes) {
      value = (value << 8) | b; bits += 8;
      while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits > 0) out += B32[(value << (5 - bits)) & 31];
    return out.match(/.{1,4}/g).join("-");
  }
  function recoveryBytes(text) {
    const s = String(text).toUpperCase().replace(/[^A-Z2-7]/g, "");
    const out = [];
    let bits = 0, value = 0;
    for (const ch of s) {
      value = (value << 5) | B32.indexOf(ch); bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }
  async function recoveryWrapKey(bytes) {
    const base = await crypto.subtle.importKey("raw", bytes, "HKDF", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: new TextEncoder().encode("wired-recovery-v1") }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function wrapRaw(wrapKey, raw) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { iv: iv, data: new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, wrapKey, raw)) };
  }
  async function unwrapRaw(wrapKey, rec) {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: rec.iv }, wrapKey, rec.data));
  }
  // Moves every stored record to newKey. The old keys are also accepted while moving, so an interrupted move can be finished.
  async function moveData(newKey, oldKeys) {
    openKeyCandidates = [newKey, ...oldKeys];
    capsuleKeyPromise = Promise.resolve(newKey);
    try {
      const list = await LainDB.get(POSTS_KEY, "posts");
      if (Array.isArray(list)) {
        const plain = await openPosts(list);
        if (plain.some((e) => e.text && (isSealed(e.text) || isDbSealed(e.text)))) throw new Error("cannot-read");
        await LainDB.put(POSTS_KEY, await sealPosts(plain), "posts");
      }
      for (const store of ["files", "lm"]) {
        for (const [name, value] of await LainDB.all(store)) {
          const blob = await openMediaRecord(value);
          if (blob) await LainDB.put(name, await sealedMedia(blob, value.mime || blob.type), store);
        }
      }
      for (const store of ["scripts", "LainArchive"]) {
        for (const [name, value] of await LainDB.all(store)) {
          if (typeof value !== "string") continue;
          const plain = await openStored(value);
          if (isSealed(plain) || isDbSealed(plain)) throw new Error("cannot-read");
          await LainDB.put(name, await sealStored(plain), store);
        }
      }
    } catch (e) {
      // Stays locked: the next unlock finishes the move
      waitForUnlock();
      capsuleKeyPromise = null;
      throw e;
    } finally {
      openKeyCandidates = null;
    }
  }
  // Turning on: moves the data to a key made from the passkey, then marks protection on and removes the old key
  async function finishMove(rawD) {
    const newKey = await crypto.subtle.importKey("raw", rawD, "AES-GCM", false, ["encrypt", "decrypt"]);
    const oldKey = await keysRead("capsule");
    await moveData(newKey, oldKey ? [oldKey] : []);
    await keysWrite("mode", "on");
    await keysDelete("capsule");
    return newKey;
  }
  // Turning off: moves the data back to the standard key, then removes the passkey records. Returns the standard key.
  async function finishOff(rawD) {
    const oldKey = await crypto.subtle.importKey("raw", rawD, "AES-GCM", false, ["encrypt", "decrypt"]);
    const newKey = await keysRead("capsule");
    await moveData(newKey, [oldKey]);
    await keysWrite("mode", "off");
    await keysDelete("wrapped");
    await keysDelete("recovery");
    await keysDelete("credential");
    return newKey;
  }
  // Lock screen. view: "unlock" (Face ID and recovery key), "setup" or "turnoff" (one confirm button), "none" (busy)
  function lockView(view) {
    document.getElementById("lockFace").hidden = view !== "unlock";
    document.getElementById("lockRecoveryBox").hidden = view !== "unlock";
    document.getElementById("protectStart").hidden = view !== "setup";
    document.getElementById("protectOffStart").hidden = view !== "turnoff";
    document.getElementById("protectCancel").hidden = view !== "setup" && view !== "turnoff";
  }
  // In-app messages get a small icon before the text. Alerts stay browser alerts, which cannot show icons.
  const NOTICE_SVG = "http://www.w3.org/2000/svg";
  const NOTICE_ICON = {
    error: [["polygon", { points: "7.9 2 16.1 2 22 7.9 22 16.1 16.1 22 7.9 22 2 16.1 2 7.9" }], ["line", { x1: "9", y1: "9", x2: "15", y2: "15" }], ["line", { x1: "15", y1: "9", x2: "9", y2: "15" }]],
    failure: [["path", { d: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" }], ["line", { x1: "12", y1: "9", x2: "12", y2: "13" }], ["line", { x1: "12", y1: "17", x2: "12", y2: "17.1" }]],
    confirm: [["circle", { cx: "12", cy: "12", r: "10" }], ["path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5" }], ["line", { x1: "12", y1: "17.5", x2: "12", y2: "17.6" }]],
    explain: [["rect", { x: "3", y: "3", width: "18", height: "18", rx: "4" }], ["line", { x1: "12", y1: "10", x2: "12", y2: "17" }], ["line", { x1: "12", y1: "7", x2: "12", y2: "7.1" }]]
  };
  // In-app message: the dialog box with an icon in the title. OK returns true; for a confirmation, Cancel returns false.
  async function showNotice(kind, text) {
    const titles = { error: "noticeError", failure: "noticeFailure", explain: "noticeInfo", confirm: "noticeConfirm", done: "noticeDone" };
    const icons = { done: "explain" }; // a success uses the explanation icon with the "Done" title
    const asks = kind === "confirm";
    const choice = await askDialog({ kind: icons[kind] || kind, title: t(titles[kind]), text: text, message: true, cancel: asks, okLabel: t("ok") });
    return asks ? !!choice : true;
  }
  function setNotice(el, kind, text) {
    el.textContent = "";
    if (!text) return;
    const svg = document.createElementNS(NOTICE_SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "noticeIcon " + kind);
    svg.setAttribute("aria-hidden", "true");
    NOTICE_ICON[kind].forEach(([tag, attrs]) => {
      const node = document.createElementNS(NOTICE_SVG, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      svg.appendChild(node);
    });
    el.appendChild(svg);
    el.appendChild(document.createTextNode(text));
  }
  function showLock(text, view) {
    document.getElementById("lockTitle").textContent = t(view === "setup" ? "protectItem" : view === "turnoff" ? "protectOffItem" : "lockTitle");
    document.getElementById("lockText").textContent = text;
    document.getElementById("lockError").textContent = "";
    lockView(view || "unlock");
    lockOverlay.hidden = false;
    setLockBusy(false);
  }
  function hideLock() { lockOverlay.hidden = true; }
  function setLockBusy(busy) {
    for (const id of ["lockFace", "lockRecoveryBtn", "protectStart", "protectOffStart"]) document.getElementById(id).disabled = busy;
  }
  function lockFailed(message) {
    setNotice(document.getElementById("lockError"), "failure", message);
    setLockBusy(false);
  }
  // Settings items match the mode: "Protect" when off, "Turn off" when on
  async function updateSettingsItems() {
    let mode = null;
    try { mode = await keysRead("mode"); } catch { return; }
    document.getElementById("protectBtn").hidden = !!mode && mode !== "off";
    document.getElementById("protectOffBtn").hidden = mode !== "on";
  }
  // Unlocks the app with the data key. A move that was stopped is finished first. Returns true on success.
  async function finishUnlock(rawD) {
    const mode = await keysRead("mode");
    let final;
    try {
      if (mode === "pending") final = await finishMove(rawD);
      else if (mode === "pendingOff") final = await finishOff(rawD);
      else final = await crypto.subtle.importKey("raw", rawD, "AES-GCM", false, ["encrypt", "decrypt"]);
    } catch (e) {
      lockFailed(t(mode === "pendingOff" ? "protectOffFailed" : "protectFailed"));
      return false;
    }
    unlockResolve(final);
    hideLock();
    updateSettingsItems();
    return true;
  }
  document.getElementById("lockFace").addEventListener("click", async () => {
    setLockBusy(true);
    let rawD;
    try {
      const W = await passkeyWrapKey(new Uint8Array(await keysRead("credential")));
      rawD = await unwrapRaw(W, await keysRead("wrapped"));
    } catch (e) {
      lockFailed(t("unlockFailed"));
      return;
    }
    await finishUnlock(rawD);
  });
  document.getElementById("lockRecoveryBtn").addEventListener("click", async () => {
    setLockBusy(true);
    const R = recoveryBytes(document.getElementById("lockRecoveryInput").value);
    let rawD;
    try {
      if (R.length !== 16) throw new Error("length");
      rawD = await unwrapRaw(await recoveryWrapKey(R), await keysRead("recovery"));
    } catch (e) {
      lockFailed(t("wrongRecovery"));
      return;
    }
    await finishUnlock(rawD);
  });
  // Shows the recovery key. Resolves true when the user confirms it is saved.
  function showRecovery(text) {
    return new Promise((resolve) => {
      const box = document.getElementById("recoveryOverlay");
      document.getElementById("recoveryText").textContent = text;
      // The explanation icon marks this screen: the key is shown once and must be kept safe
      setNotice(box.querySelector(".dialogTitle"), "explain", t("recoveryTitle"));
      box.hidden = false;
      const ok = document.getElementById("recoverySaved");
      const cancel = document.getElementById("recoveryCancel");
      const done = (value) => { box.hidden = true; ok.onclick = null; cancel.onclick = null; resolve(value); };
      ok.onclick = () => done(true);
      cancel.onclick = () => done(false);
    });
  }
  // With protection on, a backup is encrypted with the recovery key, so it opens on a new device with that key
  async function recoveryMatches(text) {
    const R = recoveryBytes(text);
    if (R.length !== 16) return false;
    try { await unwrapRaw(await recoveryWrapKey(R), await keysRead("recovery")); return true; } catch { return false; }
  }
  async function askBackupChoice() {
    const mode = await keysRead("mode").catch(() => null);
    if (mode !== "on") return askDialog(BACKUP_DIALOG);
    let error = "";
    for (;;) {
      const choice = await askDialog({ title: t("backupRecoveryTitle"), text: t("backupRecoveryText"), okLabel: t("backupRecoveryOk"), minLength: 20, tooShort: t("wrongRecovery"), error: error });
      if (!choice) return null;
      if (await recoveryMatches(choice.password)) return choice;
      error = t("wrongRecovery");
    }
  }
  // Settings → Protect with passkey: the intro is shown first, so the passkey prompt follows a tap
  document.getElementById("protectBtn").addEventListener("click", async () => {
    closeSettings();
    if (!(await passkeyUsable())) { await showNotice("error", t("noPasskey")); return; }
    const mode = await keysRead("mode");
    if (mode && mode !== "off") { await showNotice("done", t("protectDone")); return; }
    showLock(t("protectText"), "setup");
  });
  document.getElementById("protectCancel").addEventListener("click", () => {
    lockView("unlock");
    hideLock();
  });
  document.getElementById("protectStart").addEventListener("click", () => {
    setLockBusy(true);
    navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { id: location.hostname, name: "Wired" },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "wired", displayName: "Wired" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        timeout: 60000,
        extensions: { prf: {} }
      }
    }).then((created) => {
      const credentialId = new Uint8Array(created.rawId);
      return passkeyWrapKey(credentialId).then(async (W) => {
        const rawD = crypto.getRandomValues(new Uint8Array(32));
        const R = crypto.getRandomValues(new Uint8Array(16));
        return {
          credentialId: credentialId,
          rawD: rawD,
          wrappedW: await wrapRaw(W, rawD),
          wrappedR: await wrapRaw(await recoveryWrapKey(R), rawD),
          recovery: recoveryText(R)
        };
      });
    }).then(async (setup) => {
      hideLock();
      const saved = await showRecovery(setup.recovery);
      if (!saved) { showLock(t("protectText"), "setup"); return; }
      // The records are written only now, after the recovery key is confirmed
      await keysWrite("credential", setup.credentialId);
      await keysWrite("wrapped", setup.wrappedW);
      await keysWrite("recovery", setup.wrappedR);
      await keysWrite("mode", "pending");
      showLock(t("protectWorking"), "none");
      try {
        await finishMove(setup.rawD);
      } catch (e) {
        showLock(t("lockPending"), "unlock");
        lockFailed(t("protectFailed"));
        return;
      }
      hideLock();
      updateSettingsItems();
      await showNotice("done", t("protectDone"));
    }).catch((e) => {
      // Before the records are written nothing has changed
      showLock(t("protectText"), "setup");
      lockFailed(t(e && e.message === "no-prf" ? "noPasskey" : "protectFailed"));
    });
  });
  // Settings → Turn off passkey protection
  document.getElementById("protectOffBtn").addEventListener("click", () => {
    closeSettings();
    showLock(t("protectOffText"), "turnoff");
  });
  document.getElementById("protectOffStart").addEventListener("click", async () => {
    setLockBusy(true);
    let rawD;
    try {
      const W = await passkeyWrapKey(new Uint8Array(await keysRead("credential")));
      rawD = await unwrapRaw(W, await keysRead("wrapped"));
    } catch (e) {
      lockFailed(t("unlockFailed"));
      return;
    }
    try {
      // The standard key is made here and stored before the data moves; the mode says a move is under way
      await keysWrite("capsule", await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]));
      await keysWrite("mode", "pendingOff");
    } catch (e) {
      lockFailed(t("protectOffFailed"));
      return;
    }
    document.getElementById("lockText").textContent = t("protectWorking");
    try {
      await finishOff(rawD);
    } catch (e) {
      showLock(t("lockPendingOff"), "unlock");
      lockFailed(t("protectOffFailed"));
      return;
    }
    hideLock();
    updateSettingsItems();
    await showNotice("done", t("protectOffDone"));
  });
  // On start: a protected store waits for Face ID (or the recovery key)
  (async () => {
    let mode = null;
    try { mode = await keysRead("mode"); } catch { return; }
    updateSettingsItems();
    if (mode === "pending") showLock(t("lockPending"), "unlock");
    else if (mode === "pendingOff") showLock(t("lockPendingOff"), "unlock");
    else if (mode === "on") showLock(t("lockText"), "unlock");
  })();
  // Posts as they are kept in LainDB (sealed) and as the page uses them (readable)
  async function openPosts(list) {
    return Promise.all(list.map(async (e) => (e.text ? Object.assign({}, e, { text: await openAny(await openText(e.text)) }) : e)));
  }
  async function sealPosts(list) {
    try {
      return await Promise.all(list.map(async (e) => (e.text ? Object.assign({}, e, { text: capsuleOf(e.text) ? await sealText(e.text) : await sealAny(e.text) }) : e)));
    } catch {
      throw new Error("seal");
    }
  }
  // The text a post shows: without its capsule line
  function visibleText(text) {
    const c = capsuleOf(text);
    return c ? c.body : (text || "");
  }
  // A page with every user post that uses @name or #word, newest first. Lain's replies are not user posts.
  function openTagPage(sign, name) {
    const key = name.toLowerCase();
    document.querySelectorAll(".codeFull").forEach((p) => p.remove()); // replaces an open page
    const posts = loadEntries().filter((e) => e.text && !capsuleLocked(e.text) && tagsOf(visibleText(e.text), sign).includes(key)).reverse();
    const page = document.createElement("div");
    page.className = "mentionPage";
    const title = document.createElement("div");
    title.className = "scriptFileTitle";
    title.textContent = sign + name + " \u00B7 " + posts.length + (posts.length === 1 ? t("postOne") : t("postMany"));
    page.appendChild(title);
    if (posts.length === 0) {
      const none = document.createElement("div");
      none.className = "scriptsEmpty";
      none.textContent = t("noPostsWith").replace("{x}", sign + name);
      page.appendChild(none);
    }
    for (const e of posts) {
      const item = document.createElement("div");
      item.className = "mentionPost";
      const when = document.createElement("div");
      when.className = "time";
      when.textContent = timeOnScreen(e.time) + (e.edited ? " \u00B7 " + t("editedMark") : "");
      const body = document.createElement("div");
      body.className = "text";
      renderLainScript(body, visibleText(e.text));
      item.append(when, body);
      page.appendChild(item);
    }
    openFullPanel(page);
  }

  // Block LainScript: one row per line. "#" to "####" heading, ">" quote (">>" nested), "-", "*" or "+" list item,
  // indented lines, and a horizontal line of three or more "-", "*" or "_". Blocks: {{ ... }} code.
  // A code block is a line with only {{ , the code lines, and a line with only }}
  // Syntax colouring for {{ }} blocks: C and Arm pseudocode (ASL) keywords, strings, numbers, comments. Builds DOM spans only (no innerHTML).
  const CODE_KEYWORDS = new Set(["auto","break","case","char","const","continue","default","do","double","else","enum","extern","float","for","goto","if","int","long","register","return","short","signed","sizeof","static","struct","switch","typedef","union","unsigned","void","volatile","while","bool","true","false","NULL","then","elsif","end","when","otherwise","to","downto","repeat","until","func","let","var","constant","integer","bits","boolean","enumeration","record","array","type","of","in","and","or","not","assert","TRUE","FALSE","DIV","MOD","EOR","UNDEFINED","UNPREDICTABLE","IMPLEMENTATION_DEFINED","SEE"]);
  const CODE_TOKEN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#[^\n]*|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*|[\s\S]/gm;
  function addSpan(parent, cls, text) {
    const span = document.createElement("span");
    span.className = cls;
    span.textContent = text;
    parent.appendChild(span);
  }
  function highlightCode(target, text) {
    CODE_TOKEN.lastIndex = 0;
    let m;
    while ((m = CODE_TOKEN.exec(text)) !== null) {
      const tok = m[0];
      const next = text.slice(CODE_TOKEN.lastIndex).match(/^[ \t]*(.)/);
      if (tok.startsWith("//") || tok.startsWith("/*")) {
        addSpan(target, "token comment", tok);
      } else if (tok[0] === '"' || tok[0] === "'") {
        // Escapes such as \n are shown in their own colour
        const parts = tok.split(/(\\.)/);
        parts.forEach(part => {
          if (!part) return;
          addSpan(target, part.startsWith("\\") ? "token regex" : "token string", part);
        });
      } else if (tok[0] === "#" || /^[ \t]+#/.test(tok)) {
        // Preprocessor line: #include in keyword colour, <...> in string colour
        const head = tok.match(/^([ \t]*#[ \t]*\w*)([\s\S]*)$/);
        addSpan(target, "token keyword", head[1]);
        head[2].split(/(<[^>\n]*>|"[^"\n]*")/).forEach(part => {
          if (!part) return;
          addSpan(target, /^[<"]/.test(part) ? "token string" : "", part);
        });
      } else if (/^\d/.test(tok)) {
        addSpan(target, "token number", tok);
      } else if (/^[A-Za-z_]/.test(tok)) {
        if (CODE_KEYWORDS.has(tok)) addSpan(target, "token keyword", tok);
        else if (next && next[1] === "(") addSpan(target, "token function", tok);
        else target.appendChild(document.createTextNode(tok));
      } else {
        target.appendChild(document.createTextNode(tok));
      }
    }
  }

  // Code box: a header with the label, Copy and full-screen buttons, and a line under the header
  const CODE_ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
  const CODE_ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
  const CODE_ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6 6"/><path d="M4 20l6-6"/></svg>';
  const CODE_ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v3"/></svg>';
  const CODE_ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>';
  const CODE_ICON_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
  function codeBox(block, code) {
    const box = document.createElement("div");
    box.className = "md-codeBox";
    const head = document.createElement("div");
    head.className = "md-codeHead";
    const label = document.createElement("span");
    label.textContent = t("codeWord");
    const tools = document.createElement("span");
    tools.className = "md-codeTools";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.setAttribute("aria-label", t("copyCode"));
    copyBtn.innerHTML = CODE_ICON_COPY;
    const fullBtn = document.createElement("button");
    fullBtn.type = "button";
    fullBtn.setAttribute("aria-label", t("showCodeFull"));
    fullBtn.innerHTML = CODE_ICON_FULL;
    tools.append(copyBtn, fullBtn);
    head.append(label, tools);
    box.append(head, block);
    // The buttons do not open the post for editing
    copyBtn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      try {
        await navigator.clipboard.writeText(code.textContent);
        label.textContent = t("copied");
        setTimeout(() => { label.textContent = t("codeWord"); }, 1500);
      } catch { /* clipboard blocked: nothing is copied */ }
    });
    fullBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openCodeFull(code);
    });
    return box;
  }
  // The code in a full-screen view
  function openCodeFull(code) {
    // The same bar as in the post: the label "Code" and the copy button
    const box = document.createElement("div");
    box.className = "md-codeBox";
    const head = document.createElement("div");
    head.className = "md-codeHead";
    const label = document.createElement("span");
    label.textContent = t("codeWord");
    const tools = document.createElement("span");
    tools.className = "md-codeTools";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.setAttribute("aria-label", t("copyCode"));
    copyBtn.innerHTML = CODE_ICON_COPY;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        label.textContent = t("copied");
        setTimeout(() => { label.textContent = t("codeWord"); }, 1500);
      } catch { /* clipboard blocked: nothing is copied */ }
    });
    tools.appendChild(copyBtn);
    head.append(label, tools);
    const pre = document.createElement("pre");
    pre.className = "md-code language-arm codeFullText";
    pre.appendChild(code.cloneNode(true));
    box.append(head, pre);
    openFullPanel(box);
  }
  // Any content in a full-screen view, closed with the back button
  function openFullPanel(content) {
    const panel = document.createElement("div");
    panel.className = "codeFull";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "plus-btn";
    back.setAttribute("aria-label", t("close"));
    back.innerHTML = CODE_ICON_BACK;
    panel.append(back, content);
    back.addEventListener("click", (ev) => { ev.stopPropagation(); panel.remove(); });
    document.body.appendChild(panel);
  }

  // A picture as a PNG blob (the clipboard takes PNG)
  function pngBlobOf(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png");
      };
      img.onerror = reject;
      img.src = src;
    });
  }
  // The clipboard cannot hold a video, so a video goes to the share sheet (Save Video, Files, etc.)
  async function shareVideo(src) {
    const blob = await (await fetch(src)).blob();
    const file = new File([blob], "wired-video.mp4", { type: blob.type || "video/mp4" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Wired video" });
    }
  }

  // Shares the file through the share sheet (Save to Files, etc.); if that is not possible, it downloads it
  async function shareOrDownload(file) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: file.name });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // the share sheet was closed
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // Downloads a text post as its LainFile from LainDB. A post without a file gets one now.
  async function downloadTextFile(entry) {
    try {
      let name = entry.ls || null;
      let text = name ? await LainDB.get(name, "scripts") : undefined;
      if (typeof text === "string") {
        text = await openStored(text);
        if (isSealed(text)) return; // a time capsule that cannot be opened here is not shared
      } else {
        name = lsNameNow();
        text = entry.text;
        await LainDB.put(name, await sealStored(text), "scripts");
        const entries = loadEntries();
        const i = entries.findIndex((x) => x.time === entry.time && x.text === entry.text && !x.photo && !x.video && !x.pdf);
        if (i >= 0) {
          entries[i].ls = name;
          saveEntries(entries);
        }
      }
      await shareOrDownload(new File([text], name, { type: "text/plain" }));
    } catch {
      setNotice(errorMsg, "failure", t("couldNotDownload"));
    }
  }

  // Post header: date and time on the left; Copy and full-screen buttons on the right; a line under it
  // The file a post's download button saves: its picture, video, PDF or music file (the first one in this order)
  function postMediaFile(e) {
    const photo = safeMedia(e.photo, "image");
    if (photo) return { src: photo, name: "picture" + extOf(photo, ".jpg"), label: "picture" };
    const video = safeMedia(e.video, "video");
    if (video) return { src: video, name: "video" + extOf(video, ".mp4"), label: "video" };
    const pdf = safePdf(e.pdf);
    if (pdf) return { src: pdf, name: e.pdfName || "document.pdf", label: "PDF" };
    const audio = safeMedia(e.audio, "audio");
    if (audio) return { src: audio, name: e.audioName || "music" + extOf(audio, ".mp3"), label: "music" };
    return null;
  }
  // A picture, video, PDF or music file of a post as a File, from its Blob or data URL
  function fileOfMedia(src, name) {
    const blob = mediaInfo.has(src) ? mediaInfo.get(src).blob : dataUrlToBlob(src);
    return new File([blob], name, { type: mimeOf(src) });
  }
  // The share button of a post: its text and its picture, video, PDF or music file go to the share sheet
  function sharePost(e) {
    if (!navigator.share) {
      setNotice(errorMsg, "failure", t("sharingNotSupported"));
      return;
    }
    const data = {};
    if (e.text) data.text = e.text;
    const mediaFile = postMediaFile(e);
    if (mediaFile) {
      let file = null;
      try { file = fileOfMedia(mediaFile.src, mediaFile.name); } catch { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
      else setNotice(errorMsg, "failure", t("cannotShareFile"));
    }
    if (!data.text && !data.files) return;
    try {
      navigator.share(data).catch(() => {}); // share sheet closed or cancelled
    } catch {
      setNotice(errorMsg, "failure", t("sharingNotSupported"));
    }
  }
  // Saves a picture, video, PDF or music file of a post through the share sheet, or as a download where there is none
  function downloadMediaFile(src, name) {
    let file;
    try {
      file = fileOfMedia(src, name);
    } catch {
      setNotice(errorMsg, "failure", t("couldNotSaveFile"));
      return;
    }
    shareOrDownload(file).catch(() => { setNotice(errorMsg, "failure", t("couldNotSaveFile")); });
  }
  function userPostHeader(e) {
    const frag = document.createDocumentFragment();
    const photoSrc = safeMedia(e.photo, "image");
    const videoFile = safeMedia(e.video, "video");
    const pdfFile = safePdf(e.pdf);
    const audioFile = safeMedia(e.audio, "audio");
    const header = document.createElement("div");
    header.className = "userPostHeader";
    const stamp = timeOnScreen(e.time) + (e.edited ? " \u00B7 " + t("editedMark") : "");
    const time = document.createElement("span");
    time.className = "time";
    time.textContent = stamp;
    header.appendChild(time);
    if (e.text || photoSrc || videoFile || pdfFile || audioFile) {
      const tools = document.createElement("span");
      tools.className = "md-codeTools";
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.setAttribute("aria-label", e.text ? t("copyPost") : photoSrc ? t("copyPicture") : videoFile ? t("shareVideo") : audioFile ? t("shareMusic") : t("sharePdf"));
      copyBtn.innerHTML = CODE_ICON_COPY;
      const fullBtn = document.createElement("button");
      fullBtn.type = "button";
      fullBtn.setAttribute("aria-label", t("showPostFull"));
      fullBtn.innerHTML = CODE_ICON_FULL;
      // The share button: the text and the attachment of the post go to the share sheet
      const shareHeaderBtn = document.createElement("button");
      shareHeaderBtn.type = "button";
      shareHeaderBtn.setAttribute("aria-label", t("sharePost"));
      shareHeaderBtn.innerHTML = CODE_ICON_SHARE;
      shareHeaderBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        sharePost(e);
      });
      // A post with a picture, video, PDF or music file downloads that file; a text-only post downloads its LainFile
      let dlBtn = null;
      const mediaFile = postMediaFile(e);
      if (mediaFile || e.text) {
        dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.setAttribute("aria-label", mediaFile ? t("downloadWord") + mediaFile.label : t("downloadText"));
        dlBtn.innerHTML = CODE_ICON_DOWNLOAD;
        dlBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (mediaFile) downloadMediaFile(mediaFile.src, mediaFile.name);
          else downloadTextFile(e);
        });
      }
      // The buttons do not open the post for editing
      const flash = () => {
        time.textContent = t("copied");
        setTimeout(() => { time.textContent = stamp; }, 1500);
      };
      copyBtn.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        try {
          if (e.text) {
            await navigator.clipboard.writeText(e.text);
            flash();
          } else if (photoSrc) {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(photoSrc) })]);
            flash();
          } else if (videoFile) {
            await shareVideo(videoSrc(videoFile));
          } else if (pdfFile) {
            // The PDF goes to the share sheet (Save to Files, etc.), or is downloaded
            const blob = await (await fetch(pdfFile)).blob();
            await shareOrDownload(new File([blob], e.pdfName || "document.pdf", { type: "application/pdf" }));
          } else if (audioFile) {
            const blob = await (await fetch(audioFile)).blob();
            await shareOrDownload(new File([blob], e.audioName || "sound.mp3", { type: blob.type || "audio/mpeg" }));
          }
        } catch { /* clipboard or share blocked: nothing is copied */ }
      });
      fullBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (audioFile) {
          const stack = document.createElement("div");
          stack.className = "codeFullStack";
          stack.appendChild(audioCardFor(e));
          if (e.text) {
            const body = document.createElement("div");
            body.className = "text";
            renderLainScript(body, visibleText(e.text));
            stack.appendChild(body);
          }
          openFullPanel(stack);
          return;
        }
        if (videoFile || photoSrc) {
          // A picture or video shows first; the text of the post goes under it
          const stack = document.createElement("div");
          stack.className = "codeFullStack";
          if (videoFile) {
            const vid = document.createElement("video");
            vid.className = "codeFullMedia";
            vid.controls = true;
            vid.playsInline = true;
            vid.src = videoSrc(videoFile);
            stack.appendChild(vid);
          } else {
            const img = document.createElement("img");
            img.className = "codeFullMedia";
            img.alt = t("photoInPost");
            img.src = photoSrc;
            stack.appendChild(img);
          }
          if (e.text) {
            const body = document.createElement("div");
            body.className = "text";
            renderLainScript(body, visibleText(e.text));
            stack.appendChild(body);
          }
          openFullPanel(stack);
        } else if (e.text) {
          const body = document.createElement("div");
          body.className = "text";
          renderLainScript(body, visibleText(e.text));
          openFullPanel(body);
        } else if (pdfFile) {
          openPdfData(pdfFile);
        }
      });
      const mailHeaderBtn = mailHeaderButton(visibleText(e.text));
      const blogHeaderBtn = blogHeaderButton(visibleText(e.text));
      tools.append(shareHeaderBtn, copyBtn, ...(dlBtn ? [dlBtn] : []), ...(mailHeaderBtn ? [mailHeaderBtn] : []), ...(blogHeaderBtn ? [blogHeaderBtn] : []), fullBtn);
      frag.toolsRow = tools; // added to the footer by the caller, after the text
    }
    const rule = document.createElement("div");
    rule.className = "statRule headRule";
    frag.append(header, rule);
    return frag;
  }

  function renderLainScript(parent, source) {
    const lines = source.split("\n");
    // The line of the next "}}" after each line (-1 when there is none), found in one pass, so many "{{" lines cost little
    // Security (CWE-407): the old code searched the rest of the text for every "{{" line, which is quadratic
    // with many such lines and no "}}". Now the closing lines are found in one backward pass, so the cost is linear.
    // False positive for the current code, which no longer scans per line.
    const nextClose = new Array(lines.length);
    let closeAt = -1;
    for (let j = lines.length - 1; j >= 0; j--) {
      nextClose[j] = closeAt;
      if (lines[j].trim() === "}}") closeAt = j;
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim() === "{{") {
        const end = nextClose[i];
        if (end > i) {
          const block = document.createElement("pre");
          block.className = "md-code language-arm";
          const code = document.createElement("code");
          highlightCode(code, lines.slice(i + 1, end).join("\n"));
          block.appendChild(code);
          parent.appendChild(codeBox(block, code));
          i = end;
          continue;
        }
      }
      // A horizontal line: three or more - or * (or _) on their own line, spaces allowed
      if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { parent.appendChild(document.createElement("hr")).className = "md-rule"; continue; }
      const row = document.createElement("div");
      row.className = "md-line";
      let rest = line;
      let m;
      if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) { row.classList.add("md-heading", "md-h" + m[1].length); rest = m[2]; }
      else if ((m = /^((?:>\s?)+)(.*)$/.exec(line))) {
        // One ">" per level: ">> text" is a quote inside a quote
        const level = Math.min(4, (m[1].match(/>/g) || []).length);
        row.classList.add("md-quote", "md-quote-" + level);
        rest = m[2];
      }
      else {
        // Leading spaces or a tab indent the line (two spaces or one tab per level, up to four levels)
        const lead = /^([ \t]*)(.*)$/.exec(line);
        const depth = Math.min(4, Math.floor(lead[1].replace(/\t/g, "  ").length / 2));
        if (depth > 0) row.classList.add("md-indent-" + depth);
        rest = lead[2];
        // Bullets: "* ", "- " or "+ " start a list item (the marker is shown as a dot)
        if ((m = /^[-*+]\s+(.*)$/.exec(rest))) { rest = "\u2022 " + m[1]; row.classList.add("md-item"); }
      }
      addInlineLainScript(row, rest);
      parent.appendChild(row);
    }
  }

  const MAIL_LIMIT = 2000; // the longest mail link that the mail app reliably opens, counted with its encoding
  const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>';
  function mailLinkOf(mail) {
    return "mailto:" + encodeURIComponent(mail.to) + "?subject=" + encodeURIComponent(mail.subject) + "&body=" + encodeURIComponent(mail.body);
  }
  // The send button in the post header, next to the other buttons. Only for a mail the mail app can open.
  function mailHeaderButton(text) {
    const mail = mailOf(text);
    if (!mail || mailLinkOf(mail).length > MAIL_LIMIT) return null;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mailHeaderBtn";
    btn.setAttribute("aria-label", t("sendMail"));
    btn.innerHTML = MAIL_ICON;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      window.location.href = mailLinkOf(mail);
    });
    return btn;
  }
  // A mail too long for the mail app: a small red line under the text says that it cannot be sent
  function mailWarningFor(text) {
    const mail = mailOf(text);
    if (!mail || mailLinkOf(mail).length <= MAIL_LIMIT) return null;
    const warn = document.createElement("div");
    warn.className = "mailWarning";
    warn.textContent = t("mailTooLong");
    return warn;
  }
  // The head of a blog article: the title, then the author (a mention: tapping it opens the posts of that author) and the date
  function blogHeadFor(blog) {
    const head = document.createElement("div");
    head.className = "blogHead";
    const title = document.createElement("div");
    title.className = "blogTitle";
    title.textContent = blog.title;
    const meta = document.createElement("div");
    meta.className = "blogMeta";
    const author = document.createElement("a");
    author.href = "#";
    author.className = "mention";
    author.textContent = blog.author;
    author.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openTagPage("@", blog.author.slice(1));
    });
    const date = document.createElement("span");
    date.textContent = " \u00B7 " + blog.date;
    meta.append(author, date);
    head.append(title, meta);
    return head;
  }
  // The head of a mail post: the subject as the title, then the address it goes to (the same look as a blog article)
  function mailHeadFor(mail) {
    const head = document.createElement("div");
    head.className = "blogHead mailHead";
    const title = document.createElement("div");
    title.className = "blogTitle";
    title.textContent = mail.subject;
    const meta = document.createElement("div");
    meta.className = "blogMeta";
    meta.textContent = mail.to;
    head.append(title, meta);
    return head;
  }
  const BLOG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3.5l4.5 4.5L8.5 19.5 3 21l1.5-5.5z"/></svg>';
  // The blog button in the post header. It has no function yet.
  function blogHeaderButton(text) {
    if (!blogOf(text)) return null;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "blogHeaderBtn";
    btn.setAttribute("aria-label", t("blogPost"));
    btn.innerHTML = BLOG_ICON;
    return btn;
  }
  // The first web address of a post as a card: the default picture (black, Wired logo, globe) and the domain under it.
  // Both open the address in a new tab. No page is fetched: the domain is read from the address.
  function linkPreviewFor(text) {
    const m = /https:\/\/[^\s<>"']+/.exec(text || "");
    if (!m) return null;
    const url = m[0].replace(/[.,;:!?)]+$/, "");
    let host = "";
    try { host = new URL(url).hostname; } catch (err) { return null; }
    if (!host) return null;
    const wrap = document.createElement("div");
    wrap.className = "linkPreview";
    const pic = document.createElement("a");
    pic.className = "linkPreviewPic";
    pic.href = url;
    pic.target = "_blank";
    pic.rel = "noopener noreferrer";
    pic.setAttribute("aria-label", t("openLink"));
    const img = document.createElement("img");
    img.src = "link-default.png";
    img.alt = "";
    img.width = 1200;
    img.height = 630;
    img.loading = "lazy";
    pic.appendChild(img);
    const caption = document.createElement("a");
    caption.className = "linkPreviewDomain";
    caption.href = url;
    caption.target = "_blank";
    caption.rel = "noopener noreferrer";
    caption.textContent = host;
    wrap.append(pic, caption);
    return wrap;
  }

  function renderList(list) {
    stopAudioTrack();
    const entries = list || loadEntries();
    nextCapsuleAt = Math.min(...entries.map((e) => { const c = capsuleOf(e.text); return c && Date.now() < c.opens.getTime() ? c.opens.getTime() : Infinity; }));
    if (nextCapsuleAt === Infinity) nextCapsuleAt = 0;
    postList.innerHTML = "";
    if (entries.length === 0) {
      postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
      return;
    }
    const rows = document.createDocumentFragment();
    entries.map((e, i) => ({ e, i })).forEach(({ e, i }) => {
      const div = document.createElement("div");
      div.className = "entry";

      const capsule = capsuleOf(e.text);
      if (capsule && capsuleLocked(e.text)) {
        // A hidden post shows only its time and when it opens; its text and media stay out of sight
        const sealed = isSealed(e.text);
        div.classList.add("locked");
        div.appendChild(userPostHeader({ time: e.time, edited: e.edited }));
        const note = document.createElement("div");
        note.className = "capsuleNote";
        note.textContent = sealed && Date.now() >= capsule.opens.getTime()
          ? t("capsuleLocked")
          : t("capsuleOpens") + dateTextOnScreen(capsule.opens);
        div.appendChild(note);
        rows.appendChild(makeSwipeable(div, () => deleteEntry(i), () => { if (!sealed) editEntry(i); }));
        return;
      }
      const head = userPostHeader(Object.assign({}, e, { text: visibleText(e.text) }));
      div.appendChild(head);
      if (safeMedia(e.photo, "image")) {
        const img = document.createElement("img");
        img.src = safeMedia(e.photo, "image");
        img.alt = t("photoInPost");
        img.className = "postMedia";
        div.classList.add("hasMedia");
        div.appendChild(img);
      }
      if (safeMedia(e.video, "video")) {
        const vid = document.createElement("video");
        vid.src = videoSrc(safeMedia(e.video, "video"));
        vid.controls = true;
        vid.preload = "metadata"; // only the first frame and length load, so a list of videos does not download them all
        if (safeMedia(e.videoThumb, "image")) vid.poster = safeMedia(e.videoThumb, "image");
        else queuePoster(vid, safeMedia(e.video, "video"));
        vid.playsInline = true;
        vid.className = "postVideo postMedia";
        div.classList.add("hasMedia");
        div.appendChild(vid);
      }

      const pdfA = pdfLinkFor(e);
      if (pdfA) {
        div.appendChild(pdfPreviewFor(e));
        div.appendChild(pdfA);
      }
      const audioCard = audioCardFor(e);
      if (audioCard) div.appendChild(audioCard);
      const shown = visibleText(e.text);
      // A post with a link and no picture or video shows the default picture of the link
      if (!safeMedia(e.photo, "image") && !safeMedia(e.video, "video")) {
        const preview = linkPreviewFor(shown);
        if (preview) div.appendChild(preview);
      }
      if (shown) {
        const blog = blogOf(shown);
        const mail = blog ? null : mailOf(shown);
        if (blog) div.appendChild(blogHeadFor(blog));
        else if (mail) div.appendChild(mailHeadFor(mail));
        const text = document.createElement("div");
        text.className = "text";
        renderLainScript(text, blog ? blog.body : mail ? mail.body : shown);
        div.appendChild(text);
        const mailWarn = mailWarningFor(shown);
        if (mailWarn) div.appendChild(mailWarn);
      }

      div.appendChild(postToolsFooter(head.toolsRow, e, i));
      if (e.emojis && e.emojis.length) {
        const em = document.createElement("div");
        em.className = "emojis";
        em.textContent = e.emojis.join(" ");
        div.appendChild(em);
      }

      rows.appendChild(makeSwipeable(div, () => deleteEntry(i), () => editEntry(i)));
    });
    postList.appendChild(rows);
    // Keep the newest entry in view, at the bottom
    postList.scrollTop = postList.scrollHeight;
    stickToBottom = true;
  }

  // A time capsule opens by itself: the list is drawn again when the first hidden post is due
  setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt) renderList(); }, 15000);

  // The full-screen editor: the text of a post, and its photo, video, PDF and music file, can be changed and saved here
  function openEditor(text) {
    editArea.value = text;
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
  // Save is only possible when the post still has text or an attachment
  function updateEditSave() {
    editSave.disabled = !editArea.value.trim() && !currentPhoto && !currentVideo && !currentPdf && !currentAudio;
  }
  editArea.addEventListener("input", updateEditSave);
  editSave.addEventListener("click", () => {
    messageBox.value = editArea.value;
    if (!saveText()) return;
    closeEditor();
  });
  editClose.addEventListener("click", () => {
    clearComposer();
    closeEditor();
  });

  // Open an entry in the editor so it can be corrected and saved again
  function editEntry(index) {
    const e = loadEntries()[index];
    if (!e) return;
    editIndex = index;
    // Older entries kept their emoji in a separate list, so join them back into the text
    const editText = [e.text || "", ...(e.emojis || [])].filter(Boolean).join(" ");
    currentPhoto = e.photo || null;
    currentVideo = e.video || null;
    currentVideoThumb = safeMedia(e.videoThumb, "image") || null;
    if (currentVideoThumb) previewVideo.poster = currentVideoThumb;
    else previewVideo.removeAttribute("poster");
    currentPdf = safePdf(e.pdf) || null;
    currentPdfName = e.pdfName || "";
    previewPdfName.textContent = currentPdfName;
    previewPdfBox.style.display = currentPdf ? "block" : "none";
    currentAudio = safeMedia(e.audio, "audio") || null;
    currentAudioMeta = currentAudio ? { name: e.audioName || "", title: e.audioTitle || "", artist: e.audioArtist || "", album: e.audioAlbum || "", year: e.audioYear || "", duration: e.audioDuration || 0, cover: safeMedia(e.audioCover, "image") || null } : null;
    showAudioPreview(currentAudioMeta);
    if (currentVideo) {
      previewVideo.src = videoSrc(currentVideo);
      previewVideoBox.style.display = "block";
    } else {
      previewVideoBox.style.display = "none";
      previewVideo.removeAttribute("src");
    }
    if (currentPhoto) {
      previewImage.src = currentPhoto;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
      previewImage.src = "";
    }
    updateState();
    openEditor(editText);
  }

  function deleteEntry(index) {
    const entries = loadEntries();
    const removed = entries[index];
    entries.splice(index, 1);
    // The text file goes only when the post is really gone; a failed save brings the list back
    const removeFile = () => { if (removed && removed.ls) LainDB.del(removed.ls, "scripts").catch(() => { /* nothing else to do */ }); };
    saveEntries(entries, () => renderList(), removeFile);
    editIndex = null;
    renderList();
  }

  // Grow the text box with its content, starting at the minimum height
  // The text box grows with its content up to 40% of the screen height, then scrolls, so the buttons stay visible
  function autoResizeComposer() {
    messageBox.style.height = "auto";
    const needed = messageBox.scrollHeight;
    const max = Math.round(window.innerHeight * 0.4);
    messageBox.style.height = Math.min(needed, max) + "px";
    messageBox.style.overflowY = needed > max ? "auto" : "hidden";
  }

  function updateState() {
    autoResizeComposer();
    const hasContent = messageBox.value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
    sendBtn.disabled = !hasContent;
    messageBox.classList.toggle("hasVideo", currentVideo !== null);
  }

  function now(when) {
    const d = when || new Date();
    // Format like "Fri 13. Nov 2026 @ 07:59 AM"
    const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
    const month = d.toLocaleDateString("en-GB", { month: "short" });
    const clock = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    return weekday + " " + d.getDate() + ". " + month + " " + d.getFullYear() + " @ " + clock;
  }

  // The dates on screen follow the chosen language. The stored time text stays in English.
  const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
  const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
  function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
  function capitalized(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
  // A date and time as text: the English form as before, or the chosen language
  function dateTextOnScreen(d) {
    if (isEnglish()) return now(d);
    return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  }
  // A stored post time such as "Fri 13. Nov 2026 @ 07:59 AM", shown in the chosen language
  function timeOnScreen(text) {
    const m = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text || "");
    const month = m ? MONTHS_EN.indexOf(m[2]) : -1;
    if (!m || month < 0 || isEnglish()) return text;
    const hour = (+m[4] % 12) + (m[6] === "PM" ? 12 : 0);
    return dateTextOnScreen(new Date(+m[3], month, +m[1], hour, +m[5]));
  }
  // The name of a month, starting with a capital letter
  function monthOnScreen(index) {
    if (isEnglish()) return MONTH_NAMES[index];
    return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, index, 1)));
  }
  // A day and month, for example "2 Dec", in the chosen language
  function dayOnScreen(y, m, d) {
    if (isEnglish()) return d + " " + MONTHS_EN[m - 1];
    return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(y, m - 1, d));
  }
  // Shrink the photo so it fits into storage
  function shrinkPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }

  // Search overlay: finds entries whose text or emoji contain the query
  const searchBtn = document.getElementById("searchBtn");
  const searchOverlay = document.getElementById("searchOverlay");
  const searchField = document.getElementById("searchField");
  const searchList = document.getElementById("searchList");
  const searchClose = document.getElementById("searchClose");

  function renderSearch() {
    stopAudioTrack();
    const q = searchField.value.trim().toLowerCase();
    searchList.innerHTML = "";
    if (!q && !searchOnlyEdited) return;
    const hits = loadEntries().map((e, i) => ({ e, i })).filter(({ e }) => {
      if (searchOnlyEdited && !e.edited) return false;
      if (capsuleLocked(e.text)) return false;
      if (!q) return true;
      // A PDF post is found by its file name and by the words "pdf" and "open" (the words of its link)
      const pdfWords = e.pdf ? " open pdf " + (e.pdfName || "") : "";
      const audioWords = e.audio ? " " + [e.audioTitle, e.audioArtist, e.audioAlbum].filter(Boolean).join(" ") : "";
      const content = ((e.time || "") + " " + visibleText(e.text) + " " + (e.emojis || []).join(" ") + pdfWords + audioWords).toLowerCase();
      return content.includes(q);
    });
    if (hits.length === 0) {
      searchList.innerHTML = '<div class="empty">No matches</div>';
      return;
    }
    hits.forEach(({ e, i }) => {
      const div = document.createElement("div");
      div.className = "entry";

      // Same header as the posting page
      const head = userPostHeader(Object.assign({}, e, { text: visibleText(e.text) }));
      div.appendChild(head);

      if (safeMedia(e.photo, "image")) {

        const img = document.createElement("img");

        img.src = safeMedia(e.photo, "image");

        img.alt = t("photoInPost");

        img.className = "postMedia";
        div.classList.add("hasMedia");
        div.appendChild(img);

      }
      if (safeMedia(e.video, "video")) {
        const vid = document.createElement("video");
        vid.src = videoSrc(safeMedia(e.video, "video"));
        vid.controls = true;
        vid.preload = "metadata"; // only the first frame and length load, so a list of videos does not download them all
        if (safeMedia(e.videoThumb, "image")) vid.poster = safeMedia(e.videoThumb, "image");
        else queuePoster(vid, safeMedia(e.video, "video"));
        vid.playsInline = true;
        vid.className = "postVideo postMedia";
        div.classList.add("hasMedia");
        div.appendChild(vid);
      }
      const pdfA = pdfLinkFor(e);
      if (pdfA) {
        div.appendChild(pdfPreviewFor(e));
        div.appendChild(pdfA);
      }
      const audioCard = audioCardFor(e);
      if (audioCard) div.appendChild(audioCard);
      const shown = visibleText(e.text);
      // A post with a link and no picture or video shows the default picture of the link
      if (!safeMedia(e.photo, "image") && !safeMedia(e.video, "video")) {
        const preview = linkPreviewFor(shown);
        if (preview) div.appendChild(preview);
      }
      if (shown) {
        const blog = blogOf(shown);
        const mail = blog ? null : mailOf(shown);
        if (blog) div.appendChild(blogHeadFor(blog));
        else if (mail) div.appendChild(mailHeadFor(mail));
        const text = document.createElement("div");
        text.className = "text";
        renderLainScript(text, blog ? blog.body : mail ? mail.body : shown);
        div.appendChild(text);
        const mailWarn = mailWarningFor(shown);
        if (mailWarn) div.appendChild(mailWarn);
      }
      div.appendChild(postToolsFooter(head.toolsRow, e, i));
      if (e.emojis && e.emojis.length) {
        const em = document.createElement("div");
        em.className = "emojis";
        em.textContent = e.emojis.join(" ");
        div.appendChild(em);
      }
      searchList.appendChild(makeSwipeable(div, () => { deleteEntry(i); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(i); }));
    });
    searchList.scrollTop = searchList.scrollHeight;
  }

  searchBtn.addEventListener("click", () => {
    searchField.value = "";
    searchList.innerHTML = "";
    searchOverlay.hidden = false;
    // Firefox on iPhone can leave a newly shown full-screen layer unpainted (black) until the next touch.
    // Re-measure it, scroll to the top, and move focus to the search field after the layer has been drawn.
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

  // Filter: show only edited entries (works with or without a search term)
  let searchOnlyEdited = false;
  const searchFilter = document.getElementById("searchFilter");
  searchFilter.addEventListener("click", () => {
    searchOnlyEdited = !searchOnlyEdited;
    searchFilter.setAttribute("aria-pressed", String(searchOnlyEdited));
    renderSearch();
  });

  // Settings: light mode or dark mode. The choice is saved in this browser; without a choice the device setting is used.
  const THEME_KEY = "wired_theme";
  // Stored choice -> data-theme of the page
  const THEME_LOOK = { light: "light", dark: "dark" };
  const navBtn = document.getElementById("navBtn");
  const settingsView = document.getElementById("settingsView");
  // The theme button in the header: a sun in light mode, a moon in dark mode. Pressing it switches the mode.
  const themeBtn = document.getElementById("themeBtn");
  const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>';
  const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  function savedTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      return t && Object.prototype.hasOwnProperty.call(THEME_LOOK, t) ? t : null;
    } catch {
      return null;
    }
  }
  // The mode on screen: the saved choice, or the device setting when there is none
  function currentMode() {
    const set = document.documentElement.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  // Applies a stored choice (or null for the device setting), saves it and shows the icon of the mode on screen
  function setTheme(choice) {
    const root = document.documentElement;
    if (choice) root.setAttribute("data-theme", THEME_LOOK[choice]);
    else root.removeAttribute("data-theme");
    try {
      if (choice) localStorage.setItem(THEME_KEY, choice);
      else localStorage.removeItem(THEME_KEY);
    } catch { /* storage blocked: the choice lasts until the page is closed */ }
    const mode = currentMode();
    themeBtn.innerHTML = mode === "dark" ? MOON_ICON : SUN_ICON;
    themeBtn.setAttribute("aria-label", mode === "dark" ? t("darkMode") : t("lightMode"));
    themeBtn.title = mode === "dark" ? t("darkMode") : t("lightMode");
  }
  setTheme(savedTheme());
  // The open state of Settings is kept for this tab, so a reload opens Settings again
  function syncSettingsState() {
    try {
      if (settingsView.hidden) sessionStorage.removeItem("wired_open_settings");
      else sessionStorage.setItem("wired_open_settings", "1");
    } catch (e) { /* storage blocked: a reload shows the start page */ }
  }
  function closeSettings() {
    settingsView.hidden = true;
    syncSettingsState();
    navBtn.setAttribute("aria-expanded", "false");
  }
  themeBtn.addEventListener("click", () => {
    setTheme(currentMode() === "dark" ? "light" : "dark");
    // Safari reads the toolbar colour when a page loads, so the page is loaded again after every choice
    location.reload();
  });
  // The settings button opens the settings page straight away
  navBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    plusMenu.hidden = true;
    plusBtn.setAttribute("aria-expanded", "false");
    settingsView.hidden = false;
    syncSettingsState();
    navBtn.setAttribute("aria-expanded", "true");
  });

  // Settings: Files lists the LainFiles in LainDB, newest first
  const scriptsOverlay = document.getElementById("scriptsOverlay");
  const scriptsList = document.getElementById("scriptsList");
  const scriptsMsg = document.getElementById("scriptsMsg");
  // The name as a sortable text: year, month, day, time
  function lsSortKey(name) {
    return name.slice(4, 8) + name.slice(2, 4) + name.slice(0, 2) + name.slice(8);
  }
  const MAX_TXT_BYTES = 1024 * 1024; // 1 MB of text
  const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
  const TEXT_ENDINGS = ["txt", "md"];                                  // LainText (.ltext)
  const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];    // LainCode (.lcode)
  const MEDIA_MIME = { mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic" };
  // Checks the first bytes of a media upload against its type, so a file renamed to .jpg is not stored as a picture
  function signatureMatches(head, mime) {
    const hex = (i, arr) => arr.every((v, k) => head[i + k] === v);
    const text = (i, s) => [...s].every((c, k) => head[i + k] === c.charCodeAt(0));
    if (mime === "image/jpeg") return hex(0, [0xff, 0xd8, 0xff]);
    if (mime === "image/png") return hex(0, [0x89, 0x50, 0x4e, 0x47]);
    if (mime === "image/gif") return text(0, "GIF8");
    if (mime === "image/webp") return text(0, "RIFF") && text(8, "WEBP");
    if (mime === "image/heic") return text(4, "ftyp");
    if (mime === "application/pdf") return text(0, "%PDF");
    if (mime === "video/webm") return hex(0, [0x1a, 0x45, 0xdf, 0xa3]);
    if (mime.startsWith("video/")) return ["ftyp", "moov", "mdat", "wide", "free"].some((s) => text(4, s));
    return false;
  }
  // The ending of a media file by its type: .lpdf, .lpic, .lvideo or .lmusic. Null for any other type.
  function mediaEndingOf(mime) {
    if (mime === "application/pdf") return ".lpdf";
    if (mime.startsWith("image/")) return ".lpic";
    if (mime.startsWith("video/")) return ".lvideo";
    if (mime.startsWith("audio/")) return ".lmusic";
    return null;
  }
  // What kind of file is uploaded, from its ending: text, code or media (.lpdf, .lpic or .lvideo). Null when it cannot be uploaded.
  function fileKind(file) {
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    if (TEXT_ENDINGS.includes(ext)) return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
    if (CODE_ENDINGS.includes(ext)) return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
    const mime = MEDIA_MIME[ext];
    if (!mime) return null;
    const max = mime === "application/pdf" ? MAX_PDF_BYTES : mime.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
    return { ext: mediaEndingOf(mime), mime: mime, max: max, text: false };
  }
  // The endings of the older files: .ls and .lt become .ltext (a mail or web card becomes .lmail or .lweb), .lc becomes .lcode.
  // The posts and the files are renamed together; the old copies are removed last.
  async function renameLsFiles(list) {
    let changed = false;
    const moves = new Map(); // old name -> new name, for the files of the posts
    for (const e of list) {
      if (typeof e.ls !== "string" || !/\.(ls|lt|ltext)$/.test(e.ls)) continue;
      const next = e.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(e.text);
      if (next === e.ls) continue; // already the current name: nothing to save
      moves.set(e.ls, next);
      e.ls = next;
      changed = true;
    }
    const toDelete = [];
    for (const store of ["scripts", "LainArchive"]) {
      const keys = (await LainDB.keys(store)).filter((k) => /\.(ls|lt|lc)$/.test(k) || (store === "scripts" && moves.has(k)));
      for (const k of keys) {
        const next = (store === "scripts" && moves.get(k)) || k.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
        const value = await LainDB.get(k, store);
        if (value === undefined) continue;
        await LainDB.put(next, value, store);
        toDelete.push([k, store]);
        changed = true;
      }
    }
    // The posts are saved first, then the old copies are removed
    if (changed) await LainDB.put(POSTS_KEY, await sealPosts(list), "posts");
    for (const [k, store] of toDelete) await LainDB.del(k, store).catch(() => { /* the copy stays */ });
  }
  // Uploaded media files saved as .lm get the ending of their type (.lpdf, .lpic, .lvideo or .lmusic)
  async function renameMediaFiles() {
    const rows = await LainDB.all("lm");
    for (const [name, value] of rows) {
      if (!name.endsWith(".lm")) continue; // the media of the posts has no ending and stays as it is
      const ext = mediaEndingOf(String((value && value.mime) || ""));
      if (!ext) continue;
      const next = name.slice(0, -3) + ext;
      await LainDB.put(next, value, "lm");
      await LainDB.del(name, "lm");
      lsNames.add(next);
    }
  }
  // Backup: every file of the user in one ZIP file, named lainBackup_DDMMYYYYHHMMSS.zip
  // The ZIP is written without compression (stored entries), so it is made in the browser with no library.
  function makeZip(files) {
    const enc = new TextEncoder();
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    const crc32 = (u8) => {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < u8.length; i++) c = table[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    };
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name);
      const crc = crc32(f.data);
      const size = f.data.length;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // names are UTF-8
      local.setUint16(8, 0, true);      // stored, not compressed
      local.setUint16(10, dosTime, true);
      local.setUint16(12, dosDate, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);
      local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, f.data);
      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint16(12, dosTime, true);
      cd.setUint16(14, dosDate, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, size, true);
      cd.setUint32(24, size, true);
      cd.setUint16(28, name.length, true);
      cd.setUint16(30, 0, true);
      cd.setUint16(32, 0, true);
      cd.setUint16(34, 0, true);
      cd.setUint16(36, 0, true);
      cd.setUint32(38, 0, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), name);
      offset += 30 + name.length + size;
    }
    const cdSize = central.reduce((n, a) => n + a.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
  }
  // The bytes of a picture, video, music file or PDF of a post, or of an uploaded media file: a Blob, a Blob address or a data URL
  async function bytesOf(src) {
    if (src instanceof Blob) return new Uint8Array(await src.arrayBuffer());
    return new Uint8Array(await (await fetch(src)).arrayBuffer());
  }
  // A file ending from the type of a media value, for example image/jpeg gives .jpg
  function extOf(src, fallback) {
    const mime = mimeOf(src);
    if (!mime) return fallback;
    const sub = mime.split("/")[1] || "bin";
    return "." + sub.replace("jpeg", "jpg").replace("quicktime", "mov").replace("mpeg", "mp3");
  }
  // Every file the user made: the text posts, the photos, videos and PDFs of the posts, and the Files.
  // Lain's replies are not the user's files and are left out.
  // The backup entries of one post (its text, picture, video, sound and PDF), and how many of its media cannot be found.
  // n is the number of the post, which makes its file names unique.
  async function postEntriesOf(e, n) {
    const files = [];
    let missing = 0;
    const text = new TextEncoder();
    const id = "post_" + String(n).padStart(4, "0");
    if (e.text) files.push(["posts/" + (e.ls || id + ".ltext"), text.encode(await sealText(e.text))]);
    if (e.photo && !safeMedia(e.photo, "image")) missing += 1;
    else if (e.photo) files.push(["posts/" + id + "_picture" + extOf(e.photo, ".jpg"), await bytesOf(e.photo)]);
    // A video that cannot be found in LainDB is counted and left out, so the backup itself still runs
    if (e.video && !safeMedia(e.video, "video")) missing += 1;
    else if (e.video) files.push(["posts/" + id + "_video" + extOf(e.video, ".mp4"), await bytesOf(e.video)]);
    if (e.audio && !safeMedia(e.audio, "audio")) missing += 1;
    else if (e.audio) files.push(["posts/" + id + "_sound" + extOf(e.audio, ".mp3"), await bytesOf(e.audio)]);
    if (e.pdf && !safePdf(e.pdf)) missing += 1;
    else if (e.pdf) files.push(["posts/" + id + "_pdf.pdf", await bytesOf(e.pdf)]);
    return { files: files, missing: missing };
  }
  async function backupFiles() {
    const files = [];
    const text = new TextEncoder();
    const posts = loadEntries();
    // A text post is also saved as a file; that copy is in posts/, so it is not listed twice
    const postFiles = new Set(posts.map((e) => e.ls).filter(Boolean));
    let missing = 0;
    let n = 0;
    for (const e of posts) {
      n += 1;
      const r = await postEntriesOf(e, n);
      files.push(...r.files);
      missing += r.missing;
    }
    for (const store of ["scripts", "LainArchive", "lm"]) {
      let rows = [];
      try { rows = await LainDB.all(store); } catch { rows = []; }
      for (const [name, value] of rows) {
        if (store === "scripts" && postFiles.has(name)) continue;
        if (store === "lm" && !/\.(lpdf|lpic|lvideo|lmusic)$/.test(name)) continue; // the media of the posts is in posts/
        const bytes = typeof value === "string" ? text.encode(await exportTextOf(value)) : await bytesOf(await openMediaRecord(value));
        files.push(["ScriptFiles/" + store + "/" + name, bytes]);
      }
    }
    return { files: files, missing: missing };
  }
  // Encrypted backups: PBKDF2-SHA256 turns the password into an AES-256-GCM key; GCM also checks the file.
  // File layout: "LAINENC1" (8 bytes), iterations (4 bytes, big-endian), salt (16), IV (12), then the encrypted ZIP
  // with its 16-byte tag. The first 40 bytes are used as authenticated data, so a changed header fails too.
  const BACKUP_MAGIC = "LAINENC1";
  const BACKUP_HEADER = 40;
  const BACKUP_ITERATIONS = 600000;
  const BACKUP_MIN_ITERATIONS = 100000;
  const BACKUP_MAX_ITERATIONS = 2000000;
  function isEncryptedBackup(bytes) {
    if (bytes.length < BACKUP_HEADER + 16) return false;
    return new TextDecoder().decode(bytes.subarray(0, 8)) === BACKUP_MAGIC;
  }
  async function deriveBackupKey(password, salt, iterations, usage) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, [usage]);
  }
  async function encryptBackup(bytes, password) {
    const header = new Uint8Array(BACKUP_HEADER);
    header.set(new TextEncoder().encode(BACKUP_MAGIC), 0);
    new DataView(header.buffer).setUint32(8, BACKUP_ITERATIONS, false);
    crypto.getRandomValues(header.subarray(12, 28));
    crypto.getRandomValues(header.subarray(28, 40));
    const key = await deriveBackupKey(password, header.subarray(12, 28), BACKUP_ITERATIONS, "encrypt");
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: header.subarray(28, 40), additionalData: header, tagLength: 128 }, key, bytes));
    const out = new Uint8Array(BACKUP_HEADER + cipher.length);
    out.set(header, 0);
    out.set(cipher, BACKUP_HEADER);
    return out;
  }
  async function decryptBackup(bytes, password) {
    if (!isEncryptedBackup(bytes)) throw new Error(t("notEncryptedBackup"));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const iterations = view.getUint32(8, false);
    if (iterations < BACKUP_MIN_ITERATIONS || iterations > BACKUP_MAX_ITERATIONS) throw new Error(t("backupDamaged"));
    const header = bytes.subarray(0, BACKUP_HEADER);
    const key = await deriveBackupKey(password, bytes.subarray(12, 28), iterations, "decrypt");
    try {
      return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(28, 40), additionalData: header, tagLength: 128 }, key, bytes.subarray(BACKUP_HEADER)));
    } catch {
      const err = new Error(t("wrongPassword"));
      err.wrongPassword = true;
      throw err;
    }
  }
  // A dialog with an optional checkbox and password fields. Resolves to null when cancelled,
  // otherwise to { password, encrypt }.
  function askDialog(cfg) {
    const wrap = document.getElementById("dialogWrap");
    const check = document.getElementById("dialogCheck");
    const checkRow = document.getElementById("dialogCheckRow");
    const pass = document.getElementById("dialogPass");
    const pass2 = document.getElementById("dialogPass2");
    const passWrap = document.getElementById("dialogPassWrap");
    const pass2Wrap = document.getElementById("dialogPass2Wrap");
    const eyes = [[document.getElementById("dialogEye"), pass], [document.getElementById("dialogEye2"), pass2]];
    const note = document.getElementById("dialogNote");
    const error = document.getElementById("dialogError");
    const ok = document.getElementById("dialogOk");
    const cancel = document.getElementById("dialogCancel");
    const titleEl = document.getElementById("dialogTitle");
    if (cfg.kind) setNotice(titleEl, cfg.kind, cfg.title); else titleEl.textContent = cfg.title;
    document.getElementById("dialogText").textContent = cfg.text;
    document.getElementById("dialogCheckLabel").textContent = cfg.checkLabel || "";
    checkRow.hidden = !cfg.checkLabel;
    check.checked = !!cfg.checkDefault;
    ok.textContent = cfg.okLabel;
    cancel.textContent = t("cancel");
    cancel.hidden = !cfg.cancel;
    // A message has no password fields: OK returns a plain result, Cancel (when shown) returns null
    const encrypting = () => (cfg.message ? false : cfg.checkLabel ? check.checked : true);
    // Without the box ticked there is no password: the fields are cleared and disabled
    const sync = () => {
      const on = encrypting();
      pass.disabled = !on;
      pass2.disabled = !on;
      passWrap.hidden = !on;
      pass2Wrap.hidden = !on || !cfg.passTwice;
      if (!on) { pass.value = ""; pass2.value = ""; }
      note.textContent = cfg.checkLabel ? (on ? cfg.noteOn : cfg.noteOff) : "";
      error.textContent = "";
    };
    // Passwords are always hidden when the dialog opens
    const hideAll = () => eyes.forEach(([eye, field]) => { field.type = "password"; eye.setAttribute("aria-pressed", "false"); eye.setAttribute("aria-label", eye === eyes[0][0] ? t("showPassword") : t("showRepeated")); });
    hideAll();
    sync();
    error.textContent = cfg.error || "";
    return new Promise((resolve) => {
      const onCheck = () => sync();
      const onEye = (ev) => {
        const [eye, field] = eyes.find(([btn]) => btn === ev.currentTarget);
        const shown = field.type === "password";
        field.type = shown ? "text" : "password";
        eye.setAttribute("aria-pressed", shown ? "true" : "false");
        eye.setAttribute("aria-label", (eye === eyes[0][0] ? t(shown ? "hidePassword" : "showPassword") : t(shown ? "hideRepeated" : "showRepeated")));
      };
      const onOk = () => {
        if (!encrypting()) return finish({ password: "", encrypt: false });
        if (pass.value.length < cfg.minLength) { error.textContent = cfg.tooShort; return; }
        if (cfg.passTwice && pass.value !== pass2.value) { error.textContent = t("passwordsDoNotMatch"); return; }
        finish({ password: pass.value, encrypt: true });
      };
      const onCancel = () => finish(null);
      const onKey = (ev) => {
        if (ev.key === "Escape") onCancel();
        else if (ev.key === "Enter" && ev.target.tagName === "INPUT") onOk();
      };
      const finish = (result) => {
        wrap.hidden = true;
        eyes.forEach(([eye]) => eye.removeEventListener("click", onEye));
        check.removeEventListener("change", onCheck);
        ok.removeEventListener("click", onOk);
        cancel.removeEventListener("click", onCancel);
        wrap.removeEventListener("keydown", onKey);
        pass.value = "";
        pass2.value = "";
        hideAll();
        resolve(result);
      };
      eyes.forEach(([eye]) => eye.addEventListener("click", onEye));
      check.addEventListener("change", onCheck);
      ok.addEventListener("click", onOk);
      cancel.addEventListener("click", onCancel);
      wrap.addEventListener("keydown", onKey);
      wrap.hidden = false;
      (encrypting() && !passWrap.hidden ? pass : ok).focus();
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
    const choice = await askBackupChoice();
    if (!choice) return;
    // Security note (CWE-312): a backup without a password holds the posts as plain text, so the user confirms it first.
    // An encrypted backup is not asked about. The alert about the older line is outdated.
    if (!choice.encrypt && !(await showNotice("confirm", t("plainBackupText")))) return;
    try {
      const { files, missing } = await backupFiles();
      if (files.length === 0) { await showNotice("error", t("noFilesBackup")); return; }
      if (missing) await showNotice("explain", t(missing === 1 ? "missingOne" : "missingMany").replace("{n}", missing));
      const d = new Date();
      const p2 = (x) => String(x).padStart(2, "0");
      const stamp = p2(d.getDate()) + p2(d.getMonth() + 1) + d.getFullYear() + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds());
      const zip = makeZip(files.map(([name, data]) => ({ name, data })));
      let out;
      if (choice.encrypt) {
        const bytes = await encryptBackup(new Uint8Array(await zip.arrayBuffer()), choice.password);
        out = new File([bytes], "lainBackup_" + stamp + ".enc", { type: "application/octet-stream" });
      } else {
        out = new File([zip], "lainBackup_" + stamp + ".zip", { type: "application/zip" });
      }
      await shareOrDownload(out);
    } catch (err) {
      await showNotice("failure", t("backupFailed") + (err && err.message ? err.message : err));
    }
  }
  document.getElementById("backupBtn").addEventListener("click", backupAll);

  // Restore: reads a LainBackup ZIP (stored or deflated entries) and adds its posts and Files.
  // Existing posts are kept; a text post whose file is already here is not added twice.
  // Zip64 archives are not supported.
  async function readZip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // The most a backup may expand to in memory; a small file cannot expand without limit
    const MAX_EXPANDED = 1024 * 1024 * 1024;
    let budget = MAX_EXPANDED;
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error(t("notBackupZip"));
    const count = view.getUint16(eocd + 10, true);
    let pos = view.getUint32(eocd + 16, true);
    const dec = new TextDecoder();
    const out = new Map();
    // A read beyond the end of the file means the ZIP is damaged, so nothing is read past the data
    const need = (at, len) => { if (at < 0 || at + len > bytes.length) throw new Error(t("zipDamaged")); };
    for (let n = 0; n < count; n++) {
      need(pos, 46);
      if (view.getUint32(pos, true) !== 0x02014b50) throw new Error(t("zipDamaged"));
      const method = view.getUint16(pos + 10, true);
      const size = view.getUint32(pos + 20, true);
      const declared = view.getUint32(pos + 24, true);
      if (declared > budget) throw new Error(t("backupTooLarge"));
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const local = view.getUint32(pos + 42, true);
      need(pos + 46, nameLen);
      const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;
      need(local, 30);
      if (view.getUint32(local, true) !== 0x04034b50) throw new Error(t("zipDamaged"));
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      need(start, size);
      const data = bytes.subarray(start, start + size);
      if (method === 0) {
        budget -= data.length;
        out.set(name, data);
      } else if (method === 8) {
        if (typeof DecompressionStream === "undefined") throw new Error(t("browserCannotOpenBackup"));
        const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        const parts = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          got += value.length;
          // The entry must not grow beyond its declared size or the budget
          if (got > declared || got > budget) throw new Error(t("zipDamagedLarge"));
          parts.push(value);
        }
        budget -= got;
        const all = new Uint8Array(got);
        let at = 0;
        for (const part of parts) { all.set(part, at); at += part.length; }
        out.set(name, all);
      } else throw new Error(t("compressionUnsupported"));
    }
    return out;
  }
  const BACKUP_MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" };
  // The type of a file from its first bytes, with the same checks as at upload; null when none matches
  function sniffMime(bytes) {
    const head = bytes.subarray(0, 16);
    return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
      .find((mime) => signatureMatches(head, mime)) || null;
  }
  function backupMime(name) {
    const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    return BACKUP_MIME[ext] || "application/octet-stream";
  }
  function bytesToDataUrl(bytes, mime) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(new Blob([bytes], { type: mime }));
    });
  }
  // Asks for the password of an encrypted backup until it is right. Returns the decrypted bytes, or null when cancelled.
  async function askPasswordAndDecrypt(bytes) {
    // A damaged header is reported before the password is asked for
    const iterations = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, false);
    if (iterations < BACKUP_MIN_ITERATIONS || iterations > BACKUP_MAX_ITERATIONS) throw new Error(t("backupDamaged"));
    let error = "";
    for (;;) {
      const choice = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), minLength: 1, tooShort: t("enterPassword"), error: error });
      if (!choice) return null;
      try {
        return await decryptBackup(bytes, choice.password);
      } catch (err) {
        if (!err.wrongPassword) throw err;
        error = err.message;
      }
    }
  }
  // Builds the posts that have a picture, video, sound or PDF, in id order
  async function buildMixedPosts(mixed) {
    const list = [];
    for (const id of [...mixed.keys()].sort()) {
      const item = mixed.get(id);
      const e = { time: now(), text: await openText(item.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
      const m = item.media;
      if (m.picture) e.photo = await bytesToDataUrl(m.picture.bytes, backupMime(m.picture.name));
      if (m.video) e.video = await bytesToDataUrl(m.video.bytes, backupMime(m.video.name));
      if (m.sound) { e.audio = await bytesToDataUrl(m.sound.bytes, backupMime(m.sound.name)); e.audioName = m.sound.name; }
      if (m.pdf) { e.pdf = await bytesToDataUrl(m.pdf.bytes, "application/pdf"); e.pdfName = "PDF from backup"; }
      list.push(e);
    }
    return list;
  }
  // The one-line summary of a restore: the posts, the files and the skipped items
  function restoreSummaryText(posts, files, skipped) {
    const parts = [];
    parts.push(t(posts === 1 ? "restoredPostOne" : "restoredPostMany").replace("{n}", posts));
    parts.push(t(files === 1 ? "restoredFileOne" : "restoredFileMany").replace("{n}", files));
    if (skipped) parts.push(t(skipped === 1 ? "skippedOne" : "skippedMany").replace("{n}", skipped));
    return parts.join(", ") + ".";
  }

  async function restoreBackup(file) {
    try {
      let bytes = new Uint8Array(await file.arrayBuffer());
      if (isEncryptedBackup(bytes)) {
        bytes = await askPasswordAndDecrypt(bytes);
        if (!bytes) return;
      }
      const zip = await readZip(bytes);
      const existing = loadEntries();
      const known = new Set(existing.map((e) => e.ls).filter(Boolean));
      const dec = new TextDecoder();
      const textFiles = []; // [name, text] for the scripts store
      const plannedFiles = new Set(); // names of the text files this backup will write
      const textPosts = []; // text-only posts, named by their save time
      const mixed = new Map(); // post_NNNN -> entry with media
      const archiveRows = []; // [name, store, value]
      let skipped = 0;
      const mixedOf = (id) => {
        if (!mixed.has(id)) mixed.set(id, { id: id, text: "", media: {} });
        return mixed.get(id);
      };
      for (const [name, bytes] of zip) {
        let m;
        if (name.includes("..") || name.startsWith("/")) { skipped += 1; continue; }
        if ((m = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(name))) {
          const d = m[1], t = m[2];
          const when = new Date(+d.slice(4), +d.slice(2, 4) - 1, +d.slice(0, 2), +t.slice(0, 2), +t.slice(2, 4), +t.slice(4, 6));
          const text = dec.decode(bytes);
          const plain = await openText(text);
          // The ending follows the content: a mail, a web card or a text (older backups have .lt for all of them)
          const file = name.slice(6).replace(/\.(ltext|lt|lmail|lweb|lblog)$/, "") + textEndingOf(plain);
          if (known.has(file)) continue;
          // Security note (CWE-20): a crafted backup must not replace an uploaded text file. A name that is already
          // in LainDB, or that this backup already lists, is skipped and counted, so the existing contents stay.
          // Every other write path in restore (archive files, media) checks the same way before it writes.
          if (plannedFiles.has(file) || (await LainDB.get(file, "scripts").catch(() => undefined)) !== undefined) { skipped += 1; continue; }
          plannedFiles.add(file);
          textFiles.push([file, text]);
          textPosts.push({ time: now(when), text: plain, emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "", ls: file });
        } else if ((m = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(name))) {
          mixedOf(m[1]).text = dec.decode(bytes);
        } else if ((m = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(name))) {
          mixedOf(m[1]).media[m[2]] = { bytes: bytes, name: name.slice(name.lastIndexOf("/") + 1) };
        } else if ((m = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(name))) {
          archiveRows.push([m[2], m[1], bytes]);
        } else {
          skipped += 1;
        }
      }
      // Media and text of the posts that have a picture, video, sound or PDF
      const mixedPosts = await buildMixedPosts(mixed);
      // Files: a file already in LainDB is kept, not overwritten
      let restoredFiles = 0;
      // Security note (CWE-312): the text of a restored post, time capsules included, is sealed with the same key as the
      // posts before it is written, so no plaintext copy is left in the scripts store. The alert quoting the older line is outdated.
      for (const [file, text] of textFiles) {
        await LainDB.put(file, await sealStored(text), "scripts");
        restoredFiles += 1;
      }
      for (const [name, store, bytes] of archiveRows) {
        let target = name;
        if (store !== "lm") target = name.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode"); // the older endings
        if (store === "lm") {
          if (!/\.(lm|lpdf|lpic|lvideo|lmusic)$/.test(name)) continue; // the media of the posts is restored from posts/
          const mime = sniffMime(bytes) || backupMime(name);
          const ext = mediaEndingOf(mime);
          if (!ext) continue;
          target = name.slice(0, name.lastIndexOf(".")) + ext;
        }
        const had = await LainDB.get(target, store).catch(() => undefined);
        if (had !== undefined) continue;
        if (store === "lm") {
          const mime = sniffMime(bytes) || backupMime(name);
          await LainDB.put(target, await sealedMedia(new Blob([bytes], { type: mime })), "lm");
        } else await LainDB.put(target, await sealStored(dec.decode(bytes)), store);
        restoredFiles += 1;
      }
      const fresh = [...textPosts, ...mixedPosts];
      if (fresh.length > 0) {
        if (!saveEntries(existing.concat(fresh), () => renderList())) return;
        renderList();
      }
      await showNotice("done", restoreSummaryText(fresh.length, restoredFiles, skipped));
    } catch (err) {
      await showNotice("failure", t("restoreFailed") + (err && err.message ? err.message : err));
    }
  }
  document.getElementById("restoreBtn").addEventListener("click", () => {
    closeSettings();
    backupInput.click();
  });
  backupInput.addEventListener("change", () => {
    const file = backupInput.files && backupInput.files[0];
    backupInput.value = "";
    if (file) restoreBackup(file);
  });

  // The Files page: an index of the four groups, and one subpage per group
  const scriptsTitle = document.querySelector(".scriptsTitle");
  // The groups in alphabetical order. fromPosts: the items of the posts that the group also lists.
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
  let scriptsGroup = null; // null: the index; otherwise the key of the subpage shown
  // The icons of the Files list: the mail and blog icons of the posts, and drawn icons of the same style for the other kinds
  const fileSvg = (body) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + "</svg>";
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
  // The icon of each group of the index, and of a file by its ending
  const GROUP_ICON = { archive: "archive", blog: "blog", codes: "code", mail: "mail", music: "music", pdf: "pdf", pictures: "picture", texts: "text", video: "video", web: "web" };
  function fileIconOf(name) {
    const ending = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(name);
    const kind = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
    return kind[ending ? ending[1] : ""] || "archive";
  }
  function iconSpan(kind) {
    const icon = document.createElement("span");
    icon.className = "fileIcon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = FILE_ICONS[kind];
    return icon;
  }
  // A picture, video, music file or PDF as a LainMedia value: its type comes from the media itself
  function mediaValue(src, fallbackMime) {
    return { mime: mimeOf(src) || fallbackMime, data: src };
  }
  // The Blob address of a LainMedia file, made once and kept while the page is open
  const lmAddresses = new Map(); // LainMedia name -> Blob address
  function lmAddress(name, blob) {
    if (!lmAddresses.has(name)) {
      const url = URL.createObjectURL(blob);
      lmAddresses.set(name, url);
      mediaInfo.set(url, { key: name, mime: blob.type, blob: blob });
    }
    return lmAddresses.get(name);
  }
  async function lmAddressOf(name, value) {
    if (lmAddresses.has(name)) return lmAddresses.get(name);
    const blob = await openMediaRecord(value);
    return blob ? lmAddress(name, blob) : "";
  }
  // The code blocks ({{ on a line of its own, }} ends it) of a text, in order
  function codeBlocksOf(text) {
    const lines = String(text || "").split("\n");
    const blocks = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() !== "{{") continue;
      const end = lines.findIndex((l, j) => j > i && l.trim() === "}}");
      if (end > i) {
        blocks.push(lines.slice(i + 1, end).join("\n"));
        i = end;
      }
    }
    return blocks;
  }
  // One file of the Files page (a row) as an entry of a backup: [path, bytes]. Null when the file is gone.
  // Text posts keep their posts/ path, so the other device makes them posts again. Code blocks and media of posts are kept as their own files.
  async function backupEntryOf(group, name, value) {
    const g = SCRIPT_GROUPS[group];
    const enc = new TextEncoder();
    if (name.startsWith("Code in post ")) return ["ScriptFiles/scripts/" + name, enc.encode(await sealText(String(value)))];
    if (/^(Picture|Video|PDF|Music) in post /.test(name)) return ["ScriptFiles/lm/" + name, await bytesOf(await openMediaRecord(value))];
    const raw = await LainDB.get(name, g.store).catch(() => undefined);
    if (raw === undefined || raw === null) return null;
    if (typeof raw === "string") {
      const isPost = g.store === "scripts" && loadEntries().some((e) => e.ls === name);
      return [(isPost ? "posts/" : "ScriptFiles/" + g.store + "/") + name, enc.encode(await exportTextOf(raw))];
    }
    return ["ScriptFiles/" + g.store + "/" + name, await bytesOf(await openMediaRecord(raw))];
  }
  // The files of one group, newest first. The media groups also list the pictures, videos, PDFs and music of the posts,
  // and LainCodes the code blocks of the posts.
  async function groupRows(key) {
    const g = SCRIPT_GROUPS[key];
    let rows = [];
    try { rows = await LainDB.all(g.store); } catch { rows = []; }
    if (g.ending) rows = rows.filter(([name]) => name.endsWith(g.ending));
    const hiddenFiles = new Set(loadEntries().filter((e) => e.ls && capsuleLocked(e.text)).map((e) => e.ls));
    rows = rows.filter(([name]) => !hiddenFiles.has(name));
    rows = await Promise.all(rows.map(async ([name, value]) => [name, typeof value === "string" ? await openStored(value) : value]));
    // LainMedia files are kept as Blobs; their rows show a Blob address instead
    rows = await Promise.all(rows.map(async ([name, value]) => [name, value && typeof value === "object" && value.data instanceof Blob ? { mime: value.mime, data: await lmAddressOf(name, value) } : value]));
    rows.sort((a, b) => (lsSortKey(a[0]) < lsSortKey(b[0]) ? 1 : -1));
    const want = g.fromPosts;
    if (!want) return rows;
    const fromPosts = [];
    for (const e of loadEntries().reverse()) {
      if (capsuleLocked(e.text)) continue;
      const when = e.time || "";
      if (want === "code") {
        codeBlocksOf(e.text).forEach((code) => fromPosts.push(["Code in post " + when + ".lcode", code]));
        continue;
      }
      if (want === "picture" && safeMedia(e.photo, "image")) fromPosts.push(["Picture in post " + when + ".lpic", mediaValue(e.photo, "image/jpeg")]);
      if (want === "video" && safeMedia(e.video, "video")) fromPosts.push(["Video in post " + when + ".lvideo", Object.assign(mediaValue(e.video, "video/mp4"), { thumb: e.videoThumb || null })]);
      if (want === "pdf" && safePdf(e.pdf)) fromPosts.push(["PDF in post " + when + ".lpdf", mediaValue(e.pdf, "application/pdf")]);
      if (want === "music" && safeMedia(e.audio, "audio")) fromPosts.push(["Music in post " + when + ".lmusic", Object.assign(mediaValue(e.audio, "audio/mpeg"), { thumb: e.audioCover || null })]);
    }
    return [...fromPosts, ...rows];
  }
  // Thumbnails of the LainMedia list: a small picture of each file, made when its row comes into view
  const thumbCache = new Map(); // media data URL -> thumbnail promise
  const scriptThumbObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((items, obs) => {
        items.forEach((it) => {
          if (!it.isIntersecting) return;
          obs.unobserve(it.target);
          it.target.__run();
        });
      }, { root: scriptsList, rootMargin: "200px" })
    : null;
  // A picture scaled down so its longer side is at most max pixels
  function scaleTo(dataUrl, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * k));
        c.height = Math.max(1, Math.round(img.height * k));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("no picture"));
      img.src = dataUrl;
    });
  }
  // The thumbnail of a media file: a picture, the first frame of a video, or the first page of a PDF
  function thumbOf(value) {
    if (!thumbCache.has(value.data)) {
      const mime = String(value.mime || "");
      let source;
      if (mime.startsWith("image/")) source = Promise.resolve(value.data);
      else if (mime.startsWith("video/")) source = value.thumb ? Promise.resolve(value.thumb) : posterFor(value.data).catch(() => videoPlaceholder());
      else if (mime.startsWith("audio/")) source = value.thumb ? Promise.resolve(value.thumb) : audioPlaceholder();
      else source = lainPdfCache.has(value.data) ? Promise.resolve(lainPdfCache.get(value.data)) : renderFirstPage(value.data).then((url) => { lainPdfCache.set(value.data, url); return url; });
      const made = source.then((url) => scaleTo(url, 120));
      made.catch(() => thumbCache.delete(value.data));
      thumbCache.set(value.data, made);
    }
    return thumbCache.get(value.data);
  }
  // The box for a thumbnail in a row; it fills in when the row is seen
  function makeThumb(value) {
    const box = document.createElement("div");
    box.className = "scriptThumb";
    box.setAttribute("aria-hidden", "true");
    const kind = String(value.mime || "").startsWith("video/") ? t("kindVideo") : String(value.mime || "").startsWith("image/") ? t("kindPicture") : String(value.mime || "").startsWith("audio/") ? t("music") : "PDF";
    box.__run = () => {
      thumbOf(value).then((url) => {
        const img = document.createElement("img");
        img.alt = "";
        img.src = url;
        box.replaceChildren(img);
      }).catch(() => { box.textContent = kind; });
    };
    if (scriptThumbObserver) scriptThumbObserver.observe(box);
    else box.__run();
    return box;
  }
  // The first words of a file for the list: markup marks are left out; a media file shows its kind
  function previewOf(name, value) {
    if (typeof value === "object") {
      const kind = String(value.mime || "");
      return kind.startsWith("video/") ? t("kindVideo") : kind.startsWith("image/") ? t("kindPicture") : kind.startsWith("audio/") ? t("music") : "PDF";
    }
    const first = String(value).split("\n").map((l) => l.trim()).filter((l) => l && l !== "{{" && l !== "}}").join(" ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
      .replace(/^[#>-]\s*/, "")
      .trim();
    const text = first || "(empty)";
    return name.endsWith(".lcode") ? t("codeColon") + text : text;
  }
  // The backup entries of every file of a group, for sending it to another device
  async function groupSendEntries(key) {
    const entries = [];
    for (const [name, value] of await groupRows(key)) {
      const entry = await backupEntryOf(key, name, value);
      if (entry) entries.push(entry);
    }
    return entries;
  }
  // Fills the page: the index of the groups, or the files of the subpage shown
  async function fillScripts() {
    scriptsList.textContent = "";
    document.getElementById("scriptsUpload").style.display = scriptsGroup === null ? "" : "none";
    if (scriptsGroup === null) {
      scriptsTitle.textContent = t("files");
      for (const key of Object.keys(SCRIPT_GROUPS)) {
        const count = (await groupRows(key)).length;
        const row = document.createElement("div");
        row.className = "scriptGroup groupRow";
        const open = document.createElement("button");
        open.type = "button";
        open.className = "groupOpen";
        open.append(iconSpan(GROUP_ICON[key]), document.createTextNode(SCRIPT_GROUPS[key].title + " (" + count + ")"));
        open.addEventListener("click", () => { scriptsGroup = key; fillScripts(); });
        const send = document.createElement("button");
        send.type = "button";
        send.className = "groupSend";
        send.setAttribute("aria-label", t("sendToDevice"));
        send.innerHTML = CODE_ICON_SEND;
        send.addEventListener("click", () => openSendDevice(() => groupSendEntries(key)));
        row.append(open, send);
        scriptsList.appendChild(row);
      }
      return;
    }
    scriptsTitle.textContent = SCRIPT_GROUPS[scriptsGroup].title;
    const rows = await groupRows(scriptsGroup);
    if (rows.length === 0) {
      const none = document.createElement("div");
      none.className = "scriptsEmpty";
      none.textContent = t("noFilesHere");
      scriptsList.appendChild(none);
    }
    // A heading when the year changes, and a day label on the divider when the day changes (newest first)
    let lastYear = null;
    let lastDay = null;
    for (const [name, value] of rows) {
      const dt = dayOf(name);
      if (dt) {
        if (dt.y !== lastYear) {
          const year = document.createElement("div");
          year.className = "yearMark";
          year.textContent = String(dt.y);
          scriptsList.appendChild(year);
          lastYear = dt.y;
          lastDay = null;
        }
        const key = dt.y * 10000 + dt.m * 100 + dt.d;
        if (key !== lastDay) {
          const mark = document.createElement("div");
          mark.className = "dayMark";
          mark.textContent = dayOnScreen(dt.y, dt.m, dt.d);
          scriptsList.appendChild(mark);
          lastDay = key;
        }
      }
      const isMedia = typeof value === "object"; // a LainMedia value; text files are strings
      const row = document.createElement("div");
      row.className = isMedia ? "scriptRow mediaRow" : "scriptRow";
      const main = document.createElement("div");
      main.className = "scriptMain";
      // Tapping the text shows the file; nothing is run
      main.addEventListener("click", () => {
        if (isMedia) openMediaFile(name, value);
        else openScriptFile(name, value);
      });
      const preview = document.createElement("div");
      preview.className = "scriptPreview";
      preview.textContent = previewOf(name, value);
      const label = document.createElement("span");
      label.className = "scriptName";
      const fileName = document.createElement("span");
      fileName.className = "scriptFileName";
      fileName.textContent = name;
      label.append(fileName, iconSpan(fileIconOf(name)));
      main.append(preview, label);
      const tools = document.createElement("span");
      tools.className = "md-codeTools";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", t("downloadWord") + name);
      btn.innerHTML = CODE_ICON_DOWNLOAD;
      btn.addEventListener("click", async () => {
        if (isMedia) {
          const blob = await (await fetch(value.data)).blob();
          shareOrDownload(new File([blob], name, { type: value.mime }));
        } else {
          shareOrDownload(new File([value], name, { type: "text/plain" }));
        }
      });
      tools.appendChild(btn);
      if (isMedia) row.append(makeThumb(value));
      row.append(main, tools);
      scriptsList.appendChild(row);
    }
  }
  // A text file (.ltext) shown full screen, drawn like a post; a code file (.lcode) as a code box
  function openScriptFile(name, text) {
    const body = document.createElement("div");
    body.className = "text";
    const title = document.createElement("div");
    title.className = "scriptFileTitle";
    title.textContent = name;
    body.appendChild(title);
    if (name.endsWith(".lcode")) {
      const code = document.createElement("code");
      code.textContent = String(text);
      const pre = document.createElement("pre");
      pre.className = "md-code language-arm";
      pre.appendChild(code);
      body.appendChild(codeBox(pre, code));
    } else {
      renderLainScript(body, String(text));
    }
    openFullPanel(body);
  }
  // A LainMedia file (.lm) shown full screen: a video, a picture or a PDF
  function openMediaFile(name, value) {
    const body = document.createElement("div");
    body.className = "text";
    const title = document.createElement("div");
    title.className = "scriptFileTitle";
    title.textContent = name;
    body.appendChild(title);
    // Only data that really is of the kind the file says it is is shown, as in the posts
    const picture = safeMedia(value.data, "image");
    const movie = safeMedia(value.data, "video");
    const sound = safeMedia(value.data, "audio");
    const pdf = safePdf(value.data);
    if (value.mime.startsWith("video/") && movie) {
      const vid = document.createElement("video");
      vid.className = "codeFullMedia";
      vid.controls = true;
      vid.playsInline = true;
      vid.src = videoSrc(movie);
      body.appendChild(vid);
    } else if (value.mime.startsWith("image/") && picture) {
      const img = document.createElement("img");
      img.className = "codeFullMedia";
      img.alt = name;
      img.src = picture;
      body.appendChild(img);
    } else if (value.mime.startsWith("audio/") && sound) {
      const player = document.createElement("audio");
      player.controls = true;
      player.src = videoSrc(sound);
      body.appendChild(player);
    } else if (value.mime === "application/pdf" && pdf) {
      const frame = document.createElement("iframe");
      frame.className = "scriptPdf";
      frame.title = name;
      frame.src = pdf;
      body.appendChild(frame);
    } else {
      const note = document.createElement("p");
      note.textContent = t("fileNotShown");
      body.appendChild(note);
    }
    openFullPanel(body);
  }
  async function openScripts() {
    closeSettings();
    scriptsGroup = null;
    await fillScripts();
    scriptsOverlay.hidden = false;
  }
  document.getElementById("scriptsBtn").addEventListener("click", openScripts);
  // The back button leaves a subpage for the index, and closes the index
  document.getElementById("scriptsClose").addEventListener("click", () => {
    if (scriptsGroup !== null) { scriptsGroup = null; scriptsMsg.textContent = ""; fillScripts(); return; }
    scriptsOverlay.hidden = true;
  });

  // Upload: a .txt file is saved as a LainFile in LainDB; its text is kept as it is
  const txtInput = document.getElementById("txtInput");
  document.getElementById("scriptsUpload").addEventListener("click", () => { txtInput.click(); });
  txtInput.addEventListener("change", async () => {
    const file = txtInput.files[0];
    txtInput.value = "";
    if (!file) return;
    // Messages about the upload are shown here, at the top of this page
    scriptsMsg.textContent = "";
    const kind = fileKind(file);
    if (!kind) {
      scriptsMsg.textContent = t("fileNotUploaded");
      return;
    }
    if (file.size > kind.max) {
      scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", Math.round(kind.max / (1024 * 1024) * 10) / 10);
      return;
    }
    // The content must match the ending: a text file has no binary bytes, a media file starts with its type's signature
    if (kind.text) {
      const sample = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
      if (sample.includes(0)) { scriptsMsg.textContent = t("notTextFile"); return; }
    } else if (!signatureMatches(new Uint8Array(await file.slice(0, 16).arrayBuffer()), kind.mime)) {
      scriptsMsg.textContent = t("notLookLike").replace("{m}", kind.mime);
      return;
    }
    try {
      const name = lsNameNow(kind.ext);
      if (!kind.text) {
        await LainDB.put(name, await sealedMedia(new Blob([file], { type: kind.mime })), "lm");
      } else {
        await LainDB.put(name, await sealStored(await file.text()), "scripts");
      }
      await fillScripts();
    } catch {
      scriptsMsg.textContent = t("couldNotSaveFileShort");
    }
  });

  // "+" menu: opens Files
  plusBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = plusMenu.hidden;
    plusMenu.hidden = !open;
    plusBtn.setAttribute("aria-expanded", String(open));
    closeSettings();
  });
  plusMenu.addEventListener("click", (e) => {
    if (e.target.closest("button")) {
      plusMenu.hidden = true;
      plusBtn.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("click", (e) => {
    if (!plusMenu.contains(e.target) && e.target !== plusBtn) {
      plusMenu.hidden = true;
      plusBtn.setAttribute("aria-expanded", "false");
    }
  });

  photoBtn.addEventListener("click", () => fileInput.click());

  // Time capsule dialog: sets, changes or removes the [capsule ...] line on the first line of the text box
  function openCapsuleDialog() {
    const wrap = document.getElementById("capsuleWrap");
    const date = document.getElementById("capsuleDate");
    const time = document.getElementById("capsuleTime");
    const error = document.getElementById("capsuleError");
    const okBtn = document.getElementById("capsuleOk");
    const removeBtn = document.getElementById("capsuleRemove");
    const cancelBtn = document.getElementById("capsuleCancel");
    const current = capsuleOf(messageBox.value);
    date.value = (current ? current.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
    time.value = current && current.hasTime ? current.opens.toTimeString().slice(0, 5) : "00:00";
    removeBtn.hidden = !current;
    error.textContent = "";
    const finish = () => {
      wrap.hidden = true;
      okBtn.removeEventListener("click", onOk);
      removeBtn.removeEventListener("click", onRemove);
      cancelBtn.removeEventListener("click", finish);
    };
    const onOk = () => {
      const body = visibleText(messageBox.value);
      if (!body.trim()) { error.textContent = t("writeThenTime"); return; }
      const when = new Date(date.value + "T" + (time.value || "00:00"));
      if (!date.value || isNaN(when.getTime())) { error.textContent = t("chooseDate"); return; }
      if (when.getTime() <= Date.now()) { error.textContent = t("chooseFuture"); return; }
      messageBox.value = "[capsule " + date.value + (time.value ? " " + time.value : "") + "]\n" + body;
      messageBox.dispatchEvent(new Event("input"));
      finish();
    };
    const onRemove = () => {
      messageBox.value = visibleText(messageBox.value);
      messageBox.dispatchEvent(new Event("input"));
      finish();
    };
    okBtn.addEventListener("click", onOk);
    removeBtn.addEventListener("click", onRemove);
    cancelBtn.addEventListener("click", finish);
    wrap.hidden = false;
    date.focus();
  }
  document.getElementById("capsuleBtn").addEventListener("click", openCapsuleDialog);

  // Monthly book: the posts of one month, printed to a PDF with the browser's print dialog (Save as PDF)
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // The month and year of a post, read from its time text such as "Sat 5. Dec 2026 @ 10:00 AM"
  function monthOfTime(time) {
    const m = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(time || "");
    if (!m) return null;
    const month = MONTH_NAMES.findIndex((name) => name.slice(0, 3) === m[2].slice(0, 3));
    return month < 0 ? null : { year: +m[3], month: month };
  }
  function bookEl(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  async function printMonthlyBook(value) {
    const [year, month] = value.split("-").map(Number);
    const posts = loadEntries().filter((e) => {
      const d = monthOfTime(e.time);
      return d && d.year === year && d.month === month - 1 && !capsuleLocked(e.text);
    });
    const error = document.getElementById("bookError");
    if (!posts.length) { error.textContent = t("noPostsIn").replace("{m}", monthOnScreen(month - 1)).replace("{y}", year); return false; }
    const view = document.getElementById("bookView");
    view.textContent = "";
    const cover = bookEl("div", "bookCover");
    cover.appendChild(bookEl("h1", "", "Wired"));
    cover.appendChild(bookEl("h2", "", monthOnScreen(month - 1) + " " + year));
    cover.appendChild(bookEl("p", "", posts.length + (posts.length === 1 ? t("postOne") : t("postMany"))));
    view.appendChild(cover);
    const images = [];
    for (const e of posts) {
      const box = bookEl("div", "bookPost");
      box.appendChild(bookEl("div", "bookDate", timeOnScreen(e.time)));
      const text = visibleText(e.text);
      if (text) box.appendChild(bookEl("div", "bookText", text));
      const photo = safeMedia(e.photo, "image");
      if (photo) {
        const img = document.createElement("img");
        img.src = photo;
        img.alt = t("photoFromPost");
        images.push(img);
        box.appendChild(img);
      }
      const notes = [];
      if (safeMedia(e.video, "video")) notes.push(t("videoNotPrinted"));
      if (safeMedia(e.audio, "audio")) notes.push(t("musicNotPrinted"));
      if (safePdf(e.pdf)) notes.push(t("pdfNotPrinted"));
      if (notes.length) box.appendChild(bookEl("div", "bookNote", notes.join(" \u00B7 ")));
      view.appendChild(box);
    }
    // The pictures must be ready before the print dialog opens
    await Promise.all(images.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
    const done = () => {
      document.documentElement.classList.remove("printing");
      document.body.classList.remove("printing");
      view.textContent = "";
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    document.documentElement.classList.add("printing");
    document.body.classList.add("printing");
    window.print();
    return true;
  }
  function openBookDialog() {
    const wrap = document.getElementById("bookWrap");
    const month = document.getElementById("bookMonth");
    const error = document.getElementById("bookError");
    const okBtn = document.getElementById("bookOk");
    const cancelBtn = document.getElementById("bookCancel");
    const d = new Date();
    month.value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    error.textContent = "";
    wrap.hidden = false;
    const close = () => {
      wrap.hidden = true;
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", close);
    };
    const onOk = async () => {
      if (!month.value) { error.textContent = t("chooseMonth"); return; }
      if (await printMonthlyBook(month.value)) close();
    };
    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", close);
  }
  document.getElementById("bookBtn").addEventListener("click", () => {
    closeSettings();
    openBookDialog();
  });

  // Device transfer: the encrypted backup is shown as QR codes, one at a time, and the other device reads them with its camera.
  // Each code holds WIRED1|session|index|count|data, where data is a part of the base64 text of the encrypted backup.
  const TRANSFER_CHUNK = 976; // bytes of backup per code: with the header a code stays at 1000 bytes, which reads reliably
  const TEST_SPEEDS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]; // the speeds of a speed test, one full pass each
  const TRANSFER_VIDEO_SCALE = 6; // pixels per module of a QR code in the video
  const SCAN_INTERVAL_MS = 40; // the other device looks at the camera this often (about 25 times a second)
  const TRANSFER_MIN_FPS = 2; // the slowest speed of the sender, in codes per second
  const TRANSFER_MAX_FPS = 20; // the fastest speed of the sender
  const TRANSFER_START_FPS = 2; // the speed when the codes are first shown
  const TRANSFER_GIF_SCALE = 4; // pixels per module of a QR code in the GIF
  const ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>';
  const ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
  // A time in words, for example "about 2 hours 5 minutes", from a number of seconds
  function durationText(seconds) {
    const s = Math.max(0, Math.round(seconds));
    if (s < 60) return t("lessThanMinute");
    const h = Math.floor(s / 3600);
    const m = Math.round((s % 3600) / 60);
    const pick = (n, one, many) => (n === 1 ? t(one) : t(many)).replace("{n}", n);
    if (h === 0) return pick(m, "aboutMinuteOne", "aboutMinuteMany");
    const hm = m === 60 ? [h + 1, 0] : [h, m];
    return pick(hm[0], "aboutHourOne", "aboutHourMany") + (hm[1] ? " " + pick(hm[1], "minuteOne", "minuteMany") : "");
  }
  // The backup of this device, zipped and encrypted with the password, with a random session name of six characters
  async function sealBackup(password, files) {
    const zip = makeZip(files.map(([name, data]) => ({ name, data })));
    const bytes = await encryptBackup(new Uint8Array(await zip.arrayBuffer()), password);
    const session = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "0123456789abcdefghijklmnopqrstuvwxyz"[b % 36]).join("");
    return { bytes, session };
  }
  // The codes of a sealed backup, each a QR code in byte mode. A normal code starts with WIRED2|session|index|count|.
  // A speed test code starts with WIRED3|session|index|count|fps|, so the other device knows the speed of its pass.
  function buildCodes(sealed, fps) {
    const { bytes, session } = sealed;
    const count = Math.max(1, Math.ceil(bytes.length / TRANSFER_CHUNK));
    const codes = [];
    for (let i = 0; i < count; i++) {
      const text = fps === null
        ? "WIRED2|" + session + "|" + (i + 1) + "|" + count + "|"
        : "WIRED3|" + session + "|" + (i + 1) + "|" + count + "|" + fps + "|";
      const head = new TextEncoder().encode(text);
      const part = bytes.subarray(i * TRANSFER_CHUNK, (i + 1) * TRANSFER_CHUNK);
      const frame = new Uint8Array(head.length + part.length);
      frame.set(head, 0);
      frame.set(part, head.length);
      codes.push(frame);
    }
    // Every code of a set has the same size: the largest code's size is used for all of them, so the pictures match
    let largest = 0;
    for (const c of codes) largest = Math.max(largest, makeQr(c).getModuleCount());
    codes.typeNumber = (largest - 17) / 4;
    return codes;
  }
  // A time in the form "9 min 13 sec", from a number of seconds
  function clockText(seconds) {
    const s = Math.max(0, Math.round(seconds));
    const m = Math.floor(s / 60);
    const rest = s % 60;
    if (m === 0) return t("secOnly").replace("{s}", rest);
    return t("minSec").replace("{m}", m).replace("{s}", rest);
  }
  // typeNumber is the size of the code (1 to 40). 0 lets the library choose the smallest that fits.
  function makeQr(bytes, typeNumber = 0) {
    let text = "";
    for (const b of bytes) text += String.fromCharCode(b);
    const qr = qrcode(typeNumber, "L");
    qr.addData(text, "Byte");
    qr.make();
    return qr;
  }
  function codeImage(bytes, typeNumber) {
    return makeQr(bytes, typeNumber).createDataURL(6, 4);
  }
  // The pixels of one code for the GIF: 1 is a black module, 0 is white. The code is centred in a square of size pixels.
  function codePixels(qr, scale, size) {
    const n = qr.getModuleCount();
    const px = new Uint8Array(size * size);
    const start = Math.floor((size - n * scale) / 2);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!qr.isDark(r, c)) continue;
        for (let y = 0; y < scale; y++) {
          const row = (start + r * scale + y) * size + start + c * scale;
          px.fill(1, row, row + scale);
        }
      }
    }
    return px;
  }
  // The QR libraries load only when a device transfer starts, not on every page start
  let qrLibsReady = null;
  function loadQrLibs() {
    if (!qrLibsReady) {
      qrLibsReady = Promise.all(["lainQR.js", "lainQRCode.js", "lainGif.js"].map((src) => new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error("Could not load " + src));
        document.head.appendChild(s);
      }))).catch((err) => { qrLibsReady = null; throw err; });
    }
    return qrLibsReady;
  }
  // collect (optional): returns the files to send as [path, bytes] pairs. Without it, the whole backup is sent.
  // Seals the chosen files (or every file of the backup) and makes their codes. Returns null after showing why it failed.
  async function makeTransferCodes(password, pick) {
    try {
      await loadQrLibs();
      const files = pick ? await pick() : (await backupFiles()).files;
      if (files.length === 0) { await showNotice("error", t("noFilesBackup")); return null; }
      const sealed = await sealBackup(password, files);
      return { sealed, codes: buildCodes(sealed, null) };
    } catch (err) {
      await showNotice("failure", t("couldNotMakeCodes") + (err && err.message ? err.message : err));
      return null;
    }
  }

  async function openSendDevice(collect) {
    const pick = typeof collect === "function" ? collect : null;
    closeSettings();
    const choice = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), minLength: 12, tooShort: t("useAtLeast12") });
    if (!choice) return;
    const made = await makeTransferCodes(choice.password, pick);
    if (!made) return;
    const { sealed, codes } = made;
    if (codes.length > 400 && !(await showNotice("confirm", t("confirmTransfer").replace("{n}", codes.length).replace("{t}", durationText(codes.length / TRANSFER_START_FPS))))) return;
    scriptsOverlay.hidden = true; // the Files list is above the transfer screen, so it closes first
    const view = document.getElementById("transferView");
    const img = document.getElementById("transferImg");
    const count = document.getElementById("transferCount");
    const testInfo = document.getElementById("transferTestInfo");
    const play = document.getElementById("transferPlay");
    const testBtn = document.getElementById("transferTest");
    const gifBtn = document.getElementById("transferGif");
    const videoBtn = document.getElementById("transferVideo");
    const fpsInput = document.getElementById("transferFps");
    const fpsValue = document.getElementById("transferFpsValue");
    const estimate = document.getElementById("transferEstimate");
    const avgKb = codes.reduce((sum, c) => sum + c.length, 0) / codes.length / 1000; // the average size of one code in KB
    let fps = TRANSFER_START_FPS;
    let index = 0;
    let timer = null;
    let testStep = -1; // -1 when no speed test runs, otherwise the step in TEST_SPEEDS
    let current = codes; // the codes on screen: the normal set, or the set of one speed test step
    let images = new Map(); // the picture of each code, made the first time it is shown
    const frameUrl = (i) => {
      if (!images.has(i)) images.set(i, codeImage(current[i], current.typeNumber));
      return images.get(i);
    };
    const render = () => {
      count.textContent = t("frameLine").replace("{i}", index + 1).replace("{n}", current.length).replace("{kb}", (fps * avgKb).toFixed(1)).replace("{t}", clockText(current.length / fps));
      fpsValue.textContent = fps + " fps";
      estimate.textContent = t(codes.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(codes.length / fps)).replace("{n}", codes.length);
      if (testStep >= 0) testInfo.textContent = t("testStep").replace("{k}", testStep + 1).replace("{n}", TEST_SPEEDS.length).replace("{f}", fps);
    };
    const show = (i) => {
      // The end of a pass during a speed test moves on to the next speed
      if (i >= current.length && testStep >= 0) { nextStep(); return; }
      index = (i + current.length) % current.length;
      img.src = frameUrl(index);
      if (index === current.length - 1) { gifBtn.hidden = false; videoBtn.hidden = videoTypes().length === 0; } // one full pass is shown
      render();
    };
    const setPlayIcon = (on) => {
      play.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      play.setAttribute("aria-label", t(on ? "pause" : "play"));
    };
    const start = () => {
      clearInterval(timer);
      timer = setInterval(() => show(index + 1), 1000 / fps);
      setPlayIcon(true);
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
      setPlayIcon(false);
    };
    const nextStep = () => {
      testStep++;
      if (testStep >= TEST_SPEEDS.length) { endTest(true); return; }
      fps = TEST_SPEEDS[testStep];
      fpsInput.value = fps;
      current = buildCodes(sealed, fps);
      images = new Map();
      show(0);
      start();
    };
    const endTest = (done) => {
      testStep = -1;
      current = codes;
      images = new Map();
      fps = TRANSFER_START_FPS;
      fpsInput.value = fps;
      stop();
      testBtn.textContent = t("speedTest");
      show(0);
      testInfo.hidden = !done;
      testInfo.textContent = done ? t("testDone") : "";
    };
    const startTest = () => {
      testInfo.hidden = false;
      testBtn.textContent = t("stopTest");
      testStep = -1;
      nextStep();
    };
    const close = () => {
      stop();
      testStep = -1;
      view.hidden = true;
      img.removeAttribute("src");
      gifBtn.hidden = true;
      videoBtn.hidden = true;
      testInfo.hidden = true;
      testBtn.textContent = t("speedTest");
    };
    // One full pass of the normal codes as an animated GIF, at the speed chosen now
    const saveGif = async () => {
      gifBtn.disabled = true;
      gifBtn.textContent = t("preparingGif");
      try {
        await loadQrLibs();
        const size = (makeQr(codes[0], codes.typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
        const blob = await encodeGif(size, size, codes.length, Math.max(2, Math.round(100 / fps)), (i) => codePixels(makeQr(codes[i], codes.typeNumber), TRANSFER_GIF_SCALE, size));
        saveFile(blob, "wired-" + sealed.session + ".gif");
      } catch (err) {
        await showNotice("failure", t("couldNotMakeGif") + (err && err.message ? err.message : err));
      } finally {
        gifBtn.disabled = false;
        gifBtn.textContent = t("downloadGif");
      }
    };
    // The first format this browser can record: MP4 first, then WebM. Null when no video can be recorded.
  const VIDEO_TYPES = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  function videoTypes() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return [];
    return VIDEO_TYPES.filter((m) => MediaRecorder.isTypeSupported(m));
  }
  // One full pass of the normal codes as a video, recorded in real time at the speed chosen now
    const saveVideo = async () => {
      const types = videoTypes();
      if (types.length === 0) {
        await showNotice("error", t("videoUnsupported"));
        return;
      }
      videoBtn.disabled = true;
      videoBtn.textContent = t("preparingVideo");
      try {
        await loadQrLibs();
        const size = (makeQr(codes[0], codes.typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx2 = canvas.getContext("2d");
        const pixels = ctx2.createImageData(size, size);
        // Some browsers refuse a format when the recorder starts, so the next format is tried
        let recorder = null;
        let mime = null;
        for (const m of types) {
          try {
            recorder = new MediaRecorder(canvas.captureStream(fps), { mimeType: m, videoBitsPerSecond: 8000000 });
            mime = m;
            break;
          } catch { /* try the next format */ }
        }
        if (!recorder) throw new Error(t("videoUnsupported"));
        const chunks = [];
        recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
        recorder.start();
        const interval = 1000 / fps;
        const t0 = performance.now();
        for (let i = 0; i < codes.length; i++) {
          // Each code is drawn at its own time, so every code stays on screen for one frame time
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, t0 + i * interval - performance.now())));
          const px = codePixels(makeQr(codes[i], codes.typeNumber), TRANSFER_VIDEO_SCALE, size);
          const d = pixels.data;
          for (let p = 0; p < px.length; p++) {
            const v = px[p] ? 0 : 255;
            d[p * 4] = v;
            d[p * 4 + 1] = v;
            d[p * 4 + 2] = v;
            d[p * 4 + 3] = 255;
          }
          ctx2.putImageData(pixels, 0, 0);
        }
        await new Promise((resolve) => setTimeout(resolve, interval)); // the last code stays for one frame time too
        recorder.stop();
        await stopped;
        const ext = mime.startsWith("video/mp4") ? "mp4" : "webm";
        saveFile(new Blob(chunks, { type: mime.split(";")[0] }), "wired-" + sealed.session + "." + ext);
      } catch (err) {
        await showNotice("failure", t("couldNotMakeVideo") + (err && err.message ? err.message : err));
      } finally {
        videoBtn.disabled = false;
        videoBtn.textContent = t("downloadVideo");
      }
    };
    const saveFile = (blob, name) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    };
    document.getElementById("transferPrev").innerHTML = ICON_PREV;
    document.getElementById("transferNext").innerHTML = ICON_NEXT;
    document.getElementById("transferPrev").onclick = () => show(index - 1);
    document.getElementById("transferNext").onclick = () => show(index + 1);
    play.onclick = () => (timer ? stop() : start());
    testBtn.onclick = () => (testStep >= 0 ? endTest(false) : startTest());
    fpsInput.oninput = () => {
      // The speed is set by the test while it runs
      if (testStep >= 0) { fpsInput.value = fps; return; }
      fps = Number(fpsInput.value);
      render();
      if (timer) start();
    };
    gifBtn.onclick = saveGif;
    videoBtn.onclick = saveVideo;
    document.getElementById("transferClose").onclick = close;
    view.hidden = false;
    gifBtn.hidden = true;
    videoBtn.hidden = true;
    testInfo.hidden = true;
    fpsInput.min = TRANSFER_MIN_FPS;
    fpsInput.max = TRANSFER_MAX_FPS;
    fpsInput.value = TRANSFER_START_FPS;
    show(0);
    start();
  }
  // Reads the codes with the camera. When all of them are here, the backup is restored like a backup file.
  // Joins the received parts of a transfer, in index order, into one byte array
  function joinCodeParts(parts) {
    const pieces = [...parts.keys()].sort((a, b) => a - b).map((i) => parts.get(i));
    const bytes = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of pieces) { bytes.set(p, at); at += p.length; }
    return bytes;
  }
  // Reads the text header of a code: WIRED2|session|index|count| or WIRED3|session|index|count|fps|.
  // Returns null when the code is not a transfer code.
  function parseCodeHeader(frame) {
    const head = new TextDecoder().decode(frame.subarray(0, 48));
    const m2 = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(head);
    const m3 = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(head);
    const m = m2 || m3;
    if (!m) return null;
    return { header: m[0], session: m[1], index: +m[2], total: +m[3], fps: m3 ? +m[4] : null };
  }

  async function openReceiveDevice() {
    closeSettings();
    const view = document.getElementById("receiveView");
    const video = document.getElementById("receiveVideo");
    const status = document.getElementById("receiveStatus");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      await showNotice("error", t("cannotUseCamera"));
      return;
    }
    try {
      await loadQrLibs();
    } catch (err) {
      await showNotice("error", t("cannotUseCamera"));
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch {
      await showNotice("error", t("cameraAllow"));
      return;
    }
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const parts = new Map();
    let startedAt = 0;
    let session = null;
    let count = 0;
    let running = true;
    const stop = () => {
      running = false;
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
      view.hidden = true;
    };
    document.getElementById("receiveClose").onclick = stop;
    const finish = async () => {
      stop();
      let bytes;
      try {
        bytes = joinCodeParts(parts);
      } catch {
        await showNotice("error", t("codesNotRead"));
        return;
      }
      // Security (CWE-345): the camera path only restores data that starts with the encryption header. A plain ZIP
      // in a code is refused here, so nothing is imported without the password prompt. The sender always encrypts a
      // transfer. A plain backup file can still be restored from the file picker, because the user chooses that file.
      // False positive for the current code, which checks the header first.
      if (!isEncryptedBackup(bytes)) { await showNotice("error", t("transferNotEncrypted")); return; }
      await restoreBackup(new File([bytes], "transfer.enc", { type: "application/octet-stream" }));
    };
    // A code holds the header WIRED2|session|index|count| (or WIRED3 with the speed of the other device) as text, then raw bytes of the backup
    const passes = [];
    let pass = null;
    // The results of the passes that started at the first code and ended, one line per pass
    const renderPasses = () => {
      const list = document.getElementById("receivePasses");
      list.replaceChildren();
      for (const p of passes) {
        if (!p.ended || p.firstIndex !== 1) continue;
        const seconds = Math.max(0.001, (p.last - p.first) / 1000);
        const speed = p.seen.size > 1 ? (p.seen.size - 1) / seconds : 0;
        const li = document.createElement("li");
        li.textContent = t("passStats")
          .replace("{f}", p.fps ? p.fps + " fps" : t("speedNotMarked"))
          .replace("{r}", p.seen.size)
          .replace("{n}", count)
          .replace("{m}", count - p.seen.size)
          .replace("{s}", speed.toFixed(1));
        list.appendChild(li);
      }
    };
    // Counts each code of a pass once. A code with a lower index than the last one starts a new pass.
    const note = (index, fps) => {
      const now = Date.now();
      if (!pass || index < pass.lastIndex) {
        if (pass) pass.ended = true;
        pass = { fps, seen: new Set(), first: now, last: now, lastIndex: 0, firstIndex: index, ended: false };
        passes.push(pass);
        renderPasses();
      }
      if (fps !== null) pass.fps = fps;
      if (pass.seen.has(index)) return;
      pass.seen.add(index);
      pass.lastIndex = index;
      pass.last = now;
    };
    const showLive = () => {
      if (!pass || pass.ended) return;
      document.getElementById("receiveLive").textContent = t("passLive")
        .replace("{k}", passes.length)
        .replace("{r}", pass.seen.size)
        .replace("{n}", count)
        .replace("{m}", pass.lastIndex - pass.seen.size);
    };
    const handle = (raw) => {
      const frame = Uint8Array.from(raw);
      const h = parseCodeHeader(frame);
      if (!h) return;
      const { fps, index, total } = h;
      // The first set of codes read is kept; another set on screen is ignored until the view is closed and opened again
      if (session === null) {
        session = h.session;
        count = total;
      } else if (h.session !== session) {
        status.textContent = t("anotherSet");
        return;
      }
      if (total !== count || index < 1 || index > count) return;
      note(index, fps);
      showLive();
      if (parts.has(index)) return;
      parts.set(index, Uint8Array.from(frame.subarray(h.header.length)));
      if (parts.size === 1) startedAt = Date.now();
      const elapsed = (Date.now() - startedAt) / 1000;
      const eta = parts.size >= 3 && parts.size < count ? " " + t("aboutLeft").replace("{t}", durationText((count - parts.size) * elapsed / parts.size)) : "";
      status.textContent = t("receivedText").replace("{k}", parts.size).replace("{n}", count) + eta;
      // With "only measure" checked, the backup is not restored, and the view stays open
      if (parts.size === count && !document.getElementById("receiveMeasure").checked) finish();
    };
    document.getElementById("receivePasses").replaceChildren();
    document.getElementById("receiveLive").textContent = "";
    view.hidden = false;
    status.textContent = t("lookingForCodes");
    video.srcObject = stream;
    try { await video.play(); } catch { /* the preview may start when the page is touched */ }
    const scan = () => {
      if (!running) return;
      if (video.readyState >= 2 && video.videoWidth) {
        // At most 640 px wide: enough to read a code, and much less work per frame
        const k = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * k);
        canvas.height = Math.round(video.videoHeight * k);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(frame.data, frame.width, frame.height);
        if (code && code.binaryData) handle(code.binaryData);
      }
      setTimeout(scan, SCAN_INTERVAL_MS);
    };
    scan();
  }
  document.getElementById("sendDeviceBtn").addEventListener("click", () => openSendDevice());
  // The send button of a Files group: every file of the group, in one transfer

  // Settings page: the items grouped by task
  document.getElementById("settingsClose").addEventListener("click", () => { settingsView.hidden = true; syncSettingsState(); });
  // Choosing an item leaves the settings page; the item opens its own page or dialog
  settingsView.addEventListener("click", (e) => {
    // The language row stays open so the menu can be used
    if (e.target.closest(".langRow")) return;
    // The download opens in a new tab, so the settings page stays open
    if (e.target.closest("a[download]")) return;
    // A link to another page of Wired: Settings stays open, so the back button returns to it
    if (e.target.closest("a[href$='.html']")) return;
    if (e.target.closest(".scriptGroup")) { settingsView.hidden = true; syncSettingsState(); }
  });
  document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);

  // Music files have their own picker, which accepts only audio files, so the Files browser opens and not the photo or music library
  const soundBtn = document.getElementById("soundBtn");
  const soundInput = document.getElementById("soundInput");
  soundBtn.addEventListener("click", () => soundInput.click());
  soundInput.addEventListener("change", async () => {
    const file = soundInput.files && soundInput.files[0];
    soundInput.value = "";
    if (!file) return;
    if (currentPhoto || currentVideo || currentPdf || currentAudio) {
      setNotice(errorMsg, "error", t("onlyOneAttachment"));
      return;
    }
    await attachSound(file);
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    fileInput.value = "";

    // Only one attachment per post: a picture or a video
    if (currentPhoto || currentVideo || currentPdf || currentAudio) {
      setNotice(errorMsg, "error", t("onlyOneAttachment"));
      return;
    }

    if (file.type === "application/pdf") {
      if (file.size > MAX_PDF_BYTES) {
        setNotice(errorMsg, "error", t("pdfTooLarge"));
        return;
      }
      try {
        currentPdf = await fileToDataUrl(file);
        currentPdfName = file.name;
        previewPdfName.textContent = file.name;
        previewPdfBox.style.display = "block";
        errorMsg.textContent = "";
      } catch {
        setNotice(errorMsg, "failure", t("couldNotLoadPdf"));
      }
      updateState();
      return;
    }

    if (isSoundFile(file)) {
      await attachSound(file);
      return;
    }

    if (file.type.startsWith("video/")) {
      if (file.size > MAX_VIDEO_BYTES) {
        setNotice(errorMsg, "error", t("videoTooLarge"));
        return;
      }
      try {
        // The video is attached only when it is fully read. A picture that takes too long is skipped.
        const dataUrl = await fileToDataUrl(file);
        let thumb = null;
        try {
          thumb = await withTimeout(videoThumbnail(file), 5000);
        } catch {
          thumb = null;
        }
        currentVideo = dataUrl;
        currentVideoThumb = thumb;
        previewVideo.src = videoSrc(dataUrl);
        if (thumb) previewVideo.poster = thumb;
        else {
          // No picture was made on upload: the first frame is made for the preview
          previewVideo.removeAttribute("poster");
          posterFor(dataUrl).catch(() => videoPlaceholder()).then((poster) => { if (currentVideo === dataUrl) previewVideo.poster = poster; }).catch(() => { /* the player shows its own */ });
        }
        previewVideoBox.style.display = "block";
        errorMsg.textContent = "";
      } catch {
        currentVideo = null;
        currentVideoThumb = null;
        setNotice(errorMsg, "failure", t("couldNotLoadVideo"));
      }
    } else {
      try {
        currentPhoto = await shrinkPhoto(file);
        previewImage.src = currentPhoto;
        preview.style.display = "block";
        errorMsg.textContent = "";
      } catch {
        setNotice(errorMsg, "failure", t("couldNotLoadPhoto"));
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

  // Saves the text box as a new post (the post button). An edited post is saved from the editor.
  function saveText() {
    const text = messageBox.value.trim();
    if (!text && !currentPhoto && !currentVideo && !currentPdf && !currentAudio) return false;


    const entries = loadEntries();
    if (editIndex !== null && !entries[editIndex]) {
      setNotice(errorMsg, "error", t("postGone"));
      return false;
    }
    const draft = composerDraft();
    const entry = Object.assign({ time: now(), text: text, emojis: [], photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName }, audioFieldsOf(currentAudio, currentAudioMeta));
    const previousEntry = editIndex !== null ? entries[editIndex] : null;
    let replaced = null; // the earlier version of a changed post
    if (editIndex !== null && entries[editIndex]) {
      // Only a real change counts: same text, photo and video keep the old date and no "Edited" mark
      const previous = entries[editIndex];
      const changed = (previous.text || "") !== (text || "") || (previous.photo || null) !== (currentPhoto || null) || (previous.video || null) !== (currentVideo || null) || (previous.pdf || null) !== (currentPdf || null) || (previous.audio || null) !== (currentAudio || null);
      if (changed) {
        // A changed entry gets the date and time of the save and is marked as edited
        entry.edited = true;
        entries[editIndex] = entry;
        replaced = previousEntry;
      }
    } else {
      entries.push(entry);
    }
    // Only a text-only post is kept as a LainFile (pictures, videos and PDFs stay out)
    if (entries.includes(entry) && !!text && !currentPhoto && !currentVideo && !currentPdf && !currentAudio) entry.ls = lsNameNow(textEndingOf(text));
    if (!saveEntries(entries, () => { restoreDraft(draft); renderList(); })) return false;
    if (entries.includes(entry) && (entry.ls || replaced)) keepTextFile(entry, replaced);
    clearComposer();
    renderList(entries);
    return true;
  }

  // What the composer and the editor hold, so a failed save can put it back
  function composerDraft() {
    return { text: messageBox.value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
  }
  // Puts a draft back after a failed save; an edited post goes back into the editor
  function restoreDraft(d) {
    editIndex = d.editIndex;
    messageBox.value = d.text;
    currentPhoto = d.photo;
    currentVideo = d.video;
    currentVideoThumb = d.videoThumb;
    currentPdf = d.pdf;
    currentPdfName = d.pdfName;
    currentAudio = d.audio;
    currentAudioMeta = d.audioMeta;
    if (currentVideoThumb) previewVideo.poster = currentVideoThumb;
    else previewVideo.removeAttribute("poster");
    previewPdfName.textContent = currentPdfName;
    previewPdfBox.style.display = currentPdf ? "block" : "none";
    showAudioPreview(currentAudioMeta);
    if (currentVideo) {
      previewVideo.src = videoSrc(currentVideo);
      previewVideoBox.style.display = "block";
    } else {
      previewVideoBox.style.display = "none";
      previewVideo.removeAttribute("src");
    }
    if (currentPhoto) {
      previewImage.src = currentPhoto;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
      previewImage.src = "";
    }
    updateState();
    if (editIndex !== null) openEditor(d.text);
  }

  // Empties the text box and the attachments and leaves the edit mode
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
    if (editIndex !== null) return; // an edited post is saved from the editor
    saveText();
  });

  updateState();
  // The names already in use, so a new file never replaces an old one
  Promise.all([LainDB.keys("scripts"), LainDB.keys("LainArchive"), LainDB.keys("lm")]).then((lists) => {
    for (const list of lists) for (const name of list) lsNames.add(name);
  }).catch(() => { /* IndexedDB not available: the names are then checked only in this session */ });
  // Media saved as data text (before the Blob change) is saved again as a Blob, once. The rows are changed in place.
  async function moveMediaToBlobs(rows) {
    for (const row of rows) {
      if (typeof row[1] === "string" && row[1].startsWith("data:")) row[1] = dataUrlToBlob(row[1]);
      else if (!(row[1] instanceof Blob)) continue; // already sealed
      await LainDB.put(row[0], await sealedMedia(row[1])).catch(() => { /* the media is still shown this time */ });
    }
    let lm = [];
    try { lm = await LainDB.all("lm"); } catch { lm = []; }
    for (const [name, value] of lm) {
      if (!value || value.enc) continue;
      let blob = null;
      if (typeof value.data === "string" && value.data.startsWith("data:")) blob = dataUrlToBlob(value.data);
      else if (value.data instanceof Blob) blob = value.data;
      if (!blob) continue;
      await LainDB.put(name, await sealedMedia(blob, value.mime || blob.type), "lm").catch(() => { /* kept as it is */ });
    }
  }
  // The posts are shown once LainDB has loaded the media
  LainDB.ready.then(async (rows) => {
    if (rows) {
      mediaOk = true;
      await moveMediaToBlobs(rows);
      await sealTextFiles();
      for (const [key, value] of rows) {
        const blob = await openMediaRecord(value).catch(() => null);
        if (blob instanceof Blob) addMedia(key, blob);
      }
    }
    try {
      await startPosts(rows);
    } catch {
      postsBackend = "local";
    }
    renderList();
  });
