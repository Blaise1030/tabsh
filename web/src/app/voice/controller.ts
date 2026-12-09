// The one recording. Mic buttons go through it, and display its state:
// `idle` → `listening` → `stopping` (after stop(), until the recognizer's `end`
// brings the final text) → `idle`. A start while `stopping` is ignored, so the
// earlier text is never lost or doubled, and `stopping` always ends: on `end`,
// on an error, or after STOP_GUARD_MS. The recognizer and the timer come from
// initVoice(), so this file never touches `window` and `node --test` loads it.
import { errorMessage, forTerminal, joinResults, type Support } from './model.ts';

export type VoiceState = 'idle' | 'listening' | 'stopping';

// The part of a SpeechRecognitionResultList this reads.
export type RecognizerResults = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;

/** The part of the browser's SpeechRecognition the controller uses. */
export interface Recognizer {
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: RecognizerResults }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type Timer = { set: (fn: () => void, ms: number) => unknown; clear: (handle: unknown) => void };

/** Where a recording's errors go: the card's own error line. */
export type ErrorSink = (message: string | null) => void;

export const STOP_GUARD_MS = 3000;

export type VoiceController = ReturnType<typeof createVoiceController>;

export function createVoiceController(deps: {
  support: Support;
  recognizer: () => Recognizer;
  timer: Timer;
  /** Puts a recording's text into its card. */
  deliver: (cardId: string, text: string) => void;
}) {
  let state: VoiceState = 'idle';
  let card: string | null = null;
  let rec: Recognizer | null = null;
  let segments: string[] = [];
  let guard: unknown = null;
  // The sink showing a recording's error, which the next toggle clears.
  let shown: ErrorSink | null = null;
  const listeners = new Set<() => void>();
  const changed = () => {
    for (const fn of listeners) fn();
  };

  // The recording is over: whatever it heard goes to its card, once.
  const finish = () => {
    if (state === 'idle') return;
    if (guard !== null) deps.timer.clear(guard);
    guard = null;
    const r = rec;
    const to = card;
    const text = joinResults(segments);
    if (r) {
      r.onresult = r.onerror = r.onend = null;
      // Still running after the guard: drop it, so it can't hold the microphone.
      if (state === 'stopping') r.abort();
    }
    rec = null;
    card = null;
    segments = [];
    state = 'idle';
    changed();
    if (to && text) deps.deliver(to, text);
  };

  const start = (cardId: string, sink: ErrorSink) => {
    if (deps.support !== 'ok' || state !== 'idle') return;
    const onError = (message: string) => {
      shown = sink;
      sink(message);
    };
    const r = deps.recognizer();
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      // In continuous mode the list holds every result so far; keep the final ones by index.
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) segments[i] = result[0]?.transcript ?? '';
      }
    };
    r.onerror = (e) => {
      const message = errorMessage(e.error);
      if (message) onError(message);
      finish();
    };
    r.onend = finish;
    rec = r;
    card = cardId;
    segments = [];
    state = 'listening';
    try {
      r.start();
    } catch (e) {
      onError(`Voice input couldn't start${e instanceof Error ? `: ${e.message}` : ''}`);
      state = 'stopping';
      finish();
      return;
    }
    changed();
  };

  const stop = () => {
    if (state !== 'listening' || !rec) return;
    state = 'stopping';
    guard = deps.timer.set(finish, STOP_GUARD_MS);
    changed();
    rec.stop();
  };

  return {
    state: () => state,
    /** The card the recording is for, or null while idle. */
    card: () => card,
    start,
    stop,
    /**
     * A mic button's click: clear the error the last recording showed, then
     * stop the recording if one runs, else start one for this card.
     */
    toggle(cardId: string, onError: ErrorSink) {
      if (shown) {
        const sink = shown;
        shown = null;
        sink(null);
      }
      if (state === 'idle') start(cardId, onError);
      else stop();
    },
    /** Called after every state change. Returns the unsubscribe. */
    subscribe(fn: () => void): () => void {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/**
 * The controller's `deliver`: finds the card (gone, closed: nothing) and sends
 * it the text, flattened to one line for a terminal. main.ts passes `find`
 * and `deliverAgentText`, so voice imports neither sessions nor chat.
 */
export function cardDelivery<T>(deps: {
  find: (cardId: string) => { chat: boolean; term: T } | undefined;
  send: (chat: boolean, id: string, text: string, term: T) => void;
}): (cardId: string, text: string) => void {
  return (cardId, text) => {
    const card = deps.find(cardId);
    if (card) deps.send(card.chat, cardId, card.chat ? text : forTerminal(text), card.term);
  };
}
