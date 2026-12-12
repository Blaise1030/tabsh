import { type PageKind, pageHref } from '../nav/page.ts';

// Accepts a pairing link, its `#token=…` fragment, or the bare token.
export function parseToken(text: string): string | null {
  const t = text.trim();
  return /token=([0-9a-f]+)/i.exec(t)?.[1] ?? (/^[0-9a-f]{32,}$/i.test(t) ? t : null);
}

// Whether the pairing link's token stays in the address bar: only on another
// device, which reaches the daemon by IP. Saving the page to an iPhone's home
// screen keeps the address but not the storage, so it needs the token there.
export function keepsTokenInAddress(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return !host.startsWith('127.');
  return host.includes(':') && host !== '::1' && !/^::ffff:127\./.test(host);
}

// The copy of the page the daemon serves, for WebKit, which won't let the
// hosted page reach a plain-http daemon: the same page (`path`, the board's
// `/app/` or the Factory's `/app/factory/`). The token rides in the fragment
// only when the hosted page holds one; there is no handoff through the daemon.
export function localAppUrl(daemon: string, token: string | null, path = '/app/'): string {
  const base = daemon.replace(/\/+$/, '').replace(/:\/\/(127\.0\.0\.1|localhost):/, '://tabsh.localhost:');
  return `${base}${path}${token ? `#token=${token}` : ''}`;
}

// A link from this page to the app's other one (F14.2), from where this page
// is: the token's fragment rides along only where the address keeps it.
export const pageLink = (to: PageKind, here: { hostname: string; search: string; hash: string }): string =>
  pageHref(to, { search: here.search, hash: here.hash, keepsToken: keepsTokenInAddress(here.hostname) });
