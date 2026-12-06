# Branching

- **Names:** `<type>/<slug>`, where `<type>` is the Conventional Commits type of the work (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `perf`, `ci`) and `<slug>` is a few kebab-case words, e.g. `feat/board-views`, `fix/explorer-path-tree`.
- **Base:** `main`. **PR target:** `main`.
- **Building on unmerged work:** a slice whose dependency's PR is still open branches from that dependency's branch and opens its PR against it. Once the dependency merges, rebase the slice onto `main` and retarget its PR to `main`.
- `release/next` belongs to the release workflow; never branch from it or push to it.
- Work in a worktree and remove it once its branch is pushed or merged.
