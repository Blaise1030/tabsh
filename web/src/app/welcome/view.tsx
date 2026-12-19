// The welcome tour's dialog: one full-page screen per WELCOME_SCREENS entry,
// opened on first load (initWelcome) and again from the palette's Show
// welcome, walked with Continue, left with Skip.
// The view, theme, font, sound and agents screens carry their choices.

import type { JSX } from '@solidjs/web';
import { createEffect, For, Match, onSettled, Show, Switch, untrack } from 'solid-js';
import { SETUP_PROMPT, type Status } from '../board/model.ts';
import { setStatus } from '../board/status.ts';
import { openSetupCard } from '../board/view.tsx';
import { gateMode } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent } from '../kit/dialog.tsx';
import { listen } from '../kit/listen.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { go } from '../nav/router.ts';
import { FONTS, fontStack, THEMES, TYPING_SOUNDS } from '../settings/catalog.ts';
import { current, saveSetting, saveSettings } from '../settings/settings.ts';
import { keyDown, keyUp, loadPack } from '../sound/packs.ts';
import { glyph, type Icon, icons, providerIcon } from '../ui/icons.tsx';
import {
  agentSetupPatch,
  clampStep,
  closesAfterSetup,
  dismissWelcome,
  PREVIEW_COMMAND,
  typingBeats,
  viewChoice,
  viewSettings,
  WELCOME_SCREENS,
} from './steps.ts';

// Which screen is on show; showWelcome resets it.
const [step, setStep] = syncSignal(0);
// The view picked on this opening, null until one is: its being set is also
// what makes closing move the app there.
const [pickedView, setPickedView] = syncSignal<'kanban' | 'list' | null>(null);
// The agents screen's providers and the chosen one.
const [providers, setProviders] = syncSignal<string[]>([]);
const [provider, setProvider] = syncSignal('');
// The agents screen's setup card is on its way: Set up, Back and the two
// finish buttons wait.
const [busy, setBusy] = syncSignal(false);
const [chosenTheme, setChosenTheme] = syncSignal(current.saved.theme);
const [chosenFont, setChosenFont] = syncSignal(current.saved.font);
const [chosenSound, setChosenSound] = syncSignal<string | null>(null);

const on = () => WELCOME_SCREENS[step()];
// Every screen is a split. The title and description sit above the preview.
// The preview and the answer share a row and stay centered with each other.
// Whether the tour is open.
const [open, setOpen] = syncSignal(false);

// The view screen's two choices, as the saved layout names the chosen one.
const chosenView = (): 'kanban' | 'list' => viewChoice(current.saved.boardLayout);

function pickView(choice: 'kanban' | 'list'): void {
  saveSettings(viewSettings(choice));
  setPickedView(choice);
}

// Every way out of the tour lands here: the dialog closes and, if this
// opening picked a view, the router moves the app there. The last screen can
// ask for the split: the board and the terminal beside it, naming the setup
// card when there is one. It writes nothing — a caller saves first.
function closeWelcome(split = false, tab?: string): void {
  setOpen(false);
  if (split) go({ view: 'board', drawer: true, ...(tab ? { tab } : {}) });
  else if (pickedView() !== null) go({ view: 'board' });
}

const VIEW_NAMES: Record<'kanban' | 'list', string> = { kanban: 'Kanban', list: 'List' };
const VIEW_DETAILS: Record<'kanban' | 'list', string> = {
  kanban: 'Cards grouped by work status.',
  list: 'The same cards in compact rows.',
};

interface PreviewFrame {
  chars: number;
  lines: number;
  caret: boolean;
}

const OUTPUT_COUNT = 5;
const fullPreview = (): PreviewFrame => ({ chars: PREVIEW_COMMAND.length, lines: OUTPUT_COUNT, caret: false });
const [typedPreview, setTypedPreview] = syncSignal(fullPreview());
let typingTimer = 0;
let typingToken = 0;

function stopTyping(): void {
  window.clearTimeout(typingTimer);
  typingToken += 1;
  setTypedPreview(fullPreview());
}

// Types the preview command on the sound screen and plays the chosen pack
// for each key. The run's output then prints on its own, without clicks.
function playTyping(sound: string): void {
  const mine = ++typingToken;
  window.clearTimeout(typingTimer);
  setTypedPreview({ chars: 0, lines: 0, caret: true });
  const beats = typingBeats(PREVIEW_COMMAND, OUTPUT_COUNT);
  const run = () => {
    if (mine !== typingToken) return;
    let index = 0;
    const stepBeat = () => {
      if (mine !== typingToken || on().id !== 'sound') return;
      const beat = beats[index];
      if (!beat) {
        setTypedPreview({ chars: PREVIEW_COMMAND.length, lines: OUTPUT_COUNT, caret: true });
        return;
      }
      setTypedPreview({ chars: beat.chars, lines: beat.lines, caret: true });
      if (beat.key && sound !== 'off') {
        const code = beat.key === ' ' ? 'Space' : beat.key; // a code for the keys with their own sample
        keyDown(sound, code);
        window.setTimeout(() => keyUp(code), 48);
      }
      index += 1;
      typingTimer = window.setTimeout(stepBeat, beat.key ? 72 : 40);
    };
    stepBeat();
  };
  if (sound !== 'off') loadPack(sound).then(run, run);
  else run();
}

