# 2026-12-17 — LainEdit scroll fix passed preview and production iPhone tests (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md)

### 2026-12-17 — LainEdit scroll fix passed preview and production iPhone tests (OpenAI assistant)

- **Fix:** The delayed global focus handler now scrolls only fields inside `.dialogBox`; it no longer calls `scrollIntoView()` for LainEdit's tall `.editBox`.
- **Preview validation:** The owner tested the deployed preview on an iPhone using a 25-paragraph Lorem ipsum text and reported that scrolling worked correctly with no jump. Preview deployment run #11 completed successfully: https://github.com/77kv54nnyd-boop/wired-preview/actions/runs/50140488120
- **Production release:** The owner explicitly authorized publishing the fix. The fix was released to `main` through PR #8 and deployed to GitHub Pages. Production deployment run: https://github.com/77kv54nnyd-boop/wired/actions/runs/50141921663
- **Production validation:** The owner tested the live production site on an iPhone with a 25-paragraph Lorem ipsum text and reported: “Every works fine”. This is owner-reported physical-device validation of the production fix.
- **Status:** LainEdit scroll-jump fix is implemented, deployed to production, and confirmed working by the owner on iPhone. No further action is currently required.
- **Production app:** https://77kv54nnyd-boop.github.io/wired/wired.html
