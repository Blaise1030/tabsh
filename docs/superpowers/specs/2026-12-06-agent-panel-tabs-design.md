# Agent on the left, tabs on the right

- Status: approved (2026-12-06)
- Tracker: none yet (created with the plan)
- Supersedes: the card session bar of [side-terminals](2026-10-17-side-terminals-design.md) (its `Agent` / side-terminal pills and `+`); that spec's "several files" and "file explorer as a tab" were out of scope there and are in scope here.
- Conventions read: [docs/architecture.md](../../architecture.md), [file-explorer](2026-10-06-file-explorer-design.md), [worktree-cards](2026-12-06-worktree-cards-design.md), [ai-sdlc.md](../../conventions/ai-sdlc.md)

## Problem

A card's workspace is one column. A session bar (`Agent`, side terminals, `+`) sits over whatever is on screen, and the file pane and explorer sidebar are squeezed in beside it. Opening a side terminal replaces the agent, so you lose sight of the agent while you run a dev server or `git`. Only one file can be open per card. A worktree card stores its PR (`pr_url`, `pr_state`) and has Create PR, but no screen shows the PR or what the branch changed.

## Words used here

| Term | Means |
|---|---|
| card | a board card; the code calls it a "tab" (`Place.tab`) |
| drawer, drawer bar | the workspace beside the board, and its header (close, title, status, buttons) |
| agent surface | the card's agent: its terminal (`TermHost`) or, in UI mode, its chat (`ChatPanel`) |
| panel | the new right-hand column |
| panel tab | one tab in the panel (never "tab" alone, to keep clear of cards) |
| worktree card | a card with a `worktree_path`; the only kind Create PR exists for |
| side terminal | a shell that belongs to a card (`parent` set), no board card of its own |

## Layout

```
Panel closed (default)        Panel open
┌ drawer bar ──────────────┐   ┌ drawer bar [Panel ▾] ─────────────────────────┐
├──────────────────────────┤   ├────────────────────┬─┬────────────────────────┤
│ agent surface            │   │ agent surface      │▏│ [Explorer][Terminal 1 ×][a.ts ×][PR] [+] │
│ full width               │   │ never replaced     │▏│ selected panel tab     │
│ [ message ]              │   │ [ message ]        │▏│                        │
└──────────────────────────┘   └────────────────────┴─┴────────────────────────┘
```

Panel tabs: **Explorer** (one), **Terminal** (any number), **File** (one per open file), **Pull request** (one, worktree cards only). The drawer bar's **Panel** button (a menu: Explorer, Terminal, Pull request) replaces today's explorer toggle, in the drawer bar and in the tab bar; the panel's own `+` opens the same menu.

| Part | Today | After |
|---|---|---|
| Card session bar | `Agent`, side terminals, `+` | removed |
| Side terminal | replaces the agent on screen | a panel tab |
| File pane | one file per card, beside the terminal | one panel tab per file |
| Explorer | right sidebar with its own toggle | a panel tab |
| Pull request | none | a panel tab |

## Flows

### F1: The agent stays put
`You open a card → see the agent on the left, never replaced.`

- F1.1: Given a card with no open panel tabs, when its drawer opens, then the agent surface fills the drawer and the panel is hidden.
- F1.2: Given the panel is open, when you switch panel tabs, then the agent surface keeps its content, scroll and chat draft.
- F1.3: Given a card with side terminals, then no `Agent` / side-terminal session bar shows above the agent.

### F2: Open, close and size the panel
`You pick Panel → Terminal (or Explorer, Pull request) → the panel opens with that tab selected.`

- F2.1: Given the panel is closed, when you pick an entry from the Panel menu, then the panel opens with that tab selected.
- F2.2: Given an open panel tab, when you click its ×, then it closes; given it was the last, then the panel hides and the agent fills the drawer.
- F2.3: Given the Explorer or Pull request tab is open, when you pick it again, then the existing tab is selected and no second one opens.
- F2.4: Given a card that is not a worktree card, then the menu has no Pull request entry.
- F2.5: Given the panel is open, when you drag its divider, then its width changes, is kept in settings as a share of the drawer's content width (`panelWidth`, clamped 0.2 to 0.8, default 0.45) and applies on reload. The agent surface never gets narrower than 20rem; the panel gives way first.
- F2.6: Given many panel tabs, then the strip scrolls sideways; it is a tablist with arrow-key movement.
- F2.7: Given the Search files shortcut or `/`, when the Explorer tab is not selected, then the Explorer tab opens and its search takes focus.

### F3: Terminals in panel tabs
`You pick Terminal → a shell opens in a new panel tab, in the card's folder, with the agent still visible.`

