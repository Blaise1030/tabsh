// A row's hovercard: one for every row on the board, mounted by `ui/app.tsx`
// outside them (rows are its triggers, each with its session as the payload;
// see `CardFrame` in view.tsx). Resting the pointer on a row for 400 ms opens
// it to the right of the row, or to the left when that side has no room; it switches rows at once,
// stays while the pointer is in it, and closes 120 ms after the pointer leaves
// both. The kit places it, and closes it on Esc and an outside press. This
// adds what the kit doesn't: closing at once when the board scrolls, a drag
// starts or the card menu opens (from the pointer or Shift+F10; board.spec.ts
// checks it), and staying shut while that menu is open. Focus on a row never
// opens it; Space on a focused row does, with focus on its first control. It
// is a non-modal dialog named by the card's title: Tab moves through it, and
// Esc, Tab past its end or Shift+Tab before its start close it with focus
// back on the row. A touch screen never hovers, so it never opens there. Everything
// a row leaves out shows here: the status, project, full title and notes,
// folder, branch, agent, PRs and tags. Names and notes are user text: child
// strings only. It ends with the card menu's Open, Rename and Archive
// (Restore), each with the menu's icon and each closing it.
import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, onCleanup, Show } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { createHoverCardController, HoverCard, HoverCardContent } from '../kit/hover-card.tsx';
import { Kbd } from '../kit/kbd.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import type { Place } from '../nav/place.ts';
import { go } from '../nav/router.ts';
import type { Session } from '../sessions/store.ts';
import { tagBadge } from '../sessions/tags.tsx';
import { icons, providerIcon } from '../ui/icons.tsx';
import { cardEl, cardMenuOpen, refocus } from './card-menu.ts';
import { STATUS_NAMES } from './glyph.ts';
import { displayTitle, projectOf, type Status, shortPath, since } from './model.ts';
import { moveCard } from './status.ts';
import { now, PrBadges, ProjectBadge, STATUS_TEXT, StatusGlyph } from './view.tsx';

// The rows' controller: each row is a trigger for it.
export const rowHover = createHoverCardController<Session>();

// The card it shows, for its label (the kit hands the payload only to its
// children).
const [shown, setShown] = syncSignal<Session | undefined>(undefined);

// What Tab reaches in it, in order.
const tabbables = (el: HTMLElement): HTMLElement[] =>
  [...el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
    (c) => c.getClientRects().length > 0,
  );

// Space on a row (CardFrame): opens it against the row, then moves focus to
// its first control once it's on the page.
export function openRowHovercard(s: Session, row: HTMLElement): void {
  void rowHover.open({ payload: s, anchor: row });
  let frames = 0;
  const focusFirst = () => {
    const content = document.querySelector<HTMLElement>('.row-hovercard[data-open]');
    const first = content && shown() === s ? tabbables(content)[0] : undefined;
    if (first) first.focus({ preventScroll: true });
    else if (rowHover.isOpen() && ++frames < 30) requestAnimationFrame(focusFirst);
  };
  requestAnimationFrame(focusFirst);
}

// Tab past its last control, or Shift+Tab before its first, closes it and
// puts focus back on its row, as Esc does.
function onTab(e: KeyboardEvent): void {
  const s = shown();
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || !s) return;
  const all = tabbables(e.currentTarget as HTMLElement);
  const edge = e.shiftKey ? all[0] : all[all.length - 1];
  if (edge && document.activeElement !== edge) return;
  e.preventDefault();
  rowHover.close();
  cardEl(s.id)?.focus({ preventScroll: true });
}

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

// The terminal icon, which a screen reader would otherwise reach (edit and
// the status glyphs are already hidden).
const hidden = (svg: SVGSVGElement): SVGSVGElement => {
  svg.setAttribute('aria-hidden', 'true');
  return svg;
};

// Its last row: what a row's click and the card menu do (move-menu.tsx), and
// each closes it first. Each leads with the menu's icon for it (the terminal
// for Open), hidden from a screen reader, so its name stays its label. Open
// shows ↵ as a hint, as Enter on a row opens it (not as Open's own shortcut,
// so no aria-keyshortcuts); the menu's rows show no key, so Rename and
// Archive (Restore, to Backlog) show none. Archive and Restore focus the card
// again in its new place, as the menu's do.
function RowActions(props: { session: Session }): JSX.Element {
  const s = props.session;
  const archived = () => s.card().status === 'archived';
  const act = (fn: () => void) => () => {
    rowHover.close();
    fn();
  };
  // Focus goes to the row first, as the menu's close sends it there. Archive
  // draws the card in its new place at once, so focus follows it there then,
  // before the hovercard leaves the page: focus lost by then would go back
  // to the row's old neighbour.
  const moveTo = (status: Status) => {
    cardEl(s.id)?.focus({ preventScroll: true });
    const moving = moveCard(s, status);
    refocus(s.id);
    void moving.then((moved) => moved && refocus(s.id));
  };
  return (
    <div class="hc-actions flex items-center gap-1 border-t pt-2">
      <Button variant="ghost" size="sm" aria-label="Open" onClick={act(() => go({ tab: s.id, drawer: true }))}>
        {hidden(icons.terminal())}
        Open
        <Kbd aria-hidden="true">↵</Kbd>
      </Button>
      <Button variant="ghost" size="sm" onClick={act(() => go({ palette: `rename:${s.id}` }))}>
        {icons.edit()}
        Rename
      </Button>
      <Button
        variant="ghost"
        size="sm"
        class="ml-auto"
        onClick={act(() => moveTo(archived() ? 'backlog' : 'archived'))}
      >
        <StatusGlyph status={archived() ? 'backlog' : 'archived'} />
        {archived() ? 'Restore' : 'Archive'}
      </Button>
    </div>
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
  // The card menu opening closes it, and it stays shut while the menu is
  // open: the kit counts focus in the menu as in a hovercard holding controls,
  // and hovering the row would open it again over the menu.
  createEffect(cardMenuOpen, (open) => {
    if (open && rowHover.isOpen()) rowHover.close();
  });
  return (
    // Rows hand it only their hover (CardFrame), and an open from focus is
    // cancelled too: focus never opens it. Space does (openRowHovercard).
    // It's a non-modal dialog named by the card's title.
    <HoverCard
      controller={rowHover}
      delay={400}
      closeDelay={120}
      disabled={cardMenuOpen()}
      onOpenChange={(open, details) => open && details.reason === 'trigger-focus' && details.cancel()}
      onPayloadChange={(payload) => setShown(payload as Session | undefined)}
    >
      {/* Beside the row, level with its top. The kit flips to the left when
          the right side has no room, and keeps the card inside the window. */}
      <HoverCardContent
        class="row-hovercard w-90 max-w-[calc(100vw-1rem)]"
        side="right"
        align="start"
        role="dialog"
        aria-label={shown() ? displayTitle(shown()!.name()) : undefined}
        onKeyDown={onTab}
      >
        {(state: { payload: unknown }) => (
          <Show when={state.payload as Session | undefined} keyed>
            {(s) => (
              <>
                <RowDetails session={s} />
                <RowActions session={s} />
              </>
            )}
          </Show>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
