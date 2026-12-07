// A card's menu, as the kit's menus (UI SDK: focus, keys, typeahead, the top
// layer and placement are its own). Every card shares one context menu,
// opened from the card (view.tsx) by a right-click or a long press at the
// pointer, or by Shift+F10 at its corner, with the card as its subject; it
// stays pinned to that spot on the card as the board scrolls, and closes once
// the card scrolls out of its column or the board, or leaves the page. The
// drawer's status button opens a dropdown of the same rows below itself (the
// rows are the context menu kit's parts: both kit menus wrap UI SDK's one
// Menu, so either's parts work in either).
// The rows: the stages to move the card to (the current one checked, and not
// picked again), its Tags (a submenu, tags-submenu.tsx), Edit for a Backlog
// card still waiting on its prompt (in the New card dialog), Create PR for a
// worktree card, then Archive (Restore, for an archived card) and Delete
// session. Picking a stage in the card's own menu hands focus back to the
// card, in its new column. `card-menu.ts` loads this on first use.
import type { JSX } from '@solidjs/web';
import { createMemo, flush, Show } from 'solid-js';
import { ApiError, api } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  createMenuController,
} from '../kit/context-menu.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../kit/dropdown-menu.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { closeSession, type Session, type SessionInfo } from '../sessions/store.ts';
import { glyph, icons } from '../ui/icons.tsx';
import { editCard, STATUS_GLYPH } from './card-menu.ts';
import { STATUS_NAMES } from './glyph.ts';
import { COLUMNS, type Status } from './model.ts';
import { applyCard, cardOf, markMove, setStatus, unmarkMove } from './status.ts';
import { TagsSubmenu } from './tags-submenu.tsx';

const StatusGlyph = (props: { status: Status }): JSX.Element => (
  <i class={STATUS_GLYPH} data-status={props.status}>
    {glyph(props.status)}
  </i>
);

// The card on the board (a column's card or a list's row), as drawn now: a
// move draws it again in its new column.
const cardEl = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#board .board-card[data-id="${CSS.escape(id)}"]`);

// After a move, focus goes back to the card where it now is, unless something
// else took it meanwhile (it is only lost while the card is drawn again).
function refocus(id: string): void {
  flush();
  const active = document.activeElement;
  if (active && active !== document.body && active.isConnected) return;
  cardEl(id)?.focus({ preventScroll: true });
}

// The cards whose pull request is being made.
const creatingPr = new Set<string>();
function createPr(session: Session, draft: boolean): void {
  if (creatingPr.has(session.id)) return;
  creatingPr.add(session.id);
  // Open under the click gesture; set the URL after the daemon answers so
  // a popup blocker does not swallow Create PR. The PR's page gets no hold
  // on this one.
  const popup = window.open('about:blank', '_blank');
  if (popup) popup.opener = null;
  void (async () => {
    try {
      const info = await api<SessionInfo>('POST', `/${session.id}/pr`, { draft });
      if (!info) {
        popup?.close();
        return;
      }
      applyCard(session, { ...cardOf(info), prError: null });
      if (info.pr_url && popup) popup.location.href = info.pr_url;
      else popup?.close();
    } catch (err) {
      popup?.close();
      const message = err instanceof ApiError ? err.message : "Couldn't create the pull request";
      applyCard(session, { ...session.card(), prError: message });
    } finally {
      creatingPr.delete(session.id);
    }
  })();
}

// The rows, for one card. `refocus`: a move focuses the card again (its own
// menu's; the drawer's button keeps focus).
function CardMenuRows(props: { session: Session; refocus?: boolean }): JSX.Element {
  const s = props.session;
  const now = createMemo((): Status => s.card().status);
  const moveTo = (status: Status) => {
    if (now() === status) return;
    const prev = s.card();
    // This move animates: marked first, whichever of the optimistic write,
    // the response and its echo reaches the card first takes the mark.
    markMove(s.id, status);
    // Archive stops the shell; mark archived before Exit so the card stays.
    if (status === 'archived') applyCard(s, { ...prev, status: 'archived' });
    void setStatus(s, status)
      .then(() => props.refocus && refocus(s.id))
      .catch((err) => {
        console.error(err);
        unmarkMove(s.id);
        if (status === 'archived') applyCard(s, prev);
      });
  };
  // Its prompt can change until it starts.
  const editable = () => {
    const card = s.card();
    return card.status === 'backlog' && !!card.prompt;
  };
  const archived = () => now() === 'archived';
  const worktree = () => !!s.card().branch;
  return (
    <>
      <ContextMenuGroup>
        <ContextMenuLabel>Move to</ContextMenuLabel>
        <ContextMenuRadioGroup value={now()} onValueChange={(v) => moveTo(v as Status)}>
          {COLUMNS.map(({ status }) => (
            <ContextMenuRadioItem value={status} closeOnSelect disabled={now() === status} class="gap-2">
              <StatusGlyph status={status} />
              <span>{STATUS_NAMES[status]}</span>
            </ContextMenuRadioItem>
          ))}
        </ContextMenuRadioGroup>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <TagsSubmenu session={s} />
      <Show when={editable()}>
        <ContextMenuItem onSelect={() => editCard(s)}>
          {icons.edit()}
          <span>Edit card</span>
        </ContextMenuItem>
      </Show>
      <Show when={worktree()}>
        <ContextMenuItem onSelect={() => createPr(s, false)}>
          {icons.arrowUpRight()}
          <span>Create PR</span>
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => createPr(s, true)}>
          {icons.arrowUpRight()}
          <span>Create draft PR</span>
        </ContextMenuItem>
      </Show>
      <ContextMenuSeparator />
      {/* Archive, or for an archived card, Restore (to Backlog). */}
      <ContextMenuItem class="gap-2" onSelect={() => moveTo(archived() ? 'backlog' : 'archived')}>
        <StatusGlyph status={archived() ? 'backlog' : 'archived'} />
        <span>{archived() ? 'Restore' : 'Archive'}</span>
      </ContextMenuItem>
      <ContextMenuItem variant="destructive" onSelect={() => void closeSession(s)}>
        {icons.trash()}
        <span>Delete session</span>
      </ContextMenuItem>
    </>
  );
}

