// The screens shown while the daemon can't be reached: start it, open its
// own copy of the page (Safari), or pair this browser with it.

import type { JSX } from '@solidjs/web';
import { gateMode, pairWith } from '../daemon/client.ts';
import { DAEMON } from '../daemon/config.ts';
import { PAGE } from '../daemon/page.ts';
import { localAppUrl } from '../daemon/parse.ts';
import { getToken } from '../daemon/token.ts';
import { Button, buttonVariants } from '../kit/button.tsx';
import { Input } from '../kit/input.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { PAGE_PATHS } from '../nav/page.ts';

// The message over the terminals when there are none, and the gate's box.
export const EMPTY = 'absolute inset-0 grid place-content-center gap-3 text-center text-muted-foreground';

function Heading(props: { text: string }): JSX.Element {
  return (
    <h2 class="mb-4 font-semibold text-[1em] tracking-[.02em]">
      <span class="text-muted-foreground">#</span>
      {` ${props.text}`}
    </h2>
  );
}

function Command(): JSX.Element {
  return (
    <pre class="rounded-[4px] bg-muted px-4 py-3 [font:inherit]">
      <span class="text-muted-foreground">$</span>
      {' tabsh'}
    </pre>
  );
}

export function Gate(): JSX.Element {
  const mode = gateMode;
  const [invalid, setInvalid] = syncSignal(false);
  let input!: HTMLInputElement;
  return (
    // Covers the terminals while the hosted UI can't talk to the daemon, in
    // the landing page's look: a centred monospace column, left-aligned.
    <div
      class={cn(
        EMPTY,
        "z-1 bg-background p-4 text-left font-['Geist_Mono',ui-monospace,Menlo,monospace] text-[14px]/[1.6] text-foreground *:w-[min(34rem,calc(100vw-2rem))] [&_:is(p,pre)]:mb-4 [&_:is(p,pre)]:text-wrap",
      )}
      id="gate"
      hidden={mode() === null}
    >
      <div data-gate="offline" hidden={mode() !== 'offline'}>
        <Heading text="CAN'T REACH TABSH ON THIS COMPUTER" />
        <p>Start it in a terminal. This page connects as soon as it's up.</p>
        <Command />
        <p class="text-muted-foreground">
          {'> If your browser asks to let this site reach apps on your device, allow it.'}
        </p>
      </div>
      <div data-gate="safari" hidden={mode() !== 'safari'}>
        <Heading text="OPEN TABSH FROM YOUR COMPUTER" />
        <p>
          Safari doesn't let websites reach apps on your computer, so tabsh serves this page itself. Start it if it
          isn't running:
        </p>
        <Command />
        <p>
          <a class={buttonVariants()} id="open-local" href={localAppUrl(DAEMON, getToken(), PAGE_PATHS[PAGE])}>
            Open tabsh
          </a>
        </p>
        <p class="text-muted-foreground">{'> Add it to your Dock (File → Add to Dock) to open it like an app.'}</p>
      </div>
      <div data-gate="pair" hidden={mode() !== 'pair'}>
        <Heading text="PAIR THIS BROWSER WITH TABSH" />
        <p>Open the link tabsh printed when it started, or paste it here.</p>
      </div>
      <form
        data-gate="pair"
        id="pair-form"
        class="flex gap-2"
        hidden={mode() !== 'pair'}
        onSubmit={(e) => {
          e.preventDefault();
          if (pairWith(input.value)) input.value = '';
          else setInvalid(true);
        }}
      >
        <Input
          ref={input}
          class="flex-1"
          id="pair-input"
          placeholder="https://…/app/#token=…"
          autocomplete="off"
          spellcheck="false"
          aria-label="Pairing link or token"
          aria-invalid={invalid() ? 'true' : undefined}
        />
        <Button type="submit">Pair</Button>
      </form>
    </div>
  );
}
