"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../src/wired.js"), "utf8");

for (const [globalName, localName] of [["metaBodyOf", "metaBodyParser"], ["mailOf", "mailParser"]]) {
  test("wired.js aliases window." + globalName + " without declaring a global-shadowing local", () => {
    const bindingLine = source.split("\n").find((line) => line.trim() === "const " + localName + " = window." + globalName + ";");
    assert.ok(bindingLine, "wired.js must capture the " + globalName + " parser from window");
    assert.notEqual(localName, globalName, "local binding must not shadow Safari's global " + globalName + " property");

    const context = vm.createContext({
      [globalName]: function globalParser() {},
      window: { [globalName]: function parser() {} }
    });
    assert.doesNotThrow(() => new vm.Script(bindingLine.trim()).runInContext(context));
    assert.ok(source.includes("visibleBodyOf(text, blogOf, mailParser, metaBodyParser)"));
    assert.ok(source.includes("headerPresentOf(text, blogOf, mailParser, metaBodyParser)"));
  });
}
