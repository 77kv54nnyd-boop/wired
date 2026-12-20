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
const publishedJs = fs.readFileSync(path.join(root, "stats.js"), "utf8");
const syncRoot = fs.readFileSync(path.join(root, "tools/syncRoot.js"), "utf8");
const darkPreviewHtml = fs.readFileSync(path.join(root, "src/stats-dark-preview.html"), "utf8");
const publishedDarkPreviewHtml = fs.readFileSync(path.join(root, "stats-dark-preview.html"), "utf8");

test("Stats uses the two approved illustration assets without cropping", () => {
  assert.match(sourceHtml, /wired-stats-hero-light-extracted\.png/);
  assert.match(sourceHtml, /wired-stats-hero-dark-no-share-button\.png/);
  assert.match(publishedHtml, /src="assets\/wired-stats-hero-light-extracted\.png"/);
  assert.match(publishedHtml, /src="assets\/wired-stats-hero-dark-no-share-button\.png"/);
  assert.match(sourceHtml, /object-fit:contain/);
  assert.match(sourceHtml, /\.statsHeroPanel\{[^}]*min-height:100px/);
  assert.match(sourceHtml, /\.statsHead\{position:absolute/);
  assert.match(sourceHtml, /padding:max\(22px,env\(safe-area-inset-top\)\) 16px 12px/);
  assert.match(sourceHtml, /\.statsHero\{position:absolute/);
  assert.match(sourceHtml, /\.statsHero img\{display:block;width:100%;height:100%;max-height:none;object-fit:contain/);
  assert.doesNotMatch(sourceHtml, /object-position|statsHeroPanel\{[^}]*min-height:2/);
  assert.match(sourceHtml, /data-theme=dark/);
  assert.doesNotMatch(sourceHtml, /statsThemeMark|statsSun|statsMoon/);
});

test("Stats includes the approved activity heading, subtitle and three coloured metric icons", () => {
  assert.match(sourceHtml, /A snapshot of your writing/);
  assert.match(sourceHtml, /Wired Stats introduction/);
  assert.match(sourceHtml, /border-radius:18px 18px 0 0/);
  assert.match(statsJs, /activity: "Your activity"/);
  assert.match(statsJs, /rhythm: "When you write"/);
  assert.match(statsJs, /S\("rhythm"\)/);
  assert.match(statsJs, /statsTileIcon/);
  assert.match(statsJs, /posts: '<svg/);
  assert.match(statsJs, /icon-paper/);
  assert.match(statsJs, /icon-lines/);
  assert.match(statsJs, /words: '<svg/);
  assert.match(statsJs, /days: '<svg/);
  assert.match(statsJs, /icon-calendar/);
  assert.match(statsJs, /icon-dates/);
  assert.match(sourceHtml, /statsPrimaryMetrics \.statsTile/);
  assert.match(sourceHtml, /statsSecondaryMetrics \.statsTile:not\(:last-child\):after/);
  assert.match(statsJs, /tile\(f\.posts[\s\S]*tile\(f\.words[\s\S]*tile\(f\.days/);
  assert.match(statsJs, /tile\(f\.characters[\s\S]*tile\(f\.streak[\s\S]*tile\(f\.locked/);
  for (const locale of ["es", "fr", "de", "pt", "nl"]) {
    const line = statsJs.match(new RegExp("    " + locale + ": \\{[^\\n]+"))[0];
    for (const key of ["subtitle", "activity", "rhythm", "daysShort", "streakShort", "byMonth", "length"]) assert.match(line, new RegExp("\\b" + key + ": \\\""));
  }
});

test("Monthly chart has a readable numeric axis and current-month highlight", () => {
  assert.match(statsJs, /byMonth: "Monthly posting activity"/);
  assert.match(statsJs, /length: "Average writing length"/);
  assert.match(statsJs, /barChart\(monthly, 360, 132, \{ axis: true, highlightIndex: monthly\.length - 1, barWidth: 18\.5/);
  assert.match(statsJs, /const targetStep = rawMax \/ 3/);
  assert.match(statsJs, /const niceRatio = stepRatio <= 1 \? 1 : stepRatio <= 2 \? 2 : stepRatio <= 5 \? 5 : 10/);
  assert.match(statsJs, /Math.max\(2000, Math.ceil\(rawMax \/ 1000\) \* 1000\)/);
  assert.match(statsJs, /statsAxisLabel/);
  assert.match(statsJs, /highlightIndex: monthly\.length - 1/);
  assert.match(statsJs, /barWidth: 18\.5/);
});

test("Chart axis labels use the system font in light and dark themes", () => {
  for (const html of [sourceHtml, publishedHtml, darkPreviewHtml, publishedDarkPreviewHtml]) {
    assert.match(html, /statsAxisLabel[^}]*font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif/);
    assert.match(html, /statsAxisLabel[^}]*font-variant-numeric:tabular-nums/);
  }
});

test("Writing trend uses straight segments, visible points and an orange latest point", () => {
  assert.match(statsJs, /class: "statsLine"/);
  assert.match(sourceHtml, /statsLine[^}]*stroke-linejoin:miter/);
  assert.match(statsJs, /statsPointCurrent/);
  assert.match(statsJs, /class: "statsGridLine"/);
  assert.match(statsJs, /tick === 0/);
});

test("Both published root files stay synchronized with src through syncRoot", () => {
  assert.ok(syncRoot.includes('out = out.split("../").join("")'));
  assert.match(publishedHtml, /src="assets\/wired-stats-hero-light-extracted\.png"/);
  assert.doesNotMatch(publishedHtml, /\.\.\/assets\//);
  assert.equal(publishedJs, statsJs);
});
