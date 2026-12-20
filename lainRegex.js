/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// lainRegex.js: the text parsers of Wired that use regular expressions.
// A plain browser script: it is loaded before wired.js, and its top-level names are global.
// Each function reads a text (a post, a file name or a file) and returns a result or null. No page or storage is used here.
// The root copy of this file (lainRegex.js) is the same readable file, copied as it is.

// A mail in a post: a line of dashes, the lines "to:" and "subject:", a second line of dashes, then the text of the mail
function mailOf(text) {
  const lines = (text || "").replace(/\r/g, "").split("\n");
  const dash = /^\s*[-\u2014]{2,}\s*$/;
  if (lines.length < 4 || !dash.test(lines[0])) return null;
  const fields = {};
  let i = 1;
  for (; i < lines.length && !dash.test(lines[i]); i++) {
    const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(lines[i]);
    if (!m) return null;
    fields[m[1].toLowerCase()] = m[2];
  }
  if (i >= lines.length) return null; // the second line of dashes is missing
  const to = fields.to || "";
  const subject = fields.subject || "";
  if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(to) || !subject) return null; // one plain address, no commas or spaces
  const body = lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
  return { to: to, subject: subject, body: body };
}

// A post that is only one web address is a web card: its file is a LainWeb file (.lweb)
function webOnlyOf(text) {
  return /^https:\/\/[^\s<>"']+$/.test(String(text || "").trim());
}

// The ending of a text post's file: a mail (.lmail), a web card (.lweb), a blog article (.lblog) or any other text (.ltext)
function textEndingOf(text) {
  return mailOf(text) ? ".lmail" : webOnlyOf(text) ? ".lweb" : blogOf(text) ? ".lblog" : ".ltext";
}

// A blog article: a block of plain "key: value" lines between two lines of dashes (author, title, date), then the text.
// It is not YAML: there are no lists, quotes or nesting, so no YAML parsing problems can occur.
// EPUB fields of a blog header (mods/epub.lpm). Each value is cleaned or refused here, so the export can rely on it.
// Store: "apple", "amazon" or "both" (the stores whose fields are checked before an EPUB export). ISBN: 10 or 13 digits,
// hyphens removed, otherwise empty. Originaldate: YYYY, YYYY-MM or YYYY-MM-DD. Keywords: at most three, separated by commas.
function epubFieldsOf(fields) {
  const clean = (value, max) => (value || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  const storeText = (fields.store || "").toLowerCase();
  const apple = /apple/.test(storeText);
  const amazon = /amazon/.test(storeText);
  const store = apple && amazon ? "both" : apple ? "apple" : amazon ? "amazon" : "";
  const language = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(fields.language || "") ? fields.language : "";
  const isbn = (fields.isbn || "").replace(/-/g, "");
  const originalDate = /^\d{4}(-\d{2}(-\d{2})?)?$/.test(fields.originaldate || "") ? fields.originaldate : "";
  const keywords = clean(fields.keywords, 200).split(",").map((k) => k.trim()).filter(Boolean).slice(0, 3);
  return {
    store: store,
    subtitle: clean(fields.subtitle, 200),
    publisher: clean(fields.publisher, 200),
    language: language,
    isbn: /^(\d{9}[\dX]|\d{13})$/.test(isbn) ? isbn : "",
    description: clean(fields.description, 4000),
    category: clean(fields.category, 200),
    keywords: keywords,
    rights: clean(fields.rights, 300),
    originalDate: originalDate,
  };
}

function blogOf(text) {
  const lines = (text || "").replace(/\r/g, "").split("\n");
  const dash = /^\s*[-\u2014]{2,}\s*$/;
  if (lines.length < 5 || !dash.test(lines[0])) return null;
  const fields = {};
  let i = 1;
  for (; i < lines.length && !dash.test(lines[i]); i++) {
    const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(lines[i]);
    if (!m) return null;
    fields[m[1].toLowerCase()] = m[2];
  }
  if (i >= lines.length) return null; // the closing line of dashes is missing
  const author = fields.author || "";
  const title = fields.title || "";
  const date = fields.date || "";
  if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(author) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const body = lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
  // Optional: one emoji (emoji:) and up to three hashtags (hashtags:, e.g. #Claude #AI #RNK4K5); other values are ignored
  const emoji = /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]*$/u.test(fields.emoji || "") ? fields.emoji : "";
  const hashtags = (fields.hashtags || "").split(/\s+/).filter((tag) => /^#[\p{L}\p{N}_]{1,32}$/u.test(tag)).slice(0, 3);
  // Optional: file: is the name for a later export (Markdown, HTML or PDF). Letters, digits, dots, dashes and underscores only;
  // a .md, .html or .pdf ending is removed, because the export adds its own ending
  const fileName = (fields.file || "").replace(/\.(md|html|pdf)$/i, "");
  const file = /^[\p{L}\p{N}_][\p{L}\p{N}_.-]{0,79}$/u.test(fileName) ? fileName : "";
  // time: an optional time of the day (HH:MM), written after the date by the Insert header button
  const time = /^\d{2}:\d{2}$/.test(fields.time || "") ? fields.time : "";
  // alt: an optional description of the picture for screen readers (plain text, at most 200 characters)
  const alt = (fields.alt || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);
  return { author: author, title: title, date: date, time: time, body: body, emoji: emoji, hashtags: hashtags, file: file, alt: alt, epub: epubFieldsOf(fields) };
}

// Meta data: a leading dash block whose lines all use Wired's header keys (values may be empty, as in an unfinished
// Insert header template). Wired never shows these lines as text. Returns the text after the block, or null when the
// text does not start with such a block. Only lines are read; nothing is run or rendered here.
const META_HEADER_KEYS = ["card collector", "title", "author", "date", "time", "emoji", "hashtags", "file", "alt", "to", "subject",
  "store", "subtitle", "publisher", "language", "isbn", "description", "category", "keywords", "rights", "originaldate",
  "notification"];
function metaBodyOf(text) {
  const lines = (text || "").replace(/\r/g, "").split("\n");
  const dash = /^\s*[-\u2014]{2,}\s*$/;
  if (lines.length < 3 || !dash.test(lines[0])) return null;
  let i = 1;
  for (; i < lines.length && !dash.test(lines[i]); i++) {
    const m = /^\s*([A-Za-z][A-Za-z ]*?)\s*:/.exec(lines[i]);
    if (!m || !META_HEADER_KEYS.includes(m[1].toLowerCase())) return null;
  }
  if (i >= lines.length) return null; // the closing line of dashes is missing
  return lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
}

// The @names or #words in a text (lower case, without the sign); an @ in an address does not count
function tagsOf(text, sign) {
  const re = sign === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
  return [...text.matchAll(re)].map((m) => m[1].toLowerCase());
}

function isSoundFile(file) {
  return file.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name);
}

// The day of a file (its name starts with DDMMYYYY) or of a post (its time text, e.g. "Tue 1. Dec 2026 @ 11:17 AM")
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(name) {
  let m = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(name);
  if (m) return { d: +m[1], m: +m[2], y: +m[3] };
  m = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(name);
  if (m) return { d: +m[1], m: MONTHS.indexOf(m[2]) + 1, y: +m[3] };
  return null;
}

const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;

function capsuleOf(text) {
  const m = CAPSULE_RE.exec(text || "");
  if (!m) return null;
  const month = +m[2], day = +m[3];
  const opens = new Date(+m[1], month - 1, day, m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  if (opens.getMonth() !== month - 1 || opens.getDate() !== day) return null; // not a real date
  return { opens: opens, hasTime: !!m[4], body: text.slice(m[0].length) };
}

// A Lain package (.lpm): a dash block with plain "key: value" lines, then the body. Name, Developer (@name) and Date
// (YYYY-MM-DD) are required. Icon is one short lower-case name from the app's icon set; anything else is left empty.
function lpmOf(text) {
  const lines = (text || "").replace(/\r/g, "").split("\n");
  const dash = /^\s*[-\u2014]{2,}\s*$/;
  if (lines.length < 4 || !dash.test(lines[0])) return null;
  const fields = {};
  let i = 1;
  for (; i < lines.length && !dash.test(lines[i]); i++) {
    const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(lines[i]);
    if (!m) return null;
    fields[m[1].toLowerCase()] = m[2];
  }
  if (i >= lines.length) return null; // the closing line of dashes is missing
  const name = (fields.name || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60);
  const developer = fields.developer || "";
  const date = fields.date || "";
  if (!name || !/^@[\p{L}\p{N}_]{1,32}$/u.test(developer) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const icon = /^[a-z]{1,20}$/.test(fields.icon || "") ? fields.icon : "";
  const version = (fields.version || "").replace(/[^\w.\-]/g, "").slice(0, 12);
  const description = (fields.description || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);
  const body = lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
  // Optional Example: entries separated by " | " (at most 8, 80 characters each)
  // An example shows every field of a header (the EPUB example has 14) or a whole card (25 lines), so up to 40 parts of 200 characters
  const example = (fields.example || "").split("|").map((e) => e.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200)).filter(Boolean).slice(0, 40);
  // Explain: one line of "Term: text" parts separated by |. It explains the fields of the header in a box under the example.
  const explain = (fields.explain || "").split("|").map((e) => e.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 400)).filter(Boolean).slice(0, 20);
  return { name: name, developer: developer, date: date, version: version, icon: icon, description: description, body: body, example: example, explain: explain };
}
