# Solid UI as the sole component kit

- Status: approved (2026-12-06)
- Tracker: #219
- Areas: `web/` (all of `web/src/app`, `web/src/styles`, `web/src/pages/app/` and `web/src/pages/demo/`, `web/e2e`, `web/package.json`), `web/public/_headers`, `src/web/pages.rs` (`APP_CSP`), `src/app.html` and `src/app-assets/` (rebuilt), `docs/architecture.md`

## Problem

The app's widgets come from three places at once: Basecoat (a CDN stylesheet
plus three CDN scripts that drive dropdowns, the command menu and dialogs from
outside Solid), 1,631 lines of hand-written `web/src/styles/app.css`, and
hand-built chat pieces (`web/src/app/chat/*.tsx`, about 1,400 lines). Each new
control means picking a source, matching its look by hand and wiring
Basecoat's scripts around Solid's lifecycle (the palette calls `refresh()`
after every list change; menus re-position by hand). Three styling systems are
the maintenance cost the owner wants gone.

**Solid UI** (solid-ui.com) is a copy-and-own kit in the style of shadcn/ui:
its CLI, `solidui-cli`, copies each component's source into the repo, which
then owns it. The components are styled with Tailwind v4 and get their
behaviour (focus, keyboard, ARIA) from **UI SDK** (`@ui-sdk/solid` on top of
`@ui-sdk/core`, by Vercel, ui-sdk.dev), a headless behaviour library. Solid UI
also ships **AI Elements**: chat components (Chat, Message, Prompt Input,
Tool, Reasoning, Confirmation, Model Selector, Queue, Plan and more). UI SDK
is not the Vercel **AI SDK** (`ai`, `useChat`), which this spec doesn't use.

The owner chose to do all three moves in this one spec: controls, the chat,
and `app.css`, so the app ends with one kit and one styling system rather
than a fourth source living beside the other three.

Solid UI 1.0 requires Solid 2 (`solid-js ^2`, `@solidjs/web ^2`), so the app
moves to Solid 2 as part of the first slice.

### Solid 2, for this spec

Solid 2 changes behaviour the app relies on. The ones that matter here:

