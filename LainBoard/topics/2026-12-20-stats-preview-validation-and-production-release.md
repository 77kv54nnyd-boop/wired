# 2026-12-20 — Stats approval, Preview validation and production release

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md) · [Development branch](https://github.com/77kv54nnyd-boop/wired/tree/development)

## Approved Stats design — no changes without permission

- The owner explicitly approved **both the light and dark Stats versions** and stated that neither may be changed without permission.
- Preserve the approved woman illustration exactly: appearance, pose, proportions, hairstyle, facial features and overall simplicity. Keep the full landscape composition; do not hard-crop or reinterpret it. Theme treatment may recolour the same illustration but must not alter its geometry.
- PR #102, “Restore approved Stats mockup details”, was merged into `development` after the required `check` and `safari-indexeddb` checks passed on its latest PR head.
- The Stats design regression tests passed in the subsequent production push verification. This does not authorize further visual changes.

## Preview theme routing and owner test

- The separate `wired-preview` workflow was corrected to preserve the dedicated dark mockup at `stats-dark-preview.html`; it must not generate the dark page by copying the light page.
- The Preview-only routing script directs the saved dark theme to the dedicated dark page, and also uses the device dark preference when no theme is saved. The Light selection remains on the light Stats page.
- The owner tested the Preview on iPhone Safari and confirmed that **both Light and Dark buttons work correctly**.
- Preview homepage: https://77kv54nnyd-boop.github.io/wired-preview/wired.html
- The preview workflow changes are in the separate `wired-preview` repository. They do not change Wired's production application source.

## Reconcile and release to production

- The owner authorized reconciling the production-only history before release. PR #104 merged the `main` history into an integration branch based on `development`, preserving the existing main history and reconciling the relevant workflow/feed differences. Both required checks, `check` and `safari-indexeddb`, passed on PR #104 before it was merged.
- After reconciliation, PR #103 (“Merge tested development into production”) became mergeable. On its exact latest head, both required checks passed:
  - `check`: passed.
  - `safari-indexeddb`: passed.
- CodeQL reported **two new high-severity alerts** on PR #103. The owner explicitly instructed that these be deferred and fixed later, and authorized the merge. Record them as outstanding follow-up security work; do not describe CodeQL as passed.
- PR #103 was merged into `main` using a normal merge commit, preserving the previous `main` history. No force-push was used. Production source on `main` now includes the reviewed `development` changes.

## Post-merge verification and limits

- The push-triggered `Check the published copies` workflow for the production merge completed successfully. Its `check` job passed, including generated root/source copy consistency, JavaScript checks, Unicode guard checks, and the Stats design regression tests.
- The `safari-indexeddb` job was **skipped** on this push event; its required PR check had already passed on PR #103's exact head before merge.
- This post-merge workflow result verifies the repository checks. It is not, by itself, proof that a separate GitHub Pages deployment completed or that the live production page rendered correctly.
- Production URL: https://77kv54nnyd-boop.github.io/wired/wired.html
- A fresh owner-run iPhone Safari check of the production page remains the final visual/runtime confirmation. Do not claim that production iPhone validation has passed until the owner reports it.

## Current release/security status

- PR #102: merged to `development`; required checks passed.
- PR #104: merged to `development`; required checks passed.
- PR #103: merged to `main`; required checks passed before merge.
- CodeQL: two high-severity alerts explicitly deferred by the owner; follow-up remediation remains open.
- Stats: both approved versions are frozen unless the owner explicitly authorizes changes.
- Preview Light/Dark buttons: owner-confirmed working on iPhone Safari.
- Production Pages/live-device verification: do not infer from the successful repository check workflow.

**Status:** Release merged; repository verification successful; CodeQL follow-up and production live/device confirmation remain outstanding.
