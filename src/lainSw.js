// Registers the service worker (sw.js) that lets Wired open without internet after the first visit.
// It is a separate file because the page's security policy blocks inline scripts.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => { /* offline reading is optional */ });
}
