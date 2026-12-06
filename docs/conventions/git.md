# Commits and pull requests

- **Commits:** [Conventional Commits](https://www.conventionalcommits.org), as in [CONTRIBUTING.md](../../CONTRIBUTING.md#commits-and-releases). `feat`, `fix` and `perf` reach the changelog; `chore`, `ci`, `docs`, `refactor` and `test` don't. `!` marks a breaking change. Use a scope where one fits: `feat(board): …`, `fix(web): …`.
- **PR title:** the same format as a commit subject.
- **PR body:** the [PR template](../../.github/pull_request_template.md): `## What`, then `## Verification` (the commands run and their result), then `Closes #<issue>` for the tracker item. When the PR targets a branch other than `main`, close the issue by hand once it merges; the keyword doesn't fire.
- **Review:** no reviewers are requested (one maintainer). Open the PR as a draft and mark it ready for review when its checks are green.
- Commit `src/app.html` and `src/app-assets/` with any web change that alters the app (see [verification.md](verification.md)).
