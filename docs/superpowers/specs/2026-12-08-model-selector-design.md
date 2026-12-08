# The chat's model selector, redesigned

- Status: approved (2026-12-08), all eight open questions answered "yes" as recommended
- Tracker: none yet (the plan creates the slice issues)
- Areas:
  - `src/chat/` (`models.rs`, `acp.rs`, `manager.rs`, `routes.rs`), `src/state.rs` (the guard's route list)
  - `web/src/app/chat/` (`client.ts`, `panel.tsx`, `select-picker.tsx`, `approvals-toggle.tsx`, `mode-icon.ts`; NEW `config-roles.ts`, `model-popover.tsx`; `model-search.ts` and `model-brand.ts` are reused as they are)
  - `web/src/app/kit/` (NEW `segmented-control.tsx`), `web/src/demo/daemon.ts`
  - `web/e2e/` (`chat-ui.spec.ts`, `fake-agent.py`) and the fake agent embedded in `src/chat/acp.rs`
  - `docs/architecture.md` (the two `chat/` rows, the `kit/` row, the pure-files list)

## Decision needed

**Approve building only what agents report.** The target is a single composer button (e.g. "Opus 5.5 High") that opens one popover: a provider rail, a model search and list, a Reasoning column, a Standard | Fast control, an Ultracode toggle, and a Permissions button that opens a small popover of icon segments with a caption. Some of that has real data behind it, some does not. This spec builds the first and drops the second; it never draws a control the agent did not offer.

| Part of the target | Real data? | In this spec |
|---|---|---|
| One trigger, "Opus 5.5 High" | Yes: current model name + current reasoning level | In (F1) |
| Model list, search, check on the current one | Yes: the agent's `model` option (already used) | In (F1, F2) |
| Provider rail | Partly: the vendor is inferred from the model's id and name (`model-brand.ts`, already used). A one-vendor agent (Claude, Codex) gets no rail | In, shown only with 2+ vendors (F2, Q2) |
| Reasoning column with the model's name | Yes: the agent's `thought_level` option; the levels and names are the agent's own (Claude says "Xhigh", not "Extra High") | In (F3) |
| "Default" tag on Medium | No. Claude sends a real row named "Default"; a "recommended" tag needs a JetBrains-only capability we do not advertise | Out: we show the agent's own rows |
| Standard \| Fast | Yes, Claude only, only on models that support it: option `fast` | In, when advertised (F4) |
| Ultracode | Yes, Claude only, only on models that support it: option `ultracode` | In, when advertised (F4) |
| Permissions: segments and caption | Yes, but the count and names are the agent's own modes (Claude: 3 to 5, Codex: 4); the caption is the mode's `description` | In, one segment per advertised mode (F5) |
| Favourites star | No agent data; new app state | Out (Q3) |
| ⌘1…⌘4 chips | Not agent data; ⌘1–⌘9 belong to the browser and `keys.ts` forbids them | Out (Q1) |
| "Show more" | Invented truncation | Out (Q4) |
| Meta and other vendors without an icon | No icon, no inference rule | Out: an unmatched model wears the card agent's mark |

**Real forks:** Q1 to Q4 (what to leave out or build). **Built in, answer only if you disagree:** Q5 to Q8. Replying "yes to all" accepts every recommendation.

## Terms

- **ACP:** the Agent Client Protocol, JSON-RPC over an agent's stdio, which the daemon speaks to UI-mode cards (`docs/architecture.md`, `chat/`).
- **Card id / ACP session id:** the card's id is in every URL (`/api/sessions/{id}`). The ACP session id is the agent's own id for its conversation (`live.acp_session_id`); an agent's subagents have their own.
- **Option, role:** an ACP *config option* is one setting the agent advertises (a select with choices). A *role* is what tabsh uses it for: `model`, `effort`, `speed`, `ultracode` or `mode`.
- **The card agent's mark:** the icon of the card's provider (Claude, Codex…), from `providerIcon` in `ui/icons.tsx`.
- **The kit:** `web/src/app/kit/`, the app's building blocks, over the UI SDK. **The guard:** the one access check on every daemon route (`web/guard.rs`). **`UiChunk`:** the locked shape of a chat event (`chat/normalize.rs`).

## Problem

Today the composer toolbar holds three separate controls (`web/src/app/chat/panel.tsx:329-337`): a mode Select, a Model popover and an Approve / Allow all button. What I found:

1. **The daemon keeps two of the agent's options and drops the rest.** `src/chat/models.rs` (`parse_config_options`, line 36) keeps `model` and `mode`. The real agents report more (evidence in Appendix A): Claude sends `effort`, `fast` and `ultracode`; Codex sends `reasoning_effort`. Reasoning, speed and ultracode have real data that tabsh throws away.
2. **"Approve / Allow all" is not the agent's mode.** It is a daemon flag that answers permission requests as allow (`manager.rs:961-982`), per card, in memory, reset when the agent restarts. Its relation to the agent's own Bypass / Full access mode is invisible.
3. **Changes the agent makes itself are lost.** Claude flips the mode when you exit plan mode and sends `config_option_update`. `parse_update` (`src/chat/acp.rs:142`) sends it to `Unknown`, and `LiveChat.config` (`manager.rs:79`) changes only on our own `set_config_option` reply (`manager.rs:1034-1046`), so the picker shows a stale mode. A subagent's session also sends a one-option `config_option_update`; it must never overwrite the card's.
4. **One button must not lock Allow all.** The Model trigger is disabled during a turn (`select-picker.tsx:161`), right for model and mode (the daemon answers 409, `manager.rs:1008-1015`). The Approvals button is not disabled then, and its main use is a permission request that arrives mid-turn.
5. **Not run against a real agent.** There are no credentials and no `node_modules` here. See "Could not verify".

## Flows

Role rules (settled once, in the daemon, F1.17): per option, the first matching role wins, checked in the order `model`, `mode`, `effort`, `speed`, `ultracode`; a role belongs to the first option in the agent's order that matches it. `model` and `mode` match as `is_option` does today (id, category or name); `effort` is category `thought_level`; `speed` is category `speed` or id `fast`; `ultracode` is id `ultracode`. A `speed` or `ultracode` option counts only when its choices are exactly `off` and `on` (what an agent sends a client that does not advertise boolean options). An option with no role is not shown.

Labels: lists the agent owns (models, reasoning levels, modes) use the agent's names verbatim; the on/off controls use fixed words, "Standard" and "Fast" for speed (the agent names only the toggle, "Fast mode"), the option's own name for Ultracode, and "Allow all permission requests" for the daemon's own flag.

### F1: One button opens the model popover (walking skeleton)

`user looks at the composer → sees one button with the model and its reasoning level; clicks it → sees the model list; picks one → the button shows it`

Acceptance criteria:
- F1.1: Given a live agent advertising a model option, when the composer renders, then the toolbar has one button named "Model" showing the vendor mark, the label and a chevron. (e2e, fake agent)
- F1.2: Given model name "Opus 5.5" and effort current name "High", when the label is computed, then it is "Opus 5.5 High". (unit: `triggerLabel`)
- F1.3: Given the effort option's current id is `default` (Claude's sentinel), or there is no effort option, when the label is computed, then it is the model name alone. (unit)
- F1.4: Given an agent with a mode option and no model option, when the label is computed, then it is the current mode's name. (unit; e2e with the `mode-only` fake profile)
- F1.5: Given an agent that advertises neither model nor mode, or a chat not live yet, when the composer renders, then the button shows, labelled "Permissions", and its dialog holds only the bottom bar with the Allow all switch. (e2e, `none` profile) *This keeps Allow all reachable for every agent, as the Approvals button is today.*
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

