/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { previewOf } = require("../src/lainFiles.js");

const labels = { kindVideo: "Video", kindPicture: "Picture", music: "Music", codeColon: "Code: " };
const translate = (key) => labels[key];

test("uses injected localized labels for media previews", () => {
  assert.equal(previewOf("clip.lm", { mime: "video/mp4" }, translate), "Video");
  assert.equal(previewOf("photo.lm", { mime: "image/jpeg" }, translate), "Picture");
  assert.equal(previewOf("song.lm", { mime: "audio/mpeg" }, translate), "Music");
  assert.equal(previewOf("document.lm", { mime: "application/pdf" }, translate), "PDF");
});

test("cleans markup and links from the first non-empty text lines", () => {
  assert.equal(previewOf("notes.ltext", "  # Hello **world**\n\n{{\nA [link](https://example.test)~~!~~\n}}", translate), "Hello world A link!");
});

test("adds the localized code label only for code files", () => {
  assert.equal(previewOf("sample.lcode", "  > const x = 1;  ", translate), "Code: const x = 1;");
  assert.equal(previewOf("notes.ltext", "  > plain text  ", translate), "plain text");
});

test("uses the empty marker when no visible text remains", () => {
  assert.equal(previewOf("empty.ltext", "{{\n  \n}}", translate), "(empty)");
});