- F3.1: Given a card, when you pick Terminal, then a side terminal opens in a panel tab named `Terminal N` (lowest unused N), in the agent's folder, with keyboard focus.
- F3.2: Given a side terminal, when you press its × or its shell exits, then its tab closes and its shell is killed (no confirmation, as the side-terminal × works today); the agent is unaffected.
- F3.3: Given a card is closed or deleted, then its side terminals go with it (existing `close_children`).
- F3.4: Given a side terminal prints output or rings the bell while it is not the selected panel tab, then its tab shows the unread or bell dot; when the panel is closed, the Panel button wears that dot. A bell also rings the card as today.
- F3.5: Given a side terminal made in another browser, then this browser shows it as a panel tab too (terminal tabs come from the card's daemon `sides`, not from browser storage).

### F4: Explorer in a panel tab
`You open the Explorer tab → see the project tree → click a file → it opens in a File tab.`

- F4.1: Given the Explorer tab, then it shows the tree, search, row menu and live updates the sidebar shows today.
- F4.2: Given the Explorer tab, when you click a file, then a File tab opens and is selected; the Explorer tab stays open.

### F5: Several files in panel tabs
`You open a file → it gets its own tab; open another → a second tab; switch freely.`

- F5.1: Given any open file (explorer, a path link in chat or terminal, the Pull request list), when you open a different file, then a second File tab opens and is selected, the first stays, and the panel opens if it was closed.
- F5.2: Given a file already open in a tab, when you open it again, then that tab is selected and `line` scrolls to the line.
- F5.3: Given a File tab with unsaved edits, when you close it, then you are asked before they are discarded; declining keeps the tab.
- F5.4: Given comments on several files of a card, then the comment list shows them for all of the card's files, and Send to terminal pastes into the agent as today. Closing a File tab keeps its comments on the list.
- F5.5: Given a File tab, then it has the pane's present editor, preview, save and Comment behaviour.

### F6: Pull request in a panel tab
`You open the Pull request tab on a worktree card → see the branch, the PR and the files it changed.`

- F6.1: Given a worktree card with a PR, then the tab shows the PR's state, a link that opens it, and the branch.
- F6.2: Given a worktree card with no PR, then the tab shows the branch and Create PR / Create draft PR, which behave as the card menu's do.
- F6.3: Given a worktree card, then the tab lists the files changed on its branch since it left the default branch, committed and uncommitted (including untracked files), each with a status: added, modified, deleted or renamed.
- F6.4: Given a row, when you click it, then its File tab opens (not for a deleted file).
- F6.5: Given more than 500 changed files, then the tab lists 500 and says how many are not shown.
- F6.6: Given the tab is selected, then it loads the list on selection and again on a Refresh button; a `{pr: …}` board event updates the PR line.
- F6.7: Given merge cleanup has cleared the card's worktree, then the tab shows "No worktree" with the PR link and no file list; given the worktree is missing, it shows the daemon's message.

### F7: Phone-size screens (under 800px)
`On a phone you see the agent; opening a panel tab shows the panel; a control returns to the agent.`

- F7.1: Given the panel is closed, then the agent fills the drawer, as today.
- F7.2: Given any panel tab is opened, then the panel replaces the agent on screen, a control returns to the agent, and the two are never on screen together.
- F7.3: Given the touch key bar, then it sits under the terminal that has focus, agent or side.

### F8: Reload and links
`You reload or open a link → the same card with the same panel tabs shows.`

- F8.1: Given a card with open panel tabs, when you reload, then the same tabs are open with the same one selected. Kept in this browser per card: the open File paths, whether Explorer and Pull request are open. Side terminals come back from the daemon and reattach by the existing scrollback replay. A file that no longer exists is dropped; a terminal that has exited is gone.
- F8.2: Back and Forward walk the selected panel tab (a selection is a history step; closing a tab is not).
- F8.3: A link selects what exists, never acts. The place's `panel` is `explorer`, `pr`, `term` or `file`, with `term` / `file` naming the terminal or file:

| Link | Result |
|---|---|
| `panel=term&term=<id>` or `term=<id>` | selects that card's side terminal; an unknown id is ignored |
| `panel=file&file=<path>` or `file=<path>` | adds that file as a tab if missing (as `file=` reads it today) and selects it; `panel=file` alone selects the card's last file, else nothing |
| `panel=explorer` or `explorer=1` | selects Explorer |
| `panel=pr` on a worktree card | selects Pull request; on another card, ignored |
| several of `term`, `file`, `explorer` without `panel` | `file`, then `term`, then `explorer` wins |

## Approach

**Chosen: one panel with its own tabs, the agent pinned left.** `Workspace` becomes two columns: the agent surface, no longer chosen by `screen()`, and a `Panel`. Existing features become tab bodies: the explorer `Sidebar` is the Explorer tab, `files/pane` is a File tab body (keyed by card and file path), side terminals' `TermHost` render in terminal tabs. The Pull request tab is new, with one daemon route. `session-bar.tsx` is deleted.

Rejected: keeping the session bar and adding the panel beside it (leaves the agent replaceable); a window manager with drag, split and reorder (far beyond the need); the daemon storing the tab list (it is a per-browser view preference; the terminals it must know already persist).

### State: who owns what

| State | Lives in | Written by |
|---|---|---|
| Selected panel tab (`panel`, with `term` / `file`) | `Place` (the URL) | the router only; callers use `go()` |
| Terminal tabs | daemon (`sides`) | create / close a side terminal, as today |
| Open file paths, Explorer and PR open | `localStorage` (`tabsh.panel`, per card) | a new `panel` router step on each place change; replaces `tabsh.files` (read once to migrate) |
| Panel width | settings (`panelWidth`) | the divider; `paneWidth` and the sidebar width are retired |

`Place.explorer` folds into `panel`; `fromQuery` maps the old links. The router's steps run tab → term → view → drawer → panel → file; the `explorer` step is removed and `panel` takes its place. Opening a file adds it to the list in the same step that selects it, so `Place.file` and the file list cannot disagree.

### Agent and panel terminals

Two terminals can be on screen at once: the agent's and the selected panel terminal. So `onScreen()` (today one value) becomes two: the agent surface when the drawer shows, and the selected panel terminal when the panel shows it. Each holds one socket; unselected terminal tabs hold none and attach on selection, so at most two sockets are live. A terminal counts as looked at (no unread, bell or notification) when it is one of those two and the window is focused. A drop or paste goes to the terminal with focus, else the agent. The touch key bar types into the focused terminal. Opening a Terminal tab focuses it; selecting Explorer or a File leaves focus where it was.

### Shapes

```ts
// web/src/app/nav/place.ts (CHANGED)
export type PanelKind = 'explorer' | 'pr' | 'term' | 'file';
type Place = { /* … */ panel: PanelKind | null }; // null: panel closed; `explorer: boolean` removed

// web/src/app/panel/model.ts (NEW, pure, tested beside it)
export type PanelItem =
  | { kind: 'explorer' } | { kind: 'pr' }
  | { kind: 'term'; id: string } | { kind: 'file'; path: string };
```

```
GET /api/sessions/{id}/changes      (NEW, guarded; id resolved through the session store)
→ 200 { root, base, branch, files: [{ path, status: "A"|"M"|"D"|"R", from? }], truncated }
→ 404 unknown card; 400 not a worktree card or a side terminal (as Create PR); 400 with git's message when the worktree is missing
```

`path` is relative to `root` (the worktree's absolute path); the page opens `root/path`. The base is the merge-base of `HEAD` and `origin/<default>` (the local default branch if there is no remote). The daemon runs, as fixed argv in `git/ops.rs` and never a shell string, `git diff --name-status -z -M <merge-base>` and `git ls-files -z --others --exclude-standard`; untracked files report as `A`, copies, type changes and unmerged as `M`. The list is capped at `CHANGES_LIMIT = 500` (new, in `git/`), the rest counted in `truncated`. It goes through `state::router()` and into `every_route_is_guarded`; `default_branch` becomes `pub(crate)`. The demo daemon answers it from memory. The `security-review` skill runs on that slice (process spawning, file paths), per `ai-sdlc.md`.

### Architecture impact

- New feature folder `web/src/app/panel/` (tabs, Panel, model, the `panel` router step and an `initPanel()` from `main.ts`). In the one-way chain it sits above `explorer` and `files` and below `palette` and `ui`; `ui/app.tsx` mounts it. `panel/model.ts` joins the pure-logic list.
- `files/pane.tsx`, `files/editor.ts` and `explorer/view.ts` stay behind `import()`; the daemon test `entry_script_does_not_bundle_the_editor` keeps passing.
- Tabs are a kit component (from `solidui-cli` if the registry has Tabs, else composed from the kit); no raw `<button>` or tab markup.
- `docs/architecture.md` is updated in the same PRs: the `nav/`, `explorer/`, `files/`, `sessions/`, `ui/` and `settings/` rows, the new `panel/` row, the dependency chain and the daemon `git/` row.

## Out of scope

- A diff viewer, CI check results or review comments in the Pull request tab.
- Reordering, dragging or splitting panel tabs; two agents on one card.
- A second Explorer or Pull request tab for one card.
- Changing how Create PR or worktree cleanup works.
- Restoring a File tab's unsaved edits or unsent comments after a reload (as today).

## Decisions to confirm at the gate

Proposals I made; say if any is wrong:

- Pull request is offered on worktree cards only (Create PR exists only there).
- Changed files are measured from the merge-base with the default branch.
- The panel opens at 0.45 of the drawer, so the agent keeps the larger share.
- The older `view=terms` workspace gets the same layout (it shares `Workspace`), and the Panel button replaces the explorer button in its tab bar too.
- Closing a terminal tab kills its shell without a confirmation, as the side-terminal × does today.

## Release notes

The agent now stays on the left of every card. A new panel on the right opens as tabs: terminals, the file explorer, several files at once, and a pull request view with the files your branch changed.
