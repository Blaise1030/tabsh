# Voice input

- Status: approved (2026-12-09; F1.12 added and approved the same day)
- Tracker: #360
- Areas: `web/src/app/voice/` (new feature folder), `web/src/app/main.ts`, `web/src/app/chat/composer.tsx`, `web/src/app/sessions/terminal.tsx`, `web/src/app/settings/keys.ts` and `schema.ts`, `web/e2e/voice.spec.ts` (new), `docs/architecture.md`

## Problem

Today the only way to give an agent a prompt in tabsh is to type it, either at a terminal card's shell prompt or in a UI card's message box. Long prompts are slow to type. tabsh has no voice code today. A search for `SpeechRecognition`, `getUserMedia` and `microphone` in `src/` and `web/src/` finds nothing.

Terms: a **UI card** is an agent card shown as a chat (`isChatCard(s)`: `mode === 'ui'` and no parent), with its message box in `chat/composer.tsx`. A **terminal card** shows an xterm. A side terminal in the panel counts as a terminal card. The **focused card** is the one `focusedTerm()` (`sessions/store.ts`) returns, the same target that file drops and the explorer's "insert path" already use.

What already exists and is reused:
- `deliverAgentText(isChat, id, text, term)` in `chat/deliver.ts` sends text to a card. A terminal gets `term.paste` (bracketed paste, so nothing runs). A UI card gets the text inserted into its message box (`insertIntoComposer`, which adds a joining space).
- Shortcuts are rebindable settings (`keybindings()` in `settings/keys.ts`, matched with `matchesKey`). `settings/keys.test.ts` loops over every key, so a new one is covered.
- The page sets no `Permissions-Policy`, and the CSP doesn't affect the Web Speech API, so there are no header or security changes.

## Decisions already made (by the user, 2026-12-09)

1. Engine: the browser's built-in Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). There are no daemon or Rust changes.
2. Terminal: the transcript is typed in but never submitted. Enter is never sent.
3. Trigger: a mic button, plus a push-to-talk shortcut (hold to record, release to insert).
4. Localhost only for now. On a page that isn't a secure context (another device on `http://<ip>`), the mic is disabled and says why.

## Flows

The mic button's accessible name (`aria-label`) is "Dictate" when idle and "Stop dictation" while listening. Its tooltip (`title`) is set separately (see Q2).

### F1: Dictate into a UI card's message box
`user clicks the mic (or holds the voice shortcut) in a UI card, speaks, stops → sees the words in the message box, unsent`

- F1.1: Given a UI card on localhost in a browser with speech recognition, when the user clicks its mic button, then the button is `aria-pressed="true"` with the name "Stop dictation".
- F1.2: Given it is listening and the user said "run the tests", when the user clicks the button again, then the message box contains "run the tests", no message is sent, and the button is back to "Dictate" with `aria-pressed="false"`.
- F1.3: Given the message box holds "fix the", when the user dictates "login bug", then it contains "fix the login bug".
- F1.4: Given a UI card is the focused card, when the user holds the voice shortcut, says "hello" and releases it, then "hello" is in its message box. While the shortcut is held, that card's mic button shows "Stop dictation". Key repeat doesn't start a second recording, and the shortcut's own keystroke isn't typed (no stray space).
- F1.5: Given the shortcut is held, when the user releases any key of the combination (for example ⌥ before Space) or the window loses focus, then recording stops and the text is inserted.
- F1.6: Given one recording is running (from the button or the shortcut), when the user clicks a mic button or presses the shortcut, then that recording stops. A second one never runs at the same time, and a start while the last text is still arriving is ignored.
- F1.7: Given the browser has no speech recognition, then every mic button is disabled with the title "Voice input isn't supported in this browser", and the shortcut does nothing.
- F1.8: Given `window.isSecureContext` is false, then every mic button is disabled with the title "Voice input needs localhost or HTTPS", and the shortcut does nothing.
- F1.9: Given the browser refuses the microphone (a `not-allowed` error), when the user starts dictating in a UI card, then the card's existing error line shows "Microphone access was blocked" and the button returns to idle.
- F1.10: Given the user starts and stops without speaking, then the message box is unchanged and no error appears.
- F1.11: Given the Settings palette, when the user searches "voice", then a "Voice input" shortcut is listed and can be rebound, and the new combination starts dictation.
- F1.12: Given a recording is stopping, when the recognizer reports an error or sends no `end` event within 3 seconds, then any text received so far is delivered, the state returns to idle, and the mic buttons and shortcut work again.

### F2: Dictate into a terminal card
`user holds the voice shortcut (or clicks the mic) in a terminal card, speaks, stops → sees the words at the shell prompt, not run`

