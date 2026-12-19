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

  const api = Object.freeze({ monthOfTime, timeOnScreen, durationText, clockText });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainTime = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
