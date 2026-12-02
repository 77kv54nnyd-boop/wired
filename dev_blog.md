# Wired dev blog

Release notes and technical news about Wired, written by the project. Wired is a vibe coding project, built with Claude Haiku 5.5 by Anthropic.

## Show HN: Wired, a micro-posting app in three core files, with no server and no account

*2 Dec 2026 · Layer:01 0.1.141 (Alpha)*

### TL;DR

Wired is an offline micro-posting web app. The core app is three files, about 158 KB, or 43 KB gzipped. It has no server, no account, no npm packages and no build step. Posts, photos, videos and PDFs stay in the browser's IndexedDB. Below: the numbers, what broke, and what I would not do again.

Try it: [wired.html](https://77kv54nnyd-boop.github.io/wired/wired.html). Source: [github.com/77kv54nnyd-boop/wired](https://github.com/77kv54nnyd-boop/wired).

### The problem

I wanted a posting tool where the data never leaves the device. Most tools keep the text on someone else's server. A server means accounts, backups, costs and things to break. I wanted a page that works with the network switched off.

### The architecture

- **Storage:** IndexedDB, database LainDB, version 4, with five object stores: files, scripts, LainArchive, posts and lm. localStorage is only a fallback when IndexedDB is missing.
- **Page:** plain DOM, no framework. wired.html has the markup and the logic, lain.css the styles, lain.js the engine and the storage wrapper.
- **Lain:** not a language model. She takes up to three older posts that share words with your question and answers from them. The rules run in a small interpreter (LainJS) that cannot reach the page's data.
- **PDF:** the only outside code is pdf.js, loaded only when a PDF post is shown.

### The hardest part: storage limits and migration

The first version kept posts and videos in localStorage. Browser storage for one website is small, so the limit was reached quickly. The fix was to move posts and videos into IndexedDB. A video is stored as its own record, and the post keeps only a reference to it. Unused video records are removed when posts are saved. On the first start, the old localStorage posts are copied over, checked, and only then deleted. Files are named by their save time, so an edit creates a new file and the old version goes to an archive.

Posts are rendered as DOM nodes, never as HTML strings. LainScript (bold, strike-through, code, spoilers, links, @mentions and #hashtags) is one regular-expression pass that creates elements and inserts text with textContent. A post that contains HTML shows the HTML as text.

### Benchmarks

Measured in headless Chromium with Playwright, one run each, on a Linux container. This is not an iPhone.

- 500 posts: the first entries appear after 147 ms, with 17,000 DOM nodes in the list.
- 2,000 posts: 547 ms, with 68,000 DOM nodes.
- Size: wired.html 101 KB (28 KB gzipped), lain.js 34 KB (9 KB), lain.css 23 KB (6 KB).
- Tests: 50 engine unit tests, plus comparisons of the Lain answers and the number game against earlier versions.

### What broke

1. **Every post stays in the DOM.** There is no virtual list. At 2,000 posts that is 68,000 nodes. I have not measured 10,000 posts.
2. **iOS storage is not measured.** I have not tested Safari on iPhone, and I do not know how long IndexedDB data survives when the device is short on space.
3. **GitHub Pages stopped building once.** Jekyll reads double curly braces in .md files as template code. Two pairs of braces in a documentation file broke the build until I wrapped them in raw tags.
4. **Lain is shallow.** She matches words, so she misses almost any question that is phrased differently from the posts.

### What I would not do

I would not use this for anything shared between people. There is no sync and no account, so a post exists on one device only. Export and import of all data are not built yet. A reinstall or cleared website data deletes everything.

### Question for HN

Has anyone measured how long IndexedDB data survives on iOS Safari when the device is low on storage? Wired keeps posts and media there, and I have no reliable number for when the browser might evict them.

## Building Wired: A Zero-Backend, Offline Micro-Posting App

*2 Dec 2026*

Wired is a small micro-posting app that runs as one web page. It has no server, no account, and it needs no internet connection. This article explains how it was built, what I learned, and what comes next.

### 1. The Vision: Local-First and Private by Design

**Why I built a micro-posting app without a server.** Most posting apps keep your words on someone else's computer. I wanted the opposite: your posts stay on your device and nothing is sent anywhere. Without a server there is also less to break and nothing to pay for.

**Defining the constraints.** Every feature had to work with the network switched off, and all data had to live in the browser. That rule shaped almost every decision below.

**Core features and philosophy.** Short posts, photos, videos and PDFs, LainScript formatting, mentions and hashtags, a small assistant called Lain, and a number game. Lain is deliberately simple: she matches words from your older posts and does not understand their meaning.

**Why I use Claude.** Wired is a vibe coding project, built with Claude Haiku 5.5 by Anthropic. I described the wanted behaviour in plain language, tested each step in headless Chromium, and refined it. Claude wrote most of the code. I decided what the app should do and checked that it did.

### 2. Architecture and Client-Side Storage

**Designing a zero-backend web app.** The app is one HTML page, one stylesheet and one JavaScript engine, lain.js. The engine also contains LainDB, a small wrapper around IndexedDB. The app loads nothing from other websites.

**Saving posts locally in the browser.** Posts, videos and Script files are stored in IndexedDB, in the database LainDB (version 4). Older versions kept posts in localStorage. Those posts are moved on the first start, and the app falls back to localStorage if IndexedDB is not available.

**Managing Script files and dependencies.** Each saved file is named by its date and time and gets an ending that says what it is: .lt for text, .lc for code, .lm for media. Old versions of edited posts go to an archive. The Script files page groups everything into LainTexts, LainCodes, LainArchive and LainMedia. The only outside code is the PDF library LainPDF, which loads only when a PDF post is shown.

### 3. Building the UI and the Multi-Theme Engine

**A distraction-free interface.** The list of posts is the main screen, the text box sits at the bottom, and most controls are icons. Each post shows its time and a line with the character count and a rough token estimate.

**Light, dark and custom colour modes.** Light and dark are the default choices. Colour mode offers five themes from the LainCSS palette: Chaos (dark), Snow (light), Forest, Ocean and Ember. The colours are defined once as CSS tokens and switched by an attribute on the page.

**Handling theme persistence.** The choice is saved in the browser and is also used on the documentation pages. Without a choice, the device setting is used. The page reloads after a change, so every element takes the new colours.

### 4. Handling Media and Offline Edge Cases

**Supporting photo previews without server uploads.** Photos are shrunk to a maximum of 900 px in the browser before they are saved. A photo never leaves the device.

**Navigating browser storage limits and data portability.** Videos and pictures are limited to 1.5 MB and PDFs to 1 MB, because browser storage is limited. When storage is full, saving fails with a message, and saved posts stay as they are. Portability is still weak: each file can be downloaded, but there is no full export yet.

**Designing helpful empty states and no-JS fallbacks.** Empty lists say what is missing, for example "No files here yet." or "No posts with @name." With JavaScript off, a message explains that Wired needs it and links to the documentation.

### 5. Lessons Learned and What's Next

**What building local-first taught me.** Storage limits shape the design more than any single feature. Browsers differ, especially on iPhone, and a test in Chromium does not replace a test on the device. GitHub Pages stopped building once, because two pairs of braces in a Markdown file were read as template code.

**Future roadmap.** Export and import of all posts and files, so that a user can back up and move their data. Better PWA support beyond the Home Screen icon that already works. Proper testing on Safari for iPhone before the first stable release.

**Try Wired and explore the documentation.** [Open Wired](wired.html), read the [documentation](doc.md), or check the [FAQ](faq.md). Wired is in Alpha, so keep copies of anything important.

## Wired Layer:01 0.1.140 (Alpha)

*2 Dec 2026*

First alpha release on GitHub. Wired is still under heavy development: features can change and data can be lost.

- **Mentions and hashtags:** @name (including @lain) and #word are links. A tap opens every user post that uses them. Matching ignores case.
- **Spoilers:** a double-bar pair around text hides it under a black bar until it is tapped.
- **Script files:** four subpages (LainTexts, LainCodes, LainArchive, LainMedia), first words and file names in each row, and 56 px thumbnails for media.
- **Date labels:** a year heading when the year changes and a day label when the day changes.
- **Public documentation:** llms.txt and Markdown copies of the public pages.
- **Emoji:** Scully and Mulder added. The phone emoji word is now HandiNAVI.
- **Fixed:** pinch-zoom works on the app page again, a message explains that Wired needs JavaScript when scripts are off, and pictures, PDFs and post code blocks are listed in LainMedia and LainCodes.

The full technical notes are in the release on GitHub. Read the [documentation](doc.md) for how the features work.
