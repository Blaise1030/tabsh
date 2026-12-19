import { type KnownModel, type KnownModels, plainModel } from './agent-models.ts';
// The settings stored on the daemon, and how a stored object is cleaned up.
import { CARD_SOUNDS, FONT_SIZES, FONTS, OLD_TYPING_SOUNDS, THEMES, TYPING_SOUNDS } from './catalog.ts';
import { comboProblem, type KeyId, keybindings } from './keys.ts';

// The panel's width, as a share of the drawer's content width.
export const PANEL_WIDTH = { min: 0.2, max: 0.8, default: 0.45 };

// How the tab strip groups tabs: not at all, by repo, or by tag.
export const TAB_GROUPINGS = ['none', 'repo', 'tag'] as const;
export type TabGrouping = (typeof TAB_GROUPINGS)[number];
// The board as status columns side by side, as one list of rows grouped
// under its statuses (as Linear's list view), or as Focus: the cards that
// need you on top, the rest in groups at the bottom.
export const BOARD_LAYOUTS = ['columns', 'list', 'focus'] as const;
export type BoardLayout = (typeof BOARD_LAYOUTS)[number];
// The layout after `layout`, in BOARD_LAYOUTS order, wrapping.
export function nextLayout(layout: BoardLayout): BoardLayout {
  return BOARD_LAYOUTS[(BOARD_LAYOUTS.indexOf(layout) + 1) % BOARD_LAYOUTS.length];
}
// How the Pull requests tab draws a file's diff: Stacked (one column, `unified`, as
// @pierre/diffs names it) or Split (old and new side by side).
export const DIFF_LAYOUTS = ['unified', 'split'] as const;
export type DiffLayout = (typeof DIFF_LAYOUTS)[number];
// A coding agent the New card dialog starts: `command` with `{prompt}` for
// the card's first prompt, and `resume`, typed after tabsh restarts, with
// `{session}` for the conversation ('' for none). `{session}` in `command`
// too means tabsh names the conversation, so it resumes without hooks.
// `acp`, when present, is the command that speaks ACP for a UI-mode card.
// `{model}` in `command` is where New card puts the model picked for a TUI
// card; with Default it goes, with the flag before it (`agent-models.ts`).
export interface Provider {
  name: string;
  command: string;
  resume: string;
  acp?: string;
}

export const DEFAULT_PROVIDERS: Provider[] = [
  {
    name: 'Claude Code',
    command: 'claude --model {model} {prompt}',
    resume: 'claude --resume {session}',
    acp: 'npx --yes @agentclientprotocol/claude-agent-acp',
  },
  {
    name: 'Codex',
    command: 'codex -m {model} {prompt}',
    resume: 'codex resume {session}',
    acp: 'npx --yes @agentclientprotocol/codex-acp',
  },
  // Cursor's CLI is `agent`. `--resume=<id>` continues one chat.
  {
    name: 'Cursor CLI',
    command: 'agent --model {model} {prompt}',
    resume: 'agent --resume={session}',
    acp: 'cursor-agent acp',
  },
  {
    name: 'OpenCode',
    command: 'opencode --model {model} --session ses_{session} --prompt {prompt}',
    resume: 'opencode --session ses_{session}',
    acp: 'opencode acp',
  },
];

