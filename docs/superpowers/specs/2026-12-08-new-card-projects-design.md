# New card: pick a project first, then agent, model and TUI | UI

- Status: approved (2026-12-08)
- Tracker: none yet (the plan creates the slice issues)
- Areas:
  - `web/src/app/board/` (`new-card.tsx`, `folder-picker.ts`, `model.ts`; NEW `project-picker.tsx`, `projects.ts`)
  - `web/src/app/board/new-card-mode.ts` (the create body gains `acp_model`)
  - `web/src/app/settings/schema.ts` (two new settings: `projects`, `providerModels`)
  - `web/src/app/chat/model-popover.tsx` (records the models an agent reports)
  - `src/sessions/` (`mod.rs`, `store.rs`: one new card field, `acp_model`), `src/board/mod.rs` (its column migration list), `src/chat/manager.rs` (sets it after `session/new`)
  - `web/e2e/` (every spec that opens New card; see "Tests that change")
  - `docs/architecture.md` (the `board/` row, the pure-files list)

## Decisions taken (2026-12-08, all six recommendations accepted)

1. Projects are a saved list (name and path) in settings. On first use it is filled from recent card folders.
2. "Add project…" opens the existing folder search. The picked folder is saved as a project, named after the folder.
3. "Use a folder…" uses the folder search for this one card and saves nothing.
4. Models come from the list each agent last reported, stored per agent. The model picker appears only in UI mode, and the daemon sets the chosen model after the agent starts.
5. Edit card skips the picker, because an edited card keeps its folder.
6. No ⌘-number shortcuts in the picker. ⌘1–⌘9 belong to the browser (`settings/keys.ts`).

## Problem

What I found in the code:

1. **No first step to choose a project.** New card opens straight onto the prompt (`board/new-card.tsx`). The folder is a small chip filled with the most recent folder (`recentFolders`, `board/model.ts`). Starting a card in another repo means opening the chip and typing a path.
2. **Projects aren't saved anywhere.** A "project" exists only as a card's badge, worked out from its repo or folder name (`projectOf`, `board/model.ts:39`). Nothing stores a project, so a repo you haven't used lately can't be listed by name.
3. **The TUI/UI choice is hidden.** It's a switch inside the Agent chip's menu (`AgentMenu`, `new-card.tsx`). The chip's face shows a small "TUI"/"UI" tag, but changing it takes two clicks.
4. **No model can be chosen before the agent starts.** Only a running UI agent reports its models (`chat/model-popover.tsx`, `GET …/chat/config`). Nothing keeps that list after the agent stops, the create body has no model (`openTabCreateBody`, `board/new-card-mode.ts`), and nothing passes `--model` to a TUI command.

## Terms

- **Project:** a saved `{ name, path }`. Its badge is `projectInitials(name)` on the project's colour, as on cards (`ProjectBadge` in `board/view.tsx`).
- **Picker step / compose step:** the two views of the one New card dialog. The picker step is the project list; the compose step is today's dialog.
- **Provider:** an agent from Settings › Agents (`Provider` in `settings/schema.ts`).
- **ACP / UI mode / TUI mode:** a UI-mode card runs its agent over the Agent Client Protocol (JSON-RPC on stdio) and shows a chat. A TUI-mode card runs the agent's own terminal app. `canUseUi(provider)` is true when the agent has an ACP command.
- **The kit:** `web/src/app/kit/`, the app's UI building blocks. **Fake agent:** the test ACP agent in `src/chat/acp.rs` and `web/e2e/fake-agent.py`.
- **Walking skeleton:** the first slice, the thinnest end-to-end version of the main flow (`docs/conventions/ai-sdlc.md`).
- **Reported models:** the choices of the `model` role option that a running UI agent last sent (`ChatConfigOption` with `role: 'model'`).

## Flows

### F1: New card opens on the project list (walking skeleton)

`user presses New card → sees the project list; picks a project → sees the compose step in that project's folder`

