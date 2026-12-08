// The board's motion: when a hook or the card menu changes a card's status,
// a copy of the card (the ghost) travels from where it was to where it went,
// over the board's scrollers, which would clip a row sliding between them.
// The real card is already at its new place, hidden until the ghost lands. A
// move to or from a place you can't see fades instead (motion.ts plans which).
// The layer is a fixed element on the page, made at the first ghost, as big as
// `#board` and clipping to it; the component only registers the board's mover
// (status.ts's `setMotion`) and watches what cancels a ghost.
import type { JSX } from '@solidjs/web';
import { createEffect, flush, onCleanup, onSettled } from 'solid-js';
import type { Session } from '../sessions/store.ts';
import { type Box, canStart, clipBox, planMove, seen } from './motion.ts';
import { setMotion } from './status.ts';

const SLIDE_MS = 250;
const FADE_MS = 150;

// One animation running: a ghost (sliding or fading), or the real card's own
// fade-in. `release` shows the real card again.
interface Entry {
  ghost: HTMLElement | null;
  anim: Animation;
  release: () => void;
}

const boardEl = (): HTMLElement | null => document.getElementById('board');
const rowOf = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`#board .board-card[data-id="${CSS.escape(id)}"]`);

const boxOf = (r: DOMRect): Box => ({ top: r.top, left: r.left, width: r.width, height: r.height });

// What a row is seen through: the board and every scrolling box between.
function clipOf(row: HTMLElement): Box {
  const board = boardEl();
  if (!board) return clipBox([]);
  const boxes = [boxOf(board.getBoundingClientRect())];
  for (let e = row.parentElement; e && e !== board; e = e.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(e);
    if ([overflowX, overflowY].some((o) => o === 'auto' || o === 'scroll' || o === 'hidden'))
      boxes.push(boxOf(e.getBoundingClientRect()));
  }
  return clipBox(boxes);
}

// A copy of the row that nothing can reach: no ids, no focus, no drag, no
// accessible name, and no pointer events (the layer's). It keeps
// `aria-current`, so the card open in the drawer slides with its selected
// fill and border; the copy is hidden from assistive tech either way.
function ghostOf(row: HTMLElement): HTMLElement {
  const ghost = row.cloneNode(true) as HTMLElement;
  for (const e of [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]) {
    for (const a of [...e.attributes]) {
      if (
        a.name === 'id' ||
        a.name === 'data-id' ||
        a.name === 'tabindex' ||
        a.name === 'draggable' ||
        (a.name.startsWith('aria-') && a.name !== 'aria-current')
      )
        e.removeAttribute(a.name);
    }
  }
  ghost.classList.remove('dragging', 'drop-before', 'drop-end', 'drop-into');
  // A list row is transparent over the board; the ghost passes over others.
  if (getComputedStyle(row).backgroundColor === 'rgba(0, 0, 0, 0)') ghost.style.backgroundColor = 'var(--background)';
  ghost.classList.add('absolute', 'm-0', 'shadow-lg', 'pointer-events-none');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  ghost.setAttribute('data-board-ghost', '');
  return ghost;
}