const themePreviewColors = (id: string): string[] => {
  const c = THEMES[id].colors;
  return [c.background, c.foreground, c.blue, c.green, c.yellow, c.red, c.magenta, c.cyan];
};

function Ghost(props: { icon: Icon; extra?: string }): JSX.Element {
  return (
    <Button variant="ghost" size="icon-sm" class={props.extra} tabindex="-1">
      {props.icon()}
    </Button>
  );
}

// The preview draws the board in its own classes, as the board looks: the
// columns (or the list's headings and rows), the cards and the drawer.
function StatusGlyph(props: { status: Status; class?: string }): JSX.Element {
  return (
    <i
      class={cn(
        'inline-flex shrink-0 text-muted-foreground',
        props.status === 'needs_input' && 'text-needs-input',
        props.class,
      )}
      data-status={props.status}
    >
      {glyph(props.status)}
    </i>
  );
}

const CARD =
  'flex flex-col gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-[.8125rem] text-card-foreground';
const ROW =
  'flex min-h-10 flex-row flex-wrap content-center items-center gap-x-2.5 gap-y-0.5 rounded-md py-1 pr-2 pl-[calc(.75rem+14px+.375rem)] text-[.8125rem]';
const META = 'flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&>span]:truncate';
const ROW_END = 'ml-auto flex max-w-full flex-[1_0_auto] flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5';
const ROW_FOLDER = `${META} max-w-32 min-w-5 flex-[0_100_auto] overflow-hidden [&>svg]:flex-none`;
const ROW_TITLE = 'block max-w-full min-w-0 flex-[0_1_auto] truncate font-medium';
const ROW_GLYPH = 'mr-[-.25rem] ml-[calc(-14px-.375rem)]';

function PreviewColumn(props: {
  status: Status;
  name: string;
  count: string;
  plus: boolean;
  list: boolean;
  card?: JSX.Element;
  row?: JSX.Element;
}): JSX.Element {
  return (
    <section
      class={cn(
        'flex min-h-0 flex-col',
        props.list ? 'flex-none' : 'flex-[0_0_18rem]',
        // The kanban preview shows the two columns with cards.
        !props.list && props.status !== 'in_progress' && props.status !== 'needs_input' && 'hidden',
      )}
      data-status={props.status}
    >
      <header
        class={
          props.list
            ? 'sticky top-0 z-1 mb-0.5 flex min-h-9 items-center gap-2 rounded-md bg-muted py-0 pr-1 pl-0 text-[.8125rem] font-medium'
            : 'flex min-h-9 items-center gap-2 px-1 pt-1 pb-2 text-[.8125rem] font-medium'
        }
      >
        <Show
          when={props.list}
          fallback={
            <>
              <StatusGlyph status={props.status} />
              <span>{props.name}</span>
              <span class="font-normal text-muted-foreground">{props.count}</span>
            </>
          }
        >
          <Button
            variant="ghost"
            class="h-auto min-w-0 flex-1 justify-start gap-2 self-stretch rounded-[inherit] bg-transparent py-0 pr-0 pl-2 font-[inherit] [&>svg:first-child]:size-3.5 [&>svg:first-child]:text-muted-foreground"
            tabindex="-1"
          >
            {icons.chevronDown()}
            <StatusGlyph status={props.status} />
            <span>{props.name}</span>
            <span class="font-normal text-muted-foreground">{props.count}</span>
          </Button>
        </Show>
        <Show when={props.plus}>
          <Button variant="ghost" size="icon-xs" class="ml-auto text-muted-foreground" tabindex="-1">
            {icons.plus()}
          </Button>
        </Show>
      </header>
      <div
        class={
          props.list
            ? 'flex min-h-0 flex-none flex-col gap-0 overflow-visible p-0'
            : 'flex min-h-12 flex-1 flex-col gap-2 overflow-y-auto rounded-lg p-0.5'
        }
      >
        {props.list ? props.row : props.card}
      </div>
    </section>
  );
}

function PreviewCaret(): JSX.Element {
  return <span class="ml-[.08em] inline-block h-[1.05em] w-[.55ch] animate-caret bg-foreground align-text-bottom" />;
}

// The preview terminal's green: its theme's.
const OK = 'text-[color:var(--preview-accent)]';

