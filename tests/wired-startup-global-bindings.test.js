"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../src/wired.js"), "utf8");

test("wired.js aliases window.metaBodyOf without declaring a global-shadowing local", () => {
  const declaration = source.match(/^\\s*const\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*window\\.metaBodyOf;\\s*$/m);
  assert.ok(declaration, "wired.js must capture the metaBodyOf parser from window");
  const localName = declaration[1];
  assert.notEqual(localName, "metaBodyOf", "local binding must not shadow Safari's global metaBodyOf property");

  const context = vm.createContext({
    metaBodyOf: function globalMetaBodyOf() {},
    window: { metaBodyOf: function parser() {} }
  });
  assert.doesNotThrow(() => new vm.Script(declaration[0]).runInContext(context));
  assert.match(source, new RegExp("visibleBodyOf\\\\(text, blogOf, mailOf, " + localName + "\\\\)"));
  assert.match(source, new RegExp("headerPresentOf\\\\(text, blogOf, mailOf, " + localName + "\\\\)"));
});
