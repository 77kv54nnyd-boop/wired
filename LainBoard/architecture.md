# Wired architecture and technical decisions

[← Back to LainBoard front page](../LainBoard.md)

## 2. What Wired is

Wired is a small, personal micro-posting/journal application. It runs in the browser without an application server or user account. Posts and files are stored locally in the user's browser on that device. The app supports offline use after it has first been opened online and cached. The owner values privacy, user-controlled backups/transfers, and reliable operation on iPhone Safari.

The app includes posts and editing, attachments (photos, video, audio/music, and PDFs), search, themes, settings, LainScript formatting, Lain packages/mods, QR-based transfer tools, and ZIP backup/restore. See `README.md` and `doc.html` for user-facing product details.

This is not a cloud-synced service. Clearing browser/site data can remove the user's local content. Do not imply that GitHub or the project repository contains the user's posts or media.

### Database-sealed marker detection

- `isDbSealed()` lives in `src/lainRecovery.js` and checks the existing `⁣db1:` prefix on string values. Encryption, decryption, and storage operations remain in `wired.js`.

### Date and time formatting

- Stored English timestamps and localized date, month, and day labels are formatted by `src/lainTime.js`. `wired.js` supplies the selected language and the existing capitalization helper; locale selection and formatting rules are covered by Node tests.

### Blog date-time formatting

- `blogDateTime()` lives in `src/lainScript.js`; it combines the existing blog date and optional time without changing either stored value. Blog parsing and date localization remain in their existing callers.

### Visible post body selection

- `visibleBody()` lives in `src/lainScript.js` and receives the existing blog, mail, and metadata parsers as dependencies. It preserves the established priority: blog body, mail body, metadata body, then original text. Parser implementations remain in `tools/lainRegex.js`.

### Mail post parsing

- `mailOf()` remains implemented in `tools/lainRegex.js`; `wired.js` binds it explicitly from `window.mailOf` after the classic parser script is loaded. Keep the parser behavior and its `tests/lainRegex.test.js` coverage unchanged when refactoring callers.

---


## 3. Current architecture and important files

The repository has two related copies of the application files:

- **`src/` is the source of truth for published web assets.**
- The repository-root copies are generated/published copies served by GitHub Pages. The root is not a second independent implementation.

The synchronization utility is `tools/syncRoot.js`. It copies eligible HTML, JS, MJS, and CSS files from `src/` to the root, with two small path/comment adjustments for published files. The check workflow uses `node tools/syncRoot.js --check`.

| File / directory | Responsibility |
| --- | --- |
| `src/wired.html` | Main app page and its UI markup; root `wired.html` is the published copy. |
| `src/wired.js` | Main application logic: posts, editor, attachments, search, settings, backup and restore; root `wired.js` is generated from it. |
| `src/lain.js` | LainDB wrapper around browser IndexedDB; root `lain.js` is generated from it. |
| `src/lainMail.js` | Pure `mailto:` URL formatting helper; root `lainMail.js` is the published copy. |
| `src/lainRecovery.js` | Pure recovery-key, restore-summary, legacy-entry, and database-sealed marker helpers; root `lainRecovery.js` is generated from it. |
| `src/lainScript.js` | Pure LainScript parsing and visible-post-body selection helpers; root `lainScript.js` is the published copy. |\n| `src/lainMail.js` | Pure `mailto:` URL formatting helper; root `lainMail.js` is the published copy. |
| `src/lainMedia.js` | Pure media helpers for collecting referenced LainDB keys, selecting unused stored keys, resolving known LainDB media references to browser URLs, converting data URL bytes, building media records, and mapping inline/known Blob media values to LainDB references; root `lainMedia.js` is generated from it. |\n| `src/lainBackup.js` | Pure encrypted-backup format detection and base64 byte conversion helpers; root `lainBackup.js` is generated from it. |
| `src/lainZip.js` | ZIP archive writer and defensive backup ZIP reader; root `lainZip.js` is generated from it. |
| `src/lain.css` | Shared styles and light/dark theme tokens; root `lain.css` is the published copy. |
| `src/lainTheme.js` | Applies the theme early to avoid a flash of the wrong theme. |
| `src/lai18n.js` | Application translations/localization. |
| `src/lainSw.js`, `src/sw.js` | Service-worker/offline-related code. Inspect registrations and cache versions before changing offline assets. |
| `src/lainFrame.js`, `src/lainFold.js`, `src/lainGif.js`, `src/lainIcons.js`, `src/lainQR.js`, `src/lainQRCode.js`, `src/lainFeedPage.js` | Supporting UI, media, QR, feed, and utility modules. Check actual imports/usages before modifying. |
| `src/doc*.html`, `src/faq*.html`, `src/disclaimer.html`, `src/stats.*` | Documentation, FAQ, disclaimer, and statistics pages. |
| `lainpdf.mjs`, `lainpdf.worker.mjs` | PDF rendering library (pdf.js); loaded when needed. |
| `mods/` | Lain package (`.lpm`) files and `index.txt`; `tools/lainMods.js` regenerates the package index. |
| `tools/syncRoot.js` | Generates/checks root published copies from `src/`. |
| `tools/lainMods.js` | Builds `mods/index.txt` from package filenames. |
| `.github/workflows/check.yml` | Checks root/source synchronization on main pushes and pull requests. |
| `.github/workflows/feed.yml` | Scheduled/feed workflow; it may create routine feed-related commits. |
| `README.md`, `LICENSE`, `SECURITY.md`, `NOTICE.txt` | Project documentation, license, security reporting, and third-party notices. |

