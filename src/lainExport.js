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
    const pdfText = (line) => line.replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/[\\()]/g, "\\  const api = Object.freeze({");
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

  const api = Object.freeze({
    PAGE_BREAK,
    PDF_PAGE_BREAK,
    exportBaseName,
    exportCredit,
    epubProblem,
    exportPlainLines,
    escapeExportHtml,
    wrapPdfLines,
    docxParagraph,
    buildPdf
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainExport = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
