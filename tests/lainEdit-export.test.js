/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { exportMarkdown, articleCss } = require("../src/lainExport.js");

test("Markdown export preserves valid footnote references and definitions with normalized IDs", () => {
  const markdown = exportMarkdown("# Article\n\nText [^source:1] and [^other].\n\n[^source:1]: First note\n    continued\n[^other]: Second note");
  assert.match(markdown, /Text \\[\\^fn-1\\] and \\[\\^fn-2\\]\\./);
  assert.match(markdown, /^\\[\\^fn-1\\]: First note$/m);
  assert.match(markdown, /^    continued$/m);
  assert.match(markdown, /^\\[\\^fn-2\\]: Second note$/m);
});

test("Markdown export preserves LainScript code blocks without rewriting their literal footnotes", () => {
  const markdown = exportMarkdown("Outside [^note].\n{{\nLiteral [^note] and [^other].\n}}\n\n[^note]: Definition");
  assert.match(markdown, /Outside \\[\\^fn-1\\]\\./);
  assert.match(markdown, /Literal \\[\\^note\\] and \\[\\^other\\]\\./);
  assert.match(markdown, /^\\[\\^fn-1\\]: Definition$/m);
});

test("Markdown export leaves undefined references intact and removes CRLF ambiguity", () => {
  const markdown = exportMarkdown("Text [^missing].\\r\\n\\r\\n[^unused]: Note");
  assert.match(markdown, /Text \\[\\^missing\\]\\./);
  assert.match(markdown, /^\\[\\^fn-1\\]: Note$/m);
  assert.doesNotMatch(markdown, /\\r/);
});

test("exported HTML stylesheet constrains mobile content and long text", () => {
  const css = articleCss();
  for (const rule of ["box-sizing:border-box", "width:100%", "max-width:680px", "overflow-x:hidden", "img,video,iframe,canvas,svg{max-width:100%", "overflow-wrap:anywhere", "@media(max-width:600px)", "table{display:block;max-width:100%;overflow-x:auto}"]) {
    assert.ok(css.includes(rule), "missing responsive CSS rule: " + rule);
  }
});
