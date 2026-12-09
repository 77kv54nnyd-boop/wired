// Node modules and globals used by the scripts in tools/ (they run on a computer, not in the browser).
// Declared here so the editor check works without installing @types/node. "any" = not typed yet.
declare module "fs";
declare module "child_process";
declare const process: any;
declare function require(name: string): any;
