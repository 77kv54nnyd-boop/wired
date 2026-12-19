# 2026-12-19 — PR #65 Unicode guard hardening merged to development (OpenAI assistant)

[← Back to LainBoard front page](../../LainBoard.md) · [Project history](../project-history.md) · [PR #65](https://github.com/77kv54nnyd-boop/wired/pull/65)

### Outcome

- **Scope:** Unicode/default-ignorable character detection and hardening of metadata parsers and media inspection paths, including the adversarial and compatibility regression coverage accumulated during PR #65.
- **Pull request:** [#65 — Unicode guard / hidden Unicode in media parsers](https://github.com/77kv54nnyd-boop/wired/pull/65).
- **Target branch:** `development`. The PR was squash-merged on 2026-12-19.
- **Merge commit:** `18393fbd0061f54ee24c88ba7120bddd3dd7f5e8`.
- **PR head tested:** `a493e5370f23d397004812bb95c544adb456e484`.
- **Required CI:** `check` and `safari-indexeddb` both completed successfully on that exact PR head SHA. Workflow run: https://github.com/77kv54nnyd-boop/wired/actions/runs/50542955455.

### Recorded hardening and regression coverage

- Scan tracked filenames as well as file contents for invisible and formatting Unicode.
- Preserve UTF-8 BOMs during decoding so leading U+FEFF is not silently discarded; invalid UTF-8 fails closed.
- Do not skip every NUL-containing file: known binary extensions remain excluded, while unexpected NUL bytes in other tracked files fail closed and remaining text is still scanned.
- Detect Unicode `Default_Ignorable_Code_Point` characters while preserving the explicitly allowed U+FE0E/U+FE0F text/emoji presentation selectors.
- Add regression coverage for NUL-byte bypasses, BOMs, invalid UTF-8, deceptive filenames and additional default-ignorable characters.
- Harden and test the media metadata parsing paths exercised during the PR review, including PDF, TIFF/EXIF GPS, JPEG, PNG, GIF, ICO, ICC and ZIP structures. The changes retained compatibility fixtures alongside adversarial cases.

### Bounded final review and exit

A bounded source-level review of the final PR head revisited the parser and traversal areas changed during the review. It found no additional confirmed bypass, compatibility regression or merge blocker. This was not formal verification and does not claim coverage of arbitrary pixel steganography or every unsupported binary metadata format; unsupported structures are handled according to the parser's fail-closed policy.

**Audit exit criteria were met for this PR:** the actionable findings in scope were fixed, regression coverage was added, both required checks passed on the exact head SHA, and the bounded re-review found no new actionable issue. Do not continue speculative audit/fix/re-audit cycles. Reopen this scope only if new exploit evidence, a concrete finding, changed code or a regression appears.

### Branch and production boundaries

- PR #65 was merged into `development` only.
- Post-merge `development` head: `18393fbd0061f54ee24c88ba7120bddd3dd7f5e8`.
- `main` remained unchanged at `75f3eee9cd17a3e5ae7248d310ec931e5e35daf0`.
- No production merge or deployment was performed. This record does not claim owner iPhone validation of the PR.

**Status:** Completed / investigated; merged to development. Awaiting any separate owner decision to release to production.
