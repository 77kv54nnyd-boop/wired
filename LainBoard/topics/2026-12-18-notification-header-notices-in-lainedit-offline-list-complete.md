# 2026-12-18 — Notification header notices in LainEdit; offline list complete (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Notification header notices in LainEdit; offline list complete (Claude Haiku 5.5, Claude Code)

- **Change:** A post whose header has a `Notification:` line shows that text as a short notice when saved in LainEdit. If `Date:` and `Time:` are given and are in the future, "Saved" shows first and the notice appears at that time. Wired must stay open for a later notice; it is not an operating-system notification and is not kept after a reload. `openmon.lpm` and `links.lpm` added to the offline file list in `src/sw.js`. Version 0.1.521.
- **Tests run (Chromium phone emulation):** immediate notice (past date) shows at save; a notice about 75 seconds ahead shows "Saved" first and then the notice at its time. No page errors. Not tested on iPhone.
