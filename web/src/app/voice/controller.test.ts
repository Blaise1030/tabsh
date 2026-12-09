// The one recording, driven with a fake recognizer and a fake clock: what the
// mic button sees (the state), and what reaches the card (deliver).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deliverAgentText } from '../chat/deliver.ts';
import {
  cardDelivery,
  createVoiceController,
  type Recognizer,
  type RecognizerResults,
  voiceShortcut,
} from './controller.ts';
import type { Support } from './model.ts';

class FakeRecognizer implements Recognizer {
  continuous = false;
  interimResults = true;
  onresult: Recognizer['onresult'] = null;
  onerror: Recognizer['onerror'] = null;
  onend: Recognizer['onend'] = null;
  started = 0;
  stopped = 0;
  aborted = 0;
  start() {
    this.started++;
  }
  stop() {
    this.stopped++;
  }
  abort() {
    this.aborted++;
  }
  // The browser's events, sent by the test.
  hear(...finals: string[]) {
    const results: RecognizerResults = finals.map((t) => Object.assign([{ transcript: t }], { isFinal: true }));
    this.onresult?.({ resultIndex: 0, results });
  }
  fail(error: string) {
    this.onerror?.({ error });
  }
  end() {
    this.onend?.();
  }
}

function setup(support: Support = 'ok') {
  const made: FakeRecognizer[] = [];
  const timers = new Map<number, { fn: () => void; ms: number }>();
  let next = 1;
  const delivered: [string, string][] = [];
  const errors: (string | null)[] = [];
  const voice = createVoiceController({
    support,
    recognizer: () => {
      const r = new FakeRecognizer();
      made.push(r);
      return r;
    },
    timer: {
      set: (fn, ms) => {
        timers.set(next, { fn, ms });
        return next++;
      },
      clear: (h) => timers.delete(h as number),
    },
    deliver: (card, text) => delivered.push([card, text]),
  });
  const onError = (m: string | null) => errors.push(m);
  const tick = (ms: number) => {
    for (const [h, t] of [...timers]) {
      if (t.ms > ms) continue;
      timers.delete(h);
      t.fn();
    }
  };
  return { voice, made, delivered, errors, onError, tick, timers };
}

test('F1.1 toggling an idle mic starts one continuous recording for that card', () => {
  const { voice, made, onError } = setup();
  voice.toggle('card-1', onError);
  assert.equal(voice.state(), 'listening');
  assert.equal(voice.card(), 'card-1');
  assert.equal(made.length, 1);
  assert.equal(made[0].started, 1);
  assert.equal(made[0].continuous, true);
  assert.equal(made[0].interimResults, false);
});

test('F1.2 toggling again stops it; the final text is delivered on end, then idle', () => {
  const { voice, made, delivered, onError } = setup();
  voice.toggle('card-1', onError);
  voice.toggle('card-1', onError);
  assert.equal(voice.state(), 'stopping');
  assert.equal(made[0].stopped, 1);
  assert.deepEqual(delivered, []);
  made[0].hear('run the', 'tests');
  made[0].end();
  assert.deepEqual(delivered, [['card-1', 'run the tests']]);
  assert.equal(voice.state(), 'idle');
  assert.equal(voice.card(), null);
});

test('a state change is announced to subscribers', () => {
  const { voice, made, delivered, onError } = setup();
  const seen: string[] = [];
  voice.subscribe(() => seen.push(voice.state()));
  voice.toggle('card-1', onError);
  voice.toggle('card-1', onError);
  made[0].end();
  assert.deepEqual(seen, ['listening', 'stopping', 'idle']);
  // Nothing was heard, so nothing (not even an empty text) is delivered.
  assert.deepEqual(delivered, []);
});

for (const support of ['unsupported', 'insecure'] as const) {
  test(`F1.7 F1.8 start does nothing when support is ${support}`, () => {
    const { voice, made, onError } = setup(support);
    voice.toggle('card-1', onError);
    voice.start('card-1', onError);
    assert.equal(voice.state(), 'idle');
    assert.equal(made.length, 0);
  });
}

test('F1.9 a refused microphone reports its message and returns to idle', () => {
  const { voice, made, errors, delivered, onError } = setup();
  voice.toggle('card-1', onError);
  made[0].fail('not-allowed');
  made[0].end();
  assert.deepEqual(errors, ['Microphone access was blocked']);
  assert.equal(voice.state(), 'idle');
  assert.deepEqual(delivered, []);
});

