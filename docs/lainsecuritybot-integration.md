# LainSecurityBot integration

Wired's development branch contains a read-only security workflow inspired by the
hardening practices in
https://github.com/77kv54nnyd-boop/LainSecurityBot.

## What runs

The `.github/workflows/lainsecuritybot-security.yml` workflow runs only for
pull requests targeting `development` and pushes to `development`. It:

- scans the complete Git history with Gitleaks for accidentally committed secrets;
- verifies that external GitHub Actions in workflow files are pinned to full
  commit SHAs;
- tests that action-pin policy checker;
- runs Wired's existing pinned Unicode-data validation and invisible-Unicode
  guard.

Gitleaks is installed at the fixed version `v8.24.2`. Its output is configured
to redact detected secret values.

## Permission and production boundaries

- The workflow has only `contents: read` permission.
- Checkout does not persist Git credentials.
- No repository secrets or personal access tokens are used.
- It does not create comments, labels, branches, commits, releases, or deployments.
- It does not run on pushes to `main` and cannot change production.
- Findings fail the workflow so they can be reviewed before a change is merged.

## Integration limitation

LainSecurityBot currently provides repository-specific workflows rather than a
published reusable workflow, GitHub Action, or hosted scanning API. Its existing
dependency-verification workflow assumes the bot repository's own
`javascript/` and `ruby/` directories, so it cannot safely be called unchanged
from Wired. This Wired-side adapter applies compatible security controls without
granting the bot access to Wired.

GitHub's repository-level Dependabot and Secret Protection settings remain
separate controls. This workflow does not enable or replace those settings.

## Implementation and validation

The read-only workflow and its action-pin checker are maintained directly on
`development`. PR #122 bootstrapped the workflow, and PR #123 corrected its
YAML, action-pin checker, and Gitleaks installation. The workflow and
`safari-indexeddb` both completed successfully on development merge commit
`b0c16c260ec3c3018a7e85f5ac5f786145e9ced9`.

This pull request is documentation-only. It deliberately does not duplicate
the workflow, checker, or tests already maintained on `development`.