// The stock list before Cursor CLI replaced Gemini CLI and OpenCode. An
// install that never edited its agents picks up the new list.
const PREVIOUS_PROVIDERS: Provider[] = [
  { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
  { name: 'Codex', command: 'codex {prompt}', resume: 'codex resume {session}' },
  { name: 'Gemini CLI', command: 'gemini -i {prompt}', resume: 'gemini --resume {session}' },
  {
    name: 'OpenCode',
    command: 'opencode --session ses_{session} --prompt {prompt}',
    resume: 'opencode --session ses_{session}',
  },
];

// The stock list before providers carried an ACP command (and before
// OpenCode returned to the defaults). An install still on it picks up the
// new list, ACP commands included.
const PRE_ACP_PROVIDERS: Provider[] = [
  { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
  { name: 'Codex', command: 'codex {prompt}', resume: 'codex resume {session}' },
  { name: 'Cursor CLI', command: 'agent {prompt}', resume: 'agent --resume={session}' },
];

// The stock commands before they took a `{model}`. A provider still on its
// old one (by name) picks up the new one; an edited command is kept.
const PRE_MODEL_COMMANDS: Record<string, string> = {
  'Claude Code': 'claude {prompt}',
  Codex: 'codex {prompt}',
  'Cursor CLI': 'agent {prompt}',
  OpenCode: 'opencode --session ses_{session} --prompt {prompt}',
};

export const MAX_PROVIDERS = 12;

export const AGENT_MODES = ['tui', 'ui'] as const;
export type AgentMode = (typeof AGENT_MODES)[number];

// A saved project for New card's picker: name shown on the chip, path as cwd.
export interface Project {
  name: string;
  path: string;
}

// Stored providers, cleaned: named, with a command, names unique. Settings
// from before providers keep their recent agent commands as providers.
function cleanProviders(stored: Record<string, unknown>): Provider[] {
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (!Array.isArray(stored.providers)) {
    const old = Array.isArray(stored.agentCommands) ? stored.agentCommands.map(text) : [];
    const extra = [...new Set(old)]
      .filter((c) => c && !DEFAULT_PROVIDERS.some((p) => p.command === c || PRE_MODEL_COMMANDS[p.name] === c))
      .map((c) => ({ name: c, command: c, resume: '' }));
    return [...DEFAULT_PROVIDERS, ...extra].slice(0, MAX_PROVIDERS);
  }
  const list: Provider[] = [];
  for (const p of stored.providers as Record<string, unknown>[]) {
    const [name, command] = [text(p?.name), text(p?.command)];
    if (!name || !command || list.some((q) => q.name === name)) continue;
    const provider: Provider = { name, command, resume: text(p.resume) };
    const acp = text(p.acp);
    if (acp) provider.acp = acp;
    list.push(provider);
  }
  if (!list.length) return DEFAULT_PROVIDERS;
  const isStock = (stock: Provider[]) =>
    list.length === stock.length &&
    list.every(
      (p, i) =>
        p.name === stock[i].name &&
        p.command === stock[i].command &&
        p.resume === stock[i].resume &&
        (p.acp ?? '') === (stock[i].acp ?? ''),
    );
  const stock = isStock(PREVIOUS_PROVIDERS) || isStock(PRE_ACP_PROVIDERS);
  if (stock) return DEFAULT_PROVIDERS;
  // Customized lists keep their commands; fill a missing ACP from the stock
  // provider of the same name (case-insensitive) so UI mode can turn on.
  return list.slice(0, MAX_PROVIDERS).map((p) => {
    const stockNow = DEFAULT_PROVIDERS.find((d) => d.name === p.name);
    const upgraded = stockNow && PRE_MODEL_COMMANDS[p.name] === p.command ? { ...p, command: stockNow.command } : p;
    if (upgraded.acp) return upgraded;
    const acp = DEFAULT_PROVIDERS.find((d) => d.name.toLowerCase() === p.name.toLowerCase())?.acp;
    return acp ? { ...upgraded, acp } : upgraded;
  });
}

// Why `name` can't name provider `index` of `list` (-1: a new one), or null.
export function providerNameProblem(list: Provider[], index: number, name: string): string | null {
  if (!name.trim()) return 'A provider needs a name';
  if (list.some((p, i) => i !== index && p.name === name.trim())) return 'Another provider has that name';
  return null;
}

export interface Settings {
  theme: string;
  font: string;
  fontSize: number;
  typingSound: string;
  needsInputSound: string; // played when a card starts needing input
  completedSound: string; // played when a card completes
  panelWidth: number; // the panel beside the agent, as a share of the drawer's content width
  panelOpen: boolean; // the panel may show beside the agent (800px and wider); the Panel button toggles it. On by default
  drawerWidth: number; // the board's drawer, as a share of the page's width
  diffLayout: DiffLayout; // the Pull requests tab's diffs, Stacked by default; every card and browser
  tabGrouping: TabGrouping;
  keyPalette: string;
  keyNextTab: string;
  keyPrevTab: string;
  keyToggleExplorer: string;
  keySearchFiles: string;
  keyGroupTabs: string;
  keyToggleBoard: string;
  keyNewCard: string;
  keyBack: string;
  keyForward: string;
  keyVoice: string;
  providers: Provider[];
  agentProvider: string; // the provider New card offers first: the last one used
  agentMode: AgentMode; // TUI or UI for the next New card
  agentModels: Record<string, KnownModels>; // per provider: the models its agent last reported (the chat's picker records them)
  agentModel: Record<string, string>; // per provider: the model last picked in New card (absent: Default)
  boardOnboarded: boolean; // the board's setup screen was dealt with (set up or skipped)
  boardLayout: BoardLayout;
  welcomeSeen: boolean; // the welcome tour was seen (finished, skipped or closed)
  // null: never saved, so New card seeds from recent folders; [] stays empty.
  projects: Project[] | null;
}

export function defaults(isMac: boolean): Settings {
  const keys = keybindings(isMac);
  return {
    theme: 'tabsh',
    font: 'menlo',
    fontSize: 13,
    typingSound: 'cherry-mx-black-pbt',
    needsInputSound: 'ping',
    completedSound: 'arpeggio',
    panelWidth: PANEL_WIDTH.default,
    panelOpen: true,
    drawerWidth: 0.5,
    diffLayout: 'unified',
    tabGrouping: 'none',
    keyPalette: keys.keyPalette.presets[0],
    keyNextTab: keys.keyNextTab.presets[0],
    keyPrevTab: keys.keyPrevTab.presets[0],
    keyToggleExplorer: keys.keyToggleExplorer.presets[0],
    keySearchFiles: keys.keySearchFiles.presets[0],
    keyGroupTabs: keys.keyGroupTabs.presets[0],
    keyToggleBoard: keys.keyToggleBoard.presets[0],
    keyNewCard: keys.keyNewCard.presets[0],
    keyBack: keys.keyBack.presets[0],
    keyForward: keys.keyForward.presets[0],
    keyVoice: keys.keyVoice.presets[0],
    providers: DEFAULT_PROVIDERS,
    agentProvider: DEFAULT_PROVIDERS[0].name,
    agentMode: 'tui',
    agentModels: {},
    agentModel: {},
    boardOnboarded: false,
    boardLayout: 'list',
    welcomeSeen: false,
    projects: null,
  };
}

// Named projects with a path, unique by path, in the order stored.
function cleanProjects(stored: unknown): Project[] | null {
  if (stored == null) return null;
  if (!Array.isArray(stored)) return null;
  const list: Project[] = [];
  for (const row of stored) {
    if (!row || typeof row !== 'object') continue;
    const name = typeof (row as Project).name === 'string' ? (row as Project).name.trim() : '';
    const path = typeof (row as Project).path === 'string' ? (row as Project).path.trim() : '';
    if (!name || !path || list.some((p) => p.path === path)) continue;
    list.push({ name, path });
  }
  return list;
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

// Per provider, its reported models with plain ids; anything malformed goes.
function cleanAgentModels(stored: unknown): Record<string, KnownModels> {
  const out: Record<string, KnownModels> = {};
  if (!isRecord(stored)) return out;
  for (const [provider, entry] of Object.entries(stored)) {
    if (!isRecord(entry) || !Array.isArray(entry.models) || typeof entry.at !== 'number') continue;
    const models: KnownModel[] = [];
    for (const m of entry.models) {
      if (!isRecord(m) || typeof m.id !== 'string' || typeof m.name !== 'string' || !plainModel(m.id)) continue;
      models.push({ id: m.id, name: m.name, ...(typeof m.description === 'string' && { description: m.description }) });
    }
    out[provider] = { models, at: entry.at };
  }
  return out;
}

// Per provider, the plain model id last picked.
function cleanAgentModel(stored: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isRecord(stored)) return out;
  for (const [provider, id] of Object.entries(stored)) {
    if (typeof id === 'string' && plainModel(id)) out[provider] = id;
  }
  return out;
}

// Drops unknown values (e.g. a theme removed in a later version).
export function cleanSettings(stored: Record<string, unknown>, isMac: boolean): Settings {
  const d = defaults(isMac);
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const theme = str(stored.theme);
  // A combo this OS can't use (e.g. one saved from another OS's browser),
  // or one an earlier action already has, gives way to a free preset.
  const keys = keybindings(isMac);
  const chosen: Record<KeyId, string> = {
    keyPalette: '',
    keyNextTab: '',
    keyPrevTab: '',
    keyToggleExplorer: '',
    keySearchFiles: '',
    keyGroupTabs: '',
    keyToggleBoard: '',
    keyNewCard: '',
    keyBack: '',
    keyForward: '',
    keyVoice: '',
  };
  const key = (id: KeyId) => {
    const want = str(stored[id]);
    const free = (c: string) => comboProblem(c, id, chosen, isMac) === null;
    chosen[id] = free(want) ? want : free(d[id]) ? d[id] : (keys[id].presets.find(free) ?? d[id]);
    return chosen[id];
  };
  const sound = OLD_TYPING_SOUNDS[str(stored.typingSound)] ?? str(stored.typingSound);
  return {
    theme: THEMES[theme] ? theme : theme === 'webterm' ? 'tabsh' : d.theme,
    font: FONTS[str(stored.font)] ? str(stored.font) : d.font,
    fontSize:
      typeof stored.fontSize === 'number' && FONT_SIZES.includes(stored.fontSize) ? stored.fontSize : d.fontSize,
    typingSound: TYPING_SOUNDS[sound] ? sound : d.typingSound,
    needsInputSound: CARD_SOUNDS[str(stored.needsInputSound)] ? str(stored.needsInputSound) : d.needsInputSound,
    completedSound: CARD_SOUNDS[str(stored.completedSound)] ? str(stored.completedSound) : d.completedSound,
    panelWidth:
      typeof stored.panelWidth === 'number' && Number.isFinite(stored.panelWidth)
        ? Math.min(PANEL_WIDTH.max, Math.max(PANEL_WIDTH.min, stored.panelWidth))
        : d.panelWidth,
    panelOpen: stored.panelOpen !== false,
    drawerWidth:
      typeof stored.drawerWidth === 'number' && stored.drawerWidth >= 0.25 && stored.drawerWidth <= 0.85
        ? stored.drawerWidth
        : d.drawerWidth,
    diffLayout: DIFF_LAYOUTS.find((l) => l === stored.diffLayout) ?? d.diffLayout,
    tabGrouping: TAB_GROUPINGS.find((g) => g === stored.tabGrouping) ?? d.tabGrouping,
    keyPalette: key('keyPalette'),
    keyNextTab: key('keyNextTab'),
    keyPrevTab: key('keyPrevTab'),
    keyToggleExplorer: key('keyToggleExplorer'),
    keySearchFiles: key('keySearchFiles'),
    keyGroupTabs: key('keyGroupTabs'),
    keyToggleBoard: key('keyToggleBoard'),
    keyNewCard: key('keyNewCard'),
    keyBack: key('keyBack'),
    keyForward: key('keyForward'),
    keyVoice: key('keyVoice'),
    ...(() => {
      const providers = cleanProviders(stored);
      const chosen = providers.find((p) => p.name === stored.agentProvider) ?? providers[0];
      const agentMode = AGENT_MODES.find((m) => m === stored.agentMode) ?? d.agentMode;
      return { providers, agentProvider: chosen.name, agentMode };
    })(),
    agentModels: cleanAgentModels(stored.agentModels),
    agentModel: cleanAgentModel(stored.agentModel),
    boardOnboarded: stored.boardOnboarded === true,
    boardLayout: BOARD_LAYOUTS.find((l) => l === stored.boardLayout) ?? d.boardLayout,
    welcomeSeen: stored.welcomeSeen === true,
    projects: cleanProjects(stored.projects),
  };
}
