// A tab on the strip: its card's glyph, its name and its close button, all
// following its session's states. A click picks it, a middle-click or its
// button closes it, a right-click opens its tag menu. A copy (`.mirror`) is
// another group's place for a tab with several tags, and acts for it.

import type { JSX } from '@solidjs/web';
import { createMemo, createRenderEffect } from 'solid-js';
import { STATUS_NAMES } from '../board/glyph.ts';
import type { Card } from '../board/model.ts';
import { Button } from '../kit/button.tsx';
import { listen } from '../kit/listen.ts';
import { glyph, icons } from '../ui/icons.tsx';
import { tagBar } from './labels.ts';
import { active, closeSession, pick, type Session } from './store.ts';
import { openTagMenu } from './tags.tsx';

const statusTitle = (card: Card): string =>
  card.note ? `${STATUS_NAMES[card.status]}: ${card.note}` : STATUS_NAMES[card.status];

const tabSessions = new WeakMap<Element, Session>(); // a tab or copy → its session

// `grow: false` draws it at full width at once: a tab moving to a new place
// (another group, a regroup) rather than first appearing. Its node is made
// once: a rename only changes its text, so a drag holding it goes on.
// A tab's close button shows while the tab is hovered or selected, or it has focus.
const TAB_CLOSE =
  'shrink-0 opacity-0 focus-visible:opacity-100 [.tab:hover_&]:opacity-100 [.tab[aria-selected=true]_&]:opacity-100';

// Browser-style sizing: every tab gets the same width (`width`, not just
// flex-basis, so the strip's own size counts full-width tabs), shrinking
// evenly as tabs are added until they hit the minimum, after which the strip
// scrolls. Flat: unselected tabs sit straight on the strip, the selected one
// a muted fill.
const TAB = [
  'relative flex h-7 w-(--tab-max) max-w-(--tab-max) min-w-(--tab-min) flex-[0_1_auto] cursor-pointer select-none items-center gap-2 overflow-hidden whitespace-nowrap rounded-md bg-transparent pr-1 pl-2.5 text-muted-foreground text-sm',
  '[transition:max-width_.2s_ease,min-width_.2s_ease,padding_.2s_ease,opacity_.15s_ease,background-color_.15s_ease,color_.15s_ease] motion-reduce:transition-none',
  'hover:not-aria-selected:bg-[color-mix(in_srgb,transparent_50%,var(--muted))] hover:text-foreground aria-selected:bg-muted aria-selected:font-medium aria-selected:text-foreground',
  // New tabs grow in from nothing; closed tabs shrink away before removal.
  '[&.entering]:min-w-0 [&.entering]:max-w-0 [&.entering]:px-0 [&.entering]:opacity-0',
  '[&.leaving]:pointer-events-none [&.leaving]:min-w-0 [&.leaving]:max-w-0 [&.leaving]:px-0 [&.leaving]:opacity-0',
  // A tab being dragged rides above the others and follows the pointer; over
  // a group's label, it lets the label's highlight show through; over a group
  // it can't join (another repo's), it goes back when let go.
  '[&.dragging]:z-1 [&.dragging]:cursor-grabbing [&.dragging]:bg-muted [&.dragging]:shadow-[0_2px_8px_rgb(0_0_0/.25)] [&.dragging.over-label]:opacity-55 [&.dragging.no-drop]:cursor-not-allowed',
  // A tagged tab has a short bar in its tags' colors in front of its name.
  "[&.tagged]:pl-[1.125rem] [&.tagged]:after:absolute [&.tagged]:after:top-1/2 [&.tagged]:after:left-[.4375rem] [&.tagged]:after:h-4 [&.tagged]:after:w-[3px] [&.tagged]:after:-translate-y-1/2 [&.tagged]:after:rounded-[2px] [&.tagged]:after:bg-(--tag) [&.tagged]:after:content-['']",
  // Unread output shows a dot before its label, like the favicon badge; a
  // bell (BEL: a finished build, an agent waiting for input) wins over it.
  "[&:is(.unread,.bell)]:before:-mr-0.5 [&:is(.unread,.bell)]:before:size-[7px] [&:is(.unread,.bell)]:before:shrink-0 [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-primary [&:is(.unread,.bell)]:before:content-['']",
  '[&.bell]:before:animate-bell-pulse [&.bell]:before:bg-bell motion-reduce:[&.bell]:before:animate-none',
  // An archived card's tab shows only while it is the active one.
  '[&.archived:not([aria-selected=true])]:hidden',
].join(' ');

