# Voice input: slice plan

- Status: approved (2026-12-09)
- Spec: [docs/superpowers/specs/2026-12-09-voice-input-design.md](../specs/2026-12-09-voice-input-design.md)
- Parent: #360

```mermaid
graph LR
  S1[S1: dictate into a UI card with the mic button] --> S2[S2: dictate into a terminal with the mic button]
  S2 --> S3[S3: push-to-talk shortcut]
```

S3 comes last because its criteria deliver into both kinds of card (F1.4 and F2.1). It needs S2's terminal delivery in place, so it doesn't build that a second time. All three slices edit `voice/` and `main.ts`'s `deliver`. The chain keeps them from colliding.

## Slice 1: Dictate into a UI card's message box with the mic button

- Tracker: #361
- Depends on: none
- Flow: user clicks the mic in a UI card, speaks, clicks again → sees the words in the message box, unsent
- Acceptance criteria:
  - F1.1: Given a UI card on localhost in a browser with speech recognition, when the user clicks its mic button, then the button is `aria-pressed="true"` with the name "Stop dictation".
  - F1.2: Given it is listening and the user said "run the tests", when the user clicks the button again, then the message box contains "run the tests", no message is sent, and the button is back to "Dictate" with `aria-pressed="false"`.
  - F1.3: Given the message box holds "fix the", when the user dictates "login bug", then it contains "fix the login bug".
  - F1.7: Given the browser has no speech recognition, then every mic button is disabled with the title "Voice input isn't supported in this browser", and the shortcut does nothing.
  - F1.8: Given `window.isSecureContext` is false, then every mic button is disabled with the title "Voice input needs localhost or HTTPS", and the shortcut does nothing.
  - F1.9: Given the browser refuses the microphone (a `not-allowed` error), when the user starts dictating in a UI card, then the card's existing error line shows "Microphone access was blocked" and the button returns to idle.
  - F1.10: Given the user starts and stops without speaking, then the message box is unchanged and no error appears.
  - F1.12: Given a recording is stopping, when the recognizer reports an error or sends no `end` event within 3 seconds, then any text received so far is delivered, the state returns to idle, and the mic buttons and shortcut work again.
- End-to-end test: `web/e2e/voice.spec.ts`, with a scripted fake `SpeechRecognition` installed by `addInitScript` (it returns a transcript, returns nothing, raises `not-allowed`, or never sends `end`). It proves: dictating into a UI card fills the box and sends nothing (F1.1–F1.3, with existing text); the blocked-mic error line (F1.9); a disabled button with the right title when the API is missing or the context is insecure (F1.7, F1.8); and that a recognizer that never ends still frees the button (F1.12).
- Unit tests (pure, under `node --test`):
  - `voice/controller.test.ts`, with a fake recognizer factory and fake timer: F1.1 (toggle → `listening`), F1.2 (stop → delivers the final text → `idle`), F1.7 and F1.8 (`start` does nothing unless support is `ok`), F1.10 (empty results deliver nothing), F1.12 (`error`, or 3 seconds without `end`, → delivers the text so far → `idle`).
  - `voice/model.test.ts`: F1.7 and F1.8 (`voiceSupport` and its titles), F1.9 (`errorMessage('not-allowed')`; `no-speech` and `aborted` give nothing).
  - F1.3: joining with existing text is the composer's own `insertIntoComposer`, already unit-tested in `chat/deliver.test.ts`. This slice proves the wiring end to end.