const MENU_CLASS = 'min-w-48';

// The card the shared menu is open on.
const [subject, setSubject] = syncSignal<Session | null>(null);
const cardMenu = createMenuController<Session>();

// Whether a card's box `c` shows: inside every scrolling list around it (its
// column's; in Focus the group's, then the stack of groups or the top list
// holding it), the board, and the window.
function inView(card: HTMLElement, c: DOMRect): boolean {
  if (!c.width) return false;
  const lists: Element[] = [];
  for (let l = card.closest('.board-cards'); l; l = l.parentElement?.closest('.board-cards') ?? null) lists.push(l);
  const boxes = [...lists, document.getElementById('board')].map((b) => b?.getBoundingClientRect());
  boxes.push(new DOMRect(0, 0, innerWidth, innerHeight));
  return boxes.every((b) => !b || (c.bottom > b.top && c.top < b.bottom && c.right > b.left && c.left < b.right));
}

// A spot on the card, (dx, dy) from its corner, read again as it moves (the
// card drawn again after a move is found by its id). Once the card is out of
// view or gone, the menu closes.
function pinned(id: string, el: HTMLElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  const dx = x - r.left;
  const dy = y - r.top;
  let last = new DOMRect(x, y, 0, 0);
  return {
    getBoundingClientRect: () => {
      const card = el.isConnected ? el : cardEl(id);
      const c = card?.getBoundingClientRect();
      if (!card || !c || !inView(card, c)) {
        queueMicrotask(() => cardMenu.close());
        return last;
      }
      last = new DOMRect(c.left + dx, c.top + dy, 0, 0);
      return last;
    },
  };
}

// Opens the card's menu at (x, y) on its element `el`.
export function openCardMenu(s: Session, el: HTMLElement, x: number, y: number): void {
  setSubject(s);
  flush();
  // The anchor closes it when it reads the card out of view; this checks on
  // every scroll and resize too, so it never depends on when the SDK looks.
  const check = () => {
    const card = el.isConnected ? el : cardEl(s.id);
    const c = card?.getBoundingClientRect();
    if (!card || !c || !inView(card, c)) cardMenu.close();
  };
  addEventListener('scroll', check, true);
  addEventListener('resize', check);
  void cardMenu.open({ payload: s, anchor: pinned(s.id, el, x, y) }).then(() => {
    removeEventListener('scroll', check, true);
    removeEventListener('resize', check);
  });
}

// The shared menu, mounted once by App() outside the board: its clicks never
// reach a card.
export function CardMenuHost(): JSX.Element {
  return (
    <ContextMenu controller={cardMenu}>
      <ContextMenuContent
        aria-label="Card"
        side="bottom"
        align="start"
        class={MENU_CLASS}
        finalFocus={() => {
          const s = subject();
          return s ? cardEl(s.id) : null;
        }}
      >
        <Show when={subject()} keyed>
          {(s) => <CardMenuRows session={s} refocus />}
        </Show>
      </ContextMenuContent>
    </ContextMenu>
  );
}

// The drawer bar's button: the active card's status, by name.
export function DrawerMoveButton(props: { session: () => Session | null }): JSX.Element {
  const status = (): Status => props.session()?.card().status ?? 'backlog';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(trigger) => (
          <Button {...trigger} variant="ghost" size="sm" class="drawer-move" title="Move to…">
            <span class="inline-flex items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:text-muted-foreground">
              <StatusGlyph status={status()} />
              {STATUS_NAMES[status()]}
              {icons.chevronDown()}
            </span>
          </Button>
        )}
      />
      <DropdownMenuContent aria-label="Card" side="bottom" align="end" class={MENU_CLASS}>
        <Show when={props.session()} keyed>
          {(s) => <CardMenuRows session={s} />}
        </Show>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
