/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure Wired text, URL, filename-ordering and size-formatting helpers.
(function (root) {
  "use strict";

  // Accept only absolute HTTPS URLs with a real host and no embedded credentials.
  // Reject control characters before URL parsing because WHATWG URL parsing can silently strip them.
  function safeWebUrl(text) {
    if (typeof text !== "string" || /[\\u0000-\\u001f\\u007f\\\\]/.test(text)) return "";
    try {
      const url = new URL(text.trim());
      return url.protocol === "https:" && !!url.hostname && !url.username && !url.password ? url.href : "";
    } catch (err) {
      return "";
    }
  }

  // Feed item permalinks must resolve to github.com itself, not a lookalike or credential-prefixed host.
  function safeGitHubUrl(text) {
    const safe = safeWebUrl(text);
    if (!safe) return "";
    try {
      const url = new URL(safe);
      return url.hostname.toLowerCase() === "github.com" ? url.href : "";
    } catch (err) {
      return "";
    }
  }

  function symbolsText(text) {
    return text.replace(/\((c|r|tm)\)/gi, (match, name) => ({ c: "©", r: "®", tm: "™" })[name.toLowerCase()]);
  }

  function lsSortKey(name) {
    return name.slice(4, 8) + name.slice(2, 4) + name.slice(0, 2) + name.slice(8);
  }

  function capitalized(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

  function sizeText(bytes) {
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + " GB";
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1e3)) + " KB";
  }

  const api = Object.freeze({ safeWebUrl, safeGitHubUrl, symbolsText, lsSortKey, sizeText, capitalized });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainUtils = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
