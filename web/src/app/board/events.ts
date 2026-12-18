// Card status changes pushed by the daemon (hooks, other browsers). A
// dropped socket reconnects and re-reads the list, so nothing is missed. A
// hook moving a card to Needs input or Completed notifies (notify.ts). A
// hook's move puts the card last in its new column, as the daemon does.
// It also carries each session's activity (output, throttled, and bells), so
// a parked tab, which has no socket, still shows unread and rings, and is
// renamed by the title its shell sets (a card dragged to In progress starts
// its agent with no terminal on screen). A card made elsewhere (another
// browser, or `tabsh new`) arrives whole and is added where it is, and a
// card's tags changed elsewhere (`tabsh tag`) reach it whole.
import { boardEventsUrl } from '../daemon/client.ts';
import { type ActivityKind, activityEffect } from '../sessions/activity.ts';
import { ring } from '../sessions/bell.ts';
import { type CardPr, findTerm, isOnScreen, SCOPE, type SessionInfo, store, sync } from '../sessions/store.ts';
import { orderTabs, setName } from '../sessions/tabs.ts';
import { applyTags } from '../sessions/tags.tsx';
import { openSession, parkedMs } from '../sessions/terminal.tsx';
import { asStatus, dropOrder, inScope, prsOf } from './model.ts';
import { notifyStatus } from './notify.ts';
import { applyCard } from './status.ts';

// Keyed by `session`, not `id`, so pages from before it ignore it.
interface ActivityEvent {
  session: string;
  activity: ActivityKind;
  /** How long ago the output it reports came (a trailing signal). */
  age_ms: number;
  /** The title its shell set since the last signal, if it changed. */
  title?: string;
}

// Keyed by `created`, not `id`, so pages from before it ignore it.
interface CreatedEvent {
  created: SessionInfo;
}

// Keyed by `pr`, not `id`, so pages from before it ignore it. It carries the
// card's PRs whole; an older daemon sends only `pr_url` and `pr_state`.
interface PrEvent {
  pr: { session: string; pr_url: string; pr_state: string; prs?: CardPr[] };
}

// Keyed by `tags`, not `id`, so pages from before it ignore it. It carries
// the card's tags whole (the board, another browser, or `tabsh tag`).
interface TagsEvent {
  tags: { session: string; tags: string[] };
}

interface BoardEvent {
  id: string;
  status: string;
  status_at: number;
  note: string | null;
  cleanup_note?: string | null;
  source?: 'user' | 'hook';
  resync?: boolean;
}

// Every event carries a `scope`: this page ignores the events of the cards it
// does not list (the board page the factory's, the Factory page the manual
// ones, F14.3). An older daemon sends none.
interface Scoped {
  scope?: 'manual' | 'factory' | 'all';
}

export function initBoardEvents(): void {
  const ws = new WebSocket(boardEventsUrl());
  ws.onopen = () => void sync().catch(() => {});
  ws.onmessage = (e) => {
    const ev = JSON.parse(e.data) as (BoardEvent | ActivityEvent | CreatedEvent | PrEvent | TagsEvent) & Scoped;
    if (!inScope(ev, SCOPE)) return;
    if ('activity' in ev) return onActivity(ev);
    // Added, not re-read: a sync would undo the order a page just gave a
    // card it made itself. openSession keeps one per id, so the page that
    // made it, whichever arrives first, still has one.
    if ('created' in ev) return void openSession(ev.created);
    if ('pr' in ev) {
      const s = store.sessions.find((x) => x.id === ev.pr.session);
      if (!s) return;
      applyCard(s, {
        ...s.card(),
        prs: prsOf({ ...ev.pr, branch: s.card().branch }),
        prError: null,
      });
      return;
    }
    if ('tags' in ev) {
      const s = store.sessions.find((x) => x.id === ev.tags.session);
      if (s) applyTags(s, ev.tags.tags);
      return;
    }
    if (ev.resync) return void sync().catch(() => {});
    const s = store.sessions.find((x) => x.id === ev.id);
    if (!s) return;
    const before = s.card().status;
    const status = asStatus(ev.status);
    const moved = ev.source === 'hook' && status !== before;
    // A hook's move animates; it reorders the tabs inside what is drawn, so
    // the card's old place is read before the reorder and its new one after.
    applyCard(
      s,
      {
        ...s.card(),
        status,
        statusAt: ev.status_at,
        note: ev.note,
        cleanupNote: ev.cleanup_note !== undefined ? ev.cleanup_note : s.card().cleanupNote,
      },
      moved
        ? {
            animate: true,
            also: () => {
              const items = store.sessions.map((x) => ({ id: x.id, card: x.card() }));
              orderTabs(dropOrder(items, s.id, status, null));
            },
          }
        : undefined,
    );
    if (moved) notifyStatus(s, status, ev.note);
  };
  ws.onclose = () => setTimeout(initBoardEvents, 1000);
}

function onActivity(ev: ActivityEvent): void {
  const s = findTerm(ev.session);
  if (!s) return;
  const target = { closed: s.closed, parkedMs: parkedMs(s), active: isOnScreen(s) };
  const effect = activityEffect(target, ev.activity, ev.age_ms ?? 0);
  if (effect.unread) s.setUnread(true);
  if (effect.ring) ring(s);
  // As terminal.ts does with xterm's title, which a parked tab doesn't have.
  if (ev.title && !s.closed && !s.pinned && parkedMs(s) !== null) setName(s, ev.title);
}
