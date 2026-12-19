/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainRecovery.js");
const { DB_MARK, recoveryText, recoveryBytes, restoreSummaryText, isDbSealed } = api;

const messages = {
  restoredPostOne: "1 post restored",
  restoredPostMany: "{n} posts restored",
  restoredFileOne: "1 file restored",
  restoredFileMany: "{n} files restored",
  skippedOne: "1 item skipped",
  skippedMany: "{n} items skipped"
};
const translate = (key) => messages[key];

test("exports a frozen API with recovery and restore-summary helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["DB_MARK", "convertLegacyEntry", "isDbSealed", "recoveryBytes", "recoveryText", "restoreSummaryText"]);
  assert.equal(DB_MARK, "⁣db1:");
  for (const [key, value] of Object.entries(api)) {
    if (key !== "DB_MARK") assert.equal(typeof value, "function");
  }
});

test("formats singular post and file counts", () => {
  assert.equal(restoreSummaryText(translate, 1, 1, 0), "1 post restored, 1 file restored.");
});

test("formats plural post and file counts", () => {
  assert.equal(restoreSummaryText(translate, 3, 8, 0), "3 posts restored, 8 files restored.");
});

test("includes singular skipped count", () => {
  assert.equal(restoreSummaryText(translate, 1, 2, 1), "1 post restored, 2 files restored, 1 item skipped.");
});

test("includes plural skipped count", () => {
  assert.equal(restoreSummaryText(translate, 4, 5, 7), "4 posts restored, 5 files restored, 7 items skipped.");
});

test("omits skipped items when the count is zero", () => {
  assert.equal(restoreSummaryText(translate, 0, 0, 0), "0 posts restored, 0 files restored.");
});

test("uses the injected translator and substitutes counts in translated templates", () => {
  const calls = [];
  const customTranslate = (key) => {
    calls.push(key);
    return ({ restoredPostOne: "ONE POST", restoredPostMany: "POSTS {n}", restoredFileOne: "ONE FILE", restoredFileMany: "FILES {n}", skippedOne: "ONE SKIP", skippedMany: "SKIPS {n}" })[key];
  };
  assert.equal(restoreSummaryText(customTranslate, 2, 1, 3), "POSTS 2, ONE FILE, SKIPS 3.");
  assert.deepEqual(calls, ["restoredPostMany", "restoredFileOne", "skippedMany"]);
});

test("recovery-key helpers retain their existing round-trip behavior", () => {
  const bytes = Uint8Array.from({ length: 16 }, (_, i) => i);
  assert.deepEqual(recoveryBytes(recoveryText(bytes)), bytes);
});


test("detects the existing database-sealed marker", () => {
  assert.equal(isDbSealed("⁣db1:payload"), true);
});

test("does not classify ordinary, empty, or non-string values as database-sealed", () => {
  for (const value of ["", "plain text", "db1:payload", null, undefined, 0, {}, new String("⁣db1:payload")]) {
    assert.equal(isDbSealed(value), false);
  }
});
