# Contributing

Small, focused changes are easiest to review. If you're planning something
larger than a bug fix, open an issue first so we can agree on the shape.

## Setup

```sh
(cd web && npm install && npm run build)
cargo build
TABSH_DB=target/dev/state.db TABSH_ORIGINS= cargo run -- 7682
```

That runs beside your everyday tabsh on 7681, with its own port, sessions and
token. Open `http://tabsh.localhost:7682`.

`npm run build` in `web/` writes the daemon's embedded copy of the app
(`src/app.html`, `src/factory.html`, `src/app-assets/`); the next `cargo build`
embeds it. Git ignores those files and the release workflow builds them, so
don't commit them. Without them the daemon serves a placeholder page at `/app/`.

## Tests

```sh
cargo nextest run   # or cargo test; install with cargo install cargo-nextest --locked
cd web && npm test && npm run check && npm run lint
```

The browser end-to-end suite spins a real daemon and runs in Chromium, one
worker at a time:

```sh
cd web && npm run test:e2e
```

If you change the board, the chat panel or the install path, add a test at the
level where the behaviour lives. Screenshot-only changes don't need one.

## Commits and releases

Messages follow [Conventional Commits](https://www.conventionalcommits.org):

- `feat: …`, `fix: …`, `perf: …` appear in the changelog.
- `chore`, `ci`, `docs`, `refactor`, `test` do not.
- `!` marks a breaking change (`feat!: …`).

Releases are automatic. A push to `main` updates the release PR; merging it
builds the binaries, publishes the GitHub release, updates the Homebrew tap and
deploys the site. Don't tag or edit the release by hand.

### Release docs and announcements

Before the release PR merges, check what the release changes for users and what
needs to be written about it. Merging the release PR deploys the site, so any
page changes must be on `main` first.

1. List the user-visible changes since the last release. Start from the new
   section in the release PR's `CHANGELOG.md`, then check the PRs merged since
   the last tag (`git log $(git describe --tags --abbrev=0 --match 'v*')..origin/main --merges`)
   for user-visible changes the changelog leaves out, such as `docs:` PRs.
   Write each as "You can now …" or "… no longer …". Refactors, dependency
   bumps, CI and test changes are not on the list.
2. Sort each change by size:
   - **Major:** a new capability or a changed workflow. Needs docs, the landing
     page if it changes what tabsh is, and an announcement.
   - **Medium:** a notable improvement. Needs docs if behaviour changed. Propose
     an announcement if it's worth one; the maintainer decides.
   - **Minor:** fixes and polish. The changelog is enough.
3. Check each page against the list. For each one that needs changing, describe
   the edit and why:
   - `web/src/pages/docs.astro`: commands, flags, settings or behaviour that
     changed.
   - `web/src/pages/index.astro`: the landing page, only when a major change
     alters what tabsh does or how it's pitched.
   - `web/src/pages/press.astro` and `README.md`: facts or copy that are now
     wrong. Press screenshots are 1270 × 760 dark PNGs in `web/public/press/`;
     if one is out of date, retake it at that size rather than reusing a PR
     screenshot.
4. Draft an announcement for each major change, and for each medium change
   proposed in step 2. The site has no blog, so the draft is text the
   maintainer publishes elsewhere.
5. Show the list, the planned page edits and the drafts to the maintainer 🧑.
   Only after they approve, make the page edits in one PR and merge it before
   the release PR. Nothing is published by an agent.

The changelog page renders `CHANGELOG.md`, which the release PR writes; don't
edit it. Everything here, announcements and the landing page included, keeps
the dry tone (see Style): say what the change does, use numbers only from the
change itself, and use demos from the merged PRs.

## Style

- Rust: `cargo fmt` and `cargo clippy` before pushing.
- Web: Biome formats and lints (`npm run format`, `npm run lint`).
- Comments explain why, not what. Keep the dry tone; no marketing in code or
  docs.
- Don't add telemetry or a network call that isn't necessary for the feature.
  "Nothing leaves localhost" is a product promise, not a slogan.

## Reporting bugs and security

Use the issue templates for bugs and launch feedback. For vulnerabilities, see
[SECURITY.md](SECURITY.md); please don't open a public issue.
