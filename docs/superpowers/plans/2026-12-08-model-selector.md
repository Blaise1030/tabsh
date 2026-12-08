# The chat's model selector: slice plan

- Status: draft
- Spec: docs/superpowers/specs/2026-12-08-model-selector-design.md (approved 2026-12-08, all eight open questions answered "yes" as recommended)
- Parent: none yet (tracked after approval)

```mermaid
graph LR
  S1["S1 model popover (skeleton)"] --> S2["S2 search and vendors"]
  S1 --> S3["S3 reasoning (+ kit wrapper)"]
  S3 --> S4["S4 Fast and Ultracode"]
  S4 --> S5["S5 permissions, Allow all, busy turns"]
  S5 --> S6["S6 the agent's own changes"]
```

**Order.** S1 first. S2 and S3 then run in parallel off S1 (S2 touches the rail only; S3 creates the kit wrapper the later slices use). Then S4 on S3, S5 on S4, S6 on S5. S1 keeps the old mode Select and Approvals button, and the new trigger stays disabled while a turn is open, as the old Model button is, so nothing is lost between merges; S5 removes the old controls and, in the same slice, makes the popover open during a turn with Allow all working (F6.1), so Allow all is never unreachable mid-turn. Changes made to the spec's criteria while planning (reviewed by a fresh reader, see the review notes at the end): F1.1's "and no Agent mode combobox and no Approvals button" became its own criterion **F5.8**; **F1.5** (the Permissions-only button) is built in S5; **F6.1** moved to S5; F1.18's test is a unit test of a pure `demoConfig`. The fake agents' echo of the agent's current options is one line listing every option (`config: model=…; effort=…`), built in S1 and extended by the slice that adds an option.

**Shared seams** (several slices edit them; whoever merges second rebases): `web/src/app/chat/model-popover.tsx`, `web/e2e/chat-ui.spec.ts`, `web/e2e/fake-agent.py` and the fake agent in `src/chat/acp.rs` (each slice adds its own options), `docs/architecture.md`.

## Slice 1: Open the model popover and pick a model (walking skeleton)

