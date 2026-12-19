/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure file validation and media-type helpers, shared by Wired and Node tests.
(function (root) {
  "use strict";

  const MAX_TXT_BYTES = 1024 * 1024;
  const MAX_PIC_BYTES = 1.5 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 1.5 * 1024 * 1024;
  const MAX_PDF_BYTES = 1 * 1024 * 1024;
  const TEXT_ENDINGS = ["txt", "md"];
  const CODE_ENDINGS = ["json", "css", "html", "htm", "xml", "js"];
  const BACKUP_MIME = Object.freeze({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf" });
  const MEDIA_MIME = Object.freeze({
    mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime",
    webm: "video/webm", pdf: "application/pdf", jpg: "image/jpeg",
    jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
    webp: "image/webp", heic: "image/heic"
  });

  // Checks the first bytes of a media upload against its type, so a renamed file is not trusted by extension alone.
  function signatureMatches(head, mime) {
    if (!head || typeof head.length !== "number" || typeof mime !== "string") return false;
    const hex = (offset, arr) => arr.every((value, key) => head[offset + key] === value);
    const text = (offset, value) => [...value].every((char, key) => head[offset + key] === char.charCodeAt(0));
    if (mime === "image/jpeg") return hex(0, [0xff, 0xd8, 0xff]);
    if (mime === "image/png") return hex(0, [0x89, 0x50, 0x4e, 0x47]);
    if (mime === "image/gif") return text(0, "GIF8");
    if (mime === "image/webp") return text(0, "RIFF") && text(8, "WEBP");
    if (mime === "image/heic") return text(4, "ftyp") && ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].some((brand) => text(8, brand));
    if (mime === "application/pdf") return text(0, "%PDF");
    if (mime === "video/webm") return hex(0, [0x1a, 0x45, 0xdf, 0xa3]);
    if (mime.startsWith("video/")) return ["ftyp", "moov", "mdat", "wide", "free"].some((value) => text(4, value));
    return false;
  }

  // The Wired ending for a media file type. Null for any other type.
  function mediaEndingOf(mime) {
    if (typeof mime !== "string") return null;
    if (mime === "application/pdf") return ".lpdf";
    if (mime.startsWith("image/")) return ".lpic";
    if (mime.startsWith("video/")) return ".lvideo";
    if (mime.startsWith("audio/")) return ".lmusic";
    return null;
  }

  // Classifies an upload by its filename extension and returns its storage type and size limit.
  function fileKind(file) {
    if (!file || typeof file.name !== "string") return null;
    const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
    if (TEXT_ENDINGS.includes(ext)) return { ext: ".ltext", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
    if (CODE_ENDINGS.includes(ext)) return { ext: ".lcode", mime: "text/plain", max: MAX_TXT_BYTES, text: true };
    const mime = MEDIA_MIME[ext];
    if (!mime) return null;
    const max = mime === "application/pdf" ? MAX_PDF_BYTES : mime.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_PIC_BYTES;
    return { ext: mediaEndingOf(mime), mime: mime, max: max, text: false };
  }

  // The type of a file from its first bytes, with the same checks as at upload; null when none matches.
  function sniffMime(bytes) {
    if (!bytes || typeof bytes.subarray !== "function") return null;
    const head = bytes.subarray(0, 16);
    return ["image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "application/pdf", "video/webm", "video/mp4"]
      .find((mime) => signatureMatches(head, mime)) || null;
  }

  // MIME fallback for media recovered from older backups, based on the stored filename.
  function backupMime(name) {
    const ext = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    return BACKUP_MIME[ext] || "application/octet-stream";
  }

  // The icon category for a file in the Files index, based on its Wired file ending.
  function fileIconOf(name) {
    const ending = /\.(lmail|lblog|lweb|lcode|ltext|lpdf|lpic|lvideo|lmusic)$/.exec(name);
    const kind = { lmail: "mail", lblog: "blog", lweb: "web", lcode: "code", ltext: "text", lpdf: "pdf", lpic: "picture", lvideo: "video", lmusic: "music" };
    return kind[ending ? ending[1] : ""] || "archive";
  }

  // A short preview for a Files row; localized labels are supplied by the caller.
  function previewOf(name, value, translate) {
    if (typeof value === "object") {
      const kind = String(value.mime || "");
      return kind.startsWith("video/") ? translate("kindVideo") : kind.startsWith("image/") ? translate("kindPicture") : kind.startsWith("audio/") ? translate("music") : "PDF";
    }
    const first = String(value).split("\n").map((line) => line.trim()).filter((line) => line && line !== "{{" && line !== "}}").join(" ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/\*\*|~~|\|\||\{\{|\}\}|\*/g, "")
      .replace(/^[#>-]\s*/, "")
      .trim();
    const text = first || "(empty)";
    return name.endsWith(".lcode") ? translate("codeColon") + text : text;
  }

  const api = Object.freeze({ signatureMatches, mediaEndingOf, fileKind, sniffMime, backupMime, fileIconOf, previewOf });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainFiles = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
