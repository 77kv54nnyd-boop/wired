/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainFiles.js");
const { signatureMatches, mediaEndingOf, fileKind, sniffMime, backupMime, previewOf } = api;

const bytes = (...values) => Uint8Array.from(values);
const ascii = (value, length = 16) => {
  const out = new Uint8Array(length);
  out.set([...value].map((char) => char.charCodeAt(0)));
  return out;
};

test("exports a frozen API with the seven file helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["backupMime", "fileIconOf", "fileKind", "mediaEndingOf", "previewOf", "signatureMatches", "sniffMime"]);
  for (const fn of Object.values(api)) assert.equal(typeof fn, "function");
});

test("matches JPEG, PNG, GIF and WebP signatures", () => {
  assert.equal(signatureMatches(bytes(0xff, 0xd8, 0xff), "image/jpeg"), true);
  assert.equal(signatureMatches(bytes(0x89, 0x50, 0x4e, 0x47), "image/png"), true);
  assert.equal(signatureMatches(ascii("GIF89a"), "image/gif"), true);
  const webp = ascii("RIFF");
  webp.set(ascii("WEBP", 4), 8);
  assert.equal(signatureMatches(webp, "image/webp"), true);
});

test("matches HEIC, PDF, WebM and ISO base media signatures", () => {
  const heic = new Uint8Array(16); heic.set(ascii("ftyp", 4), 4); heic.set(ascii("heic", 4), 8);
  assert.equal(signatureMatches(heic, "image/heic"), true);
  assert.equal(signatureMatches(ascii("%PDF-1.7"), "application/pdf"), true);
  assert.equal(signatureMatches(bytes(0x1a, 0x45, 0xdf, 0xa3), "video/webm"), true);
  for (const brand of ["ftyp", "moov", "mdat", "wide", "free"]) {
    const video = new Uint8Array(16); video.set(ascii(brand, 4), 4);
    assert.equal(signatureMatches(video, "video/mp4"), true, brand);
  }
});

test("rejects mismatched, unknown and malformed signatures", () => {
  assert.equal(signatureMatches(bytes(0, 0, 0), "image/jpeg"), false);
  assert.equal(signatureMatches(bytes(0xff, 0xd8, 0xff), "image/png"), false);
  assert.equal(signatureMatches(bytes(0, 0, 0, 0, 0), "application/octet-stream"), false);
  assert.equal(signatureMatches(null, "image/jpeg"), false);
  assert.equal(signatureMatches(bytes(1), null), false);
});

test("maps media MIME types to Wired file endings", () => {
  assert.equal(mediaEndingOf("application/pdf"), ".lpdf");
  assert.equal(mediaEndingOf("image/jpeg"), ".lpic");
  assert.equal(mediaEndingOf("video/mp4"), ".lvideo");
  assert.equal(mediaEndingOf("audio/mpeg"), ".lmusic");
  assert.equal(mediaEndingOf("text/plain"), null);
  assert.equal(mediaEndingOf(null), null);
});

test("classifies text and code files case-insensitively", () => {
  assert.deepEqual(fileKind({ name: "notes.TXT" }), { ext: ".ltext", mime: "text/plain", max: 1048576, text: true });
  assert.deepEqual(fileKind({ name: "README.md" }), { ext: ".ltext", mime: "text/plain", max: 1048576, text: true });
  assert.deepEqual(fileKind({ name: "page.HTML" }), { ext: ".lcode", mime: "text/plain", max: 1048576, text: true });
  assert.deepEqual(fileKind({ name: "data.json" }), { ext: ".lcode", mime: "text/plain", max: 1048576, text: true });
});

test("classifies supported media extensions and their size limits", () => {
  assert.deepEqual(fileKind({ name: "photo.JPG" }), { ext: ".lpic", mime: "image/jpeg", max: 1572864, text: false });
  assert.deepEqual(fileKind({ name: "clip.MP4" }), { ext: ".lvideo", mime: "video/mp4", max: 1572864, text: false });
  assert.deepEqual(fileKind({ name: "clip.mov" }), { ext: ".lvideo", mime: "video/quicktime", max: 1572864, text: false });
  assert.deepEqual(fileKind({ name: "scan.PDF" }), { ext: ".lpdf", mime: "application/pdf", max: 1048576, text: false });
  assert.equal(fileKind({ name: "sound.mp3" }), null);
  assert.equal(fileKind({ name: "unknown.bin" }), null);
  assert.equal(fileKind({ name: "README" }), null);
  assert.equal(fileKind(null), null);
});

test("sniffs supported media from bytes and returns null for unknown content", () => {
  assert.equal(sniffMime(bytes(0xff, 0xd8, 0xff)), "image/jpeg");
  assert.equal(sniffMime(bytes(0x89, 0x50, 0x4e, 0x47)), "image/png");
  assert.equal(sniffMime(ascii("%PDF-1.7")), "application/pdf");
  assert.equal(sniffMime(bytes(0x1a, 0x45, 0xdf, 0xa3)), "video/webm");
  const mp4 = new Uint8Array(24); mp4.set(ascii("ftyp", 4), 4); mp4.set(ascii("isom", 4), 8);
  assert.equal(sniffMime(mp4), "video/mp4");
  assert.equal(sniffMime(bytes(1, 2, 3, 4)), null);
  assert.equal(sniffMime(null), null);
});

test("maps backup media extensions to MIME types", () => {
  assert.equal(backupMime("photo.JPG"), "image/jpeg");
  assert.equal(backupMime("clip.MP4"), "video/mp4");
  assert.equal(backupMime("movie.mov"), "video/quicktime");
  assert.equal(backupMime("sound.MP3"), "audio/mpeg");
  assert.equal(backupMime("recording.ogg"), "audio/ogg");
  assert.equal(backupMime("scan.pdf"), "application/pdf");
  assert.equal(backupMime("unknown.bin"), "application/octet-stream");
});
