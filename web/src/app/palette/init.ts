// The palette's way in, kept out of the first page load: its keybindings, the
// settings and group buttons, and the palette step. The palette itself
// (`palette.tsx`, with the kit's Command and Dialog) loads the first time it
// opens, and is on the page from then on.
import { later } from '../kit/later.tsx';
import { modalOpen } from '../kit/modal.ts';
import { back, forward, go, here, onPlace } from '../nav/router.ts';
import { cycleTab, onActivate, store } from '../sessions/store.ts';
import { matchesKey } from '../settings/keys.ts';
import { current, keyHint } from '../settings/settings.ts';
import { visit } from './search.ts';

type View = typeof import('./palette.tsx');
let view: View | null = null;

// Mounted by `ui/app.tsx`; nothing until the palette first opens.
export const Palette = later(() =>
  import('./palette.tsx').then((m) => {
    view = m;
    m.init();
    return m.Palette;
  }),
);

// The cards gone to in this page, latest first, for the Sessions group's order.
let seen: string[] = [];
export const visits = (): string[] => seen;

const isOpen = (): boolean => !!view?.isOpened();

// Opening the palette is a push; when it is already open, it closes.
function openPalette(at: string = 'root'): void {
  if (view && isOpen()) view.closePalette();
  else go({ palette: at });
}

// The group button and its keybinding: the palette straight on its grouping
// page, closed again when it is already there.
function openGroupPalette(): void {
  if (view && isOpen()) {
    if (view.page() === 'tabGrouping') view.closePalette();
    else go({ palette: 'tabGrouping' }, 'replace');
    return;
  }
  openPalette('tabGrouping');
}

export function initPalette(): void {
  onActivate(() => {
    if (store.active) seen = visit(seen, store.active.id);
  });

  // Closed and never opened: nothing to do. Else the palette, loaded first,
  // opens on the place's page then (it may have moved on meanwhile).
  onPlace('palette', (to) => {
    if (view) return view.step(to);
    if (!to.palette) return undefined;
    Palette.ready().then(() => {
      const fix = view?.step(here());
      if (fix) go(fix, 'replace');
    }, console.error);
    return undefined;
  });

  // Added first, so a key being recorded never reaches the listeners below.
  window.addEventListener('keydown', (e) => view?.recordKey(e), true);
  window.addEventListener('keydown', (e) => view?.editKey(e), true);
  window.addEventListener('keydown', (e) => view?.backKey(e), true);
  window.addEventListener(
    'keydown',
    (e) => {
      if (!matchesKey(e, current.saved.keyPalette)) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      openPalette();
    },
    true,
  );

  // The next/previous tab keybindings cycle through tabs, wrapping at the ends.
  // (Ctrl+Tab and ⌘⇧[ ] belong to the browser and never reach the page.)
  window.addEventListener(
    'keydown',
    (e) => {
      if (isOpen()) return;
      const step = matchesKey(e, current.saved.keyNextTab) ? 1 : matchesKey(e, current.saved.keyPrevTab) ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      cycleTab(step);
    },
    true,
  );

  // The group keybinding opens the palette straight on its grouping page.
  window.addEventListener(
    'keydown',
    (e) => {
      if (isOpen()) return;
      if (!matchesKey(e, current.saved.keyGroupTabs)) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      openGroupPalette();
    },
    true,
  );

  // The back and forward keybindings walk the history, unless a dialog
  // other than the palette has the page.
  window.addEventListener(
    'keydown',
    (e) => {
      const step = matchesKey(e, current.saved.keyBack)
        ? 'back'
        : matchesKey(e, current.saved.keyForward)
          ? 'forward'
          : '';
      if (!step || modalOpen('#palette')) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      if (step === 'back') back();
      else forward();
    },
    true,
  );

  const settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
  keyHint(settingsBtn, 'Settings', 'keyPalette');
  settingsBtn.onclick = () => openPalette();

  // The group button beside it opens the palette on the grouping page.
  const groupBtn = document.getElementById('tab-group-btn') as HTMLButtonElement;
  keyHint(groupBtn, 'Group tabs', 'keyGroupTabs');
  groupBtn.onclick = openGroupPalette;
}
