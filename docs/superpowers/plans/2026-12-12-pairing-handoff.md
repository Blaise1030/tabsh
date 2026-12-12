# Stop handing the token to loopback requests: slice plan

- Status: draft (revised after review; spec revised too, so both need approval)
- Spec: docs/superpowers/specs/2026-12-12-pairing-handoff-design.md
- Parent: none yet
- Cost: $unknown · model session · review session · generated 2026-12-12

One slice. The spec's flows share one change (delete the loopback branch, fix what points at it), and none can ship alone: F3 and F4 only make sense once F1 lands.

## Slice 1: Pair without a token handoff

- Tracker: none yet
- Depends on: none
- Flow: a visitor requests `/` or `/open` → is redirected with no token; a Safari user (daemon-opened tab or gate click) lands on `/app/` paired if the hosted page holds a token, else sees the pair form and pastes the printed link
- Acceptance criteria:
  - F1.1: Given a loopback peer with no Origin and no token, when it requests `/`, then the redirect Location contains no `token`.
  - F1.2: Given the same request to `/open`, then the redirect Location contains no `token`.
  - F1.3: Given a mapped loopback peer (`::ffff:127.0.0.1`) or a non-loopback peer, when it requests `/` or `/open`, then the Location contains no `token`.
  - F1.4: Given sharing is on and a non-loopback peer, when it requests `/` or `/open`, then the existing behaviour (page without a token) is unchanged.
  - F2.1: Given the daemon starts, when it opens the browser, then the URL is `{app}#token=…` or `/app/#token=…` as today.
  - F2.2: Given the startup output, when printed, then it still shows the pairing links.
  - F2.3: Given WebKit opened the hosted page with `#token=…` from the daemon, when the page redirects to the daemon's own copy, then the target is `/app/#token=<that token>` (never `/open`), and the browser is paired there.
  - F3.1: Given the Safari gate, when the user follows its link, then they reach `/app/` on the daemon's origin, with `#token=<stored token>` in the fragment only if the hosted page has one stored, and never through `/open`.
  - F3.2: Given an unpaired browser on that page, when it loads, then the pair form is shown (existing gate in `pair` mode, whose text already says to open or paste the printed link).
  - F3.3: Given a pasted pairing link, bare token, or `#token=` fragment, when submitted, then the browser is paired.
  - F4.1: Given `HOST` is a non-loopback name or address, when the daemon starts, then the warning says "prefer Tailscale sharing" and does not mention a tunnel.
  - F4.2: Given `HOST` is unspecified and `TABSH_ALLOW_INSECURE_BIND` is unset, when the daemon starts, then the refusal message names Tailscale sharing and does not recommend a tunnel.
  - F4.3: Given `docs/architecture.md`, when read, then the Guard and Token invariants no longer say `/` and `/open` hand the token to loopback browsers, and the Bind invariant drops "or a trusted tunnel".
  - F5.1: Given a browser holding a stored token, when it loads the app and calls the API, then it works with no new step.
  - F5.2: Given a device paired through Tailscale sharing, when it connects, then device tokens behave as before.
- End-to-end test: `web/e2e/pairing.spec.ts`, against a real daemon (`npm run build:dev` and `cargo build` first, per `docs/conventions/verification.md`): (1) `request.get('/', { maxRedirects: 0 })` and `/open` from loopback return a Location with no `token`; (2) a fresh browser context opens `/app/`, sees the pair form, pastes `…/app/#token=<token>` and reaches the board; (3) pasting a wrong token leaves the pair form showing. WebKit's `MIXED_BLOCKED` path can't run in the Chromium harness, so F2.3 and F3.1 are proven by the pure `localAppUrl` tests below and checked in review against the `main.ts` and `gate.tsx` wiring.
- Unit tests:
  - F1.1–F1.4: `src/web/pages.rs`, replacing `only_this_machine_is_handed_the_token` and `hosted_pairing_hands_the_token_only_to_loopback`.
  - F2.1, F2.2: `src/main.rs`, after extracting a `startup_urls(...)` function that returns the open URL and the printed lines.
  - F2.3, F3.1: `web/src/app/daemon/parse.test.ts`, on the new pure `localAppUrl(daemon, token)` (with a token, without one, and the `127.0.0.1`/`localhost` → `tabsh.localhost` rewrite).
  - F3.2, F3.3: the e2e test, plus the existing `parse.ts` tests for F3.3.
  - F4.1, F4.2: `src/main.rs`, beside the `bind_policy` tests.
  - F4.3: a Rust test that `include_str!`s `docs/architecture.md` and asserts it no longer contains the handoff sentence or "trusted tunnel".
  - F5.1: the existing e2e specs, run as a regression (`npm run test:e2e`; the known-flaky table in `verification.md` applies). F5.2: the existing device-token tests in `src/web/guard.rs`.
- Touches: `src/web/pages.rs` (including the `open_app` doc and threat-model comment), `src/web/guard.rs` (comments at about lines 39, 128, 134, 140), `src/main.rs` (warnings, `startup_urls`), `web/src/app/main.ts`, `web/src/app/daemon/parse.ts` and `config.ts`, `web/src/app/ui/gate.tsx` (the link), `web/src/pages/docs.astro` (pairing and sharing text, if it mentions the handoff or tunnels), `docs/architecture.md` (Guard, Token, Bind invariants), `web/e2e/pairing.spec.ts`, and the rebuilt `src/app.html` and `src/app-assets/` (`npm run build`, committed with the change)
- Builds: `open_app` and `open_local_app` without `ConnectInfo` or `is_loopback`; `startup_urls`; `localAppUrl`. `/open` stays routed and redirects to `/app/`. Remove `loopback_peer()` in `src/test_support.rs` if nothing else uses it. Add `parse.ts` to the pure-module list in `docs/architecture.md` if it is not there.
- Owner: maintainer  ·  Shared seams: none
- Not in this slice: one-time codes, `tabsh open`, proxy detection
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green and the PR's Verification section names the specs run, the embedded app is rebuilt and committed, `security-review` is clean, and the PR links this item

### Criteria coverage

F1.1, F1.2, F1.3, F1.4, F2.1, F2.2, F2.3, F3.1, F3.2, F3.3, F4.1, F4.2, F4.3, F5.1, F5.2: all slice 1. No criterion is unassigned or duplicated.

## Deployment

Merge only: merging updates the release PR, and the release workflow ships it (`docs/conventions/ai-sdlc.md` § Deployment). No migrations, config or flags.
