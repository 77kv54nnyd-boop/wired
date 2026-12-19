# Unicode source security policy

The repository is checked for invisible and formatting Unicode characters by `node tools/checkUnicode.js`. Both required pull-request jobs run this guard and its Node regression tests.

## Default-deny characters

The guard rejects Unicode format characters (`General_Category=Cf`), including zero-width spaces and joiners, bidirectional overrides/isolates, Unicode Tag characters used by ASCII smuggling, and byte-order marks. It also rejects selected invisible or filler characters outside that category: Combining Grapheme Joiner, Hangul fillers, Khmer inherent-vowel controls, Mongolian free-variation selectors, and Braille Pattern Blank.

Ordinary non-ASCII language text, combining marks, and emoji variation selectors are not rejected by this policy. Binary assets are excluded from this text-source check; this is not an image steganography or OCR scan.

## Narrow database-marker exception

The existing database-sealed prefix intentionally begins with U+2063 INVISIBLE SEPARATOR followed by `db1:`. The guard permits that character only on exact, reviewed lines in these files:

- `lainRecovery.js` and `src/lainRecovery.js`
- `stats.js` and `src/stats.js`
- `tests/lainRecovery.test.js`
- `LainBoard/AI-HANDOVER.md`
- `LainBoard/architecture.md`

The exception is line-exact, not a file-wide exemption. Adding a legitimate invisible character requires security review, a narrowly scoped exact-line exception, and a regression test. Never add a broad directory or file exemption.

## Scope and limitations

The guard scans tracked UTF-8 text files, skips known binary extensions and files containing NUL bytes, and fails closed on invalid UTF-8 in files it attempts to scan. It reports file, line, column, and code point. It does not detect encoded payloads that are assembled only at runtime, invisible content inside images, or malicious content represented using ordinary visible characters. Review untrusted text at input boundaries as well as repository source.
