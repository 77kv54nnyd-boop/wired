/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure export-formatting helpers shared by Wired and Node tests.
(function (root) {
  "use strict";
  const PAGE_BREAK = "---page---";
  const PDF_PAGE_BREAK = "\f";

  // Returns the localized validation message for the selected EPUB store metadata.
  // Translation stays with the caller so this helper remains browser-independent.
  function epubProblem(blog, translate) {
    if (!blog || !blog.epub) return translate("epubNeedsHeader");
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
    return unique.length ? translate("epubMissingFields") + " " + unique.join(", ") : "";
  }

  function exportBaseName(blog) {
    return blog && blog.file ? blog.file : "wired-article";
  }

  // The credit line at the end of an export; year is injectable for deterministic tests.
  function exportCredit(blog, year = new Date().getFullYear()) {
    const author = blog && blog.author ? blog.author.replace(/^@/, "") : "";
    return "Exported by Wired \u00A9 " + year + (author ? " by @" + author : "");
  }

  // renderedParts contains the plain-text blocks already produced by the LainScript renderer.
  // Keeping rendering outside this module makes the formatting and page-break handling browser-independent.
  function exportPlainLines(bodyText, blog, renderedParts, blogDateTimeText) {
    const lines = [];
    if (blog) lines.push(blog.title, blog.author + " · " + blogDateTimeText, "");
    const parts = [[]];
    for (const row of bodyText.split("\n")) {
      if (row.trim() === PAGE_BREAK) parts.push([]);
      else parts[parts.length - 1].push(row);
    }
    parts.forEach((rows, n) => {
      if (n > 0) lines.push(PDF_PAGE_BREAK);
      const blocks = renderedParts && renderedParts[n] && renderedParts[n].length
        ? renderedParts[n]
        : [rows.join("\n")];
      blocks.forEach((block, i) => {
        if (i > 0) lines.push("");
        lines.push(...String(block).split("\n"));
      });
    });
    return lines;
  }

  function escapeExportHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Wraps text lines at the requested width. Page-break markers pass through unchanged.
  function wrapPdfLines(lines, width) {
    if (!Number.isInteger(width) || width < 1) throw new RangeError("width must be a positive integer");
    const out = [];
    for (const line of lines) {
      if (line === PDF_PAGE_BREAK) { out.push(line); continue; }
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

  function docxParagraph(line) {
    if (line === PDF_PAGE_BREAK) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    return '<w:p><w:r><w:t xml:space="preserve">' + escapeExportHtml(line) + '</w:t></w:r></w:p>';
  }

  const api = Object.freeze({
    PAGE_BREAK,
    PDF_PAGE_BREAK,
    exportBaseName,
    exportCredit,
    epubProblem,
    exportPlainLines,
    escapeExportHtml,
    wrapPdfLines,
    docxParagraph
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainExport = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
