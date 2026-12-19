# Unicode source security policy

The repository is checked for invisible and formatting Unicode characters by `node tools/checkUnicode.js`. Both required pull-request jobs run this guard and its Node regression tests. For local verification, run `node tools/checkUnicode.js` and `node --test tests/checkUnicode.test.js`.

## Default-deny characters

The guard rejects Unicode format characters (`General_Category=Cf`) and characters with the Unicode `Default_Ignorable_Code_Point` property. This includes zero-width characters, bidirectional formatting controls, Unicode Tag characters used by ASCII smuggling, byte-order marks, combining grapheme joiners, Hangul fillers, Braille Pattern Blank, variation selectors, and other default-ignorable code points.

For compatibility with ordinary text and emoji, U+FE0E (text presentation) and U+FE0F (emoji presentation) are accepted only as Unicode-defined emoji variation sequences. The allowlist is a version-pinned projection of Unicode Emoji 18.0.0 `emoji-variation-sequences.txt` at `https://www.unicode.org/Public/18.0.0/ucd/emoji/emoji-variation-sequences.txt`, stored in `tools/data/emoji-variation-bases-18.0.0.txt`; the scanner loads this data rather than maintaining a hand-written code-point list. Update it only with an explicit Unicode version bump and corresponding compatibility/security tests; the loader validates the pinned data header, rejects malformed ranges, checks the exact 371-base Unicode 18.0.0 projection, and verifies the complete file against SHA-256 `fad82c34b4b0a3e370469a84d6e4483a8cf12db4fc546498f840475273fee9ca` before parsing it. Standalone selectors, selectors after unrecognized characters, and repeated selectors are rejected in scanned text, including source identifiers and comments. Filenames are checked separately and reject U+FE0E/U+FE0F outright, even when they follow a recognized base. Other variation selectors, including supplementary ideographic variation selectors, are rejected. The pinned data includes keycap bases and supplementary-plane emoji bases; tests cover valid keycap, mahjong, and symbol presentation sequences as well as unlisted and repeated selector attacks. Ordinary non-ASCII language text and combining marks are accepted.

C0/C1 control characters are rejected in tracked text and filenames, except horizontal tab and normal LF/CRLF line endings. NUL bytes are reported explicitly. This prevents terminal-control and log-display manipulation while preserving conventional source formatting. The generated `lainpdf.worker.mjs` file contains embedded PDF.js font/CMap byte strings; control-byte checks are narrowly disabled for that exact file, while invisible/default-ignorable Unicode checks remain active.

## File and filename handling

The guard scans both tracked file contents and tracked filenames. Filenames are obtained using Git's NUL-delimited output and are checked for invisible, formatting, and control characters.

