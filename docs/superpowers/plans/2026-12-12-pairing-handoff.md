# Stop handing the token to loopback requests: slice plan

- Status: draft
- Spec: docs/superpowers/specs/2026-12-12-pairing-handoff-design.md
- Parent: none yet
- Cost: $unknown · model session · review session · generated 2026-12-12

One slice. The spec's flows share one change (delete the loopback branch, fix what points at it), and none can ship alone: F3 and F4 only make sense once F1 lands.

## Slice 1: Pair without a token handoff

- Tracker: none yet
- Depends on: none
- Flow: a visitor requests `/` or `/open` → is redirected with no token; a Safari user is sent to `/app/`, sees the pair form and pastes the printed link → is paired
- Acceptance criteria:
  - F1.1: Given a loopback peer with no Origin and no token, when it requests `/`, then the redirect Location contains no `token`.
  - F1.2: Given the same request to `/open`, then the redirect Location contains no `token`.
  - F1.3: Given a mapped loopback peer (`::ffff:127.0.0.1`) or a non-loopback peer, when it requests `/` or `/open`, then the Location contains no `token`.
  - F1.4: Given sharing is on and a non-loopback peer, when it requests `/` or `/open`, then the existing behaviour (page without a token) is unchanged.
  - F2.1: Given the daemon starts, when it opens the browser, then the URL is `{app}#token=…` or `/app/#token=…` as today.
  - F2.2: Given the startup output, when printed, then it still shows the pairing links.
  - F3.1: Given the Safari gate, when the user follows its link, then they reach the daemon's own copy of the page (`/app/`) with no token in the URL.
  - F3.2: Given an unpaired browser on that page, when it loads, then the pair form is shown with text saying to paste the link `tabsh` printed in the terminal.
  - F3.3: Given a pasted pairing link, bare token, or `#token=` fragment, when submitted, then the browser is paired.
  - F4.1: Given `HOST` is a non-loopback name or address, when the daemon starts, then the warning says "prefer Tailscale sharing" and does not mention a tunnel.
  - F4.2: Given `HOST` is unspecified and `TABSH_ALLOW_INSECURE_BIND` is unset, when the daemon starts, then the refusal message names Tailscale sharing and does not recommend a tunnel.
  - F4.3: Given `docs/architecture.md`, when read, then the Guard and Token invariants no longer say `/` and `/open` hand the token to loopback browsers, and the Bind invariant drops "or a trusted tunnel".
  - F5.1: Given a browser holding a stored token, when it loads the app and calls the API, then it works with no new step.
  - F5.2: Given a device paired through Tailscale sharing, when it connects, then device tokens behave as before.
- End-to-end test: `web/e2e/pairing.spec.ts`: against a real daemon, (1) `request.get('/', { maxRedirects: 0 })` and `/open` from loopback return a Location with no `token`; (2) a fresh browser context opens `/app/`, sees the pair form with the paste-the-printed-link text, pastes `…/app/#token=<token>` and reaches the board.
- Unit tests: F1.1–F1.4 in `src/web/pages.rs` (replace `only_this_machine_is_handed_the_token` and `hosted_pairing_hands_the_token_only_to_loopback`); F2.1 and F2.2 in `src/main.rs`, asserting the startup URL and printed lines (the builder extracts them into a function if none is testable); F3.1 in a pure test of the `LOCAL_APP` target beside `web/src/app/daemon/config`; F3.2 and F3.3 in the e2e test plus the existing `parse.ts` test for F3.3; F4.1 and F4.2 in `src/main.rs` beside the `bind_policy` tests; F4.3 by a grep assertion in the PR's check output on `docs/architecture.md`; F5.1 by every existing e2e spec (they pair with `/app/#token=`); F5.2 by the existing device-token tests in `src/web/guard.rs`.
- Touches: `src/web/pages.rs`, `src/web/guard.rs` (comments), `src/main.rs`, `web/src/app/daemon/config.ts`, `web/src/app/ui/gate.tsx`, `docs/architecture.md`, `web/e2e/pairing.spec.ts`
- Builds: `open_app` and `open_local_app` without `ConnectInfo` or `is_loopback`
- Owner: maintainer  ·  Shared seams: none
- Not in this slice: one-time codes, `tabsh open`, proxy detection
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, `security-review` is clean, and the PR links this item

### Criteria coverage

F1.1, F1.2, F1.3, F1.4, F2.1, F2.2, F3.1, F3.2, F3.3, F4.1, F4.2, F4.3, F5.1, F5.2: all slice 1. No criterion is unassigned or duplicated.

## Deployment

Merge only: merging updates the release PR, and the release workflow ships it (`docs/conventions/ai-sdlc.md` § Deployment). No migrations, config or flags.
