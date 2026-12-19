/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
(function (root) {
  "use strict";
  // Formats a blog date with its optional time, preserving the stored date text.
  function blogDateTime(blog) {
    return blog.time ? blog.date + " " + blog.time : blog.date;
  }
  function visibleBody(text, blogOf, mailOf, metaBodyOf) {
    const blog = blogOf(text);
    if (blog) return blog.body;
    const mail = mailOf(text);
    if (mail) return mail.body;
    const meta = metaBodyOf(text);
    return meta !== null ? meta : text;
  }
  // Return the readable post body without its optional time-capsule line.
  function visibleText(text, capsuleOf) {
    const capsule = capsuleOf(text);
    return capsule ? capsule.body : (text || "");
  }
  // A header is present when a blog, mail, or metadata parser recognizes it, or its opening fields have begun.
  function headerPresent(text, blogOf, mailOf, metaBodyOf) {
    return !!(blogOf(text) || mailOf(text) || metaBodyOf(text) !== null || /^\s*[-\u2014]{2,}\s*\n\s*(author|to)\s*:/i.test(text));
  }
  function findNextCodeClosers(lines) {
    const nextClose = new Array(lines.length);
    let closeAt = -1;
    for (let position = lines.length - 1; position >= 0; position--) {
      nextClose[position] = closeAt;
      if (lines[position].trim() === "}}") closeAt = position;
    }
    return nextClose;
  }
  function codeBlocksOf(text) {
    const lines = String(text || "").split("\n");
    const blocks = [];
    // Find all closing delimiters in one backward pass, keeping parsing linear in input size.
    const nextClose = findNextCodeClosers(lines);
    for (let index = 0; index < lines.length; index++) {
      if (lines[index].trim() !== "{{") continue;
      const end = nextClose[index];
      if (end > index) {
        blocks.push(lines.slice(index + 1, end).join("\n"));
        index = end;
      }
    }
    return blocks;
  }
  function collectFootnotes(lines) {
    const noteText = new Map();
    const skipLine = new Array(lines.length).fill(false);
    for (let k = 0; k < lines.length; k++) {
      const found = /^\[\^([^\s\]]+)\]:[ \t]*(.*)$/.exec(lines[k]);
      if (!found || noteText.has(found[1])) continue;
      const paragraphs = [found[2]];
      skipLine[k] = true;
      let current = "";
      for (let q = k + 1; q < lines.length && (/^(?: {4}|\t)/.test(lines[q]) || lines[q].trim() === ""); q++) {
        skipLine[q] = true;
        if (lines[q].trim() === "") { if (current) { paragraphs.push(current); current = ""; } }
        else current = current ? current + " " + lines[q].trim() : lines[q].trim();
      }
      if (current) paragraphs.push(current);
      noteText.set(found[1], paragraphs);
    }
    return { noteText, skipLine };
  }
  function parseMoodRun(lines, start) {
    const moodLine = /^\s*(\d{1,2})\s+([AWSNFDH])\s*$/;
    const first = moodLine.exec(lines[start] || "");
    if (!first || Number(first[1]) < 1 || Number(first[1]) > 31) return null;
    const days = [];
    let nextIndex = start;
    while (nextIndex < lines.length) {
      const found = moodLine.exec(lines[nextIndex]);
      if (!found) break;
      const day = Number(found[1]);
      if (day < 1 || day > 31) break;
      days.push({ day, mood: found[2] });
      nextIndex++;
    }
    return { days, nextIndex };
  }
  function classifyLainScriptLine(line) {
    if (typeof line !== "string") throw new TypeError("line must be a string");
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) return { type: "rule", classes: ["md-rule"], text: "" };
    const classes = ["md-line"];
    let text = line;
    let match;
    if ((match = /^(#{1,4})\s+(.*)$/.exec(line))) {
      classes.push("md-heading", "md-h" + match[1].length);
      text = match[2];
    } else if ((match = /^((?:>\s?)+)(.*)$/.exec(line))) {
      const level = Math.min(4, (match[1].match(/>/g) || []).length);
      classes.push("md-quote", "md-quote-" + level);
      text = match[2];
    } else {
      const lead = /^([ \t]*)(.*)$/.exec(line);
      const depth = Math.min(4, Math.floor(lead[1].replace(/\t/g, "  ").length / 2));
      if (depth > 0) classes.push("md-indent-" + depth);
      text = lead[2];
      if ((match = /^[-*+]\s+(.*)$/.exec(text))) {
        text = "\u2022 " + match[1];
        classes.push("md-item");
      } else if ((match = /^(\d{1,3})[.)]\s+(.*)$/.exec(text))) {
        text = match[1] + ". " + match[2];
        classes.push("md-item");
      }
    }
    return { type: "line", classes, text };
  }
  const api = Object.freeze({ blogDateTime, visibleBody, visibleText, headerPresent, findNextCodeClosers, codeBlocksOf, collectFootnotes, parseMoodRun, classifyLainScriptLine });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainScript = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
