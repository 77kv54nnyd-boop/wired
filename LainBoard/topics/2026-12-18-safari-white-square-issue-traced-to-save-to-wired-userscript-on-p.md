# 2026-12-18 — Safari white-square issue traced to Save to Wired userscript on Preview (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Safari white-square issue traced to Save to Wired userscript on Preview (OpenAI assistant)

- **Symptom:** On the Wired Preview homepage in iPhone Safari, the owner saw a persistent small white square near the top-left. It did not appear in Firefox; it also disappeared in Safari Private Browsing. Earlier CSS/cache, hidden file-input, and off-screen video hypotheses were tested and did not remove it.
- **Cause identified:** The Tampermonkey/Greasemonkey-style `tools/save-to-wired.user.js` matched every HTTPS page (`@match https://*/*`) but excluded only the production path `https://77kv54nnyd-boop.github.io/wired/*`. The Preview path `/wired-preview/*` was therefore not excluded, so the userscript also ran on Wired Preview and injected its `wired-save-host` element and floating button. The issue was caused by the userscript running on Preview; the earlier app-CSS/video hypotheses were not the cause.
- **Fix:** Added this metadata exclusion to `tools/save-to-wired.user.js` on `development`: `// @exclude https://77kv54nnyd-boop.github.io/wired-preview/*`. The existing production exclusion remains unchanged. This prevents the Save to Wired userscript from running on either Wired app URL while retaining its behavior on other HTTPS sites.
- **Owner test:** The owner updated the installed userscript and opened the Wired Preview page in Safari. The owner explicitly reported: **“The white square is gone.”** This is the confirming physical-device regression test. The earlier attempted CSS/cache, hidden-input and video changes had not resolved the symptom.
- **Deployment:** Preview workflow run #25 completed successfully: https://github.com/77kv54nnyd-boop/wired-preview/actions/runs/50307400623. Job checkout, Pages artifact upload, and Pages deployment all succeeded. The job log confirms it checked out Wired `development` at `41eb33ec43f6cc8655413de8933f24c84ded7465`; the uploaded Pages artifact was created successfully.
- **Validation boundary:** GitHub Actions deployment was independently verified from its run, job, artifact, and job logs. The visual Safari result is owner-reported; the assistant did not operate or visually inspect the owner's iPhone. The exact browser/extension rendering mechanism that produced the white square was not separately instrumented, but the userscript's unintended execution on Preview and the disappearance after adding the exclusion establish the practical cause and fix.
- **Files changed for the fix:** `tools/save-to-wired.user.js` only. This LainBoard entry is a documentation update. No production branch or production deployment was changed.
- **Status:** **Resolved on Wired Preview.** Keep both path exclusions in the userscript. If another hosted app path is added under the same GitHub Pages origin, review userscript match/exclude rules so it does not run on Wired pages unintentionally.


### Follow-up — hidden-file-input experiment reverted (2026-12-18)

- **Change:** Restored the original visually hidden file-input rule in both `src/lain.css` and generated `lain.css`: `.hiddenInput { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }`.
- **Reason:** The temporary `display: none` experiment did not remove the Safari white square. The owner had already confirmed photo, backup, music, and general file-picker workflows still passed with the experiment, but there was no reason to retain an unrelated CSS change once the userscript exclusion resolved the symptom.
- **Preservation:** The original input elements remain visually hidden without removing them from layout/accessibility behavior; no file-picker JavaScript or input markup was changed. The generated root stylesheet was restored to match `src/lain.css`.
- **Validation:** Both CSS files were updated on `development`; source/root content will be re-fetched to verify they match. The separate Safari cleanup Preview deployment and owner iPhone test passed (run #26; white square gone and homepage normal). This CSS-only revert has not yet been deployed or separately re-tested on iPhone.
- **Production:** No changes to `main` or production.

### Follow-up — CSS revert deployed and iPhone file workflows passed (2026-12-18)

- **Preview deployment:** Workflow run #27 completed successfully: https://github.com/77kv54nnyd-boop/wired-preview/actions/runs/50313824615. The deploy job, website artifact upload, and GitHub Pages deployment all succeeded.
- **Exact development revision deployed:** The job log confirms checkout of Wired `development` at `757bd5568987b987748e64e3c4be6f4a3aadc713`, which includes the restoration of the original `.hiddenInput` CSS in both `src/lain.css` and generated `lain.css`.
- **Owner's physical iPhone Safari test:** The owner tested all four workflows on Wired Preview and reported **1–4 passed**: photo upload, backup creation/restore, music upload/playback, and the general file picker.
- **Result:** The CSS experiment is reverted and the tested file workflows remain functional on the deployed Preview. This is owner-reported device validation; the assistant verified the GitHub deployment and checked-out commit, not the physical device directly.
- **Production:** No changes to `main` or production.
