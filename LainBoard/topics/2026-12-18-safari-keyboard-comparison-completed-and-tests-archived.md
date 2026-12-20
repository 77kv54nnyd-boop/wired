# 2026-12-18 — Safari keyboard comparison completed and tests archived (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Safari keyboard comparison completed and tests archived (OpenAI assistant)

- **Branch:** `development` only; no production files or production deployment changed.
- **Owner-reported iPhone Safari comparison:** The baseline/default page and the `interactive-widget=resizes-content` page both showed the same slight keyboard delay. The owner reported no unexpected editor movement while typing or scrolling with the keyboard open. No scroll jump or caret issue was reported.
- **Conclusion:** The experimental viewport setting demonstrated no noticeable improvement. Do not add `interactive-widget=resizes-content` to Wired on the basis of this test. Retain the existing `visualViewport` sizing approach and the existing LainEdit focus-scroll fix.
- **Archive location:** Moved the two standalone HTML test pages into `tests/` for possible future comparison:
  - `tests/safari-keyboard-test.html` — baseline/default viewport behavior.
  - `tests/safari-keyboard-test-resizes-content.html` — experimental `interactive-widget=resizes-content` behavior.
- **Shared harness assets:** Remain in `tools/` and are referenced relatively from the archived pages: `tools/safari-keyboard-test.css` and `tools/safari-keyboard-test.js`.
- **Preview URLs after the move:**
  - https://77kv54nnyd-boop.github.io/wired-preview/tests/safari-keyboard-test.html
  - https://77kv54nnyd-boop.github.io/wired-preview/tests/safari-keyboard-test-resizes-content.html
- **Validation:** The original pages were deployed and tested before moving. The moved HTML now points to the shared assets in `../tools/`; a fresh preview deployment is needed before testing the new paths. No application runtime test was performed as part of this archival move.
- **Status:** Comparison complete; experiment archived for future reference. Production behavior remains unchanged.