function OutputLine(props: { index: number }): JSX.Element {
  const i = props.index;
  if (i === 0)
    return (
      <div>
        <span class={OK}>Compiling</span>
        {' api v0.4.1 (~/code/api)'}
      </div>
    );
  if (i === 1)
    return (
      <div>
        <span class={OK}>Finished</span>
        {' `test` profile [unoptimized + debuginfo] in 3.42s'}
      </div>
    );
  if (i === 2)
    return (
      <div>
        <span class={OK}>Running</span>
        {' unittests src/lib.rs'}
      </div>
    );
  if (i === 3)
    return (
      <div>
        {'test auth::login ... '}
        <span class={OK}>ok</span>
      </div>
    );
  return (
    <div>
      {'test result: '}
      <span class={OK}>ok</span>
      {'. 48 passed; 0 failed; finished in 0.81s'}
    </div>
  );
}

function TerminalFrame(props: { frame: PreviewFrame }): JSX.Element {
  const cmd = () => PREVIEW_COMMAND.slice(0, props.frame.chars);
  const lines = () => Array.from({ length: props.frame.lines }, (_, i) => i);
  return (
    <div>
      <div>
        <span>~/code/api </span>
        <span class={OK}>❯</span>
        {cmd() ? ` ${cmd()}` : ''}
        <Show when={props.frame.caret && props.frame.lines === 0}>
          <PreviewCaret />
        </Show>
      </div>
      <For each={lines()}>{(i) => <OutputLine index={i} />}</For>
      <Show when={props.frame.lines >= OUTPUT_COUNT}>
        <div>
          <span>~/code/api </span>
          <span class={OK}>❯</span>
          <Show when={props.frame.caret}>
            <PreviewCaret />
          </Show>
        </div>
      </Show>
    </div>
  );
}

function TabshIcon(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'size-4 flex-none rounded-[3px]');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('aria-hidden', 'true');
  const rect = document.createElementNS(svg.namespaceURI, 'rect');
  rect.setAttribute('width', '32');
  rect.setAttribute('height', '32');
  rect.setAttribute('rx', '7');
  rect.setAttribute('fill', '#18181b');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', 'M8 11l5 5-5 5M15 22h9');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', '#e4e4e7');
  path.setAttribute('stroke-width', '2.6');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(rect, path);
  return svg;
}

const BROWSER_TAB = 'flex max-w-44 min-w-0 items-center gap-[.4rem] rounded-t-[7px] px-2 py-[.28rem]';

// A neighbouring browser tab in the preview chrome. The open tab is tabsh;
// these sit beside it so the window looks like a normal browser.
function BrowserTab(props: { name: string; mark: string }): JSX.Element {
  return (
    <span class={`${BROWSER_TAB} bg-transparent text-[color-mix(in_srgb,var(--foreground)_62%,var(--background))]`}>
      <span
        class="size-2 flex-none rounded-[2px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_28%,transparent)]"
        style={{ background: props.mark }}
      />
      {props.name}
    </span>
  );
}

function ChoiceCard(props: {
  label: string;
  detail: string;
  selected: () => boolean;
  preview?: JSX.Element;
  onclick: () => void;
}): JSX.Element {
  return (
    <Button
      variant="outline"
      class="welcome-choice-card group/choice grid h-auto min-h-13.5 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start justify-normal gap-2.5 rounded-lg border-border bg-transparent px-2.5 py-2 text-left font-normal whitespace-normal text-foreground shadow-[0_1px_2px_rgb(0_0_0/.06)] hover:bg-accent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-[color-mix(in_srgb,var(--foreground)_34%,var(--border))] aria-pressed:bg-muted dark:bg-transparent dark:hover:bg-accent dark:aria-pressed:bg-muted"
      aria-pressed={props.selected() ? 'true' : 'false'}
      ref={listen('click', props.onclick)}
    >
      <span
        class="mt-1 size-4 rounded-full border-2 border-border bg-background shadow-[inset_0_0_0_3px_var(--background)] transition-[border-color,background] duration-150 group-aria-pressed/choice:border-foreground group-aria-pressed/choice:bg-foreground"
        aria-hidden="true"
      />
      <span class="flex min-w-0 flex-col gap-px">
        <span class="truncate text-[.9375rem] leading-[1.2] font-semibold">{props.label}</span>
        <span class="text-[.8125rem] leading-[1.25] [overflow-wrap:anywhere] text-muted-foreground">
          {props.detail}
        </span>
      </span>
      {props.preview}
    </Button>
  );
}

// A screen's answer: its panel and list of choices.
const PANEL = 'flex min-h-0 flex-auto flex-col gap-2.5 overflow-hidden';
const LIST = 'flex min-h-0 flex-auto flex-col gap-1.5 px-1 py-1.5 [scrollbar-width:thin]';

