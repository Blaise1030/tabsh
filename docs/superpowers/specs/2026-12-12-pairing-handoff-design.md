# Stop handing the token to loopback requests

- Status: draft (revised 2026-12-12 after plan review; approval of the first version is withdrawn)
- Tracker: none yet
- Areas: `src/web/pages.rs`, `src/web/guard.rs` (comments only), `src/main.rs` (warning text), `web/src/app/main.ts`, `web/src/app/daemon/parse.ts` and `config.ts`, `web/src/app/ui/gate.tsx`, `web/src/pages/docs.astro`, `docs/architecture.md`, the embedded app build (`src/app.html`, `src/app-assets/`)
- Cost: $unknown · model session · review session · generated 2026-12-12

## Problem

`GET /` and `GET /open` redirect to `…#token=<main token>` for any request whose TCP peer is loopback, with no Origin and no token (`src/web/pages.rs:74-98`; `is_loopback`, `src/remote/mod.rs:279`). The guard admits those routes the same way (`src/web/guard.rs:144`).

A local reverse proxy or tunnel makes every remote visitor look like `127.0.0.1`. If it forwards a Host that passes the Host check (default nginx `proxy_pass http://127.0.0.1:PORT`, ngrok or cloudflared with a Host rewrite, `tailscale serve --http`), an unauthenticated visitor gets the token, and the token opens shells. No code reads `Forwarded` or `X-Forwarded-*`, so the daemon cannot tell. `docs/architecture.md:281` and `src/main.rs:195-210` tell users to "prefer … a trusted tunnel", which is that setup. Found by the 2026-12-12 security audit of `main` (21217e83). Built-in Tailscale sharing is not affected: its peers are non-loopback and need a token.

The handoff is also not needed for the main flow. The daemon opens the browser itself at `{app}#token=…` (`src/main.rs:145-158`) and prints the same link, and the app page already has a pair form that takes a pasted link or token (`web/src/app/ui/gate.tsx`). The only consumer of the handoff is the Safari path. WebKit blocks the hosted page from reaching the daemon, so `web/src/app/main.ts:63-65` redirects a page the daemon just opened (it holds the token) to `LOCAL_APP` (`config.ts:15`, `/open`), and the Safari gate links there too. `/open` is what re-attaches the token on the daemon's own origin, which has separate storage. Without it, a Mac whose default browser is Safari lands unpaired after every start.

## Flows

### F1: The daemon never gives a token to an unauthenticated request
`anyone requests / or /open → is redirected with no token, whatever the peer address, Host or proxy in front`

Acceptance criteria:
- F1.1: Given a loopback peer with no Origin and no token, when it requests `/`, then the redirect Location contains no `token`.
- F1.2: Given the same request to `/open`, then the redirect Location contains no `token`.
- F1.3: Given a mapped loopback peer (`::ffff:127.0.0.1`) or a non-loopback peer, when it requests `/` or `/open`, then the Location contains no `token`.
- F1.4: Given sharing is on and a non-loopback peer, when it requests `/` or `/open`, then the existing behaviour (page without a token) is unchanged.

### F2: The browser the daemon opens is still paired
`user starts tabsh → the browser opens and is paired`

Acceptance criteria:
- F2.1: Given the daemon starts, when it opens the browser, then the URL is `{app}#token=…` or `/app/#token=…` as today (the token rides in the fragment, which is never sent).
- F2.2: Given the startup output, when printed, then it still shows the pairing links (the terminal is a local channel).
- F2.3: Given WebKit opened the hosted page with `#token=…` from the daemon, when the page redirects to the daemon's own copy, then the target is `/app/#token=<that token>` (never `/open`), and the browser is paired there.

### F3: Safari and iOS reach the daemon's page, paired if the hosted page holds a token
`Safari user follows the gate's link → lands on the daemon's own page paired if the hosted page already stored a token, otherwise sees the pair form and pastes the printed link`

Acceptance criteria:
- F3.1: Given the Safari gate, when the user follows its link, then they reach `/app/` on the daemon's origin, with `#token=<stored token>` in the fragment only if the hosted page has one stored, and never through `/open`.
- F3.2: Given an unpaired browser on that page, when it loads, then the pair form is shown (existing gate in `pair` mode, whose text already says to open or paste the printed link).
- F3.3: Given a pasted pairing link, bare token, or `#token=` fragment, when submitted, then the browser is paired (existing behaviour, unchanged).

