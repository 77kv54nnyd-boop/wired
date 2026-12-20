/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainUtils.js");
const { safeWebUrl, safeGitHubUrl, symbolsText, lsSortKey, sizeText, capitalized } = api;

test("exports a frozen API with the four pure utility helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["capitalized", "lsSortKey", "safeGitHubUrl", "safeWebUrl", "sizeText", "symbolsText"]);
  for (const fn of [safeWebUrl, safeGitHubUrl, symbolsText, lsSortKey, sizeText, capitalized]) assert.equal(typeof fn, "function");
});

test("accepts and normalizes HTTPS URLs only", () => {
  assert.equal(safeWebUrl("https://EXAMPLE.com/a b"), "https://example.com/a%20b");
  assert.equal(safeWebUrl(" https://example.com/path "), "https://example.com/path");
  assert.equal(safeWebUrl("http://example.com"), "");
  assert.equal(safeWebUrl("javascript:alert(1)"), "");
  assert.equal(safeWebUrl("data:text/plain,hello"), "");
  assert.equal(safeWebUrl("file:///tmp/example"), "");
  assert.equal(safeWebUrl("//example.com/path"), "");
  assert.equal(safeWebUrl("not a URL"), "");
  assert.equal(safeWebUrl(""), "");
});


test("rejects HTTPS URLs with credentials, control characters, or backslash ambiguity", () => {
  for (const value of [
    "https://user:pass@example.com/path",
    "https://user@example.com/",
    "https://example.com\\\\@evil.example/",
    "https://example.com/\\n@evil.example/",
    "https://example.com/\\tpath",
    "https://example.com/\\u0000path",
    "https://"
  ]) assert.equal(safeWebUrl(value), "", JSON.stringify(value));
});

test("normalizes internationalized HTTPS hosts without treating them as trusted", () => {
  assert.equal(safeWebUrl("https://bücher.example/path"), "https://xn--bcher-kva.example/path");
  assert.equal(safeGitHubUrl("https://bücher.example/path"), "");
});

test("accepts only the exact github.com hostname for feed permalinks", () => {
  assert.equal(safeGitHubUrl("https://github.com/owner/repo/commit/abc"), "https://github.com/owner/repo/commit/abc");
  for (const value of [
    "https://github.com.evil.example/owner/repo",
    "https://github.com@evil.example/owner/repo",
    "https://user:pass@github.com/owner/repo",
    "http://github.com/owner/repo",
    "https://notgithub.com/owner/repo",
    "https://github.com\\\\.evil.example/owner/repo"
  ]) assert.equal(safeGitHubUrl(value), "", JSON.stringify(value));
});

test("converts copyright, registered and trademark spellings case-insensitively", () => {
  assert.equal(symbolsText("(c) (r) (tm)"), "© ® ™");
  assert.equal(symbolsText("(C) (R) (TM)"), "© ® ™");
  assert.equal(symbolsText("Wired (c) 2026"), "Wired © 2026");
});

test("leaves unrelated text and unsupported parenthesized tokens unchanged", () => {
  assert.equal(symbolsText("plain text (x) (copyright) (t)"), "plain text (x) (copyright) (t)");
  assert.equal(symbolsText(""), "");
});

test("sorts legacy day-first filenames by year, month, day and remaining suffix", () => {
  assert.equal(lsSortKey("18062026123000.ltext"), "20260618123000.ltext");
  assert.equal(lsSortKey("02012025090000.ls"), "20250102090000.ls");
  assert.ok(lsSortKey("31122025120000.ltext") < lsSortKey("01012026080000.ltext"));
});

test("formats byte counts using the existing decimal KB, MB and GB thresholds", () => {
  assert.equal(sizeText(0), "1 KB");
  assert.equal(sizeText(999), "1 KB");
  assert.equal(sizeText(1000), "1 KB");
  assert.equal(sizeText(1500), "2 KB");
  assert.equal(sizeText(1e6), "1.0 MB");
  assert.equal(sizeText(1.25e6), "1.3 MB");
  assert.equal(sizeText(1e9), "1.0 GB");
  assert.equal(sizeText(1.55e9), "1.6 GB");
});
