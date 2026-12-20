"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const source = fs.readFileSync(require.resolve("../src/wired.js"), "utf8");
const rootSource = fs.readFileSync(require.resolve("../wired.js"), "utf8");
const html = fs.readFileSync(require.resolve("../src/wired.html"), "utf8");

test("composer cleanup removes the image src instead of assigning an empty URL", () => {
  assert.doesNotMatch(source, /previewImage\)\.src\s*=\s*["']["']/);
  assert.equal((source.match(/previewImage\.removeAttribute\(["']src["']\)/g) || []).length, 4);
});

test("published wired.js remains synchronized with src/wired.js", () => {
  assert.equal(rootSource, source);
});

test("composer preview image starts without a src attribute", () => {
  const imageTag = html.match(/<img\b[^>]*\bid=["']previewImage["'][^>]*>/i);
  assert.ok(imageTag, "previewImage element exists");
  assert.doesNotMatch(imageTag[0], /\bsrc\s*=/i);
});
