# Project history and baseline status

[← Back to LainBoard front page](../LainBoard.md)

## 5. Project history — restore hardening and iPhone validation

This section records the recent restore work that was completed with the project owner.

1. **Development and preview workflow established.** A separate `wired-preview` repository was created so changes from `development` could be published to a test URL without touching production. Its Pages workflow checks out the Wired `development` branch and deploys a preview.
2. **Restore safety hardening.** ZIP bounds, entry/path validation, duplicate detection, supported compression checks, bounded decompression, and expanded-size checks were added/refined.
3. **Colon filename bug fixed.** A real backup containing `ScriptFiles/scripts/lpm:openmon.lpm` was rejected even though the ZIP itself passed an independent integrity check. The parser was corrected to allow colons in otherwise valid filenames. Commit: `89fa3c10f7d45efee5cd1148cad5cc7988afd23d`.
4. **False success after failed IndexedDB writes fixed.** Restore previously displayed a success count before all asynchronous persistence had completed. The save callback/promise flow was changed so a failed media/post write prevents a success report.
5. **Safari IndexedDB diagnostics improved.** Media write errors now distinguish encryption errors from IndexedDB errors. IndexedDB transaction failures surface more useful errors. Root copies were synchronized.
6. **Safari Blob storage workaround implemented.** Encrypted media is now persisted as an ArrayBuffer rather than a Blob; readers and migration logic retain support for legacy Blob and byte-array records. This addressed the observed Safari error preparing Blob/File data for IndexedDB.
7. **CRC32 verification and mobile memory caps added.** Each expanded ZIP entry is checked against its CRC32 checksum. Limits were tightened to 5,000 entries, 96 MiB total expanded data, 32 MiB per entry, and 64 MiB compressed archive.
8. **Preview validation passed.** The owner restored the original backup on iPhone Safari and confirmed the success message for **12 posts and 60 files**. The owner confirmed all restored posts and media were visible and opened correctly in Wired/LainEdit.
9. **Persistence and round-trip validation passed.** The owner reloaded Wired and confirmed the 12 posts and 60 files remained. The owner created a new backup and restored it in a separate isolated Safari session; this also passed.
10. **Production release completed.** PR #7, titled **“Harden backup restore integrity and iPhone storage compatibility”**, was merged to `main`. Production commit: `4ca490ac15d45750ef263793b92feef6173a1777`. The production Pages deployment completed successfully.
11. **Production iPhone check passed.** The owner subsequently confirmed that the production Wired website loaded correctly on their iPhone. This confirms the live page opened on that device; the restore round-trip tests listed above were performed on the preview before the production release.

### Important recorded commits and deployments

- ZIP colon filename fix: `89fa3c10f7d45efee5cd1148cad5cc7988afd23d`.
- CRC32/mobile-limit development snapshot: `a1ef002b0f36b32583d7f9c257033e16ba61c36b`.
- Production merge commit for restore hardening: `4ca490ac15d45750ef263793b92feef6173a1777`.
- Production Pages run: https://github.com/77kv54nnyd-boop/wired/actions/runs/50078822084
- Successful preview validation deployment: https://github.com/77kv54nnyd-boop/wired-preview/actions/runs/50075701182

The `development` branch may have advanced since the SHA above. Always inspect the live branch head before starting work.

---


## 6. Current status at the time this board was created

- Application version observed in the repository: **0.1.516**.
- Development branch head observed before this LainBoard commit: `a1ef002b0f36b32583d7f9c257033e16ba61c36b`.
- Production branch had received the restore-hardening release and later routine feed-related updates; a previously observed main head was `b3b1b53f120d3c60a681aa93387370bce69a726a`. Verify current refs rather than relying on these recorded SHAs.
- Root `wired.js` and `src/wired.js` were observed to have the same blob SHA at the time of inspection. Use the sync tool to verify all generated copies after changes.
- The restore-hardening feature set was tested by the owner on iPhone Safari as described above.
- The production website load check on the owner's iPhone passed.
- No new feature work is implied by this board. It is documentation and an AI handover file.