test('F1.10 starting and stopping without speech delivers nothing and reports nothing', () => {
  const { voice, made, delivered, errors, onError } = setup();
  voice.toggle('card-1', onError);
  voice.toggle('card-1', onError);
  made[0].fail('no-speech');
  made[0].end();
  assert.deepEqual(delivered, []);
  assert.deepEqual(errors, []);
  assert.equal(voice.state(), 'idle');
});

test('F1.12 an error while stopping delivers the text so far and returns to idle', () => {
  const { voice, made, delivered, onError } = setup();
  voice.toggle('card-1', onError);
  made[0].hear('so far');
  voice.toggle('card-1', onError);
  made[0].fail('network');
  assert.deepEqual(delivered, [['card-1', 'so far']]);
  assert.equal(voice.state(), 'idle');
  // A late end from the same recognizer delivers nothing twice.
  made[0].end();
  assert.equal(delivered.length, 1);
});

test('F1.12 no end within 3 seconds of stopping delivers the text so far, and the mic works again', () => {
  const { voice, made, delivered, onError, tick } = setup();
  voice.toggle('card-1', onError);
  made[0].hear('words');
  voice.toggle('card-1', onError);
  tick(2999);
  assert.equal(voice.state(), 'stopping');
  tick(3000);
  assert.deepEqual(delivered, [['card-1', 'words']]);
  assert.equal(voice.state(), 'idle');
  assert.equal(made[0].aborted, 1);
  made[0].end();
  assert.equal(delivered.length, 1);
  voice.toggle('card-1', onError);
  assert.equal(voice.state(), 'listening');
  assert.equal(made.length, 2);
});

test('a normal end clears the 3-second guard', () => {
  const { voice, made, timers, onError } = setup();
  voice.toggle('card-1', onError);
  voice.toggle('card-1', onError);
  assert.equal(timers.size, 1);
  made[0].end();
  assert.equal(timers.size, 0);
});

test('the browser ending the recording on its own delivers the text so far', () => {
  const { voice, made, delivered, onError } = setup();
  voice.toggle('card-1', onError);
  made[0].hear('timed out');
  made[0].end();
  assert.deepEqual(delivered, [['card-1', 'timed out']]);
  assert.equal(voice.state(), 'idle');
});

test('a recognizer that throws on start reports it and stays idle', () => {
  const { voice, errors } = (() => {
    const errors: (string | null)[] = [];
    const voice = createVoiceController({
      support: 'ok',
      recognizer: () => {
        const r = new FakeRecognizer();
        r.start = () => {
          throw new Error('InvalidStateError');
        };
        return r;
      },
      timer: { set: () => 0, clear: () => {} },
      deliver: () => {},
    });
    voice.toggle('card-1', (m) => errors.push(m));
    return { voice, errors };
  })();
  assert.equal(voice.state(), 'idle');
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? '', /\S/);
});

// A terminal and its shell's input: every byte `paste` would send.
function fakeTerminal() {
  const pasted: string[] = [];
  return { pasted, term: { paste: (text: string) => pasted.push(text), focus: () => {} } };
}

test('F2.2 F2.3 a recording for a terminal reaches its paste as one line: no \\r or \\n', () => {
  const { pasted, term } = fakeTerminal();
  const made: FakeRecognizer[] = [];
  const voice = createVoiceController({
    support: 'ok',
    recognizer: () => {
      const r = new FakeRecognizer();
      made.push(r);
      return r;
    },
    timer: { set: () => 0, clear: () => {} },
    deliver: cardDelivery({
      find: (id) => (id === 'term-1' ? { chat: false, term } : undefined),
      send: deliverAgentText,
    }),
  });
  voice.toggle('term-1', () => {});
  made[0].hear('git status\nand\r\nmore', 'then\rthis');
  voice.toggle('term-1', () => {});
  made[0].end();
  assert.deepEqual(pasted, ['git status and more then this']);
  assert.doesNotMatch(pasted.join(''), /[\r\n]/);
});

test('a recording for a UI card keeps its line breaks, and one for a card that is gone goes nowhere', () => {
  const sent: [boolean, string, string][] = [];
  const deliver = cardDelivery<null>({
    find: (id) => (id === 'chat-1' ? { chat: true, term: null } : undefined),
    send: (chat, id, text) => sent.push([chat, id, text]),
  });
  deliver('chat-1', 'first\nsecond');
  deliver('closed-1', 'lost');
  assert.deepEqual(sent, [[true, 'chat-1', 'first\nsecond']]);
});

