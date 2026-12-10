// A row's hovercard: one for every row on the board, mounted by `ui/app.tsx`
// outside them (rows are its triggers, each with its session as the payload;
// see `CardFrame` in view.tsx). Resting the pointer on a row for 400 ms opens
// it below the row, or above when there's no room; it switches rows at once,
// stays while the pointer is in it, and closes 120 ms after the pointer leaves
// both. The kit places it, and closes it on Esc, an outside press and the
// card menu opening (from the pointer or Shift+F10; board.spec.ts checks it).
// This adds what the kit doesn't: closing at once when the board scrolls or
// a drag starts. Focus on a row never opens it. A touch screen never hovers,
// so it never opens there. Everything a row leaves out shows here: the status,
// project, full title and notes, folder, branch, agent, PRs and tags. Names
// and notes are user text: child strings only.
import type { JSX } from '@solidjs/web';
import { createMemo, For, onCleanup, Show } from 'solid-js';
import { createHoverCardController, HoverCard, HoverCardContent } from '../kit/hover-card.tsx';
import { cn } from '../kit/utils.ts';
import type { Place } from '../nav/place.ts';
import { go } from '../nav/router.ts';
import type { Session } from '../sessions/store.ts';
import { tagBadge } from '../sessions/tags.tsx';
import { providerIcon } from '../ui/icons.tsx';
import { STATUS_NAMES } from './glyph.ts';
import { displayTitle, projectOf, shortPath, since } from './model.ts';
import { now, PrBadges, ProjectBadge, STATUS_TEXT, StatusGlyph } from './view.tsx';

// The rows' controller: each row is a trigger for it.
export const rowHover = createHoverCardController<Session>();

const NOTE = 'm-0 text-[.75rem] wrap-anywhere whitespace-pre-wrap';

// How a card's Pull requests tab opens, with `place` (the board's drawer):
// the panel's `openPrTab`, handed over by main.ts, as the board sits below the
// panel. Until then, the place alone.
type OpenPrTab = (card: string, place: Partial<Place>) => void;
let openPrTab: OpenPrTab = (card, place) => go({ ...place, tab: card, panel: 'pr' });
export function setOpenPrTab(open: OpenPrTab): void {
  openPrTab = open;
}

// A PR badge's plain click: the card opens (as a row's click opens it) on its
// Pull requests tab, and the hovercard closes.
function openPrs(id: string): void {
  rowHover.close();
  openPrTab(id, { drawer: true });
}

function Field(props: { name: string; children: JSX.Element }): JSX.Element {
  return (
    <>
      <dt class="text-muted-foreground">{props.name}</dt>
      <dd class="m-0 flex min-w-0 flex-wrap items-center gap-1 wrap-anywhere">{props.children}</dd>
    </>
  );
}

function RowDetails(props: { session: Session }): JSX.Element {
  const s = props.session;
  const card = s.card;
  const status = createMemo(() => card().status);
  const project = createMemo(() => projectOf(card()));
  return (
    <>
      <div class="hc-head flex min-w-0 items-center gap-1.5 text-[.75rem]">
        <StatusGlyph status={status()} />
        <span class={cn('hc-status-name', STATUS_TEXT)} data-status={status()}>
          {STATUS_NAMES[status()]}
        </span>
        <span class="hc-since text-muted-foreground tabular-nums">· {since(card().statusAt, now())}</span>
        <span class="ml-auto flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <ProjectBadge name={project()} />
          <span class="hc-project truncate">{project()}</span>
        </span>
      </div>
      <p class="hc-title m-0 text-[.8125rem] leading-snug font-semibold wrap-anywhere">{displayTitle(s.name())}</p>
      <Show when={card().note}>{(note) => <p class={cn(NOTE, 'hc-note text-muted-foreground')}>{note()}</p>}</Show>
      <Show when={card().cleanupNote}>
        {(text) => <p class={cn(NOTE, 'hc-cleanup-note text-muted-foreground')}>{text()}</p>}
      </Show>
      <Show when={card().prError}>{(err) => <p class={cn(NOTE, 'hc-pr-error text-destructive')}>{err()}</p>}</Show>
      <dl class="m-0 grid grid-cols-[4rem_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-[.75rem]">
        <Field name="Folder">{shortPath(card().cwd) || '~'}</Field>
        <Show when={card().branch}>
          {(branch) => (
            <Field name="Branch">
              <code class="font-mono">{branch()}</code>
            </Field>
          )}
        </Show>
        <Show when={card().agent} keyed>
          {(agent) => (
            <Field name="Agent">
              <span class="inline-flex flex-none [&_svg]:size-3">{providerIcon(agent)()}</span>
              <span>{agent}</span>
            </Field>
          )}
        </Show>
        <Show when={card().prs.length}>
          <Field name="PRs">
            <PrBadges prs={card().prs} onOpen={() => openPrs(s.id)} />
          </Field>
        </Show>
        <Show when={s.tags().length}>
          <Field name="Tags">
            <For each={s.tags()}>{(tag) => tagBadge(tag)}</For>
          </Field>
        </Show>
      </dl>
    </>
  );
}

// The shared hovercard, mounted once by App().
export function RowHovercardHost(): JSX.Element {
  // The board scrolling (or a list in it), or a drag starting, closes it: the
  // row it points at moves away.
  const onScroll = (e: Event) => {
    const board = document.getElementById('board');
    if (rowHover.isOpen() && e.target instanceof Node && board?.contains(e.target)) rowHover.close();
  };
  const onDrag = () => rowHover.isOpen() && rowHover.close();
  addEventListener('scroll', onScroll, true);
  addEventListener('dragstart', onDrag, true);
  onCleanup(() => {
    removeEventListener('scroll', onScroll, true);
    removeEventListener('dragstart', onDrag, true);
  });
  return (
    // Rows hand it only their hover (CardFrame): focus never opens it.
    <HoverCard controller={rowHover} delay={400} closeDelay={120}>
      <HoverCardContent class="row-hovercard w-90 max-w-[calc(100vw-1rem)]" side="bottom" align="start">
        {(state: { payload: unknown }) => (
          <Show when={state.payload as Session | undefined} keyed>
            {(s) => <RowDetails session={s} />}
          </Show>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
