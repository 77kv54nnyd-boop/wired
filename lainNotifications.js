/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure parser for the optional Notification header in a LainScript post.
(function (root) {
  "use strict";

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

  const api = Object.freeze({ notificationOf });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainNotifications = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