test('F2.5 a blocked-mic error clears on the next toggle, and only the sink that showed it', () => {
  const { voice, made, errors, onError, tick } = setup();
  const other: (string | null)[] = [];
  voice.toggle('term-1', onError);
  made[0].fail('not-allowed');
  made[0].end();
  // It stays until the next toggle, however long that takes.
  tick(60_000);
  assert.deepEqual(errors, ['Microphone access was blocked']);
  voice.toggle('term-1', onError);
  assert.deepEqual(errors, ['Microphone access was blocked', null]);
  // Nothing more to clear: stopping and starting again tell no sink anything.
  voice.toggle('term-1', onError);
  made[1].end();
  voice.toggle('card-2', (m) => other.push(m));
  assert.deepEqual(errors, ['Microphone access was blocked', null]);
  assert.deepEqual(other, []);
});

// The push-to-talk shortcut over the same controller. Its matcher is a plain
// code-and-modifiers comparison, as settings/keys.ts's matchesKey is.
type Key = { code: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean };
const matches = (e: Key, combo: string) => {
  const parts = combo.split('+');
  return (
    e.code === parts.at(-1) &&
    e.ctrlKey === parts.includes('ctrl') &&
    e.shiftKey === parts.includes('shift') &&
    e.altKey === parts.includes('alt') &&
    e.metaKey === parts.includes('meta')
  );
};
const key = (type: 'keydown' | 'keyup', code: string, mods: string[] = [], repeat = false) => ({
  type,
  code,
  repeat,
  ctrlKey: mods.includes('ctrl'),
  shiftKey: mods.includes('shift'),
  altKey: mods.includes('alt'),
  metaKey: mods.includes('meta'),
});
// ⌥Space: down, the Space down; up in either order.
const altDown = key('keydown', 'AltLeft', ['alt']);
const spaceDown = (repeat = false) => key('keydown', 'Space', ['alt'], repeat);

function shortcutSetup(
  opts: { support?: Support; target?: string | null; combo?: string; paused?: () => boolean } = {},
) {
  const s = setup(opts.support);
  const sinks = new Map<string, (string | null)[]>();
  const shortcut = voiceShortcut(s.voice, {
    support: opts.support ?? 'ok',
    combo: () => opts.combo ?? 'alt+Space',
    matches,
    target: () => (opts.target === undefined ? 'card-1' : opts.target),
    paused: opts.paused ?? (() => false),
    sink: (cardId) => (m) => {
      const list = sinks.get(cardId) ?? [];
      list.push(m);
      sinks.set(cardId, list);
    },
  });
  return { ...s, shortcut, sinks };
}

test('F1.4 pressing the shortcut starts one recording for the focused card, and the key goes no further', () => {
  const { voice, made, shortcut } = shortcutSetup();
  assert.equal(shortcut.key(altDown), false);
  assert.equal(shortcut.key(spaceDown()), true);
  assert.equal(voice.state(), 'listening');
  assert.equal(voice.card(), 'card-1');
  // The held key's repeats are kept from the page too, and start nothing.
  assert.equal(shortcut.key(spaceDown(true)), true);
  assert.equal(shortcut.key(spaceDown(true)), true);
  assert.equal(made.length, 1);
});

test('F1.5 letting go of the modifier first stops the recording, and its text reaches the card', () => {
  const { voice, made, delivered, shortcut } = shortcutSetup();
  shortcut.key(altDown);
  shortcut.key(spaceDown());
  made[0].hear('hello');
  shortcut.key(key('keyup', 'AltLeft'));
  assert.equal(voice.state(), 'stopping');
  assert.equal(made[0].stopped, 1);
  made[0].end();
  assert.deepEqual(delivered, [['card-1', 'hello']]);
  // The Space let go after it does nothing more.
  shortcut.key(key('keyup', 'Space'));
  assert.equal(made[0].stopped, 1);
});

test('F1.5 the window losing focus while the shortcut is held stops the recording', () => {
  const { voice, made, shortcut } = shortcutSetup();
  shortcut.key(spaceDown());
  shortcut.blur();
  assert.equal(voice.state(), 'stopping');
  assert.equal(made[0].stopped, 1);
});