export function Tab(props: { session: Session; group?: string; copy?: boolean; grow?: boolean }): JSX.Element {
  const s = props.session;
  const group = props.group;
  const grow = !props.copy && props.grow !== false;
  const base = props.copy ? 'tab mirror' : grow ? 'tab entering' : 'tab';
  const card = s.card;
  const name = s.name;
  const tags = s.tags;
  // Only a change of status redraws the glyph (a new note doesn't).
  const status = createMemo(() => card().status);
  const selected = () => active() === s;
  const node = (
    // biome-ignore lint/a11y/useFocusableInteractive: a div, as it holds its Close button, which a button can't
    // biome-ignore lint/a11y/useKeyWithClickEvents: a div, as it holds its Close button, which a button can't
    <div
      class={[
        base,
        TAB,
        {
          active: selected(),
          bell: s.bell(),
          unread: s.unread(),
          archived: status() === 'archived',
          tagged: tags().length > 0,
          leaving: s.leaving(),
        },
      ]}
      // Toggled one by one, so the strip's own classes (dragging, …) stay.
      data-group={group}
      role="tab"
      data-id={s.id}
      // Focusable by its tag menu only, which hands focus back to it.
      tabindex="-1"
      aria-selected={selected() ? 'true' : 'false'}
      title={name()}
      onClick={() => pick(s)}
      onAuxClick={(e) => e.button === 1 && closeSession(s)} // middle-click closes
      onContextMenu={(e) => {
        e.preventDefault();
        openTagMenu(s, e.currentTarget as HTMLElement, e.clientX, e.clientY);
      }}
    >
      <i
        class="tab-status mr-1.5 inline-flex shrink-0 text-muted-foreground data-[status=in\_progress]:[&_svg]:animate-status-pulse data-[status=needs\_input]:text-needs-input motion-reduce:[&_svg]:animate-none!"
        aria-hidden="true"
        data-status={status()}
        title={statusTitle(card())}
      >
        {glyph(status())}
      </i>
      <span class="tab-name min-w-0 flex-1 overflow-hidden text-ellipsis">{name()}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        class={TAB_CLOSE}
        aria-label="Close terminal"
        // Native: stopped here, the click never reaches the tab's own handler.
        ref={listen('click', (e) => {
          e.stopPropagation();
          void closeSession(s);
        })}
      >
        {icons.close()}
      </Button>
    </div>
  );
  const t = node as HTMLDivElement;
  // A tagged tab shows a bar in its tags' colors.
  createRenderEffect(tags, (list) => {
    if (list.length) t.style.setProperty('--tag', tagBar(list));
  });

  tabSessions.set(t, s);
  if (!grow) return t;
  // It grows in from nothing: the collapsed state is drawn first, then let go.
  requestAnimationFrame(() => {
    void t.offsetWidth;
    t.classList.remove('entering');
  });
  // It was zero-width when activated; bring it fully into view once grown.
  t.addEventListener('transitionend', function grown(e) {
    if (e.propertyName !== 'max-width') return;
    t.removeEventListener('transitionend', grown);
    if (active() === s) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  return t;
}

// The session a tab (or a copy of one) stands for.
export const sessionOfTab = (t: Element): Session | undefined => tabSessions.get(t);