function ScrollChoiceList(props: { children: JSX.Element }): JSX.Element {
  let list!: HTMLDivElement;
  const update = () => {
    if (!list.isConnected) return;
    const end = list.scrollHeight - list.clientHeight;
    list.classList.toggle('fade-top', list.scrollTop > 1);
    list.classList.toggle('fade-bottom', end > 1 && list.scrollTop < end - 1);
  };
  onSettled(() => {
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('scroll', update, { passive: true });
    update();
    return () => observer.disconnect();
  });
  return (
    <div
      ref={list}
      class="flex max-h-full min-h-0 flex-auto scroll-pt-16 scroll-pb-16 flex-col gap-1.5 overflow-y-auto px-1 pt-1.5 pb-6 [scrollbar-width:thin] fade-y [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:4rem]"
    >
      {props.children}
    </div>
  );
}

function IntroMessage(): JSX.Element {
  return (
    <section class="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
      <span class="text-sm font-normal tracking-normal text-muted-foreground">Why a browser tab?</span>
      <ul class="m-0 flex list-disc flex-col gap-[.9rem] pl-[1.35rem] text-[.95rem] leading-[1.55] font-normal text-foreground marker:font-normal marker:text-muted-foreground [&_strong]:font-medium">
        <li>
          <strong>Work already happens in tabs.</strong>
          {' Issues, pull requests, docs, chats, AI, and localhost apps are already in your browser.'}
        </li>
        <li>
          <strong>Keep the real thing open.</strong>
          {' Tabsh leaves GitHub as GitHub, Slack as Slack, and makes your shells and agents one more tab beside them.'}
        </li>
        <li>
          <strong>Switch less, stay with the work.</strong>
          {
            ' Your shells and agents sit next to the thing they build, so your train of thought has fewer places to fall off.'
          }
        </li>
      </ul>
    </section>
  );
}

function ViewChoices(props: { selected: () => 'kanban' | 'list' }): JSX.Element {
  return (
    <div class={PANEL}>
      <div class={`${LIST} overflow-y-auto max-[52rem]:flex-[0_1_auto] max-[52rem]:overflow-visible`}>
        <For each={['kanban', 'list'] as const}>
          {(choice) => (
            <ChoiceCard
              label={VIEW_NAMES[choice]}
              detail={VIEW_DETAILS[choice]}
              selected={() => props.selected() === choice}
              onclick={() => pickView(choice)}
            />
          )}
        </For>
      </div>
    </div>
  );
}

function ThemeChoices(props: { chosen: () => string }): JSX.Element {
  return (
    <div class={PANEL}>
      <ScrollChoiceList>
        <For each={Object.entries(THEMES)}>
          {([id, t]) => (
            <ChoiceCard
              label={t.name}
              detail={
                t.system
                  ? 'Follows your system setting.'
                  : t.light
                    ? 'A light terminal palette.'
                    : 'A dark terminal palette.'
              }
              selected={() => props.chosen() === id}
              preview={
                <span
                  class="grid h-6.5 w-10 grid-cols-4 grid-rows-2 overflow-hidden rounded-md border border-border bg-muted"
                  aria-hidden="true"
                >
                  <For each={themePreviewColors(id)}>{(color) => <span style={{ background: color }} />}</For>
                </span>
              }
              onclick={() => {
                setChosenTheme(id);
                saveSetting('theme', id);
              }}
            />
          )}
        </For>
      </ScrollChoiceList>
    </div>
  );
}

function FontChoices(props: { chosen: () => string }): JSX.Element {
  return (
    <div class={PANEL}>
      <ScrollChoiceList>
        <For each={Object.entries(FONTS)}>
          {([id, f]) => (
            <ChoiceCard
              label={f.name}
              detail={f.google ? 'Loaded for the terminal.' : 'Uses your system font stack.'}
              selected={() => props.chosen() === id}
              preview={
                <span
                  class="inline-flex h-7 min-w-10 items-center justify-center rounded-md border border-border bg-background text-[.9375rem] font-bold"
                  style={{ 'font-family': fontStack(f) }}
                  aria-hidden="true"
                >
                  Aa
                </span>
              }
              onclick={() => {
                setChosenFont(id);
                saveSetting('font', id);
              }}
            />
          )}
        </For>
      </ScrollChoiceList>
    </div>
  );
}

