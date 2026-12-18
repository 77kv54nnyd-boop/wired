# 2026-12-18 — LainScript links accept https only (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — LainScript links accept https only (Claude Haiku 5.5, Claude Code)

- **Decision by owner:** LainScript links `[text](url)` accept https only. A plain http link shows as text.
- **Change:** src/wired.js (safe URL check and link pattern) and its root copy; version 0.1.518. Version 0.1.517 was already used by production, so this build moves past it.
- **Tests run (Chromium phone emulation):** https LainScript link renders as a link; http LainScript link shows as text; no page errors. Not tested on iPhone.
- **Process note:** the commit for this change was pushed before this log entry was written; this entry is the follow-up commit.
