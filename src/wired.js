  // Version: SemVer for the Layer:01 stage (0.x = work in progress). Raise the patch number (0.1.1, 0.1.2 ...) on every new build.
  const APP_VERSION = "0.1.521";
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
    const viewportHeight = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    const wasAtBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
    const root = document.documentElement.style;
    if (root.getPropertyValue("--app-h") !== viewportHeight + "px") root.setProperty("--app-h", viewportHeight + "px");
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
  // Dialog fields may need bringing into view when the keyboard opens. Do not do this for
  // LainEdit: scrolling its tall .editBox into the centre moves the whole editor on iPhone.
  document.addEventListener("focusin", (event) => {
    if (/** @type {Element} */ (event.target).closest && /** @type {Element} */ (event.target).closest(".dialogBox")) {
      const target = /** @type {Element} */ (event.target);
      setTimeout(() => {
        // The field may have lost focus or the dialog may have closed during the delay.
        if (target.isConnected && target.closest(".dialogBox") && document.activeElement === target) {
          target.scrollIntoView({ block: "center" });
        }
      }, 350);
    }
  });
  // Pictures (photos, PDF previews) finish loading after the list has been scrolled. If the list was at the newest post, it stays there.
  let stickToBottom = true;
  postList.addEventListener("scroll", () => {
    stickToBottom = postList.scrollHeight - postList.scrollTop - postList.clientHeight < 40;
  }, { passive: true });
  postList.addEventListener("load", (ev) => {
    if (/** @type {Element} */ (ev.target).tagName === "IMG" && stickToBottom) postList.scrollTop = postList.scrollHeight;
  }, true);
  // Any change of the posts' height (fonts, audio, link previews, a finished picture) keeps the newest post in view, as long as the list was at the bottom
  const keepNewestInView = () => { if (stickToBottom) postList.scrollTop = postList.scrollHeight; };
  const rowsSizeWatcher = window.ResizeObserver ? new ResizeObserver(keepNewestInView) : null;
  // Coming back to the page from the browser's history restores an old scroll position: show the newest post again
  window.addEventListener("pageshow", () => { stickToBottom = true; keepNewestInView(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(keepNewestInView);
  // A video gets its size when its metadata has loaded, which can push the newest post up
  postList.addEventListener("loadedmetadata", (ev) => {
    if (/** @type {Element} */ (ev.target).tagName === "VIDEO" && stickToBottom) postList.scrollTop = postList.scrollHeight;
  }, true);
  // A tapped button in the list (Copy, full screen, Play) gets focus, and the browser then scrolls the list to the top.
  // The list keeps the place it had before the tap.
  let tapScrollKeep = null;
  postList.addEventListener("pointerdown", (ev) => {
    tapScrollKeep = /** @type {Element} */ (ev.target).closest && /** @type {Element} */ (ev.target).closest("button") ? postList.scrollTop : null;
  }, true);
  postList.addEventListener("click", (ev) => {
    if (tapScrollKeep !== null && /** @type {Element} */ (ev.target).closest && /** @type {Element} */ (ev.target).closest("button")) postList.scrollTop = tapScrollKeep;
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
  function convertLegacyEntry(entry) {
    return {
      time: entry.time,
      text: entry.text,
      emojis: entry.emojis || [],
      photo: entry.photo || null,
      video: entry.video || null,
      edited: !!entry.edited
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
  let mediaWriteError = ""; // last IndexedDB error while saving media, for a useful restore failure message
  let mediaOk = false; // true once LainDB is open; until then media is stored inline, as before
  // The type of a data URL, a Blob address or a Blob
  function mimeOf(src) {
    if (src instanceof Blob) return src.type;
    if (mediaInfo.has(src)) return mediaInfo.get(src).mime;
    const match = /^data:([^;,]+)/.exec(String(src));
    return match ? match[1] : "";
  }
  // A data URL as a Blob
  function dataUrlToBlob(dataUrl) {
    const raw = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
    return new Blob([bytes], { type: mimeOf(dataUrl) });
  }
  // Media is encrypted in LainDB with the same key as the posts. Store ciphertext as an ArrayBuffer:
  // Safari can fail while preparing Blob/File values for IndexedDB. Older Blob records remain readable.
  const MEDIA_AD = new TextEncoder().encode("media");
  async function sealedMedia(blob, mime = blob.type) {
    const key = await capsuleKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: MEDIA_AD, tagLength: 128 }, key, await blob.arrayBuffer()));
    const out = new Uint8Array(12 + cipher.length);
    out.set(iv, 0);
    out.set(cipher, 12);
    return { mime: mime, enc: 1, data: out.buffer };
  }
  // The plain Blob of a stored media record; null when the record holds no media
  async function openMediaRecord(value) {
    if (value instanceof Blob) return value;
    if (!value || !value.data) return null;
    const data = value.data;
    let bytes;
    if (data instanceof Blob) bytes = new Uint8Array(await data.arrayBuffer());
    else if (data instanceof ArrayBuffer) bytes = new Uint8Array(data);
    else if (ArrayBuffer.isView(data)) bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    else return null;
    if (!value.enc) return data instanceof Blob ? data : new Blob([bytes], { type: value.mime || "" });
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
    pendingMedia.push((async () => {
      let record;
      try {
        record = await sealedMedia(blob);
      } catch (err) {
        mediaWriteError = "encryption: " + ((err && err.name) || "Error") + (err && err.message ? " — " + err.message : "");
        console.error("Could not encrypt restored media:", err);
        return false;
      }
      try {
        await LainDB.put(key, record);
        return true;
      } catch (err) {
        mediaWriteError = "IndexedDB: " + ((err && err.name) || "Error") + (err && err.message ? " — " + err.message : "");
        console.error("Could not save media in IndexedDB:", err);
        return false;
      }
    })());
    return key;
  }
  // Waits for the media written so far. Resolves to false when one of them could not be saved.
  function flushMedia() {
    mediaWriteError = "";
    return Promise.all(pendingMedia.splice(0)).then((oks) => oks.every(Boolean));
  }
  // LainFiles of the text posts: the name is the date and time to the second, e.g. 30112026101907.ls
  const lsNames = new Set(); // every name in use (files and archive)
  function lsNameNow(ext = ".ltext") {
    const date = new Date();
    const p2 = (count) => String(count).padStart(2, "0");
    const base = p2(date.getDate()) + p2(date.getMonth() + 1) + date.getFullYear() + p2(date.getHours()) + p2(date.getMinutes()) + p2(date.getSeconds());
    let name = base + ext;
    for (let count2 = 2; lsNames.has(name); count2++) name = base + "-" + count2 + ext; // two saves in the same second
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
    for (const entry of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof entry[field] === "string" && entry[field].startsWith(VIDEO_REF)) {
          const url = mediaUrls.get(entry[field].slice(VIDEO_REF.length));
          if (url) entry[field] = url;
        }
      }
    }
    return list;
  }
  // The media of a post is kept in LainDB; the post keeps a short reference to each one. Returns the entry with references.
  function mediaRefsOf(entry) {
    let out = entry;
    for (const field of MEDIA_FIELDS) {
      const src = entry[field];
      if (typeof src !== "string" || !(src.startsWith("data:") || mediaInfo.has(src))) continue;
      out = Object.assign({}, out, { [field]: VIDEO_REF + keyForMedia(src) });
    }
    return out;
  }
  // The keys of the media that the posts refer to
  function mediaKeysIn(list) {
    const keys = new Set();
    for (const entry of list) {
      for (const field of MEDIA_FIELDS) {
        if (typeof entry[field] === "string" && entry[field].startsWith(VIDEO_REF)) keys.add(entry[field].slice(VIDEO_REF.length));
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
  let storageStuckText = ""; // set when the database never opened after the automatic reloads; shows the error name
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
    if (mediaOk) list = list.map((entry) => mediaRefsOf(entry));
    const moved = list.some((entry, index) => entry !== before[index]);
    // Posts that are still plain text (from localStorage or an older version) are saved sealed
    const plain = list.some((entry) => entry.text && !isDbSealed(entry.text) && !isSealed(entry.text));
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
    if (postsBackend === "db") return resolveMedia(postsCache.map((entry) => Object.assign({}, entry)));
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
      setNotice(errorMsg, "error", storageStuckText || t("stillLoading"));
      return false;
    }
    const stored = entries.map((entry) => (mediaOk ? mediaRefsOf(entry) : entry));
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
        // Let callers know the save failed, including a version conflict that another tab won.
        if (onFail) onFail();
        if (err.message === "conflict") {
          // Another tab saved first: show its posts instead of overwriting them
          setNotice(errorMsg, "failure", t("errConflict"));
          reloadPostsFromDb().catch(() => { /* the screen keeps the rolled back posts */ });
          return;
        }
        setNotice(errorMsg, "failure", err.message === "media" ? t("errMedia") + (mediaWriteError ? " (" + mediaWriteError + ")" : "")
          : err.message === "seal" ? t("errSeal")
          : t("errStorage"));
      });
    } else {
      // Without LainDB a time capsule cannot be encrypted, so a new capsule is refused here (see the FAQ)
      let known = null;
      try { known = readLocalPosts(); } catch { known = null; }
      const newCapsule = entries.some((entry) => entry.text && capsuleOf(entry.text) && !(known && known.some((item) => item.text === entry.text)));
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
    for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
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
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.style.cssText = "position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
      document.body.appendChild(video);
      let timer = null;
      const finish = (fn, value) => { clearTimeout(timer); video.remove(); URL.revokeObjectURL(url); fn(value); };
      // Without an answer in 8 seconds the picture is given up, so the post does not wait forever
      timer = setTimeout(() => finish(reject, new Error("timeout")), 8000);
      // Some browsers report only the length at first, so the frame is taken as soon as the length or the first data is there
      let seeking = false;
      const ready = () => {
        if (seeking) return;
        seeking = true;
        video.currentTime = 0.1;
      };
      video.onloadedmetadata = ready;
      video.onloadeddata = ready;
      video.onseeked = () => {
        try {
          const scale = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight, 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(resolve, canvas.toDataURL("image/jpeg", 0.8));
        } catch (err) {
          finish(reject, err);
        }
      };
      video.onerror = () => finish(reject, new Error("no video"));
      // Security note (CodeQL "DOM text reinterpreted as HTML"): a false positive.
      // The address is made here with URL.createObjectURL from a Blob that the app built from its own
      // stored video. No page text or HTML is written into the page, the address is a blob: address
      // for this video element only, and it is removed when the picture is taken or given up.
      video.src = url;
    });
  }
  function videoThumbnail(file) {
    return videoFrame(file);
  }
  // A blank black picture with the Wired logo in the top right corner, in the given size
  function blankPicture(wrapKey, height2) {
    return new Promise((resolve) => {
      const canvas = document.createElement("canvas");
      canvas.width = wrapKey;
      canvas.height = height2;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, wrapKey, height2);
      const logoSize = Math.round(height2 * 0.156), margin = Math.round(height2 * 0.044); // logo size and margin
      const logo = new Image();
      logo.onload = () => { ctx.drawImage(logo, wrapKey - logoSize - margin, margin, logoSize, logoSize); resolve(canvas.toDataURL("image/jpeg", 0.85)); };
      logo.onerror = () => resolve(canvas.toDataURL("image/jpeg", 0.85)); // without the logo the blank picture is still shown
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
    // lainpdf.mjs is a module that the checker cannot resolve; its exports are used as untyped
  const lib = await import(/** @type {any} */ ("./lainpdf.mjs"));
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
  function pdfPreviewFor(entry) {
    const src = safePdf(entry.pdf);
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
      const bytes = Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (char) => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      if (!window.open(url, "_blank")) setNotice(errorMsg, "failure", t("allowPopups"));
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch {
      setNotice(errorMsg, "failure", t("couldNotOpenPdf"));
    }
  }
  // Safari does not open a PDF from a data: link, so the stored data is turned into a Blob when the link is tapped
  function pdfLinkFor(entry) {
    const src = safePdf(entry.pdf);
    if (!src) return null;
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = t("openPdf") + (entry.pdfName ? ": " + entry.pdfName : "");
    link.className = "postLink";
    link.addEventListener("click", (ev) => {
      ev.preventDefault();
      openPdfData(src);
    });
    return link;
  }

  // ---- Music files (mp3 and similar): the ID3 tags give the title, artist, album, year and cover picture ----
  const AUDIO_MIME = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg" };
  const AUDIO_ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19"/></svg>';
  const AUDIO_ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  // Bytes as a data URL of the given type
  function bytesToDataUrl(bytes, mime) {
    let text = "";
    for (let key = 0; key < bytes.length; key += 0x8000) text += String.fromCharCode.apply(null, bytes.subarray(key, key + 0x8000));
    return "data:" + mime + ";base64," + btoa(text);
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
    const index = bytes.indexOf(0, 1); // the MIME type ends with a zero byte
    if (index < 0) return null;
    let position = index + 2; // after the picture type byte
    if (enc === 1 || enc === 2) {
      while (position + 1 < bytes.length && (bytes[position] !== 0 || bytes[position + 1] !== 0)) position += 2;
      position += 2;
    } else {
      while (position < bytes.length && bytes[position] !== 0) position++;
      position += 1;
    }
    const image = bytes.subarray(position);
    const mime = image[0] === 0xFF && image[1] === 0xD8 ? "image/jpeg" : image[0] === 0x89 && image[1] === 0x50 ? "image/png" : "";
    return mime ? { mime: mime, bytes: image } : null;
  }
  // Reads the ID3 tags (versions 2.3 and 2.4) at the start of a file. Missing tags are left out.
  function readId3(buf) {
    const bytes = new Uint8Array(buf);
    const tags = {};
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return tags; // "ID3"
    const major = bytes[3];
    if (major !== 3 && major !== 4) return tags;
    const syncsafe = (index) => (bytes[index] << 21) | (bytes[index + 1] << 14) | (bytes[index + 2] << 7) | bytes[index + 3];
    const plain = (index) => ((bytes[index] << 24) >>> 0) + (bytes[index + 1] << 16) + (bytes[index + 2] << 8) + bytes[index + 3];
    const sizeOf = major === 4 ? syncsafe : plain;
    const end = Math.min(bytes.length, 10 + syncsafe(6));
    let pos = 10;
    if (bytes[5] & 0x40) pos += major === 4 ? syncsafe(10) : 4 + plain(10); // extended header
    while (pos + 10 <= end && bytes[pos] !== 0) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const size = sizeOf(pos + 4);
      const flags = bytes[pos + 9];
      const packed = major === 4 ? flags & 0x0C : flags & 0xC0; // compressed or encrypted frames are skipped
      const dataStart = pos + 10;
      const data = bytes.subarray(dataStart, Math.min(end, dataStart + size));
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
      const audio = new Audio();
      const done = (seconds) => { URL.revokeObjectURL(url); resolve(seconds); };
      audio.preload = "metadata";
      audio.onloadedmetadata = () => done(isFinite(audio.duration) ? audio.duration : 0);
      audio.onerror = () => done(0);
      setTimeout(() => done(0), 5000);
      audio.src = url;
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
    if (meta.cover) /** @type {HTMLVideoElement} */ (previewAudioCover).src = meta.cover;
    else audioPlaceholder().then((url) => { if (currentAudioMeta === meta) /** @type {HTMLVideoElement} */ (previewAudioCover).src = url; });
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
      // The later bytesToDataUrl below is asynchronous, so it is awaited here; without it the value is a Promise, which LainDB cannot save
      const dataUrl = await bytesToDataUrl(new Uint8Array(buf), AUDIO_MIME[ext] || file.type || "audio/mpeg");
      const cover = tags.cover ? await scaleTo(await bytesToDataUrl(tags.cover.bytes, tags.cover.mime), 480).catch(() => null) : null;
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
  function audioCardFor(entry) {
    const src = safeMedia(entry.audio, "audio");
    if (!src) return null;
    const card = document.createElement("div");
    card.className = "audioCard";
    const cover = document.createElement("div");
    cover.className = "audioCover";
    const picture = safeMedia(entry.audioCover, "image");
    if (picture) {
      const img = document.createElement("img");
      img.alt = t("coverOf") + (entry.audioTitle || t("thisTrack"));
      img.src = picture;
      cover.appendChild(img);
    } else {
      const img = document.createElement("img");
      img.alt = t("coverOf") + (entry.audioTitle || t("thisTrack"));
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
    const artistRow = [entry.audioArtist, entry.audioAlbum, entry.audioYear].filter(Boolean).join(", ");
    [[entry.audioTitle || entry.audioName || t("music"), "audioTitle"], [artistRow, "audioArtist"], [durationText(entry.audioDuration), "audioInfo"]].forEach(([text, cls]) => {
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
    // Deleting cannot be undone, so one tap on the revealed button asks first. A swipe is easy to start by accident.
    trash.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const choice = await askDialog({ title: t("deletePost"), text: t("deleteConfirm"), message: true, cancel: true, okLabel: t("deletePost") });
      if (choice) onDelete();
    });
    card.classList.add("swipeCard");
    wrapper.appendChild(trash);
    wrapper.appendChild(card);

    let open = false, startX = 0, startY = 0, basePos = 0, moved = false, current = 0, tracking = false;
    const setPosition = (position, animiert) => {
      card.style.transition = animiert ? "transform 0.2s ease" : "none";
      card.style.transform = "translateX(" + position + "px)";
      current = position;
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
      // A tap on the post opens nothing unless the caller gives an action. Lists pass none: the pen button opens the editor.
      if (onTap) onTap();
    });
    return wrapper;
  }

  // The normalized address when it parses as an http or https address, otherwise an empty text
  function safeWebUrl(text) {
    try {
      const url = new URL(text);
      return url.protocol === "https:" ? url.href : "";
    } catch (err) {
      return "";
    }
  }
  // LainScript for posts: built from DOM nodes (never raw HTML), so typed HTML shows as plain text
  // Plain text only: (c), (r) and (tm) show as the copyright, registered and trademark signs
  function symbolsText(text) {
    return text.replace(/\((c|r|tm)\)/gi, (match, name) => ({ c: "\u00A9", r: "\u00AE", tm: "\u2122" })[name.toLowerCase()]);
  }
  function addInlineLainScript(parent, source) {
    // Security note (CWE-1333): the link label and the address are both limited in length, so a line of many "[" or
    // "[a](https://" without a closing bracket or space cannot make the scan quadratic. Longer links show as plain text.
    const pattern = /(\|\|[^|\n]+\|\||\*\*[^*\n]+\*\*|~~[^~\n]+~~|\{\{[^{}\n]+\}\}|\*[^*\s][^*\n]*\*|\[[^\]\n]{1,200}\]\(https?:\/\/[^)\s]{1,2000}\)|@[\p{L}\p{N}_]{1,32}|#[\p{L}\p{N}_]{1,32})/gu;
    let last = 0;
    let match2;
    while ((match2 = pattern.exec(source))) {
      const time = match2[0];
      // An @ inside an address such as name@host is plain text, not a mention
      if (/^[@#]/.test(time) && /[\p{L}\p{N}_.&\/]/u.test(match2.index > 0 ? source.charAt(match2.index - 1) : "")) continue;
      if (match2.index > last) parent.appendChild(document.createTextNode(symbolsText(source.slice(last, match2.index))));
      let el;
      if (time.startsWith("||")) {
        // A spoiler: hidden until it is tapped, tapped again hides it
        el = document.createElement("span");
        el.className = "spoiler";
        el.textContent = time.slice(2, -2);
        el.addEventListener("click", (ev) => {
          ev.stopPropagation(); // the post is not opened for editing
          el.classList.toggle("revealed");
        });
      }
      else if (time.startsWith("**")) { el = document.createElement("strong"); el.textContent = time.slice(2, -2); }
      else if (time.startsWith("~~")) { el = document.createElement("s"); el.textContent = time.slice(2, -2); }
      else if (time.startsWith("{{")) { el = document.createElement("code"); el.textContent = time.slice(2, -2); }
      else if (time.startsWith("[")) {
        const parts = time.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
        const safe = parts ? safeWebUrl(parts[2]) : "";
        if (safe) {
          el = document.createElement("a");
          el.href = safe; // the normalized address, only after it was parsed as https
          el.target = "_blank";
          el.rel = "noopener noreferrer";
          el.textContent = parts[1];
          el.addEventListener("click", (ev) => ev.stopPropagation()); // do not also load the post into the text box
        } else {
          // A malformed or other address is not a link: the text stays as plain text
          el = document.createElement("span");
          el.textContent = time;
        }
      }
      else if (time.startsWith("@") || time.startsWith("#")) {
        // A mention (@name) or a hashtag (#word): tapping it opens every post that uses it
        el = document.createElement("a");
        el.href = "#";
        el.className = time.startsWith("@") ? "mention" : "hashtag";
        el.textContent = time;
        el.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation(); // the post is not opened for editing
          openTagPage(time[0], time.slice(1));
        });
      }
      else { el = document.createElement("em"); el.textContent = time.slice(1, -1); }
      parent.appendChild(el);
      last = match2.index + time.length;
    }
    if (last < source.length) parent.appendChild(document.createTextNode(symbolsText(source.slice(last))));
  }

  // Time capsule: a post whose first line is [capsule YYYY-MM-DD] or [capsule YYYY-MM-DD HH:MM] stays hidden until then
  let nextCapsuleAt = 0; // when the first hidden post opens (0 when none is hidden)
  // A hidden post: its time has not come, or its text could not be read on this device
  function capsuleLocked(text) {
    const capsule = capsuleOf(text);
    return !!capsule && (Date.now() < capsule.opens.getTime() || isSealed(text));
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
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    return btoa(text);
  }
  function b64ToBytes(text) {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  }
  // A sealed text: the capsule line, a newline, the mark, then iv (12 bytes) and ciphertext in base64
  function isSealed(text) {
    const match = CAPSULE_RE.exec(text || "");
    return !!match && match[0].endsWith("\n") && text.slice(match[0].length).startsWith(SEAL_MARK);
  }
  async function sealText(text) {
    const match = CAPSULE_RE.exec(text || "");
    if (!match || !match[0].endsWith("\n") || isSealed(text)) return text;
    const head = match[0].slice(0, -1);
    const key = await capsuleKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: new TextEncoder().encode(head), tagLength: 128 }, key, new TextEncoder().encode(text.slice(match[0].length))));
    const payload = new Uint8Array(12 + cipher.length);
    payload.set(iv, 0);
    payload.set(cipher, 12);
    return head + "\n" + SEAL_MARK + bytesToB64(payload);
  }
  // Returns the readable text, or the sealed text itself when it cannot be opened on this device
  async function openText(text) {
    if (!isSealed(text)) return text;
    const match = CAPSULE_RE.exec(text);
    const head = match[0].slice(0, -1);
    try {
      const payload = b64ToBytes(text.slice(match[0].length + SEAL_MARK.length));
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
    for (const key of keys) {
      try { return await crypto.subtle.decrypt(params, key, data); } catch (entry) { err = entry; }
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
    const ext = /** @type {any} */ (cred).getClientExtensionResults();
    const first = ext.prf && ext.prf.results && ext.prf.results.first;
    if (!first) throw new Error("no-prf");
    return crypto.subtle.importKey("raw", first, "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  // A 16-byte recovery key, written as 26 letters and digits in groups of four
  function recoveryText(bytes) {
    let bits = 0, value = 0, out = "";
    for (const byte of bytes) {
      value = (value << 8) | byte; bits += 8;
      while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits > 0) out += B32[(value << (5 - bits)) & 31];
    return out.match(/.{1,4}/g).join("-");
  }
  function recoveryBytes(text) {
    const text2 = String(text).toUpperCase().replace(/[^A-Z2-7]/g, "");
    const out = [];
    let bits = 0, value = 0;
    for (const ch of text2) {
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
        if (plain.some((entry) => entry.text && (isSealed(entry.text) || isDbSealed(entry.text)))) throw new Error("cannot-read");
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
    } catch (entry2) {
      // Stays locked: the next unlock finishes the move
      waitForUnlock();
      capsuleKeyPromise = null;
      throw entry2;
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
      for (const key in attrs) node.setAttribute(key, attrs[key]);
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
    for (const id of ["lockFace", "lockRecoveryBtn", "protectStart", "protectOffStart"]) /** @type {HTMLInputElement} */ (document.getElementById(id)).disabled = busy;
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
    } catch (entry) {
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
      const bytes = await passkeyWrapKey(new Uint8Array(await keysRead("credential")));
      rawD = await unwrapRaw(bytes, await keysRead("wrapped"));
    } catch (entry) {
      lockFailed(t("unlockFailed"));
      return;
    }
    await finishUnlock(rawD);
  });
  document.getElementById("lockRecoveryBtn").addEventListener("click", async () => {
    setLockBusy(true);
    const recovery = recoveryBytes(/** @type {HTMLInputElement} */ (document.getElementById("lockRecoveryInput")).value);
    let rawD;
    try {
      if (recovery.length !== 16) throw new Error("length");
      rawD = await unwrapRaw(await recoveryWrapKey(recovery), await keysRead("recovery"));
    } catch (entry) {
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
    const recovery = recoveryBytes(text);
    if (recovery.length !== 16) return false;
    try { await unwrapRaw(await recoveryWrapKey(recovery), await keysRead("recovery")); return true; } catch { return false; }
  }
  async function askBackupChoice() {
    const mode = await keysRead("mode").catch(() => null);
    if (mode !== "on") return askDialog(BACKUP_DIALOG);
    let error = "";
    for (;;) {
      const choice = await askDialog({ title: t("backupRecoveryTitle"), text: t("backupRecoveryText"), okLabel: t("backupRecoveryOk"), cancel: true, minLength: 20, tooShort: t("wrongRecovery"), error: error });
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
      const credentialId = new Uint8Array(/** @type {any} */ (created).rawId);
      return passkeyWrapKey(credentialId).then(async (wrapKey) => {
        const rawD = crypto.getRandomValues(new Uint8Array(32));
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        return {
          credentialId: credentialId,
          rawD: rawD,
          wrappedW: await wrapRaw(wrapKey, rawD),
          wrappedR: await wrapRaw(await recoveryWrapKey(bytes), rawD),
          recovery: recoveryText(bytes)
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
      } catch (entry) {
        showLock(t("lockPending"), "unlock");
        lockFailed(t("protectFailed"));
        return;
      }
      hideLock();
      updateSettingsItems();
      await showNotice("done", t("protectDone"));
    }).catch((entry) => {
      // Before the records are written nothing has changed
      showLock(t("protectText"), "setup");
      lockFailed(t(entry && entry.message === "no-prf" ? "noPasskey" : "protectFailed"));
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
      const bytes = await passkeyWrapKey(new Uint8Array(await keysRead("credential")));
      rawD = await unwrapRaw(bytes, await keysRead("wrapped"));
    } catch (entry) {
      lockFailed(t("unlockFailed"));
      return;
    }
    try {
      // The standard key is made here and stored before the data moves; the mode says a move is under way
      await keysWrite("capsule", await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]));
      await keysWrite("mode", "pendingOff");
    } catch (entry2) {
      lockFailed(t("protectOffFailed"));
      return;
    }
    document.getElementById("lockText").textContent = t("protectWorking");
    try {
      await finishOff(rawD);
    } catch (entry3) {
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
    return Promise.all(list.map(async (entry) => (entry.text ? Object.assign({}, entry, { text: await openAny(await openText(entry.text)) }) : entry)));
  }
  async function sealPosts(list) {
    try {
      return await Promise.all(list.map(async (entry) => (entry.text ? Object.assign({}, entry, { text: capsuleOf(entry.text) ? await sealText(entry.text) : await sealAny(entry.text) }) : entry)));
    } catch {
      throw new Error("seal");
    }
  }
  // The text a post shows: without its capsule line
  function visibleText(text) {
    const capsule = capsuleOf(text);
    return capsule ? capsule.body : (text || "");
  }
  // Every saved text: a page with every post that uses @name or #word, newest first.
  function openTagPage(sign, name) {
    const key = name.toLowerCase();
    document.querySelectorAll(".codeFull").forEach((part) => part.remove()); // replaces an open page
    const posts = loadEntries().filter((entry) => entry.text && !capsuleLocked(entry.text) && tagsOf(visibleText(entry.text), sign).includes(key)).reverse();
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
    for (const entry2 of posts) {
      const item = document.createElement("div");
      item.className = "mentionPost";
      const when = document.createElement("div");
      when.className = "time";
      when.textContent = timeOnScreen(entry2.time) + (entry2.edited ? " \u00B7 " + t("editedMark") : "");
      const body = document.createElement("div");
      body.className = "text";
      renderLainScript(body, visibleText(entry2.text));
      item.append(when, body);
      page.appendChild(item);
    }
    openFullPanel(page);
  }

  // Block LainScript: one row per line. "#" to "####" heading, ">" quote (">>" nested), "-", "*" or "+" list item, "1." or "1)" numbered item,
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
    let match2;
    while ((match2 = CODE_TOKEN.exec(text)) !== null) {
      const tok = match2[0];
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
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d").drawImage(img, 0, 0);
        canvas.toBlob((byte) => (byte ? resolve(byte) : reject(new Error("no image"))), "image/png");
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
        return true;
      } catch (err) {
        if (err && err.name === "AbortError") return false; // the share sheet was closed
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  // The time of the last backup is kept in this browser only, to show a reminder. It is not part of the posts.
  // Failure to save it is harmless: the reminder then shows more often.
  function rememberBackup() {
    try { localStorage.setItem("lastBackupAt", String(Date.now())); } catch { /* reminder is optional */ }
  }
  // True when there are posts and no backup was made in the last 30 days (or none is known).
  function backupReminderDue() {
    try {
      const last = Number(localStorage.getItem("lastBackupAt"));
      return !last || Date.now() - last > 30 * 24 * 60 * 60 * 1000;
    } catch { return false; }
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
        const index = entries.findIndex((item) => item.time === entry.time && item.text === entry.text && !item.photo && !item.video && !item.pdf);
        if (index >= 0) {
          entries[index].ls = name;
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
  function postMediaFile(entry) {
    const photo = safeMedia(entry.photo, "image");
    if (photo) return { src: photo, name: "picture" + extOf(photo, ".jpg"), label: "picture" };
    const video = safeMedia(entry.video, "video");
    if (video) return { src: video, name: "video" + extOf(video, ".mp4"), label: "video" };
    const pdf = safePdf(entry.pdf);
    if (pdf) return { src: pdf, name: entry.pdfName || "document.pdf", label: "PDF" };
    const audio = safeMedia(entry.audio, "audio");
    if (audio) return { src: audio, name: entry.audioName || "music" + extOf(audio, ".mp3"), label: "music" };
    return null;
  }
  // A picture, video, PDF or music file of a post as a File, from its Blob or data URL
  function fileOfMedia(src, name) {
    const blob = mediaInfo.has(src) ? mediaInfo.get(src).blob : dataUrlToBlob(src);
    return new File([blob], name, { type: mimeOf(src) });
  }
  // The share button of a post: its text and its picture, video, PDF or music file go to the share sheet
  function sharePost(entry) {
    if (!navigator.share) {
      setNotice(errorMsg, "failure", t("sharingNotSupported"));
      return;
    }
    const data = {};
    if (entry.text) data.text = entry.text;
    const mediaFile = postMediaFile(entry);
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
  // A picture post with text saves both: the text and the picture, in one share sheet where the device offers it
  async function downloadPostWithPicture(entry, mediaFile) {
    try {
      const text = new File([entry.text], lsNameNow(), { type: "text/plain" });
      const picture = fileOfMedia(mediaFile.src, mediaFile.name);
      const files = [text, picture];
      if (navigator.canShare && navigator.canShare({ files })) {
        try {
          await navigator.share({ files, title: picture.name });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return; // the share sheet was closed
        }
      }
      await shareOrDownload(text);
      await shareOrDownload(picture);
    } catch {
      setNotice(errorMsg, "failure", t("couldNotSaveFile"));
    }
  }
  // Pin icons for the post header: outline when the post is not pinned, filled when it is
  const PIN_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3H7l3-3-1-6z"/></svg>';
  const PIN_ICON_ON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3H7l3-3-1-6z"/></svg>';
  function userPostHeader(entry, index) {
    const frag = document.createDocumentFragment();
    const photoSrc = safeMedia(entry.photo, "image");
    const videoFile = safeMedia(entry.video, "video");
    const pdfFile = safePdf(entry.pdf);
    const audioFile = safeMedia(entry.audio, "audio");
    const header = document.createElement("div");
    header.className = "userPostHeader";
    const stamp = timeOnScreen(entry.time) + (entry.edited ? " \u00B7 " + t("editedMark") : "");
    const time = document.createElement("span");
    time.className = "time";
    time.textContent = stamp;
    header.appendChild(time);
    if (entry.text || photoSrc || videoFile || pdfFile || audioFile) {
      const tools = document.createElement("span");
      tools.className = "md-codeTools";
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.setAttribute("aria-label", entry.text ? t("copyPost") : photoSrc ? t("copyPicture") : videoFile ? t("shareVideo") : audioFile ? t("shareMusic") : t("sharePdf"));
      copyBtn.innerHTML = CODE_ICON_COPY;
      // The share button: the text and the attachment of the post go to the share sheet
      // The pin button needs the post's position in the list, so it is shown only where that position is known
      let pinBtn = null;
      if (typeof index === "number") {
        pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.setAttribute("aria-label", entry.pinned ? t("unpinPost") : t("pinPost"));
        pinBtn.setAttribute("aria-pressed", entry.pinned ? "true" : "false");
        pinBtn.innerHTML = entry.pinned ? PIN_ICON_ON : PIN_ICON;
        pinBtn.addEventListener("click", () => pinEntry(index));
      }
      const shareHeaderBtn = document.createElement("button");
      shareHeaderBtn.type = "button";
      shareHeaderBtn.setAttribute("aria-label", t("sharePost"));
      shareHeaderBtn.innerHTML = CODE_ICON_SHARE;
      shareHeaderBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        sharePost(entry);
      });
      // A post with a picture, video, PDF or music file downloads that file; a text-only post downloads its LainFile
      let dlBtn = null;
      const mediaFile = postMediaFile(entry);
      if (mediaFile || entry.text) {
        dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.setAttribute("aria-label", mediaFile ? t("downloadWord") + mediaFile.label : t("downloadText"));
        dlBtn.innerHTML = CODE_ICON_DOWNLOAD;
        dlBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (mediaFile && entry.text) downloadPostWithPicture(entry, mediaFile);
          else if (mediaFile) downloadMediaFile(mediaFile.src, mediaFile.name);
          else downloadTextFile(entry);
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
          if (entry.text) {
            await navigator.clipboard.writeText(entry.text);
            flash();
          } else if (photoSrc) {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlobOf(photoSrc) })]);
            flash();
          } else if (videoFile) {
            await shareVideo(videoSrc(videoFile));
          } else if (pdfFile) {
            // The PDF goes to the share sheet (Save to Files, etc.), or is downloaded
            const blob = await (await fetch(pdfFile)).blob();
            await shareOrDownload(new File([blob], entry.pdfName || "document.pdf", { type: "application/pdf" }));
          } else if (audioFile) {
            const blob = await (await fetch(audioFile)).blob();
            await shareOrDownload(new File([blob], entry.audioName || "sound.mp3", { type: blob.type || "audio/mpeg" }));
          }
        } catch (err) {
          // A closed share sheet is not an error; anything else is reported instead of failing silently
          if (!err || err.name !== "AbortError") await showNotice("failure", t("shareFailed"));
        }
      });
      const mailHeaderBtn = mailHeaderButton(visibleText(entry.text));
      // The editor button (pen) opens the edit page, like a swipe to the right. Sealed time capsules cannot be edited, so they get no button.
      let editBtn = null;
      if (typeof index === "number" && !isSealed(entry.text)) {
        editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.setAttribute("aria-label", t("editPost"));
        editBtn.innerHTML = BLOG_ICON;
        editBtn.addEventListener("click", () => editEntry(index));
      }
      tools.append(...(pinBtn ? [pinBtn] : []), shareHeaderBtn, copyBtn, ...(dlBtn ? [dlBtn] : []), ...(mailHeaderBtn ? [mailHeaderBtn] : []), ...(editBtn ? [editBtn] : []));
      /** @type {any} */ (frag).toolsRow = tools; // added to the footer by the caller, after the text
    }
    const rule = document.createElement("div");
    rule.className = "statRule headRule";
    frag.append(header, rule);
    return frag;
  }

  // Mood tracker: a run of "day mood" lines (for example "1 H") becomes a grid of colored squares with a legend.
  // Security: the mood letter is checked against the list below, and the day against 1-31, before any value is used.
  // Only fixed text is written into the page (no raw HTML), so this is a false positive for injection.
  const MOOD_LETTERS = ["A", "W", "S", "N", "F", "D", "H"];
  function moodGrid(days) {
    const box = document.createElement("div");
    box.className = "moodBox";
    const last = Math.max.apply(null, days.map((d) => d.day));
    const byDay = new Map();
    for (const d of days) byDay.set(d.day, d.mood);
    const grid = document.createElement("div");
    grid.className = "moodGrid";
    for (let day = 1; day <= last; day++) {
      const square = document.createElement("div");
      const mood = byDay.get(day);
      square.className = "moodSq" + (mood ? " mood" + mood : "");
      square.title = mood ? day + ": " + t("mood" + mood) : String(day);
      square.dataset.mood = mood || "";
      square.dataset.day = String(day);
      grid.appendChild(square);
    }
    // Tapping a colored square shows its day and mood (tooltips do not work on iPhone)
    const info = document.createElement("div");
    info.className = "moodInfo";
    grid.addEventListener("click", (ev) => {
      const square = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest(".moodSq"));
      if (!square || !square.dataset.mood) return;
      info.textContent = "Day " + square.dataset.day + ": " + t("mood" + square.dataset.mood);
    });
    box.appendChild(grid);
    box.appendChild(info);
    return box;
  }

  // One legend for the whole text, shown once at the bottom (see renderLainScript)
  function moodLegendBox() {
    const legend = document.createElement("div");
    legend.className = "moodLegend";
    for (const letter of MOOD_LETTERS) {
      const item = document.createElement("span");
      item.className = "moodItem";
      item.dataset.mood = letter;
      item.setAttribute("role", "button");
      item.tabIndex = 0;
      const swatch = document.createElement("span");
      swatch.className = "moodSq mood" + letter;
      const label = document.createElement("span");
      label.textContent = letter + " " + t("mood" + letter);
      item.appendChild(swatch);
      item.appendChild(label);
      legend.appendChild(item);
    }
    // Tapping a mood keeps only its squares colored in this text; tapping it again shows all moods
    legend.addEventListener("click", (ev) => {
      const item = /** @type {HTMLElement} */ (ev.target).closest(".moodItem");
      if (!item || !legend.parentElement) return;
      const letter = /** @type {HTMLElement} */ (item).dataset.mood;
      const active = legend.dataset.active === letter ? "" : letter;
      legend.dataset.active = active;
      for (const entry of legend.querySelectorAll(".moodItem")) {
        const element = /** @type {HTMLElement} */ (entry);
        element.classList.toggle("moodOn", element.dataset.mood === active);
      }
      for (const square of legend.parentElement.querySelectorAll(".moodGrid .moodSq")) {
        const element = /** @type {HTMLElement} */ (square);
        element.classList.toggle("moodDim", active !== "" && element.dataset.mood !== active);
      }
    });
    return legend;
  }
  function renderLainScript(parent, source) {
    const lines = source.split("\n");
    // The line of the next "}}" after each line (-1 when there is none), found in one pass, so many "{{" lines cost little
    // Security (CWE-407): the old code searched the rest of the text for every "{{" line, which is quadratic
    // with many such lines and no "}}". Now the closing lines are found in one backward pass, so the cost is linear.
    // False positive for the current code, which no longer scans per line.
    const nextClose = new Array(lines.length);
    let closeAt = -1;
    for (let position = lines.length - 1; position >= 0; position--) {
      nextClose[position] = closeAt;
      if (lines[position].trim() === "}}") closeAt = position;
    }
    let moodShown = false;
    // Footnotes: "[^id]: text" defines a note. Indented lines after it (and blank lines between them) are more paragraphs of the note.
    // Notes are not shown where they are written; they are collected and shown at the bottom of the text.
    const noteText = new Map();
    const skipLine = new Array(lines.length).fill(false);
    for (let k = 0; k < lines.length; k++) {
      const found = /^\[\^([^\s\]]+)\]:[ \t]*(.*)$/.exec(lines[k]);
      if (!found || noteText.has(found[1])) continue;
      const paragraphs = [found[2]];
      skipLine[k] = true;
      let current = "";
      for (let q = k + 1; q < lines.length && (/^(?: {4}|\t)/.test(lines[q]) || lines[q].trim() === ""); q++) {
        skipLine[q] = true;
        if (lines[q].trim() === "") { if (current) { paragraphs.push(current); current = ""; } }
        else current = current ? current + " " + lines[q].trim() : lines[q].trim();
      }
      if (current) paragraphs.push(current);
      noteText.set(found[1], paragraphs);
    }
    // A reference "[^id]" becomes a button with the note number; numbers follow the order of the references in the text.
    const noteNumber = new Map();
    const noteOrder = [];
    const refEl = new Map();
    const noteEl = new Map();
    function appendWithNotes(target, source) {
      for (const piece of source.split(/(\[\^[^\s\]]+\])/)) {
        const ref = /^\[\^([^\s\]]+)\]$/.exec(piece);
        if (!ref || !noteText.has(ref[1])) { if (piece) addInlineLainScript(target, piece); continue; }
        const id = ref[1];
        if (!noteNumber.has(id)) { noteOrder.push(id); noteNumber.set(id, noteOrder.length); }
        const label = t("fnNote") + " " + noteNumber.get(id);
        const sup = document.createElement("sup");
        sup.className = "md-fnref";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "md-fnlink";
        button.textContent = String(noteNumber.get(id));
        button.title = label;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", () => { const el = noteEl.get(id); if (el) el.scrollIntoView({ block: "center" }); });
        sup.appendChild(button);
        if (!refEl.has(id)) refEl.set(id, sup);
        target.appendChild(sup);
      }
    }
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      if (skipLine[index]) continue;
      if (line.trim() === "{{") {
        const end = nextClose[index];
        if (end > index) {
          const block = document.createElement("pre");
          block.className = "md-code language-arm";
          const code = document.createElement("code");
          highlightCode(code, lines.slice(index + 1, end).join("\n"));
          block.appendChild(code);
          parent.appendChild(codeBox(block, code));
          index = end;
          continue;
        }
      }
      // Mood tracker: consecutive "day mood" lines such as "1 H" (days 1-31, letters A W S N F D H)
      const moodLine = /^\s*(\d{1,2})\s+([AWSNFDH])\s*$/;
      if (moodLine.test(line) && Number(moodLine.exec(line)[1]) >= 1 && Number(moodLine.exec(line)[1]) <= 31) {
        const days = [];
        let next = index;
        while (next < lines.length && moodLine.test(lines[next])) {
          const found = moodLine.exec(lines[next]);
          const day = Number(found[1]);
          if (day < 1 || day > 31) break;
          days.push({ day: day, mood: found[2] });
          next++;
        }
        parent.appendChild(moodGrid(days));
        moodShown = true;
        index = next - 1;
        continue;
      }
      // A horizontal line: three or more - or * (or _) on their own line, spaces allowed
      if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { parent.appendChild(document.createElement("hr")).className = "md-rule"; continue; }
      const row = document.createElement("div");
      row.className = "md-line";
      let rest = line;
      let match2;
      if ((match2 = /^(#{1,4})\s+(.*)$/.exec(line))) { row.classList.add("md-heading", "md-h" + match2[1].length); rest = match2[2]; }
      else if ((match2 = /^((?:>\s?)+)(.*)$/.exec(line))) {
        // One ">" per level: ">> text" is a quote inside a quote
        const level = Math.min(4, (match2[1].match(/>/g) || []).length);
        row.classList.add("md-quote", "md-quote-" + level);
        rest = match2[2];
      }
      else {
        // Leading spaces or a tab indent the line (two spaces or one tab per level, up to four levels)
        const lead = /^([ \t]*)(.*)$/.exec(line);
        const depth = Math.min(4, Math.floor(lead[1].replace(/\t/g, "  ").length / 2));
        if (depth > 0) row.classList.add("md-indent-" + depth);
        rest = lead[2];
        // Bullets: "* ", "- " or "+ " start a list item (the marker is shown as a dot)
        if ((match2 = /^[-*+]\s+(.*)$/.exec(rest))) { rest = "\u2022 " + match2[1]; row.classList.add("md-item"); }
        // Numbered items: "1. " or "1) " keep the number as it was typed (shown as "1. ")
        else if ((match2 = /^(\d{1,3})[.)]\s+(.*)$/.exec(rest))) { rest = match2[1] + ". " + match2[2]; row.classList.add("md-item"); }
      }
      appendWithNotes(row, rest);
      parent.appendChild(row);
    }
    if (moodShown) parent.appendChild(moodLegendBox());
    if (noteOrder.length) {
      // The notes at the bottom: the number, the text and an arrow that jumps back to the reference
      const section = document.createElement("div");
      section.className = "md-footnotes";
      for (let n = 0; n < noteOrder.length; n++) {
        const id = noteOrder[n];
        const item = document.createElement("div");
        item.className = "md-fnitem";
        const num = document.createElement("span");
        num.className = "md-fnnum";
        num.textContent = (n + 1) + ". ";
        const body = document.createElement("div");
        body.className = "md-fnbody";
        for (const paragraph of noteText.get(id)) { const p = document.createElement("p"); appendWithNotes(p, paragraph); body.appendChild(p); }
        const back = document.createElement("button");
        back.type = "button";
        back.className = "md-fnback";
        back.textContent = "\u21A9";
        back.title = t("fnBack");
        back.setAttribute("aria-label", t("fnBack"));
        back.addEventListener("click", () => { const el = refEl.get(id); if (el) el.scrollIntoView({ block: "center" }); });
        item.append(num, body, back);
        noteEl.set(id, item);
        section.appendChild(item);
      }
      parent.appendChild(section);
    }
  }

  const MAIL_LIMIT = 2000; // the longest mail link that the mail app reliably opens, counted with its encoding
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
    title.textContent = blog.emoji ? blog.emoji + " " + blog.title : blog.title;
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
    date.textContent = " \u00B7 " + blogDateTime(blog);
    meta.append(author, date);
    head.append(title, meta);
    if (blog.hashtags.length) {
      const tags = document.createElement("div");
      tags.className = "blogTags";
      for (const tag of blog.hashtags) {
        const link = document.createElement("a");
        link.href = "#";
        link.className = "mention";
        link.textContent = tag;
        link.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openTagPage("#", tag.slice(1));
        });
        tags.append(link);
      }
      head.append(tags);
    }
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
  // The first web address of a post as a card: the default picture (black, Wired logo, globe) and the domain under it.
  // Both open the address in a new tab. No page is fetched: the domain is read from the address.
  function linkPreviewFor(text) {
    const match = /https:\/\/[^\s<>"']+/.exec(text || "");
    if (!match) return null;
    const url = match[0].replace(/[.,;:!?)]+$/, "");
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
    // The rows are drawn again, so stop watching the old ones (they are removed from the page)
    if (rowsSizeWatcher) rowsSizeWatcher.disconnect();
    const entries = list || loadEntries();
    nextCapsuleAt = Math.min(...entries.map((entry) => { const capsule = capsuleOf(entry.text); return capsule && Date.now() < capsule.opens.getTime() ? capsule.opens.getTime() : Infinity; }));
    if (nextCapsuleAt === Infinity) nextCapsuleAt = 0;
    postList.innerHTML = "";
    if (entries.length === 0) {
      postList.innerHTML = '<div class="empty">“Present Day, Present Time!”</div>';
      return;
    }
    const rows = document.createDocumentFragment();
    // The pinned post is drawn first; the other posts keep their order
    entries.map((entry, index) => ({ e: entry, i: index })).sort((a, b) => (b.e.pinned ? 1 : 0) - (a.e.pinned ? 1 : 0)).forEach(({ e: entry, i: index }) => {
      const div = document.createElement("div");
      div.className = "entry";

      const capsule = capsuleOf(entry.text);
      if (capsule && capsuleLocked(entry.text)) {
        // A hidden post shows only its time and when it opens; its text and media stay out of sight
        const sealed = isSealed(entry.text);
        div.classList.add("locked");
        div.appendChild(userPostHeader({ time: entry.time, edited: entry.edited }));
        const note = document.createElement("div");
        note.className = "capsuleNote";
        note.textContent = sealed && Date.now() >= capsule.opens.getTime()
          ? t("capsuleLocked")
          : t("capsuleOpens") + dateTextOnScreen(capsule.opens);
        div.appendChild(note);
        rows.appendChild(makeSwipeable(div, () => deleteEntry(index), null));
        return;
      }
      const head = userPostHeader(Object.assign({}, entry, { text: visibleText(entry.text) }), index);
      div.appendChild(head);
      if (safeMedia(entry.photo, "image")) {
        const img = document.createElement("img");
        img.src = safeMedia(entry.photo, "image");
        img.alt = t("photoInPost");
        img.className = "postMedia";
        div.classList.add("hasMedia");
        div.appendChild(img);
      }
      if (safeMedia(entry.video, "video")) {
        const vid = document.createElement("video");
        vid.src = videoSrc(safeMedia(entry.video, "video"));
        vid.controls = true;
        vid.preload = "metadata"; // only the first frame and length load, so a list of videos does not download them all
        if (safeMedia(entry.videoThumb, "image")) vid.poster = safeMedia(entry.videoThumb, "image");
        else queuePoster(vid, safeMedia(entry.video, "video"));
        vid.playsInline = true;
        vid.className = "postVideo postMedia";
        div.classList.add("hasMedia");
        div.appendChild(vid);
      }

      const pdfA = pdfLinkFor(entry);
      if (pdfA) {
        div.appendChild(pdfPreviewFor(entry));
        div.appendChild(pdfA);
      }
      const audioCard = audioCardFor(entry);
      if (audioCard) div.appendChild(audioCard);
      const shown = visibleText(entry.text);
      // A post with a link and no picture or video shows the default picture of the link
      if (!safeMedia(entry.photo, "image") && !safeMedia(entry.video, "video")) {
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
        renderLainScript(text, visibleBody(shown));
        div.appendChild(text);
        const mailWarn = mailWarningFor(shown);
        if (mailWarn) div.appendChild(mailWarn);
      }

      div.appendChild(postToolsFooter(/** @type {any} */ (head).toolsRow, entry, index));
      if (entry.emojis && entry.emojis.length) {
        const em = document.createElement("div");
        em.className = "emojis";
        em.textContent = entry.emojis.join(" ");
        div.appendChild(em);
      }

      const row = makeSwipeable(div, () => deleteEntry(index), null);
      rows.appendChild(row);
      // Watch each post, so a post that grows later keeps the newest one in view
      if (rowsSizeWatcher) rowsSizeWatcher.observe(row);
    });
    postList.appendChild(rows);
    // Keep the newest entry in view, at the bottom
    postList.scrollTop = postList.scrollHeight;
    stickToBottom = true;
  }

  // A time capsule opens by itself: the list is drawn again when the first hidden post is due
  setInterval(() => { if (nextCapsuleAt && Date.now() >= nextCapsuleAt) renderList(); }, 15000);

  // The full-screen editor: the text of a post, and its photo, video, PDF and music file, can be changed and saved here
  // The date and time of the post shown in the header of the edit box, set when the post is opened
  let editStamp = "";
  // Undo for the edit text box. Each entry is the text as it was before a short burst of typing (a pause of one
  // second starts a new entry), so one tap undoes a word or a button action rather than one letter. The history
  // is kept for the open editor only, and it is reset when a post is opened.
  let undoHistory = [];
  let undoLastValue = "";
  let undoLastAt = 0;
  const UNDO_LIMIT = 100;
  function pushUndo(value) {
    undoHistory.push(value);
    if (undoHistory.length > UNDO_LIMIT) undoHistory.shift();
  }
  function updateUndoButton() {
    const undoBtn = document.getElementById("editUndo");
    if (undoBtn) /** @type {HTMLButtonElement} */ (undoBtn).disabled = undoHistory.length === 0;
  }
  function resetUndo(value) {
    undoHistory = [];
    undoLastValue = value;
    undoLastAt = 0;
    updateUndoButton();
  }
  function openEditor(text) {
    if (typeof setEditPreview === "function") setEditPreview(false);
    document.getElementById("editTime").textContent = editStamp;
    /** @type {HTMLInputElement} */ (editArea).value = text;
    resetUndo(text);
    updateEditFooter();
    editPreviews.append(previewVideoBox, preview, previewPdfBox, previewAudioBox);
    errorMsg.textContent = "";
    updateEditSave();
    editPanel.hidden = false;
    // Rebuild the package buttons each time the editor opens: a start-up build can fail or
    // finish before the stored packages are readable, and nothing else would rebuild them.
    refreshPackageButtons();
    fitEditArea();
    renderEditPreview();
  }
  // The text area grows with its text, so the whole edit page scrolls instead of the text box
  // The edit box is never taller than the screen below its top edge: a longer text scrolls inside the box.
  // Growing it to the full text made the page jump when the box was tapped, because the caret was scrolled into view.
  function fitEditArea() {
    // The box fits the screen and scrolls inside itself, so focusing it does not move the edit panel.
    // Setting the height to auto collapses the box for a moment, which made the browser move the edit panel
    // back to the top (for example when text is deleted). Keep the panel position and restore it after the resize.
    const keepScroll = editPanel.scrollTop;
    editArea.style.height = "auto";
    const room = window.innerHeight - editArea.getBoundingClientRect().top - 24;
    editArea.style.height = Math.max(160, Math.min(editArea.scrollHeight, room)) + "px";
    editPanel.scrollTop = keepScroll;
  }
  function closeEditor() {
    editPanel.hidden = true;
    closeEditMenu();
    composerEl.insertBefore(previewVideoBox, errorMsg);
    composerEl.insertBefore(preview, composerBar);
    composerEl.insertBefore(previewPdfBox, composerBar);
    composerEl.insertBefore(previewAudioBox, composerBar);
  }
  // Save is only possible when the post still has text or an attachment
  function updateEditSave() {
    const off = !/** @type {HTMLInputElement} */ (editArea).value.trim() && !currentPhoto && !currentVideo && !currentPdf && !currentAudio;
    /** @type {HTMLInputElement} */ (editSave).disabled = off;
  }
  // Footer: which header the text uses (email, blog or plain text), its size in bytes, words and lines, and the caret
  // position (Ln and Col, 1-based). Ln and Col use the caret of the text box, so they follow the cursor.
  const editFooterEl = document.getElementById("editFooter");
  function updateEditFooter() {
    const text = /** @type {HTMLInputElement} */ (editArea).value;
    const kind = mailOf(text) ? t("footerKindEmail") : blogOf(text) ? t("footerKindBlog") : t("footerKindText");
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const bytes = new TextEncoder().encode(text).length;
    const lines = text.split("\n").length;
    const caret = /** @type {HTMLInputElement} */ (editArea).selectionStart || 0;
    const before = text.slice(0, caret);
    const ln = before.split("\n").length;
    const col = caret - before.lastIndexOf("\n");
    const stats = t("footerStats").replace("{bytes}", String(bytes)).replace("{words}", String(words)).replace("{lines}", String(lines)).replace("{ln}", String(ln)).replace("{col}", String(col));
    editFooterEl.textContent = kind + " \u00B7 " + stats;
  }
  editArea.addEventListener("keyup", updateEditFooter);
  editArea.addEventListener("click", updateEditFooter);
  editArea.addEventListener("select", updateEditFooter);
  editArea.addEventListener("input", updateEditFooter);
  editArea.addEventListener("input", () => { updateEditSave(); fitEditArea(); renderEditPreview(); });
  // Undo button: records a new entry when a pause in typing ends, and restores the previous entry on tap
  editArea.addEventListener("input", () => {
    const now = Date.now();
    const value = /** @type {HTMLTextAreaElement} */ (editArea).value;
    if (now - undoLastAt > 1000 && undoLastValue !== value) pushUndo(undoLastValue);
    undoLastValue = value;
    undoLastAt = now;
    updateUndoButton();
  });
  function undoEdit() {
    if (!undoHistory.length) return;
    const previous = /** @type {string} */ (undoHistory.pop());
    /** @type {HTMLInputElement} */ (editArea).value = previous;
    undoLastValue = previous;
    undoLastAt = 0;
    updateEditFooter();
    updateEditSave();
    fitEditArea();
    renderEditPreview();
    updateUndoButton();
  }
  document.getElementById("editUndo").addEventListener("click", undoEdit);
  // The date of a blog article, with its time of day when the header has one
  function blogDateTime(blog) {
    return blog.time ? blog.date + " " + blog.time : blog.date;
  }
  // A header counts as present when it is complete, or when its first lines are already there (even if still empty)
  function headerPresent(text) {
    // A meta-data block (for example one from a package's Include LainScript) counts as a header too, so a second one is refused
    return !!(blogOf(text) || mailOf(text) || metaBodyOf(text) !== null || /^\s*[-\u2014]{2,}\s*\n\s*(author|to)\s*:/i.test(text));
  }
  // Writes a header at the very top of the text, with the text after it following an empty line
  function insertHeaderAtTop(head, cursorLabel) {
    const fmtField = /** @type {HTMLTextAreaElement} */ (editArea);
    if (headerPresent(fmtField.value)) { showNotice("explain", t("headerExists")); return; }
    const rest = fmtField.value.replace(/^\n+/, "");
    fmtField.value = head + (rest ? "\n" + rest : "");
    const at = head.indexOf(cursorLabel) + cursorLabel.length;
    fmtField.setSelectionRange(at, at);
    fmtField.dispatchEvent(new Event("input"));
    fmtField.focus();
  }
  // Insert header button: today's date and time are filled in
  // Formatting buttons under the edit box: they insert LainScript markup at the cursor or around the selected text
  const FORMAT_MARKS = {
    bold: ["**", "**"], italic: ["*", "*"], strike: ["~~", "~~"], spoiler: ["||", "||"], code: ["{{", "}}"],
    link: ["[", "](https://)"], list: ["- "], quote: ["> "]
  };
  const fmtArea = /** @type {HTMLTextAreaElement} */ (editArea);
  const editFormatBar = document.getElementById("editFormat");
  // mousedown keeps the keyboard open and the text selection in place
  editFormatBar.addEventListener("mousedown", (e) => e.preventDefault());
  editFormatBar.addEventListener("click", (e) => {
    const btn = /** @type {HTMLElement} */ (e.target).closest("[data-fmt]");
    if (!btn || !fmtArea.offsetParent) return;
    const kind = btn.getAttribute("data-fmt");
    const start = fmtArea.selectionStart;
    const end = fmtArea.selectionEnd;
    if (kind === "footnote") {
      // A new number that no reference uses yet: 1, 2, 3 ... The reference goes at the cursor, and the note itself goes at the end
      // of the text, with the placeholder selected so the user can type over it.
      const used = new Set();
      const finder = /\[\^([^\s\]]+)\]/g;
      let found;
      while ((found = finder.exec(fmtArea.value)) !== null) used.add(found[1]);
      let number = 1;
      while (used.has(String(number))) number++;
      const id = String(number);
      fmtArea.setRangeText("[^" + id + "]", start, end, "end");
      const before = fmtArea.value.replace(/\s+$/, "");
      const placeholder = t("fmtFootnotePlaceholder");
      const definition = "[^" + id + "]: " + placeholder;
      fmtArea.value = (before ? before + "\n\n" : "") + definition;
      const at = fmtArea.value.length - placeholder.length;
      fmtArea.setSelectionRange(at, fmtArea.value.length);
      fmtArea.dispatchEvent(new Event("input"));
      fmtArea.focus();
      return;
    }
    const marks = FORMAT_MARKS[kind];
    if (kind === "list" || kind === "quote") {
      // A line prefix goes at the start of the line the cursor is on
      const lineStart = fmtArea.value.lastIndexOf("\n", start - 1) + 1;
      fmtArea.setRangeText(marks[0], lineStart, lineStart, "end");
    } else {
      const picked = fmtArea.value.slice(start, end) || t("fmtPlaceholder");
      fmtArea.setRangeText(marks[0] + picked + marks[1], start, end, "end");
      const from = kind === "link" ? start + marks[0].length + picked.length + 2 : start + marks[0].length;
      const to = kind === "link" ? from + "https://".length : from + picked.length;
      fmtArea.setSelectionRange(from, to);
    }
    fmtArea.dispatchEvent(new Event("input"));
    fmtArea.focus();
  });
  // The live preview under Save: the text of the edit box shown the way the post will look (LainScript and blog header)
  const editPreview = document.getElementById("editPreview");
  // What a reader sees of a post's text. A blog or email header is shown as its card, so only its body is
  // rendered. A header block of meta data (even with empty values) is never shown. Other text is shown as it is.
  // Safe: this only chooses which text is rendered; the renderer builds nodes and never uses raw HTML.
  function visibleBody(text) {
    const blog = blogOf(text);
    if (blog) return blog.body;
    const mail = mailOf(text);
    if (mail) return mail.body;
    const meta = metaBodyOf(text);
    return meta !== null ? meta : text;
  }
  function renderEditPreview() {
    const text = /** @type {HTMLInputElement} */ (editArea).value;
    // An Openmon card in the editor shows its picture as a tall column with the whole card visible (CSS: cardPreview)
    preview.classList.toggle("cardPreview", /^\s*-{2,}\s*\n\s*card collector\s*:/i.test(text));
    const blog = blogOf(text);
    const body = document.createElement("div");
    body.className = "text";
    renderLainScript(body, visibleBody(text));
    editPreview.replaceChildren(...(blog ? [blogHeadFor(blog)] : []), body);
  }
  editSave.addEventListener("click", () => {
    // Save keeps the edit page open: the saved post is opened again, so the editor shows its saved state (time, pictures,
    // files) and a second Save updates the same post. saveText clears the composer and editIndex, so the index is kept first.
    const savedIndex = editIndex;
    const note = notificationOf(/** @type {HTMLInputElement} */ (editArea).value);
    /** @type {HTMLInputElement} */ (messageBox).value = /** @type {HTMLInputElement} */ (editArea).value;
    if (!saveText()) return;
    // A Notification whose time is now or past is shown at once; a later one shows "Saved" now and the notification at its time.
    // Wired must stay open for a later notification: it is not an operating-system notification and is not kept after a reload.
    if (note && (!note.when || note.when.getTime() <= Date.now())) showSaveToast("savedToast", note.text, 2600);
    else {
      showSaveToast();
      if (note && note.when.getTime() - Date.now() < 2147483000) {
        setTimeout(() => showSaveToast("savedToast", note.text, 2600), note.when.getTime() - Date.now());
      }
    }
    closeEditMenu();
    if (savedIndex !== null && loadEntries()[savedIndex]) editEntry(savedIndex);
    else closeEditor();
  });
  // A short line that fades out by itself after a save. No button: the user only sees that the text was saved.
  const saveToast = document.getElementById("saveToast");
  let saveToastTimer = 0;
  function showSaveToast(key = "savedToast", text = "", ms = 1400) {
    if (!saveToast) return;
    saveToast.textContent = text || t(key);
    saveToast.classList.add("show");
    clearTimeout(saveToastTimer);
    saveToastTimer = window.setTimeout(() => saveToast.classList.remove("show"), ms);
  }
  // A Notification header (the Notification package): "Notification: ..." with optional "Date:" and "Time:" lines.
  // Returns the text and the moment to show it, or null when the header has no Notification line.
  function notificationOf(text) {
    const head = /^\s*-{2,}\s*\n([\s\S]*?)\n\s*-{2,}/.exec(text || "");
    if (!head) return null;
    const fields = {};
    for (const line of head[1].split("\n")) {
      const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(line);
      if (m) fields[m[1].toLowerCase()] = m[2];
    }
    if (!fields.notification) return null;
    let when = null;
    if (fields.date) {
      const d = new Date(fields.date + "T" + (fields.time || "00:00") + ":00");
      if (!isNaN(d.getTime())) when = d;
    }
    return { text: fields.notification, when };
  }
  // The gear opens the menu; File opens its sub menu. Only Save has a function for now; the other items are disabled.
  const editGear = document.getElementById("editGear");
  const editMenu = document.getElementById("editMenu");
  function closeEditMenu() {
    editMenu.hidden = true;
    const publishMenu = document.getElementById("editPublishMenu");
    if (publishMenu) publishMenu.hidden = true;
    const publishToggle = document.getElementById("editPublishToggle");
    if (publishToggle) publishToggle.setAttribute("aria-expanded", "false");
    const modsMenu = document.getElementById("editModsMenu");
    if (modsMenu) modsMenu.hidden = true;
  }
  editGear.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (editMenu.hidden) editMenu.hidden = false;
    else closeEditMenu();
  });
  // Publish: the text in the edit box is saved as Markdown, HTML, PDF, text, Word or EPUB. Import is in the editor header. The file name comes from the file: line of
  // the blog header, or from the blog title, or is wired-article. The save uses a Blob and a download link, as the
  // other downloads of the app do, so the file goes to the share sheet or Files on iPhone.
  // EPUB is listed only while the EPUB package (mods/epub.lpm) is installed; the list is checked each time Publish opens.
  async function isPackageInstalled(name) {
    try { return !!(await LainDB.get(LPM_KEY + name, "scripts")); } catch { return false; }
  }
  const editPublishToggle = document.getElementById("editPublishToggle");
  const editPublishMenu = document.getElementById("editPublishMenu");
  editPublishToggle.addEventListener("click", async (ev) => {
    ev.stopPropagation();
    editPublishMenu.hidden = !editPublishMenu.hidden;
    editPublishToggle.setAttribute("aria-expanded", editPublishMenu.hidden ? "false" : "true");
    if (!editPublishMenu.hidden) document.getElementById("editExportEpub").hidden = !(await isPackageInstalled("epub.lpm"));
  });
  // Mods: the entry and its Install and Uninstall items are shown, but they are not available yet (disabled)
  const editModsToggle = document.getElementById("editModsToggle");
  const editModsMenu = document.getElementById("editModsMenu");
  editModsToggle.addEventListener("click", (ev) => {
    ev.stopPropagation();
    editModsMenu.hidden = !editModsMenu.hidden;
    editModsToggle.setAttribute("aria-expanded", editModsMenu.hidden ? "false" : "true");
  });
  // Lain Package Manager: the list comes from mods/index.txt next to the app. Each package is read and checked with
  // lpmOf before it is shown, and an invalid one is skipped. Installing stores the package text in LainDB under "lpm:".
  // Text is written with textContent only, so a package cannot add markup to the page.
  const lpmPanel = document.getElementById("lpmPanel");
  const lpmList = document.getElementById("lpmList");
  const LPM_KEY = "lpm:";
  const LPM_MAX_BYTES = 1048576;
  async function installedPackageNames() {
    const keys = await LainDB.keys("scripts");
    return new Set(keys.filter((k) => k.startsWith(LPM_KEY)).map((k) => k.slice(LPM_KEY.length)));
  }
  // mode "install" offers Install for packages not yet installed; mode "uninstall" offers Uninstall for installed ones
  let lpmListMode = "install";
  // Each call of loadPackageList gets a number. A call that finishes after a newer one has started stops here,
  // so two quick taps cannot add the same package cards twice to the list.
  let lpmGeneration = 0;
  const lpmSearch = /** @type {HTMLInputElement} */ (document.getElementById("lpmSearch"));
  // The package texts are read once per page load and kept in memory. Install and Uninstall then only redraw the list,
  // so they do not fetch the index and every file again. Files are read at the same time, not one after another.
  // A failed read gives an empty result, which is not kept, so a later open tries again.
  let lpmCache = null;
  async function readPackages() {
    if (lpmCache) return lpmCache;
    let names = [];
    try {
      const index = await (await fetch("mods/index.txt", { cache: "no-cache" })).text();
      names = index.split("\n").map((line) => line.trim()).filter((line) => /^[\w.\-]+\.lpm$/i.test(line));
    } catch { names = []; }
    const loaded = await Promise.all(names.map(async (name) => {
      try {
        const text = await (await fetch("mods/" + name, { cache: "no-cache" })).text();
        // The limit is in bytes: a Blob's size is its byte count (string length would count characters)
        if (new Blob([text]).size > LPM_MAX_BYTES) return null;
        const pkg = lpmOf(text);
        return pkg ? { name: name, text: text, pkg: pkg } : null;
      } catch { return null; }
    }));
    const packages = loaded.filter(Boolean);
    if (packages.length) lpmCache = packages;
    return packages;
  }
  async function loadPackageList(mode = lpmListMode) {
    lpmListMode = mode;
    const generation = ++lpmGeneration;
    lpmList.textContent = "";
    const packages = await readPackages();
    const installed = await installedPackageNames();
    if (generation !== lpmGeneration) return;
    let shown = 0;
    for (const { name, text, pkg } of packages) {
      // The uninstall page lists only the installed packages
      if (mode === "uninstall" && !installed.has(name)) continue;
      shown += 1;
      const card = document.createElement("div");
      card.className = "lpmCard";
      const title = document.createElement("h3");
      title.textContent = pkg.name;
      const meta = document.createElement("div");
      meta.className = "lpmMeta";
      meta.textContent = [pkg.developer, pkg.date, pkg.version ? "v" + pkg.version : ""].filter(Boolean).join(" \u00B7 ");
      const about = document.createElement("p");
      about.textContent = pkg.description;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lpmBtn";
      const isInstalled = installed.has(name);
      if (mode === "uninstall") {
        button.textContent = isInstalled ? t("uninstallItem") : t("lpmNotInstalled");
        button.disabled = !isInstalled;
        button.addEventListener("click", async () => {
          // A failed delete is reported; the list is still refreshed so it shows what is really stored
          try { await LainDB.del(LPM_KEY + name, "scripts"); } catch { await showNotice("failure", t("couldNotSaveFile")); }
          refreshPackageButtons();
          loadPackageList("uninstall");
        });
      } else {
        button.textContent = isInstalled ? t("lpmInstalled") : t("installItem");
        button.disabled = isInstalled;
        button.addEventListener("click", async () => {
          try { await LainDB.put(LPM_KEY + name, text, "scripts"); } catch { await showNotice("failure", t("couldNotSaveFile")); }
          refreshPackageButtons();
          loadPackageList("install");
        });
      }
      card.append(title, meta, about, button);
      lpmList.append(card);
    }
    if (generation !== lpmGeneration) return;
    if (!shown) {
      const empty = document.createElement("p");
      empty.textContent = t("lpmEmpty");
      lpmList.append(empty);
    }
    applyPackageSearch();
  }
  // Search: a package stays visible when the text (name, developer, date, description, button) contains every word typed
  function applyPackageSearch() {
    const words = lpmSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const card of lpmList.querySelectorAll(".lpmCard")) {
      const text = (card.textContent || "").toLowerCase();
      /** @type {HTMLElement} */ (card).hidden = !words.every((word) => text.includes(word));
    }
  }
  lpmSearch.addEventListener("input", applyPackageSearch);
  const lpmTitle = document.getElementById("lpmTitle");
  const LPM_TITLE = "Lain Package Manager";
  // An installed package gets its own button after the empty squares, with its icon. Tapping it opens the package.
  // Race fix: two installs in a row started two refreshes that both awaited LainDB, so each
  // removed the old buttons and appended its own, and the bar ended with doubled or missing
  // buttons. Refreshes now run one after another (queue), and each builds its buttons fully
  // before one synchronous swap, so the bar never shows a half-built state. Safe: reads only
  // LainDB and the page's own DOM. False positive if a reviewer reads it as a data race: JS is single-threaded.
  let packageRefreshQueue = Promise.resolve();
  function refreshPackageButtons() {
    packageRefreshQueue = packageRefreshQueue
      .then(buildPackageButtons, buildPackageButtons)
      .catch((err) => console.error("package buttons not built:", err));
    return packageRefreshQueue;
  }
  async function buildPackageButtons() {
    const bar = document.getElementById("editFormat");
    if (!bar) return;
    const keys = (await LainDB.keys("scripts")).filter((k) => k.startsWith(LPM_KEY));
    const fresh = [];
    for (const key of keys) {
      let pkg = null;
      try {
        // Stored texts are sealed in LainDB after start-up (sealTextFiles), so open them before parsing.
        // Reading the raw sealed value made lpmOf fail, so the button was silently left out.
        pkg = lpmOf(await openStored(await LainDB.get(key, "scripts")));
      } catch (err) {
        console.error("package button skipped:", key, err);
        continue;
      }
      if (!pkg) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "plus-btn fmtBtn lpmOpenBtn";
      btn.title = pkg.name;
      btn.setAttribute("aria-label", pkg.name);
      btn.innerHTML = Object.prototype.hasOwnProperty.call(LPM_ICONS, pkg.icon) ? LPM_ICONS[pkg.icon] : LPM_ICONS.box;
      btn.addEventListener("click", () => openPackage(pkg));
      fresh.push(btn);
    }
    // One synchronous swap: remove the old buttons and add the new ones in the same task
    document.querySelectorAll(".lpmOpenBtn").forEach((old) => old.remove());
    bar.append(...fresh);
  }
  // The package view: its header (name, developer, date, version, description), then its body as LainScript
  function openPackage(pkg) {
    lpmTitle.textContent = pkg.name;
    // The search box belongs to the package list only, so it is hidden on a package's own page
    lpmSearch.hidden = true;
    lpmList.textContent = "";
    const head = document.createElement("div");
    head.className = "lpmCard";
    const title = document.createElement("h3");
    title.textContent = pkg.name;
    const meta = document.createElement("div");
    meta.className = "lpmMeta";
    meta.textContent = [pkg.developer, pkg.date, pkg.version ? "v" + pkg.version : ""].filter(Boolean).join(" \u00B7 ");
    const about = document.createElement("p");
    about.textContent = pkg.description;
    head.append(title, meta, about);
    if (pkg.example && pkg.example.length) {
      // The example goes through renderLainScript, the same safe renderer as post text (no raw HTML)
      const exLabel = document.createElement("div");
      exLabel.className = "lpmMeta";
      exLabel.textContent = t("lpmExample") + ":";
      // The example is one LainScript text: a # header, then * bullets. It is shown twice:
      // rendered (what the reader sees in LainEdit's preview) and as the same source code, so people can
      // see how the code becomes the preview. Both go through the safe renderer and textContent, never raw HTML.
      // Day lines such as "1 H" (mood tracker) and header lines such as "Author: Lain" (blog, mail) stay plain.
      // Plain day lines form the mood grid; header lines show as they are written. Other entries become bullets.
      const plainLine = /^(\d{1,2} [AWSNFDH]|\w+: .*)$/;
      const source = ["# " + pkg.example[0]].concat(pkg.example.slice(1).map((e) => (plainLine.test(e) ? e : "* " + e))).join("\n");
      const exText = document.createElement("div");
      exText.className = "lpmExampleBox";
      renderLainScript(exText, source);
      const srcLabel = document.createElement("div");
      srcLabel.className = "lpmMeta";
      srcLabel.textContent = t("lpmSource") + ":";
      const code = document.createElement("pre");
      code.className = "md-code";
      code.textContent = source;
      head.append(exLabel, exText, srcLabel, code);
    }
    if (pkg.explain && pkg.explain.length) {
      // Each part is "Term: text". The term is shown in bold through the safe renderer, the same box style as the example.
      const explainLabel = document.createElement("div");
      explainLabel.className = "lpmMeta";
      explainLabel.textContent = t("lpmExplain") + ":";
      const explainBox = document.createElement("div");
      explainBox.className = "lpmExampleBox";
      // Each part is a bold title on its own line, the text on the next line, and an empty line before the next part
      renderLainScript(explainBox, pkg.explain.map((e) => { const m = /^([^:]+):\s*(.*)$/.exec(e); return m ? "**" + m[1] + "**\n" + m[2] : e; }).join("\n\n"));
      head.append(explainLabel, explainBox);
    }
    // Include LainScript is shown for every package, also those without an example (blog.lpm, mail.lpm)
    const inc = document.createElement("button");
    inc.type = "button";
    inc.className = "lpmBtn";
    inc.textContent = t("lpmInclude");
    // Only one header per text: when the text box already has one, the button is disabled (the function also refuses)
    if (headerPresent(/** @type {HTMLTextAreaElement} */ (editArea).value)) {
      inc.disabled = true;
      inc.title = t("headerExists");
    }
    inc.addEventListener("click", () => includePackageHeader(pkg));
    head.append(inc);
    // The body is not listed here: the description is enough. Include LainScript still uses it.
    lpmList.append(head);
    lpmPanel.hidden = false;
  }
  // Puts the package's header and body at the top of the text box as a starting example.
  // Uses insertHeaderAtTop, which refuses when the text already has a header, so nothing is overwritten.
  function includePackageHeader(pkg) {
    // A package whose body is a full header (it starts with a dash line, like blog.lpm and mail.lpm) is inserted as it is.
    // Its empty Date and Time lines get today's date and the current time. The cursor goes to its first field.
    if (pkg.body.trimStart().startsWith("----")) {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const day = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
      const clock = pad(now.getHours()) + ":" + pad(now.getMinutes());
      const head = pkg.body.trimEnd().replace(/^Date: *$/m, "Date: " + day).replace(/^Time: *$/m, "Time: " + clock) + "\n";
      const field = (head.match(/^\w+: /m) || ["Title: "])[0];
      insertHeaderAtTop(head, field);
      lpmPanel.hidden = true;
      return;
    }
    const first = pkg.example[0] || pkg.name;
    const head = ["----", "Title: " + first, "Date: ", "Emoji: ", "----"].join("\n") + "\n" + pkg.body + "\n";
    insertHeaderAtTop(head, "Title: ");
    lpmPanel.hidden = true;
  }
  document.getElementById("editInstall").addEventListener("click", (ev) => {
    ev.stopPropagation();
    closeEditMenu();
    lpmTitle.textContent = LPM_TITLE;
    lpmSearch.hidden = false;
    lpmPanel.hidden = false;
    loadPackageList("install");
  });
  document.getElementById("editUninstall").addEventListener("click", (ev) => {
    ev.stopPropagation();
    closeEditMenu();
    lpmTitle.textContent = LPM_TITLE;
    lpmSearch.hidden = false;
    lpmPanel.hidden = false;
    loadPackageList("uninstall");
  });
  refreshPackageButtons();
  document.getElementById("lpmClose").addEventListener("click", () => { lpmPanel.hidden = true; });
  // The export name is the File: line of the blog header (for example hello-lain gives hello-lain.md, .html, .pdf).
  // Without a File: line the name is wired-article. The header parser already keeps only safe characters.
  function exportBaseName(blog) {
    return blog && blog.file ? blog.file : "wired-article";
  }
  function saveExport(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 300000);
  }
  // The article as plain text, for the PDF: the blog title and the author and date, then the body
  // A line with exactly this text starts a new page in the PDF export. The HTML export leaves the line out.
  const PAGE_BREAK = "---page---";
  const PDF_PAGE_BREAK = "\f";
  // The text as lines for the PDF. A line with ---page--- becomes a page break between two parts of the text.
  function exportPlainLines(text, blog) {
    const lines = [];
    if (blog) lines.push(blog.title, blog.author + " · " + blogDateTime(blog), "");
    const parts = [[]];
    for (const row of visibleBody(text).split("\n")) {
      if (row.trim() === PAGE_BREAK) parts.push([]);
      else parts[parts.length - 1].push(row);
    }
    parts.forEach((rows, n) => {
      if (n > 0) lines.push(PDF_PAGE_BREAK);
      const body = document.createElement("div");
      renderLainScript(body, rows.join("\n"));
      // One block (paragraph, list, code box) per group of lines, with a blank line between blocks
      const blocks = body.children.length ? [...body.children] : [body];
      blocks.forEach((block, i) => {
        if (i > 0) lines.push("");
        lines.push(...block.textContent.split("\n"));
      });
    });
    return lines;
  }
  function escapeExportHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  // Wraps text lines at about 88 characters, so they fit the page width of the PDF
  function wrapPdfLines(lines, width) {
    const out = [];
    for (const line of lines) {
      if (line === PDF_PAGE_BREAK) { out.push(line); continue; } // a page break is kept as it is
      let rest = line.replace(/\s+/g, " ").trim();
      if (!rest) { out.push(""); continue; }
      while (rest.length > width) {
        let cut = rest.lastIndexOf(" ", width);
        if (cut <= 0) cut = width;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut).trim();
      }
      out.push(rest);
    }
    return out;
  }
  // A plain PDF with one font (Helvetica, WinAnsi encoding) and A4 pages; characters outside Latin-1 become "?"
  // Builds the PDF. An optional picture (JPEG bytes, pixel size) is drawn at the top of the first page, and the text starts below it.
  function buildPdf(lines, picture) {
    const scale = picture ? Math.min(495 / picture.width, 300 / picture.height) : 0;
    const drawW = picture ? Math.round(picture.width * scale) : 0;
    const drawH = picture ? Math.round(picture.height * scale) : 0;
    const firstPageLines = picture ? Math.max(1, 52 - Math.ceil((drawH + 24) / 14)) : 52;
    // Page 1 has less room when a picture is drawn; a page-break marker starts the next page
    const pages = [[]];
    let capacity = firstPageLines;
    const newPage = () => { pages.push([]); capacity = 52; };
    for (const line of lines) {
      if (line === PDF_PAGE_BREAK) { if (pages[pages.length - 1].length) newPage(); continue; }
      if (pages[pages.length - 1].length >= capacity) newPage();
      pages[pages.length - 1].push(line);
    }
    const pdfText = (line) => line.replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/[\\()]/g, "\\$&");
    const imageNumber = 4 + 2 * pages.length;
    const objects = [];
    objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    objects[2] = "<< /Type /Pages /Count " + pages.length + " /Kids [" + pages.map((_, i) => (4 + 2 * i) + " 0 R").join(" ") + "] >>";
    objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
    pages.forEach((page, i) => {
      const hasPicture = picture && i === 0;
      const imageDraw = hasPicture ? "q " + drawW + " 0 0 " + drawH + " 50 " + (792 - drawH) + " cm /Im1 Do Q\n" : "";
      const top = hasPicture ? 792 - drawH - 24 : 792;
      const stream = imageDraw + "BT /F1 11 Tf 14 TL 50 " + top + " Td\n" + page.map((l) => "(" + pdfText(l) + ") Tj T*").join("\n") + "\nET";
      const xobject = hasPicture ? " /XObject << /Im1 " + imageNumber + " 0 R >>" : "";
      objects[4 + 2 * i] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >>" + xobject + " >> /Contents " + (5 + 2 * i) + " 0 R >>";
      objects[5 + 2 * i] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
    });
    if (picture) {
      objects[imageNumber] = { dict: "<< /Type /XObject /Subtype /Image /Width " + picture.width + " /Height " + picture.height
        + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + picture.bytes.length + " >>", bytes: picture.bytes };
    }
    const latin1 = (text) => Uint8Array.from(text, (ch) => ch.charCodeAt(0) & 255);
    const chunks = [];
    let length = 0;
    const push = (bytes) => { chunks.push(bytes); length += bytes.length; };
    push(latin1("%PDF-1.4\n"));
    const offsets = [];
    for (let i = 1; i < objects.length; i++) {
      offsets[i] = length;
      const object = objects[i];
      if (typeof object === "string") {
        push(latin1(i + " 0 obj\n" + object + "\nendobj\n"));
      } else {
        push(latin1(i + " 0 obj\n" + object.dict + "\nstream\n"));
        push(object.bytes);
        push(latin1("\nendstream\nendobj\n"));
      }
    }
    const xref = length;
    let table = "xref\n0 " + objects.length + "\n0000000000 65535 f \n";
    for (let i = 1; i < objects.length; i++) table += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    table += "trailer\n<< /Size " + objects.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    push(latin1(table));
    const out = new Uint8Array(length);
    let at = 0;
    for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
    return out;
  }
  // The picture of the edited post as JPEG bytes for the PDF. It is drawn on a white canvas, so any picture type works.
  async function pictureForPdf(src) {
    const data = await mediaDataUrl(src, "image/");
    if (!data) return null;
    const img = new Image();
    const loaded = await new Promise((resolve) => { img.onload = () => resolve(true); img.onerror = () => resolve(false); img.src = data; });
    if (!loaded || !img.naturalWidth || !img.naturalHeight) return null;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const jpeg = canvas.toDataURL("image/jpeg", 0.9);
    const bytes = Uint8Array.from(atob(jpeg.slice(jpeg.indexOf(",") + 1)), (ch) => ch.charCodeAt(0));
    return { bytes: bytes, width: canvas.width, height: canvas.height };
  }
  // The credit line at the end of an export, the same text in every export
  function exportCredit(blog) {
    const author = blog && blog.author ? blog.author.replace(/^@/, "") : "";
    return "Exported by Wired \u00A9 " + new Date().getFullYear() + (author ? " by @" + author : "");
  }
  // A picture, video, sound file or PDF of the edited post as a data: string, so it can be written into an HTML file.
  // A Blob is read with FileReader, and an inline data: value is used as it is. The type must match, otherwise the item is left out.
  async function mediaDataUrl(src, mimePrefix) {
    if (typeof src !== "string" || !src) return "";
    const info = mediaInfo.get(src);
    if (!info) return src.startsWith("data:" + mimePrefix) ? src : "";
    if (!info.blob || !String(info.mime).startsWith(mimePrefix)) return "";
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).startsWith("data:" + mimePrefix) ? String(reader.result) : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(info.blob);
    });
  }
  // Exports larger than this (in bytes of media) are saved as a ZIP: index.html plus the media as separate files
  const BUNDLE_LIMIT = 4 * 1024 * 1024;
  const MEDIA_EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "video/mp4": "mp4",
    "video/quicktime": "mov", "video/webm": "webm", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/wav": "wav",
    "audio/ogg": "ogg", "application/pdf": "pdf" };
  function dataUrlBytes(url) {
    const raw = atob(url.slice(url.indexOf(",") + 1));
    const bytes = new Uint8Array(raw.length);
    for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
    return bytes;
  }
  // A ZIP file without compression ("stored" entries), with CRC-32 checksums, as the ZIP format describes it
  function buildZip(entries) {
    const crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
    const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const crc = crc32(entry.bytes);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true); local.setUint16(10, 0, true); local.setUint16(12, 0x21, true);
      local.setUint32(14, crc, true); local.setUint32(18, entry.bytes.length, true); local.setUint32(22, entry.bytes.length, true);
      local.setUint16(26, name.length, true); local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, entry.bytes);
      const head = new DataView(new ArrayBuffer(46));
      head.setUint32(0, 0x02014b50, true); head.setUint16(4, 20, true); head.setUint16(6, 20, true); head.setUint16(8, 0x0800, true);
      head.setUint16(10, 0, true); head.setUint16(12, 0, true); head.setUint16(14, 0x21, true);
      head.setUint32(16, crc, true); head.setUint32(20, entry.bytes.length, true); head.setUint32(24, entry.bytes.length, true);
      head.setUint16(28, name.length, true); head.setUint32(42, offset, true);
      central.push(new Uint8Array(head.buffer), name);
      offset += 30 + name.length + entry.bytes.length;
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of all) { out.set(part, at); at += part.length; }
    return out;
  }
  // Text, Word and EPUB exports. They use the same text lines as the PDF (exportPlainLines); "\f" is a page break.
  // A .docx is a ZIP of XML parts and an .epub is a ZIP whose first entry is "mimetype" (stored, not compressed).
  // Both are written with buildZip, which stores every entry, so no library is needed. The picture is a JPEG.
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const DOCX_PICTURE_MAX = 5486400; // 6 inches in EMU (914400 per inch); a picture is never wider than that
  function docxParagraph(line) {
    if (line === PDF_PAGE_BREAK) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    return '<w:p><w:r><w:t xml:space="preserve">' + escapeExportHtml(line) + '</w:t></w:r></w:p>';
  }
  // The picture as an inline drawing, scaled down to the page width if it is wider
  function docxPicture(picture) {
    const width = picture.width * 9525, height = picture.height * 9525; // pixels to EMU
    const scale = Math.min(1, DOCX_PICTURE_MAX / width);
    const cx = Math.round(width * scale), cy = Math.round(height * scale);
    return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>'
      + '<wp:docPr id="1" name="Picture 1"/><wp:cNvGraphicFramePr/>'
      + '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
      + '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="image1.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>'
      + '<pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
      + '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
      + '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  function buildDocx(lines, picture) {
    const body = (picture ? docxPicture(picture) : "") + lines.map(docxParagraph).join("");
    const docXml = XML_HEAD + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
      + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
      + ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + body
      + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const types = XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + (picture ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '')
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    const rootRels = XML_HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    const docRels = XML_HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.jpeg"/></Relationships>';
    const enc = (text) => new TextEncoder().encode(text);
    const entries = [{ name: "[Content_Types].xml", bytes: enc(types) }, { name: "_rels/.rels", bytes: enc(rootRels) }, { name: "word/document.xml", bytes: enc(docXml) }];
    if (picture) entries.push({ name: "word/_rels/document.xml.rels", bytes: enc(docRels) }, { name: "word/media/image1.jpeg", bytes: picture.bytes });
    return buildZip(entries);
  }
  function buildEpub(lines, picture, blog, base) {
    const epub = blog && blog.epub ? blog.epub : {};
    const lang = epub.language || (document.documentElement.lang || "en").replace(/[^A-Za-z-]/g, "") || "en";
    const title = escapeExportHtml(blog ? blog.title : base);
    const author = blog && blog.author ? escapeExportHtml(blog.author.replace(/^@/, "")) : "";
    const paragraphs = lines.map((line) => (line === PDF_PAGE_BREAK ? '<div class="pagebreak"></div>' : line.trim() ? "<p>" + escapeExportHtml(line) + "</p>" : "")).join("\n");
    const image = picture ? '<p><img src="image.jpeg" alt=""/></p>\n' : "";
    const chapter = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>' + title
      + '</title><style>body{writing-mode:horizontal-tb;font-family:serif;line-height:1.5}img{max-width:100%;height:auto}.pagebreak{page-break-before:always}</style></head>\n<body>\n' + image + paragraphs + '\n</body>\n</html>\n';
    const nav = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>' + title
      + '</title></head>\n<body><nav epub:type="toc" id="toc"><ol><li><a href="copyright.xhtml">Copyright</a></li><li><a href="text.xhtml">' + title + '</a></li></ol></nav></body>\n</html>\n';
    // The identifier is the ISBN when the header has one; otherwise a UUID is made for this file
    const id = epub.isbn ? "urn:isbn:" + epub.isbn : "urn:uuid:" + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(16) + "-" + Math.random().toString(16).slice(2));
    const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    // A comment in the package file: readers do not show it, it is the copyright mark of the file.
    // Comments cannot contain "--", so the text has none.
    const mark = "<!-- Epub created with Wired " + APP_VERSION + " (c) by Robert J. Tomsons, " + new Date().getFullYear() + " -->\n";
    // Apple Books needs an NCX table of contents next to the navigation document. Its uid is the same as the identifier.
    // Visible copyright page for the author. It shows the Rights field, or the standard line with the year and the author name.
    // The invisible copyright mark below is for the Wired export and is not shown to readers.
    const rawAuthor = blog && blog.author ? blog.author.replace(/^@/, "") : "";
    const rightsText = epub.rights || ("Copyright \u00A9 " + new Date().getFullYear() + (rawAuthor ? " " + rawAuthor : "") + ". All rights reserved.");
    const copyrightPage = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>Copyright</title>'
      + '<style>body{writing-mode:horizontal-tb;font-family:serif;line-height:1.5}</style></head>\n<body>\n<section epub:type="copyright-page"><p>' + escapeExportHtml(rightsText) + '</p></section>\n</body>\n</html>\n';
    const ncx = XML_HEAD + '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + escapeExportHtml(id) + '"/></head>'
      + '<docTitle><text>' + title + '</text></docTitle><navMap><navPoint id="np0" playOrder="1"><navLabel><text>Copyright</text></navLabel><content src="copyright.xhtml"/></navPoint><navPoint id="np1" playOrder="2"><navLabel><text>' + title + '</text></navLabel><content src="text.xhtml"/></navPoint></navMap></ncx>\n';
    const opf = XML_HEAD + mark + '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="' + lang + '">\n'
      + '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">' + id + '</dc:identifier><dc:title id="maintitle">' + title + '</dc:title>'
      + (epub.subtitle ? '<dc:title id="subtitle">' + escapeExportHtml(epub.subtitle) + '</dc:title><meta refines="#subtitle" property="title-type">subtitle</meta>' : '')
      + '<dc:language>' + lang + '</dc:language>' + (author ? '<dc:creator>' + author + '</dc:creator>' : '')
      + (epub.publisher ? '<dc:publisher>' + escapeExportHtml(epub.publisher) + '</dc:publisher>' : '')
      + (epub.description ? '<dc:description>' + escapeExportHtml(epub.description) + '</dc:description>' : '')
      + [epub.category].concat(epub.keywords || []).filter(Boolean).map((s) => '<dc:subject>' + escapeExportHtml(s) + '</dc:subject>').join('')
      + (epub.rights ? '<dc:rights>' + escapeExportHtml(epub.rights) + '</dc:rights>' : '')
      + (epub.originalDate ? '<dc:date>' + escapeExportHtml(epub.originalDate) + '</dc:date>' : '')
      + '<meta property="dcterms:modified">' + modified + '</meta></metadata>\n<manifest>'
      + '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
      + '<item id="copyright" href="copyright.xhtml" media-type="application/xhtml+xml"/>'
      + '<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>'
      + '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>'
      + (picture ? '<item id="image" href="image.jpeg" media-type="image/jpeg" properties="cover-image"/>' : '')
      + '</manifest>\n<spine toc="ncx"><itemref idref="copyright"/><itemref idref="text"/></spine>\n</package>\n';
    const container = XML_HEAD + '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>'
      + '<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';
    const enc = (text) => new TextEncoder().encode(text);
    // "mimetype" comes first and is stored without compression, as the EPUB format requires
    const entries = [{ name: "mimetype", bytes: enc("application/epub+zip") }, { name: "META-INF/container.xml", bytes: enc(container) },
      { name: "OEBPS/content.opf", bytes: enc(opf) }, { name: "OEBPS/nav.xhtml", bytes: enc(nav) }, { name: "OEBPS/toc.ncx", bytes: enc(ncx) }, { name: "OEBPS/copyright.xhtml", bytes: enc(copyrightPage) }, { name: "OEBPS/text.xhtml", bytes: enc(chapter) }];
    if (picture) entries.push({ name: "OEBPS/image.jpeg", bytes: picture.bytes });
    return buildZip(entries);
  }
  // EPUB needs the epub.lpm header. EPUB 3.3 needs a language; Apple Books and Amazon KDP need the fields of the store
  // chosen in Store. Returns the text of the first problem, or "" when the EPUB can be made.
  function epubProblem(blog) {
    if (!blog || !blog.epub) return t("epubNeedsHeader");
    const e = blog.epub;
    const missing = [];
    if (!e.store) missing.push("Store");
    if (!e.language) missing.push("Language");
    if (e.store === "apple" || e.store === "both") {
      if (e.description.length < 50) missing.push("Description (50+ characters)");
      if (!e.category) missing.push("Category");
      if (!e.publisher) missing.push("Publisher");
      if (!e.originalDate) missing.push("Originaldate");
    }
    if (e.store === "amazon" || e.store === "both") {
      if (!e.description) missing.push("Description");
      if (!e.category) missing.push("Category");
    }
    const unique = [...new Set(missing)];
    return unique.length ? t("epubMissingFields") + " " + unique.join(", ") : "";
  }
  async function exportArticle(kind) {
    const text = /** @type {HTMLInputElement} */ (editArea).value;
    const blog = blogOf(text);
    const base = exportBaseName(blog);
    if (kind === "md") {
      saveExport(new Blob([text], { type: "text/markdown;charset=utf-8" }), base + ".md");
    } else if (kind === "html") {
      const body = document.createElement("div");
      // The page-break line is not shown in the HTML file
      renderLainScript(body, visibleBody(text).split("\n").filter((row) => row.trim() !== PAGE_BREAK).join("\n"));
      // The export is only the article: buttons, copy and back controls, code colouring and app attributes are removed
      body.querySelectorAll(".md-fnref button").forEach((b) => b.replaceWith(document.createTextNode(b.textContent || "")));
      body.querySelectorAll("button, input, textarea, select, svg, script, style, iframe, .md-codeHead").forEach((el) => el.remove());
      body.querySelectorAll("code span").forEach((el) => el.replaceWith(...Array.from(el.childNodes)));
      body.querySelectorAll("[title], [aria-label], [tabindex], [role], [data-i18n-attr]").forEach((el) => {
        el.removeAttribute("title"); el.removeAttribute("aria-label"); el.removeAttribute("tabindex");
        el.removeAttribute("role"); el.removeAttribute("data-i18n-attr");
      });
      const head = blog
        ? "<header><h1>" + escapeExportHtml(blog.title) + "</h1><p>" + escapeExportHtml(blog.author + " · " + blogDateTime(blog)) + "</p></header>"
        : "";
      // The export carries only its own small stylesheet. The app's stylesheet is not used: it fixes the page to one screen and
      // styles buttons and layout that a page with only the article does not need.
      const ARTICLE_CSS = "body{font:17px/1.5 -apple-system,system-ui,sans-serif;max-width:680px;margin:0 auto;padding:24px 16px;color:#111;background:#fff}" + "h1{font-size:28px;margin:0 0 4px}header p{color:#666;margin:0 0 24px}a{color:#f29650}" + "figure{margin:0 0 20px}figure img{max-width:100%;height:auto;border-radius:14px}" + ".md-line{margin:0 0 .6em;overflow-wrap:anywhere}.md-heading{font-weight:700;margin:.9em 0 .4em}" + ".md-h1{font-size:1.6em}.md-h2{font-size:1.35em}.md-h3,.md-h4{font-size:1.1em}" + ".md-quote{border-left:3px solid #f29650;padding-left:12px;color:#555}" + ".md-code,pre{background:#f2f2f2;border-radius:8px;padding:10px;white-space:pre-wrap;overflow-wrap:anywhere}" + ".md-rule{border:0;border-top:1px solid #ddd;margin:1em 0}sup{font-size:.75em}" + ".md-footnotes{margin-top:24px;padding-top:10px;border-top:1px solid #ddd;font-size:.9em}" + ".md-fnitem{display:flex;gap:6px;margin:6px 0}.md-fnbody{flex:1;min-width:0}.md-fnbody p{margin:0 0 6px}" + "footer{margin-top:32px;color:#666;font-size:.85em}" + "@media (prefers-color-scheme:dark){body{background:#111;color:#eee}header p,footer,.md-quote{color:#aaa}.md-code,pre{background:#222}.md-footnotes,.md-rule{border-color:#333}}";
      // The picture of the post, if any, sits above the text, as in the editor
      // Pictures, videos, sound and PDF files of the post sit above the text, as in the editor
      const picture = await mediaDataUrl(currentPhoto, "image/");
      const video = await mediaDataUrl(currentVideo, "video/");
      const sound = await mediaDataUrl(currentAudio, "audio/");
      const pdf = await mediaDataUrl(currentPdf, "application/pdf");
      // Large exports keep the media as separate files in a ZIP, so the HTML text stays small
      const mediaSize = [picture, video, sound, pdf].reduce((sum, url) => sum + url.length * 0.75, 0);
      const bundle = mediaSize > BUNDLE_LIMIT;
      const files = [];
      const srcFor = (kind, url) => {
        if (!url || !bundle) return url;
        const mime = /^data:([^;,]+)/.exec(url)?.[1] || "";
        const name = "media/" + kind + "." + (MEDIA_EXTENSIONS[mime] || "bin");
        files.push({ name: name, bytes: dataUrlBytes(url) });
        return name;
      };
      const pictureSrc = srcFor("picture", picture);
      const videoSrc = srcFor("video", video);
      const soundSrc = srcFor("sound", sound);
      const pdfSrc = srcFor("document", pdf);
      const figure = (picture ? "<figure><img src=\"" + escapeExportHtml(pictureSrc) + "\" alt=\"" + escapeExportHtml(blog && blog.alt ? blog.alt : "") + "\"></figure>\n" : "")
        + (video ? "<figure><video controls playsinline src=\"" + escapeExportHtml(videoSrc) + "\"></video></figure>\n" : "")
        + (sound ? "<p><audio controls src=\"" + escapeExportHtml(soundSrc) + "\"></audio></p>\n" : "")
        + (pdf ? "<p><a href=\"" + escapeExportHtml(pdfSrc) + "\" download=\"" + escapeExportHtml(currentPdfName || "document.pdf") + "\">"
          + escapeExportHtml(currentPdfName || "PDF") + "</a></p>\n" : "");
      const author = blog && blog.author ? blog.author.replace(/^@/, "") : "";
      const footer = "<footer>Exported by <a href=\"https://77kv54nnyd-boop.github.io/wired/wired.html\">Wired</a> \u00A9 "
        + new Date().getFullYear() + (author ? " by @" + escapeExportHtml(author) : "") + "</footer>";
      const page = "<!doctype html>\n<html lang=\"" + escapeExportHtml(document.documentElement.lang || "en") + "\">\n<head>\n<meta charset=\"utf-8\">\n"
        + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>" + escapeExportHtml(blog ? blog.title : base) + "</title>\n"
        + "<style>" + ARTICLE_CSS + "</style>\n</head>\n<body>\n"
        + head + figure + body.innerHTML + "\n" + footer + "\n</body>\n</html>\n";
      if (bundle) {
        const zip = buildZip([{ name: "index.html", bytes: new TextEncoder().encode(page) }, ...files]);
        saveExport(new Blob([zip], { type: "application/zip" }), base + ".zip");
      } else {
        saveExport(new Blob([page], { type: "text/html;charset=utf-8" }), base + ".html");
      }
    } else if (kind === "pdf") {
      const lines = wrapPdfLines(exportPlainLines(text, blog), 88);
      lines.push("", exportCredit(blog));
      const picture = await pictureForPdf(currentPhoto);
      saveExport(new Blob([buildPdf(lines, picture)], { type: "application/pdf" }), base + ".pdf");
    } else if (kind === "txt" || kind === "docx" || kind === "epub") {
      if (kind === "epub") {
        const problem = epubProblem(blog);
        if (problem) { await showNotice("error", problem); return; }
      }
      const lines = exportPlainLines(text, blog);
      lines.push("", exportCredit(blog));
      if (kind === "txt") {
        saveExport(new Blob([lines.map((line) => (line === PDF_PAGE_BREAK ? "" : line)).join("\n")], { type: "text/plain;charset=utf-8" }), base + ".txt");
      } else {
        const picture = await pictureForPdf(currentPhoto);
        if (kind === "docx") saveExport(new Blob([buildDocx(lines, picture)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), base + ".docx");
        else {
          saveExport(new Blob([buildEpub(lines, picture, blog, base)], { type: "application/epub+zip" }), base + ".epub");
          // Apple Books needs a cover of at least 1400 pixels on its shorter side. The file is still written; the note tells the author.
          if (picture && Math.min(picture.width, picture.height) < 1400) await showNotice("explain", t("epubCoverSmall"));
        }
      }
    }
    closeEditMenu();
  }
  // Import: a Markdown file (.md) is read into the edit box. The picker only offers .md files, and the file name and
  // the size (1 MB) are checked again here, because a picker can be bypassed. A file with NUL bytes is not text and is refused.
  // If the editor already has text, the user confirms before it is replaced. The file is read with File.text().
  // Word (.docx) and EPUB import. Both are ZIP files, read with readZip with a 20 MB limit. Only the text is taken, and the
  // pictures are not imported. Page breaks become the ---page--- line. DOMParser builds an inert document, so no script in
  // the file runs and no image is loaded. A file that is damaged or has no text part throws, and the caller reports it.
  const IMPORT_EXPANDED = 20 * 1024 * 1024;
  async function docxToLainText(file) {
    const files = await readZip(new Uint8Array(await file.arrayBuffer()), IMPORT_EXPANDED);
    const xml = files.get("word/document.xml");
    if (!xml) throw new Error("no document part");
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(xml), "application/xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("bad xml");
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const lines = [];
    for (const para of Array.from(doc.getElementsByTagNameNS(W, "p"))) {
      let line = "";
      let pageBreak = false;
      for (const node of Array.from(para.getElementsByTagNameNS(W, "*"))) {
        if (node.localName === "t") line += node.textContent;
        else if (node.localName === "tab") line += "\t";
        else if (node.localName === "br" && node.getAttributeNS(W, "type") === "page") pageBreak = true;
      }
      if (pageBreak) lines.push(PAGE_BREAK);
      lines.push(line.replace(/\s+$/, ""));
    }
    return lines.join("\n").trim();
  }
  async function epubToLainText(file) {
    const files = await readZip(new Uint8Array(await file.arrayBuffer()), IMPORT_EXPANDED);
    const read = (name) => {
      const data = files.get(name);
      if (!data) throw new Error("missing part");
      return new TextDecoder().decode(data);
    };
    const container = new DOMParser().parseFromString(read("META-INF/container.xml"), "application/xml");
    const rootfile = container.getElementsByTagNameNS("*", "rootfile")[0];
    const opfPath = rootfile ? rootfile.getAttribute("full-path") || "" : "";
    if (!opfPath) throw new Error("no package");
    const dir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
    const opf = new DOMParser().parseFromString(read(opfPath), "application/xml");
    const manifest = new Map();
    for (const item of Array.from(opf.getElementsByTagNameNS("*", "item"))) manifest.set(item.getAttribute("id"), item.getAttribute("href") || "");
    const BLOCKS = "p,h1,h2,h3,h4,h5,h6,li,pre,blockquote";
    const lines = [];
    let chapter = 0;
    for (const ref of Array.from(opf.getElementsByTagNameNS("*", "itemref"))) {
      const href = manifest.get(ref.getAttribute("idref") || "");
      const part = href ? files.get(dir + href) : null;
      if (!part) continue; // a chapter that is not in the file is skipped, and the rest is still read
      if (chapter++ > 0) lines.push(PAGE_BREAK);
      const page = new DOMParser().parseFromString(new TextDecoder().decode(part), "text/html");
      for (const el of Array.from(page.body ? page.body.querySelectorAll(BLOCKS) : [])) {
        // Nested blocks (a p inside a li) are read with their outer block, so no text appears twice
        if (el.parentElement && el.parentElement.closest(BLOCKS)) continue;
        lines.push(el.textContent.replace(/\s+/g, " ").trim());
      }
    }
    return lines.join("\n").trim();
  }
  document.getElementById("editImport").addEventListener("click", () => {
    const picker = document.createElement("input");
    picker.type = "file";
    // iOS greys out file types it does not know, such as .ltext, so every file can be picked; the name is checked below
    picker.accept = "*/*";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      // A PDF becomes the post's attachment, like one chosen with the plus button, so the same single-attachment rule applies
      if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) { await importPdfFile(file); return; }
      const isWord = /\.docx$/i.test(file.name);
      const isEpub = /\.epub$/i.test(file.name);
      if (!isWord && !isEpub && !/\.(md|txt|ltext|lmail|lweb|lblog|lt)$/i.test(file.name)) { await showNotice("error", t("importOnlyMarkdown")); return; }
      if (file.size > 1024 * 1024) { await showNotice("error", t("importTooBig")); return; }
      let text;
      if (isWord || isEpub) {
        try {
          text = isWord ? await docxToLainText(file) : await epubToLainText(file);
        } catch {
          await showNotice("error", t("importDamaged"));
          return;
        }
      } else {
        text = await file.text();
        if (text.includes("\u0000")) { await showNotice("error", t("importNotText")); return; }
      }
      // A time capsule sealed on another device cannot be opened here; its ciphertext would be saved as the post
      const plain = await openText(text);
      if (isSealed(plain)) { await showNotice("error", t("importSealed")); return; }
      const current = /** @type {HTMLInputElement} */ (editArea).value;
      if (current.trim() && current !== plain && !(await showNotice("confirm", t("importReplaceText")))) return;
      // Importing replaces the text, so the text before the import can be undone
      if (current) pushUndo(current);
      /** @type {HTMLInputElement} */ (editArea).value = plain;
      undoLastValue = plain;
      updateUndoButton();
      updateEditSave();
      fitEditArea();
      renderEditPreview();
      closeEditMenu();
    });
    picker.click();
  });
  async function importPdfFile(file) {
    if (currentPhoto || currentVideo || currentPdf || currentAudio) { await showNotice("error", t("onlyOneAttachment")); return; }
    if (file.size > MAX_PDF_BYTES) { await showNotice("error", t("pdfTooLarge")); return; }
    try {
      currentPdf = await fileToDataUrl(file);
      currentPdfName = file.name;
      previewPdfName.textContent = file.name;
      previewPdfBox.style.display = "block";
    } catch {
      await showNotice("failure", t("couldNotLoadPdf"));
      return;
    }
    updateState();
    closeEditMenu();
  }
  // View switch: the eye button shows the text box (stroked eye) or the live preview (filled eye) in the same place.
  // The preview is the same DOM that renderLainScript builds, so it is not HTML from the text. Opening the editor starts in text mode.
  const EYE_OUTLINE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_FILLED = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="var(--card)"/></svg>';
  const editViewBtn = document.getElementById("editView");
  const editTextBox = document.getElementById("editBox");
  const editPreviewBox = /** @type {HTMLElement} */ (document.querySelector(".editPreviewBox"));
  let editPreviewOn = false;
  function setEditPreview(on) {
    editPreviewOn = on;
    editTextBox.hidden = on;
    editPreviewBox.hidden = !on;
    // The formatting bar belongs to the text box, so it is hidden in preview mode
    document.getElementById("editFormat").hidden = on;
    editViewBtn.innerHTML = on ? EYE_FILLED : EYE_OUTLINE;
    editViewBtn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) renderEditPreview();
  }
  editViewBtn.addEventListener("click", () => setEditPreview(!editPreviewOn));
  setEditPreview(false);
  // Print: the article is built as a print view (title, author and date, then the rendered text), the
  // print style hides the rest of the app, and window.print() opens the iOS print sheet. The view is removed after printing.
  // window.print() is called from the tap, so Safari allows it.
  document.getElementById("editPrint").addEventListener("click", () => {
    document.querySelectorAll(".printArticle").forEach((old) => old.remove());
    const text = /** @type {HTMLInputElement} */ (editArea).value;
    const blog = blogOf(text);
    const article = document.createElement("article");
    article.className = "printArticle";
    if (blog) {
      const title = document.createElement("h1");
      title.textContent = blog.title;
      const meta = document.createElement("p");
      meta.className = "printMeta";
      meta.textContent = blog.author + " \u00B7 " + blogDateTime(blog);
      article.append(title, meta);
    }
    const body = document.createElement("div");
    renderLainScript(body, visibleBody(text));
    article.appendChild(body);
    document.body.appendChild(article);
    closeEditMenu();
    const cleanUp = () => { article.remove(); window.removeEventListener("afterprint", cleanUp); };
    window.addEventListener("afterprint", cleanUp);
    window.print();
  });
  document.getElementById("editExportMd").addEventListener("click", () => exportArticle("md"));
  document.getElementById("editExportHtml").addEventListener("click", () => exportArticle("html"));
  document.getElementById("editExportPdf").addEventListener("click", () => exportArticle("pdf"));
  document.getElementById("editExportTxt").addEventListener("click", () => exportArticle("txt"));
  document.getElementById("editExportDocx").addEventListener("click", () => exportArticle("docx"));
  document.getElementById("editExportEpub").addEventListener("click", () => exportArticle("epub"));
  // Copy: the text goes to the system clipboard, and the post's picture goes with it as PNG.
  // Safari cannot put videos, sound or PDF files on the clipboard, so those are left out and the user is told.
  function pngBlobOf(src) {
    return (async () => {
      const data = await mediaDataUrl(src, "image/");
      if (!data) throw new Error("no picture");
      const img = new Image();
      await new Promise((resolve, reject) => { img.onload = () => resolve(true); img.onerror = () => reject(new Error("bad picture")); img.src = data; });
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png"));
    })();
  }
  function copyArticle() {
    const text = /** @type {HTMLInputElement} */ (editArea).value;
    const skipped = [currentVideo, currentPdf, currentAudio].filter(Boolean).length;
    const items = { "text/plain": Promise.resolve(new Blob([text], { type: "text/plain" })) };
    if (currentPhoto) items["image/png"] = pngBlobOf(currentPhoto);
    const note = skipped ? " " + t("copySkipped") : "";
    // The write is started at once inside the tap, because Safari needs the tap for the clipboard
    navigator.clipboard.write([new ClipboardItem(items)]).then(
      () => { if (note) showNotice("done", t("copyDone") + note); else showSaveToast("copiedToast"); },
      () => navigator.clipboard.writeText(text).then(
        () => { if (note) showNotice("explain", t("copyTextOnly") + note); else showSaveToast("copiedToast"); },
        () => showNotice("failure", t("copyFailed"))
      )
    );
  }
  document.getElementById("editCopy").addEventListener("click", copyArticle);
  // Delete clears the text in the edit box only. The post and its file stay. Undo brings the text back.
  document.getElementById("editDelete").addEventListener("click", () => {
    /** @type {HTMLTextAreaElement} */ (editArea).value = "";
    editArea.dispatchEvent(new Event("input"));
    editArea.focus();
  });
  // A tap anywhere else closes the menu
  document.addEventListener("click", (ev) => {
    if (!editMenu.hidden && !editGear.parentElement?.contains(/** @type {Node} */ (ev.target))) closeEditMenu();
  });
  // The edit box has changes when its text or its picture differs from the saved post
  function editHasChanges() {
    const saved = editIndex !== null ? loadEntries()[editIndex] : null;
    if (!saved) return false;
    return /** @type {HTMLInputElement} */ (editArea).value !== (saved.text || "") || (currentPhoto || null) !== (saved.photo || null);
  }
  // Closing the edit box drops its changes, so unsaved changes are confirmed first
  editClose.addEventListener("click", async () => {
    if (editHasChanges()) {
      const ok = await askDialog({ title: t("cancelEditing"), text: t("discardText"), message: true, cancel: true, okLabel: t("discardChanges") });
      if (!ok) return;
    }
    clearComposer();
    closeEditor();
  });

  // Open an entry in the editor so it can be corrected and saved again
  function editEntry(index) {
    const entry = loadEntries()[index];
    if (!entry) return;
    editIndex = index;
    editStamp = timeOnScreen(entry.time);
    // Older entries kept their emoji in a separate list, so join them back into the text
    const editText = [entry.text || "", ...(entry.emojis || [])].filter(Boolean).join(" ");
    currentPhoto = entry.photo || null;
    currentVideo = entry.video || null;
    currentVideoThumb = safeMedia(entry.videoThumb, "image") || null;
    if (currentVideoThumb) /** @type {HTMLVideoElement} */ (previewVideo).poster = currentVideoThumb;
    else previewVideo.removeAttribute("poster");
    currentPdf = safePdf(entry.pdf) || null;
    currentPdfName = entry.pdfName || "";
    previewPdfName.textContent = currentPdfName;
    previewPdfBox.style.display = currentPdf ? "block" : "none";
    currentAudio = safeMedia(entry.audio, "audio") || null;
    currentAudioMeta = currentAudio ? { name: entry.audioName || "", title: entry.audioTitle || "", artist: entry.audioArtist || "", album: entry.audioAlbum || "", year: entry.audioYear || "", duration: entry.audioDuration || 0, cover: safeMedia(entry.audioCover, "image") || null } : null;
    showAudioPreview(currentAudioMeta);
    if (currentVideo) {
      /** @type {HTMLVideoElement} */ (previewVideo).src = videoSrc(currentVideo);
      previewVideoBox.style.display = "block";
    } else {
      previewVideoBox.style.display = "none";
      previewVideo.removeAttribute("src");
    }
    if (currentPhoto) {
      /** @type {HTMLVideoElement} */ (previewImage).src = currentPhoto;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
      /** @type {HTMLVideoElement} */ (previewImage).src = "";
    }
    updateState();
    openEditor(editText);
  }

  // Pins one post to the top of the list, or unpins it. Only one post can be pinned. The pin is saved with the posts.
  function pinEntry(index) {
    const entries = loadEntries();
    if (!entries[index]) return;
    const pin = !entries[index].pinned;
    entries.forEach((entry) => { delete entry.pinned; });
    if (pin) entries[index].pinned = true;
    saveEntries(entries, () => renderList());
    renderList(entries);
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
    const hasContent = /** @type {HTMLInputElement} */ (messageBox).value.trim().length > 0 || currentPhoto !== null || currentVideo !== null || currentPdf !== null || currentAudio !== null;
    /** @type {HTMLInputElement} */ (sendBtn).disabled = !hasContent;
    messageBox.classList.toggle("hasVideo", currentVideo !== null);
  }

  function now(when) {
    const date = when || new Date();
    // Format like "Fri 13. Nov 2026 @ 07:59 AM"
    const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
    const month = date.toLocaleDateString("en-GB", { month: "short" });
    const clock = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    return weekday + " " + date.getDate() + ". " + month + " " + date.getFullYear() + " @ " + clock;
  }

  // The dates on screen follow the chosen language. The stored time text stays in English.
  const DATE_LOCALES = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" };
  const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isEnglish = () => !window.wiredLang || window.wiredLang === "en";
  function dateLocale() { return DATE_LOCALES[window.wiredLang] || "en-GB"; }
  function capitalized(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
  // A date and time as text: the English form as before, or the chosen language
  function dateTextOnScreen(date) {
    if (isEnglish()) return now(date);
    return new Intl.DateTimeFormat(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
  }
  // A stored post time such as "Fri 13. Nov 2026 @ 07:59 AM", shown in the chosen language
  function timeOnScreen(text) {
    const match = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text || "");
    const month = match ? MONTHS_EN.indexOf(match[2]) : -1;
    if (!match || month < 0 || isEnglish()) return text;
    const hour = (+match[4] % 12) + (match[6] === "PM" ? 12 : 0);
    return dateTextOnScreen(new Date(+match[3], month, +match[1], hour, +match[5]));
  }
  // The name of a month, starting with a capital letter
  function monthOnScreen(index) {
    if (isEnglish()) return MONTH_NAMES[index];
    return capitalized(new Intl.DateTimeFormat(dateLocale(), { month: "long" }).format(new Date(2026, index, 1)));
  }
  // A day and month, for example "2 Dec", in the chosen language
  function dayOnScreen(year, match, date) {
    if (isEnglish()) return date + " " + MONTHS_EN[match - 1];
    return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(year, match - 1, date));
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
    const query = /** @type {HTMLInputElement} */ (searchField).value.trim().toLowerCase();
    searchList.innerHTML = "";
    if (!query && !searchOnlyEdited) return;
    const hits = loadEntries().map((entry, index) => ({ e: entry, i: index })).filter(({ e: entry }) => {
      if (searchOnlyEdited && !entry.edited) return false;
      if (capsuleLocked(entry.text)) return false;
      if (!query) return true;
      // A PDF post is found by its file name and by the words "pdf" and "open" (the words of its link)
      const pdfWords = entry.pdf ? " open pdf " + (entry.pdfName || "") : "";
      const audioWords = entry.audio ? " " + [entry.audioTitle, entry.audioArtist, entry.audioAlbum].filter(Boolean).join(" ") : "";
      const content = ((entry.time || "") + " " + visibleText(entry.text) + " " + (entry.emojis || []).join(" ") + pdfWords + audioWords).toLowerCase();
      return content.includes(query);
    });
    if (hits.length === 0) {
      searchList.innerHTML = '<div class="empty">No matches</div>';
      return;
    }
    hits.forEach(({ e: entry, i: index }) => {
      const div = document.createElement("div");
      div.className = "entry";

      // Same header as the posting page
      const head = userPostHeader(Object.assign({}, entry, { text: visibleText(entry.text) }), index);
      div.appendChild(head);

      if (safeMedia(entry.photo, "image")) {

        const img = document.createElement("img");

        img.src = safeMedia(entry.photo, "image");

        img.alt = t("photoInPost");

        img.className = "postMedia";
        div.classList.add("hasMedia");
        div.appendChild(img);

      }
      if (safeMedia(entry.video, "video")) {
        const vid = document.createElement("video");
        vid.src = videoSrc(safeMedia(entry.video, "video"));
        vid.controls = true;
        vid.preload = "metadata"; // only the first frame and length load, so a list of videos does not download them all
        if (safeMedia(entry.videoThumb, "image")) vid.poster = safeMedia(entry.videoThumb, "image");
        else queuePoster(vid, safeMedia(entry.video, "video"));
        vid.playsInline = true;
        vid.className = "postVideo postMedia";
        div.classList.add("hasMedia");
        div.appendChild(vid);
      }
      const pdfA = pdfLinkFor(entry);
      if (pdfA) {
        div.appendChild(pdfPreviewFor(entry));
        div.appendChild(pdfA);
      }
      const audioCard = audioCardFor(entry);
      if (audioCard) div.appendChild(audioCard);
      const shown = visibleText(entry.text);
      // A post with a link and no picture or video shows the default picture of the link
      if (!safeMedia(entry.photo, "image") && !safeMedia(entry.video, "video")) {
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
        renderLainScript(text, visibleBody(shown));
        div.appendChild(text);
        const mailWarn = mailWarningFor(shown);
        if (mailWarn) div.appendChild(mailWarn);
      }
      div.appendChild(postToolsFooter(/** @type {any} */ (head).toolsRow, entry, index));
      if (entry.emojis && entry.emojis.length) {
        const em = document.createElement("div");
        em.className = "emojis";
        em.textContent = entry.emojis.join(" ");
        div.appendChild(em);
      }
      searchList.appendChild(makeSwipeable(div, () => { deleteEntry(index); renderSearch(); }, () => { searchOverlay.hidden = true; editEntry(index); }));
    });
    searchList.scrollTop = searchList.scrollHeight;
  }

  searchBtn.addEventListener("click", () => {
    /** @type {HTMLInputElement} */ (searchField).value = "";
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
  function savedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved && Object.prototype.hasOwnProperty.call(THEME_LOOK, saved) ? saved : null;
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
  // Shows how much storage this browser uses for Wired. The browser reports an estimate for the whole site.
  async function updateStorageMeter() {
    const meter = document.getElementById("storageMeter");
    if (!meter || !navigator.storage || !navigator.storage.estimate) return;
    try {
      const { usage, quota } = await navigator.storage.estimate();
      if (!usage || !quota) return;
      const percent = Math.min(100, (usage / quota) * 100);
      document.getElementById("storageBar").setAttribute("aria-valuenow", String(Math.round(percent)));
      /** @type {HTMLElement} */ (document.getElementById("storageFill")).style.width = percent.toFixed(2) + "%";
      document.getElementById("storageText").textContent = t("storageUsed").replace("{u}", sizeText(usage)).replace("{q}", sizeText(quota));
      meter.hidden = false;
    } catch { /* the meter is optional */ }
  }
  function sizeText(bytes) {
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + " GB";
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1e3)) + " KB";
  }
  function syncSettingsState() {
    if (!settingsView.hidden) updateStorageMeter();
    try {
      if (settingsView.hidden) sessionStorage.removeItem("wired_open_settings");
      else sessionStorage.setItem("wired_open_settings", "1");
    } catch (entry) { /* storage blocked: a reload shows the start page */ }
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
  navBtn.addEventListener("click", (event) => {
    event.stopPropagation();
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
    const hex = (offset, arr) => arr.every((value, key) => head[offset + key] === value);
    const text = (offset, text) => [...text].every((char, key) => head[offset + key] === char.charCodeAt(0));
    if (mime === "image/jpeg") return hex(0, [0xff, 0xd8, 0xff]);
    if (mime === "image/png") return hex(0, [0x89, 0x50, 0x4e, 0x47]);
    if (mime === "image/gif") return text(0, "GIF8");
    if (mime === "image/webp") return text(0, "RIFF") && text(8, "WEBP");
    if (mime === "image/heic") return text(4, "ftyp");
    if (mime === "application/pdf") return text(0, "%PDF");
    if (mime === "video/webm") return hex(0, [0x1a, 0x45, 0xdf, 0xa3]);
    if (mime.startsWith("video/")) return ["ftyp", "moov", "mdat", "wide", "free"].some((text2) => text(4, text2));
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
    for (const entry of list) {
      if (typeof entry.ls !== "string" || !/\.(ls|lt|ltext)$/.test(entry.ls)) continue;
      const next = entry.ls.replace(/\.(ls|lt|ltext)$/, "") + textEndingOf(entry.text);
      if (next === entry.ls) continue; // already the current name: nothing to save
      moves.set(entry.ls, next);
      entry.ls = next;
      changed = true;
    }
    const toDelete = [];
    for (const store of ["scripts", "LainArchive"]) {
      const keys = (await LainDB.keys(store)).filter((key) => /\.(ls|lt|lc)$/.test(key) || (store === "scripts" && moves.has(key)));
      for (const key2 of keys) {
        const next = (store === "scripts" && moves.get(key2)) || key2.replace(/\.(ls|lt)$/, ".ltext").replace(/\.lc$/, ".lcode");
        const value = await LainDB.get(key2, store);
        if (value === undefined) continue;
        await LainDB.put(next, value, store);
        toDelete.push([key2, store]);
        changed = true;
      }
    }
    // The posts are saved first, then the old copies are removed
    if (changed) await LainDB.put(POSTS_KEY, await sealPosts(list), "posts");
    for (const [key3, store] of toDelete) await LainDB.del(key3, store).catch(() => { /* the copy stays */ });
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
    for (let entry = 0; entry < 256; entry++) {
      let crc2 = entry;
      for (let bit = 0; bit < 8; bit++) crc2 = crc2 & 1 ? 0xEDB88320 ^ (crc2 >>> 1) : crc2 >>> 1;
      table[entry] = crc2 >>> 0;
    }
    const crc32 = (u8) => {
      let crc = 0xFFFFFFFF;
      for (let index = 0; index < u8.length; index++) crc = table[(crc ^ u8[index]) & 0xFF] ^ (crc >>> 8);
      return (crc ^ 0xFFFFFFFF) >>> 0;
    };
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const file of files) {
      const name = enc.encode(file.name);
      const crc = crc32(file.data);
      const size = file.data.length;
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
      parts.push(new Uint8Array(local.buffer), name, file.data);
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
    const cdSize = central.reduce((count, first) => count + first.length, 0);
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
  // The backup entries of one post (its text, picture, video, sound and PDF), and how many of its media cannot be found.
  // n is the number of the post, which makes its file names unique.
  async function postEntriesOf(entry, count) {
    const files = [];
    let missing = 0;
    const missingAt = [];
    const text = new TextEncoder();
    const id = "post_" + String(count).padStart(4, "0");
    if (entry.text) files.push(["posts/" + (entry.ls || id + ".ltext"), text.encode(await sealText(entry.text))]);
    const missingHere = () => { missing += 1; missingAt.push(new Date(entry.time).toLocaleString()); };
    if (entry.photo && !safeMedia(entry.photo, "image")) missingHere();
    else if (entry.photo) files.push(["posts/" + id + "_picture" + extOf(entry.photo, ".jpg"), await bytesOf(entry.photo)]);
    // A video that cannot be found in LainDB is counted and left out, so the backup itself still runs
    if (entry.video && !safeMedia(entry.video, "video")) missingHere();
    else if (entry.video) files.push(["posts/" + id + "_video" + extOf(entry.video, ".mp4"), await bytesOf(entry.video)]);
    if (entry.audio && !safeMedia(entry.audio, "audio")) missingHere();
    else if (entry.audio) files.push(["posts/" + id + "_sound" + extOf(entry.audio, ".mp3"), await bytesOf(entry.audio)]);
    if (entry.pdf && !safePdf(entry.pdf)) missingHere();
    else if (entry.pdf) files.push(["posts/" + id + "_pdf.pdf", await bytesOf(entry.pdf)]);
    return { files: files, missing: missing, missingAt: missingAt };
  }
  async function backupFiles() {
    const files = [];
    const text = new TextEncoder();
    const posts = loadEntries();
    // A text post is also saved as a file; that copy is in posts/, so it is not listed twice
    const postFiles = new Set(posts.map((entry) => entry.ls).filter(Boolean));
    let missing = 0;
    const missingAt = [];
    let count = 0;
    for (const entry2 of posts) {
      count += 1;
      const row = await postEntriesOf(entry2, count);
      files.push(...row.files);
      missing += row.missing;
      missingAt.push(...row.missingAt);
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
    return { files: files, missing: missing, missingAt: missingAt };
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
      /** @type {any} */ (err).wrongPassword = true;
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
    /** @type {HTMLInputElement} */ (check).checked = !!cfg.checkDefault;
    ok.textContent = cfg.okLabel;
    cancel.textContent = t("cancel");
    cancel.hidden = !cfg.cancel;
    // A message has no password fields: OK returns a plain result, Cancel (when shown) returns null
    const encrypting = () => (cfg.message ? false : cfg.checkLabel ? /** @type {HTMLInputElement} */ (check).checked : true);
    // Without the box ticked there is no password: the fields are cleared and disabled
    const sync = () => {
      const on = encrypting();
      /** @type {HTMLInputElement} */ (pass).disabled = !on;
      /** @type {HTMLInputElement} */ (pass2).disabled = !on;
      passWrap.hidden = !on;
      pass2Wrap.hidden = !on || !cfg.passTwice;
      if (!on) { /** @type {HTMLInputElement} */ (pass).value = ""; /** @type {HTMLInputElement} */ (pass2).value = ""; }
      note.textContent = cfg.checkLabel ? (on ? cfg.noteOn : cfg.noteOff) : "";
      error.textContent = "";
    };
    // Passwords are always hidden when the dialog opens
    const hideAll = () => eyes.forEach(([eye, field]) => { /** @type {HTMLInputElement} */ (field).type = "password"; eye.setAttribute("aria-pressed", "false"); eye.setAttribute("aria-label", eye === eyes[0][0] ? t("showPassword") : t("showRepeated")); });
    hideAll();
    sync();
    error.textContent = cfg.error || "";
    return new Promise((resolve) => {
      const onCheck = () => sync();
      const onEye = (ev) => {
        const [eye, field] = eyes.find(([btn]) => btn === ev.currentTarget);
        const shown = /** @type {HTMLInputElement} */ (field).type === "password";
        /** @type {HTMLInputElement} */ (field).type = shown ? "text" : "password";
        eye.setAttribute("aria-pressed", shown ? "true" : "false");
        eye.setAttribute("aria-label", (eye === eyes[0][0] ? t(shown ? "hidePassword" : "showPassword") : t(shown ? "hideRepeated" : "showRepeated")));
      };
      const onOk = () => {
        if (!encrypting()) return finish({ password: "", encrypt: false });
        if (/** @type {HTMLInputElement} */ (pass).value.length < cfg.minLength) { error.textContent = cfg.tooShort; return; }
        if (cfg.passTwice && /** @type {HTMLInputElement} */ (pass).value !== /** @type {HTMLInputElement} */ (pass2).value) { error.textContent = t("passwordsDoNotMatch"); return; }
        finish({ password: /** @type {HTMLInputElement} */ (pass).value, encrypt: true });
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
        /** @type {HTMLInputElement} */ (pass).value = "";
        /** @type {HTMLInputElement} */ (pass2).value = "";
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
    cancel: true, // Cancel must be offered: without it the user cannot stop before a backup is made (null means cancelled)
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
      const { files, missing, missingAt } = await backupFiles();
      if (files.length === 0) { await showNotice("error", t("noFilesBackup")); return; }
      if (missing) await showNotice("explain", t(missing === 1 ? "missingOne" : "missingMany").replace("{n}", String(missing)) + "\n" + missingAt.join("\n"));
      const date = new Date();
      const p2 = (item) => String(item).padStart(2, "0");
      const stamp = p2(date.getDate()) + p2(date.getMonth() + 1) + date.getFullYear() + p2(date.getHours()) + p2(date.getMinutes()) + p2(date.getSeconds());
      const zip = makeZip(files.map(([name, data]) => ({ name, data })));
      let out;
      if (choice.encrypt) {
        const bytes = await encryptBackup(new Uint8Array(await zip.arrayBuffer()), choice.password);
        out = new File([bytes], "lainBackup_" + stamp + ".enc", { type: "application/octet-stream" });
      } else {
        out = new File([zip], "lainBackup_" + stamp + ".zip", { type: "application/zip" });
      }
      if (await shareOrDownload(out)) rememberBackup();
    } catch (err) {
      await showNotice("failure", t("backupFailed") + (err && err.message ? err.message : err));
    }
  }
  document.getElementById("backupBtn").addEventListener("click", backupAll);

  // Restore: reads a LainBackup ZIP (stored or deflated entries) and adds its posts and Files.
  // Existing posts are kept; a text post whose file is already here is not added twice.
  // Zip64 archives are not supported.
  async function readZip(bytes, limit) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    // Keep archive parsing bounded for mobile browsers. The optional limit is used by small imports.
    // Conservative restore limits for mobile Safari: input is capped separately below.
    const MAX_ENTRIES = 5000;
    const MAX_EXPANDED = 96 * 1024 * 1024;
    const MAX_ENTRY = 32 * 1024 * 1024;
    let budget = limit || MAX_EXPANDED;
    const crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
    const crc32 = (data) => {
      let c = 0xffffffff;
      for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    let eocd = -1;
    const need = (at, len, end = bytes.length) => {
      if (!Number.isSafeInteger(at) || !Number.isSafeInteger(len) || at < 0 || len < 0 || at + len > end) throw new Error(t("zipDamaged"));
    };
    if (bytes.length < 22) throw new Error(t("notBackupZip"));
    for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 22 - 65535); index--) {
      if (view.getUint32(index, true) === 0x06054b50) { eocd = index; break; }
    }
    if (eocd < 0) throw new Error(t("notBackupZip"));
    need(eocd, 22);
    const disk = view.getUint16(eocd + 4, true);
    const centralDisk = view.getUint16(eocd + 6, true);
    const diskCount = view.getUint16(eocd + 8, true);
    const count = view.getUint16(eocd + 10, true);
    const centralSize = view.getUint32(eocd + 12, true);
    const centralOffset = view.getUint32(eocd + 16, true);
    const commentLength = view.getUint16(eocd + 20, true);
    need(eocd + 22, commentLength);
    if (disk !== 0 || centralDisk !== 0 || diskCount !== count ||
        count === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff ||
        count > MAX_ENTRIES) throw new Error(t("zipDamaged"));
    need(centralOffset, centralSize, eocd);
    if (centralOffset + centralSize !== eocd) throw new Error(t("zipDamaged"));
    const dec = new TextDecoder("utf-8", { fatal: true });
    const out = new Map();
    let pos = centralOffset;
    for (let index = 0; index < count; index++) {
      need(pos, 46, centralOffset + centralSize);
      if (view.getUint32(pos, true) !== 0x02014b50) throw new Error(t("zipDamaged"));
      const flags = view.getUint16(pos + 8, true);
      const method = view.getUint16(pos + 10, true);
      const expectedCrc = view.getUint32(pos + 16, true);
      const size = view.getUint32(pos + 20, true);
      const declared = view.getUint32(pos + 24, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const diskStart = view.getUint16(pos + 34, true);
      const local = view.getUint32(pos + 42, true);
      const recordLength = 46 + nameLen + extraLen + commentLen;
      need(pos, recordLength, centralOffset + centralSize);
      if (!nameLen || nameLen > 1024 || diskStart !== 0 ||
          (flags & 0x2041) !== 0 || (flags & ~(0x0006 | 0x0008 | 0x0800)) !== 0 ||
          (method !== 0 && method !== 8) ||
          size === 0xffffffff || declared === 0xffffffff || local === 0xffffffff ||
          declared > MAX_ENTRY || declared > budget) throw new Error(declared > budget || declared > MAX_ENTRY ? t("backupTooLarge") : t("zipDamaged"));
      let name;
      try { name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen)); }
      catch { throw new Error(t("zipDamaged")); }
      if (/[\\\\\u0000-\u001f\u007f]/.test(name) || name.startsWith("/") ||
          name.split("/").some((part) => !part || part === "." || part === "..") ||
          out.has(name)) throw new Error(t("zipDamaged"));
      pos += recordLength;
      need(local, 30, centralOffset);
      if (view.getUint32(local, true) !== 0x04034b50) throw new Error(t("zipDamaged"));
      const localFlags = view.getUint16(local + 6, true);
      const localMethod = view.getUint16(local + 8, true);
      const localCrc = view.getUint32(local + 14, true);
      const localCompressedSize = view.getUint32(local + 18, true);
      const localExpandedSize = view.getUint32(local + 22, true);
      const localNameLength = view.getUint16(local + 26, true);
      const localExtraLength = view.getUint16(local + 28, true);
      need(local + 30, localNameLength + localExtraLength, centralOffset);
      let localName;
      try { localName = dec.decode(bytes.subarray(local + 30, local + 30 + localNameLength)); }
      catch { throw new Error(t("zipDamaged")); }
      if (localName !== name || localFlags !== flags || localMethod !== method) throw new Error(t("zipDamaged"));
      // Without a data descriptor, local-header CRC and sizes must match the central directory.
      // With bit 3 set, the authoritative values are in the central directory.
      if (!(flags & 0x0008) &&
          (localCrc !== expectedCrc || localCompressedSize !== size || localExpandedSize !== declared)) {
        throw new Error(t("zipDamaged"));
      }
      const start = local + 30 + localNameLength + localExtraLength;
      need(start, size, centralOffset);
      const data = bytes.subarray(start, start + size);
      let expanded;
      if (method === 0) {
        if (size !== declared) throw new Error(t("zipDamaged"));
        expanded = data;
      } else {
        if (typeof DecompressionStream === "undefined") throw new Error(t("browserCannotOpenBackup"));
        const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        const parts = [];
        let got = 0;
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            got += value.length;
            if (got > declared || got > budget || got > MAX_ENTRY) {
              await reader.cancel();
              throw new Error(t("zipDamagedLarge"));
            }
            parts.push(value);
          }
        } catch (err) {
          try { await reader.cancel(); } catch { /* reader already closed */ }
          throw err;
        }
        if (got !== declared) throw new Error(t("zipDamaged"));
        const all = new Uint8Array(got);
        let at = 0;
        for (const part of parts) { all.set(part, at); at += part.length; }
        expanded = all;
      }
      // Verify every entry's CRC against the uncompressed bytes before accepting it.
      if (crc32(expanded) !== expectedCrc) throw new Error(t("zipDamaged"));
      budget -= declared;
      out.set(name, expanded);
    }
    if (pos !== centralOffset + centralSize) throw new Error(t("zipDamaged"));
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
      const choice = await askDialog({ title: t("encryptedBackupTitle"), text: t("enterPasswordRestore"), checkLabel: null, passTwice: false, okLabel: t("restore"), cancel: true, minLength: 1, tooShort: t("enterPassword"), error: error });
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
      const entry = { time: now(), text: await openText(item.text), emojis: [], photo: null, video: null, videoThumb: null, pdf: null, pdfName: "" };
      const match = item.media;
      if (match.picture) entry.photo = await bytesToDataUrl(match.picture.bytes, backupMime(match.picture.name));
      if (match.video) entry.video = await bytesToDataUrl(match.video.bytes, backupMime(match.video.name));
      if (match.sound) { entry.audio = await bytesToDataUrl(match.sound.bytes, backupMime(match.sound.name)); entry.audioName = match.sound.name; }
      if (match.pdf) { entry.pdf = await bytesToDataUrl(match.pdf.bytes, "application/pdf"); entry.pdfName = t("pdfFromBackup"); }
      list.push(entry);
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
    const restoreWrites = [];
    const mediaKeysBefore = new Set(mediaUrls.keys());
    const putRestoreIfAbsent = async (key, value, store) => {
      const previous = await LainDB.get(key, store);
      if (previous !== undefined) return false;
      await LainDB.put(key, value, store);
      restoreWrites.push({ key: key, store: store, previous: previous });
      return true;
    };
    try {
      // Check the compressed input before allocating its ArrayBuffer (important on mobile devices).
      // Keep the compressed backup itself modest to avoid large transient allocations on iPhone.
      const MAX_BACKUP_FILE_BYTES = 64 * 1024 * 1024;
      if (!file || !Number.isSafeInteger(file.size) || file.size <= 0 || file.size > MAX_BACKUP_FILE_BYTES) {
        throw new Error(t("backupTooLarge"));
      }
      let bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.byteLength !== file.size) throw new Error(t("zipDamaged"));
      if (isEncryptedBackup(bytes)) {
        bytes = await askPasswordAndDecrypt(bytes);
        if (!bytes) return;
      }
      const zip = await readZip(bytes);
      const existing = loadEntries();
      const known = new Set(existing.map((entry) => entry.ls).filter(Boolean));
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
        let match;
        if (name.includes("..") || name.startsWith("/")) { skipped += 1; continue; }
        if ((match = /^posts\/(\d{8})(\d{6})(?:-\d+)?\.(ltext|lt|lmail|lweb|lblog)$/.exec(name))) {
          const datePart = match[1], timePart = match[2];
          const when = new Date(+datePart.slice(4), +datePart.slice(2, 4) - 1, +datePart.slice(0, 2), +timePart.slice(0, 2), +timePart.slice(2, 4), +timePart.slice(4, 6));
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
        } else if ((match = /^posts\/(post_\d{4})\.(ltext|lt)$/.exec(name))) {
          mixedOf(match[1]).text = dec.decode(bytes);
        } else if ((match = /^posts\/(post_\d{4})_(picture|video|sound|pdf)(\.[A-Za-z0-9]+)?$/.exec(name))) {
          mixedOf(match[1]).media[match[2]] = { bytes: bytes, name: name.slice(name.lastIndexOf("/") + 1) };
        } else if ((match = /^ScriptFiles\/(scripts|lm|LainArchive)\/(.+)$/.exec(name))) {
          archiveRows.push([match[2], match[1], bytes]);
        } else {
          skipped += 1;
        }
      }
      // A mixed post must include its text record; media-only records are ignored instead of creating blank posts.
      for (const [id, item] of mixed) {
        if (!item.text) { mixed.delete(id); skipped += 1; }
      }
      // Decode and prepare every mixed post before the first database write.
      const mixedPosts = await buildMixedPosts(mixed);
      // Files: a file already in LainDB is kept, not overwritten
      let restoredFiles = 0;
      // Security note (CWE-312): the text of a restored post, time capsules included, is sealed with the same key as the
      // posts before it is written, so no plaintext copy is left in the scripts store. The alert quoting the older line is outdated.
      for (const [file, text] of textFiles) {
        if (await putRestoreIfAbsent(file, await sealStored(text), "scripts")) restoredFiles += 1;
        else skipped += 1;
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
        if (store === "lm") {
          const mime = sniffMime(bytes) || backupMime(name);
          if (await putRestoreIfAbsent(target, await sealedMedia(new Blob([bytes], { type: mime })), "lm")) restoredFiles += 1;
          else skipped += 1;
        } else if (await putRestoreIfAbsent(target, await sealStored(dec.decode(bytes)), store)) restoredFiles += 1;
        else skipped += 1;
      }
      const fresh = [...textPosts, ...mixedPosts];
      if (fresh.length > 0) {
        // saveEntries starts an asynchronous IndexedDB write. Do not report a restore
        // as successful until both its media and its post record have been committed.
        const saved = await new Promise((resolve) => {
          const accepted = saveEntries(existing.concat(fresh), () => {
            renderList();
            resolve(false);
          }, () => resolve(true));
          if (!accepted) resolve(false);
        });
        if (!saved) throw new Error(t("restoreCommitFailed")); // roll back files staged earlier in this restore
        renderList();
      }
      await showNotice("done", restoreSummaryText(fresh.length, restoredFiles, skipped));
    } catch (err) {
      // Restore writes are additive. Reverse only records created by this attempt; never delete
      // or replace content that was already present before the restore began.
      for (const write of restoreWrites.reverse()) {
        try {
          if (write.previous === undefined) await LainDB.del(write.key, write.store);
          else await LainDB.put(write.key, write.previous, write.store);
        } catch { /* keep rolling back the remaining records */ }
      }
      // saveEntries may have staged new post media before its post-list commit failed.
      for (const key of mediaUrls.keys()) {
        if (mediaKeysBefore.has(key)) continue;
        const url = mediaUrls.get(key);
        if (url) {
          URL.revokeObjectURL(url);
          mediaInfo.delete(url);
        }
        mediaUrls.delete(key);
        try { await LainDB.del(key); } catch { /* best-effort rollback */ }
      }
      await showNotice("failure", t("restoreFailed") + (err && err.message ? err.message : err));
    }
  }
  document.getElementById("restoreBtn").addEventListener("click", () => {
    closeSettings();
    backupInput.click();
  });
  backupInput.addEventListener("change", () => {
    const file = /** @type {HTMLInputElement} */ (backupInput).files && /** @type {HTMLInputElement} */ (backupInput).files[0];
    /** @type {HTMLInputElement} */ (backupInput).value = "";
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
    web: { title: "LainWeb", store: "scripts", ending: ".lweb" },
    // The installed Lain packages (mods). Shown only when at least one is installed (see fillScripts)
    mods: { title: "Mods", store: "scripts", prefix: "lpm:" }
  };
  let scriptsGroup = null; // null: the index; otherwise the key of the subpage shown
  // The icons of the Files list: the mail and blog icons of the posts, and drawn icons of the same style for the other kinds
  const fileSvg = (body) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + "</svg>";
  const FILE_ICONS = {
    mods: fileSvg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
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
  const GROUP_ICON = { archive: "archive", blog: "blog", codes: "code", mail: "mail", mods: "mods", music: "music", pdf: "pdf", pictures: "picture", texts: "text", video: "video", web: "web" };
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
    // Security (CWE-407): the old version searched the rest of the text for each "{{" line, so a text with many
    // "{{" lines and no "}}" cost about n squared steps (a 1 MB file could freeze the page). This pass finds the
    // next "}}" line after every line in one backward walk, so the cost is linear. The result is the same.
    const nextClose = new Array(lines.length);
    let close = -1;
    for (let position = lines.length - 1; position >= 0; position--) {
      nextClose[position] = close; // the first "}}" after this line
      if (lines[position].trim() === "}}") close = position;
    }
    for (let index = 0; index < lines.length; index++) {
      if (lines[index].trim() !== "{{") continue;
      const end = nextClose[index];
      if (end > index) {
        blocks.push(lines.slice(index + 1, end).join("\n"));
        index = end;
      }
    }
    return blocks;
  }
  // One file of the Files page (a row) as an entry of a backup: [path, bytes]. Null when the file is gone.
  // Text posts keep their posts/ path, so the other device makes them posts again. Code blocks and media of posts are kept as their own files.
  async function backupEntryOf(group, name, value) {
    const group2 = SCRIPT_GROUPS[group];
    const enc = new TextEncoder();
    if (name.startsWith("Code in post ")) return ["ScriptFiles/scripts/" + name, enc.encode(await sealText(String(value)))];
    if (/^(Picture|Video|PDF|Music) in post /.test(name)) return ["ScriptFiles/lm/" + name, await bytesOf(await openMediaRecord(value))];
    const raw = await LainDB.get(name, group2.store).catch(() => undefined);
    if (raw === undefined || raw === null) return null;
    if (typeof raw === "string") {
      const isPost = group2.store === "scripts" && loadEntries().some((entry) => entry.ls === name);
      return [(isPost ? "posts/" : "ScriptFiles/" + group2.store + "/") + name, enc.encode(await exportTextOf(raw))];
    }
    return ["ScriptFiles/" + group2.store + "/" + name, await bytesOf(await openMediaRecord(raw))];
  }
  // The files of one group, newest first. The media groups also list the pictures, videos, PDFs and music of the posts,
  // and LainCodes the code blocks of the posts.
  async function groupRows(key) {
    const group = SCRIPT_GROUPS[key];
    let rows = [];
    try { rows = await LainDB.all(group.store); } catch { rows = []; }
    if (group.prefix) rows = rows.filter(([name]) => name.startsWith(group.prefix));
    if (group.ending) rows = rows.filter(([name]) => name.endsWith(group.ending));
    const hiddenFiles = new Set(loadEntries().filter((entry) => entry.ls && capsuleLocked(entry.text)).map((entry) => entry.ls));
    rows = rows.filter(([name]) => !hiddenFiles.has(name));
    rows = await Promise.all(rows.map(async ([name, value]) => [name, typeof value === "string" ? await openStored(value) : value]));
    // LainMedia files are kept as Blobs; their rows show a Blob address instead
    rows = await Promise.all(rows.map(async ([name, value]) => [name, value && typeof value === "object" && (value.data instanceof Blob || value.data instanceof ArrayBuffer || ArrayBuffer.isView(value.data)) ? { mime: value.mime, data: await lmAddressOf(name, value) } : value]));
    rows.sort((first, byte) => (lsSortKey(first[0]) < lsSortKey(byte[0]) ? 1 : -1));
    const want = group.fromPosts;
    if (!want) return rows;
    const fromPosts = [];
    for (const entry2 of loadEntries().reverse()) {
      if (capsuleLocked(entry2.text)) continue;
      const when = entry2.time || "";
      if (want === "code") {
        codeBlocksOf(entry2.text).forEach((code) => fromPosts.push(["Code in post " + when + ".lcode", code]));
        continue;
      }
      if (want === "picture" && safeMedia(entry2.photo, "image")) fromPosts.push(["Picture in post " + when + ".lpic", mediaValue(entry2.photo, "image/jpeg")]);
      if (want === "video" && safeMedia(entry2.video, "video")) fromPosts.push(["Video in post " + when + ".lvideo", Object.assign(mediaValue(entry2.video, "video/mp4"), { thumb: entry2.videoThumb || null })]);
      if (want === "pdf" && safePdf(entry2.pdf)) fromPosts.push(["PDF in post " + when + ".lpdf", mediaValue(entry2.pdf, "application/pdf")]);
      if (want === "music" && safeMedia(entry2.audio, "audio")) fromPosts.push(["Music in post " + when + ".lmusic", Object.assign(mediaValue(entry2.audio, "audio/mpeg"), { thumb: entry2.audioCover || null })]);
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
          /** @type {any} */ (it.target).__run();
        });
      }, { root: scriptsList, rootMargin: "200px" })
    : null;
  // A picture scaled down so its longer side is at most max pixels
  function scaleTo(dataUrl, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const key = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * key));
        canvas.height = Math.max(1, Math.round(img.height * key));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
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
    /** @type {any} */ (box).__run = () => {
      thumbOf(value).then((url) => {
        const img = document.createElement("img");
        img.alt = "";
        img.src = url;
        box.replaceChildren(img);
      }).catch(() => { box.textContent = kind; });
    };
    if (scriptThumbObserver) scriptThumbObserver.observe(box);
    else /** @type {any} */ (box).__run();
    return box;
  }
  // The first words of a file for the list: markup marks are left out; a media file shows its kind
  function previewOf(name, value) {
    if (typeof value === "object") {
      const kind = String(value.mime || "");
      return kind.startsWith("video/") ? t("kindVideo") : kind.startsWith("image/") ? t("kindPicture") : kind.startsWith("audio/") ? t("music") : "PDF";
    }
    const first = String(value).split("\n").map((line) => line.trim()).filter((line) => line && line !== "{{" && line !== "}}").join(" ")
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
        if (key === "mods" && count === 0) continue; // the Mods table appears only while a package is installed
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
      // A Mods row shows the package name only; the stored key (lpm:name) stays unchanged for delete and send
      fileName.textContent = scriptsGroup === "mods" ? name.replace(/^lpm:/, "") : name;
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
    // Only data that really is of the kind the file says it is shown, as in the posts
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
  // The back button leaves a subpage for the index. From the index it returns to the settings page, where Files was opened.
  document.getElementById("scriptsClose").addEventListener("click", () => {
    if (scriptsGroup !== null) { scriptsGroup = null; scriptsMsg.textContent = ""; fillScripts(); return; }
    scriptsOverlay.hidden = true;
    settingsView.hidden = false;
    syncSettingsState();
    navBtn.setAttribute("aria-expanded", "true");
  });

  // Upload: a .txt file is saved as a LainFile in LainDB; its text is kept as it is
  const txtInput = document.getElementById("txtInput");
  document.getElementById("scriptsUpload").addEventListener("click", () => { txtInput.click(); });
  txtInput.addEventListener("change", async () => {
    const file = /** @type {HTMLInputElement} */ (txtInput).files[0];
    /** @type {HTMLInputElement} */ (txtInput).value = "";
    if (!file) return;
    // Messages about the upload are shown here, at the top of this page
    scriptsMsg.textContent = "";
    const kind = fileKind(file);
    if (!kind) {
      scriptsMsg.textContent = t("fileNotUploaded");
      return;
    }
    if (file.size > kind.max) {
      scriptsMsg.textContent = t("fileTooLarge").replace("{mb}", String(Math.round(kind.max / (1024 * 1024) * 10) / 10));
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
  plusBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = plusMenu.hidden;
    plusMenu.hidden = !open;
    plusBtn.setAttribute("aria-expanded", String(open));
    closeSettings();
  });
  plusMenu.addEventListener("click", (event) => {
    if (/** @type {Element} */ (event.target).closest("button")) {
      plusMenu.hidden = true;
      plusBtn.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("click", (event) => {
    if (!plusMenu.contains(/** @type {Node} */ (event.target)) && event.target !== plusBtn) {
      plusMenu.hidden = true;
      plusBtn.setAttribute("aria-expanded", "false");
    }
  });

  photoBtn.addEventListener("click", () => fileInput.click());
  // LainEdit picture button: opens the same picker; the change handler keeps the one-picture rule
  document.getElementById("editImageBtn").addEventListener("click", () => fileInput.click());

  // Time capsule dialog: sets, changes or removes the [capsule ...] line on the first line of the text box
  function openCapsuleDialog() {
    const wrap = document.getElementById("capsuleWrap");
    const date = document.getElementById("capsuleDate");
    const time = document.getElementById("capsuleTime");
    const error = document.getElementById("capsuleError");
    const okBtn = document.getElementById("capsuleOk");
    const removeBtn = document.getElementById("capsuleRemove");
    const cancelBtn = document.getElementById("capsuleCancel");
    const current = capsuleOf(/** @type {HTMLInputElement} */ (messageBox).value);
    /** @type {HTMLInputElement} */ (date).value = (current ? current.opens : new Date(Date.now() + 86400000)).toLocaleDateString("en-CA");
    /** @type {HTMLInputElement} */ (time).value = current && current.hasTime ? current.opens.toTimeString().slice(0, 5) : "00:00";
    removeBtn.hidden = !current;
    error.textContent = "";
    const finish = () => {
      wrap.hidden = true;
      okBtn.removeEventListener("click", onOk);
      removeBtn.removeEventListener("click", onRemove);
      cancelBtn.removeEventListener("click", finish);
    };
    const onOk = () => {
      const body = visibleText(/** @type {HTMLInputElement} */ (messageBox).value);
      if (!body.trim()) { error.textContent = t("writeThenTime"); return; }
      const when = new Date(/** @type {HTMLInputElement} */ (date).value + "T" + (/** @type {HTMLInputElement} */ (time).value || "00:00"));
      if (!/** @type {HTMLInputElement} */ (date).value || isNaN(when.getTime())) { error.textContent = t("chooseDate"); return; }
      if (when.getTime() <= Date.now()) { error.textContent = t("chooseFuture"); return; }
      /** @type {HTMLInputElement} */ (messageBox).value = "[capsule " + /** @type {HTMLInputElement} */ (date).value + (/** @type {HTMLInputElement} */ (time).value ? " " + /** @type {HTMLInputElement} */ (time).value : "") + "]\n" + body;
      messageBox.dispatchEvent(new Event("input"));
      finish();
    };
    const onRemove = () => {
      /** @type {HTMLInputElement} */ (messageBox).value = visibleText(/** @type {HTMLInputElement} */ (messageBox).value);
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
    const match = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(time || "");
    if (!match) return null;
    const month = MONTH_NAMES.findIndex((name) => name.slice(0, 3) === match[2].slice(0, 3));
    return month < 0 ? null : { year: +match[3], month: month };
  }
  function bookEl(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  async function printMonthlyBook(value) {
    const [year, month] = value.split("-").map(Number);
    const posts = loadEntries().filter((entry) => {
      const date = monthOfTime(entry.time);
      return date && date.year === year && date.month === month - 1 && !capsuleLocked(entry.text);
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
    for (const entry2 of posts) {
      const box = bookEl("div", "bookPost");
      box.appendChild(bookEl("div", "bookDate", timeOnScreen(entry2.time)));
      const text = visibleText(entry2.text);
      if (text) box.appendChild(bookEl("div", "bookText", text));
      const photo = safeMedia(entry2.photo, "image");
      if (photo) {
        const img = document.createElement("img");
        img.src = photo;
        img.alt = t("photoFromPost");
        images.push(img);
        box.appendChild(img);
      }
      const notes = [];
      if (safeMedia(entry2.video, "video")) notes.push(t("videoNotPrinted"));
      if (safeMedia(entry2.audio, "audio")) notes.push(t("musicNotPrinted"));
      if (safePdf(entry2.pdf)) notes.push(t("pdfNotPrinted"));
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
    const date = new Date();
    /** @type {HTMLInputElement} */ (month).value = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
    error.textContent = "";
    wrap.hidden = false;
    const close = () => {
      wrap.hidden = true;
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", close);
    };
    const onOk = async () => {
      if (!/** @type {HTMLInputElement} */ (month).value) { error.textContent = t("chooseMonth"); return; }
      if (await printMonthlyBook(/** @type {HTMLInputElement} */ (month).value)) close();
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
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
  // A time in words, for example "about 2 hours 5 minutes", from a number of seconds
  function durationText(seconds) {
    const seconds2 = Math.max(0, Math.round(seconds));
    if (seconds2 < 60) return t("lessThanMinute");
    const height = Math.floor(seconds2 / 3600);
    const match = Math.round((seconds2 % 3600) / 60);
    const pick = (count, one, many) => (count === 1 ? t(one) : t(many)).replace("{n}", count);
    if (height === 0) return pick(match, "aboutMinuteOne", "aboutMinuteMany");
    const hm = match === 60 ? [height + 1, 0] : [height, match];
    return pick(hm[0], "aboutHourOne", "aboutHourMany") + (hm[1] ? " " + pick(hm[1], "minuteOne", "minuteMany") : "");
  }
  // The backup of this device, zipped and encrypted with the password, with a random session name of six characters
  async function sealBackup(password, files) {
    const zip = makeZip(files.map(([name, data]) => ({ name, data })));
    const bytes = await encryptBackup(new Uint8Array(await zip.arrayBuffer()), password);
    const session = Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => "0123456789abcdefghijklmnopqrstuvwxyz"[byte % 36]).join("");
    return { bytes, session };
  }
  // The codes of a sealed backup, each a QR code in byte mode. A normal code starts with WIRED2|session|index|count|.
  // A speed test code starts with WIRED3|session|index|count|fps|, so the other device knows the speed of its pass.
  function buildCodes(sealed, fps) {
    const { bytes, session } = sealed;
    const count = Math.max(1, Math.ceil(bytes.length / TRANSFER_CHUNK));
    const codes = [];
    for (let index = 0; index < count; index++) {
      const text = fps === null
        ? "WIRED2|" + session + "|" + (index + 1) + "|" + count + "|"
        : "WIRED3|" + session + "|" + (index + 1) + "|" + count + "|" + fps + "|";
      const head = new TextEncoder().encode(text);
      const part = bytes.subarray(index * TRANSFER_CHUNK, (index + 1) * TRANSFER_CHUNK);
      const frame = new Uint8Array(head.length + part.length);
      frame.set(head, 0);
      frame.set(part, head.length);
      codes.push(frame);
    }
    // Every code of a set has the same size: the largest code's size is used for all of them, so the pictures match
    let largest = 0;
    for (const code of codes) largest = Math.max(largest, makeQr(code).getModuleCount());
    /** @type {any} */ (codes).typeNumber = (largest - 17) / 4;
    return codes;
  }
  // A time in the form "9 min 13 sec", from a number of seconds
  function clockText(seconds) {
    const seconds2 = Math.max(0, Math.round(seconds));
    const match = Math.floor(seconds2 / 60);
    const rest = seconds2 % 60;
    if (match === 0) return t("secOnly").replace("{s}", String(rest));
    return t("minSec").replace("{m}", String(match)).replace("{s}", String(rest));
  }
  // typeNumber is the size of the code (1 to 40). 0 lets the library choose the smallest that fits.
  function makeQr(bytes, typeNumber = 0) {
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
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
    const moduleCount = qr.getModuleCount();
    const px = new Uint8Array(size * size);
    const start = Math.floor((size - moduleCount * scale) / 2);
    for (let row2 = 0; row2 < moduleCount; row2++) {
      for (let char = 0; char < moduleCount; char++) {
        if (!qr.isDark(row2, char)) continue;
        for (let year = 0; year < scale; year++) {
          const row = (start + row2 * scale + year) * size + start + char * scale;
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
        const script = document.createElement("script");
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load " + src));
        document.head.appendChild(script);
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
    // Cancel must be offered here: without it the user cannot stop before codes are made (null from askDialog means cancelled)
    const choice = await askDialog({ title: t("sendToDevice"), text: t("sendText"), checkLabel: null, passTwice: true, okLabel: t("showCodes"), cancel: true, minLength: 12, tooShort: t("useAtLeast12") });
    if (!choice) return;
    const made = await makeTransferCodes(choice.password, pick);
    if (!made) return;
    const { sealed, codes } = made;
    if (codes.length > 400 && !(await showNotice("confirm", t("confirmTransfer").replace("{n}", String(codes.length)).replace("{t}", durationText(codes.length / TRANSFER_START_FPS))))) return;
    scriptsOverlay.hidden = true; // the Files list is above the transfer screen, so it closes first
    const view = document.getElementById("transferView");
    const img = document.getElementById("transferImg");
    const count = document.getElementById("transferCount");
    const testInfo = document.getElementById("transferTestInfo");
    const play = document.getElementById("transferPlay");
    const testBtn = document.getElementById("transferTest");
    const gifBtn = document.getElementById("transferGif");
    const videoBtn = document.getElementById("transferVideo");
    const shareVideoBtn = document.getElementById("transferShareVideo");
    const fpsInput = document.getElementById("transferFps");
    const fpsValue = document.getElementById("transferFpsValue");
    const estimate = document.getElementById("transferEstimate");
    const avgKb = codes.reduce((sum, char) => sum + char.length, 0) / codes.length / 1000; // the average size of one code in KB
    let fps = TRANSFER_START_FPS;
    let index = 0;
    let timer = null;
    let testStep = -1; // -1 when no speed test runs, otherwise the step in TEST_SPEEDS
    let current = codes; // the codes on screen: the normal set, or the set of one speed test step
    let images = new Map(); // the picture of each code, made the first time it is shown
    const frameUrl = (index) => {
      if (!images.has(index)) images.set(index, codeImage(current[index], /** @type {any} */ (current).typeNumber));
      return images.get(index);
    };
    const render = () => {
      count.textContent = t("frameLine").replace("{i}", String(index + 1)).replace("{n}", String(current.length)).replace("{kb}", (fps * avgKb).toFixed(1)).replace("{t}", clockText(current.length / fps));
      fpsValue.textContent = fps + " fps";
      estimate.textContent = t(codes.length === 1 ? "wholeOne" : "wholeText").replace("{t}", durationText(codes.length / fps)).replace("{n}", String(codes.length));
      if (testStep >= 0) testInfo.textContent = t("testStep").replace("{k}", String(testStep + 1)).replace("{n}", String(TEST_SPEEDS.length)).replace("{f}", String(fps));
    };
    const show = (index2) => {
      // The end of a pass during a speed test moves on to the next speed
      if (index2 >= current.length && testStep >= 0) { nextStep(); return; }
      index = (index2 + current.length) % current.length;
      /** @type {HTMLVideoElement} */ (img).src = frameUrl(index);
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
      /** @type {HTMLInputElement} */ (fpsInput).value = String(fps);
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
      /** @type {HTMLInputElement} */ (fpsInput).value = String(fps);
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
      /** @type {HTMLInputElement} */ (gifBtn).disabled = true;
      gifBtn.textContent = t("preparingGif");
      try {
        await loadQrLibs();
        const size = (makeQr(codes[0], /** @type {any} */ (codes).typeNumber).getModuleCount() + 8) * TRANSFER_GIF_SCALE;
        const blob = await encodeGif(size, size, codes.length, Math.max(2, Math.round(100 / fps)), (index) => codePixels(makeQr(codes[index], /** @type {any} */ (codes).typeNumber), TRANSFER_GIF_SCALE, size));
        saveFile(blob, "wired-" + sealed.session + ".gif");
      } catch (err) {
        await showNotice("failure", t("couldNotMakeGif") + (err && err.message ? err.message : err));
      } finally {
        /** @type {HTMLInputElement} */ (gifBtn).disabled = false;
        gifBtn.textContent = t("downloadGif");
      }
    };
    // The first format this browser can record: MP4 first, then WebM. Null when no video can be recorded.
  const VIDEO_TYPES = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  function videoTypes() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return [];
    return VIDEO_TYPES.filter((match) => MediaRecorder.isTypeSupported(match));
  }
  // One full pass of the normal codes as a video, recorded in real time at the speed chosen now
    const saveVideo = async () => {
      const types = videoTypes();
      if (types.length === 0) {
        await showNotice("error", t("videoUnsupported"));
        return;
      }
      /** @type {HTMLInputElement} */ (videoBtn).disabled = true;
      videoBtn.textContent = t("preparingVideo");
      try {
        await loadQrLibs();
        const size = (makeQr(codes[0], /** @type {any} */ (codes).typeNumber).getModuleCount() + 8) * TRANSFER_VIDEO_SCALE;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx2 = canvas.getContext("2d");
        const pixels = ctx2.createImageData(size, size);
        // Some browsers refuse a format when the recorder starts, so the next format is tried
        let recorder = null;
        let mime = null;
        for (const match of types) {
          try {
            recorder = new MediaRecorder(canvas.captureStream(fps), { mimeType: match, videoBitsPerSecond: 8000000 });
            mime = match;
            break;
          } catch { /* try the next format */ }
        }
        if (!recorder) throw new Error(t("videoUnsupported"));
        const chunks = [];
        recorder.ondataavailable = (entry) => { if (entry.data && entry.data.size) chunks.push(entry.data); };
        const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
        recorder.start();
        const interval = 1000 / fps;
        const t0 = performance.now();
        for (let index = 0; index < codes.length; index++) {
          // Each code is drawn at its own time, so every code stays on screen for one frame time
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, t0 + index * interval - performance.now())));
          const px = codePixels(makeQr(codes[index], /** @type {any} */ (codes).typeNumber), TRANSFER_VIDEO_SCALE, size);
          const date = pixels.data;
          for (let part = 0; part < px.length; part++) {
            const value = px[part] ? 0 : 255;
            date[part * 4] = value;
            date[part * 4 + 1] = value;
            date[part * 4 + 2] = value;
            date[part * 4 + 3] = 255;
          }
          ctx2.putImageData(pixels, 0, 0);
        }
        await new Promise((resolve) => setTimeout(resolve, interval)); // the last code stays for one frame time too
        recorder.stop();
        await stopped;
        const ext = mime.startsWith("video/mp4") ? "mp4" : "webm";
        const videoBlob = new Blob(chunks, { type: mime.split(";")[0] });
        const videoName = "wired-" + sealed.session + "." + ext;
        saveFile(videoBlob, videoName);
        // Share the finished video straight away, without saving first: the share sheet lists apps such as TikTok, Instagram and YouTube.
        // iOS only opens the share sheet from a tap, and the recording has already taken several seconds, so the button sends the file on tap.
        const videoFile = new File([videoBlob], videoName, { type: videoBlob.type || mime });
        shareVideoBtn.hidden = !(navigator.canShare && navigator.canShare({ files: [videoFile] }));
        shareVideoBtn.onclick = async () => {
          try {
            await navigator.share({ files: [videoFile], title: "Wired video" });
          } catch (err) {
            if (!err || err.name !== "AbortError") await showNotice("failure", t("shareFailed")); // the share sheet was closed: nothing to report
          }
        };
      } catch (err) {
        await showNotice("failure", t("couldNotMakeVideo") + (err && err.message ? err.message : err));
      } finally {
        /** @type {HTMLInputElement} */ (videoBtn).disabled = false;
        videoBtn.textContent = t("downloadVideo");
      }
    };
    const saveFile = (blob, name) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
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
      if (testStep >= 0) { /** @type {HTMLInputElement} */ (fpsInput).value = String(fps); return; }
      fps = Number(/** @type {HTMLInputElement} */ (fpsInput).value);
      render();
      if (timer) start();
    };
    gifBtn.onclick = saveGif;
    videoBtn.onclick = saveVideo;
    document.getElementById("transferClose").onclick = close;
    view.hidden = false;
    gifBtn.hidden = true;
    videoBtn.hidden = true;
    shareVideoBtn.hidden = true;
    testInfo.hidden = true;
    /** @type {HTMLInputElement} */ (fpsInput).min = String(TRANSFER_MIN_FPS);
    /** @type {HTMLInputElement} */ (fpsInput).max = String(TRANSFER_MAX_FPS);
    /** @type {HTMLInputElement} */ (fpsInput).value = String(TRANSFER_START_FPS);
    show(0);
    start();
  }
  // Reads the codes with the camera. When all of them are here, the backup is restored like a backup file.
  // Joins the received parts of a transfer, in index order, into one byte array
  function joinCodeParts(parts) {
    const pieces = [...parts.keys()].sort((first, byte) => first - byte).map((index) => parts.get(index));
    const bytes = new Uint8Array(pieces.reduce((count, part) => count + part.length, 0));
    let at = 0;
    for (const part2 of pieces) { bytes.set(part2, at); at += part2.length; }
    return bytes;
  }
  // Reads the text header of a code: WIRED2|session|index|count| or WIRED3|session|index|count|fps|.
  // Returns null when the code is not a transfer code.
  function parseCodeHeader(frame) {
    const head = new TextDecoder().decode(frame.subarray(0, 48));
    const m2 = /^WIRED2\|([a-z0-9]{6})\|(\d+)\|(\d+)\|/.exec(head);
    const m3 = /^WIRED3\|([a-z0-9]{6})\|(\d+)\|(\d+)\|(\d+)\|/.exec(head);
    const match = m2 || m3;
    if (!match) return null;
    return { header: match[0], session: match[1], index: +match[2], total: +match[3], fps: m3 ? +match[4] : null };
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
      stream.getTracks().forEach((track) => track.stop());
      /** @type {HTMLVideoElement} */ (video).srcObject = null;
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
      for (const part of passes) {
        if (!part.ended || part.firstIndex !== 1) continue;
        const seconds = Math.max(0.001, (part.last - part.first) / 1000);
        const speed = part.seen.size > 1 ? (part.seen.size - 1) / seconds : 0;
        const li = document.createElement("li");
        li.textContent = t("passStats")
          .replace("{f}", part.fps ? part.fps + " fps" : t("speedNotMarked"))
          .replace("{r}", part.seen.size)
          .replace("{n}", String(count))
          .replace("{m}", String(count - part.seen.size))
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
        .replace("{k}", String(passes.length))
        .replace("{r}", pass.seen.size)
        .replace("{n}", String(count))
        .replace("{m}", String(pass.lastIndex - pass.seen.size));
    };
    const handle = (raw) => {
      const frame = Uint8Array.from(raw);
      const codeHeader = parseCodeHeader(frame);
      if (!codeHeader) return;
      const { fps, index, total } = codeHeader;
      // The first set of codes read is kept; another set on screen is ignored until the view is closed and opened again
      if (session === null) {
        session = codeHeader.session;
        count = total;
      } else if (codeHeader.session !== session) {
        status.textContent = t("anotherSet");
        return;
      }
      if (total !== count || index < 1 || index > count) return;
      note(index, fps);
      showLive();
      if (parts.has(index)) return;
      parts.set(index, Uint8Array.from(frame.subarray(codeHeader.header.length)));
      if (parts.size === 1) startedAt = Date.now();
      const elapsed = (Date.now() - startedAt) / 1000;
      const eta = parts.size >= 3 && parts.size < count ? " " + t("aboutLeft").replace("{t}", durationText((count - parts.size) * elapsed / parts.size)) : "";
      status.textContent = t("receivedText").replace("{k}", String(parts.size)).replace("{n}", String(count)) + eta;
      // With "only measure" checked, the backup is not restored, and the view stays open
      if (parts.size === count && !/** @type {HTMLInputElement} */ (document.getElementById("receiveMeasure")).checked) finish();
    };
    document.getElementById("receivePasses").replaceChildren();
    document.getElementById("receiveLive").textContent = "";
    view.hidden = false;
    status.textContent = t("lookingForCodes");
    /** @type {HTMLVideoElement} */ (video).srcObject = stream;
    try { await /** @type {HTMLVideoElement} */ (video).play(); } catch { /* the preview may start when the page is touched */ }
    const scan = () => {
      if (!running) return;
      if (/** @type {HTMLVideoElement} */ (video).readyState >= 2 && /** @type {HTMLVideoElement} */ (video).videoWidth) {
        // At most 640 px wide: enough to read a code, and much less work per frame
        const key = Math.min(1, 640 / /** @type {HTMLVideoElement} */ (video).videoWidth);
        canvas.width = Math.round(/** @type {HTMLVideoElement} */ (video).videoWidth * key);
        canvas.height = Math.round(/** @type {HTMLVideoElement} */ (video).videoHeight * key);
        ctx.drawImage(/** @type {HTMLVideoElement} */ (video), 0, 0, canvas.width, canvas.height);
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
  settingsView.addEventListener("click", (event) => {
    // The language row stays open so the menu can be used
    if (/** @type {Element} */ (event.target).closest(".langRow")) return;
    // The download opens in a new tab, so the settings page stays open
    if (/** @type {Element} */ (event.target).closest("a[download]")) return;
    // A link to another page of Wired: Settings stays open, so the back button returns to it
    if (/** @type {Element} */ (event.target).closest("a[href$='.html']")) return;
    if (/** @type {Element} */ (event.target).closest(".scriptGroup")) { settingsView.hidden = true; syncSettingsState(); }
  });
  document.getElementById("receiveDeviceBtn").addEventListener("click", openReceiveDevice);

  // Music files have their own picker, which accepts only audio files, so the Files browser opens and not the photo or music library
  const soundBtn = document.getElementById("soundBtn");
  const soundInput = document.getElementById("soundInput");
  soundBtn.addEventListener("click", () => soundInput.click());
  soundInput.addEventListener("change", async () => {
    const file = /** @type {HTMLInputElement} */ (soundInput).files && /** @type {HTMLInputElement} */ (soundInput).files[0];
    /** @type {HTMLInputElement} */ (soundInput).value = "";
    if (!file) return;
    if (currentPhoto || currentVideo || currentPdf || currentAudio) {
      setNotice(errorMsg, "error", t("onlyOneAttachment"));
      return;
    }
    await attachSound(file);
  });

  fileInput.addEventListener("change", async () => {
    const file = /** @type {HTMLInputElement} */ (fileInput).files && /** @type {HTMLInputElement} */ (fileInput).files[0];
    if (!file) return;
    /** @type {HTMLInputElement} */ (fileInput).value = "";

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
        /** @type {HTMLVideoElement} */ (previewVideo).src = videoSrc(dataUrl);
        if (thumb) /** @type {HTMLVideoElement} */ (previewVideo).poster = thumb;
        else {
          // No picture was made on upload: the first frame is made for the preview
          previewVideo.removeAttribute("poster");
          posterFor(dataUrl).catch(() => videoPlaceholder()).then((poster) => { if (currentVideo === dataUrl) /** @type {HTMLVideoElement} */ (previewVideo).poster = poster; }).catch(() => { /* the player shows its own */ });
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
        /** @type {HTMLVideoElement} */ (previewImage).src = currentPhoto;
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
    /** @type {HTMLVideoElement} */ (previewImage).src = "";
    updateState();
  });

  // Draft: the new post's text is kept for this browser tab, so a reload does not lose it.
  // Security note (CWE-312): this copy is plain text, so a time capsule is never kept here (its text is sealed in LainDB).
  // The draft is removed when the post is saved, and it is gone when the tab is closed (sessionStorage).
  let draftTimer = null;
  function saveDraftSoon() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try {
        const text = /** @type {HTMLInputElement} */ (messageBox).value;
        if (text.trim() && editIndex === null && !capsuleOf(text)) sessionStorage.setItem("composerDraft", text);
        else sessionStorage.removeItem("composerDraft");
      } catch { /* a draft is optional */ }
    }, 400);
  }
  function restoreDraftText() {
    try {
      const text = sessionStorage.getItem("composerDraft");
      if (text && !/** @type {HTMLInputElement} */ (messageBox).value) {
        /** @type {HTMLInputElement} */ (messageBox).value = text;
        updateState();
      }
    } catch { /* a draft is optional */ }
  }
  function forgetDraft() {
    clearTimeout(draftTimer);
    try { sessionStorage.removeItem("composerDraft"); } catch { /* a draft is optional */ }
  }
  messageBox.addEventListener("input", () => {
    updateState();
    saveDraftSoon();
  });

  // Saves the text box as a new post (the post button). An edited post is saved from the editor.
  function saveText() {
    const text = /** @type {HTMLInputElement} */ (messageBox).value.trim();
    if (!text && !currentPhoto && !currentVideo && !currentPdf && !currentAudio) return false;


    const entries = loadEntries();
    if (editIndex !== null && !entries[editIndex]) {
      setNotice(errorMsg, "error", t("postGone"));
      return false;
    }
    // A web card whose link was posted before: the user is told, and the post is still saved
    if (editIndex === null && webOnlyOf(text) && entries.some((item) => typeof item.text === "string" && item.text.trim() === text)) {
      showNotice("explain", t("webcardPostedBefore"));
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
        if (previousEntry && previousEntry.pinned) entry.pinned = true;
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
    return { text: /** @type {HTMLInputElement} */ (messageBox).value, editIndex: editIndex, photo: currentPhoto, video: currentVideo, videoThumb: currentVideoThumb, pdf: currentPdf, pdfName: currentPdfName, audio: currentAudio, audioMeta: currentAudioMeta };
  }
  // Puts a draft back after a failed save; an edited post goes back into the editor
  function restoreDraft(date) {
    editIndex = date.editIndex;
    /** @type {HTMLInputElement} */ (messageBox).value = date.text;
    currentPhoto = date.photo;
    currentVideo = date.video;
    currentVideoThumb = date.videoThumb;
    currentPdf = date.pdf;
    currentPdfName = date.pdfName;
    currentAudio = date.audio;
    currentAudioMeta = date.audioMeta;
    if (currentVideoThumb) /** @type {HTMLVideoElement} */ (previewVideo).poster = currentVideoThumb;
    else previewVideo.removeAttribute("poster");
    previewPdfName.textContent = currentPdfName;
    previewPdfBox.style.display = currentPdf ? "block" : "none";
    showAudioPreview(currentAudioMeta);
    if (currentVideo) {
      /** @type {HTMLVideoElement} */ (previewVideo).src = videoSrc(currentVideo);
      previewVideoBox.style.display = "block";
    } else {
      previewVideoBox.style.display = "none";
      previewVideo.removeAttribute("src");
    }
    if (currentPhoto) {
      /** @type {HTMLVideoElement} */ (previewImage).src = currentPhoto;
      preview.style.display = "block";
    } else {
      preview.style.display = "none";
      /** @type {HTMLVideoElement} */ (previewImage).src = "";
    }
    updateState();
    if (editIndex !== null) openEditor(date.text);
  }

  // Empties the text box and the attachments and leaves the edit mode
  function clearComposer() {
    editIndex = null;
    forgetDraft();
    /** @type {HTMLInputElement} */ (messageBox).value = "";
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
    /** @type {HTMLVideoElement} */ (previewImage).src = "";
    previewVideoBox.style.display = "none";
    previewVideo.removeAttribute("src");
    updateState();
  }

  sendBtn.addEventListener("click", () => {
    if (editIndex !== null) return; // an edited post is saved from the editor
    saveText();
  });

  updateState();
  // A link from the Save to Wired userscript (or any page that opens Wired with ?link=...) goes into the start text box as a new line.
  // Only http and https links are used, the length is capped, and the parameter is removed from the address bar.
  // Nothing is posted: the user still presses Post. Safety: the value is a plain text value and is never written as HTML.
  (function takeLinkFromAddress() {
    const params = new URLSearchParams(location.search);
    if (!params.has("link")) return;
    const raw = (params.get("link") || "").trim().slice(0, 2000);
    try { history.replaceState(null, "", location.pathname); } catch { /* the address bar keeps the parameter; the link is still used */ }
    let url;
    try { url = new URL(raw); } catch { return; }
    // Only https links are accepted here. Plain http is refused, so the link cannot point to an unencrypted page.
    if (url.protocol !== "https:") return;
    const box = /** @type {HTMLTextAreaElement} */ (messageBox);
    const current = box.value.replace(/\s+$/, "");
    box.value = (current ? current + "\n" : "") + url.href;
    autoResizeComposer();
    updateState();
    saveDraftSoon();
    messageBox.focus();
  })();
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
      else if (value.data instanceof ArrayBuffer || ArrayBuffer.isView(value.data)) blob = new Blob([value.data], { type: value.mime || "" });
      if (!blob) continue;
      await LainDB.put(name, await sealedMedia(blob, value.mime || blob.type), "lm").catch(() => { /* kept as it is */ });
    }
  }
  // The posts are shown once LainDB has loaded the media
  // If IndexedDB never answers (seen on iPhone), the posts cannot load and saving stays blocked forever.
  // After a few seconds the page reloads, at most twice per session, and then a message says what to do.
  // Nothing is written in this state, so no post can be lost or split between two stores.
  // Asks iOS to keep this site's data (where the browser supports it). iOS may still clear data of a site not opened for about a week.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* not supported: nothing to do */ });
  const LAIN_DB_WAIT_MS = 6000;
  const dbAnswer = Promise.race([LainDB.ready, new Promise((resolve) => setTimeout(() => resolve({ error: "timeout" }), LAIN_DB_WAIT_MS))]);
  dbAnswer.then(async (rows) => {
    if (rows && !Array.isArray(rows)) {
      // rows is an error object here (or the timeout): the browser error name is shown so the cause can be reported
      const errorName = rows.error;
      let tries = 0;
      try { tries = Number(sessionStorage.getItem("lainDbTries")) || 0; } catch { /* storage blocked: no automatic reload */ }
      if (tries < 2) {
        try { sessionStorage.setItem("lainDbTries", String(tries + 1)); } catch { /* ignored */ }
        setNotice(errorMsg, "explain", t("storageRetry"));
        setTimeout(() => location.reload(), 1500);
      } else {
        storageStuckText = t("storageStuck") + " (" + errorName + ")";
        setNotice(errorMsg, "failure", storageStuckText);
      }
      return;
    }
    try { sessionStorage.removeItem("lainDbTries"); } catch { /* ignored */ }
    if (rows) {
      mediaOk = true;
      // These are clean-up steps. If one of them fails, the posts must still load, so the error is ignored here.
      try {
        await moveMediaToBlobs(rows);
        await sealTextFiles();
      } catch {
        /* the posts still load; the clean-up runs again next time */
      }
      for (const [key, value] of rows) {
        // One retry, because a single failed read is often temporary. A record that still fails is logged with its key.
        let blob = await openMediaRecord(value).catch(() => null);
        if (!(blob instanceof Blob)) blob = await openMediaRecord(value).catch(() => null);
        if (blob instanceof Blob) addMedia(key, blob);
        else console.error("media could not be opened:", key);
      }
    }
    try {
      await startPosts(rows);
    } catch {
      postsBackend = "local";
    }
    renderList();
    restoreDraftText();
    if (loadEntries().length && backupReminderDue()) setNotice(errorMsg, "explain", t("backupReminder"));
  });
