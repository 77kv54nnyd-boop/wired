/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { safeWebUrl } = require("../src/lainUtils.js");
const cases = require("./lainUtils-idn-cases.json");

test("normalizes Unicode IDNs and existing Punycode A-labels to canonical HTTPS URLs", () => {
  for (const { name, input, expected } of cases.valid) {
    assert.equal(safeWebUrl(input), expected, name);
  }
});

test("Unicode U-labels and their Punycode A-labels normalize identically", () => {
  for (const [unicodeUrl, asciiUrl] of cases.equivalentPairs) {
    assert.equal(safeWebUrl(unicodeUrl), safeWebUrl(asciiUrl), unicodeUrl);
  }
});

test("treats xn-- prefixed ASCII labels according to WHATWG URL parsing", () => {
  for (const { name, input, expected } of cases.asciiFallback) {
    assert.equal(safeWebUrl(input), expected, name);
  }
});

test("rejects IDNA-invalid hostnames and invalid code points", () => {
  for (const input of cases.invalid) {
    assert.equal(safeWebUrl(input), "", input);
  }
});

test("keeps the HTTPS-only policy for internationalized hostnames", () => {
  for (const input of cases.nonHttps) {
    assert.equal(safeWebUrl(input), "", input);
  }
});