### F4: The warnings no longer recommend a tunnel
`user reads a bind warning or the architecture doc → is told to use Tailscale sharing, and that a proxy or tunnel on this machine is not a supported way to expose tabsh`

Acceptance criteria:
- F4.1: Given `HOST` is a non-loopback name or address, when the daemon starts, then the warning says "prefer Tailscale sharing" and does not mention a tunnel.
- F4.2: Given `HOST` is unspecified and `TABSH_ALLOW_INSECURE_BIND` is unset, when the daemon starts, then the refusal message names Tailscale sharing and does not recommend a tunnel.
- F4.3: Given `docs/architecture.md`, when read, then the Guard and Token invariants no longer say `/` and `/open` hand the token to loopback browsers, and the Bind invariant drops "or a trusted tunnel".

### F5: Paired browsers and devices are unaffected
`user with a stored token or a paired phone → sees no change`

Acceptance criteria:
- F5.1: Given a browser holding a stored token, when it loads the app and calls the API, then it works with no new step.
- F5.2: Given a device paired through Tailscale sharing, when it connects, then device tokens behave as before.

## Approach

Delete the loopback branch in `open_app` and `open_local_app`: both always redirect without a token. Non-WebKit browsers are unaffected, because the daemon-opened browser and the printed links already carry the token in a fragment. For WebKit, the page that already holds the token passes it on itself: a pure `localAppUrl` builds `/app/#token=…`, used by the `main.ts` redirect and the gate link. The fragment is never sent, and the token goes only to the user's own daemon origin from a page that already holds it. `/open` stays routed, redirecting to `/app/`, so old bookmarks and hosted-page links keep landing on the pair form. Update the warnings, the architecture invariants, the guard and `pages.rs` comments, and the site docs.

```rust
// src/web/pages.rs (CHANGED): no ConnectInfo, no is_loopback
pub(crate) async fn open_app(State(st): State<AppState>) -> Response; // → app_url, no fragment
pub(crate) async fn open_local_app() -> Redirect;                     // → "/app/"
```

```ts
// web/src/app/daemon/parse.ts (NEW, pure so `node --test` can load it)
export function localAppUrl(daemon: string, token: string | null): string; // `${host}/app/` + (token ? `#token=${token}` : '')
```

Rejected:
- **One-time pairing code with `tabsh open`:** adds an in-memory store, a mint endpoint and a CLI command, and the code can't reach the Safari path either (the hosted page can't mint one without a token). Revisit as its own spec if one-step re-pairing is wanted.
- **Terminal y/N confirmation:** needs an interactive terminal.
- **Header checks (`Forwarded`, `X-Forwarded-*`, tighter Host):** default nginx sends neither, so it still leaks.

Tests that assert the old behaviour (`src/web/pages.rs`): `only_this_machine_is_handed_the_token` and `hosted_pairing_hands_the_token_only_to_loopback` change to assert no token for every peer. `src/web/guard.rs`: no test asserts the handoff; its comments at lines 134 and 140 change. No e2e spec opens `/` or `/open` (they load `/app/#token=…`); one e2e test is added for F3. `docs/architecture.md` Guard, Token and Bind invariants change as F4.3 says.

Security: `security-review` runs on this change (touches `src/web/` and the token; `docs/conventions/ai-sdlc.md`). The threat model is unchanged: local processes running as the user can read the token file.

## Out of scope

- Detecting proxies or forwarded headers.
- One-time codes, `tabsh open`, or any new pairing mechanism.
- Changing Tailscale sharing, device tokens or token-file handling.

## Open questions

- **Safari/iOS with no token stored on the hosted site** (first visit, or cleared storage) pastes the printed link instead of one click. A Safari tab the daemon opens, and a gate click after one, stay one step. No design that fixes the proxy hole removes the first-visit step. ➡️ Accept it.

## Release notes

tabsh no longer hands its access token to any request from the local machine, which closed a way for anyone behind a local proxy or tunnel to get shell access. The browser tabsh opens is paired as before. On Safari and iOS, the first time you open the site without the daemon's link, paste the link tabsh prints in the terminal. Use Tailscale sharing, not a proxy or tunnel, to reach tabsh from other devices.
