[![CodeQL](https://github.com/77kv54nnyd-boop/wired/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/77kv54nnyd-boop/wired/actions/workflows/github-code-scanning/codeql) [![RSS feed](https://github.com/77kv54nnyd-boop/wired/actions/workflows/feed.yml/badge.svg)](https://github.com/77kv54nnyd-boop/wired/actions/workflows/feed.yml)

# Wired

![Wired header picture: a figure looks over a neon city at night](readme-header.jpg)

Wired is a small micro-posting app. It runs as a single web page, `wired.html`, with no server and no account. The page is hosted on GitHub Pages. It needs an internet connection the first time it opens; after that it also opens without internet in the same browser. Posts are saved only in the browser on your device.

Current version: **Layer:01 0.1.510**

When the version changes, update the number after `?v=` in the links to `lain.css` (every HTML page) and `lain.js` (`wired.html`). Browsers then fetch the new files instead of an old copy.

## Ideal customer profile

**Who it is for**

- People who want a personal micro-blog or journal that stays on their own device.
- iPhone users who write short posts, add photos, videos, music or PDFs, and want no account and no server.
- Writers, musicians and artists who keep work notes or release diaries and want to share them later, for example through a monthly PDF or a QR transfer.
- People who want to send posts to a second device, or keep a ZIP backup, without a cloud service.

**What they need**

- Privacy by default: posts are saved only on the device, and nothing is sent to Wired.
- On iPhone, open Wired once online in Safari, then tap "Add to Home Screen". After that it works offline. No app store or developer account is needed.
- Simple tools: text formatting, time capsules, pinned posts, search, a monthly book and backups.
- Clear, short documentation in six languages (English, German, Spanish, French, Dutch and Portuguese).

**What they do not need**

- Followers, likes, public profiles or an account.
- A feed of other people's posts, or algorithmic ranking.
- A server they have to trust, or a subscription.

**Why Wired fits**

- No account and no server: the app runs in the browser, and the posts live in LainDB on the device.
- Backups and transfers are in the user's hands: a ZIP file, a QR code, or an encrypted backup with a password.

**Not a fit**

- Anyone who needs to publish to a wide audience or reach followers.
- Anyone who needs posts on several devices automatically, without a transfer or a backup.
- Anyone who needs a service that keeps posts if the browser data is cleared.

## Files

| File | Purpose |
| --- | --- |
| `wired.html` | The app. The script is in this file. Its styles are in `lain.css`, and it loads the database code from `lain.js`. Keep both files together. |
| `lainTheme.js` | The theme script: applies the light or dark choice before the page is drawn. |
| `wired.js` | The app script: posts, editor, search, settings and backup. Loaded by `wired.html`. |
| `lain.css` | LainCSS: the colour tokens (light and dark) and the styles of all pages. Every page links to it. |
| `doc.html` | The user documentation, linked from the settings page in the app. |
| `llms.txt` | Index of the public pages, for AI tools (the llms.txt convention). |
| `lain.js` | LainDB, the small database layer that stores the posts, their media (pictures, videos, music files and PDFs) and the Files. Loaded by `wired.html`. |
| `mods/` | Lain packages (`.lpm` files) and `index.txt`, the list the app reads. `tools/lainMods.js` builds the list. |
| `manifest.json` | Web app manifest, so the app can be added to the Home Screen. |
| `robots.txt` | Tells search engines which pages may be crawled and where the sitemap is. |
| `sitemap.xml` | List of the public pages for search engines. |
| `icon-180.png` | App icon for the Home Screen (180 × 180). |
| `favicon.ico`, `favicon-32.png` | Browser tab icons, made from the app icon. |
| `lainpdf.mjs`, `lainpdf.worker.mjs` | LainPDF: the PDF library (pdf.js 6.2.108, Apache-2.0) that draws the first page of a PDF post. Loaded only when a PDF post is shown. |
| `LICENSE` | The Lain License 1.0. |
| `faq.html` | Frequently asked questions, linked from the settings page in the app. |
| `disclaimer.html` | The disclaimer page. |
| `NOTICE.txt` | Notice for the third-party software used (LainPDF). |
| `logo.svg` | The Wired logo as a vector image. The app does not use it. |

## Running it

1. Open `wired.html` in a modern browser (Safari on iPhone works).
2. Write a post in the box at the bottom and tap the arrow to send.
3. Your posts are stored locally in LainDB, the browser database Wired uses.

To use it from the Home Screen, host the files on any web server with HTTPS (for example GitHub Pages), open `wired.html` in Safari, and choose **Share → Add to Home Screen**.

## Features

- **Posts:** text, one photo, one video, one music file or one PDF per post. A music file (mp3, m4a, aac, wav or ogg, up to 8 MB) shows its cover, title, artist, album, year and length, with a play button. A PDF is up to 1 MB. A PDF post shows the first page as a picture, and the "Open PDF" link opens the whole file. A video post shows its first frame as a picture. Each post shows its date and time, and a line with the character count and an estimated token count.
- **Editing and deleting:** tap a post to open it in the full-screen editor. Save there to change it. Swipe a post to the left to reveal the delete button. The post button in the composer only posts new posts.
- **Search:** the search button filters posts by text.
- **Mentions and hashtags:** `@name` (including `@lain`) and `#word` are links. Tapping one opens a page with every user post that uses it.
- **Send to another device:** settings page items Send to another device and Receive from another device move posts and files between devices by QR codes, with no server. The encrypted backup is split into codes; the receiving device reads them with its camera and asks for the password.
- **Monthly book:** the settings page item Monthly book prints the posts of one month (with a cover page, text and photos) through the print dialog; choose Save as PDF to keep it. Hidden time capsules are left out.
- **Time capsules:** the plus menu item Time capsule posts text that stays hidden until a date and time you choose (`[capsule YYYY-MM-DD HH:MM]` on the first line). The text is encrypted at rest with a non-exportable key kept in this browser; the text and media of all other posts and Files are encrypted at rest the same way; where LainDB is not available, posts stay plain text in localStorage, and time capsules cannot be created there; the date stays readable.
- **Passkey protection:** the settings item Protect with passkey asks for Face ID every time Wired opens, and stores posts, media and files encrypted with a key that only the passkey can open. A recovery key is shown once during setup; it opens your data in this browser if the passkey is lost, and it is the key for backups made while protection is on. Turn it off with Turn off passkey protection; Face ID confirms it.
- **Backup:** the settings page item Backup saves all your files (posts, their photos, videos, music files and PDFs, and Files) in one ZIP file named `lainBackup_DDMMYYYYHHMMSS.zip`. Tick *Encrypt this backup with a password* to save an encrypted file named `lainBackup_DDMMYYYYHHMMSS.enc` instead (AES-256-GCM, key from the password with PBKDF2-SHA256). Without a password the backup is not encrypted. A forgotten password cannot be recovered.
- **Restore backup:** the settings page item Restore backup adds the posts and Files of an earlier backup ZIP to this device. Existing posts stay. Encrypted backups ask for their password first. Restore each backup only once: media posts are added again if the same backup is restored twice.
- **Files:** the settings page opens a page with ten groups, each with its icon and a QR button at the end of its row to send the group to another device: LainArchive (old versions of edited posts), LainBlog, LainCodes, LainMail, LainMusic, LainPDF, LainPictures, LainTexts, LainVideo and LainWeb.
- **Lain packages (Mods):** the gear menu's Mods entry lists the packages in the `mods` folder. Install stores a package on this device, so it works offline; Uninstall removes it. An installed package adds its own button under the text box, and its Include LainScript button puts its header and text into a post. Packages are plain `.lpm` text files, described in FAQ 31.
- **Editor tools:** an undo button, a formatting bar, a Copy entry in the File menu (text and picture to the clipboard), and the blog header and the email header, which are installed packages (Blog and Mail in Mods). The footer shows the header type, size, words, lines and cursor position.
- **Theme:** a sun or moon button in the header switches between light and dark mode (it shows the mode on screen).
- **Settings:** the gear button opens the settings page directly, grouped by task: Your files, Another device and Help. Without a choice, the setting of your device is used. The choice is saved in this browser and is also used on the documentation pages.
- **LainScript:** basic formatting, and code blocks with syntax highlighting (including Arm ASL), a copy button and a full-screen view. `||text||` is a spoiler: the text is hidden under a black bar until it is tapped.

## Technical notes

- Everything runs in the browser. There are no external scripts. The stylesheet is `lain.css` and the database code is `lain.js`, both next to the pages.
- Photos are shrunk to a maximum of 900 px before saving. Videos are limited to 1.5 MB, music files to 8 MB and PDFs to 1 MB, because browser storage is limited. Media is stored as Blobs in LainDB, and each post keeps only a reference to each file.
- Saved posts are never overwritten if they cannot be read. The app shows an error instead.
- A failed save puts the list, the composer text and the attachment back as they were, and shows an error.
- The page sets a Content Security Policy. Scripts are loaded only from the app's own files, so no inline script runs.

## How it was made

Wired is a vibe coding project, built with Claude Haiku 5.5 by Anthropic. The code was written by describing the wanted behaviour in plain language, then testing and refining it step by step. Find out more about Claude at [claude.ai](https://claude.ai).

## Testing

Tests were run in headless Chromium with Playwright. They cover saving, editing and deleting posts, attachments (pictures, videos, music files and PDFs), search, the character and token counts, the settings page, the Backup and Restore backup functions (including deflated ZIP files), the Content Security Policy and the failure paths of saving and of moving posts to the database. Safari on iPhone has not been fully tested yet.

## License

Copyright (c) 2026 Robert J. Tomsons. All rights reserved.

Wired is released under the **Lain License 1.0**. It is free for non-commercial use and sharing. Modified versions are for private use only. Commercial use requires written permission from the copyright holder. See `LICENSE` for the full terms.
