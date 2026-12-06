# Solid UI as the sole component kit: slice plan

- Status: approved (2026-12-06)
- Spec: docs/superpowers/specs/2026-12-06-solid-ui-kit-design.md
- Parent: #219

Slices 2, 3 and 4 run in parallel once slice 1 has merged (slice 1 rewrites every `.tsx`, so stacking on it would mean three rebases of the same files). Each slice moves the components it rebuilds to Tailwind classes and deletes their `app.css` rules; slice 6 takes what remains. Each slice's last commit rebuilds `src/app.html` and `src/app-assets/` after its final rebase; on a conflict there, regenerate them, never hand-merge. Slice 1 is large by the owner's recorded exception (spec § Open questions).

## Slice 1: Use the palette on Solid UI's Command (Solid 2 walking skeleton)

- Tracker: #220
- Depends on: none
- Flow: user opens the palette (shortcut or button) and types → sees a Solid UI Command with filtered rows, arrow-key navigation and its pages (the palette's sub-lists, e.g. Board layout, Settings)
- Acceptance criteria:
  - F1.1: Given `web/package.json`, then it depends on `solid-js` 2.x, `@solidjs/web` 2.x, `@astrojs/solid-js` 8.x and Astro 7.4.x, and not on `solid-markdown`.
  - F1.2: Given the app built on Solid 2, when the full e2e suite runs, then every spec passes.
  - F1.3: Given any e2e spec, when it runs, then the page logs no Solid dev warning or error (a console listener in `web/e2e/fixture.ts` fails the test).
  - F1.4: Given a click on a control inside a clickable parent (a tab's close button, a card's menu button, a menu row, a palette row), then only the control's action runs (existing cases in `web/e2e/tabs.spec.ts`, `board.spec.ts`, `palette.spec.ts` keep passing).
  - F5.1: Given the palette is open, when the user types, then rows filter as today, including `>` for sessions only and session search by title (`palette` spec passes).
  - F5.2: Given the palette changed page, when the user presses ↑/↓ and Enter, then the highlighted row runs (the "arrow keys work after changing page" case passes).
  - F5.3: Given the palette's source, then no `refresh()` call or Basecoat command script is involved.
  - F6.7: Given markdown in a message (headings, lists, code, tables, links, file paths), then it renders through the in-repo renderer with no raw HTML from the agent reaching the DOM, and file paths open in the pane as today.
- End-to-end test: `web/e2e/fixture.ts` gains a console listener that fails any spec on a Solid dev warning or error (F1.3). Production builds strip those warnings, so slice 1 adds `npm run build:dev` (Astro build with Solid's development condition, never committed), and the e2e job builds it before `cargo build`; the committed embedded app stays the production build. The full suite runs (F1.2), locally and through the CI workflow's manual run, not only the specs `select-e2e.mjs` picks. `web/e2e/palette.spec.ts`: open the palette with the shortcut → type a title → the matching session row is the only one → type `>` → only sessions show → open a sub-page → press ↓ ↓ Enter → the highlighted row runs. `web/e2e/chat-ui.spec.ts`: the fake agent replies with a heading, a list, a table, a code block, a link, a file path and a raw `<b>` tag → each renders, the `<b>` text is not an element, and clicking the file path opens it in the pane. Existing `tabs`/`board`/`palette` click-inside-parent cases pass unedited (F1.4).
- Unit tests: F6.7: `chat/markdown.test.ts` gains cases for the pure tree step (HTML nodes dropped, file paths turned into file links). F1.1 and F5.3 are one-time facts checked at review, with the commands in the PR's Verification (`npm ls solid-js @solidjs/web @astrojs/solid-js astro`, `grep -rn "refresh(\|basecoat" web/src/app/palette` empty). F1.2, F1.3, F1.4, F5.1, F5.2 are DOM behaviour, proven by the e2e above (node tests only load pure modules, `docs/conventions/testing.md`).
- Touches: `web/package.json` and lock (Solid 2, `@solidjs/web`, `@astrojs/solid-js` 8, Astro 7.4, `@ui-sdk/solid` and `@ui-sdk/core` pinned exactly, `class-variance-authority`; `solid-markdown` out), `web/astro.config.mjs`, `web/tsconfig.json` (`jsxImportSource: @solidjs/web`), every `.tsx` in `web/src/app` for the Solid 2 API (`on:` handlers, two-function `createEffect`, `batch`, `createComputed`, `classList`, `onMount`, `solid-js/web` imports), new `web/src/app/kit/` with `solidui-cli` config and Command/Dialog/Button, `palette/palette.tsx` and the palette's `<dialog>` in `ui/app.tsx`, the palette's rules in `app.css` (moved to Tailwind classes and deleted), `docs/architecture.md` (the Solid 2 rules for effects, events and timing, and `kit` at the bottom of the dependency chain, so slices 2–6 build against current rules), `web/package.json` scripts (`build:dev`), `.github/workflows/ci.yml` (the e2e job's dev build), `chat/markdown.tsx` and `chat/markdown.ts`, `web/e2e/fixture.ts`, `palette.spec.ts`, `chat-ui.spec.ts`
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: every `.tsx` in `web/src/app` (the Solid 2 pass), which is why slices 2–4 start only after slice 1 merges; `web/e2e/fixture.ts`; `web/package.json`; `docs/architecture.md`; `.github/workflows/ci.yml`
- Not in this slice: Menus, dialogs, chat elements, other controls, Tailwind rewrite, removing Basecoat for the rest of the app (Basecoat's CSS and scripts stay loaded for unmigrated views)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Slice 2: Open a card's menu as a Solid UI menu

- Tracker: #221
- Depends on: 1
- Flow: user opens a card's menu (⋯, right-click, long-press, Shift+F10) or the drawer's status menu → sees a Solid UI dropdown or context menu with Move, Tags, Archive or Restore, Delete session
- Acceptance criteria:
  - F3.1: Given a card, when the user right-clicks it, long-presses it on a phone, or presses Shift+F10 on it, then a menu with `role="menu"` opens with the stages, Tags, Archive (Restore when archived) and Delete session.
  - F3.2: Given the open menu, when the user picks a stage, then the card moves there, the menu closes, and focus returns to the card.
  - F3.3: Given the Tags submenu, when the user ticks a tag or types a new one, then the card's tags update as today (the tag cases in `board.spec.ts` pass).
  - F3.5: Given the board scrolls while a card's menu is open, then the menu stays anchored to its trigger.
  - F3.6: Given the board's Filter menu or a tab's tag menu, when the user opens it, then it is a Solid UI menu or popover with today's choices that closes on Esc and returns focus to its trigger.
- End-to-end test: `web/e2e/board.spec.ts`: right-click a card → a `role="menu"` lists the stages, Tags, Archive, Delete session → pick In progress → the card is in In progress, the menu is gone, focus is on the card; Shift+F10 and a phone-sized long-press open the same menu; open Tags → tick a tag and type a new one → both show on the card; open a card's menu, scroll the board → the menu's box stays under its trigger; open the board's Filter menu → today's tag and folder choices show, Esc closes it, focus is back on the Filter button; open a tab's tag menu (`tab-groups.spec.ts`) → same.
- Unit tests: All five criteria are DOM behaviour, proven by the e2e above; `board/model.ts`, `query.ts` and `views.ts` tests stay green.
- Touches: `board/move-menu.tsx`, `board/tags-submenu.tsx`, `board/view.tsx` (menu triggers), the drawer's status menu in `ui/app.tsx`, `board/filter-menu.tsx`, `sessions/tags.tsx`, their rules in `app.css` (moved to Tailwind classes and deleted), `kit/` (Dropdown Menu, Context Menu, Popover), `web/e2e/board.spec.ts`, `tab-groups.spec.ts`
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: `kit/`
- Not in this slice: New card's chips (slice 3), buttons elsewhere (slice 5)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Slice 3: Create a card and walk welcome in Solid UI dialogs

- Tracker: #222
- Depends on: 1
- Flow: user opens New card, Welcome, the key bar's dialog or a chat image's lightbox → sees a Solid UI dialog
- Acceptance criteria:
  - F4.1: Given any of these dialogs, when it opens, then it has `role="dialog"`, keeps focus inside, and closes on Esc and on a backdrop click.
  - F4.2: Given New card, when the user creates a card with "Create more", then the dialog stays open and empty for the next card (`board`, `dialogs` specs pass).
  - F4.3: Given the welcome steps, when the user walks them, then each step behaves as today (`welcome` spec passes).
  - F3.4: Given the New card dialog, then its agent chip opens a Solid UI Dropdown Menu, its column chip a Solid UI Select, and its tags and folder chips a Solid UI Popover, each with today's choices.
- End-to-end test: `web/e2e/dialogs.spec.ts`: open New card, Welcome, the key bar's dialog (phone size) and a chat image's lightbox in turn → each has `role="dialog"`, Tab stays inside, Esc closes it, and a backdrop click closes it; New card with Create more → after Create, the dialog is open and empty; New card's agent chip opens a `role="menu"`, the column chip a `role="listbox"`, the tags and folder chips a popover, each with today's choices. `web/e2e/welcome.spec.ts` passes.
- Unit tests: All four criteria are DOM behaviour, proven by the e2e above; `welcome/steps.ts` and `board/folders.ts` tests stay green.
- Touches: `board/new-card.tsx`, `board/folder-picker.ts`, `welcome/view.tsx`, `sessions/keybar.tsx`'s `<dialog>`, `chat/image-lightbox.tsx`, their rules in `app.css` (moved to Tailwind classes and deleted), `kit/` (Dialog, Select, Popover), `web/e2e/dialogs.spec.ts`, `welcome.spec.ts`
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: `kit/`; `board/tags-submenu.tsx`'s `TagsPanel` (shared with slice 2: slice 3 only wraps it in a Popover); `chat/image-lightbox.tsx` (slice 4 leaves it alone)
- Not in this slice: Card menus (slice 2), chat (slice 4)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Slice 4: Chat with an agent in AI Elements

- Tracker: #223
- Depends on: 1
- Flow: user opens a UI-mode card (a card whose agent runs over ACP in the chat panel rather than a terminal, see docs/architecture.md) and chats → sees Solid UI's AI Elements
- Acceptance criteria:
  - F6.1: Given a UI-mode session, then the transcript is the Chat element and each turn a Message element, user and agent told apart as today.
  - F6.2: Given the composer, when the user types and sends, attaches an image (drop, paste or picker), or queues a message while a turn runs, then it is the Prompt Input element (with Attachment for images and Queue for queued messages) and behaves as today.
  - F6.3: Given the agent calls a tool, then the call shows as a Tool element with its name, status and output, collapsed by default.
  - F6.4: Given the agent asks permission, when the user approves or rejects, then a Confirmation element sends the answer and the approvals toggle keeps working.
  - F6.5: Given the model and mode pickers, then the model picker is the Model Selector element and the mode picker a Solid UI Select, with today's choices.
  - F6.6: Given agent thinking or a plan update, then they render as Reasoning and Plan elements.
  - F6.8: Given a long streaming reply, then the transcript stays scrolled to the bottom unless the user scrolled up (`chat-ui` spec passes).
- End-to-end test: `web/e2e/chat-ui.spec.ts` with the fake agent: open a UI-mode card → send a message → the user turn and the agent turn are Message elements, aligned apart → attach an image by paste → it shows as an Attachment and its path follows the prompt → send while a turn runs → the message shows in the Queue → the agent calls a tool → a collapsed Tool shows name and status, expanding shows output → the agent asks permission → Approve in the Confirmation sends it → the agent thinks and updates a plan → Reasoning and Plan show → change model and mode → the Model Selector and Select list today's choices → a long reply streams → the transcript stays at the bottom, and stays put after the user scrolls up.
- Unit tests: `chat/queue.test.ts`, `tool.test.ts`, `scroll.test.ts`, `optimistic.test.ts`, `turn.test.ts`, `parts.test.ts` stay green unedited; the criteria are DOM behaviour, proven by the e2e above.
- Touches: `chat/panel.tsx`, `composer.tsx`, `parts.tsx`, `attach.tsx`, `approvals-toggle.tsx`, `select-picker.tsx`, `image-lightbox.tsx`, `kit/` AI Elements, the chat's rules in `app.css` (moved to Tailwind classes and deleted), `web/e2e/chat-ui.spec.ts`, `web/e2e/fake-agent.py` if a scenario is missing
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: `kit/`; `chat/markdown.tsx` (slice 1)
- Not in this slice: The markdown renderer (slice 1), the image lightbox (slice 3)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Slice 5: Use Solid UI controls everywhere, with Basecoat gone

- Tracker: #224
- Depends on: 2, 3, 4
- Flow: user sees and uses buttons, inputs, badges and keys anywhere in the app → gets Solid UI's components · user loads the app → the page fetches no Basecoat asset
- Acceptance criteria:
  - F2.1: Given any screen of the app (board, list, drawer, chat, explorer, pane, palette, welcome, the key bar), then every `<button>` outside xterm, CodeMirror and the file tree carries a `data-slot` attribute (UI SDK sets one on every part it renders; a hand-built button has none), checked by an e2e scan per screen.
  - F2.2: Given the same screens, then no element has a Basecoat class (`btn`, `btn-*`, `badge`, `input`, `select`, `card`, `kbd`, `dropdown-menu`, `command`, `popover`, `tabs`) and no stylesheet or script from `basecoat-css` loads.
  - F2.3: Given a button, input or menu row, when it is reached with Tab, then it shows a visible focus ring and acts on Enter or Space.
  - F8.1: Given `web/src/pages/app/index.astro` and `web/src/pages/demo/index.astro`, then they reference no `basecoat-css` URL.
  - F8.2: Given `APP_CSP` and `web/public/_headers`, then they stay in step and allow nothing the app no longer loads; `cdn.jsdelivr.net` stays only for xterm.
- End-to-end test: New `web/e2e/kit.spec.ts`: visit board, list, drawer, chat, explorer, pane, palette, welcome and the key bar → on each, every `<button>` outside `.xterm`, `.cm-editor` and the tree has `data-slot` → no element has a Basecoat class → no request goes to `basecoat-css` → Tab to a button, an input and a menu row → each shows a focus ring and acts on Enter and Space. Rust test in `src/web/pages.rs`: `APP_CSP` and `web/public/_headers` name the same sources, and `cdn.jsdelivr.net` is there for xterm only.
- Unit tests: F8.2: the Rust test above. F8.1: checked by `kit.spec.ts`'s no-request assertion and at review (`grep -rn basecoat-css web/src/pages` empty). F2.1, F2.2, F2.3: DOM behaviour, proven by `kit.spec.ts`. (UI SDK sets `data-slot` on each part it renders; Solid UI's `button.tsx` passes it through as `props["data-slot"] ?? part["data-slot"]`.)
- Touches: every remaining `.tsx` with a Basecoat class (sessions, explorer, files, remote, gate, keybar) with their `app.css` rules moved to Tailwind classes and deleted, `web/src/pages/app/index.astro`, `web/src/pages/demo/index.astro`, `web/public/_headers`, `src/web/pages.rs`, `kit/`, new `web/e2e/kit.spec.ts`; `security-review` runs on this PR (CSP)
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: `src/web/pages.rs` (CSP), `web/public/_headers`
- Not in this slice: Rewriting `app.css` (slice 6)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Slice 6: See the whole app styled in Tailwind, following the terminal theme

- Tracker: #225
- Depends on: 5
- Flow: user switches the terminal theme or light/dark → sees every surface, menu and dialog follow it
- Acceptance criteria:
  - F7.1: Given `web/src/styles/`, then no hand-written component rules remain: components style through Tailwind classes, and what's left is the theme bridge, Tailwind's base layer, and rules for third-party hosts (xterm, CodeMirror, the file tree).
  - F7.2: Given the user picks a terminal theme, then the app's background, foreground, muted, border and accent colours, and those of every Solid UI component, follow it (computed-style asserts in an e2e spec for one light and one dark theme).
  - F7.3: Given a phone-sized viewport, then the board, drawer, key bar and chat stay usable (`touch` and the phone cases of `board` pass).
  - F7.4: Given the board's list layout, then each stage group is a Solid UI Collapsible (its header toggles the group on click, Enter or Space, sets `aria-expanded`, and the folded groups persist across reloads as today), and each card row is built on the Item component (from Solid UI's registry, or shadcn's Item copied into `kit/` if Solid UI has none), keeping drag, the card menu, folder, agent icon and age as today.
  - F8.3: Given `docs/architecture.md`, then it documents the kit (`kit/`, copy-and-own via `solidui-cli`, added to the one-way dependency chain as its bottom), the Solid 2 rules for effects, events and timing, and drops Basecoat.
  - F8.4: Given a clean checkout, when `npm run build` runs in `web/`, then `src/app.html` and `src/app-assets/` match what is committed (the release workflow's embedded-app check).
  - F8.5: Given the last PR, then its body records the gzipped first-load size (page plus every script statically reachable from the entry) before and after.
- End-to-end test: New `web/e2e/theme.spec.ts`: pick a dark terminal theme → the page background, foreground, muted, border and accent, and a Button's, a menu's and a dialog's computed colours match the theme's derived values → pick a light theme → they follow. `web/e2e/board.spec.ts`: switch to the list layout → each stage header is a Collapsible trigger with `aria-expanded` → Tab to In progress and press Enter → its rows hide and `aria-expanded` is false → reload → it stays folded → press Space → it opens → each row has the Item's `data-slot` → drag a row to Completed → it moves → right-click a row → the card menu opens. `touch.spec.ts` and the phone cases of `board.spec.ts` pass at phone size. The release check: from a clean checkout, `npm run build` leaves `src/app.html` and `src/app-assets/` unchanged.
- Unit tests: F7.1, F8.3 and F8.5 are one-time facts checked at review: what remains in `web/src/styles/` is listed in the PR, `docs/architecture.md` is read for `kit/` and no Basecoat, and the PR body records the gzipped sizes. F7.2, F7.3, F7.4, F8.4: proven by the e2e and the clean build above.
- Touches: `web/src/styles/app.css` (what slices 1–5 left: layout of the board, tab strip, explorer, pane, drawer) and `tokens.css`, the `.tsx` files using those rules, `docs/architecture.md`, `src/app.html`, `src/app-assets/`, new `web/e2e/theme.spec.ts`, `board/view.tsx`'s list layout, `kit/` (Collapsible, Item), `web/e2e/board.spec.ts`
- Owner: Blaise1030 (ownership rule not set: one maintainer)  ·  Shared seams: `web/src/styles/`, `docs/architecture.md`
- Not in this slice: nothing; this is the last slice
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks in `docs/conventions/verification.md` are green, and the PR links this item

## Criteria coverage

| Criterion | Slice |
|---|---|
| F1.1 | 1 |
| F1.2 | 1 |
| F1.3 | 1 |
| F1.4 | 1 |
| F2.1 | 5 |
| F2.2 | 5 |
| F2.3 | 5 |
| F3.1 | 2 |
| F3.2 | 2 |
| F3.3 | 2 |
| F3.4 | 3 |
| F3.5 | 2 |
| F3.6 | 2 |
| F4.1 | 3 |
| F4.2 | 3 |
| F4.3 | 3 |
| F5.1 | 1 |
| F5.2 | 1 |
| F5.3 | 1 |
| F6.1 | 4 |
| F6.2 | 4 |
| F6.3 | 4 |
| F6.4 | 4 |
| F6.5 | 4 |
| F6.6 | 4 |
| F6.7 | 1 |
| F6.8 | 4 |
| F7.1 | 6 |
| F7.2 | 6 |
| F7.3 | 6 |
| F7.4 | 6 |
| F8.1 | 5 |
| F8.2 | 5 |
| F8.3 | 6 |
| F8.4 | 6 |
| F8.5 | 6 |

## Deployment

Merge only: merging into `main` updates the release PR, and merging that runs `release.yml` (binaries, GitHub release, Homebrew, site) with no manual step (`docs/conventions/ai-sdlc.md` § Deployment). Each slice commits its rebuilt embedded app (see the note at the top).