export function MotionLayer(props: {
  // Whether the board is on the page (shown, and not behind the expanded drawer).
  visible: () => boolean;
  layout: () => unknown;
  filter: () => unknown;
  list: () => Session[];
}): JSX.Element {
  const running = new Map<string, Entry>();
  let layer: HTMLElement | null = null;
  let follow: ResizeObserver | null = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // As big as the board, and clipping to it.
  const fit = (): void => {
    const board = boardEl();
    if (!layer || !board) return;
    const r = board.getBoundingClientRect();
    layer.style.left = `${r.left}px`;
    layer.style.top = `${r.top}px`;
    layer.style.width = `${r.width}px`;
    layer.style.height = `${r.height}px`;
  };
  const layerEl = (): HTMLElement => {
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'pointer-events-none fixed z-50 overflow-hidden';
      layer.setAttribute('data-board-motion', '');
      document.body.append(layer);
      follow = new ResizeObserver(fit);
      const board = boardEl();
      if (board) follow.observe(board);
    }
    fit();
    return layer;
  };

  // Ends the animation of a card: its ghost goes (unless kept to start the
  // next from) and the real card shows.
  const end = (id: string, keep = false): void => {
    const entry = running.get(id);
    if (!entry) return;
    running.delete(id);
    entry.anim.cancel();
    if (!keep) entry.ghost?.remove();
    entry.release();
  };
  const endAll = (): void => {
    for (const id of [...running.keys()]) end(id);
  };
  const track = (id: string, entry: Entry): void => {
    running.set(id, entry);
    const done = () => {
      if (running.get(id) === entry) end(id);
    };
    entry.anim.addEventListener('finish', done);
  };

  // The ghost is drawn at `at`, in the layer's own coordinates.
  const place = (ghost: HTMLElement, at: Box): void => {
    const l = layerEl().getBoundingClientRect();
    ghost.style.left = `${at.left - l.left}px`;
    ghost.style.top = `${at.top - l.top}px`;
    ghost.style.width = `${at.width}px`;
    ghost.style.height = `${at.height}px`;
    if (ghost.parentElement !== layer) layer?.append(ghost);
  };

  const move = (id: string, apply: () => void, animate: boolean): void => {
    const prior = running.get(id);
    // The cheap gates, before anything is measured: a burst of hook events
    // with nothing to draw forces no layout. Another change of a card whose
    // ghost is flying ends it, and goes on from it if it may animate too.
    const may =
      animate &&
      props.visible() &&
      !document.hidden &&
      !reduced.matches &&
      (prior !== undefined || canStart(running.size));
    if (!may) {
      end(id);
      apply();
      return;
    }
    // Where it is now: where its ghost is drawn, or its row.
    let from: Box | null = null;
    let clipFrom = clipBox([]);
    let ghost: HTMLElement | null = null;
    if (prior?.ghost) {
      from = boxOf(prior.ghost.getBoundingClientRect());
      clipFrom = boxOf(layerEl().getBoundingClientRect());
      ghost = prior.ghost;
    } else {
      const row = rowOf(id);
      if (row) {
        from = boxOf(row.getBoundingClientRect());
        clipFrom = clipOf(row);
        if (seen(from, clipFrom)) ghost = ghostOf(row);
      }
    }
    end(id, true);
    apply();
    flush(); // the new row is on the page
    const row = rowOf(id);
    const to = row ? boxOf(row.getBoundingClientRect()) : null;
    const plan = planMove(from, to, clipFrom, row ? clipOf(row) : clipBox([]));
    if (plan.kind === 'slide' && ghost && row) {
      place(ghost, plan.from);
      const anim = ghost.animate(
        [
          { transform: 'translate(0, 0)', width: `${plan.from.width}px`, height: `${plan.from.height}px` },
          {
            transform: `translate(${plan.to.left - plan.from.left}px, ${plan.to.top - plan.from.top}px)`,
            width: `${plan.to.width}px`,
            height: `${plan.to.height}px`,
          },
        ],
        { duration: SLIDE_MS, easing: 'ease-out', fill: 'both' },
      );
      row.style.opacity = '0';
      track(id, { ghost, anim, release: () => row.style.removeProperty('opacity') });
    } else if (plan.kind === 'fade-out' && ghost) {
      place(ghost, plan.at);
      const anim = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: FADE_MS,
        easing: 'ease-out',
        fill: 'both',
      });
      track(id, { ghost, anim, release: () => {} });
    } else if (plan.kind === 'fade-in' && row) {
      ghost?.remove();
      const anim = row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out' });
      track(id, { ghost: null, anim, release: () => {} });
    } else {
      ghost?.remove();
    }
  };
  setMotion(move);

  // What ends a ghost besides its card changing again: the layout, a filter
  // or view, the board going out of sight, a card leaving the page, the page
  // hidden, and a wish for reduced motion.
  createEffect(props.layout, endAll, { defer: true });
  createEffect(props.filter, endAll, { defer: true });
  createEffect(props.visible, endAll, { defer: true });
  createEffect(
    () => props.list().map((s) => s.id),
    (ids) => {
      for (const id of [...running.keys()]) if (!ids.includes(id)) end(id);
    },
    { defer: true },
  );
  onSettled(() => {
    const hidden = () => {
      if (document.hidden) endAll();
    };
    const wish = () => {
      if (reduced.matches) endAll();
    };
    document.addEventListener('visibilitychange', hidden);
    reduced.addEventListener('change', wish);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      reduced.removeEventListener('change', wish);
    };
  });
  onCleanup(() => {
    setMotion(null);
    endAll();
    follow?.disconnect();
    layer?.remove();
  });
  return null;
}
