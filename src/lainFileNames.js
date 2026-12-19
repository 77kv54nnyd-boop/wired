/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure filename generation for LainFiles.
(function (root) {
  "use strict";

  function lsNameNow(usedNames, ext = ".ltext", date = new Date()) {
    const p2 = (count) => String(count).padStart(2, "0");
    const base = p2(date.getDate()) + p2(date.getMonth() + 1) + date.getFullYear() + p2(date.getHours()) + p2(date.getMinutes()) + p2(date.getSeconds());
    let name = base + ext;
    for (let count = 2; usedNames.has(name); count++) name = base + "-" + count + ext;
    usedNames.add(name);
    return name;
  }

  const api = Object.freeze({ lsNameNow });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainFileNames = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
