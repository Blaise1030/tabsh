// The app's two pages: the board (`/app/`) and the Factory (`/app/factory/`, F14). They
// share one bundle; each page's HTML names which it is, and a link between them carries
// only what keeps the same daemon and token in reach. Pure, so node --test can load it.

export type PageKind = 'board' | 'factory';

export const PAGE_PATHS: Record<PageKind, string> = { board: '/app/', factory: '/app/factory/' };

/** Which page this is, from its `tabsh-page` meta tag: anything but `factory` is the board. */
export const pageKindOf = (content: string | null | undefined): PageKind =>
  content === 'factory' ? 'factory' : 'board';

/**
 * The href of a link to the other page, opened in the same tab. It keeps a `?daemon=`
 * override (the token is stored under that daemon's name), drops the place (it belongs to
 * the page it was on), and carries the token's fragment only where this page keeps it in
 * its own address (another device, `keepsTokenInAddress`); on this machine never, even
 * before the page has cleared the pairing link's fragment.
 */
export function pageHref(to: PageKind, here: { search: string; hash: string; keepsToken: boolean }): string {
  const daemon = new URLSearchParams(here.search).get('daemon');
  const query = daemon === null ? '' : `?${new URLSearchParams({ daemon })}`;
  const fragment = here.keepsToken && /^#token=[0-9a-f]+$/i.test(here.hash) ? here.hash : '';
  return `${PAGE_PATHS[to]}${query}${fragment}`;
}

/** The palette's row to the other page (F14.4): the one way across besides the header's link. */
export const pageRow = (here: PageKind): { to: PageKind; label: string } =>
  here === 'factory' ? { to: 'board', label: 'Back to the board' } : { to: 'factory', label: 'Open Factory' };
