/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// LainSearch: browser-independent query matching for Wired posts.
// DOM rendering and capsule-lock checks are injected by the page.
(function (root) {
  "use strict";
  function normalizeQuery(query) {
    return String(query || "").trim().toLowerCase();
  }
  function matchesEntry(entry, query, options = {}) {
    if (!entry || typeof entry !== "object") return false;
    if (options.onlyEdited && !entry.edited) return false;
    if (typeof options.isLocked === "function" && options.isLocked(entry.text)) return false;
    if (!query) return true;
    const visibleText = typeof options.visibleText === "function" ? options.visibleText(entry.text) : (entry.text || "");
    const pdfWords = entry.pdf ? " open pdf " + (entry.pdfName || "") : "";
    const audioWords = entry.audio ? " " + [entry.audioTitle, entry.audioArtist, entry.audioAlbum].filter(Boolean).join(" ") : "";
    const content = ((entry.time || "") + " " + visibleText + " " + (entry.emojis || []).join(" ") + pdfWords + audioWords).toLowerCase();
    return content.includes(query);
  }
  const api = Object.freeze({ normalizeQuery, matchesEntry });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainSearch = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