### F2: Search and vendors

`user types in the search field → sees fewer models; clicks a vendor in the left rail → sees that vendor's models`

Acceptance criteria:
- F2.1: Given models "Fast", "Smart", "Claude Sonnet 4.5", "GPT-5", when the user types "son", then only "Claude Sonnet 4.5" is listed; a model's id matches too; case is ignored. (unit: `model-search.test.ts`, unchanged; e2e as today)
- F2.2: Given a search with no match, then the list shows "No matches". (e2e, as today)
- F2.3: Given a search, when the user presses ArrowDown then Enter, then the highlighted model is picked. (e2e, as today)
- F2.4: Given model choices whose `modelBrand` results include two or more distinct vendors, when `providers(choices)` runs, then it returns "All" followed by one entry per vendor in first-seen order, with every unmatched model under one "Other" entry that wears the card agent's mark. (unit)
- F2.5: Given choices that map to fewer than two vendors, when `providers(choices)` runs, then it returns an empty list and the popover shows no rail. (unit)
- F2.6: Given a rail, when the user opens the dialog, then "All" is selected; when the user clicks a vendor, then its button has `aria-pressed="true"` and the list shows only that vendor's models, narrowed by the search text too. (e2e: the fake agent's list has Claude, GPT and unmatched models)

### F3: Reasoning