### Data storage model

- The app uses the browser's IndexedDB database named **`LainDB`**. The current database wrapper declares database version 4 and stores `files`, `scripts`, `LainArchive`, `posts`, and `lm`.
- Posts are stored separately from larger media. Posts keep references to media records rather than embedding all media bytes in the post list.
- Media records may be legacy Blob-based records or newer records whose encrypted `data` is an ArrayBuffer. Read/migration paths must remain compatible with both.
- Media encryption uses Web Crypto AES-GCM. The encrypted media payload is stored as an ArrayBuffer because Safari/WebKit previously failed while preparing Blob/File values for IndexedDB writes.
- The app is designed to keep data in the user's browser. Do not introduce a server-side data dependency without explicit approval.

### Build and publishing model

GitHub Pages serves the repository root. Edit in `src/`, regenerate root files with `node tools/syncRoot.js`, and verify with `node tools/syncRoot.js --check`. The current check workflow runs on pushes to `main` (except feed-only changes) and pull requests. Inspect the active workflow files before assuming a deployment trigger or workflow configuration.

---


## 4. Important technical decisions and safeguards

### ZIP backup restore

The `readZip()` parser in `src/lainZip.js` is deliberately defensive because backup files may be malformed or hostile:

- ZIP entry count is limited to **5,000**.
- Total expanded data is limited to **96 MiB**.
- A single expanded entry is limited to **32 MiB**.
- The compressed backup file is limited to **64 MiB**.
- ZIP parsing validates end-of-central-directory and central-directory bounds, rejects multi-disk and ZIP64 archives, rejects encrypted/unsupported entries and unsupported compression methods, and checks local-header metadata against central-directory metadata where applicable.
- Paths are validated against absolute paths, traversal, empty or dot path components, control characters, and backslashes. A colon is permitted in a filename because valid existing backup media paths use it (example: `ScriptFiles/scripts/lpm:openmon.lpm`).
- Duplicate names and invalid UTF-8 filenames are rejected.
- Decompression is bounded and the actual expanded size must match the declared size.
- **CRC32 is checked against the central-directory checksum for every expanded entry.** A mismatch is treated as a damaged ZIP.
- The expanded-data budget is deducted once per entry using the declared uncompressed size; do not reintroduce double accounting.

These limits are intentional mobile-browser safety limits, not arbitrary values. Revisit them only with measured memory use and real-device testing. Raising them can cause iPhone Safari memory pressure or tab termination.

### IndexedDB and media writes

- A prior iPhone Safari restore failed with: `Could not save the media. (IndexedDB: UnknownError — Error preparing Blob/File data to be stored in object store)`.
- The fix stores encrypted media ciphertext as an ArrayBuffer instead of a Blob. Reading remains backward-compatible with older Blob records and also handles ArrayBuffer/typed-array data.
- IndexedDB transaction errors are surfaced with the transaction/request error where available.
- Restore waits for media and post writes to finish before displaying a successful completion message. A failed media save must not be reported as a successful restore.
- Do not change this flow without testing old backups and existing database records. Consider partial-write/recovery behavior explicitly; do not claim the entire restore is atomic unless code proves it.