- Touches: `web/src/app/voice/` (new), `web/src/app/main.ts`, `web/src/app/chat/composer.tsx`, `docs/architecture.md` (the `voice` folder, its place in the dependency chain, `voice/model.ts` and `voice/controller.ts` in the pure-logic list)
- Builds: `voice/model.ts` (support check, titles, joining the recognizer's result segments, error messages); `voice/controller.ts` (the one recording: `idle`, `listening`, `stopping`, `continuous = true`, the 3-second guard; its recognizer factory and timer are injected); `voice/mic-button.tsx`; `initVoice()` in `main.ts` with `deliver(cardId, text)` through `deliverAgentText`; the privacy tooltip, without the shortcut part
- Owner: maintainer (owners not set)  ·  Shared seams: `main.ts`'s `deliver`, extended by S2 and S3
- Not in this slice: terminals (S2), the shortcut and its setting (S3)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: Dictate into a terminal with the mic button

- Tracker: #362
- Depends on: S1
- Flow: user clicks the terminal's mic, speaks, clicks again → sees the words at the shell prompt, not run
- Acceptance criteria:
  - F2.2: Given a terminal card on screen, when the user clicks the terminal's mic button, speaks and clicks it again, then the result is the same as F2.1.
  - F2.3: Given the recognizer returns text with line breaks, when it is delivered to a terminal (by button or shortcut), then each line break becomes a space.
  - F2.4: Given voice is unavailable or the page isn't secure (as in F1.7 and F1.8), then the terminal's mic button is disabled with the same title.
  - F2.5: Given the browser refuses the microphone, when the user starts dictating in a terminal, then an alert (`role="alert"`) next to the terminal's mic button reads "Microphone access was blocked" until the next click.
- End-to-end test: `web/e2e/voice.spec.ts`. It proves that dictating "echo hi\nthere" with the terminal's mic shows `echo hi there` on the prompt line and that the command didn't run: the cursor stays on the prompt row and no new row appears (F2.2, F2.3). It also covers the blocked-mic alert (F2.5) and the disabled button (F2.4).
- Unit tests: F2.2 (`controller.test.ts`: a terminal delivery reaches `paste` with no `\r` or `\n`), F2.3 (`model.test.ts`: `forTerminal`), F2.4 (`model.test.ts`: the same `voiceSupport` titles), F2.5 (`controller.test.ts`: the error clears on the next toggle)
- Touches: `web/src/app/voice/`, `web/src/app/sessions/terminal.tsx`, `web/src/app/main.ts` (the terminal branch of `deliver`), `docs/architecture.md` (the sessions entry mentions the terminal's mic)
- Builds: `forTerminal`, the terminal branch of `deliver`, a `MicButton` beside the scroll-to-bottom button, and its alert
- Owner: maintainer  ·  Shared seams: `main.ts`'s `deliver` (from S1)
- Not in this slice: the shortcut (S3)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: Push-to-talk shortcut

- Tracker: #363
- Depends on: S2
- Flow: user holds the voice shortcut with a UI card or terminal focused, speaks, releases → sees the words inserted there, unsent
- Acceptance criteria:
  - F1.4: Given a UI card is the focused card, when the user holds the voice shortcut, says "hello" and releases it, then "hello" is in its message box. While the shortcut is held, that card's mic button shows "Stop dictation". Key repeat doesn't start a second recording, and the shortcut's own keystroke isn't typed (no stray space).
  - F1.5: Given the shortcut is held, when the user releases any key of the combination (for example ⌥ before Space) or the window loses focus, then recording stops and the text is inserted.
  - F1.6: Given one recording is running (from the button or the shortcut), when the user clicks a mic button or presses the shortcut, then that recording stops. A second one never runs at the same time, and a start while the last text is still arriving is ignored.
  - F1.11: Given the Settings palette, when the user searches "voice", then a "Voice input" shortcut is listed and can be rebound, and the new combination starts dictation.
  - F2.1: Given a terminal card is the focused card, when the user holds the voice shortcut, says "git status" and releases it, then "git status" appears at the prompt and the bytes sent to the shell contain no `\r` or `\n`.
- End-to-end test: `web/e2e/voice.spec.ts`. The test presses the platform's default combination, read from the app's settings rather than hard-coded, because CI runs on Linux. It proves:
  - Holding the shortcut on a UI card shows "Stop dictation", types no space, and releasing the modifier first inserts the text (F1.4, F1.5).
  - The same on a terminal: the text is on the prompt line and nothing runs (F2.1).
  - A rebound combination works (F1.11).
  - On a page with no speech recognition, the shortcut does nothing (F1.7's shortcut clause).
- Unit tests (`model.test.ts`, `controller.test.ts`):
  - A pure `shortcutAction(event fields, combo, state)` in `model.ts` returns `start`, `stop` or `ignore`: F1.4 (`repeat` gives `ignore`; the binding gives `start`), F1.5 (keyup of a modifier in the combination gives `stop`; blur gives `stop`).
  - F1.6: toggling while `listening` stops; a start while `stopping` is ignored.
  - F1.11: `keyVoice` is in `keybindings()` with the spec's Q1 presets, and is the default in `schema.ts`.
  - F2.1: shortcut delivery to a terminal goes through `forTerminal`.
- Touches: `web/src/app/voice/`, `web/src/app/settings/keys.ts`, `web/src/app/settings/schema.ts`, `web/src/app/main.ts`, `docs/architecture.md` (the voice entry gains the shortcut)
- Builds: `shortcutAction`, `initVoice()`'s capture-phase `keydown`, `keyup` and `blur` listeners, `keyVoice` (⌥Space on Mac, Ctrl+Alt+Space elsewhere), and the tooltip's shortcut part through a label function passed from `main.ts`
- Owner: maintainer  ·  Shared seams: `main.ts`'s `deliver` (from S1 and S2)
- Not in this slice: nothing left
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Criteria coverage

| Criterion | Slice |
|---|---|
| F1.1, F1.2, F1.3, F1.7, F1.8, F1.9, F1.10, F1.12 | S1 |
| F2.2, F2.3, F2.4, F2.5 | S2 |
| F1.4, F1.5, F1.6, F1.11, F2.1 | S3 |

All 17 criteria are in exactly one slice.

## Deployment

Merge only: browser code only, with no migrations, config or flags. Merging the release PR ships it, under the project's Deployment rule in `docs/conventions/ai-sdlc.md`.
