// Where a card's open panel tabs (its File paths, and whether its Explorer and
// Pull request are open) are kept in this browser, so a reload reopens them:
// the text under `tabsh.panel` (what it holds, and how it is read, is
// panel/model.ts's). `tabsh.files`, where an earlier version kept one file per
// card, is read once when there is no `tabsh.panel` yet, then removed.
const PANEL_KEY = 'tabsh.panel';
const LEGACY_KEY = 'tabsh.files';

export function readRemembered(): { panel: string | null; legacy: string | null } {
  try {
    return { panel: localStorage.getItem(PANEL_KEY), legacy: localStorage.getItem(LEGACY_KEY) };
  } catch {
    return { panel: null, legacy: null };
  }
}

export function writeRemembered(text: string): void {
  try {
    localStorage.setItem(PANEL_KEY, text);
    localStorage.removeItem(LEGACY_KEY);
  } catch {}
}
