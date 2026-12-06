# Agent on the left, tabs on the right: slice plan

- Status: draft
- Spec: [docs/superpowers/specs/2026-12-06-agent-panel-tabs-design.md](../specs/2026-12-06-agent-panel-tabs-design.md) (approved 2026-12-06)
- Parent: <filled when tracked>

Test levels follow [testing.md](../../conventions/testing.md): a pure module (`panel/model.ts`, `nav/place.ts`) gets a `node --test` case per criterion, beside it; behaviour that needs the page gets one Playwright case per criterion, named by its id.

```mermaid
graph LR
  S1[1 Terminals in the panel] --> S2[2 Many tabs: resize, scroll, Back]
  S1 --> S3[3 Several files in tabs]
  S1 --> S7[7 Phone layout]
  S3 --> S4[4 Explorer in a tab]
  S4 --> S5[5 Pull request tab]
  S5 --> S6[6 Changed files]
  S5 --> S8[8 Reload and links]
```

**Order and merging.** After slice 1, slices 2, 3 and 7 run in parallel; 4, 5, then 6 and 8 follow in a line. Slice 7 merges before slice 3 (both edit `Workspace`'s width classes), or rebases onto it. A slice that depends on several open PRs waits for them to merge into `main`, then branches from `main` ([branching.md](../../conventions/branching.md) covers one dependency only). Slice 1 builds the extension points the others fill, so they add entries rather than edit shared code: the panel's open-tab set (in memory), a registry from tab kind to its body, and the Panel menu's entry list. Every slice updates the `docs/architecture.md` rows it changes; whoever merges second rebases that file.

**Release hold.** Until slices 1, 3, 4 and 7 are merged, the old file pane and explorer sit beside the panel and a phone cannot reach a side terminal. Don't merge the release PR before then.

## Slice 1: Open a terminal beside the agent

- Tracker: <id>
- Depends on: none
- Flow: You open a card, pick Panel → Terminal → a shell opens in a panel tab on the right while the agent stays on the left.
- Acceptance criteria:
  - F1.1: Given a card with no open panel tabs, when its drawer opens, then the agent surface fills the drawer and the panel is hidden.
  - F1.2: Given the panel is open, when you switch panel tabs, then the agent surface keeps its content, scroll and chat draft.
  - F1.3: Given a card with side terminals, then no `Agent` / side-terminal session bar shows above the agent.
  - F2.1: Given the panel is closed, when you pick an entry from the Panel menu, then the panel opens with that tab selected. *(this slice's Panel menu offers Terminal; the other entries arrive with their slices.)*
  - F2.2: Given an open panel tab, when you click its ×, then it closes; given it was the last, then the panel hides and the agent fills the drawer.
  - F3.1: Given a card, when you pick Terminal, then a side terminal opens in a panel tab named `Terminal N` (lowest unused N), in the agent's folder, with keyboard focus.
  - F3.2: Given a side terminal, when you press its × or its shell exits, then its tab closes and its shell is killed (no confirmation, as the side-terminal × works today); the agent is unaffected.
  - F3.3: Given a card is closed or deleted, then its side terminals go with it (existing `close_children`).
  - F3.4: Given a side terminal prints output or rings the bell while it is not the selected panel tab, then its tab shows the unread or bell dot; when the panel is closed, the Panel button wears that dot. A bell also rings the card as today.
  - F3.5: Given a side terminal made in another browser, then this browser shows it as a panel tab too (terminal tabs come from the card's daemon `sides`, not from browser storage).
- Interim layout (until slices 3 and 4 land): the panel sits in `Workspace` beside the old `#pane` and the explorer sidebar, which keep their own widths; the panel takes a fixed 0.45 share (`--panel-width`, no setting yet; slice 2 adds it). Under 800px the panel is hidden until slice 7 (release is held, above). `term=<id>` keeps selecting a side terminal (as `panel=term`) so existing links and specs stay valid; `explorer=1` and `file=` are untouched until slices 3 and 4.
- End-to-end test: `web/e2e/panel.spec.ts` (new; `side-terminals.spec.ts`, `navigation.spec.ts`'s `term=` cases and `tabs.spec.ts` updated to the new layout): open a card, the agent fills the drawer, no session bar; a chat draft survives opening and switching panel tabs; Panel → Terminal opens `Terminal 1` in the agent's folder with keyboard focus, a second opens `Terminal 2`; × and `exit` close tabs; closing the last hides the panel; deleting the card leaves no side-terminal sessions in `GET /api/sessions`; a seeded side terminal made "elsewhere" shows its tab on load; a background terminal's output and bell mark its tab, and the Panel button when the panel is closed, but not when it is selected and the window focused.
- Unit tests: `panel/model.test.ts` (F3.1 lowest unused N; the tab-body registry and menu entry list); `sessions/activity.test.ts` (F3.4: the looked-at rule for the two on-screen terminals).
- Touches: `ui/app.tsx` (`Workspace`, `DrawerBar`, `TabBar`), `sessions/session-bar.tsx` (deleted), `sessions/store.ts` (`onScreen()` becomes the agent surface and the selected panel terminal), its callers (`main.ts`, `sessions/terminal.tsx` (at most two sockets), `board/notify.ts`, `board/events.ts`, `board/view.tsx`, `ui/drop.ts`, `ui/divider.ts`, `sessions/keybar.tsx`, `explorer/explorer.ts`), `sessions/activity.ts`, `nav/place.ts`, `nav/router.ts`, new `panel/`, a kit Tabs (from `solidui-cli`, else composed; the Dropdown Menu exists), `.github/scripts/select-e2e.mjs` (a `panel/` rule) and its test, `docs/architecture.md` (also the `.ts` → `.tsx` names it still has, and `panel` placed beside `palette` and `ui` in the chain, which already import `board`).
- Builds: `PanelKind`, `Place.panel`, `PanelItem` (terminal only), the open-tab set, the tab-body registry, the `panel` router step, `initPanel()`, the Panel menu, the agent and panel terminal rules.
- Owner: maintainer  ·  Shared seams: `nav/place.ts`, `ui/app.tsx`, `docs/architecture.md`
- Not in this slice: width setting and divider, tab overflow, Back and Forward across kinds, files, explorer, PR, phone layout.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, a demo of the flow is recorded (`demokit`), and the PR links this item.

## Slice 2: Work with many panel tabs

- Tracker: <id>
- Depends on: 1
- Flow: You fill the panel with tabs → the strip scrolls, Back and Forward walk your selections, and you drag the divider to the width you like.
- Acceptance criteria:
  - F2.5: Given the panel is open, when you drag its divider, then its width changes, is kept in settings as a share of the drawer's content width (`panelWidth`, clamped 0.2 to 0.8, default 0.45) and applies on reload. The agent surface never gets narrower than 20rem; the panel gives way first.
  - F2.6: Given many panel tabs, then the strip scrolls sideways; it is a tablist with arrow-key movement.
  - F8.2: Back and Forward walk the selected panel tab (a selection is a history step; closing a tab is not). *(proved here for terminal tabs; slices 3 to 5 each add a Back case for their kind to their own e2e.)*
- End-to-end test: `web/e2e/panel.spec.ts`: drag the divider and reload (width kept, clamped to 0.2 to 0.8, agent never under 20rem); open enough terminals to overflow (the strip scrolls, arrow keys move between tabs); select three tabs, Back and Forward walk them, closing a tab adds no history step.
- Unit tests: `settings/schema.test.ts` (F2.5: `panelWidth` clamp and default); `nav/place.test.ts` (F8.2: selecting is a step, closing is not).
- Touches: `settings/schema.ts`, `ui/divider.ts`, `panel/`, `docs/architecture.md`.
- Builds: `panelWidth`.
- Owner: maintainer  ·  Shared seams: `settings/schema.ts`, `nav/place.ts`
- Not in this slice: retiring `paneWidth` (slice 3) and `explorerWidth` (slice 4).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Slice 3: Open several files at once

- Tracker: <id>
- Depends on: 1
- Flow: You open a file from a path link in the chat or a terminal → it gets its own panel tab; open another → a second tab; switch freely.
- Acceptance criteria:
  - F5.1: Given any open file (explorer, a path link in chat or terminal, the Pull request list), when you open a different file, then a second File tab opens and is selected, the first stays, and the panel opens if it was closed. *(here the sources are path links; the explorer and the Pull request list add theirs in slices 4 and 6.)*
  - F5.2: Given a file already open in a tab, when you open it again, then that tab is selected and `line` scrolls to the line.
  - F5.3: Given a File tab with unsaved edits, when you close it, then you are asked before they are discarded; declining keeps the tab.
  - F5.4: Given comments on several files of a card, then the comment list shows them for all of the card's files, and Send to terminal pastes into the agent as today. Closing a File tab keeps its comments on the list.
  - F5.5: Given a File tab, then it has the pane's present editor, preview, save and Comment behaviour.
- Interim: the File tab replaces `#pane`; `file=<path>` keeps opening a file tab (`panel=file` is defined here with `Place.file`, so a selected file is representable). Reload still reopens a card's files: the existing reload cases in `pane.spec.ts` and `navigation.spec.ts` stay green (storage moves to `tabsh.panel`, reading `tabsh.files` once); F8.1 proves the full set in slice 8.
- End-to-end test: `web/e2e/pane.spec.ts`, `editor-comments.spec.ts` and `navigation.spec.ts` (all updated off `#pane`): click a path link → a File tab opens the panel; a second file → two tabs; reopen the first → selected, scrolled to its line; edit and close → asked; comments on two files → one list, Send pastes into the agent, closing a tab keeps its comments; Back returns to the previous tab; the editor, preview, save and Comment cases pass inside a tab; reload reopens the files.
- Unit tests: `panel/model.test.ts` (F5.1, F5.2: add or select by path; storage migration from `tabsh.files`); `files/comments.test.ts` stays green (F5.4: the list spans files already; the e2e covers a closed tab keeping its comments).
- Touches: `files/open.tsx`, `files/pane.tsx` (keyed by card and path), `files/remember.ts`, `links/`, `nav/place.ts`, `settings/schema.ts` (retire `paneWidth`), `panel/`, `ui/app.tsx` (`#pane` host goes), `docs/architecture.md`.
- Builds: the file `PanelItem`, `tabsh.panel` storage.
- Owner: maintainer  ·  Shared seams: `files/pane.tsx`, `nav/place.ts`
- Not in this slice: the explorer and the PR list opening files (slices 4, 6), the link table (slice 8).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, a demo is recorded, and the PR links this item.

## Slice 4: Browse the project in the Explorer tab

- Tracker: <id>
- Depends on: 3
- Flow: You pick Panel → Explorer → the tree shows in a tab → click a file → it opens in a File tab.
- Acceptance criteria:
  - F2.7: Given the Search files shortcut or `/`, when the Explorer tab is not selected, then the Explorer tab opens and its search takes focus.
  - F4.1: Given the Explorer tab, then it shows the tree, search, row menu and live updates the sidebar shows today.
  - F4.2: Given the Explorer tab, when you click a file, then a File tab opens and is selected; the Explorer tab stays open.
- Interim: `Place.explorer` is removed here; `explorer=1` keeps selecting the Explorer tab (as `panel=explorer`), with the full link table proved in slice 8.
- End-to-end test: `web/e2e/explorer.spec.ts`, the other `explorer-*.spec.ts` and `navigation.spec.ts` (updated to the tab; `#explorer-btn` is replaced by the Panel button): the tree, search, row menu and live changes work inside the tab; the Search files shortcut and `/` open it with search focused; clicking a file opens a File tab and Explorer stays; Back returns to the previous tab.
- Unit tests: `nav/place.test.ts` (`explorer=1` still maps to the Explorer tab; not a criterion, a regression guard).
- Touches: `explorer/sidebar.tsx`, `explorer/explorer.ts`, `nav/place.ts` and `nav/router.ts` (the `explorer` step removed), `ui/app.tsx` (the explorer toggle becomes the Panel button in the tab bar too), `settings/schema.ts` (retire `explorerWidth`), `panel/`, `docs/architecture.md`.
- Builds: the Explorer `PanelItem`.
- Owner: maintainer  ·  Shared seams: `nav/place.ts`, `explorer/explorer.ts`
- Not in this slice: the singleton rule for a second pick (slice 5, with Pull request).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, a demo is recorded, and the PR links this item.

## Slice 5: See the pull request in a tab

- Tracker: <id>
- Depends on: 4
- Flow: On a worktree card you pick Panel → Pull request → you see the branch and the PR, or Create PR.
- Acceptance criteria:
  - F2.3: Given the Explorer or Pull request tab is open, when you pick it again, then the existing tab is selected and no second one opens. *(here for both: it needs Explorer from slice 4 and Pull request from this slice.)*
  - F2.4: Given a card that is not a worktree card, then the menu has no Pull request entry.
  - F6.1: Given a worktree card with a PR, then the tab shows the PR's state, a link that opens it, and the branch.
  - F6.2: Given a worktree card with no PR, then the tab shows the branch and Create PR / Create draft PR, which behave as the card menu's do.
- "Worktree card" on the page means the card has a `branch` (what the card menu's Create PR already tests). Merge cleanup clears `branch` and `worktree_path` but keeps `pr_url`: the entry is then no longer offered, a tab already open stays and shows "No worktree" with the PR link (slice 6 adds that text and the list), and a reload drops it.
- End-to-end test: `web/e2e/worktree.spec.ts` (extended; the fake `gh` as today): a worktree card with a PR shows state, link and branch; one without shows Create PR and Create draft PR, which work; a plain card's menu has no Pull request entry; picking Explorer or Pull request twice selects the one tab; Back returns to the previous tab.
- Unit tests: `panel/model.test.ts` (F2.3 a singleton kind is selected, never duplicated; F2.4 the entries offered with and without a `branch`).
- Touches: `panel/` (PR tab), new `board/worktree.ts` (the Create PR call, moved out of `board/move-menu.tsx` so `panel` imports an action, not a menu), `board/move-menu.tsx`, `docs/architecture.md`.
- Builds: the Pull request `PanelItem`.
- Owner: maintainer  ·  Shared seams: `board/move-menu.tsx`
- Not in this slice: the changed-files list, refresh and the cleaned-up message (slice 6).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, a demo is recorded, and the PR links this item.

## Slice 6: See what the branch changed

- Tracker: <id>
- Depends on: 5 (and 3, which it follows)
- Flow: In the Pull request tab you see the files the branch changed → click one → it opens in a File tab.
- Acceptance criteria:
  - F6.3: Given a worktree card, then the tab lists the files changed on its branch since it left the default branch, committed and uncommitted (including untracked files), each with a status: added, modified, deleted or renamed.
  - F6.4: Given a row, when you click it, then its File tab opens (not for a deleted file).
  - F6.5: Given more than 500 changed files, then the tab lists 500 and says how many are not shown.
  - F6.6: Given the tab is selected, then it loads the list on selection and again on a Refresh button; a `{pr: …}` board event updates the PR line.
  - F6.7: Given merge cleanup has cleared the card's worktree, then the tab shows "No worktree" with the PR link and no file list; given the worktree is missing, it shows the daemon's message.
- End-to-end test: `web/e2e/worktree.spec.ts`: commit, edit and add an untracked file in a card's worktree → the tab lists them with statuses; a row opens its File tab (not a deleted one); more than 500 files shows the remainder count; Refresh and a `{pr}` event update the tab; a cleaned-up and a missing worktree show their messages.
- Unit tests: Rust in `git/ops.rs` and `git/mod.rs` (F6.3 the `-z` diff and untracked parse and statuses; F6.5 `CHANGES_LIMIT`; F6.7 the 400 for a missing worktree; the route listed in `every_route_is_guarded`); `panel/model.test.ts` (F6.4 a deleted row is not openable).
- Touches: `src/git/ops.rs` (`default_branch` `pub(crate)`, the changes call), `src/git/mod.rs` (route), `src/state.rs`, `panel/` (list), `demo/daemon.ts`, `docs/architecture.md`.
- Builds: `GET /api/sessions/{id}/changes`, `CHANGES_LIMIT`.
- Owner: maintainer  ·  Shared seams: `src/git/ops.rs`
- Not in this slice: diffs, checks.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, `security-review` has run on the route, a demo is recorded, and the PR links this item.

## Slice 7: Use the layout on a phone

- Tracker: <id>
- Depends on: 1
- Flow: On a phone you see the agent; opening a panel tab shows the panel; a control returns to the agent.
- Acceptance criteria:
  - F7.1: Given the panel is closed, then the agent fills the drawer, as today.
  - F7.2: Given any panel tab is opened, then the panel replaces the agent on screen, a control returns to the agent, and the two are never on screen together.
  - F7.3: Given the touch key bar, then it sits under the terminal that has focus, agent or side.
- End-to-end test: `web/e2e/touch.spec.ts` (a phone viewport): a closed panel shows the agent; opening a terminal replaces the agent (the agent is not visible) and the back control returns; the key bar types into whichever terminal has focus.
- Unit tests: none: layout and focus are proved in the page ([testing.md](../../conventions/testing.md)).
- Touches: `ui/app.tsx`, `sessions/keybar.tsx` (focus logic only; slice 1 already routes it to the focused terminal), `panel/`, `docs/architecture.md`.
- Builds: the narrow-screen switch.
- Owner: maintainer  ·  Shared seams: `ui/app.tsx`
- Not in this slice: wide layout.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, a phone-size demo is recorded, and the PR links this item.

## Slice 8: Reload and links bring back the same panel

- Tracker: <id>
- Depends on: 5 (and 3, 4, which it follows)
- Flow: You reload or open a link → the same card shows the same panel tabs.
- Acceptance criteria:
  - F8.1: Given a card with open panel tabs, when you reload, then the same tabs are open with the same one selected. Kept in this browser per card: the open File paths, whether Explorer and Pull request are open. Side terminals come back from the daemon and reattach by the existing scrollback replay. A file that no longer exists is dropped; a terminal that has exited is gone.
  - F8.3: A link selects what exists, never acts. The place's `panel` is `explorer`, `pr`, `term` or `file`, with `term` / `file` naming the terminal or file:

    | Link | Result |
    |---|---|
    | `panel=term&term=<id>` or `term=<id>` | selects that card's side terminal; an unknown id is ignored |
    | `panel=file&file=<path>` or `file=<path>` | adds that file as a tab if missing (as `file=` reads it today) and selects it; `panel=file` alone selects the card's last file, else nothing |
    | `panel=explorer` or `explorer=1` | selects Explorer |
    | `panel=pr` on a worktree card | selects Pull request; on another card, ignored |
    | several of `term`, `file`, `explorer` without `panel` | `file`, then `term`, then `explorer` wins |
- End-to-end test: `web/e2e/navigation.spec.ts` and `panel.spec.ts`: open Explorer, two files, a terminal and Pull request, reload → the same tabs and selection, a deleted file dropped, an exited terminal gone; each row of the link table opens as stated, including an unknown `term` ignored and `panel=pr` on a plain card ignored.
- Unit tests: `nav/place.test.ts` (F8.3: every row of the link table and the `file` > `term` > `explorer` precedence); `panel/model.test.ts` (F8.1: the stored list).
- Touches: `nav/place.ts`, `panel/`, `files/remember.ts`, `docs/architecture.md`.
- Builds: the link table in `fromQuery`.
- Owner: maintainer  ·  Shared seams: `nav/place.ts`
- Not in this slice: nothing further.
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Criteria coverage

| Slice | Criteria |
|---|---|
| 1 | F1.1, F1.2, F1.3, F2.1, F2.2, F3.1, F3.2, F3.3, F3.4, F3.5 |
| 2 | F2.5, F2.6, F8.2 |
| 3 | F5.1, F5.2, F5.3, F5.4, F5.5 |
| 4 | F2.7, F4.1, F4.2 |
| 5 | F2.3, F2.4, F6.1, F6.2 |
| 6 | F6.3, F6.4, F6.5, F6.6, F6.7 |
| 7 | F7.1, F7.2, F7.3 |
| 8 | F8.1, F8.3 |

Every spec criterion (F1.1 to F8.3, 35 in all) appears in exactly one slice.

## Deployment

Merge only: merging a PR into `main` only updates the release PR; releasing it deploys everything, with no manual migration, config or flag ([ai-sdlc.md § Deployment](../../conventions/ai-sdlc.md#deployment)). One hold: don't merge the release PR until slices 1, 3, 4 and 7 are merged (see Release hold above).
