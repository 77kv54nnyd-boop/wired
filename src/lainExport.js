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

  // Splits source text into pages without requiring browser APIs.
  function splitExportPages(bodyText) {
    const pages = [[]];
    for (const row of bodyText.split("\n")) {
      if (row.trim() === PAGE_BREAK) pages.push([]);
      else pages[pages.length - 1].push(row);
    }
    return pages;
  }

  // renderedParts contains the plain-text blocks already produced by the LainScript renderer.
  // Keeping rendering outside this module makes the formatting and page-break handling browser-independent.
  function exportPlainLines(bodyText, blog, renderedParts, blogDateTimeText) {
    const lines = [];
    if (blog) lines.push(blog.title, blog.author + " · " + blogDateTimeText, "");
    const parts = splitExportPages(bodyText);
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


  // Portable Markdown for the article body. Normalize footnote identifiers to
  // conservative labels while leaving LainScript code blocks untouched.
  function exportMarkdown(bodyText) {
    const lines = String(bodyText || "").replace(/\\r\\n?/g, "\\n").split("\\n");
    const codeLine = new Array(lines.length).fill(false);
    const definitionLines = new Map();
    const definitions = new Map();
    const references = [];
    let inCode = false;
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed === "{{") { codeLine[i] = true; inCode = true; continue; }
      if (trimmed === "}}") { codeLine[i] = true; inCode = false; continue; }
      if (inCode) { codeLine[i] = true; continue; }
      const def = /^\\[\\^([^\\s\\]]+)\\]:/.exec(lines[i]);
      if (def) {
        if (!definitions.has(def[1])) {
          definitions.set(def[1], i);
          definitionLines.set(i, def[1]);
        }
        continue;
      }
      for (const match of lines[i].matchAll(/\\[\\^([^\\s\\]]+)\\]/g)) references.push(match[1]);
    }
    const ids = [];
    for (const id of references) if (definitions.has(id) && !ids.includes(id)) ids.push(id);
    for (const id of definitions.keys()) if (!ids.includes(id)) ids.push(id);
    const renamed = new Map(ids.map((id, i) => [id, "fn-" + (i + 1)]));
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      if (codeLine[i]) { out.push(lines[i]); continue; }
      const id = definitionLines.get(i);
      if (id) out.push(lines[i].replace(/^\\[\\^([^\\s\\]]+)\\]:/, "[^" + renamed.get(id) + "]:"));
      else out.push(lines[i].replace(/\\[\\^([^\\s\\]]+)\\]/g, (whole, ref) => renamed.has(ref) ? "[^" + renamed.get(ref) + "]" : whole));
    }
    return out.join("\\n");
  }

  // Self-contained responsive stylesheet for exported article HTML.
  function articleCss() {
    return "*,*::before,*::after{box-sizing:border-box}html{width:100%;max-width:100%;overflow-x:hidden}"
      + "body{font:17px/1.5 -apple-system,system-ui,sans-serif;width:100%;max-width:680px;margin:0 auto;padding:24px 16px;color:#111;background:#fff;overflow-wrap:anywhere}"
      + "h1{font-size:28px;margin:0 0 4px}header p{color:#666;margin:0 0 24px}a{color:#f29650;overflow-wrap:anywhere}"
      + "figure{margin:0 0 20px;max-width:100%}img,video,iframe,canvas,svg{max-width:100%;height:auto}audio{max-width:100%}"
      + ".md-line{margin:0 0 .6em;min-width:0;max-width:100%;overflow-wrap:anywhere}.md-heading{font-weight:700;margin:.9em 0 .4em}"
      + ".md-h1{font-size:1.6em}.md-h2{font-size:1.35em}.md-h3,.md-h4{font-size:1.1em}"
      + ".md-quote{border-left:3px solid #f29650;padding-left:12px;color:#555;min-width:0;overflow-wrap:anywhere}"
      + ".md-code,pre,code{max-width:100%;background:#f2f2f2;border-radius:8px;padding:10px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}"
      + "pre{overflow-x:auto}table{display:block;max-width:100%;overflow-x:auto}.md-rule{border:0;border-top:1px solid #ddd;margin:1em 0}sup{font-size:.75em}"
      + ".md-footnotes{margin-top:24px;padding-top:10px;border-top:1px solid #ddd;font-size:.9em;max-width:100%}"
      + ".md-fnitem{display:flex;gap:6px;margin:6px 0;min-width:0}.md-fnbody{flex:1;min-width:0;overflow-wrap:anywhere}.md-fnbody p{margin:0 0 6px}"
      + "footer{margin-top:32px;color:#666;font-size:.85em}"
      + "@media(max-width:600px){body{padding:16px 12px;font-size:16px}h1{font-size:1.65rem}figure img{width:auto;max-width:100%}}"
      + "@media(prefers-color-scheme:dark){body{background:#111;color:#eee}header p,footer,.md-quote{color:#aaa}.md-code,pre,code{background:#222}.md-footnotes,.md-rule{border-color:#333}}";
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
    const pdfText = (line) => line.replace(/[^\x20-\x7e\xa0-\xff]/g, "?").replace(/[\\()]/g, "\\$&");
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


  function buildZip(entries) {
    const crcTable = [];
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
    const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const encoder = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name), crc = crc32(entry.bytes);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true); local.setUint16(10, 0, true); local.setUint16(12, 0x21, true);
      local.setUint32(14, crc, true); local.setUint32(18, entry.bytes.length, true); local.setUint32(22, entry.bytes.length, true);
      local.setUint16(26, name.length, true); local.setUint16(28, 0, true);
      parts.push(new Uint8Array(local.buffer), name, entry.bytes);
      const head = new DataView(new ArrayBuffer(46));
      head.setUint32(0, 0x02014b50, true); head.setUint16(4, 20, true); head.setUint16(6, 20, true); head.setUint16(8, 0x0800, true);
      head.setUint16(10, 0, true); head.setUint16(12, 0, true); head.setUint16(14, 0x21, true);
      head.setUint32(16, crc, true); head.setUint32(20, entry.bytes.length, true); head.setUint32(24, entry.bytes.length, true);
      head.setUint16(28, name.length, true); head.setUint32(42, offset, true);
      central.push(new Uint8Array(head.buffer), name); offset += 30 + name.length + entry.bytes.length;
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)];
    const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
    let at = 0; for (const part of all) { out.set(part, at); at += part.length; }
    return out;
  }
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const DOCX_PICTURE_MAX = 5486400;
  function docxPicture(picture) {
    const width = picture.width * 9525, height = picture.height * 9525;
    const scale = Math.min(1, DOCX_PICTURE_MAX / width), cx = Math.round(width * scale), cy = Math.round(height * scale);
    return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>'
      + '<wp:docPr id="1" name="Picture 1"/><wp:cNvGraphicFramePr/>'
      + '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
      + '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="image1.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>'
      + '<pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
      + '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
      + '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  function buildDocx(lines, picture) {
    const body = (picture ? docxPicture(picture) : "") + lines.map(docxParagraph).join("");
    const docXml = XML_HEAD + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
      + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
      + ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + body
      + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const types = XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + (picture ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '')
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    const rootRels = XML_HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    const docRels = XML_HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.jpeg"/></Relationships>';
    const enc = (text) => new TextEncoder().encode(text);
    const entries = [{ name: "[Content_Types].xml", bytes: enc(types) }, { name: "_rels/.rels", bytes: enc(rootRels) }, { name: "word/document.xml", bytes: enc(docXml) }];
    if (picture) entries.push({ name: "word/_rels/document.xml.rels", bytes: enc(docRels) }, { name: "word/media/image1.jpeg", bytes: picture.bytes });
    return buildZip(entries);
  }


  // Browser-independent EPUB 3 package generator; environment-specific inputs are injectable for tests.
  function buildEpub(lines, picture, blog, base, options = {}) {
    const epub = blog && blog.epub ? blog.epub : {};
    const lang = epub.language || (options.documentLanguage || "en").replace(/[^A-Za-z-]/g, "") || "en";
    const title = escapeExportHtml(blog ? blog.title : base);
    const author = blog && blog.author ? escapeExportHtml(blog.author.replace(/^@/, "")) : "";
    const paragraphs = lines.map((line) => (line === PDF_PAGE_BREAK ? '<div class="pagebreak"></div>' : line.trim() ? "<p>" + escapeExportHtml(line) + "</p>" : "")).join("\n");
    const image = picture ? '<p><img src="image.jpeg" alt=""/></p>\n' : "";
    const chapter = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>' + title
      + '</title><style>body{writing-mode:horizontal-tb;font-family:serif;line-height:1.5}img{max-width:100%;height:auto}.pagebreak{page-break-before:always}</style></head>\n<body>\n' + image + paragraphs + '\n</body>\n</html>\n';
    const nav = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>' + title
      + '</title></head>\n<body><nav epub:type="toc" id="toc"><ol><li><a href="copyright.xhtml">Copyright</a></li><li><a href="text.xhtml">' + title + '</a></li></ol></nav></body>\n</html>\n';
    const now = options.now === undefined ? new Date() : new Date(options.now);
    const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : null;
    const id = epub.isbn ? "urn:isbn:" + epub.isbn : "urn:uuid:" + (options.identifier || (cryptoApi && cryptoApi.randomUUID
      ? cryptoApi.randomUUID() : now.getTime().toString(16) + "-" + Math.random().toString(16).slice(2)));
    const modified = now.toISOString().replace(/\.\d{3}Z$/, "Z");
    const appVersion = options.appVersion || "unknown";
    const mark = "<!-- Epub created with Wired " + appVersion + " (c) by Robert J. Tomsons, " + now.getFullYear() + " -->\n";
    const rawAuthor = blog && blog.author ? blog.author.replace(/^@/, "") : "";
    const rightsText = epub.rights || ("Copyright \u00A9 " + now.getFullYear() + (rawAuthor ? " " + rawAuthor : "") + ". All rights reserved.");
    const copyrightPage = XML_HEAD + '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + lang + '" lang="' + lang + '">\n<head><meta charset="utf-8"/><title>Copyright</title>'
      + '<style>body{writing-mode:horizontal-tb;font-family:serif;line-height:1.5}</style></head>\n<body>\n<section epub:type="copyright-page"><p>' + escapeExportHtml(rightsText) + '</p></section>\n</body>\n</html>\n';
    const ncx = XML_HEAD + '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + escapeExportHtml(id) + '"/></head>'
      + '<docTitle><text>' + title + '</text></docTitle><navMap><navPoint id="np0" playOrder="1"><navLabel><text>Copyright</text></navLabel><content src="copyright.xhtml"/></navPoint><navPoint id="np1" playOrder="2"><navLabel><text>' + title + '</text></navLabel><content src="text.xhtml"/></navPoint></navMap></ncx>\n';
    const opf = XML_HEAD + mark + '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="' + lang + '">\n'
      + '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">' + id + '</dc:identifier><dc:title id="maintitle">' + title + '</dc:title>'
      + (epub.subtitle ? '<dc:title id="subtitle">' + escapeExportHtml(epub.subtitle) + '</dc:title><meta refines="#subtitle" property="title-type">subtitle</meta>' : '')
      + '<dc:language>' + lang + '</dc:language>' + (author ? '<dc:creator>' + author + '</dc:creator>' : '')
      + (epub.publisher ? '<dc:publisher>' + escapeExportHtml(epub.publisher) + '</dc:publisher>' : '')
      + (epub.description ? '<dc:description>' + escapeExportHtml(epub.description) + '</dc:description>' : '')
      + [epub.category].concat(epub.keywords || []).filter(Boolean).map((s) => '<dc:subject>' + escapeExportHtml(s) + '</dc:subject>').join('')
      + (epub.rights ? '<dc:rights>' + escapeExportHtml(epub.rights) + '</dc:rights>' : '')
      + (epub.originalDate ? '<dc:date>' + escapeExportHtml(epub.originalDate) + '</dc:date>' : '')
      + '<meta property="dcterms:modified">' + modified + '</meta></metadata>\n<manifest>'
      + '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
      + '<item id="copyright" href="copyright.xhtml" media-type="application/xhtml+xml"/>'
      + '<item id="text" href="text.xhtml" media-type="application/xhtml+xml"/>'
      + '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>'
      + (picture ? '<item id="image" href="image.jpeg" media-type="image/jpeg" properties="cover-image"/>' : '')
      + '</manifest>\n<spine toc="ncx"><itemref idref="copyright"/><itemref idref="text"/></spine>\n</package>\n';
    const container = XML_HEAD + '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>'
      + '<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';
    const enc = (text) => new TextEncoder().encode(text);
    const entries = [{ name: "mimetype", bytes: enc("application/epub+zip") }, { name: "META-INF/container.xml", bytes: enc(container) },
      { name: "OEBPS/content.opf", bytes: enc(opf) }, { name: "OEBPS/nav.xhtml", bytes: enc(nav) }, { name: "OEBPS/toc.ncx", bytes: enc(ncx) }, { name: "OEBPS/copyright.xhtml", bytes: enc(copyrightPage) }, { name: "OEBPS/text.xhtml", bytes: enc(chapter) }];
    if (picture) entries.push({ name: "OEBPS/image.jpeg", bytes: picture.bytes });
    return buildZip(entries);
  }

  const api = Object.freeze({
    PAGE_BREAK,
    PDF_PAGE_BREAK,
    exportBaseName,
    exportMarkdown,
    articleCss,
    exportCredit,
    epubProblem,
    exportPlainLines,
    splitExportPages,
    escapeExportHtml,
    wrapPdfLines,
    docxParagraph,
    buildPdf,
    buildZip,
    buildDocx,
    buildEpub
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainExport = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
