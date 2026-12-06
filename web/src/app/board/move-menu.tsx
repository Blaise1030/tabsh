// A card's menu, as the kit's menus (UI SDK: focus, keys, typeahead, the top
// layer and placement are its own). Every card shares one context menu,
// opened from the card (view.tsx) by a right-click or a long press at the
// pointer, or by Shift+F10 at its corner, with the card as its subject; it
// stays pinned to that spot on the card as the board scrolls. The drawer's
// status button opens a dropdown of the same rows below itself.
// The rows: the stages to move the card to (the current one checked, and not
// picked again), its Tags (a submenu, tags-submenu.tsx), Edit for a Backlog
// card still waiting on its prompt (in the New card dialog), Create PR for a
// worktree card, then Archive (Restore, for an archived card) and Delete
// session. Picking a stage hands focus back to the card, in its new column.
import { type JSX, render } from '@solidjs/web';
import { createMenuController } from '@ui-sdk/solid/menu';
import { createMemo, flush, Show } from 'solid-js';
import { ApiError, api } from '../daemon/client.ts';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
} from '../kit/context-menu.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../kit/dropdown-menu.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { closeSession, type Session, type SessionInfo } from '../sessions/store.ts';
import { glyph, icons } from '../ui/icons.tsx';
import { STATUS_NAMES } from './glyph.ts';
import { COLUMNS, type Status } from './model.ts';
import { applyCard, cardOf, setStatus } from './status.ts';
import { TagsSubmenu } from './tags-submenu.tsx';

// Opens the New card dialog on a card, to edit it (set by new-card.tsx).
let editCard: (s: Session) => void = () => {};
export function setEditCard(fn: (s: Session) => void): void {
  editCard = fn;
}

const StatusGlyph = (props: { status: Status }): JSX.Element => (
  <i class="status-glyph" data-status={props.status}>
    {glyph(props.status)}
  </i>
);

// The card on the board (a column's card or a list's row), as drawn now: a
// move draws it again in its new column.
const cardEl = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#board .board-card[data-id="${CSS.escape(id)}"]`);

// After a move, focus goes back to the card where it now is, unless something
// else took it meanwhile.
function refocus(id: string): void {
  flush();
  const active = document.activeElement;
  if (active && active !== document.body && active.isConnected && !active.matches('.board-card')) return;
  cardEl(id)?.focus({ preventScroll: true });
}

let creatingPr = false;
function createPr(session: Session, draft: boolean): void {
  if (creatingPr) return;
  creatingPr = true;
  // Open under the click gesture; set the URL after the daemon answers so
  // a popup blocker does not swallow Create PR.
  const popup = window.open('about:blank', '_blank');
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
      creatingPr = false;
    }
  })();
}

// The rows, for one card.
function CardMenuRows(props: { session: Session }): JSX.Element {
  const s = props.session;
  const now = createMemo((): Status => s.card().status);
  const moveTo = (status: Status) => {
    if (now() === status) return;
    const prev = s.card();
    // Archive stops the shell; mark archived before Exit so the card stays.
    if (status === 'archived') applyCard(s, { ...prev, status: 'archived' });
    void setStatus(s, status)
      .then(() => refocus(s.id))
      .catch((err) => {
        console.error(err);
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

// A spot on the card, (dx, dy) from its corner, read again as it moves.
function pinned(el: HTMLElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  const dx = x - r.left;
  const dy = y - r.top;
  return {
    getBoundingClientRect: () => {
      const c = (el.isConnected ? el : (cardEl(el.dataset.id ?? '') ?? el)).getBoundingClientRect();
      return new DOMRect(c.left + dx, c.top + dy, 0, 0);
    },
  };
}

// Opens the card's menu at (x, y) on its element `el`.
export function openCardMenu(s: Session, el: HTMLElement, x: number, y: number): void {
  setSubject(s);
  flush();
  void cardMenu.open({ payload: s, anchor: pinned(el, x, y) });
}

// The shared menu, on the page's body: outside every card, so its clicks
// never reach one.
function CardMenuHost(): JSX.Element {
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
          {(s) => <CardMenuRows session={s} />}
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
      <DropdownMenuTrigger class="btn drawer-move" data-variant="ghost" data-size="sm" title="Move to…">
        <span class="inline-flex items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:text-muted-foreground">
          <StatusGlyph status={status()} />
          {STATUS_NAMES[status()]}
          {icons.chevronDown()}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label="Card" side="bottom" align="end" class={MENU_CLASS}>
        <Show when={props.session()} keyed>
          {(s) => <CardMenuRows session={s} />}
        </Show>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function initMoveMenu(): void {
  const host = document.createElement('div');
  host.id = 'card-menu-host';
  document.body.append(host);
  render(() => <CardMenuHost />, host);
}