File extensions are only hints, not sufficient grounds to skip content. A file is classified as a known binary only when its extension and format checks agree. PNG files must contain a complete IHDR/IEND chunk sequence with no trailing bytes; JPEG and GIF files must have their expected end markers. A matching magic prefix alone is insufficient. Recognized binary files are never decoded wholesale as text. The guard extracts bounded text-bearing segments and scans strictly valid UTF-8 sequences wholly contained within each segment, so a sequence cannot be assembled across a text/binary boundary. ICO directory entries are bounds-checked, overlapping images are rejected, and unreferenced gaps before or between images are accepted only as zero-filled alignment padding; DIB images validate supported headers, dimensions, palettes, bitfield masks, `biSizeImage` against the calculated XOR bitmap extent (allowing zero or the exact size), XOR/AND bitmap extents, and embedded profile placement; unexplained in-image bytes and unsupported compression are rejected; embedded PNG metadata is delegated to the PNG parser; JPEG handling covers COM comments, standard XMP APP1, EXIF UserComment in TIFF byte order, structurally validated IPTC datasets, reassembles and validates sequenced ICC_PROFILE APP2 chunks before scanning ICC text tags, and inspects metadata markers between progressive scans; GIF handling reconstructs comment and Plain Text Extension sub-blocks, scans recognized XMP application extensions, validates NETSCAPE2.0 and ANIMEXTS1.0 loop extensions as exactly one three-byte function-1 data block plus terminator, and rejects malformed loop payloads or unknown extension labels rather than silently skipping their payloads; PNG handling validates chunk CRCs and inspects tEXt, zTXt, and all UTF-8 iTXt fields including translated keywords, with an aggregate decompression budget; PDF handling tokenizes UTF-16 literal/hex metadata strings, dictionaries, names, and all four text-showing operators, with an aggregate decompression budget; it skips streams only with a safe direct `/Length`, inspects text-showing operators in uncompressed and Flate-compressed content streams, scans Flate-compressed metadata streams and text-valued hex strings, excludes image/font/embedded-file streams, and fails closed on indirect lengths, unsupported filters, or inline images; ZIP handling validates the end-of-central-directory and central-directory bounds, and inspects archive comments, UTF-8 entry names/comments, and CRC-validated Unicode Path and Unicode Comment extra fields. Unknown ZIP extra-field IDs in either local headers or central-directory records are rejected with a blocking unsupported-field finding. The parser also safely validates common binary-only Extended Timestamp (`0x5455`), NTFS (`0x000a`), and Info-ZIP Unix UID/GID (`0x7875`) fields in both header locations; malformed layouts and unsupported versions are rejected. Only these explicitly validated binary fields and the CRC-checked Unicode Path/Comment fields are accepted, preventing unparsed extra payloads from carrying hidden Unicode. Compressed/image payloads are not treated as text. If a recognized binary format has no implemented metadata parser, or a parser encounters malformed or unsupported structures (including PDF streams without a safe direct length, unsupported metadata filters, or inline images), the guard emits a blocking parser finding instead of silently skipping the file. PDF hex strings are inspected only when attached to recognized text-valued dictionary keys; opaque stream and image bytes remain excluded. Add structural validation and adversarial regression tests before supporting another binary format. UTF-8 and UTF-16 decoding preserve leading BOMs as U+FEFF so the Unicode guard detects them in tracked text, ZIP entries, and extracted metadata fields. If a new binary format is added, add structural validation and regression tests rather than a blanket extension or NUL-byte bypass.

## Narrow database-marker exception

The existing database-sealed prefix intentionally begins with U+2063 INVISIBLE SEPARATOR followed by `db1:`. The guard permits that character only on exact, reviewed lines in these files:

- `lainRecovery.js` and `src/lainRecovery.js`
- `stats.js` and `src/stats.js`
- `tests/lainRecovery.test.js`
- `LainBoard/AI-HANDOVER.md`
- `LainBoard/architecture.md`

The exception is line-exact, not a file-wide exemption. Adding a legitimate invisible character requires security review, a narrowly scoped exact-line exception, and a regression test. Never add a broad directory or file exemption.

## Scope and limitations

The guard scans tracked files only. It does not detect encoded payloads assembled only at runtime, invisible content inside images, or malicious content represented using ordinary visible characters. Known binary assets are scanned for well-formed UTF-8 encodings of prohibited Unicode code points, but not arbitrary embedded text, other encodings, steganography, or OCR-hidden content; structural validation prevents simple signature-prefix spoofing and appended data for formats with explicit end checks. Review untrusted text at input boundaries as well as repository source.


The binary metadata parsers enforce per-file decompression limits and fail closed on malformed JPEG EXIF/IPTC structures, unsupported PDF structures, and malformed ZIP metadata.

<!-- Parser security regression suite updated with adversarial PDF, ZIP, JPEG, and PNG fixtures. -->

Parser coverage includes PDF literal and hex metadata values with intervening comments.

The scanner bounds decompression output across all inspected PDF and PNG text streams in each file.

Adversarial tests exercise metadata strings, archive comments, EXIF fields, and translated image-text keywords.