### Known testing boundaries

- A successful GitHub Actions deployment proves the workflow completed; it does not by itself prove the page renders correctly on every device.
- A static code review is not a runtime test.
- The assistant cannot independently see or operate the owner's physical iPhone. Record the owner's device test as owner-reported validation.
- Do not assume every possible ZIP format, device, browser version, storage quota, or interrupted restore scenario has been tested.

---


## Dated development topics

This is the complete topic index, including archived entries. The front page shows only the 20 newest topics; older topic pages are moved intact to [the archived topics index](archive/topics/README.md).

- [2026-12-20 — Stats approval, Preview validation and production release](topics/2026-12-20-stats-preview-validation-and-production-release.md)
- [2026-12-20 — Release batching and development/main gap](topics/2026-12-20-release-batching-and-development-main-gap.md)
- [2026-12-19 — PR #65 Unicode guard hardening merged to development (OpenAI assistant)](topics/2026-12-19-pr-65-unicode-guard-merged-to-development.md)
- [2026-12-18 — Safari white-square issue traced to Save to Wired userscript on Preview (OpenAI assistant)](topics/2026-12-18-safari-white-square-issue-traced-to-save-to-wired-userscript-on-p.md)
- [2026-12-18 — Owner rule: LainScript headers never shown in posts (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-owner-rule-lainscript-headers-never-shown-in-posts.md)
- [2026-12-18 — Notification header hidden in posts (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-notification-header-hidden-in-posts.md)
- [2026-12-18 — LainBoard status update and version correction (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-lainboard-status-update-and-version-correction.md)
- [2026-12-18 — Notification header notices in LainEdit; offline list complete (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-notification-header-notices-in-lainedit-offline-list-complete.md)
- [2026-12-18 — Notification package added (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-notification-package-added.md)
- [2026-12-18 — LainScript links accept https only (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-lainscript-links-accept-https-only.md)
- [2026-12-18 — Link handler accepts https only (Claude Haiku 5.5, Claude Code)](topics/2026-12-18-link-handler-accepts-https-only.md)
- [2026-12-18 — Hidden prompt-injection security audit (OpenAI assistant)](topics/2026-12-18-hidden-prompt-injection-security-audit.md)
- [2026-12-18 — Wired Preview workflow hardening and successful deployment verification (OpenAI assistant)](topics/2026-12-18-wired-preview-workflow-hardening-and-successful-deployment-verifi.md)
- [2026-12-18 — Node.js CVE-2026-143945 investigation (OpenAI assistant)](topics/2026-12-18-node-js-cve-2026-143945-investigation.md)
- [2026-12-18 — Safari keyboard comparison completed and tests archived (OpenAI assistant)](topics/2026-12-18-safari-keyboard-comparison-completed-and-tests-archived.md)
- [2026-12-17 — Isolated Safari interactive-widget keyboard test (OpenAI assistant)](topics/2026-12-17-isolated-safari-interactive-widget-keyboard-test.md)
- [2026-12-17 — PR #9 merged, production deployed, and iPhone regression checks passed (OpenAI assistant)](topics/2026-12-17-pr-9-merged-production-deployed-and-iphone-regression-checks-pass.md)
- [2026-12-17 — Lorem ipsum tool page (Claude Haiku 5.5, Claude Code)](topics/2026-12-17-lorem-ipsum-tool-page.md)
- [2026-12-17 — LainEdit scroll fix passed preview and production iPhone tests (OpenAI assistant)](topics/2026-12-17-lainedit-scroll-fix-passed-preview-and-production-iphone-tests.md)
- [2026-12-17 — LainEdit focus scroll-jump fix (OpenAI assistant)](topics/2026-12-17-lainedit-focus-scroll-jump-fix.md)
- [2026-12-17 — Editor scroll investigation and backup restore test (Claude Haiku 5.5, Claude Code)](archive/topics/2026-12-17-editor-scroll-investigation-and-backup-restore-test.md)
- [2026-12-17 — Initial board created](archive/topics/2026-12-17-initial-board-created.md)
