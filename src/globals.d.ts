// Names that the scripts share as globals. Their real definitions are in lai18n.js, lainIcons.js,
// tools/lainRegex.js and lainGif.js. The types here are placeholders: "any" means "not typed yet".

/** Translation: returns the text for a key in the current language. Defined in lai18n.js. */
declare function t(key: string, ...rest: any[]): string;

/** Helpers from tools/lainRegex.js (post text rules). */
declare function capsuleOf(text: string): any;
declare function mailOf(text: string): any;
declare function metaBodyOf(text: string): string | null; // the text after a meta-data header block, or null
declare function lpmOf(text: string): any; // returns { name, developer, date, version, icon, description, body, example } or null
declare function blogOf(text: string): any; // returns { author, title, date, body, emoji, hashtags } or null
declare function textEndingOf(text: string): string;
declare function tagsOf(text: string): any;
declare function dayOf(time: string): any;
declare function isSoundFile(name: string): boolean;

/** Defined in lainGif.js. */
declare function encodeGif(width: number, height: number, count: number, delayCs: number, frameOf: (i: number) => any): Promise<Blob>;

/** Third-party QR libraries loaded by script tags. */
declare const qrcode: any;
declare const jsQR: any;

/** Values the scripts put on window. */
interface Window {
  wiredLang: string;
  t: (key: string) => string;
  LainDB: typeof LainDB;
}
