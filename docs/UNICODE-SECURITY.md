# Unicode source security policy

The repository is checked for invisible and formatting Unicode characters by `node tools/checkUnicode.js`. Both required pull-request jobs run this guard and its Node regression tests. For local verification, run `node tools/checkUnicode.js` and `node --test tests/checkUnicode.test.js`.

## Default-deny characters

The guard rejects Unicode format characters (`General_Category=Cf`) and characters with the Unicode `Default_Ignorable_Code_Point` property. This includes zero-width characters, bidirectional formatting controls, Unicode Tag characters used by ASCII smuggling, byte-order marks, combining grapheme joiners, Hangul fillers, Braille Pattern Blank, variation selectors, and other default-ignorable code points.

For compatibility with ordinary text and emoji, U+FE0E (text presentation) and U+FE0F (emoji presentation) are explicitly accepted. Other variation selectors, including supplementary ideographic variation selectors, are rejected. Ordinary non-ASCII language text and combining marks are accepted.

C0/C1 control characters are rejected in tracked text and filenames, except horizontal tab and normal LF/CRLF line endings. NUL bytes are reported explicitly. This prevents terminal-control and log-display manipulation while preserving conventional source formatting. The generated `lainpdf.worker.mjs` file contains embedded PDF.js font/CMap byte strings; control-byte checks are narrowly disabled for that exact file, while invisible/default-ignorable Unicode checks remain active.

## File and filename handling

The guard scans both tracked file contents and tracked filenames. Filenames are obtained using Git's NUL-delimited output and are checked for invisible, formatting, and control characters.

File extensions are only hints, not sufficient grounds to skip content. A file is classified as a known binary only when its extension and recognized file signature agree. Even then, its bytes are lossily decoded as UTF-8 and scanned for invisible/default-ignorable Unicode; expected binary control bytes are ignored. This catches UTF-8 invisible payloads in metadata or appended after a valid-looking signature. A text file renamed with a binary extension is scanned as text; invalid UTF-8 in text candidates fails closed. UTF-8 decoding preserves a leading BOM so it is detected. If a new binary format is added, add a signature check and regression test rather than a blanket extension or NUL-byte bypass.

## Narrow database-marker exception

The existing database-sealed prefix intentionally begins with U+2063 INVISIBLE SEPARATOR followed by `db1:`. The guard permits that character only on exact, reviewed lines in these files:

- `lainRecovery.js` and `src/lainRecovery.js`
- `stats.js` and `src/stats.js`
- `tests/lainRecovery.test.js`
- `LainBoard/AI-HANDOVER.md`
- `LainBoard/architecture.md`

The exception is line-exact, not a file-wide exemption. Adding a legitimate invisible character requires security review, a narrowly scoped exact-line exception, and a regression test. Never add a broad directory or file exemption.

## Scope and limitations

The guard scans tracked files only. It does not detect encoded payloads assembled only at runtime, invisible content inside images, or malicious content represented using ordinary visible characters. Known binary assets are checked for UTF-8-encoded invisible Unicode, but are not scanned for other encodings, steganography, or OCR-hidden content. Review untrusted text at input boundaries as well as repository source.
