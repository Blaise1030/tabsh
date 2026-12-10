// A card's menu's way in, kept out of the first page load: the menus' code
// (`move-menu.tsx`, with the kit's context menu and dropdown) loads the first
// time a card's menu opens, or the board's drawer shows its status button.
import { flush } from 'solid-js';
import { later } from '../kit/later.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Session } from '../sessions/store.ts';

type Menus = typeof import('./move-menu.tsx');
let loaded: Menus | null = null;
let mounted = false; // the shared menu is on the page
const menus = () =>
  import('./move-menu.tsx').then((m) => {
    loaded = m;
    return m;
  });

// The status's glyph, amber for Needs input (the board's view.tsx draws the same).
export const STATUS_GLYPH =
  'status-glyph inline-flex shrink-0 text-muted-foreground data-[status^=needs]:text-needs-input';

// The card on the board (a column's card or a list's row), as drawn now: a
// move draws it again in its new column.
export const cardEl = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#board .board-card[data-id="${CSS.escape(id)}"]`);

// After a move, focus goes back to the card where it now is, unless something
// else took it meanwhile (it is only lost while the card is drawn again). The
// card menu's moves and a row hovercard's Archive and Restore use it.
export function refocus(id: string): void {
  flush();
  const active = document.activeElement;
  if (active && active !== document.body && active.isConnected) return;
  cardEl(id)?.focus({ preventScroll: true });
}

// Opens the New card dialog on a card, to edit it (set by new-card.tsx).
let edit: (s: Session) => void = () => {};
export const editCard = (s: Session): void => edit(s);
export function setEditCard(fn: (s: Session) => void): void {
  edit = fn;
}

// The shared card menu, mounted by `ui/app.tsx`; nothing until it first opens.
export const CardMenuHost = later(() => menus().then((m) => m.CardMenuHost));

// The drawer bar's status button, its code loaded as it first shows.
export const DrawerMoveButton = later(() => menus().then((m) => m.DrawerMoveButton), { onMount: true });

// Whether a card's menu is open: a row's hovercard closes, and stays shut
// meanwhile (row-hovercard.tsx). Opening it on another card replaces it, so
// only the latest open's close clears it.
const [menuOpen, setMenuOpen] = syncSignal(false);
export const cardMenuOpen = menuOpen;
let opens = 0;

// Opens the card's menu at (x, y) on its element `el`: at once, in the
// event that asked, once the menu is on the page.
export function openCardMenu(s: Session, el: HTMLElement, x: number, y: number): void {
  const n = ++opens;
  setMenuOpen(true);
  const shut = () => n === opens && setMenuOpen(false);
  if (loaded && mounted) {
    void loaded.openCardMenu(s, el, x, y).then(shut, shut);
    return;
  }
  CardMenuHost.ready()
    .then(() => {
      mounted = true;
    })
    .then(menus)
    .then((m) => m.openCardMenu(s, el, x, y))
    .then(shut, (err) => {
      shut();
      console.error(err);
    });
}