`user opens the popover → sees a "Reasoning" column with the current model's name and the agent's levels; picks one → the button's label changes`

Acceptance criteria:
- F3.1: Given an effort option, when the dialog is open, then a radio group named "Reasoning" lists the agent's levels in the agent's order with the agent's names verbatim, the current one checked, with the current model's name beside the heading. (e2e)
- F3.2: Given the radio group, when the user picks a level, then the agent receives `set_config_option` for the effort option's own id with that value, and the button's label shows the level's name. (e2e)
- F3.3: Given the user picked another model, when the agent's reply carries a different effort list, then the radio group shows that list. (e2e: the fake's "smart" model has different levels)
- F3.4: Given an agent with no effort option, when the dialog is open, then there is no "Reasoning" column. (e2e, `models-only` profile)
- F3.5: Given focus in the radio group, when the user presses ArrowDown, then the next level is focused and checked. (e2e)

### F4: Standard | Fast and Ultracode

`user picks "Fast" → sees it selected; flips Ultracode → sees it on`

Acceptance criteria:
- F4.1: Given a speed option, when the dialog is open, then the bottom bar shows radios "Standard" and "Fast" with the agent's current value checked. (e2e)
- F4.2: Given the control, when the user picks "Fast", then the agent receives `set_config_option` for the speed option's id with `on`; picking "Standard" sends `off`. (e2e)
- F4.3: Given an ultracode option, when the dialog is open, then the bottom bar shows a switch named after the option ("Ultracode"), checked when current is `on`. (e2e)
- F4.4: Given the switch, when the user flips it, then the agent receives `set_config_option` for the option's id with `on` or `off`. (e2e)
- F4.5: Given an agent with neither option, when the dialog is open, then the bottom bar shows neither. (e2e, `models-only` profile)
- F4.6: Given the user picked a model whose refreshed options lack `fast`, then the control disappears. (e2e: the fake's "smart" has no `fast`)
- F4.7: Given the option has a `description` (Claude folds "why Fast is unavailable" into it while off), then it is the control's `title`. (e2e)

### F5: Permissions

`user clicks the "Ask" button in the bottom bar → sees a "Permissions" popover with one icon segment per mode and the current mode's caption; picks one → the button and caption change`

Acceptance criteria:
- F5.1: Given a mode option, when the dialog is open, then the bottom bar's right side shows a button named "Permissions" whose text is the current mode's name, with that mode's icon. (e2e; in the `mode-only` profile the mode name shows twice, on the trigger and here, which is intended)
- F5.2: Given the button, when clicked, then a popover titled "Permissions" opens with radios, one per advertised mode (name = the mode's name, icon from `modeIcon`), the current one checked, and a caption holding the current mode's `description`, none when it has none. (e2e)
- F5.3: Given the segments, when the user picks one, then the agent receives `set_config_option` for the mode option's id with that value, and the button text and caption change. (e2e)
- F5.4: Given the Permissions popover, then it holds a switch "Allow all permission requests": on answers each permission request as allow without showing it, off lets the next one wait. (e2e: the existing "Allow all answers permission requests without asking" flow, moved to the switch)
- F5.5: Given Allow all is on, then the composer's trigger wears the shield-off icon and has `data-auto="true"` (the hook for the test), so the state shows in the toolbar without opening anything. (e2e)
- F5.6: Given the Permissions popover is open inside the dialog, when the user presses Esc, then only the Permissions popover closes; when the user clicks inside it, then the dialog stays open. (e2e)
- F5.7: Given a mode id or name matching `bypass`, `full` or `yolo` as a whole word, then `modeIcon` returns `shieldOff`; every other result is as today. (unit: `mode-icon.test.ts`)
- F5.8: Given a live agent advertising a model option, when the composer renders, then the toolbar has no "Agent mode" combobox and no "Approvals" button. (e2e, fake agent) *Split from F1.1 by the plan: the old controls stay until the Permissions popover that replaces them exists.*

### F6: Busy turns and changes the agent makes

`user opens the popover during a turn → sees the agent-backed controls disabled and Allow all working; the agent changes its own mode → sees it after the turn`

Acceptance criteria:
- F6.1: Given a turn is open, when the user clicks the button, then the dialog opens; the model rows, reasoning radios, Standard | Fast, Ultracode and mode segments are disabled with the hint "Wait for the current turn to finish"; the Allow all switch is enabled. (e2e: a `slow` prompt, as the fake agent has today)
- F6.2: Given the agent sends `config_option_update` with the card's ACP session id, when `GET …/chat/config` is called, then it reflects the update. (Rust route test, embedded fake agent)
- F6.3: Given the agent sends `config_option_update` with another ACP session id (a subagent's), when `GET …/chat/config` is called, then it is unchanged. (Rust route test)
- F6.4: Given a turn ends, when the client reloads the config, then the button and the Permissions caption show what the agent now reports. (e2e: the fake prompt `flip mode` changes the mode and sends the update)
- F6.5: Given a `config_option_update`, then the transcript holds the same `unknown` chunk it holds today. (Rust unit)

## Approach

**Chosen.** The daemon parses every select option the agent advertises once, tags each with a role, and serves them through one read and one write route; the web draws one popover from the roles. A role the agent did not advertise draws nothing. The agent's own `config_option_update` keeps the daemon's copy fresh. The old model/mode/approvals routes stay, so a newer app still works against an older daemon (F1.16) and the old routes keep their tests.

**Rejected.**
- *Draw the whole target and fake the rest* (a fixed 4-segment permissions row, a Default tag on Medium, fixed Low…Max levels): a control the agent cannot honour fails silently, and a safety control that does not match the agent's real modes is worse than none.
- *One route per role* (`/chat/effort`, `/chat/fast`…): route sprawl with a validation each; one `configId`/`value` pair checked against what the agent advertised does it once.
- *Advertise boolean config options* so agents send real booleans: the parser, the wire and the client then need two shapes, and `speed` is an unstable ACP category. The `on`/`off` select Claude already sends is enough.
- *Match roles in the web as well as the daemon:* two matchers drift; the daemon already has one (`is_option`), so it tags the role and the web reads it.
- *Show a model's levels before picking it:* the agent reports levels only for its current model (the per-model list is JetBrains-AIR `_meta`, sent only to AIR clients). The Reasoning column always belongs to the current model; picking another refreshes it (F3.3).
- *Merge Allow all into the mode:* it is a daemon flag that works for agents with no bypass mode, so it stays its own switch inside Permissions.
- *Retire the old routes:* a hosted app against an older daemon, or an old cached app against a newer one, still calls them. The cost of keeping them is small, since the old setters become wrappers.

### Daemon shapes

```rust
// src/chat/models.rs
pub(crate) struct SelectConfig {                    // CHANGED: was config_id/current/options
    pub config_id: String,
    pub name: String,                               // NEW
    pub description: Option<String>,                // NEW
    pub category: Option<String>,                   // NEW
    pub role: Option<Role>,                         // NEW
    pub current: String,
    pub options: Vec<ModelChoice>,                  // ModelChoice unchanged
}
pub(crate) enum Role { Model, Effort, Speed, Ultracode, Mode }   // NEW, serde lowercase

pub(crate) struct ConfigOptions(pub Vec<SelectConfig>);          // CHANGED: one list, agent order
impl ConfigOptions {
    pub fn model(&self) -> Option<&SelectConfig>;   // CHANGED: found by role; same for mode()
}
// parse_config_options(&Value) -> ConfigOptions    // CHANGED: assigns roles (F1.17), skips boolean entries
```

```rust
// src/chat/acp.rs
pub(crate) enum AcpEvent {
    ConfigOptions { session_id: String, options: Value },   // NEW: session/update config_option_update
}
// parse_update: "config_option_update" => AcpEvent::ConfigOptions   // CHANGED
```

```rust
// src/chat/manager.rs
pub(crate) fn config(&self, session_id: &str) -> Option<Vec<SelectConfig>>;          // NEW
pub(crate) async fn set_config(&self, session_id: &str, config_id: &str, value: &str)
    -> ChatResult<Vec<SelectConfig>>;                                                // NEW
// set_select's checks (live, no open turn, id and value advertised, patch `current` when the
// agent does not echo configOptions). set_model/set_mode become wrappers over set_config.  // CHANGED
// apply_event: ConfigOptions replaces live.config only when its session_id is live.acp_session_id;
// to_chunks still yields UiChunk::Unknown for it.                                       // CHANGED
```

```rust
// src/chat/routes.rs, behind the guard, and added to the guard test in src/state.rs
.route("/api/sessions/{id}/chat/config", get(config).post(set_config))               // NEW
struct SetConfig { config_id: String, value: String }   // camelCase on the wire: configId, value
```

`initialize` keeps `"clientCapabilities": {}` (`acp.rs:430`), so agents send selects, not booleans.

### Web shapes

```ts
// client.ts
export interface ChatConfigOption {                                                    // NEW
  id: string; name: string; description?: string; category?: string;
  role?: 'model' | 'effort' | 'speed' | 'ultracode' | 'mode';
  current: string; options: { id: string; name: string; description?: string }[];
}
export async function fetchConfig(sessionId: string): Promise<ChatConfigOption[]>;    // NEW
export async function postConfig(sessionId: string, configId: string, value: string): Promise<ChatConfigOption[]>; // NEW
export function legacyOptions(models: ChatSelect | null, modes: ChatSelect | null): ChatConfigOption[]; // NEW (F1.16)

// config-roles.ts (NEW, pure; joins the architecture doc's list of files node --test loads)
export interface ConfigRoles {
  model: ChatConfigOption | null; effort: ChatConfigOption | null;
  speed: ChatConfigOption | null; ultracode: ChatConfigOption | null; mode: ChatConfigOption | null;
}
export function configRoles(options: ChatConfigOption[]): ConfigRoles;               // picks by `role`
export function triggerLabel(roles: ConfigRoles): string | null;                     // F1.2-F1.4
export interface Provider { id: string; label: string; brand: ModelBrand | null; choices: ChatConfigOption['options'] }
export function providers(choices: ChatConfigOption['options']): Provider[];         // F2.4, F2.5

// mode-icon.ts
export type ModeIcon = 'shieldOff' | 'bot' | 'map' | 'shield' | 'neutral';           // CHANGED: + 'shieldOff'
```

`model-popover.tsx` (NEW) exports `ModelPopover(props: { sessionId; busy; active; agentCommand?; onError })` and replaces `select-picker.tsx` and `approvals-toggle.tsx`, which are deleted (Allow all's fetch and post move into it). `panel.tsx` mounts it in place of the three controls; `Composer` is unchanged. It keeps what `select-picker.tsx` does today: wake the agent only for the card on screen (`ensureChat`), poll until options appear, reload when a turn ends.

Layout: a kit `Popover`; inside, an optional rail, the kit `Command` (search and list), the Reasoning radios, and a bottom bar with Standard | Fast, a kit `Switch` for Ultracode and the Permissions button, which opens a nested kit `Popover` holding the mode radios, the caption and the Allow all `Switch`. All four radio groups use one new kit wrapper, `kit/segmented-control.tsx`, over `@ui-sdk/solid/segmented-control` (shipped by the pinned 0.1.0-beta.24: `SegmentedControl`, `SegmentedControlItem`, and a `SegmentedControlOrientation` type, so vertical is supported), with the `data-slot`s `e2e/kit.spec.ts` checks. No new icon is needed: the rail uses the existing `claude`, `openai`, `gemini` and `cursor` marks, the rest are the existing check, chevron, shield, shield-off, bot and map. This spec does not depend on the Hugeicons change.

Nesting is the riskiest part (outer dismiss, Esc order); F5.6 makes it a test. Fallback if it fails: Permissions becomes an in-place second view of the same dialog, and F5.2's "popover" becomes "panel" (Q7).

### Fake agents and profiles

Both fakes (`web/e2e/fake-agent.py`, and the copy in `src/chat/acp.rs:690-810`) gain the options below, chosen by an argument in the stored ACP command (`fake-agent --profile models-only`). Today `ui_test_acp_override` (`src/sessions/mod.rs:282`) replaces any command the page sends under `TABSH_TEST_ACP=1`, so it changes to keep a page-sent command that starts with `fake-agent` (test-only). `full` is the default.

| Profile | Options |
|---|---|
| `full` | `model` (the four today; "smart" has other effort levels and no `fast`), `effort`, `fast`, `ultracode`, `mode` (Ask, Code, Plan) |
| `models-only` | `model` |
| `mode-only` | `mode` |
| `none` | no `configOptions` |

The prompt `flip mode` makes the agent change its mode and send `config_option_update`; another sends one for a different ACP session id.

## Keyboard

- The search field keeps today's behaviour: arrows and Enter pick, Esc closes the dialog (`select-picker.tsx:187-190`).
- **⌘1…⌘4: not built.** `web/src/app/settings/keys.ts:158-170` lists `meta+Digit1`…`Digit9` in `RESERVED_MAC` ("Your browser or terminal already uses that"): ⌘1–⌘9 switch browser tabs, the page never sees them, and `comboProblem` refuses to bind them. No binding uses a digit (a search of `web/src/app` finds only that list). The target's chips would show a shortcut that does not fire (Q1).
- No global shortcut opens the popover; `keys.ts` is untouched.
- Tab order in the dialog: search, model list, rail, Reasoning, Standard | Fast, Ultracode, Permissions. (e2e)

## Accessibility

- The trigger is a button with `aria-label` "Model" (as today; "Permissions" when the agent has no model, F1.5); its visible text is the label.
- The dialog is the kit `PopoverContent` with `aria-label="Model"` and `initialFocus="input"`; the list stays the kit `Command` (combobox, listbox, `option`s, `aria-current`), so today's screen-reader behaviour holds.
- Rail: buttons with `aria-pressed` and `aria-label` = the vendor name, since icons alone say nothing.
- Reasoning, Standard | Fast and the Permissions modes are `radiogroup`s of `radio`s with arrow-key movement; Reasoning is labelled "Reasoning", the Permissions popover is titled through `PopoverTitle`, and the caption is tied to its radiogroup with `aria-describedby`.
- A control disabled during a turn keeps `title` "Wait for the current turn to finish" and `aria-disabled`.

## Tests that assert today's behaviour

| Test | Asserts today | Changes? |
|---|---|---|
| `web/e2e/chat-ui.spec.ts:65-67`, `:104` | The Model button contains "Fast"; an svg shows | No (the trigger keeps the mark, the name and a chevron) |
| `chat-ui.spec.ts:141-182` | An "Agent mode" combobox lists Ask/Code/Plan with icons; the Model dialog lists four options and picks one | **Yes**: the mode half moves to the Permissions popover (F5.2, F5.3); the model half stays |
| `chat-ui.spec.ts:187-231` | Search narrows, arrows and Enter pick, "No matches", Esc closes and refocuses | No |
| `chat-ui.spec.ts:246-266` | A button "Approvals" toggles "Approve" / "Allow all" | **Yes**: it becomes the Allow all switch in Permissions (F5.4) |
| any test of the trigger disabled during a turn | none exists (searched `web/e2e/chat-*.spec.ts` for "Wait for the current turn" and `toBeDisabled`) | F6.1 adds one |
| `web/src/app/chat/mode-icon.test.ts` | `bypassPermissions`, `full-access`, `yolo` → `bot` | **Yes**: those three → `shieldOff` (F5.7) |
| `model-search.test.ts`, `model-brand.test.ts`, `client.test.ts` | Pure helpers, SSE parsing | No (new tests sit beside them) |
| `src/chat/models.rs` tests; `routes.rs` tests of `…/models`, `…/model`, `…/modes`, `…/mode`, `…/approvals`; the tests that use the embedded fake agent in `acp.rs` | Today's parsing and routes | No change in behaviour: `model()` and `mode()` keep their answers (F1.15); call sites that read the old `model` and `mode` fields change mechanically |
| `src/state.rs:104` (guard route list) | Which routes need the token | **Yes**: two entries added |
| `web/e2e/kit.spec.ts` | Every kit part has a `data-slot` | **Yes**: covers the new wrapper |

## Bundle impact

The committed build is `src/app-assets/`: 65 files, 2,398,503 bytes at this commit (`find` and `stat`). The 100 files / 4 MB ceiling and its test (`web/src/app/ui/assets-size.test.ts`) that this work was briefed with are not in the repo at this commit, so nothing enforces it. No dependency is added; the new code is one component, one pure module and one kit wrapper in the chat chunk that `ui/app.tsx` loads through `later`, plus the SDK's segmented-control module. I estimate under 20 KB minified (unmeasured; I could not build). Each slice's PR states the file count and byte total before and after, and a PR that crosses 100 files or 4 MB stops for the owner.

## Security

No process spawning, file access, or change to the guard, token or CSP. The new routes sit behind the guard. The write forwards to the agent only a `configId` and `value` the agent itself advertised (F1.12), never a client string; agent text (names, descriptions, the caption) is drawn as text (`ui/no-markup.test.ts` still applies). Allow all keeps today's meaning (a per-card flag, reset when the agent restarts); F5.5 makes it more visible, not stickier.

## Could not verify

- A **real** agent: no credentials. Every claim about Claude and Codex comes from their source (Appendix A), not a run. The stock command is unpinned (`npx --yes`), so a newer adapter may differ.
- **Cursor** (`cursor-agent acp`) and **OpenCode** (`opencode acp`, `schema.ts:50,56`): not installed, source not read. If they report only `model` and `mode`, they get the model list and Permissions: the intended degradation. Whether either mixes vendors in one list (which lights the rail) is unknown.
- The kit's popover nesting and the SDK's radio behaviour (needs a built app).
- The bundle's size change.
- Whether `speed` becomes a stable ACP category under another name; the role matches `id === "fast"` too.

## Out of scope

- Favourites (Q3); ⌘1…⌘4 and any shortcut that opens or drives the popover (Q1); "Show more" (Q4).
- A mark for a vendor we have no icon for (Meta, Mistral…): such models wear the card agent's mark.
- Using ACP select *groups* as vendors (nothing known sends them; vendors come from `modelBrand`).
- Showing another model's reasoning levels before picking it.
- A generic list for options with no role.
- Remembering the model, reasoning, speed or mode across an agent restart (today the agent's default returns; unchanged), and changing Allow all's reset-on-restart rule.
- The legacy `session/set_model` / `session/set_mode` methods and `models` / `modes` in `session/new`.
- Removing the old `…/chat/models|model|modes|mode` routes.
- The Hugeicons change.

## Open questions

1. **Shortcuts.** Build no ⌘1–⌘4 chips? *Recommended: yes, none.* ⌘1–⌘9 are browser tab keys and `keys.ts` forbids them. An option is ⌥1–⌥4 handled only while the popover is open; I have not checked every browser for Alt+digit tab switching (Firefox on Linux does it), so I would not ship it unchecked.
2. **Provider rail.** Build it now, hidden unless the agent's models span 2+ vendors? *Recommended: yes.* It is one small pure function plus a column that costs nothing when unused. The case against: no stock agent known to me mixes vendors yet, so today nobody sees it; if you prefer to follow the "only what agents report" rule strictly, defer F2.4-F2.6.
3. **Favourites.** Skip the star and Favourites view? *Recommended: yes.* It needs a saved list in settings, a way to edit it and a rule for ids that vanish; its own spec.
4. **Show more.** List every model the agent reports in a scrolling list? *Recommended: yes.* Truncation hides the model a user is looking for.
5. **Allow all inside Permissions** (built in): a switch in the Permissions popover, shield-off on the trigger while on. *Recommended: yes.* The cost is that turning it on takes three clicks where today it takes one, in exchange for one button; the trigger's shield-off keeps the state visible. Dropping it would lose behaviour for agents with no bypass mode.
6. **Reasoning "Default"** (built in): show the agent's own rows, including Claude's "Default", and no tag on Medium. *Recommended: yes.* The tag needs a capability we do not advertise and would be tabsh guessing.
7. **Hide `default` on the trigger** (built in): "Opus 5.5" rather than "Opus 5.5 Default". *Recommended: yes.* And Permissions as a nested popover, falling back to an in-place view if F5.6 cannot pass. *Recommended: yes.*
8. **Old-daemon fallback** (built in, F1.16): a hosted app (`tabsh.cc`) talking to an older local daemon falls back to the old model and mode routes, so against an old daemon it shows those two roles only (no reasoning, speed or ultracode). *Recommended: yes.* Without it, that user loses the model picker they have today until they update the daemon.
## Appendix A: what the agents report

| Agent (version read) | Options, in the order sent | Source |
|---|---|---|
| Claude, `@agentclientprotocol/claude-agent-acp` 0.115.1 (the stock `npx --yes` command, `schema.ts:37`) | `model`; `effort` (category `thought_level`; levels from the model, plus a "Default" row for a client that does not opt in); `fast` (category `speed`, only if the model supports it); `ultracode` (category `model_config`, only while the CLI can run it); `mode` (Manual, Accept edits, Plan, and Auto and Bypass permissions when allowed); `agent` (only with custom agents) | `session-config-options.js:86-130`, `session-effort.js:112`, `session-fast-mode.js:75`, `session-ultracode.js:56`, `session-mode.js:370-410` |
| Codex, `@agentclientprotocol/codex-acp` 2.5.0 (`schema.ts:43`) | `model`; `reasoning_effort` (category `thought_level`); `mode` (Read-only, Workspace access, Auto review, Full access) | `dist/index.js`: `createReasoningEffortConfigOption`, `AgentMode` |
| ACP schema, `@agentclientprotocol/sdk` 2.12.1 | `SessionConfigOption` is a select or a boolean; categories `mode`, `model`, `model_config`, `thought_level` (and `speed` in the unstable schema); `session/set_config_option` takes a value id (or a boolean for boolean options); an agent may send boolean options only to a client that advertises them, and we send `clientCapabilities: {}` | `v1/schema/types.gen.d.ts:2027-2175`, `v1/unstable/schema/types.gen.d.ts:2710` |
| Claude, agent-initiated change | `config_option_update` after exiting plan mode, and from a subagent's own session with a one-option list | `exit-plan.js:149`, `native-subagents.js:246-257` |

I read these from local npm caches, read-only; no agent was started.

## Release notes

The chat's model, reasoning level, speed and permissions now live in one popover opened from a single button in the composer. It shows what your agent supports: Claude Code offers reasoning levels, Fast and Ultracode; Codex offers reasoning levels and its access modes; any agent shows its models and permission modes.