- F2.1: Given a terminal card is the focused card, when the user holds the voice shortcut, says "git status" and releases it, then "git status" appears at the prompt and the bytes sent to the shell contain no `\r` or `\n`.
- F2.2: Given a terminal card on screen, when the user clicks the terminal's mic button, speaks and clicks it again, then the result is the same as F2.1.
- F2.3: Given the recognizer returns text with line breaks, when it is delivered to a terminal (by button or shortcut), then each line break becomes a space.
- F2.4: Given voice is unavailable or the page isn't secure (as in F1.7 and F1.8), then the terminal's mic button is disabled with the same title.
- F2.5: Given the browser refuses the microphone, when the user starts dictating in a terminal, then an alert (`role="alert"`) next to the terminal's mic button reads "Microphone access was blocked" until the next click.

## Approach

A new feature folder, `web/src/app/voice/`, follows the architecture rule "a new app feature gets a folder with an `init…()` function, called from `main.ts`". It contains:

- **one controller** (`voice/controller.ts`) that owns the only recording: its state (`idle`, `listening` or `stopping`), which card it's for, and start, stop and toggle. Mic buttons and the shortcut both go through it, and the buttons display its state. That is how F1.4 and F1.6 hold.
- **one delivery path:** when a recording ends with text, the controller calls a `deliver(cardId, text)` that `main.ts` passes in. That function looks up the card and calls `deliverAgentText`. For a terminal it first applies `forTerminal` (line breaks become spaces). Buttons and the shortcut share this path, so F2.1 and F2.3 hold for both.
- **pure logic** (`voice/model.ts` and `voice/controller.ts`, unit-tested, and added to the "Pure logic stays testable" list in `docs/architecture.md`; the controller gets its recognizer factory and timer from `initVoice()` and never touches `window`): the support check (`ok`, `insecure` or `unsupported`), the titles, joining the final results, `forTerminal`, and mapping error codes to messages.
- **`MicButton`** (`voice/mic-button.tsx`), built from the kit's `Button`. `chat/composer.tsx` puts it after the paperclip, and errors go to the composer's `onError`. `sessions/terminal.tsx` puts it beside the scroll-to-bottom button, and errors go to its own small alert.
- **the shortcut:** `initVoice()` adds `keydown` and `keyup` listeners on `window` in the **capture phase**, plus `blur`, like the palette's shortcut (`palette/init.ts`). Keydown matches `keyVoice` (ignoring `repeat`), calls `preventDefault` and `stopPropagation` so the key never reaches xterm or the textarea, and starts recording for `focusedTerm()`. Keyup of any key in the combination, or blur, stops it. Its matcher and the focused-card lookup are passed in from `main.ts`.
- **recognizer settings:** `continuous = true` and `interimResults = false`, so a pause while holding the key doesn't end the recording. If the browser ends it anyway (a timeout or a network error), the text so far is delivered and the state goes back to idle.
- **states:** `idle` → `listening` → `stopping` (after `stop()`, until the recognizer's `end` event delivers the final text) → `idle`. A start request while `stopping` is ignored, so the earlier text is never lost or doubled. `stopping` always ends: on `end`, on `error`, or after 3 seconds (F1.12).

**Dependency order:** `voice` sits just above `daemon` and below `chat`, so `chat` and `sessions` can import `MicButton`. It imports only `kit`. Everything else it needs (the `keyVoice` matcher, the focused card, `deliverAgentText`) is passed in by `main.ts`, the same way `files/open.ts` gets its `Host`. `docs/architecture.md`'s chain becomes `nav` → `daemon` → `voice` → `chat` → `sessions` → ….

**Settings:** a new `keyVoice` in `keybindings()` ("Voice input"). Its first preset is the default in `schema.ts`'s defaults, like the other keys.

**Tests:** the e2e test replaces `window.SpeechRecognition` with a scripted fake through `page.addInitScript`, because headless Chromium has no microphone or speech service. Existing tests that change: none. The composer and terminal tests don't count toolbar buttons, and `keys.test.ts` covers the new key automatically.

Rejected: local Whisper in the daemon (private, but adds a ~150 MB model and a new route, so it's a later spec if privacy matters); a cloud API (paid key and a stored secret); separate recognizers per button (two could record at once; see F1.6).

## Out of scope

- Remote devices over plain HTTP, and HTTPS for tabsh.
- Other engines (local Whisper, cloud APIs).
- Live words while speaking (interim results). Only the final text is inserted.
- Choosing the spoken language: the browser default is used.
- Voice commands ("send", "new line") and auto-send.
- A mic in the touch key bar. It shows only on phones, which are remote and so disabled anyway.

## Open questions

None. Resolved at the spec gate (2026-12-09), both as recommended:
- Q1, default shortcut: ⌥Space on Mac (alternative ⌃⌥Space); Ctrl+Alt+Space elsewhere (alternative Ctrl+Shift+Period).
- Q2, privacy tooltip: the idle mic's `title` is always "Dictate: audio goes to your browser's speech service (<current shortcut>)". The shortcut part follows the setting, like the board's `keyHint` tooltips, and the label function is passed in from `main.ts`. Its accessible name stays "Dictate".

## Release notes

You can now dictate prompts: click the mic in a UI card or a terminal, or hold ⌥Space (Ctrl+Alt+Space on Windows and Linux), and your words are typed in for you to check and send. It works on localhost in browsers with built-in speech recognition (Chrome, Edge, Safari).
