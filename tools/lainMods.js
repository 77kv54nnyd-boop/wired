// Lists the Lain packages (.lpm files) in the mods folder in mods/index.txt, one file name per line.
// The app reads this list to show the packages. Run from the repo root: node tools/lainMods.js
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "mods");
fs.mkdirSync(dir, { recursive: true });
const names = fs.readdirSync(dir).filter((f) => /^[\w.\-]+\.lpm$/i.test(f)).sort();
fs.writeFileSync(path.join(dir, "index.txt"), names.join("\n") + "\n");
console.log(names.length + " package(s) listed in mods/index.txt");
