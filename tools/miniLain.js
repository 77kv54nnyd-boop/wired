// miniLain phase 1: removes comments, indentation and blank lines from JavaScript files.
// It uses the TypeScript parser, so strings, regular expressions and template text are never changed.
// A license block comment at the top of a file is kept. Strict mode is kept exactly as the file had it.
// Usage: node tools/miniLain.js src/input.js output.js   (TS_PATH = folder of the typescript package, for example node_modules/typescript)
const fs = require("fs");
const ts = require(process.env.TS_PATH);
const [, , input, output] = process.argv;
const src = fs.readFileSync(input, "utf8");
const result = ts.transpileModule(src, {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, removeComments: true, sourceMap: false, allowJs: true },
  fileName: input,
  reportDiagnostics: true,
});
if (result.diagnostics && result.diagnostics.length) {
  const msg = result.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")).join("; ");
  console.error("miniLain: " + input + ": " + msg);
  process.exit(1);
}
let body = result.outputText;
// The parser adds "use strict" at the top, so remove it unless the file starts with it itself
const bare = src.replace(/^(\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/))*/, "");
if (!/^\s*["']use strict["'];?/.test(bare)) body = body.replace(/^\s*"use strict";\s*\n?/, "");
let header = "";
const lic = /^\s*\/\*[\s\S]*?\*\//.exec(src);
if (lic && /License/.test(lic[0])) header = lic[0].trim() + "\n";
const lines = body.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
fs.writeFileSync(output, header + lines.join("\n") + "\n");
console.log(input + ": " + src.length + " -> " + fs.statSync(output).size + " bytes");
