# 2026-12-18 — Notification package added (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Notification package added (Claude Haiku 5.5, Claude Code)

- **Change:** New package `mods/notification.lpm` with Date and Time header lines, "Notification: please stay liquid", and the note "Drink more water 💦". Added to `mods/index.txt` and to the offline file list in `src/sw.js`. Version 0.1.521.
- **Tests run (Chromium phone emulation):** package appears in the list, installs, opens its page, and Include LainScript inserts the header with today's date and time and the note. No page errors. Not tested on iPhone.
- **Known gap (not changed):** `openmon.lpm` and `links.lpm` are also missing from the offline file list in `src/sw.js`, which the comment there says must include every package.
