/*
 * Lain License 1.0
 * Copyright (c) 2026 rnk4k5. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
function mailOf(text) {
const lines = (text || "").replace(/\r/g, "").split("\n");
const dash = /^\s*[-\u2014]{2,}\s*$/;
if (lines.length < 4 || !dash.test(lines[0]))
return null;
const fields = {};
let i = 1;
for (; i < lines.length && !dash.test(lines[i]); i++) {
const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(lines[i]);
if (!m)
return null;
fields[m[1].toLowerCase()] = m[2];
}
if (i >= lines.length)
return null;
const to = fields.to || "";
const subject = fields.subject || "";
if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(to) || !subject)
return null;
const body = lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { to: to, subject: subject, body: body };
}
function webOnlyOf(text) {
return /^https:\/\/[^\s<>"']+$/.test(String(text || "").trim());
}
function textEndingOf(text) {
return mailOf(text) ? ".lmail" : webOnlyOf(text) ? ".lweb" : blogOf(text) ? ".lblog" : ".ltext";
}
function blogOf(text) {
const lines = (text || "").replace(/\r/g, "").split("\n");
const dash = /^\s*[-\u2014]{2,}\s*$/;
if (lines.length < 5 || !dash.test(lines[0]))
return null;
const fields = {};
let i = 1;
for (; i < lines.length && !dash.test(lines[i]); i++) {
const m = /^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/.exec(lines[i]);
if (!m)
return null;
fields[m[1].toLowerCase()] = m[2];
}
if (i >= lines.length)
return null;
const author = fields.author || "";
const title = fields.title || "";
const date = fields.date || "";
if (!/^@[\p{L}\p{N}_]{1,32}$/u.test(author) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(date))
return null;
const body = lines.slice(i + 1).join("\n").replace(/^\n+/, "").replace(/\s+$/, "");
return { author: author, title: title, date: date, body: body };
}
function tagsOf(text, sign) {
const re = sign === "@" ? /(?:^|[^\p{L}\p{N}_.&\/])@([\p{L}\p{N}_]{1,32})/gu : /(?:^|[^\p{L}\p{N}_.&\/])#([\p{L}\p{N}_]{1,32})/gu;
return [...text.matchAll(re)].map((m) => m[1].toLowerCase());
}
function isSoundFile(file) {
return file.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name);
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(name) {
let m = /^(\d{2})(\d{2})(\d{4})\d{6}/.exec(name);
if (m)
return { d: +m[1], m: +m[2], y: +m[3] };
m = /(\d{1,2})\. (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/.exec(name);
if (m)
return { d: +m[1], m: MONTHS.indexOf(m[2]) + 1, y: +m[3] };
return null;
}
const CAPSULE_RE = /^\[capsule (\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?\]\n?/;
function capsuleOf(text) {
const m = CAPSULE_RE.exec(text || "");
if (!m)
return null;
const month = +m[2], day = +m[3];
const opens = new Date(+m[1], month - 1, day, m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
if (opens.getMonth() !== month - 1 || opens.getDate() !== day)
return null;
return { opens: opens, hasTime: !!m[4], body: text.slice(m[0].length) };
}
