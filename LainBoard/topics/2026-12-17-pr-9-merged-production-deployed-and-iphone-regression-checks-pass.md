# 2026-12-17 — PR #9 merged, production deployed, and iPhone regression checks passed (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-17 — PR #9 merged, production deployed, and iPhone regression checks passed (OpenAI assistant)

- **Release:** The project owner explicitly authorized merging PR #9 from `development` into `main` using a regular merge commit.
- **Pull request:** https://github.com/77kv54nnyd-boop/wired/pull/9
- **Merge commit:** `54e13054321b1ab99a5a1940a8bed158a8bfe73d` (`Merge pull request #9 from 77kv54nnyd-boop/development`).
- **PR contents:** Added this handover board and `tools/loremipsum.html`, and brought the nine generated documentation pages into sync with their updated `src/` sources. No main application JavaScript changes were part of PR #9.
- **Post-merge synchronization check:** Passed. Workflow run: https://github.com/77kv54nnyd-boop/wired/actions/runs/50150453991
- **Production deployment:** The initial Pages run for the merge commit was superseded/cancelled by the later RSS-feed update. The latest `main` commit at deployment time was `e46180d2173a572392944cd64206de09e37a2197` (`Wired: 📲 Updated the RSS feed and package list`). GitHub Pages build and deployment completed successfully for that commit: https://github.com/77kv54nnyd-boop/wired/actions/runs/50150489445
- **Security scan:** CodeQL completed successfully on the latest production commit: https://github.com/77kv54nnyd-boop/wired/actions/runs/50150490559
- **Production app version:** `0.1.517` (Layer:01).
- **Owner-reported iPhone Safari regression tests on the merged production version — all passed:**
  1. Backup restore completed and the restored content was usable.
  2. LainEdit scrolling and editing worked without the previous unexpected jumps.
  3. Navigation worked correctly, including moving between the app's main areas.
- **Validation boundary:** The three physical-device tests above were performed by the project owner and reported as successful. The assistant verified GitHub merge, checks, and deployment status but did not independently operate the owner's iPhone or claim a direct browser fetch of the live page.
- **Current status:** PR #9 is merged; production deployment and the three owner-reported iPhone checks are successful. Backup restore, LainEdit scrolling, and navigation are considered verified and closed unless a new reproducible issue is reported.
- **Historical note:** Earlier entries in this board that describe the LainEdit scroll-jump issue as open, or say physical iPhone validation is pending, record the state at that earlier point in time. They are retained as history and are superseded by the later preview/production validation entries above.
- **Production app:** https://77kv54nnyd-boop.github.io/wired/wired.html
