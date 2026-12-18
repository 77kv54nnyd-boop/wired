/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Run the actual pure calculation functions from src/stats.js in Node.
// Rendering is not started: the DOMContentLoaded callback is deliberately inert.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../src/stats.js"), "utf8");
const marker = '\n  if (document.readyState === "loading")';
assert.ok(source.includes(marker), "stats.js render bootstrap marker must exist");
const exposed = source.replace(marker, `
  globalThis.__statsTest = {
    parseTime, figures, perMonth, averageLengthPerMonth, topTags,
    weekdayCounts, hourCounts, mediaMix, heatCounts
  };
${marker}`);
const context = vm.createContext({
  window: { wiredLang: "en" },
  document: { readyState: "loading", addEventListener() {} }
});
vm.runInContext(exposed, context, { filename: "src/stats.js" });
const stats = context.__statsTest;

function date(value) {
  return new Date(value + "T12:00:00");
}
function record(day, text = "", extra = {}) {
  return { date: date(day), text, locked: false, capsule: false, photo: false, video: false, audio: false, pdf: false, ...extra };
}
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test("parseTime accepts the stored English timestamp and converts AM/PM correctly", () => {
  assert.equal(stats.parseTime("Fri 13. Nov 2026 @ 07:59 AM").toISOString(), "2026-11-13T07:59:00.000Z");
  assert.equal(stats.parseTime("Fri 13. Nov 2026 @ 12:00 AM").getHours(), 0);
  assert.equal(stats.parseTime("Fri 13. Nov 2026 @ 12:00 PM").getHours(), 12);
  assert.equal(stats.parseTime("Fri 13. Nov 2026 @ 11:45 PM").getHours(), 23);
  assert.equal(stats.parseTime("not a date"), null);
  assert.equal(stats.parseTime("Fri 13. Xxx 2026 @ 07:59 AM"), null);
});

test("figures counts posts, Unicode characters, words, unique days and best streak", () => {
  const result = stats.figures([
    record("2026-11-10", "hello 🌍"),
    record("2026-11-11", "two  words\n here"),
    record("2026-11-11", null, { locked: true }),
    record("2026-11-13", "é")
  ]);
  assert.deepEqual(plain({
    posts: result.posts, characters: result.characters, words: result.words,
    days: result.days, streak: result.streak, locked: result.locked, capsules: result.capsules
  }), { posts: 4, characters: 24, words: 6, days: 3, streak: 2, locked: 1, capsules: 0 });
  assert.equal(result.readable.length, 3);
});

test("figures excludes locked text and capsule text from text totals", () => {
  const result = stats.figures([
    record("2026-11-10", null, { locked: true }),
    record("2026-11-11", null, { capsule: true }),
    record("2026-11-12", "readable words")
  ]);
  assert.equal(result.posts, 3);
  assert.equal(result.locked, 1);
  assert.equal(result.capsules, 1);
  assert.equal(result.characters, 14);
  assert.equal(result.words, 2);
  assert.equal(result.readable.length, 1);
});

test("figures handles empty input", () => {
  const result = stats.figures([]);
  assert.deepEqual(plain({ posts: result.posts, characters: result.characters, words: result.words, days: result.days, streak: result.streak }), {
    posts: 0, characters: 0, words: 0, days: 0, streak: 0
  });
});

test("perMonth counts only records in the supplied months", () => {
  const months = [new Date(2026, 9, 1), new Date(2026, 10, 1), new Date(2026, 11, 1)];
  const result = stats.perMonth([
    record("2026-10-02"), record("2026-10-20"), record("2026-11-01"), record("2025-11-01")
  ], months);
  assert.deepEqual(plain(result.map(x => x.value)), [2, 1, 0]);
});

test("averageLengthPerMonth uses Unicode code points and rounds the mean", () => {
  const months = [new Date(2026, 9, 1), new Date(2026, 10, 1)];
  const result = stats.averageLengthPerMonth([
    record("2026-10-02", "abc"), record("2026-10-03", "🌍🌍")
  ], months);
  assert.deepEqual(plain(result.map(x => x.value)), [3, 0]);
});

test("topTags counts case-insensitively, supports mentions and ignores embedded markers", () => {
  const result = stats.topTags([
    record("2026-11-01", "#Wired @Alice #wired x#ignored https://x.test/#fragment"),
    record("2026-11-02", "hello #AI and @alice")
  ], 10);
  assert.deepEqual(plain(result), [
    { label: "#wired", value: 2 },
    { label: "@alice", value: 2 },
    { label: "#ai", value: 1 }
  ]);
});

test("weekdayCounts returns Monday-first counts", () => {
  const result = stats.weekdayCounts([
    record("2026-11-16"), // Monday
    record("2026-11-17"), // Tuesday
    record("2026-11-22")  // Sunday
  ]);
  assert.deepEqual(plain(result.map(x => x.value)), [1, 1, 0, 0, 0, 0, 1]);
});

test("hourCounts returns 24 bins and counts each local hour", () => {
  const result = stats.hourCounts([
    { date: new Date(2026, 10, 1, 0) },
    { date: new Date(2026, 10, 1, 13) },
    { date: new Date(2026, 10, 1, 13) },
    { date: new Date(2026, 10, 1, 23) }
  ]);
  assert.equal(result.length, 24);
  assert.deepEqual(plain([result[0].value, result[13].value, result[23].value]), [1, 2, 1]);
});

test("mediaMix counts each media type and classifies only media-free posts as text", () => {
  const result = stats.mediaMix([
    record("2026-11-01"),
    record("2026-11-02", "", { photo: true, video: true }),
    record("2026-11-03", "", { audio: true }),
    record("2026-11-04", "", { pdf: true })
  ]);
  assert.deepEqual(plain(result), { text: 1, photos: 1, videos: 1, sound: 1, pdfs: 1 });
});

test("heatCounts produces the requested daily window and counts multiple posts per day", () => {
  const today = new Date();
  const todayKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  const result = stats.heatCounts([
    record(todayKey), record(todayKey), record("2000-01-01")
  ], 7);
  assert.equal(result.length, 7);
  assert.equal(result[6].value, 2);
  assert.equal(result.slice(0, 6).reduce((sum, x) => sum + x.value, 0), 0);
});
