// Names that the scripts share as globals. Their real definitions are in lai18n.js, lainIcons.js,
// tools/lainRegex.js and lainGif.js. The types here are placeholders: "any" means "not typed yet".

/** The local database (IndexedDB) defined in lain.js. Parameters match the functions there. */
declare const LainDB: {
  ready: Promise<any>;
  put(key: string, value: any, store?: string): Promise<any>;
  get(key: string, store?: string): Promise<any>;
  del(key: string, store?: string): Promise<any>;
  keys(store: string): Promise<string[]>;
  all(store: string): Promise<any[]>;
  move(key: string, from: string, to: string): Promise<any>;
  compareAndPut(key: string, value: any, store: string, expected: number): Promise<any>;
};

/** Translation: returns the text for a key in the current language. Defined in lai18n.js. */
declare function t(key: string, ...rest: any[]): string;

/** Helpers from tools/lainRegex.js (post text rules). */
declare function capsuleOf(text: string): any;
declare function mailOf(text: string): any;
declare function blogOf(text: string): any;
declare function textEndingOf(text: string): string;
declare function tagsOf(text: string): any;
declare function dayOf(time: string): any;
declare function isSoundFile(name: string): boolean;
declare const CAPSULE_RE: RegExp;

/** Defined in lainGif.js. */
declare function encodeGif(width: number, height: number, count: number, delayCs: number, frameOf: (i: number) => any): Promise<Blob>;

/** Third-party QR libraries loaded by script tags. */
declare const qrcode: any;
declare const jsQR: any;

/** SVG icon markup from lainIcons.js. */
declare const CODE_ICON_COPY: string;
declare const CODE_ICON_FULL: string;
declare const CODE_ICON_DOWNLOAD: string;
declare const CODE_ICON_SEND: string;
declare const CODE_ICON_BACK: string;
declare const MAIL_ICON: string;
declare const BLOG_ICON: string;
declare const SUN_ICON: string;
declare const MOON_ICON: string;
declare const ICON_PREV: string;
declare const ICON_NEXT: string;

/** Values the scripts put on window. */
interface Window {
  wiredLang: string;
  t: (key: string) => string;
  LainDB: typeof LainDB;
}
