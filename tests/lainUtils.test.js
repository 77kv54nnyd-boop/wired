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

const SHA = "0123456789abcdef0123456789abcdef01234567";
const COMMIT_URL = "https://github.com/owner/repo/commit/" + SHA;

test("exports a frozen API with the pure utility helpers", () => {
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

test("rejects credentials, parser-ignored controls, backslashes and malformed URLs", () => {
  for (const value of [
    "https://user:pass@example.com/path",
    "https://user@example.com/",
    "https://example.com\\@evil.example/",
    "https://example.com/\n@evil.example/",
    "https://example.com/\tpath",
    "https://example.com/\u0000path",
    "https://"
  ]) assert.equal(safeWebUrl(value), "", JSON.stringify(value));
});

test("rejects Unicode whitespace and BOM instead of silently trimming them", () => {
  for (const value of [
    "\u00a0https://example.com/path",
    "https://example.com/path\u00a0",
    "https://example.com/\u2003path",
    "https://example.com/\u2028path",
    "\ufeffhttps://example.com/path",
    "https://example.com/pa\u00a0th"
  ]) assert.equal(safeWebUrl(value), "", JSON.stringify(value));
  assert.equal(safeWebUrl("  https://example.com/path  "), "https://example.com/path");
});

test("rejects bidi formatting controls in URLs", () => {
  for (const control of ["\u061c", "\u200e", "\u200f", "\u202e", "\u2066", "\u2069"]) {
    assert.equal(safeWebUrl("https://example.com/" + control + "path"), "", control);
    assert.equal(safeWebUrl("https://" + control + "example.com/path"), "", control);
  }
});

test("normalizes internationalized HTTPS hosts without treating them as trusted", () => {
  assert.equal(safeWebUrl("https://bücher.example/path"), "https://xn--bcher-kva.example/path");
  assert.equal(safeGitHubUrl("https://bücher.example/path"), "");
});

test("accepts only canonical full GitHub commit permalinks", () => {
  assert.equal(safeGitHubUrl(COMMIT_URL), COMMIT_URL);
  assert.equal(safeGitHubUrl("https://github.com:443/owner/repo/commit/" + SHA), COMMIT_URL);
  for (const value of [
    "https://github.com:8443/owner/repo/commit/" + SHA,
    "https://github.com.evil.example/owner/repo/commit/" + SHA,
    "https://github.com@evil.example/owner/repo/commit/" + SHA,
    "https://user:pass@github.com/owner/repo/commit/" + SHA,
    "http://github.com/owner/repo/commit/" + SHA,
    "https://notgithub.com/owner/repo/commit/" + SHA,
    "https://github.com/owner/repo/commit/abc",
    "https://github.com/owner/repo/commit/" + SHA + "/",
    "https://github.com/owner/repo/tree/main",
    "https://github.com/owner/repo/commit/" + SHA + "?redirect_to=https://evil.example",
    "https://github.com/owner/repo/commit/" + SHA + "#https://evil.example",
    "https://github.com/login?return_to=%2Fowner%2Frepo%2Fcommit%2F" + SHA,
    "https://github.com/owner/repo/commit/" + SHA.toUpperCase() + "?x=1",
    "https://github.com\\.evil.example/owner/repo/commit/" + SHA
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
