// A card's menu's way in, kept out of the first page load: the menus' code
// (`move-menu.tsx`, with the kit's context menu and dropdown) loads the first
// time a card's menu opens, or the board's drawer shows its status button.
import { later } from '../kit/later.tsx';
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

// Opens the card's menu at (x, y) on its element `el`: at once, in the
// event that asked, once the menu is on the page.
export function openCardMenu(s: Session, el: HTMLElement, x: number, y: number): void {
  if (loaded && mounted) {
    loaded.openCardMenu(s, el, x, y);
    return;
  }
  CardMenuHost.ready()
    .then(() => {
      mounted = true;
    })
    .then(menus)
    .then((m) => m.openCardMenu(s, el, x, y), console.error);
}
