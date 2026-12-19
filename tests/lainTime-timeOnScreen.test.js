/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { timeOnScreen } = require("../src/lainTime.js");

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

test("preserves English, malformed, and unknown-month timestamps", () => {
  const format = () => { throw new Error("formatter must not run"); };
  for (const value of ["Fri 13. Nov 2026 @ 07:59 AM", "", null, undefined, "13. Nov 2026", "Fri 13. Xxx 2026 @ 07:59 AM"]) {
    assert.equal(timeOnScreen(value, () => true, months, format), value);
  }
});

test("formats a recognized timestamp through the supplied locale formatter", () => {
  let received;
  const result = timeOnScreen("Fri 13. Nov 2026 @ 07:59 AM", () => false, months, date => {
    received = date;
    return "localized date";
  });
  assert.equal(result, "localized date");
  assert.equal(received.getFullYear(), 2026);
  assert.equal(received.getMonth(), 10);
  assert.equal(received.getDate(), 13);
  assert.equal(received.getHours(), 7);
  assert.equal(received.getMinutes(), 59);
});

test("converts 12 AM and 12 PM using 24-hour Date values", () => {
  const hours = [];
  for (const value of ["Fri 13. Nov 2026 @ 12:05 AM", "Fri 13. Nov 2026 @ 12:05 PM"]) {
    timeOnScreen(value, () => false, months, date => {
      hours.push(date.getHours());
      return "localized";
    });
  }
  assert.deepEqual(hours, [0, 12]);
});
