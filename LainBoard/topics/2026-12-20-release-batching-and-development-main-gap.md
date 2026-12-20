# 2026-12-20 — Release batching and development/main gap

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md) · [Development branch](https://github.com/77kv54nnyd-boop/wired/tree/development)

### Why this topic exists

The project owner wants production updates to stay small and reviewable rather than allowing a large accumulation of work on `development` before the next release.

### Branch comparison snapshot

At the time of this check:

- **Development head:** `1aba2b20166c88e524238e38770fc9d01a3dbbd7`.
- **Main head:** `75f3eee9cd17a3e5ae7248d310ec931e5e35daf0`.
- GitHub's `main...development` comparison reported **174 commits ahead and 28 behind**, with a diverged status.
- This is not a recommendation to merge the complete branch wholesale. The branch histories need a deliberate release-scope review first.
- The development branch includes recent focused fixes and diagnostics, including PR #95's empty image-src cleanup and Preview-only diagnostic work. The owner confirmed that the stray literal `\n` in the Preview corner is gone.
- The broader invisible-Unicode audit remains in progress. The owner explicitly deferred `tests/checkUnicode.test.js` to a separate follow-up; do not treat that unfinished test work as completed.

### Recommended release policy

1. Keep daily work and focused fixes on `development`; merge small PRs there after both required checks pass on the latest PR head.
2. Group only a few related, independently reviewable changes into a release candidate. A useful target is roughly 2–5 focused PRs, not a hard limit.
3. Deploy the candidate to Wired Preview and complete the relevant owner-run iPhone Safari checks before proposing production.
4. Prepare a release PR targeting `main` that contains only the selected, reviewed changes. Do not assume a direct merge of the diverged `development` branch is safe.
5. Before release, inspect the exact file diff and commit range, verify generated root copies match `src/`, and run required checks.
6. Merge and deploy to production only after explicit owner approval. Keep `main` and production unchanged until then.

### Current decision

- **No development-to-main merge is authorized by this record.**
- **No production deployment is recorded.**
- The next release decision should begin with a scoped diff review and a small release candidate, not a wholesale branch merge.

### Evidence boundaries

The branch counts are a point-in-time GitHub comparison, not a complete classification of every commit or file change. This topic does not claim that all development changes are release-ready, nor that the current Preview has passed a new full regression session.

**Status:** Policy / reference; release planning. Production remains unchanged.
