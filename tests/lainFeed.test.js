/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Run the actual RSS generator in isolated temporary Git repositories.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");

const generator = path.join(__dirname, "../tools/lainFeed.js");
const repoUrl = "https://github.com/77kv54nnyd-boop/wired";

function git(cwd, args, env = {}) {
  return execFileSync("git", args, {
    cwd, encoding: "utf8", env: { ...process.env, ...env }
  }).trim();
}
function makeRepo(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "wired-rss-test-"));
  git(cwd, ["init", "-q"]);
  git(cwd, ["config", "user.name", "RSS Test"]);
  git(cwd, ["config", "user.email", "rss-test@example.invalid"]);
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}
function commit(cwd, subject, body = "", timestamp = 1_800_000_000) {
  const date = new Date(timestamp * 1000).toISOString();
  const args = ["commit", "--allow-empty", "-q", "-m", subject];
  if (body) args.push("-m", body);
  git(cwd, args, { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  return git(cwd, ["rev-parse", "HEAD"]);
}
function generate(cwd) {
  const output = path.join(cwd, "generated-feed.xml");
  const result = spawnSync(process.execPath, [generator, output], { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /generated-feed\.xml: \d+ items, \d+ bytes/);
  return fs.readFileSync(output, "utf8");
}
function items(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
}
function decodeXml(value) {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function tag(item, name) {
  const match = item.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">"));
  assert.ok(match, "expected <" + name + "> in RSS item");
  return decodeXml(match[1]);
}

test("writes a valid empty RSS 2.0 feed when history has no feedable commits", t => {
  const cwd = makeRepo(t);
  commit(cwd, "Updated the RSS feed", "Generated feed.");
  const xml = generate(cwd);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?><rss version="2\.0">/);
  assert.ok(xml.includes("<channel><title>Wired</title>"));
  assert.ok(xml.includes("<link>" + repoUrl + "</link>"));
  assert.ok(xml.includes("<lastBuildDate>Thu, 01 Jan 1970 00:00:00 GMT</lastBuildDate>"));
  assert.deepEqual(items(xml), []);
  assert.ok(xml.endsWith("</channel></rss>\n"));
});

test("writes commit title, permalink, GUID, description and UTC dates", t => {
  const cwd = makeRepo(t);
  const timestamp = 1_800_000_000;
  const hash = commit(cwd, "Add a useful feature", "A short description.", timestamp);
  const xml = generate(cwd);
  const [item] = items(xml);
  assert.equal(items(xml).length, 1);
  assert.equal(tag(item, "title"), "Add a useful feature");
  assert.equal(tag(item, "link"), repoUrl + "/commit/" + hash);
  assert.equal(tag(item, "guid"), hash);
  assert.match(item, /<guid isPermaLink="false">/);
  assert.equal(tag(item, "pubDate"), new Date(timestamp * 1000).toUTCString());
  assert.equal(tag(item, "description"), "A short description.");
  assert.ok(xml.includes("<lastBuildDate>" + new Date(timestamp * 1000).toUTCString() + "</lastBuildDate>"));
});

test("escapes XML metacharacters in commit titles and descriptions", t => {
  const cwd = makeRepo(t);
  commit(cwd, "Fix <search> & \"quotes\" and apostrophe '", "Use <safe> & \"quoted\" 'text'.");
  const xml = generate(cwd);
  assert.ok(xml.includes("<title>Fix &lt;search&gt; &amp; &quot;quotes&quot; and apostrophe &apos;</title>"));
  assert.ok(xml.includes("Use &amp;lt;safe&amp;gt; &amp;amp; &amp;quot;quoted&amp;quot; &amp;apos;text&amp;apos;"));
  const [item] = items(xml);
  assert.equal(tag(item, "title"), "Fix <search> & \"quotes\" and apostrophe '");
  assert.equal(tag(item, "description"), "Use &lt;safe&gt; &amp; &quot;quoted&quot; &apos;text&apos;.");
});

test("converts HTTPS Markdown links to escaped HTML inside the RSS description", t => {
  const cwd = makeRepo(t);
  commit(cwd, "Document a link", 'See [Guide & <tips>](https://example.com/a?x=1&y=2) for details.');
  const [item] = items(generate(cwd));
  assert.equal(tag(item, "description"),
    'See <a href="https://example.com/a?x=1&amp;y=2">Guide &amp; &lt;tips&gt;</a> for details.');
});

test("joins wrapped lines and preserves paragraph breaks and wrapped link labels", t => {
  const cwd = makeRepo(t);
  commit(cwd, "Add wrapped notes", [
    "First line continues", "on the next line.", "",
    "Read [the long", "guide](https://example.com/path) for more."
  ].join("\n"));
  const [item] = items(generate(cwd));
  assert.equal(tag(item, "description"),
    'First line continues on the next line.<br><br>Read <a href="https://example.com/path">the long guide</a> for more.');
});

test("removes Co-Authored-By and emoji-prefixed Claude-Session trailers", t => {
  const cwd = makeRepo(t);
  commit(cwd, "Add contributor notes", [
    "Keep this description.", "",
    "Co-Authored-By: Helper <helper@example.invalid>",
    "🤖 Claude-Session: session-secret",
    "Reviewed-by: Reviewer <reviewer@example.invalid>"
  ].join("\n"));
  const [item] = items(generate(cwd));
  const description = tag(item, "description");
  assert.match(description, /Keep this description\./);
  assert.match(description, /Reviewed-by: Reviewer/);
  assert.doesNotMatch(description, /Co-Authored-By|Claude-Session|session-secret/);
});

test("excludes feed-update commits without using up the 20 real-entry limit", t => {
  const cwd = makeRepo(t);
  const hashes = [];
  for (let i = 1; i <= 23; i++) {
    hashes.push(commit(cwd, "Real change " + String(i).padStart(2, "0"), "", 1_800_000_000 + i));
  }
  commit(cwd, "Updated the RSS feed", "Generated feed.", 1_800_000_100);
  const actual = items(generate(cwd));
  assert.equal(actual.length, 20);
  assert.equal(tag(actual[0], "title"), "Real change 23");
  assert.equal(tag(actual[19], "title"), "Real change 04");
  assert.doesNotMatch(actual.join(""), /Updated the RSS feed/);
  assert.ok(tag(actual[0], "link").endsWith(hashes[22]));
  assert.ok(tag(actual[19], "link").endsWith(hashes[3]));
  assert.doesNotMatch(actual.join(""), /Real change 0[123]/);
});

test("keeps the 20 newest commits in descending order", t => {
  const cwd = makeRepo(t);
  for (let i = 1; i <= 25; i++) {
    commit(cwd, "Entry " + String(i).padStart(2, "0"), "", 1_800_001_000 + i);
  }
  const actual = items(generate(cwd));
  assert.equal(actual.length, 20);
  assert.equal(tag(actual[0], "title"), "Entry 25");
  assert.equal(tag(actual[19], "title"), "Entry 06");
});
