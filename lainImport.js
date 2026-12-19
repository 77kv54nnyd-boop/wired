/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Browser-independent DOCX and EPUB to Lain-text conversion.
// Browser callers inject DOMParser adapters; archive reading is injected as well.
(function (root) {
  "use strict";

  const PAGE_BREAK = "---page---";
  const IMPORT_EXPANDED = 20 * 1024 * 1024;
  const WORD_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const BLOCKS = "p,h1,h2,h3,h4,h5,h6,li,pre,blockquote";

  function requireParser(doc) {
    if (!doc || (typeof doc.getElementsByTagName === "function" &&
        doc.getElementsByTagName("parsererror").length)) throw new Error("bad xml");
    return doc;
  }

  function normalizeArchivePath(path) {
    if (typeof path !== "string" || !path || path.startsWith("/") ||
        path.includes("\\") || /[\u0000-\u001f\u007f]/.test(path)) throw new Error("bad path");
    const parts = [];
    for (const part of path.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!parts.length) throw new Error("path outside archive");
        parts.pop();
      } else {
        let decoded;
        try { decoded = decodeURIComponent(part); } catch { throw new Error("bad path encoding"); }
        if (!decoded || decoded === "." || decoded === ".." || decoded.includes("/") ||
            decoded.includes("\\") || /[\u0000-\u001f\u007f]/.test(decoded)) throw new Error("bad path");
        parts.push(decoded);
      }
    }
    if (!parts.length) throw new Error("bad path");
    return parts.join("/");
  }

  function resolvePackageReference(packagePath, href) {
    if (typeof href !== "string" || !href.trim() || href.startsWith("/") ||
        href.includes(String.fromCharCode(92)) || /[\\u0000-\\u001f\\u007f]/.test(href)) throw new Error("bad package reference");
    let url;
    try { url = new URL(href, "https://epub.invalid/" + packagePath); }
    catch { throw new Error("bad package reference"); }
    if (url.origin !== "https://epub.invalid" || url.search || url.hash ||
        /^[a-z][a-z0-9+.-]*:/i.test(href)) throw new Error("external package reference");
    const parts = packagePath.split("/").filter(Boolean);
    for (const raw of href.split("/")) {
      if (!raw || raw === ".") continue;
      let part;
      try { part = decodeURIComponent(raw); } catch { throw new Error("bad path encoding"); }
      if (!part || part.includes("/") || part.includes(String.fromCharCode(92)) ||
          /[\\u0000-\\u001f\\u007f]/.test(part)) throw new Error("bad package reference");
      if (part === ".") continue;
      if (part === "..") {
        if (!parts.length) throw new Error("path outside archive");
        parts.pop();
      } else parts.push(part);
    }
    if (!parts.length) throw new Error("bad package reference");
    return parts.join("/");
  }

  function makeApi(readZip) {
    if (typeof readZip !== "function") throw new TypeError("readZip is required");

    async function unpack(bytes, translate) {
      if (!(bytes instanceof Uint8Array)) throw new TypeError("bytes must be a Uint8Array");
      return readZip(bytes, IMPORT_EXPANDED, translate);
    }

    async function docxToLainText(bytes, options = {}) {
      const parseXml = options.parseXml;
      if (typeof parseXml !== "function") throw new TypeError("parseXml is required");
      const files = await unpack(bytes, options.translate);
      const xml = files.get("word/document.xml");
      if (!xml) throw new Error("no document part");
      const doc = requireParser(parseXml(new TextDecoder().decode(xml)));
      const lines = [];
      for (const para of Array.from(doc.getElementsByTagNameNS(WORD_NS, "p"))) {
        let line = "";
        let pageBreak = false;
        for (const node of Array.from(para.getElementsByTagNameNS(WORD_NS, "*"))) {
          if (node.localName === "t") line += node.textContent;
          else if (node.localName === "tab") line += "\t";
          else if (node.localName === "br" && node.getAttributeNS(WORD_NS, "type") === "page") pageBreak = true;
        }
        if (pageBreak) lines.push(PAGE_BREAK);
        lines.push(line.replace(/\s+$/, ""));
      }
      return lines.join("\n").trim();
    }

    async function epubToLainText(bytes, options = {}) {
      const parseXml = options.parseXml;
      const parseHtml = options.parseHtml;
      if (typeof parseXml !== "function" || typeof parseHtml !== "function") {
        throw new TypeError("parseXml and parseHtml are required");
      }
      const files = await unpack(bytes, options.translate);
      const read = (name) => {
        const data = files.get(name);
        if (!data) throw new Error("missing part");
        return new TextDecoder().decode(data);
      };
      const container = requireParser(parseXml(read("META-INF/container.xml")));
      const rootfiles = Array.from(container.getElementsByTagNameNS("*", "rootfile"));
      const rootfile = rootfiles.find((item) => item.getAttribute("full-path"));
      if (!rootfile) throw new Error("no package");
      const opfPath = normalizeArchivePath(rootfile.getAttribute("full-path"));
      const opf = requireParser(parseXml(read(opfPath)));
      const dir = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
      const manifest = new Map();
      for (const item of Array.from(opf.getElementsByTagNameNS("*", "item"))) {
        const id = item.getAttribute("id");
        const href = item.getAttribute("href");
        if (!id || !href || manifest.has(id)) throw new Error("bad manifest");
        manifest.set(id, href);
      }
      const lines = [];
      let chapter = 0;
      for (const ref of Array.from(opf.getElementsByTagNameNS("*", "itemref"))) {
        const idref = ref.getAttribute("idref") || "";
        if (!manifest.has(idref)) throw new Error("missing spine item");
        let path;
        try { path = resolvePackageReference(dir, manifest.get(idref)); }
        catch { throw new Error("bad spine reference"); }
        const part = files.get(path);
        if (!part) continue; // Preserve the established behavior: absent chapter resources are skipped.
        if (chapter++ > 0) lines.push(PAGE_BREAK);
        const page = parseHtml(new TextDecoder().decode(part));
        for (const el of Array.from(page.body ? page.body.querySelectorAll(BLOCKS) : [])) {
          if (el.parentElement && el.parentElement.closest(BLOCKS)) continue;
          lines.push(el.textContent.replace(/\s+/g, " ").trim());
        }
      }
      return lines.join("\n").trim();
    }

    return Object.freeze({ PAGE_BREAK, IMPORT_EXPANDED, docxToLainText, epubToLainText });
  }

  const api = Object.freeze({ PAGE_BREAK, IMPORT_EXPANDED, create: makeApi });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainImport = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
