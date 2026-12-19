/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { isEnglish, dateLocale, now, dateTextOnScreen, monthOnScreen, dayOnScreen } = require("../src/lainTime.js");

test("recognizes English and selects supported locale identifiers", () => {
  assert.equal(isEnglish(undefined), true);
  assert.equal(isEnglish(""), true);
  assert.equal(isEnglish("en"), true);
  assert.equal(isEnglish("nl"), false);
  assert.equal(dateLocale("nl"), "nl-NL");
  assert.equal(dateLocale("es"), "es-ES");
  assert.equal(dateLocale("fr"), "fr-FR");
  assert.equal(dateLocale("de"), "de-DE");
  assert.equal(dateLocale("pt"), "pt-PT");
  assert.equal(dateLocale("unknown"), "en-GB");
});

test("keeps stored timestamps in the established English format", () => {
  const date = new Date(2026, 10, 13, 7, 9);
  const expected = date.toLocaleDateString("en-GB", { weekday: "short" }) + " 13. " +
    date.toLocaleDateString("en-GB", { month: "short" }) + " 2026 @ " +
    date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  assert.equal(now(date), expected);
  assert.equal(dateTextOnScreen(date, "en"), expected);
  assert.equal(dateTextOnScreen(date, undefined), expected);
});

test("formats localized date-time through the selected locale", () => {
  const date = new Date(2026, 10, 13, 7, 9);
  for (const language of ["es", "fr", "de", "pt", "nl"]) {
    const expected = new Intl.DateTimeFormat(dateLocale(language), {
      weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(date);
    assert.equal(dateTextOnScreen(date, language), expected);
  }
});

test("formats English and localized month names", () => {
  assert.equal(monthOnScreen(0, "en", value => value), "January");
  assert.equal(monthOnScreen(11, undefined, value => value), "December");
  let received = "";
  const result = monthOnScreen(10, "nl", value => {
    received = value;
    return value.toUpperCase();
  });
  assert.equal(received, new Intl.DateTimeFormat("nl-NL", { month: "long" }).format(new Date(2026, 10, 1)));
  assert.equal(result, received.toUpperCase());
});

test("formats English and localized day/month labels", () => {
  assert.equal(dayOnScreen(2026, 12, 2, "en"), "2 Dec");
  assert.equal(dayOnScreen(2026, 1, 5, undefined), "5 Jan");
  const date = new Date(2026, 11, 2);
  const expected = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short" }).format(date);
  assert.equal(dayOnScreen(2026, 12, 2, "nl"), expected);
});