- Native element handlers (`on:click`) are gone. The app uses them in about
  125 places to stop a child's click from also firing its parent's handler (a
  tab's close button inside the tab). F1.4 pins that this still holds.
- `createEffect` takes two functions (what it reads, then what it does);
  `batch` and `createComputed` are gone; setters apply on the next microtask.
- Reading a signal directly in a component body, or writing one inside an
  effect or a component body, is a dev-mode warning or error. F1.3 turns
  every dev warning into a test failure.

## Decisions (agreed with the owner in chat, 2026-12-06)

| Decision | Source |
|---|---|
| Solid UI is the only component kit; Basecoat (CSS and its three scripts) leaves | owner |
| `app.css` is rewritten in Tailwind v4; no hand-written component CSS remains | owner |
| Solid UI's defaults for look and behaviour (spacing, radius, motion) | owner |
| E2E specs may move from class selectors to role and name selectors | owner |
| Chat is rebuilt on Solid UI's AI Elements, in this spec | owner |
| No first-load budget; the size before and after is recorded in the last PR | owner; recording added in review |
| Solid 2 + `@astrojs/solid-js` 8 + Astro 7.4 | owner |
| `@ui-sdk/solid` and `@ui-sdk/core` pinned to an exact beta version | owner |
| Chat markdown: AI Elements bring no renderer of their own (Message takes "your Markdown renderer"), so `solid-markdown` (Solid 1 only) is replaced by an in-repo component that renders the remark syntax tree to Solid elements, keeping `remark-gfm` and the existing `remarkAutolinkPaths`, `safeHref` and file links in `chat/markdown.ts`, and dropping raw HTML nodes. `marked` is not used, so it stays lazy | owner chose "AI Elements' renderer, else fallback"; renderer fixed in review |
| Components live in a new folder `web/src/app/kit/`, added with `solidui-cli` (its `components` alias pointed there) and owned there. `kit` sits at the bottom of the one-way dependency chain in `docs/architecture.md`: every feature, `ui` included, may import it, and it imports no feature. It is not under `ui/`, which sits at the top of that chain | assumed; confirmed at this gate |
| Colours keep following the terminal theme: Solid UI's theme variables are driven by the existing `--term-bg`/`--term-fg` derivation in `tokens.css` (the "theme bridge", the `@theme` block mapping those variables to Tailwind) | assumed; confirmed at this gate |
| xterm keeps loading from jsDelivr with SRI; CodeMirror, the file tree and QR stay lazy | assumed; confirmed at this gate |

**Considered.**
- Keep Solid 1 and use a headless kit that works with it (Kobalte, Ark UI): no framework upgrade, but it isn't Solid UI, and the owner asked for Solid UI.
- Keep Basecoat's CSS and drop only its scripts: smaller, but it leaves two styling systems.
- Hand-port Solid UI's markup to Solid 1: loses the CLI and future updates.

## Flows

### F1: The app runs on Solid 2
`user opens the app and uses it as before → sees the same app, now on Solid 2`

The upgrade has no flow of its own. Because Solid UI can't run on Solid 1, slice 1 is necessarily large: the whole Solid 2 upgrade across `web/src/app`, the in-repo markdown renderer (F6.7, forced because `solid-markdown` only runs on Solid 1), the `kit/` setup, and the palette on Command (F5) as the first user-visible flow. This is wider than the usual thinnest-slice rule; see Open questions.

- F1.1: Given `web/package.json`, then it depends on `solid-js` 2.x, `@solidjs/web` 2.x, `@astrojs/solid-js` 8.x and Astro 7.4.x, and not on `solid-markdown`.
- F1.2: Given the app built on Solid 2, when the full e2e suite runs, then every spec passes.
- F1.3: Given any e2e spec, when it runs, then the page logs no Solid dev warning or error (a console listener in `web/e2e/fixture.ts` fails the test).
- F1.4: Given a click on a control inside a clickable parent (a tab's close button, a card's menu button, a menu row, a palette row), then only the control's action runs (existing cases in `web/e2e/tabs.spec.ts`, `board.spec.ts`, `palette.spec.ts` keep passing).

### F2: Every control is a Solid UI component
`user sees and uses buttons, inputs, badges and keys anywhere in the app → gets Solid UI's components`

- F2.1: Given any screen of the app (board, list, drawer, chat, explorer, pane, palette, welcome, the key bar), then every `<button>` outside xterm, CodeMirror and the file tree carries a `data-slot` attribute (UI SDK sets one on every part it renders; a hand-built button has none), checked by an e2e scan per screen.
- F2.2: Given the same screens, then no element has a Basecoat class (`btn`, `btn-*`, `badge`, `input`, `select`, `card`, `kbd`, `dropdown-menu`, `command`, `popover`, `tabs`) and no stylesheet or script from `basecoat-css` loads.
- F2.3: Given a button, input or menu row, when it is reached with Tab, then it shows a visible focus ring and acts on Enter or Space.

### F3: Menus are Solid UI menus
`user opens a card's menu (⋯, right-click, long-press, Shift+F10) or the drawer's status menu → sees a Solid UI dropdown or context menu with Move, Tags, Archive or Restore, Delete session`

- F3.1: Given a card, when the user right-clicks it, long-presses it on a phone, or presses Shift+F10 on it, then a menu with `role="menu"` opens with the stages, Tags, Archive (Restore when archived) and Delete session.
- F3.2: Given the open menu, when the user picks a stage, then the card moves there, the menu closes, and focus returns to the card.
- F3.3: Given the Tags submenu, when the user ticks a tag or types a new one, then the card's tags update as today (the tag cases in `board.spec.ts` pass).
- F3.4: Given the New card dialog, then its agent chip opens a Solid UI Dropdown Menu, its column chip a Solid UI Select, and its tags and folder chips a Solid UI Popover, each with today's choices.
- F3.5: Given the board scrolls while a card's menu is open, then the menu stays anchored to its trigger.
- F3.6: Given the board's Filter menu or a tab's tag menu, when the user opens it, then it is a Solid UI menu or popover with today's choices that closes on Esc and returns focus to its trigger.

### F4: Dialogs are Solid UI dialogs
`user opens New card, Welcome, the key bar's dialog or a chat image's lightbox → sees a Solid UI dialog`

- F4.1: Given any of these dialogs, when it opens, then it has `role="dialog"`, keeps focus inside, and closes on Esc and on a backdrop click.
- F4.2: Given New card, when the user creates a card with "Create more", then the dialog stays open and empty for the next card (`board`, `dialogs` specs pass).
- F4.3: Given the welcome steps, when the user walks them, then each step behaves as today (`welcome` spec passes).

### F5: The palette is Solid UI's Command
`user opens the palette (shortcut or button) and types → sees a Solid UI Command with filtered rows, arrow-key navigation and its pages (the palette's sub-lists, e.g. Board layout, Settings)`

- F5.1: Given the palette is open, when the user types, then rows filter as today, including `>` for sessions only and session search by title (`palette` spec passes).
- F5.2: Given the palette changed page, when the user presses ↑/↓ and Enter, then the highlighted row runs (the "arrow keys work after changing page" case passes).
- F5.3: Given the palette's source, then no `refresh()` call or Basecoat command script is involved.

### F6: The chat panel is built from AI Elements
`user opens a UI-mode card (a card whose agent runs over ACP in the chat panel rather than a terminal, see docs/architecture.md) and chats → sees Solid UI's AI Elements`

Each element below is in Solid UI's AI Elements list (checked 2026-12-06). The views change; the pure modules (`queue.ts`, `tool.ts`, `scroll.ts`, `optimistic.ts`, `turn.ts`, `deliver.ts`, `client.ts`) and their tests stay.

- F6.1: Given a UI-mode session, then the transcript is the Chat element and each turn a Message element, user and agent told apart as today.
- F6.2: Given the composer, when the user types and sends, attaches an image (drop, paste or picker), or queues a message while a turn runs, then it is the Prompt Input element (with Attachment for images and Queue for queued messages) and behaves as today.
- F6.3: Given the agent calls a tool, then the call shows as a Tool element with its name, status and output, collapsed by default.
- F6.4: Given the agent asks permission, when the user approves or rejects, then a Confirmation element sends the answer and the approvals toggle keeps working.
- F6.5: Given the model and mode pickers, then the model picker is the Model Selector element and the mode picker a Solid UI Select, with today's choices.
- F6.6: Given agent thinking or a plan update, then they render as Reasoning and Plan elements.
- F6.7: Given markdown in a message (headings, lists, code, tables, links, file paths), then it renders through the in-repo renderer with no raw HTML from the agent reaching the DOM, and file paths open in the pane as today.
- F6.8: Given a long streaming reply, then the transcript stays scrolled to the bottom unless the user scrolled up (`chat-ui` spec passes).

### F7: Styling is Tailwind and follows the terminal theme
`user switches the terminal theme or light/dark → sees every surface, menu and dialog follow it`

- F7.1: Given `web/src/styles/`, then no hand-written component rules remain: components style through Tailwind classes, and what's left is the theme bridge, Tailwind's base layer, and rules for third-party hosts (xterm, CodeMirror, the file tree).
- F7.2: Given the user picks a terminal theme, then the app's background, foreground, muted, border and accent colours, and those of every Solid UI component, follow it (computed-style asserts in an e2e spec for one light and one dark theme).
- F7.3: Given a phone-sized viewport, then the board, drawer, key bar and chat stay usable (`touch` and the phone cases of `board` pass).
- F7.4: Given the board's list layout, then each stage group is a Solid UI Collapsible (its header toggles the group on click, Enter or Space, sets `aria-expanded`, and the folded groups persist across reloads as today), and each card row is built on the Item component (from Solid UI's registry, or shadcn's Item copied into `kit/` if Solid UI has none), keeping drag, the card menu, folder, agent icon and age as today.

### F8: Basecoat is gone and the docs say so
`user loads the app → the page fetches no Basecoat asset`

- F8.1: Given `web/src/pages/app/index.astro` and `web/src/pages/demo/index.astro`, then they reference no `basecoat-css` URL.
- F8.2: Given `APP_CSP` and `web/public/_headers`, then they stay in step and allow nothing the app no longer loads; `cdn.jsdelivr.net` stays only for xterm.
- F8.3: Given `docs/architecture.md`, then it documents the kit (`kit/`, copy-and-own via `solidui-cli`, added to the one-way dependency chain as its bottom), the Solid 2 rules for effects, events and timing, and drops Basecoat.
- F8.4: Given a clean checkout, when `npm run build` runs in `web/`, then `src/app.html` and `src/app-assets/` match what is committed (the release workflow's embedded-app check).
- F8.5: Given the last PR, then its body records the gzipped first-load size (page plus every script statically reachable from the entry) before and after.

## Security

Unchanged invariants from `docs/architecture.md`: no `innerHTML`/`outerHTML`/`insertAdjacentHTML` in `web/src/app`, the copied kit included (`ui/no-markup.test.ts` covers it); user and agent text stays a child string or attribute; preview sandboxes unchanged; no inline script or `on…=` attributes; the editor, tree, QR and `marked` stay lazy (`entry_script_does_not_bundle_the_editor` stays green). The PR that changes the CSP (F8.2) runs the `security-review` skill, per `docs/conventions/ai-sdlc.md`.

## Out of scope

- Any daemon, URL, protocol or ACP change; the chat keeps its own client, not the AI SDK's `useChat`.
- Rewriting xterm, CodeMirror or `@pierre/trees`; only their surrounding chrome changes.
- The landing site's pages (`web/src/pages/index.astro` and the like) beyond what shares `app.css`.
- New features, new settings, or a change to the theme picker.
- A bundle-size budget (sizes are recorded, F8.5).

## Open questions

- **Slice 1 size:** `docs/conventions/ai-sdlc.md` asks for a thin walking skeleton and no foundation slices. Solid UI needs Solid 2, and Solid 2 can't be applied to half the app, so slice 1 carries the full upgrade, the markdown renderer and the palette. Resolved 2026-12-06: the owner accepted it as a recorded exception to the rule for this feature.
- If a UI SDK beta release breaks the copied components, the exact pin holds; upgrading is a separate change.

## Release notes

The app's controls, menus, dialogs, palette and chat now share one component kit (Solid UI), with consistent keyboard focus and theming. Nothing to change on your side.
