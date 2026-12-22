# iPhone Safari verification for Wired Preview

This is a real-device check. GitHub Actions cannot use a personal iPhone as a hosted runner, and Linux WebKit is not a substitute for iOS Safari.

## Open the Preview site

After a PR targeting `development` is merged and the Preview deployment completes, open this URL in Safari on the iPhone:

https://77kv54nnyd-boop.github.io/wired-preview/wired.html

Do not use a local file copy. Safari's local-file restrictions make that a different test environment.

## Verify the IndexedDB restore path

1. Confirm the page loads and the browser is not in Private Browsing.
2. Open Wired's backup/restore interface.
3. Restore a known-good backup that contains posts and media.
4. Confirm the restore summary reports the expected posts and files, with no skipped entries or media-save errors.
5. Open several restored posts and their attached media.
6. Reload the page, then confirm the restored posts and media are still present.
7. If practical, repeat the restore with the same backup and confirm there are no duplicate or missing entries.

## Record the result on the pull request

Report the iPhone model, iOS version, Safari result, restore summary, and whether the reload check passed. Do not include backup contents or personal data in the report.

## What CI means

- `check`: Linux-based project checks and browser-independent tests.
- `safari-indexeddb`: Playwright WebKit IndexedDB transaction regression coverage on Linux. It is not native Safari.
- `native-safari-indexeddb`: the existing native Safari restore/rollback test, available by manually dispatching the Check workflow. It uses a GitHub-hosted Mac and may queue.
- This document: real iPhone Safari verification against the deployed Preview site.

A successful CI run does not by itself certify iPhone Safari. Record the real-device check separately.
