/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sourceHtml = fs.readFileSync(path.join(root, "src/stats.html"), "utf8");
const publishedHtml = fs.readFileSync(path.join(root, "stats.html"), "utf8");
const statsJs = fs.readFileSync(path.join(root, "src/stats.js"), "utf8");
const syncRoot = fs.readFileSync(path.join(root, "tools/syncRoot.js"), "utf8");

test("Stats uses the two approved illustration assets without cropping", () => {
  assert.match(sourceHtml, /\.\.\/assets\/wired-stats-hero-light-extracted\.png/);
  assert.match(sourceHtml, /\.\.\/assets\/wired-stats-hero-dark-no-share-button\.png/);
  assert.match(publishedHtml, /src="assets\/wired-stats-hero-light-extracted\.png"/);
  assert.match(publishedHtml, /src="assets\/wired-stats-hero-dark-no-share-button\.png"/);
  assert.match(sourceHtml, /object-fit:contain/);
  assert.match(sourceHtml, /\.heroDark/);
  assert.match(sourceHtml, /data-theme=dark/);
});

test("Stats keeps the approved page hierarchy and metric order", () => {
  const hero = sourceHtml.indexOf('class="statsHero"');
  const metrics = sourceHtml.indexOf('id="statsTiles"');
  const charts = sourceHtml.indexOf('id="statsBody"');
  assert.ok(hero >= 0 && hero < metrics && metrics < charts);
  assert.match(statsJs, /primary\.append\(tile\(f\.posts[\s\S]*tile\(f\.words[\s\S]*tile\(f\.days/);
  assert.match(statsJs, /secondary\.append\(tile\(f\.characters[\s\S]*tile\(f\.streak[\s\S]*tile\(f\.locked/);
  assert.match(statsJs, /highlightIndex: monthly\.length - 1/);
  assert.match(statsJs, /barWidth: 18\.5/);
});

test("Stats trend chart uses straight segments with visible points", () => {
  assert.match(statsJs, /class: "statsLine"/);
  assert.match(sourceHtml, /statsLine[^}]*stroke-linejoin:miter/);
  assert.match(statsJs, /class: "statsPoint"/);
  assert.match(statsJs, /class: "statsGridLine"/);
  assert.doesNotMatch(statsJs, /legend\.appendChild\(document\.createElement\("br"\)\)/);
});

test("root synchronization rewrites source-relative asset paths for GitHub Pages", () => {
  assert.match(syncRoot, /out = out\.split\("\.\.\/assets\/"\)\.join\("assets\/"\)/);
  assert.doesNotMatch(publishedHtml, /\.\.\/assets\//);
});
