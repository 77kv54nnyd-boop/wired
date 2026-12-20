// @ts-nocheck: this is a service worker; its global names are not in the page's type declarations
// Service worker: lets Wired open without internet after the first visit.
// Security note: it answers only requests to this same site and stores only the app's own files.
// Posts are never stored here; they stay in LainDB (IndexedDB) on this device.
// Files are fetched from the network first, so a new version is used as soon as the device is online.
const CACHE = "wired-0.1.521";
const FILES = [
  "wired.html", "wired.js", "icon-192.png", "icon-512.png", "manifest.json", "lainSw.js", "lain.js", "lain.css", "lai18n.js", "lainRegex.js", "lainIcons.js",
  "lainFrame.js", "lainTheme.js", "lainGif.js", "lainFold.js", "lainFeedPage.js", "lainQR.js", "lainQRCode.js",
  "lainpdf.mjs", "lainpdf.worker.mjs", "stats.html", "stats.js", "disclaimer.html", "feed.html",
  "doc.html", "doc.de.html", "doc.es.html", "doc.fr.html", "doc.nl.html", "doc.pt.html",
  "faq.html", "faq.de.html", "faq.es.html", "faq.fr.html", "faq.nl.html", "faq.pt.html",
  // The Lain packages (mods): the list and the packages, so the Lain Package Manager works offline.
  // A package added to mods/ later must be listed here too.
  "mods/index.txt", "mods/blog.lpm", "mods/epub.lpm", "mods/mail.lpm", "mods/mood.lpm", "mods/notification.lpm", "mods/openmon.lpm", "mods/links.lpm", "mods/todo.lpm"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // A file that cannot be read now is skipped; it is fetched the next time the device is online
    await Promise.all(FILES.map((file) => cache.add(file).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Old versions of the app are removed, so only one copy is kept
    for (const key of await caches.keys()) {
      if (key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request);
      if (fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
      return fresh;
    } catch {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      // A page the device has not seen opens the start page, so the app still works
      if (request.mode === "navigate") return cache.match("wired.html");
      return Response.error();
    }
  })());
});
