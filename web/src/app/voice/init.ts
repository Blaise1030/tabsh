// Voice input's wiring: the browser's recognizer, the page's support check and
// the one controller, with its state in signals for the mic buttons, and the
// push-to-talk shortcut's listeners. main.ts calls initVoice() and passes the
// delivery path, the binding and the focused card, so this feature imports
// only the kit.
import { modalOpen } from '../kit/modal.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import {
  createVoiceController,
  type ErrorSink,
  type Recognizer,
  type ShortcutKey,
  type VoiceController,
  type VoiceState,
  voiceShortcut,
} from './controller.ts';
import { type Support, voiceSupport } from './model.ts';

type RecognizerClass = new () => Recognizer;

const [support, setSupport] = syncSignal<Support>('unsupported');
const [state, setState] = syncSignal<VoiceState>('idle');
const [card, setCard] = syncSignal<string | null>(null);
let controller: VoiceController | null = null;
let shortcutLabel: () => string = () => '';
// Each mic button's error line, by card, for a recording the shortcut starts.
const sinks = new Map<string, ErrorSink>();

export function initVoice(deps: {
  deliver: (cardId: string, text: string) => void;
  shortcut: {
    /** The bound combination, read on every key: it follows the setting. */
    combo: () => string;
    matches: (e: ShortcutKey, combo: string) => boolean;
    /** The focused card's id: the shortcut's target. */
    target: () => string | null;
    /** The combination as the tooltip shows it. */
    label: () => string;
  };
}): void {
  const w = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass };
  const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  const found = voiceSupport({ secure: window.isSecureContext, recognizer: typeof Recognition === 'function' });
  const c = createVoiceController({
    support: found,
    recognizer: () => new (Recognition as RecognizerClass)(),
    timer: { set: (fn, ms) => window.setTimeout(fn, ms), clear: (h) => window.clearTimeout(h as number) },
    deliver: deps.deliver,
  });
  c.subscribe(() => {
    setState(c.state());
    setCard(c.card());
  });
  controller = c;
  shortcutLabel = deps.shortcut.label;
  setSupport(found);

  const shortcut = voiceShortcut(c, {
    support: found,
    combo: deps.shortcut.combo,
    matches: deps.shortcut.matches,
    target: deps.shortcut.target,
    // A dialog or the palette has the page: the key is theirs, not the hidden card's.
    paused: () => modalOpen(),
    sink: (cardId) => sinks.get(cardId) ?? (() => {}),
  });
  // Capture phase, as the palette's keys: the shortcut's own key press never
  // reaches xterm or a text box (no stray space). main.ts calls this after
  // initPalette(), so a key being recorded there never reaches it.
  const onKey = (e: KeyboardEvent) => {
    if (!shortcut.key(e as KeyboardEvent & ShortcutKey)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', () => shortcut.blur());
}

/** What the mic buttons read and do. Before initVoice() the mic is unsupported. */
export const voice = {
  support,
  state,
  card,
  /** The voice shortcut as the idle tooltip names it, read when shown: it follows the setting. */
  shortcut: () => shortcutLabel(),
  toggle: (cardId: string, onError: ErrorSink) => controller?.toggle(cardId, onError),
  stop: () => controller?.stop(),
  /** A card's error line, for a recording the shortcut starts there. Returns the unregister. */
  register(cardId: string, onError: ErrorSink): () => void {
    sinks.set(cardId, onError);
    return () => {
      if (sinks.get(cardId) === onError) sinks.delete(cardId);
    };
  },
};