- Tracker: <filled in when tracked>
- Depends on: none
- Flow: user looks at the composer → sees one button with the model and its reasoning level; clicks it → sees the model list; picks one → the button shows it
- Acceptance criteria:
  - F1.1: Given a live agent advertising a model option, when the composer renders, then the toolbar has one button named "Model" showing the vendor mark, the label and a chevron. (e2e, fake agent)
  - F1.2: Given model name "Opus 5.5" and effort current name "High", when the label is computed, then it is "Opus 5.5 High". (unit: `triggerLabel`)
  - F1.3: Given the effort option's current id is `default` (Claude's sentinel), or there is no effort option, when the label is computed, then it is the model name alone. (unit)
  - F1.4: Given an agent with a mode option and no model option, when the label is computed, then it is the current mode's name. (unit; e2e with the `mode-only` fake profile)
  - F1.6: Given the button, when clicked, then a dialog named "Model" opens with focus in the "Search models" field, listing every model in the agent's order, the current one with `aria-current="true"` and a check. (e2e)
  - F1.7: Given the dialog, when the user picks a model row, then the agent receives `session/set_config_option` for the model option with that value, the dialog closes and the button shows the new name. (e2e: the fake agent echoes `config: model=<id>` on the next prompt, as today)
  - F1.8: Given the dialog, when the user presses Esc, then it closes and focus returns to the button. (e2e)
  - F1.9: Given a model row, then it shows the vendor mark from `modelBrand` (else the card agent's mark), the name, and the agent's description when it sent one. (e2e)
  - F1.10: Given a live chat, when `GET /api/sessions/{id}/chat/config` is called, then it answers `{"options": [...]}` with every select option the agent advertised, in the agent's order, each with its `role`; a card not live answers `{"options": []}`; an unknown card is 404. (Rust route test)
  - F1.11: Given a live chat with no turn open, when `POST …/chat/config` gets `{"configId", "value"}` of an advertised option and choice, then it answers 200 with the refreshed options and the agent got `session/set_config_option` with exactly those two strings. (Rust route test)
  - F1.12: Given an unknown `configId`, or a `value` the option does not offer, when `POST …/chat/config` is called, then it answers 400 and sends nothing to the agent. (Rust route test)
  - F1.13: Given a turn is open, when `POST …/chat/config` is called, then it answers 409 with the existing "Wait for the current turn to finish" text; a card not live answers as `…/chat/model` does today. (Rust route test)
  - F1.14: Given a request without the token or with a foreign Origin, then both new routes are refused like the other chat routes. (Rust test: the routes join the list in `src/state.rs:104`)
  - F1.15: Given the existing `…/chat/models`, `…/model`, `…/modes`, `…/mode` and `…/approvals` routes, then their bodies and tests are unchanged. (Rust route tests, unchanged)
  - F1.16: Given an older daemon that answers 404 to `GET …/chat/config`, when the popover loads, then it builds model and mode from `…/chat/models` and `…/chat/modes` and shows those two roles only. (unit: `legacyOptions`; e2e with the config route stubbed to 404)
  - F1.17: Given `parse_config_options`, then it assigns roles by the rules above: the first match wins, a later duplicate gets no role, a `fast` select with choices other than `off`/`on` gets none, and `type: "boolean"` entries are skipped. (Rust unit)
  - F1.18: Given the landing-page demo, when its daemon is asked `GET` or `POST …/chat/config`, then it answers with its model list as a `model` role, so the demo keeps its button, and Allow all keeps working through its `approvals` answer. (unit, settled in the plan: the answer is built by a pure `demoConfig(models)` in `web/src/demo/chat.ts`, tested in `chat.test.ts`; `daemon.ts` only calls it)
- End-to-end test: web/e2e/chat-ui.spec.ts: open a UI card on the fake agent (`full` profile) → one button "Model" with the mark, label and chevron → click: dialog "Model", focus in "Search models", four models, current checked → pick "smart" → dialog closes, button shows it, next prompt echoes `config: model=smart`. Then the `mode-only` profile (button shows the mode name) and the config route stubbed to 404 (model list still works).
- Unit tests: `triggerLabel` (F1.2, F1.3, F1.4) and `legacyOptions` (F1.16) in `config-roles.test.ts`; `demoConfig` (F1.18) in `demo/chat.test.ts`; Rust: `parse_config_options` roles (F1.17), the `GET`/`POST …/chat/config` route tests (F1.10–F1.13), the guard list (F1.14), the unchanged old-route tests (F1.15)
- Touches: `src/chat/{models,acp,manager,routes}.rs` (config list, `config`, `set_config`, the two routes; old setters become wrappers; the embedded fake gains profiles), `src/state.rs`, `src/sessions/mod.rs` (`ui_test_acp_override`: under `TABSH_TEST_ACP=1` a page-sent command that starts with `fake-agent` is kept, so a test picks a profile with `fake-agent --profile mode-only`; one Rust unit test), `web/src/app/chat/{client,panel}.ts(x)`, NEW `config-roles.ts`, NEW `model-popover.tsx` (model list part; replaces the Model popover of `select-picker.tsx`, whose mode Select stays), `web/src/demo/{chat,daemon}.ts`, `web/e2e/{chat-ui.spec.ts,fake-agent.py}`, `docs/architecture.md`
- Builds: Daemon shapes (all but the `ConfigOptions` agent event); `ChatConfigOption`, `fetchConfig`, `postConfig`, `legacyOptions`, `configRoles`, `triggerLabel`; `ModelPopover` (trigger and model list); fake profiles `full`, `models-only`, `mode-only`, `none`
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: The vendor rail, reasoning, Standard | Fast, Ultracode, Permissions and the retirement of the old mode Select and Approvals button (S2 to S5); opening the popover during a turn (S5: until then the trigger is disabled during a turn, as the old Model button is); the agent's own `config_option_update` (S6)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Slice 2: Search models and filter them by vendor

- Tracker: <filled in when tracked>
- Depends on: S1
- Flow: user types in the search field → sees fewer models; clicks a vendor in the left rail → sees that vendor's models
- Acceptance criteria:
  - F2.1: Given models "Fast", "Smart", "Claude Sonnet 4.5", "GPT-5", when the user types "son", then only "Claude Sonnet 4.5" is listed; a model's id matches too; case is ignored. (unit: `model-search.test.ts`, unchanged; e2e as today)
  - F2.2: Given a search with no match, then the list shows "No matches". (e2e, as today)
  - F2.3: Given a search, when the user presses ArrowDown then Enter, then the highlighted model is picked. (e2e, as today)
  - F2.4: Given model choices whose `modelBrand` results include two or more distinct vendors, when `providers(choices)` runs, then it returns "All" followed by one entry per vendor in first-seen order, with every unmatched model under one "Other" entry that wears the card agent's mark. (unit)
  - F2.5: Given choices that map to fewer than two vendors, when `providers(choices)` runs, then it returns an empty list and the popover shows no rail. (unit)
  - F2.6: Given a rail, when the user opens the dialog, then "All" is selected; when the user clicks a vendor, then its button has `aria-pressed="true"` and the list shows only that vendor's models, narrowed by the search text too. (e2e: the fake agent's list has Claude, GPT and unmatched models)
