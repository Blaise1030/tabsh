// Copy: an icon button that puts some text on the clipboard and shows a
// check, labelled Copied, for a moment after. Used on agent replies and on
// fenced code blocks. Not shown without the clipboard API (plain HTTP from
// another device), where it could only do nothing.
import type { JSX } from '@solidjs/web';
import { onCleanup, Show } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons } from '../ui/icons.tsx';

export function CopyButton(props: { text: () => string; label: string; class?: string }): JSX.Element {
  if (!navigator.clipboard) return null;
  const [copied, setCopied] = syncSignal(false);
  let timer = 0;
  onCleanup(() => window.clearTimeout(timer));
  const copy = () => {
    navigator.clipboard.writeText(props.text()).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };
  return (
    <Button
      type="button"
      size="icon-xs"
      variant="ghost"
      class={props.class}
      aria-label={copied() ? 'Copied' : props.label}
      title={copied() ? 'Copied' : props.label}
      onClick={copy}
    >
      <Show when={copied()} fallback={icons.copy()}>
        {icons.check()}
      </Show>
    </Button>
  );
}