### ZIP filename compatibility

An actual backup was rejected because the parser prohibited colons in filenames. The colon restriction was removed while traversal and path safety checks were retained. Do not restore a blanket colon prohibition without checking real backup contents and compatibility.

### Browser compatibility and privacy

- iPhone Safari is a key target. Test on a hosted HTTPS page; local `file://` testing is not a reliable substitute because Safari restricts some JavaScript behavior.
- Keep the Content Security Policy restrictive. Current main page policy limits scripts/styles to self and disallows objects; inspect the actual HTML before changing it.
- No external script dependencies are expected. Do not add remote script/CDN dependencies casually.
- Offline behavior, service-worker caches, cache-busting version query strings, and root/source synchronization can interact. When changing a published asset, inspect version references and cache invalidation.

---

### Media MIME type lookup

- `mimeOf()` lives in `src/lainMedia.js`; it receives the current Blob-URL metadata map from `wired.js` and preserves Blob, known-URL, data-URL, and empty fallback behavior.


### Data URL to Blob conversion

- `dataUrlToBlob()` lives in `src/lainMedia.js`; it reuses `dataUrlBytes()` and receives the existing MIME lookup callback from `wired.js`, keeping browser metadata outside the pure helper.


### Backup media filename extensions

- `extOf()` lives in `src/lainMedia.js`; it derives the backup filename extension from the existing MIME lookup callback supplied by `wired.js`, preserving JPEG, QuickTime, and MPEG aliases and caller-provided fallbacks.
- `mediaValue()` lives in `src/lainMedia.js`; it combines a media source with the detected MIME type or the caller's fallback, with MIME lookup injected by `wired.js`.


### Editor header detection

- `headerPresent()` lives in `src/lainScript.js` and receives the existing blog, mail, and metadata parsers as dependencies. It preserves parser short-circuiting and the fallback for partially entered `Author:` or `To:` headers; editor UI and insertion remain in `wired.js`.


### Time-capsule post text

- `visibleText()` lives in `src/lainScript.js` and receives the existing `capsuleOf()` parser as a dependency. It removes only the recognized capsule header and otherwise preserves the original text; capsule parsing and lock/encryption behavior remain in `tools/lainRegex.js` and `wired.js`.


### Localized stored-time display

- `timeOnScreen()` lives in `src/lainTime.js` and receives the existing English-month list, language predicate, and date formatter from `wired.js`. It preserves stored English timestamps and formats recognized timestamps only when a non-English locale is active.


### Capitalized text helper

- `capitalized()` lives in `src/lainUtils.js`; it uppercases the first character and preserves the remainder. `wired.js` uses it for localized month names.


### Files row preview

- `previewOf()` lives in `src/lainFiles.js`; it receives the existing translation function from `wired.js` and returns a localized media-kind/code label or a cleaned first-line text preview. Files-list rendering remains in `wired.js`.


### Mixed-backup post grouping

- `mixedPostOf()` lives in `src/lainBackup.js`; it gets or creates the existing per-ID text/media record while parsing mixed-media backup entries. ZIP traversal, media decoding, and restore writes remain in `wired.js`.


### EPUB metadata validation

- `epubProblem()` lives in `src/lainExport.js` and receives the existing translation function from `wired.js`. It preserves the Apple Books/Amazon required-field rules, validation order, and localized error messages; EPUB creation and UI notices remain in `wired.js`.


### Export credit line

- `exportCredit()` lives in `src/lainExport.js`; it formats the shared Wired export credit and accepts an optional year for deterministic tests. Export generation and current-year selection remain compatible with `wired.js`.


### PDF generation

- `buildPdf()` lives in `src/lainExport.js`; it creates the existing PDF 1.4 byte stream, paginates text and embeds the optional JPEG cover image. Browser image loading and canvas conversion remain in `wired.js`. The generated PDF structure, page-break behavior, text escaping, and JPEG embedding are covered by Node tests.
