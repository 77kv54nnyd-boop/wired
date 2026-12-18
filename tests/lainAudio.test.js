/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise the reusable, browser-independent music helpers directly.
const test = require("node:test");
const assert = require("node:assert/strict");
const { durationText, audioFieldsOf, bytesToDataUrl, audioMimeForExtension } = require("../src/lainAudio");

test("exports all four reusable music helpers", () => {
  assert.equal(typeof durationText, "function");
  assert.equal(typeof audioFieldsOf, "function");
  assert.equal(typeof bytesToDataUrl, "function");
  assert.equal(typeof audioMimeForExtension, "function");
});

test("formats track durations as minutes and zero-padded seconds", () => {
  assert.equal(durationText(0), "");
  assert.equal(durationText(-1), "-1: -1".replace(" ", ""));
  assert.equal(durationText(5), "0:05");
  assert.equal(durationText(65.9), "1:05");
  assert.equal(durationText(3600), "60:00");
  assert.equal(durationText(Infinity), "");
  assert.equal(durationText(NaN), "");
});

test("maps an absent audio attachment to the established empty post fields", () => {
  assert.deepEqual(audioFieldsOf(null, null), {
    audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "",
    audioYear: "", audioDuration: 0, audioCover: null
  });
  assert.deepEqual(audioFieldsOf("data:audio/mpeg;base64,AA==", null), {
    audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "",
    audioYear: "", audioDuration: 0, audioCover: null
  });
});

test("copies all audio metadata into the post fields", () => {
  const audio = "data:audio/mpeg;base64,AA==";
  const cover = "data:image/jpeg;base64,/9j/";
  const meta = { name: "track.mp3", title: "Track", artist: "Artist", album: "Album", year: "2024", duration: 125.5, cover };
  assert.deepEqual(audioFieldsOf(audio, meta), {
    audio, audioName: "track.mp3", audioTitle: "Track", audioArtist: "Artist",
    audioAlbum: "Album", audioYear: "2024", audioDuration: 125.5, audioCover: cover
  });
});

test("encodes bytes as a MIME-labelled Base64 data URL", () => {
  assert.equal(bytesToDataUrl(Uint8Array.from([0, 1, 2, 253, 254, 255]), "audio/mpeg"),
    "data:audio/mpeg;base64,AAEC/f7/");
  assert.equal(bytesToDataUrl(new Uint8Array(0), "audio/ogg"), "data:audio/ogg;base64,");
});

test("encodes byte arrays larger than one conversion chunk without truncation", () => {
  const bytes = Uint8Array.from({ length: 0x8000 + 17 }, (_, i) => i % 256);
  const actual = bytesToDataUrl(bytes, "application/octet-stream");
  assert.equal(actual.slice(0, actual.indexOf(",") + 1), "data:application/octet-stream;base64,");
  assert.deepEqual(Buffer.from(actual.slice(actual.indexOf(",") + 1), "base64"), Buffer.from(bytes));
});

test("selects known audio MIME types by extension", () => {
  assert.equal(audioMimeForExtension("mp3"), "audio/mpeg");
  assert.equal(audioMimeForExtension("m4a"), "audio/mp4");
  assert.equal(audioMimeForExtension("aac"), "audio/aac");
  assert.equal(audioMimeForExtension("wav"), "audio/wav");
  assert.equal(audioMimeForExtension("ogg"), "audio/ogg");
  assert.equal(audioMimeForExtension("MP3"), "audio/mpeg");
});

test("uses the supplied file MIME type or the existing MPEG default for unknown extensions", () => {
  assert.equal(audioMimeForExtension("flac", "audio/flac"), "audio/flac");
  assert.equal(audioMimeForExtension("flac", ""), "audio/mpeg");
  assert.equal(audioMimeForExtension("", null), "audio/mpeg");
});
