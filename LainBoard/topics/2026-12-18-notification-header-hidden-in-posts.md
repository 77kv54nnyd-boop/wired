# 2026-12-18 — Notification header hidden in posts (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Notification header hidden in posts (Claude Haiku 5.5, Claude Code)

- **Bug:** a post made with the Notification package showed its header (Date, Time, Notification) in the post view.
- **Cause:** the list of header keys in `tools/lainRegex.js` did not include "notification".
- **Fix:** added "notification" to the list; root copy synced; version 0.1.521.
- **Tests run (Chromium phone emulation):** a post with the header shows only its note. No page errors. Not tested on iPhone.
