# New card: projects first, then agent, model and TUI | UI: slice plan

- Status: approved (2026-12-08)
- Spec: docs/superpowers/specs/2026-12-08-new-card-projects-design.md (approved 2026-12-08)
- Parent: #344

```mermaid
graph LR
  S1["S1 project list, add/remove, use a folder (skeleton)"] --> S2["S2 TUI | UI control"] --> S3["S3 model before start"]
```

**Order.** S1, then S2, then S3, one after another: S1 changes how all 11 e2e specs open New card (the `openCompose` helper), and S2 and S3 edit those specs, so running them beside S1 would mean redoing their e2e flows. S1 carries all of F2 because F1.1 lists the "Use a folder…" and "Add project…" rows, and without "Use a folder…" merging S1 alone would leave no way to start a card in a folder that isn't a project. That folder search is also how the shared e2e helper reaches a temporary test folder.

**Known risk (not fixed here):** settings are saved as one whole object, so two tabs writing at once can lose a `projects` change. Every setting has this today; see the spec's Out of scope.

**Shared seams** (several slices edit them; whoever merges second rebases): `web/src/app/board/new-card.tsx`, `web/src/app/settings/schema.ts`, `web/e2e/dialogs.spec.ts`, `docs/architecture.md`.

## Slice 1: New card opens on the project list (walking skeleton, with add, remove and use a folder)