- End-to-end test: web/e2e/chat-ui.spec.ts: the fake agent's list (Claude, GPT and unmatched models) → rail shows All, vendors, Other → click a vendor → `aria-pressed`, only its models → type in search → narrowed too; the existing search, ArrowDown+Enter and "No matches" tests keep passing.
- Unit tests: `providers` (F2.4, F2.5) in `config-roles.test.ts`; `model-search.test.ts` unchanged (F2.1)
- Touches: `web/src/app/chat/{config-roles.ts,model-popover.tsx}`, `web/e2e/{chat-ui.spec.ts,fake-agent.py}`, `src/chat/acp.rs` (the embedded fake's model list)
- Builds: `Provider`, `providers()`, the rail
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: Favourites, ⌘1…⌘4, "Show more" (out of scope)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Slice 3: Pick a reasoning level

- Tracker: <filled in when tracked>
- Depends on: S1
- Flow: user opens the popover → sees a "Reasoning" column with the current model's name and the agent's levels; picks one → the button's label changes
- Acceptance criteria:
  - F3.1: Given an effort option, when the dialog is open, then a radio group named "Reasoning" lists the agent's levels in the agent's order with the agent's names verbatim, the current one checked, with the current model's name beside the heading. (e2e)
  - F3.2: Given the radio group, when the user picks a level, then the agent receives `set_config_option` for the effort option's own id with that value, and the button's label shows the level's name. (e2e)
  - F3.3: Given the user picked another model, when the agent's reply carries a different effort list, then the radio group shows that list. (e2e: the fake's "smart" model has different levels)
  - F3.4: Given an agent with no effort option, when the dialog is open, then there is no "Reasoning" column. (e2e, `models-only` profile)
  - F3.5: Given focus in the radio group, when the user presses ArrowDown, then the next level is focused and checked. (e2e)
