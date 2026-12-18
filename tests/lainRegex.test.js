/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Node's built-in test runner. These tests execute the same browser-independent
// parser source in an isolated VM context; no DOM, storage or browser is needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../tools/lainRegex.js"), "utf8");
const parsers = vm.createContext({});
vm.runInContext(source, parsers, { filename: "tools/lainRegex.js" });

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

const validMail = [
  "-----",
  "to: reader@example.com",
  "subject: Hello",
  "-----",
  "",
  "Message body"
].join("\n");

const validBlog = [
  "-----",
  "author: @alice",
  "title: A post",
  "date: 2026-12-18",
  "-----",
  "",
  "Hello from the blog."
].join("\n");

const validPackage = [
  "-----",
  "name: Example",
  "developer: @alice",
  "date: 2026-12-18",
  "-----",
  "",
  "Package body"
].join("\n");

test("mailOf parses valid mail headers and trims the body", () => {
  assert.deepEqual(plain(parsers.mailOf(validMail)), {
    to: "reader@example.com", subject: "Hello", body: "Message body"
  });
  assert.equal(parsers.mailOf(validMail.replace("reader@example.com", "a@b")), null);
  assert.equal(parsers.mailOf(validMail.replace("subject: Hello\n", "")), null);
  assert.equal(parsers.mailOf("not a header"), null);
  assert.equal(parsers.mailOf(validMail.replace("-----\n\nMessage", "-----\n\n\n  Message")), {
    to: "reader@example.com", subject: "Hello", body: "Message"
  });
});

test("webOnlyOf accepts one HTTPS URL and rejects unsafe or mixed text", () => {
  assert.equal(parsers.webOnlyOf("  https://example.com/path?q=1  "), true);
  assert.equal(parsers.webOnlyOf("http://example.com"), false);
  assert.equal(parsers.webOnlyOf("https://example.com\nsecond line"), false);
  assert.equal(parsers.webOnlyOf("https://example.com/<tag>"), false);
  assert.equal(parsers.webOnlyOf(""), false);
});

test("textEndingOf selects the expected Lain text extension", () => {
  assert.equal(parsers.textEndingOf(validMail), ".lmail");
  assert.equal(parsers.textEndingOf("https://example.com"), ".lweb");
  assert.equal(parsers.textEndingOf(validBlog), ".lblog");
  assert.equal(parsers.textEndingOf("ordinary note"), ".ltext");
});

test("epubFieldsOf normalizes store, ISBN, language, keywords and bounded text", () => {
  const result = plain(parsers.epubFieldsOf({
    store: "Apple Books and Amazon",
    language: "en-GB",
    isbn: "978-1-4028-9462-6",
    originaldate: "2020-05",
    keywords: "one, two, , three, four",
    subtitle: "  A subtitle  "
  }));
  assert.equal(result.store, "both");
  assert.equal(result.language, "en-GB");
  assert.equal(result.isbn, "9781402894626");
  assert.equal(result.originalDate, "2020-05");
  assert.deepEqual(result.keywords, ["one", "two", "three"]);
  assert.equal(result.subtitle, "A subtitle");
  const invalid = plain(parsers.epubFieldsOf({ store: "other", language: "english", isbn: "bad", originaldate: "yesterday" }));
  assert.equal(invalid.store, "");
  assert.equal(invalid.language, "");
  assert.equal(invalid.isbn, "");
  assert.equal(invalid.originalDate, "");
});

test("blogOf parses required and optional fields and rejects malformed headers", () => {
  const input = validBlog.replace("date: 2026-12-18", [
    "date: 2026-12-18", "time: 09:30", "emoji: 🌿",
    "hashtags: #Wired #AI #Notes #Extra", "file: article.md", "alt: A green leaf",
    "store: Apple and Amazon", "keywords: one, two"
  ].join("\n"));
  const result = plain(parsers.blogOf(input));
  assert.equal(result.author, "@alice");
  assert.equal(result.title, "A post");
  assert.equal(result.body, "Hello from the blog.");
  assert.equal(result.time, "09:30");
  assert.equal(result.emoji, "🌿");
  assert.deepEqual(result.hashtags, ["#Wired", "#AI", "#Notes"]);
  assert.equal(result.file, "article");
  assert.equal(result.alt, "A green leaf");
  assert.equal(result.epub.store, "both");
  assert.equal(parsers.blogOf(validBlog.replace("author: @alice", "author: alice")), null);
  assert.equal(parsers.blogOf(validBlog.replace("date: 2026-12-18", "date: 18-12-2026")), null);
  assert.equal(parsers.blogOf(validBlog.replace("title: A post\n", "")), null);
  assert.equal(parsers.blogOf("plain text"), null);
});

