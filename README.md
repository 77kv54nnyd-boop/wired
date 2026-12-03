<p align="center">
  <img src="icon-180.png" width="120" alt="Wired logo">
</p>

# Wired

Wired is a small, offline micro-posting app. It runs as a single web page, `wired.html`, with no server, no account and no internet connection needed. Posts are saved only in the browser on your device.

Current version: **Layer:01 0.1.154**

When the version changes, update the number after `?v=` in the links to `lain.css` (every HTML page) and `lain.js` (`wired.html`). Browsers then fetch the new files instead of an old copy.

## Files

| File | Purpose |
| --- | --- |
| `wired.html` | The app. The script and the Lain rules are in this file. Its styles are in `lain.css`, and it loads the LainJS engine from `lain.js`. Keep both files together. |
| `lain.css` | LainCSS: the colour palette (named after the tiles of the Ugly Artist Game Studio palette) and the styles of all pages. Every page links to it. |
| `doc.html` | The user documentation, linked from the version line in the app. |
| `emoji_table.html` | All emoji that Wired understands, with the words that trigger them. |
| `dev_blog.html` | The dev blog: release notes and technical news, linked from the version line. |
| `doc.md`, `faq.md`, `emoji_table.md`, `license.md`, `disclaimer.md` | Markdown copies of the public pages, for AI tools and search. Each page links to its copy in its head. |
| `dev_blog.md` | Markdown copy of the dev blog, for AI tools and search. |
| `llms.txt` | Index of the public pages and their Markdown copies, for AI tools (the llms.txt convention). |
| `lain.js` | LainJS 0.1, the small JavaScript interpreter that runs the Lain rules and the number game, and LainDB, the small wrapper around IndexedDB that stores the posts, their media (pictures, videos, sound files and PDFs) and the Script files. Loaded by `wired.html`. |
| `manifest.json` | Web app manifest, so the app can be added to the Home Screen. |
| `robots.txt` | Tells search engines which pages may be crawled and where the sitemap is. |
| `sitemap.xml` | List of the public pages for search engines. |
| `icon-180.png` | App icon for the Home Screen (180 × 180). |
| `favicon.ico`, `favicon-32.png` | Browser tab icons, made from the app icon. |
| `lainpdf.mjs`, `lainpdf.worker.mjs` | LainPDF: the PDF library (pdf.js 6.2.108, Apache-2.0) that draws the first page of a PDF post. Loaded only when a PDF post is shown. |
| `LICENSE` | The Lain License 1.0. |
| `license.html` | The license text as a page, linked from the version line in the app. |
| `faq.html` | Frequently asked questions, linked from the version line in the app. |
| `NOTICE.txt` | Notice for the third-party software used (LainPDF). |
| `logo.svg` | The Wired logo as a vector image. The app does not use it. |

## Running it

1. Open `wired.html` in a modern browser (Safari on iPhone works).
2. Write a post in the box at the bottom and tap the arrow to send.
3. Your posts are stored locally in the browser database LainDB (IndexedDB).

To use it from the Home Screen, host the files on any web server with HTTPS (for example GitHub Pages), open `wired.html` in Safari, and choose **Share → Add to Home Screen**.

## Features

- **Posts:** text, one photo, one video, one sound file or one PDF per post. A sound file (mp3, m4a, aac, wav or ogg, up to 8 MB) shows its cover, title, artist, album, year and length, with a play button. A PDF is up to 1 MB. A PDF post shows the first page as a picture, and the "Open PDF" link opens the whole file. A video post shows its first frame as a picture. Each post shows its date and time, and a line with the character count and an estimated token count.
- **Editing and deleting:** tap a post to edit it. Swipe a post to the left to reveal the delete button.
- **Search:** the search button filters posts by text or emoji.
- **Mentions and hashtags:** `@name` (including `@lain`) and `#word` are links. Tapping one opens a page with every user post that uses it.
- **Backup:** the settings menu item Backup saves all your files (posts, their photos, videos, sound files and PDFs, and Script files) in one ZIP file named `lainBackup_DDMMYYYYHHMMSS.zip`.
- **Script files:** the settings menu opens a page with four subpages: LainTexts, LainCodes, LainArchive (old versions of edited posts) and LainMedia (pictures, videos, sound files and PDFs of the posts and uploaded media).
- **Settings:** the gear button opens a menu with Light mode, Dark mode, Color mode and Script files. Light and dark mode are the default for most users. Color mode opens a submenu with six colour themes: Chaos (dark), Snow (light), Forest, Ocean, Ember and Neon. The first five come from the LainCSS palette; Neon is a dark cyberpunk theme with neon pink and phosphor green. The choice is saved in this browser and is also used on the documentation pages.
- **LainScript:** basic formatting, and code blocks with syntax highlighting (including Arm ASL), a copy button and a full-screen view. `||text||` is a spoiler: the text is hidden under a black bar until it is tapped.
- **Emoji:** words in a post can trigger emoji. See `emoji_table.html` for the full list. When exactly three identical emoji are used, the Lain answer uses the plural form.
- **Lain:** the assistant answers questions based on earlier posts and fixed replies. Its answers start with 👩🏻Lain and are shown in curly quotes.
- **Number game:** start it with `@👩🏻💻` and `gn`. You get 10 turns to guess the number.

## Technical notes

- Everything runs offline in the browser. There are no external scripts. The stylesheet is `lain.css` and the engine is `lain.js`, both next to the pages.
- Photos are shrunk to a maximum of 900 px before saving. Videos are limited to 1.5 MB, sound files to 8 MB and PDFs to 1 MB, because browser storage is limited. Media is stored as Blobs in LainDB, and each post keeps only a reference to each file.
- Saved posts are never overwritten if they cannot be read. The app shows an error instead.
- The Lain rules and the game run inside LainJS, a restricted interpreter, so they cannot access the page's data directly.

## How it was made

Wired is a vibe coding project, built with Claude Haiku 5.5 by Anthropic. The code was written by describing the wanted behaviour in plain language, then testing and refining it step by step. Find out more about Claude at [claude.ai](https://claude.ai).

## Testing

Tests were run in headless Chromium with Playwright: 50 engine unit tests, comparisons of the Lain answers and the game against earlier versions, and checks of PDF attachments and the character and token counts. Safari on iPhone has not been fully tested yet.

## License

Copyright (c) 2026 rnk4k5. All rights reserved.

Wired is released under the **Lain License 1.0**. It is free for non-commercial use and sharing. Modified versions are for private use only. Commercial use requires written permission from the copyright holder. See `LICENSE` for the full terms.
