# 2026-12-18 — Wired Preview workflow hardening and successful deployment verification (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-18 — Wired Preview workflow hardening and successful deployment verification (OpenAI assistant)

- **Purpose:** Harden the GitHub Pages workflow used to publish the Wired `development` branch to the separate `wired-preview` repository.
- **Workflow location:** `77kv54nnyd-boop/wired-preview/.github/workflows/deploy.yml`, on the preview repository's `main` branch. The workflow is stored in `wired-preview`, not in the Wired source repository; it checks out `77kv54nnyd-boop/wired` branch `development`.
- **Hardening commit:** `97d065f4a02e5fef287ecfd83223035c675296b5` in `wired-preview/main`.
- **Changes:** Replaced mutable action version tags with immutable full commit SHAs:
  - `actions/checkout@11d5960a326750d5838078e36cf38b85af677262` (v4).
  - `actions/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa` (v3).
  - `actions/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e` (v4).
  - Set `persist-credentials: false` on the checkout of Wired development so the checkout token is not retained in the checked-out repository configuration.
- **Preserved behavior:** Existing workflow triggers, permissions, concurrency, Pages environment, artifact naming, and deployment flow were retained. The change affects the preview workflow only; it does not modify Wired application code or production `main`.
- **Successful deployment verification:** The owner manually triggered workflow run #15 after the hardening commit. Run: https://github.com/77kv54nnyd-boop/wired-preview/actions/runs/50292701311
- **Action execution evidence from the job log:** GitHub downloaded and executed all three actions at the exact full SHAs listed above. The checkout log explicitly showed `persist-credentials: false`; the checkout completed and removed its temporary authentication configuration during cleanup.
- **Source verification:** The workflow checked out Wired `development` at `3d82091d20898e7ace0973d81d378463075d3`, which matched the current development branch head when verified.
- **Artifact verification:** The Pages artifact `github-pages-50292701311` uploaded successfully (1,548,434 bytes; artifact ID `17225061446`).
- **Deployment result:** All workflow steps completed successfully, including checkout, artifact upload, and Pages deployment. The deployment action reported success for workflow commit `97d065f4a02e5fef287ecfd83223035c675296b5`.
- **Preview URL:** https://77kv54nnyd-boop.github.io/wired-preview/wired.html
- **Validation boundary:** This confirms the pinned actions resolved, executed, and completed a successful GitHub Pages deployment. It does not by itself constitute a physical iPhone/browser regression test; owner device testing remains separate.
- **Status:** Preview workflow hardening and deployment verification passed. Production `main` and the production website were not changed.
