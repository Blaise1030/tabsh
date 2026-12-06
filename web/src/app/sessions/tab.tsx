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
export const TAB_CLOSE =
  'shrink-0 opacity-0 focus-visible:opacity-100 [.tab:hover_&]:opacity-100 [.tab[aria-selected=true]_&]:opacity-100';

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
      <i class="tab-status" aria-hidden="true" data-status={status()} title={statusTitle(card())}>
        {glyph(status())}
      </i>
      <span class="tab-name">{name()}</span>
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
