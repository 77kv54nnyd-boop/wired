# 2026-12-17 — Isolated Safari interactive-widget keyboard test (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-17 — Isolated Safari interactive-widget keyboard test (OpenAI assistant)

- **Purpose:** Evaluate Safari's `interactive-widget=resizes-content` behavior for LainEdit without changing Wired's application code, production site, or stored user data.
- **Branch:** `development` only.
- **Test pages:**
  - Baseline/default viewport behavior: https://77kv54nnyd-boop.github.io/wired-preview/tools/safari-keyboard-test.html
  - Experimental `resizes-content` behavior: https://77kv54nnyd-boop.github.io/wired-preview/tools/safari-keyboard-test-resizes-content.html
- **Shared assets:** `tools/safari-keyboard-test.css` and `tools/safari-keyboard-test.js`.
- **Isolation:** These pages are standalone diagnostic harnesses. They do not load Wired's application scripts, access LainDB/IndexedDB, read or write posts/media, or change the real LainEdit editor. They reproduce the current viewport sizing and textarea-height calculation for comparison.
- **Instrumentation:** Displays `window.innerHeight`, `visualViewport.height`, `visualViewport.offsetTop`, document client height, page scroll, editor panel scroll position, and textarea dimensions. The harness deliberately contains no delayed focus `scrollIntoView()` behavior.
- **How to test on iPhone Safari:** Open each page separately; tap **Load 25 paragraphs**; tap the textarea around its middle; type a few characters; scroll within the editor; dismiss and reopen the keyboard; compare panel movement, caret visibility, and the displayed viewport measurements. Use **Recalculate height** after the keyboard opens to observe the current `fitEditArea()` calculation. Do not enter private content.
- **Important limitation:** This is a geometry/keyboard diagnostic harness based on the current LainEdit sizing logic, not the complete Wired application. A passing result is useful evidence but does not replace a later test in the actual preview app.
- **Application impact:** No changes to `wired.html`, `src/wired.html`, `wired.js`, `src/wired.js`, `lain.css`, `src/lain.css`, production `main`, or production deployment. The existing LainEdit scroll-jump fix remains untouched.
- **Status:** Pages and assets committed on `development`; physical iPhone comparison and preview deployment are pending. The preview URLs above become available after the owner manually runs the existing `wired-preview` Pages workflow.
