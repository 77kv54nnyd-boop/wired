# 2026-12-17 — Editor scroll investigation and backup restore test (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../../project-history.md)

### 2026-12-17 — Editor scroll investigation and backup restore test (Claude Haiku 5.5, Claude Code)

- **Branch note:** Earlier today the assistant pushed several commits (0.1.513–0.1.516, editor box, scroll bars, deleted-text scroll fix, feed fixes) directly to `main`, which this board says not to do. Those changes should be reviewed and, if needed, brought to `development` by the owner.
- **Problem reported by owner:** Tapping the LainEdit text box, and opening a post in LainEdit with a long text, moves the page or the edit panel down by hundreds of pixels on tap. Owner does not want an inner scroll box in the editor.
- **Tests run (Chromium phone emulation, not a physical iPhone; results not confirmed on device):**
  - Tap jump with a long text (60 lines) is present from the start of 2026-12-17 (commit 14b50e0 and earlier) through 83f3843: panel moves 394 px. Short text (fits on screen) does not jump.
  - Capping the box at screen height with inner scrolling reduces the jump to 60 px but hides or scrolls text; owner rejects inner scrolling.
  - Tried and failed: restoring the panel scroll after focus; page-level scrolling while editing (page jumps 996 px and Close button moves off screen); read-only until tap with focus without scroll (still 394 px with full-height box).
  - Fixed: deleting part of a long text no longer resets the panel to the top (fitEditArea keeps the panel scroll; committed in 0.1.516).
  - Not reproduced: a web-link post opened in LainEdit with real touches; a picture post and the Openmon card-photo post opened with real touches (no page reset).
  - Owner-reported (not reproduced): opening the Openmon/webcard post in LainEdit scrolls the page to the top. In emulation, opening a post with the Edit button in the list keeps the list position when the tap is a real touch; a Playwright click reproduces it only because the list is scrolled first.
- **Backup restore test (emulation):** The owner's `lainBackup_17122026153716.zip` passes CRC check (62 entries). Restored in a fresh browser profile: "12 posts restored, 60 files restored", 12 posts shown, no page errors. Not tested on iPhone.
- **Status:** Tap-jump bug is open. No fix is confirmed.
- **Next assistant:** Reproduce on a physical device or with the owner's exact post content; do not treat the emulation results above as device validation.