const SOUND_DETAILS: Record<string, string> = {
  'cherry-mx-black-pbt': 'A quiet, heavy linear press.',
  'cherry-mx-black-abs': 'A heavy linear press, brighter caps.',
  'cherry-mx-blue-pbt': 'A click on every key.',
  'cherry-mx-blue-abs': 'A sharp click on every key.',
  'cherry-mx-brown-pbt': 'A light tactile bump.',
  'cherry-mx-brown-abs': 'A light bump, brighter caps.',
  'cherry-mx-red-pbt': 'A light, smooth linear press.',
  'cherry-mx-red-abs': 'A light linear press, brighter caps.',
  'drop-holy-panda': 'A soft tactile bump.',
  'gateron-ink-black': 'A deep, muted press.',
  'gateron-ink-red': 'A smooth, lighter thock.',
  'gateron-turquoise-tealios': 'A buttery linear press.',
  'novelkeys-cream': 'A crisp, poppy linear.',
  'durock-alpaca': 'A smooth, rounded linear.',
  'kailh-box-navy': 'A loud, heavy click.',
  'alps-skcm-blue': 'A vintage, high-pitched click.',
  'everglide-crystal-purple': 'A crisp tactile bump.',
  'everglide-oreo': 'A muted tactile bump.',
  topre: 'A soft, cushioned thock.',
  'topre-purple-hybrid-pbt': 'A deep, round thock.',
  'ibm-buckling-spring': 'The classic spring snap.',
  'type-joy': 'A cheerful, bright tap.',
  off: 'Silence.',
};

function SoundChoices(props: { chosen: () => string | null }): JSX.Element {
  return (
    <div class={PANEL}>
      <div class={`${LIST} overflow-y-auto max-[52rem]:flex-[0_1_auto] max-[52rem]:overflow-visible`}>
        <For each={Object.entries(TYPING_SOUNDS)}>
          {([id, name]) => (
            <ChoiceCard
              label={name}
              detail={SOUND_DETAILS[id] ?? ''}
              selected={() => props.chosen() === id}
              onclick={() => {
                setChosenSound(id);
                saveSetting('typingSound', id);
                playTyping(id);
              }}
            />
          )}
        </For>
      </div>
    </div>
  );
}

