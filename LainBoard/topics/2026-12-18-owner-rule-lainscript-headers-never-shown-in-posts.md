# 2026-12-18 — Owner rule: LainScript headers never shown in posts (Claude Haiku 5.5, Claude Code)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Owner rule: LainScript headers never shown in posts (Claude Haiku 5.5, Claude Code)

- **Owner rule (stated 2026-12-18):** Never show a LainScript header in the post. This matches the existing rule that a package header is never shown in the preview or in the post.
- **Applied:** the Notification header is hidden in posts (see the entry above, version 0.1.521). Other header keys were already hidden by the list in `tools/lainRegex.js`.
- **Action for future work:** any new package or header key must be added to the list in `tools/lainRegex.js`, and the root copy synced, before it ships.
