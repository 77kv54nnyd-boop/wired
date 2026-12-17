/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// lainFeed: writes feed.xml, an RSS 2.0 feed with the last 20 commits of this repository.
// Each item is one commit: the title is the commit title, the description is the commit description
// without the trailer lines (Co-Authored-By, Claude-Session). It runs after every push in .github/workflows/feed.yml. To run it by hand: node tools/lainFeed.js
const fs = require("fs");
const { execFileSync } = require("child_process");

const REPO = "https://github.com/77kv54nnyd-boop/wired";
const MAX_ITEMS = 20;
const out = process.argv[2] || "feed.xml";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
// The commit description is plain text with [label](https://...) links. RSS readers show links only in HTML,
// so the text is turned into HTML first (links and line breaks), and that HTML is then escaped inside the feed item.
const describeHtml = (text) => {
  // Commit bodies are wrapped at about 72 columns, so a single line break is only a wrap and becomes a space;
  // a blank line stays a paragraph break. This also lets a link that is wrapped across two lines still match.
  const flowed = text.replace(/\r/g, "").replace(/\n\s*\n/g, "\u0001").replace(/\n/g, " ");
  const linkPattern = /\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g;
  let html = "";
  let last = 0;
  let match;
  while ((match = linkPattern.exec(flowed))) {
    html += esc(flowed.slice(last, match.index)) + '<a href="' + esc(match[2]) + '">' + esc(match[1]) + "</a>";
    last = match.index + match[0].length;
  }
  return (html + esc(flowed.slice(last))).replace(/\u0001/g, "<br><br>");
};
// The bot's own "Updated the RSS feed" commits are left out, so the 20 items are real changes (the page hides them too)
const log = execFileSync("git", ["log", "-n", String(MAX_ITEMS), "--invert-grep", "--grep=Updated the RSS feed", "--format=%H%x1f%ct%x1f%s%x1f%b%x1e"], { encoding: "utf8" });
const items = log.split("\x1e").map((r) => r.replace(/^\n+/, "")).filter((r) => r.trim().length > 0).map((r) => {
  const [hash, time, subject, body] = r.split("\x1f");
  const description = (body || "").split("\n").filter((l) => !/^\s*(\p{Extended_Pictographic}\uFE0F?\s*)?(Co-Authored-By|Claude-Session):/u.test(l)).join("\n").trim();
  return "<item><title>" + esc(subject) + "</title><link>" + REPO + "/commit/" + hash + "</link><guid isPermaLink=\"false\">" + hash + "</guid><pubDate>" + new Date(Number(time) * 1000).toUTCString() + "</pubDate><description>" + esc(describeHtml(description)) + "</description></item>";
});
const first = log.split("\x1e").find((r) => r.trim().length > 0);
const built = first ? new Date(Number(first.split("\x1f")[1]) * 1000).toUTCString() : new Date(0).toUTCString(); // an empty history still writes a valid feed
const xml = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Wired</title><link>' + REPO + '</link><description>Changes to the Wired project</description><lastBuildDate>' + built + "</lastBuildDate>" + items.join("") + "</channel></rss>";
fs.writeFileSync(out, xml + "\n");
console.log(out + ": " + items.length + " items, " + xml.length + " bytes");
