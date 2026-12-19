/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainTime.js");
const { monthOfTime, timeOnScreen, durationText, clockText } = api;

test("exports a frozen API with the date and duration helpers", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api).sort(), ["MONTHS_EN", "clockText", "dateLocale", "dateTextOnScreen", "dayOnScreen", "durationText", "isEnglish", "monthOfTime", "monthOnScreen", "now", "timeOnScreen"]);
  for (const fn of [monthOfTime, timeOnScreen, durationText, clockText, api.isEnglish, api.dateLocale, api.now, api.dateTextOnScreen, api.monthOnScreen, api.dayOnScreen]) assert.equal(typeof fn, "function");
});

test("parses English post month and year from the displayed timestamp", () => {
  assert.deepEqual(monthOfTime("Sat 5. Dec 2026 @ 10:00 AM"), { year: 2026, month: 11 });
  assert.deepEqual(monthOfTime("Mon 1. Jan 2024 @ 12:00 PM"), { year: 2024, month: 0 });
  assert.deepEqual(monthOfTime("Fri 29. Feb 2024 @ 8:30 AM"), { year: 2024, month: 1 });
});

test("rejects malformed and unknown-month timestamps", () => {
  for (const value of ["", null, undefined, "5. Dec 2026", "Sat 5. Xxx 2026 @ 10:00 AM", "Sat 5 December 2026 @ 10:00 AM"]) {
    assert.equal(monthOfTime(value), null);
  }
});

const translations = {
  lessThanMinute: "less than a minute",
  aboutMinuteOne: "about {n} minute",
  aboutMinuteMany: "about {n} minutes",
  aboutHourOne: "about {n} hour",
  aboutHourMany: "about {n} hours",
  minuteOne: "{n} minute",
  minuteMany: "{n} minutes",
  secOnly: "{s} sec",
  minSec: "{m} min {s} sec"
};
const t = key => translations[key];

test("formats short, rounded, minute and hour durations with translations", () => {
  assert.equal(durationText(0, t), "less than a minute");
  assert.equal(durationText(59, t), "less than a minute");
  assert.equal(durationText(60, t), "about 1 minute");
  assert.equal(durationText(89, t), "about 1 minute");
  assert.equal(durationText(90, t), "about 2 minutes");
  assert.equal(durationText(3600, t), "about 1 hour");
  assert.equal(durationText(3660, t), "about 1 hour 1 minute");
  assert.equal(durationText(3599, t), "about 60 minutes");
  assert.equal(durationText(7200, t), "about 2 hours");
});

test("formats clock durations in seconds or minutes and seconds", () => {
  assert.equal(clockText(0, t), "0 sec");
  assert.equal(clockText(59, t), "59 sec");
  assert.equal(clockText(60, t), "1 min 0 sec");
  assert.equal(clockText(553, t), "9 min 13 sec");
  assert.equal(clockText(59.6, t), "1 min 0 sec");
});
