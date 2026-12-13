# Review

A review of a PR checks:

1. **Correctness:** the `code-review` skill on the diff; every finding fixed or answered.
2. **Boundaries:** the module layout and one-way dependencies in [docs/architecture.md](docs/architecture.md) hold; new code sits where that doc says.
3. **Security invariants:** the invariants in [docs/architecture.md](docs/architecture.md) are unchanged or strengthened. Changes to `src/web/`, auth or the token, the CSP, file access or process spawning also get the `security-review` skill ([SECURITY.md](SECURITY.md)).
4. **Checks:** CI is the gate for the set in [docs/conventions/verification.md](docs/conventions/verification.md); it must be green before merge. That includes e2e: PR CI runs the specs the changed paths map to (`.github/scripts/select-e2e.mjs`; unmapped paths run the full suite; `@timing` specs run only at release), and the release workflow runs the full suite again before publishing. Locally, run `npm run test:e2e:affected` (the same selection) or the specs you changed, and state which ones and their result in the PR's Verification section. After a review fix, rerun locally only the specs the fix touches and let CI cover the rest. Locally, run only what the diff touches, and don't build Rust to review a change that doesn't touch it:
   - Web only (`web/`, docs, config): the web checks (`npm run check`, `npm run lint`, `npm test`), plus the e2e specs the diff touches. Skip `cargo` entirely except the daemon build the e2e run needs.
   - Rust (`src/`, `Cargo.toml`, `Cargo.lock`): `cargo fmt --check` and `cargo check`. Leave clippy and the full test suite to CI unless a failure needs reproducing (`node .github/scripts/rust-affected.mjs` runs the tests of the modules the diff touches); run the e2e specs the diff touches locally.
   - Docs only: no local checks.
5. **Destructive operations:** code that deletes or overwrites user data (`git branch -D`, removing a worktree, deleting files or rows) also gets the `security-review` skill, and needs a test where the target is the wrong object (another branch, a switched worktree, a path outside the managed folder) and nothing is lost. #246 shipped because no review asked "is this the right thing to delete?"
