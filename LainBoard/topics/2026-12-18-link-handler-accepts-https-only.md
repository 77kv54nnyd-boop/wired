# 2026-12-18 — Link handler accepts https only (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Link handler accepts https only (Claude Haiku 5.5, Claude Code)

- **Decision by owner:** the ?link= handler (which fills the post box from a shared link) accepts https only. Plain http is ignored.
- **Change:** src/wired.js and its root copy; version 0.1.517.
- **Tests run (Chromium phone emulation):** https link fills the box; http link leaves it empty; no page errors. Not tested on iPhone.
- **Follow-up (owner said yes):** LainScript links also accept https only now. See the next entry.
