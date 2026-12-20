"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../src/wired.js"), "utf8");

test("wired.js aliases window.metaBodyOf without declaring a global-shadowing local", () => {
  const bindingLine = source.split("\n").find((line) => line.trim().endsWith("= window.metaBodyOf;"));
  assert.ok(bindingLine, "wired.js must capture the metaBodyOf parser from window");
  const localName = bindingLine.trim().slice("const ".length).split("=")[0].trim();
  assert.match(localName, /^[A-Za-z_$][\w$]*$/);
  assert.notEqual(localName, "metaBodyOf", "local binding must not shadow Safari's global metaBodyOf property");

  const context = vm.createContext({
    metaBodyOf: function globalMetaBodyOf() {},
    window: { metaBodyOf: function parser() {} }
  });
  assert.doesNotThrow(() => new vm.Script(bindingLine.trim()).runInContext(context));
  assert.ok(source.includes("visibleBodyOf(text, blogOf, mailOf, " + localName + ")"));
  assert.ok(source.includes("headerPresentOf(text, blogOf, mailOf, " + localName + ")"));
});