- F1.1: Given saved projects, when the user opens New card, then the dialog shows the picker step. It has a "Search projects…" field with focus, a group headed "Projects" listing each project (badge, name, path) in saved order, then the rows "Use a folder…" and "Add project…". (e2e)
- F1.2: Given the picker step, when the user types, then the list narrows to projects whose name or path contains the text, ignoring case. The two action rows always stay. (unit: `filterProjects`; e2e)
- F1.3: Given the picker step, when the user presses ↑/↓ then Enter, or clicks a row, then that row is chosen. Which row is highlighted when the step opens is F1.9. (e2e)
- F1.4: Given a project is chosen, then the dialog shows the compose step with focus in the prompt, and its first chip shows the project's badge and name, with its path as the tooltip. Create sends that path as `cwd`. (e2e: the created card's `cwd` is the project's path)
- F1.5: Given the compose step, when the user clicks the project chip, then the dialog goes back to the picker step. The prompt text typed so far is kept. (e2e)
- F1.6: Given the picker step, when the user presses Esc, then the dialog closes. The footer shows the hints "↑↓ Navigate · Enter Select · Esc Close". (e2e)
- F1.7: Given no `projects` setting has ever been saved, when New card first opens (settings and cards are loaded by then), then `projects` is filled from the recent card folders (at most 8, newest first, skipping worktree cards, each named by the folder's last path segment, the same rule as F2.2) and saved. An empty but saved list stays empty. (unit: `seedProjects`)
- F1.8: Given Create more is on, when a card is created, then the dialog stays on the compose step in the same project. (e2e, as today)
- F1.9: Given `lastProject` is a saved project's path, when New card next opens, then that project is highlighted. The list stays in saved order. Otherwise the first project is highlighted. (unit: `initialProject`; e2e)
- F1.10: Given a project is chosen, when a card is created, then `lastProject` is set to its path. A one-off folder (F2.4) does not change `lastProject`. (unit; e2e)

### F2: Add a project or use a folder from the picker

`user picks "Add project…" → sees the folder search; picks a folder → it joins the list and is chosen`

- F2.1: Given the picker step, when the user chooses "Add project…", then the step shows the folder search (today's `folder-picker.ts` field and list) under a back arrow and the title "Add project". (e2e)
- F2.2: Given the folder search for Add project, when the user picks a folder, then a project `{ name: basename(path), path }` is appended to `projects`, saved, and chosen, as in F1.4. (e2e: reload, then the project is still listed)
- F2.3: Given a folder whose path is already a project, when it is added, then no duplicate is saved, and the existing project is chosen. (unit: `addProject`)
- F2.4: Given the picker step, when the user chooses "Use a folder…", then the same folder search shows under the title "Use a folder". Picking a folder opens the compose step with a folder chip (today's chip and icon), and `projects` is unchanged. Clicking that folder chip goes back to the picker step, as in F1.5. (e2e)
- F2.5: Given the folder search, when the user presses the back arrow, or Backspace in an empty field, then the picker step comes back. (e2e)
- F2.6: Given a project in the list, when the user hovers its row and clicks "Remove", then it leaves `projects` and is saved. Cards in that folder are unchanged. (e2e)

### F3: TUI | UI is its own control

`user looks at the compose header → sees a TUI | UI switch beside the agent; clicks UI → the card is created in UI mode`

- F3.1: Given the compose step, then the header reads `project › agent` followed by a segmented control "TUI | UI" (the kit's `SegmentedControl`), labelled "Interface". The Agent menu no longer holds the Mode switch. (e2e)
- F3.2: Given an agent without an ACP command (`canUseUi` false), then the UI segment is disabled with the title "This agent has no UI mode", and TUI is selected. (unit: as `canUseUi` today; e2e)
- F3.3: Given the user picks another agent while UI is on and the new agent has no UI mode, then the control switches to TUI. (e2e; this is today's rule, moved)
- F3.4: Given UI is selected, when a card is created, then the create body has `mode: "ui"` and the agent's `acp_command`, and `agentMode` is saved as today. (unit: `openTabCreateBody`, unchanged)

### F4: Pick a model before the agent starts (UI mode)

`user picks UI → sees a Model chip; picks a model → the card's agent starts on that model`

- F4.1: Given a running UI agent, when its model popover loads its options, then the model choices (`{ id, name }`) are saved as `providerModels[<provider name>]`, but only when they differ from what's stored. The key is the agent's name, so renaming an agent in Settings starts its list empty again (accepted; see Out of scope). (unit: `recordModels`; e2e with the fake agent)
- F4.2: Given UI mode in the compose step, then a Model chip follows the TUI | UI control. It shows the picked model's name with its vendor mark (`modelBrand`, else the agent's mark), or "Default" when none is picked. Given TUI mode, there is no Model chip. (e2e)
- F4.3: Given the Model chip, when clicked, then a popover lists "Default" first, then the agent's stored models in their stored order, with a search field. Given no stored models, it lists only "Default" and the note "Models appear after this agent has run once in UI mode". (e2e)
- F4.4: Given a model is picked (not Default), when a card is created, then the create body has `acp_model: "<id>"` and the daemon stores it on the card. Given Default, `acp_model` is absent. (unit: `openTabCreateBody`; Rust: the stored card has `acp_model`)
- F4.5: Given a card with `acp_model`, when its agent starts and `session/new` reports a model option offering that id, then the daemon sends `session/set_config_option` for that option and value before the first prompt is sent. (Rust: fake agent; the first prompt's echo has `config: model=<id>`)
- F4.6: Given `acp_model` is not offered (the agent changed its list), or the agent answers the set with an error, then the daemon skips it, logs one line to stderr (as `chat/` does today), and starts the agent on its own default. The prompt is still sent. (Rust)
- F4.7: Given the user changes agent, then the picked model resets to Default. Given the user switches back to TUI, the picked model is dropped and not sent. (unit: `createBody`)
- F4.8: Given a TUI card, then nothing about models changes: no flag is added to its command. (unit)
- F4.9: Given `acp_model` was applied or skipped once, then the daemon clears it from the card, so a later restart of the agent (which starts a new ACP session) does not set it again and the agent starts on its own default, as every card does today. (Rust: start, stop, start again → the second start sends no `set_config_option`)

## Approach

**Chosen: one dialog with two steps, and settings in the existing settings blob.** `NewCard` keeps its single `Dialog` and gains a `step` signal (`'pick' | 'folder' | 'compose'`). The picker step uses the kit's `Command` (as the model popover does), so search, arrow keys and Enter come from it. Projects and stored models live in the settings JSON the daemon already keeps (`/api/settings`, `src/settings.rs`), cleaned in `schema.ts` like `providers`. So the daemon needs no new routes. The daemon gains only `acp_model` on a card, applied once after `session/new` and then cleared (F4.9).

Rejected:
- *A separate picker dialog that opens the compose dialog:* two Dialogs means two focus traps and an awkward hand-off. One dialog keeps the prompt when you go back.
- *Models stored by the daemon on every live chat:* it means a new table and a route, for a list the web already fetches. Settings are enough.
- *Setting the model from the web after the card starts:* a Backlog card's agent starts when the card is dragged, maybe days later and from another device. The daemon starts it, so the daemon sets it.

Shapes:

```ts
// settings/schema.ts (CHANGED)
export interface Project { name: string; path: string } // NEW
interface Settings {
  // …
  projects: Project[] | null;          // NEW. null: never saved, so it is seeded (F1.7)
  lastProject: string;                 // NEW. the path last chosen
  providerModels: Record<string, { id: string; name: string }[]>; // NEW. by provider name
}

// board/projects.ts (NEW, pure)
export function seedProjects(cards: { card: Pick<Card, 'cwd' | 'repo' | 'statusAt'> }[]): Project[];
export function filterProjects(list: Project[], query: string): Project[];
export function initialProject(list: Project[], lastPath: string): Project | undefined;
export function addProject(list: Project[], path: string): { list: Project[]; chosen: Project };

// chat/provider-models.ts (NEW, pure)
export function recordModels(stored: Settings['providerModels'], provider: string,
  options: ChatConfigOption[]): Settings['providerModels'] | null; // null: unchanged

// board/new-card-mode.ts (CHANGED): a model only in UI mode
export function openTabCreateBody(base, provider, mode, model?: string):
  { /* … as today … */ acp_model?: string };
```

```rust
// sessions/mod.rs: the create body (CHANGED)
pub(crate) acp_model: Option<String>,   // NEW, kept only when mode == "ui"
// sessions/store.rs: a nullable column `acp_model TEXT`, added to the column migration list in `board/mod.rs`
// chat/manager.rs start_inner: after session_new, before deliver_launch (CHANGED)
if let Some(id) = card.acp_model.as_deref() {
    // NEW helper in chat/models.rs: the option holding the `model` role, if it offers `id`.
    match created.options.model_offering(id) {          // -> Option<&SelectConfig>
        // An error is logged, never fails the start (F4.6). Inside the handshake timeout.
        Some(opt) => if let Err(e) = client.set_config_option(&created.session_id, &opt.config_id, id).await {
            eprintln!("acp_model {id}: {e}; agent default kept");
        },
        None => eprintln!("acp_model {id} not offered; agent default kept"),
    }
    store::clear_acp_model(&db, session_id); // NEW, one-shot (F4.9)
}
```

### Tests that change

New card now opens on the picker step. Eleven e2e specs open it (`board`, `dialogs`, `worktree`, `providers`, `kit`, `icons`, `chat-ui`, `theme`, `navigation`, `palette`, `panel`). The first slice (F1) adds one helper, NEW file `web/e2e/helpers/new-card.ts › openCompose(page, path)`, which picks or adds the folder on the picker step. Those specs call it instead of filling the folder chip. What they assert about the compose step doesn't change. The "UI mode" switch tests in `dialogs.spec.ts` (lines 193, 281) move to the TUI | UI control (F3).

## Out of scope

- Keeping an agent's stored models when it's renamed (they're keyed by name; the next UI run records them again).
- A model for TUI cards (no `--model` flag; decision 4).
- Reasoning level, Fast and Ultracode before start. Only the model is offered; the composer's popover sets the rest once the agent runs.
- Renaming or reordering projects. Remove only (F2.6). The name is the folder's name.
- Remote (non-local) projects, pinning, ⌘-number shortcuts (decision 6), and a native folder dialog.
- Changing Edit card (decision 5).
- Settings writes from two tabs at once: `saveSettings` PUTs the whole object, so the last writer wins. This is true of every setting today (`agentProvider` is already saved on each create); a per-key PATCH is a separate change.
- Using projects anywhere else, such as board filters or the palette.

## Open questions

- None. All six were answered on 2026-12-08.

## Release notes

New card now opens on your projects: pick one, add one, or use any folder. Then choose the agent, switch between TUI and UI in one click, and, in UI mode, choose the model the agent starts on.