- Tracker: #345
- Depends on: none
- Flow: user presses New card → sees the project list; picks, adds or removes a project, or uses a folder once → sees the compose step in that folder
- Acceptance criteria:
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
  - F2.1: Given the picker step, when the user chooses "Add project…", then the step shows the folder search (today's `folder-picker.ts` field and list) under a back arrow and the title "Add project". (e2e)
  - F2.2: Given the folder search for Add project, when the user picks a folder, then a project `{ name: basename(path), path }` is appended to `projects`, saved, and chosen, as in F1.4. (e2e: reload, then the project is still listed)
  - F2.3: Given a folder whose path is already a project, when it is added, then no duplicate is saved, and the existing project is chosen. (unit: `addProject`)
  - F2.4: Given the picker step, when the user chooses "Use a folder…", then the same folder search shows under the title "Use a folder". Picking a folder opens the compose step with a folder chip (today's chip and icon), and `projects` is unchanged. Clicking that folder chip goes back to the picker step, as in F1.5. (e2e)
  - F2.5: Given the folder search, when the user presses the back arrow, or Backspace in an empty field, then the picker step comes back. (e2e)
  - F2.6: Given a project in the list, when the user hovers its row and clicks "Remove", then it leaves `projects` and is saved. Cards in that folder are unchanged. (e2e)
- End-to-end test: NEW `web/e2e/new-card-projects.spec.ts`. Seed settings with two projects (temp dirs) and `lastProject` = the second → open New card → picker shown, search focused, second project highlighted, footer hints shown → type part of the first's name → list narrows, action rows stay → Enter → compose step, project chip with name and tooltip → type a prompt, click the chip → picker, then pick again → prompt kept → Create → card's `cwd` is the project path, `lastProject` updated. Then "Use a folder…" → type a temp path → compose with folder chip → Backspace flow back. Then Add project… → a temp path → chosen; reload → listed; adding it again → no duplicate; hover, Remove → gone after reload, its card still on the board. Esc closes.
- Unit tests: `projects.test.ts`: `filterProjects` (F1.2), `seedProjects` (F1.7), `initialProject` (F1.9), the `lastProject` rule (F1.10), `addProject` new and duplicate (F2.2, F2.3), removal (F2.6); `schema` cleaning of `projects`/`lastProject` (null vs empty, F1.7)
- Touches: NEW `web/src/app/board/projects.ts` (+ test), NEW `web/src/app/board/project-picker.tsx`, `web/src/app/board/new-card.tsx` (the `step` signal, the project chip), `web/src/app/settings/schema.ts`, NEW `web/e2e/helpers/new-card.ts › openCompose(page, path)` (uses "Use a folder…"), and the 11 e2e specs that open New card switch to it (`board`, `dialogs`, `worktree`, `providers`, `kit`, `icons`, `chat-ui`, `theme`, `navigation`, `palette`, `panel`), `docs/architecture.md` (the `board/` row, the pure-files list)
- Builds: `Project`, `projects`, `lastProject`, `seedProjects`, `filterProjects`, `initialProject`, `addProject`, the picker and folder steps, Remove
- Owner: the maintainer  ·  Shared seams: see above
- Not in this slice: the TUI | UI control (S2), the model (S3); renaming or reordering projects (out of scope)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: TUI | UI is its own control

- Tracker: #346
- Depends on: S1 (S1 rewrites how every e2e spec opens New card, including `dialogs.spec.ts`)
- Flow: user looks at the compose header → sees a TUI | UI switch beside the agent; clicks UI → the card is created in UI mode
- Acceptance criteria:
  - F3.1: Given the compose step, then the header reads `project › agent` followed by a segmented control "TUI | UI" (the kit's `SegmentedControl`), labelled "Interface". The Agent menu no longer holds the Mode switch. (e2e)
  - F3.2: Given an agent without an ACP command (`canUseUi` false), then the UI segment is disabled with the title "This agent has no UI mode", and TUI is selected. (unit: as `canUseUi` today; e2e)
  - F3.3: Given the user picks another agent while UI is on and the new agent has no UI mode, then the control switches to TUI. (e2e; this is today's rule, moved)
  - F3.4: Given UI is selected, when a card is created, then the create body has `mode: "ui"` and the agent's `acp_command`, and `agentMode` is saved as today. (unit: `openTabCreateBody`, unchanged)
- End-to-end test: `web/e2e/dialogs.spec.ts`, replacing the "UI mode" switch tests (lines 193, 281): open New card → "Interface" control shows TUI selected → click UI → create → card is UI mode with the fake agent; an agent without ACP → UI segment disabled with its title; switching to it from UI resets to TUI.
- Unit tests: `new-card-mode.test.ts` (F3.2, F3.4, existing tests kept)
- Touches: `web/src/app/board/new-card.tsx` (`AgentMenu` loses the switch; new header control), `web/e2e/dialogs.spec.ts`, `web/e2e/providers.spec.ts` if it uses the switch
- Builds: the Interface control
- Owner: the maintainer  ·  Shared seams: see above
- Not in this slice: the Model chip (S3)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: Pick a model before the agent starts (UI mode)

- Tracker: #347
- Depends on: S2
- Flow: user picks UI → sees a Model chip; picks a model → the card's agent starts on that model
- Acceptance criteria:
  - F4.1: Given a running UI agent, when its model popover loads its options, then the model choices (`{ id, name }`) are saved as `providerModels[<provider name>]`, but only when they differ from what's stored. The key is the agent's name, so renaming an agent in Settings starts its list empty again (accepted; see Out of scope). (unit: `recordModels`; e2e with the fake agent)
  - F4.2: Given UI mode in the compose step, then a Model chip follows the TUI | UI control. It shows the picked model's name with its vendor mark (`modelBrand`, else the agent's mark), or "Default" when none is picked. Given TUI mode, there is no Model chip. (e2e)
  - F4.3: Given the Model chip, when clicked, then a popover lists "Default" first, then the agent's stored models in their stored order, with a search field. Given no stored models, it lists only "Default" and the note "Models appear after this agent has run once in UI mode". (e2e)
  - F4.4: Given a model is picked (not Default), when a card is created, then the create body has `acp_model: "<id>"` and the daemon stores it on the card. Given Default, `acp_model` is absent. (unit: `openTabCreateBody`; Rust: the stored card has `acp_model`)
  - F4.5: Given a card with `acp_model`, when its agent starts and `session/new` reports a model option offering that id, then the daemon sends `session/set_config_option` for that option and value before the first prompt is sent. (Rust: fake agent; the first prompt's echo has `config: model=<id>`)
  - F4.6: Given `acp_model` is not offered (the agent changed its list), or the agent answers the set with an error, then the daemon skips it, logs one line to stderr (as `chat/` does today), and starts the agent on its own default. The prompt is still sent. (Rust)
  - F4.7: Given the user changes agent, then the picked model resets to Default. Given the user switches back to TUI, the picked model is dropped and not sent. (unit: `createBody`)
  - F4.8: Given a TUI card, then nothing about models changes: no flag is added to its command. (unit)
  - F4.9: Given `acp_model` was applied or skipped once, then the daemon clears it from the card, so a later restart of the agent (which starts a new ACP session) does not set it again and the agent starts on its own default, as every card does today. (Rust: start, stop, start again → the second start sends no `set_config_option`)
- End-to-end test: `web/e2e/chat-ui.spec.ts`: start a UI card on the fake agent (records its models) → open New card, UI → Model chip "Default" → pick "smart" → create In progress with a prompt → the agent's first reply echoes `config: model=smart`. A fresh agent with no stored models shows only "Default" and the note. TUI → no Model chip.
- Unit tests: `recordModels` (F4.1) in NEW `web/src/app/chat/provider-models.test.ts`; F4.9 one-shot clear (start, stop, start → no second set); `openTabCreateBody` with and without a model, TUI drops it (F4.4, F4.7, F4.8) in `new-card-mode.test.ts`; Rust: create stores `acp_model` (F4.4), set before first prompt (F4.5), not offered, and set answered with an error → skipped and prompt sent (F4.6) in `src/chat/routes.rs` tests; `model_offering` unit in `src/chat/models.rs`
- Touches: `src/sessions/{mod,store}.rs`, `src/board/mod.rs` (column migration), `src/chat/{models,manager}.rs`, `web/src/app/settings/schema.ts`, NEW `web/src/app/chat/provider-models.ts` (`recordModels`), `web/src/app/chat/model-popover.tsx` (calls it), `web/e2e/fake-agent.py` and the fake in `src/chat/acp.rs` (a profile that rejects `set_config_option`; the e2e asserts the exact echo line), `web/src/app/board/{new-card.tsx,new-card-mode.ts}`, `web/e2e/chat-ui.spec.ts`, `docs/architecture.md`
- Builds: `providerModels`, `recordModels`, `acp_model` (create body, column, card), `model_offering`, `clear_acp_model`, the Model chip
- Owner: the maintainer  ·  Shared seams: see above; security-review runs (process spawning path in `chat/manager.rs`, REVIEW.md item 5)
- Not in this slice: models for TUI cards; reasoning, Fast, Ultracode before start
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Deployment

Merge only: merging into `main` updates the release PR, whose merge ships everything (docs/conventions/ai-sdlc.md § Deployment). The `acp_model` column is added by the daemon's own startup migration, with no manual step.

## Criteria coverage

| Criterion | Slice |
|---|---|
| F1.1–F1.10 | S1 |
| F2.1–F2.6 | S1 |
| F3.1–F3.4 | S2 |
| F4.1–F4.9 | S3 |

Every spec criterion is in exactly one slice.
