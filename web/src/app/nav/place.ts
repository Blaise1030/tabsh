export type View = 'terms' | 'board';
export type Step = 'tab' | 'view' | 'drawer' | 'panel' | 'file' | 'palette';
// What the panel's selected tab shows. The Pull request tab arrives with its slice.
export type PanelKind = 'explorer' | 'pr' | 'term' | 'file';
export type Place = {
  tab: string | null;
  // The panel's selected tab inside `tab`; null: the panel is closed.
  panel: PanelKind | null;
  // With `panel` `term`, the side terminal it shows.
  term: string | null;
  view: View;
  // On the board: the tab's terminal shows in a drawer beside it.
  drawer: boolean;
  // With `panel` `file`, the File tab it shows, and the line it scrolls to.
  file: string | null;
  line: number | null;
  palette: string | null;
};

export const HOME: Place = {
  tab: null,
  panel: null,
  term: null,
  view: 'board',
  drawer: false,
  file: null,
  line: null,
  palette: null,
};
export const STEPS: readonly Step[] = ['tab', 'view', 'drawer', 'panel', 'file', 'palette'];

// `explorer` is the old link for `panel=explorer`: read, never written (and dropped from a URL).
const KEYS = ['tab', 'panel', 'term', 'view', 'drawer', 'file', 'line', 'explorer', 'palette'];
const MAX_FILE = 4096;
const MAX_VALUE = 128;

// Only values that pass the limits survive; anything else reads as absent.
export function fromQuery(q: URLSearchParams): Partial<Place> {
  const out: Partial<Place> = {};
  const tab = q.get('tab');
  if (tab && tab.length <= MAX_VALUE) out.tab = tab;
  // `term=<id>` alone selects a side terminal, as `panel=term&term=<id>` does,
  // and `file=<path>` alone a File tab (which wins over a terminal, and both over
  // `explorer=1`, the old link for `panel=explorer`).
  const term = q.get('term');
  if (term && term.length <= MAX_VALUE) {
    out.term = term;
    out.panel = 'term';
  }
  const panel = q.get('panel');
  if (panel === 'term' || panel === 'file' || panel === 'explorer') out.panel = panel;
  const view = q.get('view');
  if (view === 'terms' || view === 'board') out.view = view;
  if (view === 'board' && q.get('drawer') === '1') out.drawer = true;
  const file = q.get('file');
  if (file && file.length <= MAX_FILE) {
    out.file = file;
    if (panel !== 'term') out.panel = 'file';
    const raw = q.get('line');
    if (raw && raw.length <= MAX_VALUE && /^\d+$/.test(raw) && Number(raw) > 0) out.line = Number(raw);
  }
  if (q.get('explorer') === '1' && out.panel === undefined) out.panel = 'explorer';
  const palette = q.get('palette');
  if (palette && /^[A-Za-z]{1,64}$/.test(palette)) out.palette = palette;
  return out;
}

export function toQuery(p: Place, keep: URLSearchParams): string {
  const q = new URLSearchParams(keep);
  for (const k of KEYS) q.delete(k);
  if (p.tab) q.set('tab', p.tab);
  if (p.panel) q.set('panel', p.panel);
  if (p.term) q.set('term', p.term);
  // The drawer only exists on the board, so its link names the view too.
  if (p.view !== 'board' || p.drawer) q.set('view', p.view);
  if (p.drawer) q.set('drawer', '1');
  if (p.file) {
    q.set('file', p.file);
    if (p.line) q.set('line', String(p.line));
  }
  if (p.palette) q.set('palette', p.palette);
  const s = q.toString();
  return s ? `?${s}` : '';
}

// A push closes the palette unless the patch sets it; a different tab drops the old tab's file
// and panel selection. Naming a terminal selects the panel's terminal, naming a file its File
// tab (the file, when both are named); with another tab (or none) selected, the panel has
// neither.
export function merge(from: Place, patch: Partial<Place>, how: 'push' | 'replace'): Place {
  const to = { ...from, ...patch };
  if (to.view !== 'board') to.drawer = false;
  if (how === 'push' && patch.palette === undefined) to.palette = null;
  if (patch.tab !== undefined && patch.tab !== from.tab && patch.file === undefined) to.file = null;
  if (patch.tab !== undefined && patch.tab !== from.tab && patch.term === undefined) to.term = null;
  if (patch.tab !== undefined && patch.tab !== from.tab && patch.panel === undefined) to.panel = null;
  if (patch.term && patch.panel === undefined) to.panel = 'term';
  if (patch.file && patch.panel === undefined) to.panel = 'file';
  if (to.panel !== 'term') to.term = null;
  if (to.panel !== 'file') to.file = null;
  if (patch.file !== undefined && patch.line === undefined) to.line = null;
  if (!to.file) to.line = null;
  return to;
}

export function changed(from: Place, to: Place): Step[] {
  const out: Step[] = [];
  if (from.tab !== to.tab) out.push('tab');
  if (from.view !== to.view) out.push('view');
  if (from.drawer !== to.drawer) out.push('drawer');
  if (from.panel !== to.panel || from.term !== to.term || from.file !== to.file) out.push('panel');
  if (from.file !== to.file || from.line !== to.line) out.push('file');
  if (from.palette !== to.palette) out.push('palette');
  return out;
}
