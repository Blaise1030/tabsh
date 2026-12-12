// The app page's startup: pair with the daemon, wire the features
// together, then restore the tabs.

import { render } from '@solidjs/web';
import { createRoot } from 'solid-js';
import { initBoardEvents } from './board/events.ts';
import { initNotify } from './board/notify.ts';
import { setOpenPrTab } from './board/row-hovercard.tsx';
import { initBoard, openTerminalOnPhone } from './board/view.tsx';
import { deliverAgentText, focusAgentSurface } from './chat/deliver.ts';
import { daemonFetch, waitForDaemon } from './daemon/client.ts';
import { DAEMON, MIXED_BLOCKED } from './daemon/config.ts';
import { PAGE } from './daemon/page.ts';
import { keepsTokenInAddress, localAppUrl } from './daemon/parse.ts';
import { adoptToken, getToken } from './daemon/token.ts';
import { initExplorer } from './explorer/explorer.ts';
import { initFactory } from './factory/state.ts';
import { initFilePane, loadedPane } from './files/open.tsx';
import { PAGE_PATHS } from './nav/page.ts';
import { startRouter } from './nav/router.ts';
import { initPalette } from './palette/init.ts';
import { initPanel, openPrTab, restorePanel } from './panel/panel.tsx';
import { lastFileOf } from './panel/tabs.ts';
import { initPwa } from './pwa/register.ts';
import { initBell } from './sessions/bell.ts';
import { initTabGroups } from './sessions/groups.tsx';
import {
  allTerms,
  findTerm,
  focusedTerm,
  initTabRouting,
  isChatCard,
  newSession,
  newTabAt,
  onScreen,
  savedActive,
  sendSize,
  store,
  sync,
} from './sessions/store.ts';
import { initTabStrip } from './sessions/tabs.ts';
import { initTabLabels } from './sessions/tags.tsx';
import { syncTerminalVisibility } from './sessions/terminal.tsx';
import { FONTS, fontStack, prefersLight, THEMES } from './settings/catalog.ts';
import { keyLabel, matchesKey } from './settings/keys.ts';
import { applySettings, current, loadSettings, onApply, terminalOptions } from './settings/settings.ts';
import { initChime } from './sound/chime.ts';
import { initTypingSound } from './sound/typing.ts';
import { App } from './ui/app.tsx';
import { initDrawerDivider, initPanelDivider } from './ui/divider.ts';
import { isMac } from './ui/dom.ts';
import { initDrop } from './ui/drop.ts';
import { initKeyboardInset } from './ui/keyboard.ts';
import { cardDelivery } from './voice/controller.ts';
import { initVoice } from './voice/init.ts';
import { initWelcome } from './welcome/welcome.ts';

render(App, document.getElementById('app')!);

// The pairing link puts the token in the fragment; take it before anything
// talks to the daemon, and clear it except on another device.
const launched = adoptToken(location.hash);
if (location.hash && !keepsTokenInAddress(location.hostname))
  history.replaceState(null, '', location.pathname + location.search);
// A link with the token comes from a running daemon (it opens one at
// startup), so it's safe to go straight to its copy, token in the fragment. Without one the
// daemon may be down, and the gate explains how to start it.
if (MIXED_BLOCKED && launched) location.replace(localAppUrl(DAEMON, getToken(), PAGE_PATHS[PAGE]));
initPwa();

// What the file pane needs from the rest of the page.
initFilePane(
  {
    fetch: daemonFetch,
    theme() {
      const t = THEMES[current.applied.theme];
      const c = t.colors;
      return {
        background: c.background,
        foreground: c.foreground,
        cursor: c.cursor,
        selectionBackground: c.selectionBackground,
        light: !!t.light,
        fontFamily: fontStack(FONTS[current.applied.font]),
        fontSize: current.applied.fontSize,
      };
    },
    newTabAt,
    focusTerminal: () => {
      const s = store.active;
      if (s) focusAgentSurface(isChatCard(s), s.id, s.term);
    },
    paste(sessionId, text) {
      const s = store.sessions.find((x) => x.id === sessionId);
      if (!s || s.closed) return 'closed';
      // A UI card has no shell. The comment goes in the composer.
      if (isChatCard(s)) {
        deliverAgentText(true, s.id, text, s.term);
        return 'pasted';
      }
      // Without bracketed paste a shell runs each pasted line as a command,
      // and the text holds lines quoted from a file.
      if (!s.term.modes.bracketedPasteMode) return 'unsafe';
      s.term.paste(text);
      s.term.focus();
      return 'pasted';
    },
  },
  () => store.active?.id ?? null,
);
addEventListener('beforeunload', (e) => {
  if (!loadedPane()?.hasUnsaved()) return;
  e.preventDefault();
  e.returnValue = ''; // older browsers
});

