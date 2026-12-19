/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure date and duration formatting helpers used by Wired.
(function (root) {
  "use strict";

  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MONTHS_EN = Object.freeze(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
  const DATE_LOCALES = Object.freeze({ en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", pt: "pt-PT", nl: "nl-NL" });

  function isEnglish(language) {
    return !language || language === "en";
  }

  function dateLocale(language) {
    return DATE_LOCALES[language] || "en-GB";
  }

  // Format the stored timestamp in English, independently of the display language.
  function now(when) {
    const date = when || new Date();
    const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
    const month = date.toLocaleDateString("en-GB", { month: "short" });
    const clock = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    return weekday + " " + date.getDate() + ". " + month + " " + date.getFullYear() + " @ " + clock;
  }

  // A date and time as text: the English stored form or the selected display language.
  function dateTextOnScreen(date, language) {
    if (isEnglish(language)) return now(date);
    return new Intl.DateTimeFormat(dateLocale(language), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
  }

  // The name of a month, starting with a capital letter.
  function monthOnScreen(index, language, capitalize) {
    if (isEnglish(language)) return MONTH_NAMES[index];
    return capitalize(new Intl.DateTimeFormat(dateLocale(language), { month: "long" }).format(new Date(2026, index, 1)));
  }

  // A day and month, for example "2 Dec", in the selected language.
  function dayOnScreen(year, match, date, language) {
    if (isEnglish(language)) return date + " " + MONTHS_EN[match - 1];
    return new Intl.DateTimeFormat(dateLocale(language), { day: "numeric", month: "short" }).format(new Date(year, match - 1, date));
  }

  // Read a month and year from post time text such as "Sat 5. Dec 2026 @ 10:00 AM".
  function monthOfTime(time) {
    const match = /^\w+ (\d{1,2})\. (\w+) (\d{4}) @/.exec(time || "");
    if (!match) return null;
    const month = MONTH_NAMES.findIndex((name) => name.slice(0, 3) === match[2].slice(0, 3));
    return month < 0 ? null : { year: +match[3], month };
  }

  // Convert the stored English timestamp to the selected display locale.
  function timeOnScreen(text, isEnglish, months, dateTextOnScreen) {
    const match = /^\w{3} (\d{1,2})\. (\w{3}) (\d{4}) @ (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text || "");
    const month = match ? months.indexOf(match[2]) : -1;
    if (!match || month < 0 || isEnglish()) return text;
    const hour = (+match[4] % 12) + (match[6] === "PM" ? 12 : 0);
    return dateTextOnScreen(new Date(+match[3], month, +match[1], hour, +match[5]));
  }

  // Format a duration in words, using the supplied translation function.
  function durationText(seconds, t) {
    const seconds2 = Math.max(0, Math.round(seconds));
    if (seconds2 < 60) return t("lessThanMinute");
    const hours = Math.floor(seconds2 / 3600);
    const minutes = Math.round((seconds2 % 3600) / 60);
    const pick = (count, one, many) => (count === 1 ? t(one) : t(many)).replace("{n}", count);
    if (hours === 0) return pick(minutes, "aboutMinuteOne", "aboutMinuteMany");
    const hm = minutes === 60 ? [hours + 1, 0] : [hours, minutes];
    return pick(hm[0], "aboutHourOne", "aboutHourMany") + (hm[1] ? " " + pick(hm[1], "minuteOne", "minuteMany") : "");
  }

  // Format a clock duration such as "9 min 13 sec", using the supplied translation function.
  function clockText(seconds, t) {
    const seconds2 = Math.max(0, Math.round(seconds));
    const minutes = Math.floor(seconds2 / 60);
    const rest = seconds2 % 60;
    if (minutes === 0) return t("secOnly").replace("{s}", String(rest));
    return t("minSec").replace("{m}", String(minutes)).replace("{s}", String(rest));
  }

  const api = Object.freeze({ monthOfTime, timeOnScreen, durationText, clockText, MONTHS_EN, isEnglish, dateLocale, now, dateTextOnScreen, monthOnScreen, dayOnScreen });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainTime = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
