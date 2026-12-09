// A mic button: dictate into one card. It shows the one recording's state for
// its card, and is disabled with the reason when the page can't dictate. Its
// errors go to the onError the card passes in (a UI card's error line, or a
// terminal's alert beside the button), cleared on the next click.
import type { JSX } from '@solidjs/web';
import { createEffect, createSignal, onCleanup } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { buildSvg, hugeicons } from '../kit/hugeicons.ts';
import { cn } from '../kit/utils.ts';
import type { ErrorSink } from './controller.ts';
import { voice } from './init.ts';
import { micTitle } from './model.ts';

export function MicButton(props: { cardId: string; onError: ErrorSink; class?: string }): JSX.Element {
  const listening = () => voice.state() === 'listening' && voice.card() === props.cardId;
  // The idle tooltip names the voice shortcut, read again on each hover (as
  // settings' keyHint does), so a rebound one shows.
  const [shortcut, setShortcut] = createSignal(voice.shortcut());
  // A recording the shortcut starts in this card reports here too.
  createEffect(
    () => ({ id: props.cardId, onError: props.onError }),
    ({ id, onError }) => voice.register(id, onError),
  );
  // The card is gone (closed): its recording stops with it, rather than leave
  // the microphone on with no button to stop it.
  onCleanup(() => {
    if (voice.card() === props.cardId) voice.stop();
  });
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      // A disabled button still shows its tooltip, which says why.
      class={cn(
        'size-7 rounded-md aria-pressed:text-destructive disabled:pointer-events-auto disabled:cursor-not-allowed',
        props.class,
      )}
      aria-label={listening() ? 'Stop dictation' : 'Dictate'}
      aria-pressed={listening() ? 'true' : 'false'}
      title={micTitle(voice.support(), listening(), shortcut())}
      disabled={voice.support() !== 'ok'}
      onPointerEnter={() => setShortcut(voice.shortcut())}
      onClick={() => voice.toggle(props.cardId, props.onError)}
    >
      {buildSvg(hugeicons.mic, { hidden: true })}
    </Button>
  );
}