// The features' wiring runs under one owner, so their effects have a root.
createRoot(() => {
  initTabRouting();
  initPanel();
  setOpenPrTab(openPrTab);
  initBell();
  initTabStrip();
  initTabLabels();
  initTabGroups();
  initExplorer();
  initBoard();
  initNotify();
  initChime();
  initTypingSound();
  initPalette();
  initPanelDivider();
  initDrawerDivider();
  initDrop();
  initKeyboardInset();

  // Applied settings restyle every terminal and the file pane (theme and font).
  onApply((s) => {
    const opts = terminalOptions(s);
    for (const { term } of allTerms()) Object.assign(term.options, opts);
    loadedPane()?.applyTheme();
    for (const shown of onScreen()) sendSize(shown);
  });
  // Follow the system's light/dark switch live while the tabsh theme is on.
  prefersLight?.addEventListener('change', () => current.applied.theme === 'tabsh' && applySettings(current.applied));

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-new-session]')) b.onclick = newSession;
  // A phone resizes in bursts (the keyboard sliding in, the address bar
  // collapsing, a turn): the terminal is fitted once it settles.
  let resizeTimer = 0;
  const resized = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      for (const s of onScreen()) requestAnimationFrame(() => sendSize(s));
    }, 150);
  });
  resized.observe(document.getElementById('terms') as HTMLElement);
  resized.observe(document.getElementById('panel-body') as HTMLElement);
  window.addEventListener('focus', () => {
    sync().catch(() => {});
    loadSettings().catch(() => {});
  });

  // Reattach to the server's sessions (shells survive reloads; after a
  // daemon restart they come back in their old directory with old output).
  (async () => {
    const activeId = savedActive();
    applySettings(current.saved); // theme the connection screen before the daemon answers
    await waitForDaemon();
    await loadSettings().catch(() => applySettings(current.saved));
    // The tour waits for the settings, so it only opens for someone the app
    // hasn't met (welcomeSeen false on the daemon).
    // The tour makes cards on the board, so it opens there only (F14.3).
    if (PAGE === 'board') initWelcome();
    // A failed sync mustn't keep the router from starting (go() queues until it
    // has); the next window focus syncs again.
    await sync().catch(console.error);
    initBoardEvents();
    initFactory();
    // The board page opens a first terminal when it has none. The Factory page
    // (F14) lists the factory's cards and makes none.
    if (PAGE === 'board' && !store.sessions.length) await newSession().catch(console.error);
    const tab = (store.sessions.find((s) => s.id === activeId) ?? store.sessions[0])?.id ?? null;
    await startRouter({
      tab,
      // The board is home; a `view` query still wins, as the URL merges over
      // this fallback. The tab's last file opens as part of the startup
      // place, which doesn't take the keyboard. A URL naming another tab
      // drops it.
      file: lastFileOf(tab),
    });
    openTerminalOnPhone();
    // The router has picked the active tab: attach its socket (sessions opened
    // during sync had no active tab yet, so they stayed parked).
    syncTerminalVisibility();
    // A failed sync leaves no sessions: every card would look gone, and its remembered tabs
    // would be forgotten with it.
    if (store.sessions.length) restorePanel();
  })();
});

// Dictated text goes where a paste would, unsent: a UI card's message box, or
// a terminal's prompt (an agent's or a side terminal's) as one line. Holding
// the voice shortcut dictates into the focused card, the one a drop or a paste
// goes to. Outside the root: it writes the voice signals as it starts. After
// initPalette(): the shortcut's key listeners come after the palette's, so a
// key being recorded as a new shortcut never starts a recording.
initVoice({
  deliver: cardDelivery({
    find(cardId) {
      const s = findTerm(cardId);
      return s && !s.closed ? { chat: isChatCard(s), term: s.term } : undefined;
    },
    send: deliverAgentText,
  }),
  shortcut: {
    combo: () => current.saved.keyVoice,
    matches: matchesKey,
    target: () => focusedTerm()?.id ?? null,
    label: () => keyLabel(current.saved.keyVoice, isMac),
  },
});
