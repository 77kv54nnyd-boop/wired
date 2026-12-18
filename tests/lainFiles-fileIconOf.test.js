/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { fileIconOf } = require("../src/lainFiles.js");

test("maps every supported Wired file ending to its icon category", () => {
  const cases = {
    "message.lmail": "mail",
    "article.lblog": "blog",
    "bookmark.lweb": "web",
    "snippet.lcode": "code",
    "notes.ltext": "text",
    "document.lpdf": "pdf",
    "photo.lpic": "picture",
    "clip.lvideo": "video",
    "song.lmusic": "music"
  };
  for (const [name, expected] of Object.entries(cases)) assert.equal(fileIconOf(name), expected, name);
});

test("uses archive for unknown, missing and non-matching endings", () => {
  for (const name of ["archive.zip", "README", "photo.jpg", "notes.ltext.bak", "", null, undefined]) {
    assert.equal(fileIconOf(name), "archive", String(name));
  }
});

test("matches only lowercase Wired endings at the end of the filename", () => {
  assert.equal(fileIconOf("PHOTO.LPIC"), "archive");
  assert.equal(fileIconOf("folder.with.dots/file.lpdf"), "pdf");
  assert.equal(fileIconOf("my.lmail"), "mail");
});
