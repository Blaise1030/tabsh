# e2e

Playwright specs that drive the real app against a real daemon, in a real
(chromium) browser. The smoke spec proves the whole loop — page → daemon →
PTY → page — before any feature work builds on it.

## Running

```sh
cargo build --locked                 # at the repo root: builds target/debug/tabsh
cd web
npx playwright install chromium      # once per machine
npm run test:e2e                     # or: TABSH_BIN=/path/to/tabsh npm run test:e2e
```

`TABSH_BIN` says which daemon binary to start; it defaults to
`../target/debug/tabsh` relative to `web/`. CI builds it with
`cargo build --locked` and sets `TABSH_BIN` the same way.

### One run at a time per machine

A run first takes a machine-wide lock (`/tmp/tabsh-e2e.lock`, see
`scripts/e2e-lock.ts`), so parallel sessions don't run the suite together and
overload the machine into timing failures. A second run prints
`e2e lock: waiting for another e2e run on this machine (pid …)` and starts when
the first finishes. A lock left by a killed run, or held for over 3 hours, is
taken over. `TABSH_E2E_LOCK=off` skips the lock; `TABSH_E2E_LOCK=<path>` moves it.

Two things to know: Playwright's UI mode (and the VS Code extension) holds
the lock until you close it, so close it or set `TABSH_E2E_LOCK=off` there.
And a second run waiting in the **same** `web/` folder has already cleared
`test-results/`, so the running one loses its traces; wait for it instead.

## When it runs

PR CI runs the specs the changed paths map to
(`.github/scripts/select-e2e.mjs`), except `@timing` specs, which run at
release. Only features little else imports have a rule (factory, palette,
panel, welcome, the daemon's file routes, upload); a rule also runs
the specs of the features that import it. A change to board, chat, sessions,
git, remote, explorer, files, voice, sound, shared code, this harness or config runs
the full suite; a changed spec runs itself; docs run only smoke. A test checks
the rules against the real import graph, so an import that crosses features
fails it until the rules catch up.

Locally, `npm run test:e2e:affected` runs the same selection for your branch
against `origin/main`, uncommitted files included (the rebuilt embedded app
is ignored). When the change maps to the full suite it runs only the specs
you changed, plus smoke, and leaves the rest to CI; `-- --all` runs
everything. Other arguments go to Playwright
(`npm run test:e2e:affected -- --workers=1`). The
release workflow runs the full suite before publishing, and publishing waits
on it, so a failure stops the release. Because e2e uses the daemon's embedded
app, which is not committed, run `npm run build:dev` and `cargo build` first.

A spec that measures main-thread time is tagged `@timing`
(`chat-long-thread.spec.ts`). CI runs those in their own job, apart from the four sharded runs, with
`--workers=1`, since a second worker on the same CPU skews the figures. They
need the development build's flush counter and skip on a production build.

## The daemon fixture

`daemon.ts` (`startDaemon()`) gives every worker its own daemon:

1. a **temp state dir** (`TABSH_DB` under `mkdtemp`), so specs never see each
   other's tabs or settings — the state dir starts empty, which the app
   answers by opening a first terminal on its own (`main.ts`);
2. a **free port**, taken by binding to `127.0.0.1:0` and passing the port as
   the daemon's argv;
3. `TABSH_NO_BROWSER=1`, because the browser here is playwright's to open;
4. `TABSH_TEST_ACP=1` and a `fake-agent` directory at the front of `PATH`
   (`e2e/fake-agent.py`). A UI card stores `fake-agent` as its ACP command
   instead of the provider's real one;
5. it **waits for the daemon's own `tabsh listening on …` line** on stdout,
   not for a ping: that line means the port is bound, the database is open
   and the token file exists;
6. it reads the **pairing token from `<state dir>/token`** (beside the
   database, exactly where the daemon puts it).

`startDaemon({ env })` merges extra environment variables over the daemon's.
The shared worker fixture passes `TABSH_TEST_ACP` and a `PATH` that finds
`fake-agent`. `remote.spec.ts` starts its own daemon
with `TABSH_REMOTE_ADDRESS: '::1'`, so the sharing listener binds `[::1]:<port>`
beside `127.0.0.1:<port>`; since `::1` is loopback, the guard's remote-peer
rules don't apply there (unit tests cover them). It skips when the machine has
no IPv6 loopback.

`cleanup()` SIGTERMs the daemon (its own flush-and-exit path) and deletes the
temp dir; the worker-scoped fixture in `fixture.ts` calls it after the last
test in the worker.

## The auth fixture

The token rides in the URL fragment, exactly as in the link the daemon
prints, and the page clears it before talking to the API:

```ts
await openApp(page, daemon); // goto http://127.0.0.1:<port>/app/#token=<token>
```

`openApp` waits for the tab strip and for the app's auto-opened first
terminal, so tests start from a settled page.

## Helpers

`fixture.ts` exports `test` (with the `daemon` fixture), `expect`, and:

- `newTab(page)` — clicks `.tabbar [data-new-session]` and waits for one more
  tab (the empty state has a second new-terminal button; scope to the tabbar);
- `typeInTerminal(page, text)` — clicks `.term.active` and `keyboard.type`s;
- `cdInTerminal(page, dir, mark)` — `cd`s the active tab's shell and waits
  until it has, by having the command rename the tab to `mark` (so `mark` must
  differ from the tab's current name).

Two more fixtures give a spec a directory on disk, deleted afterwards:

- `project` — a git repo for the file explorer: `README.md`, `src/main.rs`,
  an ignored `target/`, an empty `docs/`, `.env.example`, and a file named
  `<img src=x onerror=alert(1)>.txt`;
- `crowd` — a directory outside any repo holding 20,001 files, one more than
  the explorer lists. `global-setup.ts` makes it once per run, before the
  workers start: making that many files mid-run delays the other worker's
  file events.

## Selector rules

- Use **element IDs and classes that exist in
  `web/src/pages/app/index.astro`**: `#tabs`, `.tab`, `.term.active`,
  `[data-new-session]`, `#palette`, `#gate`, … Do not invent selectors the
  page doesn't have; if a spec needs one, add it in the page first.
- **Never assert on canvas pixels.** xterm paints its screen to a canvas,
  which cannot be asserted. Drive output assertions through **DOM effects**:
  - a tab's name — `setName` writes the label: the OSC 0 title escape
    (`printf '\033]0;name\007'`) renames the tab, so assert
    `#tabs .tab[aria-selected="true"] span` text;
  - tab classes — `unread`/`entering`/`leaving` on `.tab`;
  - `document.title` and the favicon `href` (`#favicon`);
  - the bell — `bell.ts` updates the badge and `title`.
- **The file explorer's tree lives in a shadow root** (`file-tree-container`).
  Playwright's locators pierce open shadow roots, so select rows by role and
  accessible name, scoped to the sidebar:
  `page.locator('#explorer').getByRole('treeitem', { name: 'README.md', exact: true })`.
  Use `exact: true`, or `src` also matches `src2`.
- Typing: click the terminal first (the click focuses xterm's hidden
  textarea), then `page.keyboard.type(...)` — real key events through the
  page, the socket and the PTY. Prefer `expect(...).toPass()` around
  type-then-assert if a keystroke could land before the tab's socket opens.

## Conventions

- Specs import from `./fixture.ts`; only `daemon.ts` knows how to spawn the
  daemon, and only `fixture.ts` knows playwright.
- Two workers, one daemon per worker, chromium only. Spec files run in parallel; tests within a file run in order. Use `--workers=1` to rule out parallelism when a spec flakes.
- Each spec leaves the daemon's state dir throw-away: never rely on state
  from a previous spec.
