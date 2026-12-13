# Commits and pull requests

- **Commits:** [Conventional Commits](https://www.conventionalcommits.org), as in [CONTRIBUTING.md](../../CONTRIBUTING.md#commits-and-releases). `feat`, `fix` and `perf` reach the changelog; `chore`, `ci`, `docs`, `refactor` and `test` don't. `!` marks a breaking change. Use a scope where one fits: `feat(board): …`, `fix(web): …`.
- **PR title:** the same format as a commit subject.
- **PR body:** the [PR template](../../.github/pull_request_template.md): `## What`, then `## Verification` (the commands run and their result), then `Closes #<issue>` for the tracker item. When the PR targets a branch other than `main`, close the issue by hand once it merges; the keyword doesn't fire.
- **What a UI change looks like, in the PR itself:** a reviewer must see the change without checking out the branch or opening a file.
  - **Demo:** besides the `.webm` in `docs/superpowers/demos/`, commit a GIF of it at the same path with a `.gif` extension (`ffmpeg … -vf "fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse"`, under 10 MB). Embed it in the PR body under `## Demo` by its raw URL at the PR's head commit: `![demo](https://github.com/Blaise1030/tabsh/raw/<sha>/docs/superpowers/demos/<file>.gif)`. Update the `<sha>` after the last push so the image matches what merges.
  - **Before and after:** when a change alters how something looks (layout, colour, spacing, type, a restyled component), add screenshots of each changed surface before (on `main`) and after (on the branch), in one dark and one light terminal theme. Save them as `docs/superpowers/demos/YYYY-MM-DD-<slug>-<surface>-<before|after>-<dark|light>.png` and embed them in the PR body under `## Looks`, as a table with before and after side by side.
  - A path written as text doesn't count: GitHub doesn't play it inline.
- **Review:** no reviewers are requested (one maintainer). Open the PR as a draft and mark it ready for review when its checks are green.
- Never commit the built app (`src/app.html`, `src/factory.html`, `src/app-assets/`): it is ignored, and the release workflow builds it (see [verification.md](verification.md)).
