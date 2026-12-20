"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const wiredSource = fs.readFileSync(require.resolve("../src/wired.js"), "utf8");
const parserSource = fs.readFileSync(require.resolve("../tools/lainRegex.js"), "utf8");
const rootSource = fs.readFileSync(require.resolve("../wired.js"), "utf8");

// These are classic scripts: top-level declarations become global lexical bindings.
// Keep wired.js local aliases distinct from names published by earlier scripts.
function declaredNames(source, pattern) {
  return [...source.matchAll(pattern)].map((match) => match[1]);
}

const parserGlobals = declaredNames(
  parserSource,
  /^(?:const|let|var|class|function)\\s+([A-Za-z_$][\\w$]*)/gm
);
const wiredTopLevel = declaredNames(
  wiredSource,
  /^  (?:const|let|var|class|function)\\s+([A-Za-z_$][\\w$]*)/gm
);

test("wired.js does not redeclare any top-level parser global from lainRegex.js", () => {
  const collisions = parserGlobals.filter((name) => wiredTopLevel.includes(name));
  assert.deepEqual(collisions, [], "rename local aliases that shadow parser globals");
});

for (const [globalName, localName] of [
  ["metaBodyOf", "metaBodyParser"],
  ["mailOf", "mailParser"],
  ["blogOf", "blogParser"]
]) {
  test("wired.js aliases window." + globalName + " without declaring a global-shadowing local", () => {
    const bindingLine = wiredSource.split("\\n").find((line) => line.trim() === "const " + localName + " = window." + globalName + ";");
    assert.ok(bindingLine, "wired.js must capture the " + globalName + " parser from window");
    assert.notEqual(localName, globalName, "local binding must not shadow Safari's global " + globalName + " property");

    const context = vm.createContext({
      [globalName]: function globalParser() {},
      window: { [globalName]: function parser() {} }
    });
    assert.doesNotThrow(() => new vm.Script(bindingLine.trim()).runInContext(context));
  });
}

test("published wired.js stays synchronized with src/wired.js", () => {
  assert.equal(rootSource, wiredSource);
});
