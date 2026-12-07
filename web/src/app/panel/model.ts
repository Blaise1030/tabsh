// What the panel holds, as plain data: its tabs (a card's side terminals, so
// far), the entries its menu offers, a registry of tab bodies, and the
// correction a place needs to name an open tab. Pure: no DOM.

import type { PanelKind, Place } from '../nav/place.ts';

// One tab. A kind is added here with the slice that builds its body.
export type PanelItem = { kind: 'term'; id: string };

export const itemKey = (item: PanelItem): string => `${item.kind}:${item.id}`;

// The card's terminal tabs, in the order of its side terminals.
export function termItems(sideIds: readonly string[]): PanelItem[] {
  return sideIds.map((id) => ({ kind: 'term', id }));
}

// An entry of the Panel menu: picking it opens a tab of `kind`.
export type PanelEntry = { kind: PanelKind; label: string };

const ENTRIES: readonly PanelEntry[] = [{ kind: 'term', label: 'Terminal' }];

export function menuEntries(): readonly PanelEntry[] {
  return ENTRIES;
}

// Tab bodies by the kind of their tab: each feature registers its own, so the
// panel never names one.
export function createRegistry<B>(): {
  register(kind: PanelKind, body: B): void;
  get(kind: PanelKind): B | undefined;
  kinds(): PanelKind[];
} {
  const bodies = new Map<PanelKind, B>();
  return {
    register(kind, body) {
      if (!bodies.has(kind)) bodies.set(kind, body);
    },
    get: (kind) => bodies.get(kind),
    kinds: () => [...bodies.keys()],
  };
}

// The patch that makes `place` name an open tab, or undefined when it already
// does: tabs open and none selected selects the first; a terminal that is not
// open (closed, or never was) gives way to it; no tabs closes the panel.
export function reconcile(
  items: readonly PanelItem[],
  place: Pick<Place, 'panel' | 'term'>,
): Pick<Place, 'panel' | 'term'> | undefined {
  if (place.panel === 'term' && items.some((i) => i.kind === 'term' && i.id === place.term)) return undefined;
  if (place.panel !== null && place.panel !== 'term') return undefined;
  const first = items[0];
  if (first) return { panel: 'term', term: first.id };
  return place.panel === null ? undefined : { panel: null, term: null };
}