test("metaBodyOf extracts only recognized leading metadata blocks", () => {
  assert.equal(parsers.metaBodyOf("-----\ntitle: Draft\nauthor:\n-----\n\nVisible text"), "Visible text");
  assert.equal(parsers.metaBodyOf("-----\nunknown: value\n-----\nBody"), null);
  assert.equal(parsers.metaBodyOf("Body without metadata"), null);
  assert.equal(parsers.metaBodyOf("-----\ntitle: Draft\nBody without closing delimiter"), null);
});

test("tagsOf extracts Unicode tags, lowercases them and ignores email addresses", () => {
  assert.deepEqual(plain(parsers.tagsOf("Hi @Alice and #Wired; email a@host.com; @Élodie #東京", "@")),
    ["alice", "élodie"]);
  assert.deepEqual(plain(parsers.tagsOf("Hi @Alice and #Wired; email a@host.com; @Élodie #東京", "#")),
    ["wired", "東京"]);
});

test("isSoundFile recognizes audio MIME types and supported extensions", () => {
  assert.equal(parsers.isSoundFile({ type: "audio/mpeg", name: "recording.bin" }), true);
  assert.equal(parsers.isSoundFile({ type: "application/octet-stream", name: "recording.MP3" }), true);
  assert.equal(parsers.isSoundFile({ type: "video/mp4", name: "movie.mp4" }), false);
  assert.equal(parsers.isSoundFile({ type: "image/png", name: "picture.png" }), false);
});

test("dayOf parses file timestamps and post date labels", () => {
  assert.deepEqual(plain(parsers.dayOf("18122026123456_photo.jpg")), { d: 18, m: 12, y: 2026 });
  assert.deepEqual(plain(parsers.dayOf("Post Tue 1. Dec 2026 @ 11:17 AM")), { d: 1, m: 12, y: 2026 });
  assert.equal(parsers.dayOf("no date here"), null);
});

test("capsuleOf parses valid dates, optional times and preserves the body", () => {
  const result = parsers.capsuleOf("[capsule 2026-12-18 09:45]\nHidden note");
  assert.equal(result.opens.getFullYear(), 2026);
  assert.equal(result.opens.getMonth(), 11);
  assert.equal(result.opens.getDate(), 18);
  assert.equal(result.opens.getHours(), 9);
  assert.equal(result.opens.getMinutes(), 45);
  assert.equal(result.hasTime, true);
  assert.equal(result.body, "Hidden note");
  const dateOnly = parsers.capsuleOf("[capsule 2026-12-18]\nNote");
  assert.equal(dateOnly.hasTime, false);
  assert.equal(dateOnly.body, "Note");
  assert.equal(parsers.capsuleOf("[capsule 2026-02-31]\nInvalid"), null);
  assert.equal(parsers.capsuleOf("not a capsule"), null);
});

test("lpmOf parses package metadata and bounds optional lists and text", () => {
  const input = validPackage.replace("date: 2026-12-18", [
    "date: 2026-12-18", "version: 1.2.3+bad", "icon: book",
    "description:  A package  ", "example: first | second", "explain: Name: title | Date: date"
  ].join("\n"));
  const result = plain(parsers.lpmOf(input));
  assert.equal(result.name, "Example");
  assert.equal(result.developer, "@alice");
  assert.equal(result.version, "1.2.3bad");
  assert.equal(result.icon, "book");
  assert.equal(result.description, "A package");
  assert.equal(result.body, "Package body");
  assert.deepEqual(result.example, ["first", "second"]);
  assert.deepEqual(result.explain, ["Name: title", "Date: date"]);
  assert.equal(parsers.lpmOf(validPackage.replace("developer: @alice", "developer: alice")), null);
  assert.equal(parsers.lpmOf(validPackage.replace("name: Example", "name: ")), null);
  assert.equal(parsers.lpmOf("plain text"), null);
});
