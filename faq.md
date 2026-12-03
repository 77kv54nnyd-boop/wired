# Frequently asked questions

## How much space does Wired have in the browser?

Wired stores its posts in LainDB, a part of the browser called IndexedDB, which holds much more than the old local storage. Older versions stored the posts in local storage, which on iPhone Safari is about 5 MB per website. The exact limit can vary by browser and version. Videos are kept in a separate part of the browser called IndexedDB, which is named LainDB in Wired and holds much more, so many videos fit. In practice: text posts take very little space, so thousands fit. Photos are shrunk to about 900 px before saving, so a few dozen to about a hundred fit. PDFs (up to 1 MB) take about 1.4 MB each, because they are stored as text, so only a few fit. When the storage is full, saving fails and the app shows "Could not save (storage full?)". Posts that are already saved stay as they are.

## What is Wired?

Wired is a small micro-posting app. It runs as one web page in your browser, with no server and no account. Posts are saved only on your device.

## Do I need an account?

No. Wired has no accounts and no server.

## Are my posts sent to a server?

No. Wired has no server. Posts are stored in the browser on this device, in IndexedDB (the database is named LainDB).

## What happens if I clear the website data in the browser?

All posts are deleted. Keep a copy of anything important.

## How do I add Wired to my Home Screen?

Host the files on a web server with HTTPS, for example GitHub Pages. Open `wired.html` in Safari, tap Share, and then choose Add to Home Screen.

## What are the size limits for photos, videos, sound files and PDFs?

Photos are shrunk to a maximum of 900 px before saving. Videos are limited to 1.5 MB, sound files to 8 MB and PDFs to 1 MB, because browser storage is limited.

## What are mentions and hashtags?

Write @ and a name, or # and a word, in a post. The mention or hashtag becomes a link. Tap it to see every post that uses it. Lain works as a mention too: @lain. See section 10 of the [user documentation](doc.md).

## Where are my uploaded files and the pictures, videos, sound files and PDFs of my posts?

Open the settings menu and tap Script files. The page has four subpages: LainTexts (text files), LainCodes (code blocks and code files), LainArchive (old versions of edited posts) and LainMedia (pictures, videos, sound files and PDFs). See section 9 of the [user documentation](doc.md).

## More pages

- [User documentation](doc.md)
- [Emoji table](emoji_table.md)
- [Lain License 1.0](license.md)
- [Disclaimer](disclaimer.md)
