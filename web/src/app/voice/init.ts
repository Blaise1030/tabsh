// Voice input's wiring: the browser's recognizer, the page's support check and
// the one controller, with its state in signals for the mic buttons. main.ts
// calls initVoice() and passes the delivery path, so this feature imports only
// the kit.
import { syncSignal } from '../kit/sync-signal.ts';
import {
  createVoiceController,
  type ErrorSink,
  type Recognizer,
  type VoiceController,
  type VoiceState,
} from './controller.ts';
import { type Support, voiceSupport } from './model.ts';

type RecognizerClass = new () => Recognizer;

const [support, setSupport] = syncSignal<Support>('unsupported');
const [state, setState] = syncSignal<VoiceState>('idle');
const [card, setCard] = syncSignal<string | null>(null);
let controller: VoiceController | null = null;

export function initVoice(deps: { deliver: (cardId: string, text: string) => void }): void {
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
  setSupport(found);
}

/** What the mic buttons read and do. Before initVoice() the mic is unsupported. */
export const voice = {
  support,
  state,
  card,
  toggle: (cardId: string, onError: ErrorSink) => controller?.toggle(cardId, onError),
  stop: () => controller?.stop(),
};
