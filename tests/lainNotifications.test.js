/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainNotifications.js");
const { notificationOf } = api;

test("exports a frozen API containing notificationOf", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api), ["notificationOf"]);
  assert.equal(typeof notificationOf, "function");
});

test("extracts a Notification header and preserves its message text", () => {
  assert.deepEqual(notificationOf("--\nNotification: Remember to publish\n--\nPost body"), {
    text: "Remember to publish",
    when: null
  });
});

test("parses Date and Time fields case-insensitively", () => {
  const result = notificationOf("--\nnotification: Meeting\ndate: 2026-12-18\ntime: 09:30\n--");
  assert.equal(result.text, "Meeting");
  assert.ok(result.when instanceof Date);
  assert.equal(result.when.getFullYear(), 2026);
  assert.equal(result.when.getMonth(), 11);
  assert.equal(result.when.getDate(), 18);
  assert.equal(result.when.getHours(), 9);
  assert.equal(result.when.getMinutes(), 30);
  assert.equal(result.when.getSeconds(), 0);
});

test("uses midnight when Date is present without Time", () => {
  const result = notificationOf("--\nNotification: Start\nDate: 2026-01-02\n--");
  assert.equal(result.when.getFullYear(), 2026);
  assert.equal(result.when.getMonth(), 0);
  assert.equal(result.when.getDate(), 2);
  assert.equal(result.when.getHours(), 0);
  assert.equal(result.when.getMinutes(), 0);
});

test("returns a null date for an invalid date or time but keeps the notification", () => {
  assert.deepEqual(notificationOf("--\nNotification: Keep this\nDate: not-a-date\n--"), {
    text: "Keep this",
    when: null
  });
  assert.deepEqual(notificationOf("--\nNotification: Keep this\nDate: 2026-12-18\nTime: invalid\n--"), {
    text: "Keep this",
    when: null
  });
});

test("ignores Time without Date and uses the last occurrence of duplicate fields", () => {
  const result = notificationOf("--\nNotification: First\nNotification: Final\nTime: 12:45\n--");
  assert.deepEqual(result, { text: "Final", when: null });
});

test("returns null when the header, closing delimiter, or Notification field is missing", () => {
  assert.equal(notificationOf("Notification: outside a header"), null);
  assert.equal(notificationOf("--\nNotification: no closing delimiter"), null);
  assert.equal(notificationOf("--\nDate: 2026-12-18\n--"), null);
  assert.equal(notificationOf(""), null);
  assert.equal(notificationOf(null), null);
});

test("ignores malformed header lines and preserves colons in the message", () => {
  assert.deepEqual(notificationOf("--\nnot a field\nNotification: Call at 10:30\n--"), {
    text: "Call at 10:30",
    when: null
  });
});
