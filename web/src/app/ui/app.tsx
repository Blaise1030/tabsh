// The page: the dialogs, the tab bar, the board or the workspace under it
// (or both: the workspace in a drawer beside the board), and the drop glow.
// Features find their parts by id once this is mounted.

import type { JSX } from '@solidjs/web';
import { createMemo, For, Show, untrack } from 'solid-js';
import { CardMenuHost, DrawerMoveButton } from '../board/card-menu.ts';
import { NewCard } from '../board/new-card-host.tsx';
import { RowHovercardHost } from '../board/row-hovercard.tsx';
import {
  Board,
  drawer as boardDrawer,
  shown as boardShown,
  closeDrawer,
  drawerExpanded,
  FilterButton,
  layout,
  toggleDrawerExpanded,
} from '../board/view.tsx';
import { linkTo, PAGE } from '../daemon/page.ts';
import { DIVIDER } from '../explorer/sidebar.tsx';
import { FactoryView, factoryWaiting } from '../factory/view.tsx';
import { Button, buttonVariants } from '../kit/button.tsx';
import { later } from '../kit/later.tsx';
import { cn } from '../kit/utils.ts';
import { Palette } from '../palette/init.ts';
import { coversAgent, Panel, PanelButton } from '../panel/panel.tsx';
import { grouping, TabStrip } from '../sessions/groups.tsx';
import { KeyBar } from '../sessions/keybar.tsx';
import { active, isChatCard, noTab, type Session, sessionList } from '../sessions/store.ts';
import { TagMenuHost } from '../sessions/tags.tsx';
import { TermHost, termSessions } from '../sessions/terminal.tsx';
import { Welcome } from '../welcome/welcome.ts';
import { EMPTY, Gate } from './gate.tsx';
import { type Icon, icons } from './icons.tsx';

// A ghost icon button in the tab bar.
function BarButton(props: {
  icon: Icon;
  label: string;
  title?: string;
  id?: string;
  class?: string;
  pressed?: boolean;
  newSession?: boolean;
  onClick?: () => void;
}): JSX.Element {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      class={props.class}
      aria-label={props.label}
      title={props.title}
      id={props.id}
      aria-pressed={props.pressed === undefined ? undefined : props.pressed ? 'true' : 'false'}
      data-new-session={props.newSession ? '' : undefined}
      onClick={props.onClick}
    >
      {untrack(props.icon)}
    </Button>
  );
}

// The Board button's icon: the list's while the board shows as a list or as
// Focus, else the columns'.
function BoardIcon(): JSX.Element {
  const shown = boardShown;
  const board = layout;
  return <>{shown() && board() !== 'columns' ? icons.rows() : icons.board()}</>;
}

// A UI card's chat, its code (with Markdown and the AI Elements) loaded
// once a chat card is on the page.
const ChatPanel = later(() => import('../chat/panel.tsx').then((m) => m.ChatPanel), { onMount: true });

// The tab bar's and the drawer bar's shared look: one height, so the split's
// two headers line up and switching views doesn't move the buttons. On touch
// screens their icon buttons get a thumb-sized target.
const BAR =
  'box-border flex h-[2.625rem] items-center gap-1.5 border-0 bg-background px-2 shadow-none pointer-coarse:[&_[data-size^=icon]]:size-11';

// The link to the app's other page, in this tab (F14.2): Factory on the board
// page, with the one count that crosses over from it, the gates and cards
// waiting on you (F10.4; it lists no card); Board on the Factory page.
function PageLink(): JSX.Element {
  const waiting = factoryWaiting;
  const link = cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'page-link');
  return PAGE === 'factory' ? (
    <a id="board-link" class={link} href={linkTo('board')}>
      Board
    </a>
  ) : (
    <a id="factory-link" class={link} href={linkTo('factory')}>
      {waiting() ? `Factory (${waiting()})` : 'Factory'}
    </a>
  );
}

