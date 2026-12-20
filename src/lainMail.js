/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure mail-link formatting helper.
(function (root) {
  "use strict";

  function mailLinkOf(mail) {
    return "mailto:" + encodeURIComponent(mail.to) + "?subject=" + encodeURIComponent(mail.subject) + "&body=" + encodeURIComponent(mail.body);
  }

  const api = Object.freeze({ mailLinkOf });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainMail = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
