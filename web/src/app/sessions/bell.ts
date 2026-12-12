// A BEL from a shell, unless you're looking at that terminal (the agent, or
// the panel's selected terminal, in a focused window), marks its tab and badges
// the favicon and title until you visit it.

import { looked, onScreen, type Session, store } from './store.ts';

const faviconSvg = (badge: boolean) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
      '<rect width="32" height="32" rx="7" fill="#18181b"/>' +
      '<path d="M8 11l5 5-5 5M15 22h9" fill="none" stroke="#e4e4e7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      (badge ? '<circle cx="25" cy="7" r="6.5" fill="#f97316" stroke="#18181b" stroke-width="2"/>' : '') +
      '</svg>',
  );
const FAVICON = faviconSvg(false);
const FAVICON_BELL = faviconSvg(true);
const favicon = () => document.getElementById('favicon') as HTMLLinkElement;

const rings = new WeakMap<Session, number>(); // a session → its latest ring or clear

export function ring(s: Session): void {
  if (looked(s)) return;
  markBell(s);
  // A side terminal's bell also marks its card: the strip tab and the badge.
  if (s.parent) {
    const card = store.sessions.find((c) => c.id === s.parent);
    if (card) markBell(card);
  }
}

function markBell(s: Session): void {
  const n = (rings.get(s) ?? 0) + 1;
  rings.set(s, n);
  if (s.bell() && !document.hidden) {
    // A repeated bell restarts the pulse: off for a drawn frame, then on
    // (unless it was cleared, or rang again, meanwhile).
    s.setBell(false);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (rings.get(s) !== n) return;
        s.setBell(true);
        updateBadge();
      }),
    );
    return;
  }
  s.setBell(true);
  updateBadge();
}

export function clearBell(s: Session | null): void {
  if (!s) return;
  rings.set(s, (rings.get(s) ?? 0) + 1);
  if (!s.bell()) return;
  s.setBell(false);
  updateBadge();
}

// The page's own title (`tabsh` on the board, `Factory · tabsh` on the Factory
// page), shown while no card is open.
const PAGE_TITLE = document.title || 'tabsh';

export function updateBadge(): void {
  const ringing = store.sessions.filter((x) => x.bell()).length;
  favicon().href = ringing ? FAVICON_BELL : FAVICON;
  const name = store.active?.name() ?? PAGE_TITLE;
  document.title = ringing ? `🔔 ${name}` : name;
}

export function initBell(): void {
  // Coming back to the browser tab counts as seeing the terminals on screen.
  const seen = () => {
    if (document.hidden) return;
    for (const s of onScreen()) {
      s.setUnread(false);
      clearBell(s);
    }
  };
  document.addEventListener('visibilitychange', seen);
  addEventListener('focus', seen);
  favicon().href = FAVICON;
}