function AgentChoices(props: { names: () => string[]; chosen: () => string }): JSX.Element {
  const [copied, setCopied] = syncSignal(false);
  let copyTimer = 0;
  const copyPrompt = () => {
    navigator.clipboard.writeText(SETUP_PROMPT).then(
      () => {
        setCopied(true);
        window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };
  return (
    <div class={`${PANEL} gap-3 overflow-y-auto`}>
      <div class={`${LIST} flex-[0_1_auto] overflow-visible`}>
        <For each={props.names()}>
          {(name) => {
            const command = current.saved.providers.find((p) => p.name === name)?.command ?? '';
            return (
              <ChoiceCard
                label={name}
                detail={command}
                selected={() => props.chosen() === name}
                preview={
                  <span class="flex items-center [&_svg]:size-5" aria-hidden="true">
                    {providerIcon(command)()}
                  </span>
                }
                onclick={() => {
                  setProvider(name);
                  saveSetting('agentProvider', name);
                }}
              />
            );
          }}
        </For>
      </div>
      <div class="flex items-center gap-3 text-[.8125rem] whitespace-nowrap text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        Or copy to your coding agent
      </div>
      <pre class="m-0 rounded-[4px] bg-[color-mix(in_srgb,var(--foreground)_8%,var(--background))] px-4 py-3 font-['Geist_Mono',ui-monospace,Menlo,monospace] text-sm/[1.45] tracking-normal whitespace-pre-wrap">
        <span class="text-muted-foreground">{'>'}</span>
        {` ${SETUP_PROMPT}  `}
        <Button
          variant="link"
          class="welcome-prompt-copy h-auto rounded-none p-0 align-baseline font-[inherit] text-[length:inherit] tracking-[inherit] text-[#7aa7ee] hover:text-foreground hover:no-underline focus-visible:ring-0 [@media(prefers-color-scheme:light)]:text-[#3b78d8]"
          aria-label="Copy setup prompt"
          ref={listen('click', copyPrompt)}
        >
          {copied() ? '[copied]' : '[copy]'}
        </Button>
      </pre>
    </div>
  );
}

// The agents screen's Set up: opens the chosen provider's setup card, and
// only then saves the patch that ends the tour and deals with the board in
// one write, starts the card's agent, and closes. A card that didn't open
// leaves the dialog on Agents, nothing saved.
async function setUpAgent(): Promise<void> {
  if (busy()) return;
  const chosen = current.saved.providers.find((p) => p.name === provider()) ?? current.saved.providers[0];
  if (!chosen) return;
  // Choosing a layout this opening puts the setup card on the board without
  // pulling the terminal in front of it; otherwise the new tab takes focus.
  const toBoard = pickedView() !== null;
  setBusy(true);
  const s = await openSetupCard({ command: chosen.command, resume: chosen.resume, focus: !toBoard });
  if (!closesAfterSetup(s !== null) || s === null) {
    setBusy(false);
    return;
  }
  saveSettings(agentSetupPatch(chosen.name));
  await setStatus(s, 'in_progress').catch(console.error); // starts its agent
  setBusy(false);
  closeWelcome(true, s.id);
}

function AppPreview(props: {
  selected: () => 'kanban' | 'list';
  theme: () => string;
  font: () => string;
}): JSX.Element {
  const list = () => props.selected() === 'list';
  const shopCard = (
    <article class={CARD}>
      <div class="flex items-start gap-2">
        <span class="line-clamp-2 min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">shop: npm run dev</span>
        <StatusGlyph status="in_progress" />
        {icons.more()}
      </div>
      <div class={META}>
        {icons.folder()}
        <span>~/code/shop</span>
      </div>
      <div class={META}>
        <span>2m</span>
      </div>
    </article>
  );
  const claudeCard = (
    <article class={CARD}>
      <div class="flex items-start gap-2">
        <span class="line-clamp-2 min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">claude</span>
        <StatusGlyph status="needs_input" />
        {icons.more()}
      </div>
      <div class={META}>
        {icons.folder()}
        <span>~/code/shop</span>
      </div>
      <div class="line-clamp-2 text-xs [overflow-wrap:anywhere] text-muted-foreground">
        Run the tests before I commit?
      </div>
      <div class={META}>
        <span class="inline-flex flex-none [&_svg]:size-3">{icons.claude()}</span>
        <span>4m</span>
      </div>
    </article>
  );
  const shopRow = (
    <article class={ROW}>
      <StatusGlyph status="in_progress" class={ROW_GLYPH} />
      <span class={ROW_TITLE}>shop: npm run dev</span>
      <div class={ROW_END}>
        <span class={ROW_FOLDER}>
          {icons.folder()}
          <span>~/code/shop</span>
        </span>
        <span class={`${META} flex-none`}>3m</span>
        {icons.more()}
      </div>
    </article>
  );
  const claudeRow = (
    <article class={ROW}>
      <StatusGlyph status="needs_input" class={ROW_GLYPH} />
      <span class={ROW_TITLE}>claude</span>
      <div class={ROW_END}>
        <span class="w-24 min-w-0 flex-[1_1_6rem] truncate text-xs text-muted-foreground">
          Run the tests before I commit?
        </span>
        <span class={ROW_FOLDER}>
          {icons.folder()}
          <span>~/code/shop</span>
        </span>
        <span class="inline-flex flex-none [&_svg]:size-3">{icons.claude()}</span>
        <span class={`${META} flex-none`}>5m</span>
        {icons.more()}
      </div>
    </article>
  );
  const doneRow = (
    <article class={ROW}>
      <StatusGlyph status="completed" class={ROW_GLYPH} />
      <span class={ROW_TITLE}>api: cargo test</span>
      <div class={ROW_END}>
        <span class={ROW_FOLDER}>
          {icons.folder()}
          <span>~/code/api</span>
        </span>
        <span class={`${META} flex-none`}>4m</span>
        {icons.more()}
      </div>
    </article>
  );
  const previewStyle = () => {
    const c = THEMES[props.theme()].colors;
    const f = FONTS[props.font()];
    const bg = c.background;
    const fg = c.foreground;
    return {
      '--preview-accent': c.green,
      '--preview-font': fontStack(f),
      '--background': bg,
      '--foreground': fg,
      '--muted': `color-mix(in srgb, ${fg} 8%, ${bg})`,
      '--muted-foreground': `color-mix(in srgb, ${fg} 60%, ${bg})`,
      '--border': `color-mix(in srgb, ${fg} 14%, ${bg})`,
      '--card': `color-mix(in srgb, ${fg} 4%, ${bg})`,
      '--card-foreground': fg,
    } as JSX.CSSProperties;
  };
  return (
    <div class="bg-preview-ground rounded-[4px] px-5 pt-[1.15rem] pb-[1.35rem]">
      <div class="welcome-browser flex aspect-[16/10] flex-col overflow-hidden rounded-[10px] border border-[rgb(48_38_28/32%)] bg-background shadow-[0_16px_36px_rgb(28_22_16/18%)]">
        <div class="flex items-end gap-2 bg-[color-mix(in_srgb,var(--foreground)_5%,var(--background))] px-[.55rem] pt-[.3rem] text-xs">
          <span class="flex gap-[5px] self-center pb-[.28rem] [&>i]:size-2 [&>i]:rounded-full [&>i]:bg-[color-mix(in_srgb,var(--foreground)_22%,var(--background))]">
            <i />
            <i />
            <i />
          </span>
          <BrowserTab name="GitHub" mark="#f0f0f0" />
          <BrowserTab name="Slack" mark="#e01e5a" />
          <span class={`${BROWSER_TAB} bg-background text-foreground`}>
            {TabshIcon()}
            tabsh
            <span class="ml-auto text-muted-foreground">×</span>
          </span>
          <BrowserTab name="Notion" mark="#fff" />
        </div>
        <div class="border-b border-border px-[.55rem] py-[.28rem]">
          <span class="block truncate rounded-full bg-[color-mix(in_srgb,var(--foreground)_5%,var(--background))] px-[.6rem] py-[.05rem] text-[.7rem] text-muted-foreground">
            tabsh.cc/app
          </span>
        </div>
        <div
          class="relative min-h-0 w-full flex-1 overflow-hidden font-sans [container-type:size]"
          data-kind={props.selected()}
          aria-hidden="true"
          style={previewStyle()}
        >
          <div class="pointer-events-none absolute top-0 left-0 flex h-[calc(1200px*100cqh/100cqw)] w-[1200px] origin-top-left [transform:scale(calc(100cqw/1200px))] flex-col bg-background">
            <div class="flex h-[2.625rem] items-center gap-1.5 bg-background px-2">
              <Show when={list()} fallback={<Ghost icon={icons.board} />}>
                <Ghost icon={icons.rows} />
              </Show>
              <Ghost icon={icons.listFilter} extra="ml-auto" />
              <Ghost icon={icons.settings} />
            </div>
            <div class="flex min-h-0 flex-1">
              <div
                class={cn(
                  'flex min-h-0 min-w-0 flex-1 bg-background p-3',
                  list() ? 'flex-col gap-1 overflow-x-hidden overflow-y-auto' : 'gap-3 overflow-x-auto',
                )}
              >
                <PreviewColumn status="backlog" name="Backlog" count="0" plus list={list()} />
                <PreviewColumn
                  status="in_progress"
                  name="In progress"
                  count="1"
                  plus
                  list={list()}
                  card={shopCard}
                  row={shopRow}
                />
                <PreviewColumn
                  status="needs_input"
                  name="Needs input"
                  count="1"
                  plus={false}
                  list={list()}
                  card={claudeCard}
                  row={claudeRow}
                />
                <PreviewColumn status="completed" name="Completed" count="1" plus={false} list={list()} row={doneRow} />
                <PreviewColumn status="archived" name="Archived" count="0" plus={false} list={list()} />
              </div>
              <div class="flex min-w-0 flex-1 flex-col border-l border-border">
                <header class="flex h-[2.625rem] items-center gap-1.5 bg-background px-2">
                  <Ghost icon={icons.arrowRightToLine} />
                  <Ghost icon={icons.panel} />
                  <span class="min-w-0 flex-1 truncate text-base font-medium">api: cargo test</span>
                  <span class="inline-flex items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:text-muted-foreground">
                    <StatusGlyph status="completed" />
                    Completed
                    {icons.chevronDown()}
                  </span>
                  <Ghost icon={icons.expand} />
                </header>
                <div class="m-0 min-h-0 flex-1 overflow-hidden bg-background px-4 py-3 font-[family-name:var(--preview-font)] text-[.8125rem] leading-[1.45] whitespace-pre-wrap text-foreground">
                  <TerminalFrame frame={typedPreview()} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Welcome(): JSX.Element {
  const step$ = step;
  const picked$ = pickedView;
  const providers$ = providers;
  const provider$ = provider;
  const theme$ = chosenTheme;
  const font$ = chosenFont;
  const sound$ = chosenSound;
  const screen = () => WELCOME_SCREENS[step$()];
  const selected = (): 'kanban' | 'list' => picked$() ?? chosenView();

  createEffect(
    () => screen().id !== 'sound',
    (away) => {
      if (away) untrack(stopTyping);
    },
  );

  const titleStyle = () => {
    if (screen().id !== 'font') return undefined;
    const face = FONTS[font$()];
    return face ? { 'font-family': fontStack(face) } : undefined;
  };

  return (
    // A person expects Escape to dismiss a dialog; this one stays up, and
    // fills the page, so there is no backdrop to press either.
    <Dialog open={open()} dismissible={false}>
      <DialogContent
        id="welcome"
        aria-label="Welcome"
        showCloseButton={false}
        // The first focus would be Skip (Back is hidden at step 0), and an
        // accidental Enter there ends the tour for good: it lands on the
        // safe button instead.
        initialFocus="[data-welcome-next]"
        class="inset-0 flex size-full max-w-none translate-0 items-stretch justify-center gap-0 overflow-hidden rounded-none bg-background p-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-base text-foreground ring-0 sm:max-w-none data-open:zoom-in-100 data-ending-style:zoom-out-100"
      >
        <div
          class="grid h-full w-full max-w-none min-w-0 flex-auto grid-cols-[minmax(0,2fr)_minmax(0,1fr)] content-center items-center gap-y-0 min-h-0 max-[52rem]:flex max-[52rem]:flex-col max-[52rem]:items-stretch max-[52rem]:overflow-auto"
          data-screen={screen().id}
        >
          <div class="col-span-2 flex min-h-0 min-w-0 flex-col justify-center gap-3 px-[clamp(1.25rem,2.5vw,2rem)] pt-[clamp(1.25rem,4vh,2.5rem)] pb-0 max-[52rem]:items-start max-[52rem]:px-5 max-[52rem]:pt-6">
            <h2
              class="m-0 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.15] font-medium tracking-[-.03em]"
              style={titleStyle()}
            >
              {screen().title}
            </h2>
            <p class="m-0 pb-5 text-lg font-normal text-muted-foreground max-[52rem]:pb-0">{screen().body}</p>
          </div>
          <div class="welcome-visual col-start-1 row-start-2 w-full min-w-0 pr-3 pl-[clamp(1.25rem,2.5vw,2rem)] max-[52rem]:mt-3">
            <AppPreview selected={selected} theme={theme$} font={font$} />
          </div>
          <div class="welcome-main col-start-2 row-start-2 flex h-0 min-h-full min-w-0 flex-1 flex-col justify-start self-stretch overflow-hidden px-[clamp(1.25rem,2.5vw,2rem)] py-[clamp(1.25rem,3vh,2rem)] max-[52rem]:h-auto max-[52rem]:min-h-0 max-[52rem]:overflow-visible max-[52rem]:px-5 max-[52rem]:py-4">
            <div class="flex min-h-0 flex-auto flex-col justify-start gap-3 overflow-hidden py-0 max-[52rem]:overflow-visible">
              <Switch fallback={<div style={{ display: 'none' }} />}>
                <Match when={screen().id === 'intro'}>
                  <IntroMessage />
                </Match>
                <Match when={screen().id === 'view'}>
                  <ViewChoices selected={selected} />
                </Match>
                <Match when={screen().id === 'theme'}>
                  <ThemeChoices chosen={theme$} />
                </Match>
                <Match when={screen().id === 'font'}>
                  <FontChoices chosen={font$} />
                </Match>
                <Match when={screen().id === 'sound'}>
                  <SoundChoices chosen={sound$} />
                </Match>
                <Match when={screen().id === 'agents'}>
                  <AgentChoices names={providers$} chosen={provider$} />
                </Match>
              </Switch>
            </div>
            <footer class="flex items-center gap-3 pt-4">
              <div class="flex items-center gap-1.5" aria-hidden="true">
                <For each={WELCOME_SCREENS}>
                  {(_, i) => (
                    <span
                      class="size-2 rounded-full bg-border transition-colors aria-[current=step]:bg-foreground"
                      aria-current={step$() === i() ? 'step' : undefined}
                    />
                  )}
                </For>
              </div>
              <div class="ml-auto flex items-center gap-2">
                <Show when={step$() !== 0}>
                  <Button variant="ghost" disabled={busy()} ref={listen('click', () => setStep(clampStep(step() - 1)))}>
                    Back
                  </Button>
                </Show>
                <Show when={screen().skip}>
                  <Button
                    variant="ghost"
                    disabled={busy()}
                    ref={listen('click', () => {
                      saveSetting('welcomeSeen', dismissWelcome().welcomeSeen);
                      closeWelcome();
                    })}
                  >
                    Skip
                  </Button>
                </Show>
                <Show when={screen().setup}>
                  {/* The explicit way past the last screen without wiring an
                    agent: the board's own setup screen still waits. */}
                  <Button
                    variant="ghost"
                    disabled={busy()}
                    ref={listen('click', () => {
                      saveSettings(dismissWelcome());
                      closeWelcome(true);
                    })}
                  >
                    Finish without setup
                  </Button>
                  <Button data-welcome-next="" disabled={busy()} ref={listen('click', () => void setUpAgent())}>
                    {busy() ? 'Setting up…' : 'Set up'}
                  </Button>
                </Show>
                <Show when={!screen().setup}>
                  <Button data-welcome-next="" ref={listen('click', () => setStep(clampStep(step() + 1)))}>
                    Continue
                  </Button>
                </Show>
              </div>
            </footer>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Opens the tour on its first screen (through `welcome.ts`, which loads
// this); held off while the gate is up — the connection comes first.
export function showWelcome(): void {
  if (gateMode() !== null) return;
  // The palette, a modal too, closes itself before calling this.
  setStep(0);
  setPickedView(null);
  setBusy(false);
  const names = current.saved.providers.map((p) => p.name);
  setProviders(names);
  // The dropdown starts on the provider New card offers first.
  setProvider(names.includes(current.saved.agentProvider) ? current.saved.agentProvider : (names[0] ?? ''));
  setChosenTheme(current.saved.theme);
  setChosenFont(current.saved.font);
  setChosenSound(null);
  setOpen(true);
}