// The tab bar spans the page: a tab owns the agent and the panel under it. On
// the board it keeps the Board button, the Factory link, Filter (once
// onboarded) and Settings; on the Factory page, the Board link and Settings.
function TabBar(): JSX.Element {
  const shown = boardShown;
  const groups = grouping;
  return (
    <div
      class={cn(
        'tabbar',
        BAR,
        // On the board it keeps only Board, the Factory link, the view chip,
        // Filter and Settings, the last three at the right end. On the Factory
        // page, only the Board link and Settings.
        shown() &&
          PAGE === 'board' &&
          'on-board [&>:not(#board-btn,#factory-link,.settings-btn,#board-filter-btn,#board-view-chip,[popover])]:hidden [&>#factory-link]:mr-auto',
        shown() &&
          PAGE === 'factory' &&
          'on-board [&>:not(#board-link,.settings-btn,[popover])]:hidden [&>#board-link]:mr-auto',
        // Over the board only, beside the drawer on a wide window; gone while
        // the drawer covers the page or the connection gate shows.
        'split:z-5 split:col-start-1 split:row-start-1 split:min-w-0 split:self-center drawer-full:hidden drawer-expanded:hidden [body:has(#gate:not([hidden]))_&]:invisible',
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Board"
        title="Board"
        id="board-btn"
        aria-pressed={shown() ? 'true' : 'false'}
      >
        <BoardIcon />
      </Button>
      <PageLink />
      <TabStrip />
      {/* Only the board page makes cards: the Factory page's are the factory's (F14.3). */}
      {PAGE === 'board' && <BarButton icon={icons.plus} label="New terminal" title="New terminal" newSession />}
      <BarButton
        icon={icons.group}
        label="Group tabs by repo or tag"
        title="Group tabs"
        id="tab-group-btn"
        class="ml-auto shrink-0 aria-pressed:bg-muted aria-pressed:text-foreground"
        // Grouping is on: the button stays lit.
        pressed={groups() !== 'none'}
      />
      <FilterButton />
      <PanelButton />
      <BarButton icon={icons.settings} class="settings-btn" label="Settings" id="settings-btn" />
    </div>
  );
}

// The drawer's own bar, standing in for the tab bar's: close, the card's name
// and status, the Panel menu (Explorer, Terminal) and the full terminal view.
function DrawerBar(): JSX.Element {
  const drawer = boardDrawer;
  const expanded = drawerExpanded;
  const tab = active;
  const title = () => {
    const s = tab();
    return s ? s.name() : '';
  };
  return (
    <header class={cn('drawer-bar', BAR)} hidden={!drawer()}>
      <BarButton
        icon={icons.arrowRightToLine}
        label="Close drawer"
        title="Close drawer"
        id="drawer-close"
        onClick={closeDrawer}
      />
      <span class="drawer-title min-w-0 flex-1 truncate text-base font-medium">{title()}</span>
      {/* It follows the active card itself; its code loads as the drawer first shows. */}
      <Show when={drawer()}>
        <DrawerMoveButton session={tab} />
      </Show>
      <PanelButton />
      <BarButton
        icon={expanded() ? icons.shrink : icons.expand}
        label={expanded() ? 'Collapse terminal' : 'Expand terminal'}
        title={expanded() ? 'Collapse terminal' : 'Expand terminal'}
        id="drawer-expand"
        // The card's terminal covers the screen: Close is the way back.
        class="max-[799px]:hidden aria-pressed:bg-muted"
        pressed={expanded()}
        onClick={toggleDrawerExpanded}
      />
    </header>
  );
}

// The terminal layout: the agent, then the panel beside it (the Explorer,
// terminals and files).
function Workspace(): JSX.Element {
  const empty = noTab;
  const covers = coversAgent;
  const terms = createMemo<Session[]>((prev) => termSessions(prev ?? []));
  // One chat panel per UI card (like TermHost): keep transcript state while
  // browsing other tabs so a switch never paints another card's messages.
  const chatCards = createMemo(() => sessionList().filter(isChatCard));
  return (
    <div
      id="workspace"
      // Under 800px it stacks: the drawer's bar over the agent or the panel, whichever has the screen.
      class="relative flex min-h-0 flex-1 max-[799px]:flex-col [&.dragging]:cursor-col-resize [&.dragging]:select-none [&.dragging_iframe]:pointer-events-none"
    >
      {/* The drawer's bar heads the agent's column only, so the panel runs the full
          height beside it. With the panel showing, the agent keeps 20rem: the panel is
          what gives way. Under 800px, while the panel has the screen, only the bar is left. */}
      <div
        id="agent-col"
        class={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col [#workspace:has(#panel:not([hidden]))>&]:min-[800px]:min-w-80',
          covers() && 'flex-none',
        )}
      >
        <DrawerBar />
        {/* While you type in a terminal on a touch screen, it ends above the
          keyboard, so the prompt stays in sight (iOS lays the keyboard over
          the page); the body's safe-area padding already keeps it off the
          bottom of the screen. */}
        <div
          id="main"
          // Under 800px the panel has the screen while a tab of it is open.
          hidden={covers()}
          class="flex min-h-0 min-w-0 flex-1 flex-col pointer-coarse:[body:has(.chat_textarea:focus)_&]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"
        >
          <div id="terms" class="relative min-h-0 min-w-0 flex-1 overflow-hidden">
            <div class={EMPTY} id="empty" hidden={!empty()}>
              <p>No terminals open.</p>
              {PAGE === 'board' && <Button data-new-session="">New terminal</Button>}
            </div>
            <Gate />
            <For each={terms()}>{(s) => (isChatCard(s) || s.parent ? null : <TermHost session={s} />)}</For>
            <For each={chatCards()}>
              {(s) => {
                const visible = () => active()?.id === s.id;
                return (
                  <div class="chat-host absolute inset-0 min-h-0 min-w-0" hidden={!visible()}>
                    <ChatPanel
                      sessionId={s.id}
                      agentCommand={s.card().agent}
                      acpCommand={s.card().acp}
                      active={visible()}
                    />
                  </div>
                );
              }}
            </For>
          </div>
          <KeyBar under="agent" />
        </div>
      </div>
      <Panel />
    </div>
  );
}

// The board and the workspace side by side: the board alone, the workspace
// alone, or the workspace in a resizable drawer beside the board.
function Stage(): JSX.Element {
  const shown = boardShown;
  const drawer = boardDrawer;
  const expanded = drawerExpanded;
  return (
    <div
      id="stage"
      class={cn(
        'flex min-h-0 flex-1 [&.dragging]:cursor-col-resize [&.dragging]:select-none [&.dragging_iframe]:pointer-events-none',
        // The drawer has the page: the board steps aside.
        expanded() && 'expanded [&_#board]:hidden',
        // On the Factory page, the Factory view stands where the board does.
        PAGE === 'factory' && '[&_#board]:hidden',
        // Too narrow to share: the drawer covers the board. Wide: the board
        // and drawer are the page grid's own cells.
        'drawer-full:[&_#board]:hidden split:contents split:[&>#board]:col-start-1 split:[&>#board]:row-start-2 split:[&>#board]:min-h-0',
      )}
    >
      <Board />
      {PAGE === 'factory' && <FactoryView />}
      <div
        id="drawer-divider"
        // On the seam, full height, so the drag handle reaches the top of the terminal.
        class={cn(
          DIVIDER,
          'drawer-full:hidden drawer-expanded:hidden split:z-6 split:col-start-2 split:row-span-full split:-ml-px split:w-px split:justify-self-start',
        )}
        hidden={!drawer()}
      />
      <div
        id="frame"
        class={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col',
          // Beside the board: a share of the page set by its divider
          // (drawerWidth), a fade on the board's side of the seam rising
          // from the top, so it doesn't meet the tab bar at a hard corner.
          // The list layout and Focus have no columns cut off there: no fade.
          drawer() &&
            "in-drawer relative flex-[0_0_calc(var(--drawer-width,.5)*100%)] before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:z-4 before:w-24 before:bg-linear-to-r before:from-transparent before:to-background before:content-[''] before:[mask-image:linear-gradient(to_bottom,transparent,#000_4rem)] max-[799px]:basis-full [#stage:has(#board.list)_&]:before:hidden [#stage:has(#board.focus)_&]:before:hidden",
          expanded() && 'flex-[1_1_100%] before:hidden',
          'split:z-1 split:col-start-2 split:row-span-full split:w-auto split:min-w-0 split:flex-none',
        )}
        hidden={shown() && !drawer()}
      >
        <Workspace />
      </div>
    </div>
  );
}

export function App(): JSX.Element {
  return (
    <>
      <Palette />
      <NewCard />
      <TabBar />
      <Stage />
      <Welcome />
      {/* The shared card and tab menus and the rows' hovercard, outside the
          cards, tabs and rows they serve. */}
      <CardMenuHost />
      <RowHovercardHost />
      <TagMenuHost />
      {/* A glowing frame around the window while a file is dragged over it:
          drop it on the terminal to type its path at the prompt. */}
      <div
        id="drop-glow"
        aria-hidden="true"
        class="pointer-events-none fixed inset-1 z-100 rounded-2xl opacity-0 transition-opacity duration-200 ease-out [&.active]:animate-drop-glow [&.active]:opacity-100 motion-reduce:[&.active]:animate-none motion-reduce:[&.active]:shadow-[inset_0_0_0_2px_color-mix(in_srgb,#7dd3fc_70%,transparent),inset_0_0_40px_6px_color-mix(in_srgb,#7dd3fc_20%,transparent)]"
      />
    </>
  );
}
