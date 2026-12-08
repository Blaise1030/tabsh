# Review

A review of a PR checks:

1. **Correctness:** the `code-review` skill on the diff; every finding fixed or answered.
2. **Boundaries:** the module layout and one-way dependencies in [docs/architecture.md](docs/architecture.md) hold; new code sits where that doc says.
3. **Security invariants:** the invariants in [docs/architecture.md](docs/architecture.md) are unchanged or strengthened. Changes to `src/web/`, auth or the token, the CSP, file access or process spawning also get the `security-review` skill ([SECURITY.md](SECURITY.md)).
4. **Checks:** CI is the gate for the set in [docs/conventions/verification.md](docs/conventions/verification.md); it must be green before merge. E2E is the exception: CI does not run it on PRs, so it is run locally before pushing (the code minions run it distributed locally) and again in full by the release workflow before publishing. A PR that touches app or daemon behaviour must state in its Verification section which e2e specs were run locally and their result; a reviewer treats a missing statement as not run. Locally, run only what the diff touches, and don't build Rust to review a change that doesn't touch it:
   - Web only (`web/`, docs, config): the web checks (`npm run check`, `npm run lint`, `npm test`), plus the e2e specs the diff touches. Skip `cargo` entirely except the daemon build the e2e run needs.
   - Rust (`src/`, `Cargo.toml`, `Cargo.lock`): `cargo fmt --check` and `cargo check`. Leave clippy and `cargo test` to CI unless a failure needs reproducing; run the e2e specs the diff touches locally.
   - Docs only: no local checks.
5. **Destructive operations:** code that deletes or overwrites user data (`git branch -D`, removing a worktree, deleting files or rows) also gets the `security-review` skill, and needs a test where the target is the wrong object (another branch, a switched worktree, a path outside the managed folder) and nothing is lost. #246 shipped because no review asked "is this the right thing to delete?"