test('F1.6 the shortcut stops a recording the button started, and never runs a second one', () => {
  const { voice, made, onError, shortcut } = shortcutSetup();
  voice.toggle('card-2', onError);
  shortcut.key(spaceDown());
  assert.equal(voice.state(), 'stopping');
  assert.equal(made.length, 1);
  // A press while the last text is still arriving is ignored.
  shortcut.key(key('keyup', 'Space'));
  shortcut.key(spaceDown());
  assert.equal(voice.state(), 'stopping');
  assert.equal(made.length, 1);
  // Once it is over, the shortcut starts the next one.
  made[0].end();
  shortcut.key(spaceDown());
  assert.equal(made.length, 2);
  assert.equal(voice.card(), 'card-1');
});

test('F1.6 a mic click while the shortcut is held stops that recording; letting go then stops nothing', () => {
  const { voice, made, onError, shortcut } = shortcutSetup();
  shortcut.key(spaceDown());
  voice.toggle('card-1', onError);
  made[0].end();
  // The button starts a new one while the keys are still down: it is the button's.
  voice.toggle('card-1', onError);
  shortcut.key(key('keyup', 'AltLeft'));
  assert.equal(voice.state(), 'listening');
  assert.equal(made[1].stopped, 0);
});

test('F1.7 F1.8 where the page cannot dictate the shortcut starts nothing and the key goes on', () => {
  for (const support of ['unsupported', 'insecure'] as const) {
    const { voice, made, shortcut } = shortcutSetup({ support });
    assert.equal(shortcut.key(spaceDown()), false);
    assert.equal(voice.state(), 'idle');
    assert.equal(made.length, 0);
  }
});

test('with no focused card the shortcut starts nothing', () => {
  const { voice, made, shortcut } = shortcutSetup({ target: null });
  shortcut.key(spaceDown());
  assert.equal(voice.state(), 'idle');
  assert.equal(made.length, 0);
});

test('while a dialog or the palette is open the shortcut records nothing, and the key goes on to it', () => {
  let open = true;
  const { voice, made, shortcut } = shortcutSetup({ paused: () => open });
  assert.equal(shortcut.key(spaceDown()), false);
  assert.equal(voice.state(), 'idle');
  assert.equal(made.length, 0);
  // Held when a dialog opens: letting go still stops it.
  open = false;
  shortcut.key(spaceDown());
  open = true;
  shortcut.key(key('keyup', 'AltLeft'));
  assert.equal(voice.state(), 'stopping');
});

test('a shortcut recording’s error goes to the focused card’s own error line', () => {
  const { made, shortcut, sinks } = shortcutSetup();
  shortcut.key(spaceDown());
  made[0].fail('not-allowed');
  assert.deepEqual(sinks.get('card-1'), ['Microphone access was blocked']);
});

test('F1.11 the shortcut follows the binding: a rebound combination starts it, the old one no longer does', () => {
  let combo = 'alt+Space';
  const s = setup();
  const shortcut = voiceShortcut(s.voice, {
    support: 'ok',
    combo: () => combo,
    matches,
    target: () => 'card-1',
    paused: () => false,
    sink: () => () => {},
  });
  combo = 'ctrl+shift+Digit9';
  assert.equal(shortcut.key(spaceDown()), false);
  assert.equal(s.made.length, 0);
  assert.equal(shortcut.key(key('keydown', 'Digit9', ['ctrl', 'shift'])), true);
  assert.equal(s.voice.state(), 'listening');
  shortcut.key(key('keyup', 'ShiftLeft'));
  assert.equal(s.voice.state(), 'stopping');
});

test('F2.1 the shortcut’s recording for a terminal reaches its paste as one line: no \\r or \\n', () => {
  const { pasted, term } = fakeTerminal();
  const made: FakeRecognizer[] = [];
  const voice = createVoiceController({
    support: 'ok',
    recognizer: () => {
      const r = new FakeRecognizer();
      made.push(r);
      return r;
    },
    timer: { set: () => 0, clear: () => {} },
    deliver: cardDelivery({
      find: (id) => (id === 'term-1' ? { chat: false, term } : undefined),
      send: deliverAgentText,
    }),
  });
  const shortcut = voiceShortcut(voice, {
    support: 'ok',
    combo: () => 'alt+Space',
    matches,
    target: () => 'term-1',
    paused: () => false,
    sink: () => () => {},
  });
  shortcut.key(spaceDown());
  made[0].hear('git\r\nstatus');
  shortcut.key(key('keyup', 'AltLeft'));
  made[0].end();
  assert.deepEqual(pasted, ['git status']);
  assert.doesNotMatch(pasted.join(''), /[\r\n]/);
});
