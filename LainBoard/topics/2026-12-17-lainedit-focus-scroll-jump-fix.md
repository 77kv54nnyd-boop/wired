# 2026-12-17 — LainEdit focus scroll-jump fix (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-17 — LainEdit focus scroll-jump fix (OpenAI assistant)

- **Branch:** `development`.
- **Cause:** The global `focusin` handler treated `.editBox` as a dialog field and, after 350 ms, called `scrollIntoView({ block: "center" })` on the focused element. In LainEdit that element is the textarea inside a tall editor card; centring it caused Safari to scroll the editor panel unexpectedly. This remained active after earlier textarea sizing and scroll-position fixes.
- **Fix:** Restrict the delayed focus-scroll behaviour to fields inside `.dialogBox`. LainEdit is no longer included. The delayed dialog action also verifies that the target is still connected, remains inside a dialog, and is still focused before scrolling.
- **Files:** Updated `src/wired.js` and its published root copy `wired.js` with the same change. No CSS, post data, IndexedDB, backup, or production files were changed.
- **Validation:** Reviewed the exact focus handler and confirmed the LainEdit `.editBox` no longer matches the selector. Root and source copies contain the same handler. Physical iPhone validation is still required; this change is not marked device-tested until the owner tests the preview.
- **Next step:** Deploy the `development` branch to the preview site and test opening long-text and Openmon/web-card posts, then tapping and editing the textarea. Confirm the editor remains at its original position. Also verify password/dialog fields still scroll into view.