- End-to-end test: web/e2e/chat-ui.spec.ts: `full` profile → radio group "Reasoning" lists the agent's levels → pick "High" → agent receives the effort option's id and value, button reads "<model> High" → pick the "smart" model → the group shows its other levels → ArrowDown moves and checks → `models-only` profile has no Reasoning column.
- Unit tests: none new: the criteria are screen behaviour and are covered by the end-to-end test (the label rule is S1's `triggerLabel`)
- Touches: NEW `web/src/app/kit/segmented-control.tsx` (kit wrapper with `data-slot`s, over `@ui-sdk/solid/segmented-control`), `web/src/app/chat/model-popover.tsx`, `web/e2e/{chat-ui.spec.ts,kit.spec.ts,fake-agent.py}`, `src/chat/acp.rs` (embedded fake: effort option), `docs/architecture.md` (`kit/` row)
- Builds: `kit/segmented-control.tsx`, the Reasoning column
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: Standard | Fast, Ultracode, Permissions
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Slice 4: Pick Standard or Fast, and turn Ultracode on

- Tracker: <filled in when tracked>
- Depends on: S3 (the kit's segmented control; the per-model option sets of the fake agents)
- Flow: user picks "Fast" → sees it selected; flips Ultracode → sees it on
- Acceptance criteria:
  - F4.1: Given a speed option, when the dialog is open, then the bottom bar shows radios "Standard" and "Fast" with the agent's current value checked. (e2e)
  - F4.2: Given the control, when the user picks "Fast", then the agent receives `set_config_option` for the speed option's id with `on`; picking "Standard" sends `off`. (e2e)
  - F4.3: Given an ultracode option, when the dialog is open, then the bottom bar shows a switch named after the option ("Ultracode"), checked when current is `on`. (e2e)
  - F4.4: Given the switch, when the user flips it, then the agent receives `set_config_option` for the option's id with `on` or `off`. (e2e)
  - F4.5: Given an agent with neither option, when the dialog is open, then the bottom bar shows neither. (e2e, `models-only` profile)
  - F4.6: Given the user picked a model whose refreshed options lack `fast`, then the control disappears. (e2e: the fake's "smart" has no `fast`)
  - F4.7: Given the option has a `description` (Claude folds "why Fast is unavailable" into it while off), then it is the control's `title`. (e2e)
- End-to-end test: web/e2e/chat-ui.spec.ts: `full` profile → bottom bar has radios Standard | Fast and a switch "Ultracode" → pick Fast → agent receives the speed option's id with `on`; Standard sends `off` → flip Ultracode → `on`/`off` → pick the "smart" model → Fast control gone → the option's description is the control's `title` → `models-only` shows neither.
- Unit tests: none new: screen behaviour, covered by the end-to-end test
- Touches: `web/src/app/chat/model-popover.tsx` (the bottom bar), `web/e2e/{chat-ui.spec.ts,fake-agent.py}`, `src/chat/acp.rs` (embedded fake: `fast` and `ultracode`)
- Builds: the bottom bar: Standard | Fast and the Ultracode `Switch`
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: the Permissions button that shares the bar (S5)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Slice 5: Change permissions and Allow all from the popover, also during a turn

- Tracker: <filled in when tracked>
- Depends on: S4 (which is on S3 and S1)
- Flow: user clicks the "Ask" button in the bottom bar → sees a "Permissions" popover with one icon segment per mode and the current mode's caption; picks one → the button and caption change
- Acceptance criteria:
  - F1.5: Given an agent that advertises neither model nor mode, or a chat not live yet, when the composer renders, then the button shows, labelled "Permissions", and its dialog holds only the bottom bar with the Allow all switch. (e2e, `none` profile) *This keeps Allow all reachable for every agent, as the Approvals button is today.*
  - F5.1: Given a mode option, when the dialog is open, then the bottom bar's right side shows a button named "Permissions" whose text is the current mode's name, with that mode's icon. (e2e; in the `mode-only` profile the mode name shows twice, on the trigger and here, which is intended)
  - F5.2: Given the button, when clicked, then a popover titled "Permissions" opens with radios, one per advertised mode (name = the mode's name, icon from `modeIcon`), the current one checked, and a caption holding the current mode's `description`, none when it has none. (e2e)
  - F5.3: Given the segments, when the user picks one, then the agent receives `set_config_option` for the mode option's id with that value, and the button text and caption change. (e2e)
  - F5.4: Given the Permissions popover, then it holds a switch "Allow all permission requests": on answers each permission request as allow without showing it, off lets the next one wait. (e2e: the existing "Allow all answers permission requests without asking" flow, moved to the switch)
  - F5.5: Given Allow all is on, then the composer's trigger wears the shield-off icon and has `data-auto="true"` (the hook for the test), so the state shows in the toolbar without opening anything. (e2e)
  - F5.6: Given the Permissions popover is open inside the dialog, when the user presses Esc, then only the Permissions popover closes; when the user clicks inside it, then the dialog stays open. (e2e)
  - F5.7: Given a mode id or name matching `bypass`, `full` or `yolo` as a whole word, then `modeIcon` returns `shieldOff`; every other result is as today. (unit: `mode-icon.test.ts`)
  - F5.8: Given a live agent advertising a model option, when the composer renders, then the toolbar has no "Agent mode" combobox and no "Approvals" button. (e2e, fake agent) *Split from F1.1 by the plan: the old controls stay until the Permissions popover that replaces them exists.*
  - F6.1: Given a turn is open, when the user clicks the button, then the dialog opens; the model rows, reasoning radios, Standard | Fast, Ultracode and mode segments are disabled with the hint "Wait for the current turn to finish"; the Allow all switch is enabled. (e2e: a `slow` prompt, as the fake agent has today)
- End-to-end test: web/e2e/chat-ui.spec.ts: `full` profile → bottom-bar button "Permissions" shows the mode name and icon → click: popover with Ask/Code/Plan radios and the caption → pick Plan → agent receives the mode option's id, button and caption change → Esc closes only the popover; a click inside keeps the dialog → switch "Allow all permission requests" on → the trigger wears shield-off with `data-auto="true"` and a permission request is answered without asking (the existing flow, moved) → send the `slow` prompt and open the popover: model rows, reasoning, Standard | Fast, Ultracode and mode segments are disabled with the hint, Allow all is enabled → the old "Agent mode" combobox and "Approvals" button are gone → `none` profile: trigger "Permissions" with only the switch.
- Unit tests: `modeIcon` (F5.7) in `mode-icon.test.ts`, whose three expectations change from `bot` to `shieldOff`
- Touches: `web/src/app/chat/{model-popover.tsx,panel.tsx,mode-icon.ts}`; DELETES `select-picker.tsx` and `approvals-toggle.tsx`; `web/e2e/chat-ui.spec.ts` (the mode and Approvals tests move), `docs/architecture.md`
- Builds: the Permissions button and nested popover, Allow all inside it, `shieldOff` in `ModeIcon`
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: the agent's own mode changes (S6)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Slice 6: See the changes the agent makes itself

- Tracker: <filled in when tracked>
- Depends on: S5
- Flow: the agent changes its own mode → sees it after the turn
- Acceptance criteria:
  - F6.2: Given the agent sends `config_option_update` with the card's ACP session id, when `GET …/chat/config` is called, then it reflects the update. (Rust route test, embedded fake agent)
  - F6.3: Given the agent sends `config_option_update` with another ACP session id (a subagent's), when `GET …/chat/config` is called, then it is unchanged. (Rust route test)
  - F6.4: Given a turn ends, when the client reloads the config, then the button and the Permissions caption show what the agent now reports. (e2e: the fake prompt `flip mode` changes the mode and sends the update)
  - F6.5: Given a `config_option_update`, then the transcript holds the same `unknown` chunk it holds today. (Rust unit)
- End-to-end test: web/e2e/chat-ui.spec.ts: send the `flip mode` prompt → when the turn ends the button and the Permissions caption show the agent's new mode.
- Unit tests: Rust: `config_option_update` for the card's session updates `GET …/chat/config` (F6.2), for another session id leaves it unchanged (F6.3), and the transcript still holds the `unknown` chunk (F6.5)
- Touches: `src/chat/{acp,manager}.rs` (`AcpEvent::ConfigOptions`, `apply_event`), `web/src/app/chat/model-popover.tsx` (reload when a turn ends), `web/e2e/{chat-ui.spec.ts,fake-agent.py}`, `src/chat/acp.rs` (embedded fake: `flip mode`, a foreign-session update)
- Builds: `AcpEvent::ConfigOptions`
- Owner: the maintainer  ·  Shared seams: the list above
- Not in this slice: nothing: last slice
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green (each PR states the committed build's file count and bytes before and after), and the PR links this item

## Deployment

Merge only: merging updates the release PR, and the release workflow publishes everything; there are no manual steps (`docs/conventions/ai-sdlc.md`, Deployment). One note for the release: the hosted app (`tabsh.cc`) deploys with the release too, and F1.16 keeps it working against an older local daemon.

## Criteria coverage

| Criterion | Slice |
|---|---|
| F1.1 | S1 |
| F1.2 | S1 |
| F1.3 | S1 |
| F1.4 | S1 |
| F1.5 | S5 |
| F1.6 | S1 |
| F1.7 | S1 |
| F1.8 | S1 |
| F1.9 | S1 |
| F1.10 | S1 |
| F1.11 | S1 |
| F1.12 | S1 |
| F1.13 | S1 |
| F1.14 | S1 |
| F1.15 | S1 |
| F1.16 | S1 |
| F1.17 | S1 |
| F1.18 | S1 |
| F2.1 | S2 |
| F2.2 | S2 |
| F2.3 | S2 |
| F2.4 | S2 |
| F2.5 | S2 |
| F2.6 | S2 |
| F3.1 | S3 |
| F3.2 | S3 |
| F3.3 | S3 |
| F3.4 | S3 |
| F3.5 | S3 |
| F4.1 | S4 |
| F4.2 | S4 |
| F4.3 | S4 |
| F4.4 | S4 |
| F4.5 | S4 |
| F4.6 | S4 |
| F4.7 | S4 |
| F5.1 | S5 |
| F5.2 | S5 |
| F5.3 | S5 |
| F5.4 | S5 |
| F5.5 | S5 |
| F5.6 | S5 |
| F5.7 | S5 |
| F5.8 | S5 |
| F6.1 | S5 |
| F6.2 | S6 |
| F6.3 | S6 |
| F6.4 | S6 |
| F6.5 | S6 |

## Review notes

A reader with no context read this plan against the spec and the code. Fixed: Allow all could have been unreachable mid-turn between S5 and S6 (F6.1 moved into S5, and S1 keeps its trigger disabled during a turn); the e2e profiles could not be chosen per test because `ui_test_acp_override` replaces the page's command (S1 changes it); S4 and S5 needed the kit wrapper S3 builds (the chain is now S1, S3, S4, S5, S6); the fake agents' echo line is defined in S1. Confirmed in code: the old Model popover and the mode Select are separate components (`ModelSelector`, `ModeSelect`, sharing only `chatSelect`), so S1 can replace one and keep the other. **Left for the owner:** S1 is large (Rust roles and two routes, the client, the popover, the demo, the legacy fallback, the fake profiles). The reader's smaller split is S1a (the new popover on the old `…/chat/models` routes, web only) then S1b (the config route, roles and the label with reasoning); it costs a throwaway wiring in S1a. Recommended: keep S1 as one slice.
