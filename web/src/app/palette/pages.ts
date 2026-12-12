// The command palette's pages: settings to pick, pages to open, and actions.

import { STATUS_NAMES } from '../board/glyph.ts';
import type { Status } from '../board/model.ts';
import { type PageKind, pageRow } from '../nav/page.ts';
import { lastSeen, remoteMessage, remoteScreen, tailscaleDownloadLink } from '../remote/model.ts';
import type { RemoteView } from '../remote/share.ts';
import { CARD_SOUNDS, FONT_SIZES, FONTS, THEMES, type ThemeColors, TYPING_SOUNDS } from '../settings/catalog.ts';
import { type KeyId, keyLabel } from '../settings/keys.ts';
import {
  type BoardLayout,
  MAX_PROVIDERS,
  type Provider,
  providerNameProblem,
  type Settings,
  type TabGrouping,
} from '../settings/schema.ts';
import { current, KEYBINDINGS, saveSetting } from '../settings/settings.ts';
import type { AboutRow } from '../ui/about.ts';
import { isMac } from '../ui/dom.ts';
import { glyph, type Icon, icons, providerIcon } from '../ui/icons.tsx';

// One Board layout row each, in the order the Board button steps through them.
const BOARD_LAYOUT_ROWS: [BoardLayout, string][] = [
  ['columns', 'Columns'],
  ['list', 'List'],
  ['focus', 'Focus'],
];

// An item either opens another page (`go`, after running `run` if it has
// one), picks a setting (`key` + `value`, previewed while highlighted),
// records a keybinding (`record`), edits a text (`edit`) or runs code.
// `copy` puts its text on the clipboard. `preview` rides along with `run` for a choice the palette previews while
// highlighted, and `checked` marks the current such choice.
export interface PaletteItem {
  label: string;
  icon?: Icon;
  hint?: string;
  keywords?: string;
  go?: string;
  key?: keyof Settings;
  value?: string | number;
  swatch?: ThemeColors;
  record?: KeyId;
  run?: () => void;
  preview?: () => void;
  checked?: boolean;
  disabled?: boolean; // greyed out and not selectable
  href?: string; // a link inside a disabled note, opened in a new tab
  edit?: TextEdit;
  copy?: string;
  figure?: Element; // drawn full size in place of the row, not selectable
  session?: PaletteSession; // a card, filtered by palette/search.ts
}
// A card the root page offers to go to, `rank` its place in recent order.
export interface PaletteSession {
  id: string;
  title: string;
  status: Status;
  cwd: string | null;
  note: string | null;
  rank: number;
}
// The palette's input becomes a text box holding `value`. Enter saves:
// `save` says why it can't (the input stays open), or the page to show.
export interface TextEdit {
  value: string;
  placeholder: string;
  // `next` is the page to show after saving; null closes the palette.
  save(value: string): { problem: string } | { next: string | null };
}
export interface PalettePage {
  placeholder: string;
  groups: { heading: string; items: PaletteItem[] }[];
  // A page that is only a text field: it opens editing, and Esc closes it.
  edit?: TextEdit;
}

const keyIds = Object.keys(KEYBINDINGS) as KeyId[];

const GROUPINGS: Record<TabGrouping, string> = { none: 'No grouping', repo: 'By repo', tag: 'By tag' };

// Each page is a list of groups. `ctx` is what the root page needs from the
// rest of the app.
export function pages(ctx: {
  hasFile: boolean;
  closeFile(): void;
  about: AboutRow[] | null;
  performance: AboutRow[] | null;
  toggleExplorer(): void;
  toggleBoard(): void;
  // Which page this is (the board's or the Factory's, F14), and going to the other one.
  page: PageKind;
  goToPage(to: PageKind): void;
  setBoardLayout(layout: BoardLayout): void;
  // The board's saved views, the active one, and picking one (null clears).
  views: { id: string; name: string }[];
  activeView: string | null;
  applyView(id: string | null): void;
  showWelcome(): void;
  remote: RemoteView;
  toggleSharing(): void;
  addDevice(name: string): void;
  revokeDevice(id: string): void;
  searchFiles(): void;
  canGoBack: boolean;
  goBack(): void;
  // The cards, most recent first, and going to one.
  sessions: PaletteSession[];
  goToSession(id: string): void;
  // The open tab, if any, and renaming a card by id.
  activeId: string | null;
  renameSession(id: string, name: string): void;
}): Record<string, () => PalettePage> {
  const { saved } = current;
  return {
    root: () => ({
      placeholder: `Search sessions and settings…  (> for sessions only)`,
      groups: [
        ...(ctx.sessions.length
          ? [
              {
                heading: 'Sessions',
                items: ctx.sessions.map((s) => ({
                  label: s.title,
                  icon: () => glyph(s.status),
                  hint: STATUS_NAMES[s.status],
                  session: s,
                  run: () => ctx.goToSession(s.id),
                })),
              },
            ]
          : []),
        {
          heading: 'Appearance',
          items: [
            {
              label: 'Theme…',
              icon: icons.theme,
              hint: THEMES[saved.theme].name,
              keywords: 'color colour scheme dark light',
              go: 'theme',
            },
            {
              label: 'Font…',
              icon: icons.font,
              hint: FONTS[saved.font].name,
              keywords: 'typeface family',
              go: 'font',
            },
            {
              label: 'Font size…',
              icon: icons.size,
              hint: `${saved.fontSize}px`,
              keywords: 'zoom text bigger smaller',
              go: 'fontSize',
            },
          ],
        },
        {
          heading: 'Sound',
          items: [
            {
              label: 'Typing sound…',
              icon: icons.sound,
              hint: TYPING_SOUNDS[saved.typingSound],
              keywords: 'keyboard click clack audio mute',
              go: 'typingSound',
            },
            {
              label: 'Needs input sound…',
              icon: icons.sound,
              hint: CARD_SOUNDS[saved.needsInputSound],
              keywords: 'notification alert chime board card waiting audio mute',
              go: 'needsInputSound',
            },
            {
              label: 'Completed sound…',
              icon: icons.sound,
              hint: CARD_SOUNDS[saved.completedSound],
              keywords: 'notification alert chime board card done finished audio mute',
              go: 'completedSound',
            },
          ],
        },
        {
          heading: 'Tabs',
          items: [
            ...(ctx.activeId !== null
              ? [
                  {
                    label: 'Rename session…',
                    icon: icons.edit,
                    hint: ctx.sessions.find((s) => s.id === ctx.activeId)?.title,
                    keywords: 'rename title name tab card',
                    go: `rename:${ctx.activeId}`,
                  },
                ]
              : []),
            // The board's own rows act on the board page only (F14.3).
            ...(ctx.page === 'board'
              ? [
                  {
                    label: 'Toggle board',
                    icon: icons.boardPage,
                    hint: keyLabel(saved.keyToggleBoard, isMac),
                    keywords: 'kanban cards tasks status overview',
                    run: ctx.toggleBoard,
                  },
                ]
              : []),
            {
              // The other page, in this tab (F14.4).
              label: pageRow(ctx.page).label,
              icon: icons.boardPage,
              keywords: 'factory board page features specs plans gates approve ai sdlc',
              run: () => ctx.goToPage(pageRow(ctx.page).to),
            },
            ...(ctx.page === 'board'
              ? [
                  ...BOARD_LAYOUT_ROWS.map(([layout, name]) => ({
                    label: `Board layout: ${name}`,
                    icon: icons.boardPage,
                    hint: saved.boardLayout === layout ? 'Active' : undefined,
                    keywords: 'kanban list rows columns vertical view focus needs input',
                    run: () => ctx.setBoardLayout(layout),
                  })),
                  ...ctx.views.map((v) => ({
                    label: `View: ${v.name}`,
                    icon: icons.listFilter,
                    hint: v.id === ctx.activeView ? 'Active' : undefined,
                    keywords: 'board filter saved query view',
                    run: () => ctx.applyView(v.id),
                  })),
                  ...(ctx.activeView
                    ? [
                        {
                          label: 'Clear view',
                          icon: icons.listFilter,
                          keywords: 'board filter saved query view reset all cards',
                          run: () => ctx.applyView(null),
                        },
                      ]
                    : []),
                ]
              : []),
            {
              label: 'Group tabs…',
              icon: icons.group,
              hint: GROUPINGS[saved.tabGrouping],
              keywords: 'tags repos projects collapse filter',
              go: 'tabGrouping',
            },
          ],
        },
        {
          heading: 'Navigate',
          items: [
            {
              label: 'Go back',
              icon: icons.back,
              hint: keyLabel(saved.keyBack, isMac),
              keywords: KEYBINDINGS.keyBack.keywords,
              disabled: !ctx.canGoBack,
              run: ctx.canGoBack ? ctx.goBack : undefined,
            },
          ],
        },
        {
          heading: 'Agents',
          items: [
            {
              label: 'Agent providers…',
              icon: icons.agent,
              hint: saved.providers.map((p) => p.name).join(', '),
              keywords: 'agent provider command resume acp startup launch claude codex gemini opencode new card',
              go: 'providers',
            },
          ],
        },
        {
          heading: 'Files',
          items: [
            {
              label: 'Toggle file explorer',
              icon: icons.explorer,
              hint: keyLabel(saved.keyToggleExplorer, isMac),
              keywords: 'files sidebar tree folders project',
              run: ctx.toggleExplorer,
            },
            {
              label: 'Search files',
              icon: icons.explorer,
              hint: keyLabel(saved.keySearchFiles, isMac),
              keywords: 'find filter name tree explorer',
              run: ctx.searchFiles,
            },
            ...(ctx.hasFile
              ? [{ label: 'Close file', icon: icons.info, keywords: 'pane editor hide', run: ctx.closeFile }]
              : []),
          ],
        },
        {
          heading: 'Keybindings',
          items: keyIds.map((id) => ({
            label: `${KEYBINDINGS[id].name}…`,
            icon: icons.keybinding,
            hint: keyLabel(saved[id], isMac),
            keywords: `shortcut hotkey keybinding keyboard ${KEYBINDINGS[id].keywords} ${keyLabel(saved[id], isMac, true)}`,
            go: id,
          })),
        },
        {
          heading: 'Help',
          items: [
            // The tour makes cards on the board, so it opens there only (F14.3).
            ...(ctx.page === 'board'
              ? [
                  {
                    label: 'Show welcome',
                    icon: icons.preview,
                    keywords: 'onboarding tour intro',
                    run: ctx.showWelcome,
                  },
                ]
              : []),
            {
              label: 'Open on another device…',
              icon: icons.info,
              keywords: 'phone tablet tailscale remote qr share pair',
              go: 'remote',
            },
            {
              label: 'Performance…',
              icon: icons.activity,
              keywords: 'cpu ram memory usage stats',
              go: 'performance',
            },
            { label: 'About tabsh…', icon: icons.info, keywords: 'version info uptime shell', go: 'about' },
          ],
        },
      ],
    }),
    providers: () => ({
      placeholder: 'Search providers…',
      groups: [
        {
          heading: 'Agent providers',
          items: saved.providers.map((p, i) => ({
            label: p.name,
            icon: providerIcon(p.command),
            hint: p.command,
            keywords: `${p.command} ${p.resume}`,
            go: `provider:${i}`,
          })),
        },
        ...(saved.providers.length < MAX_PROVIDERS
          ? [
              {
                heading: 'New',
                items: [
                  {
                    label: 'Add provider…',
                    icon: icons.plus,
                    keywords: 'new create custom agent',
                    edit: {
                      value: '',
                      placeholder: 'Name the provider, then Enter  (Esc to cancel)',
                      save: (name: string) => {
                        const problem = providerNameProblem(saved.providers, -1, name);
                        if (problem) return { problem };
                        const n = name.trim();
                        const p: Provider = { name: n, command: `${n.toLowerCase()} {prompt}`, resume: '' };
                        saveSetting('providers', [...saved.providers, p]);
                        return { next: `provider:${saved.providers.length}` };
                      },
                    },
                  },
                ],
              },
            ]
          : []),
      ],
    }),
    // Each row copies its value; until the daemon answers, one says so.
    performance: () => ({
      placeholder: 'Search performance…',
      groups: [
        {
          heading: 'Performance',
          items:
            ctx.performance === null
              ? [{ label: 'Loading…', disabled: true }]
              : ctx.performance.length
                ? ctx.performance.map(([label, value]) => ({ label, hint: value, keywords: value, copy: value }))
                : [{ label: 'Could not reach the tabsh daemon.', disabled: true }],
        },
      ],
    }),
    about: () => ({
      placeholder: 'Search about tabsh…',
      groups: [
        {
          heading: 'About tabsh',
          items:
            ctx.about === null
              ? [{ label: 'Loading…', disabled: true }]
              : ctx.about.length
                ? ctx.about.map(([label, value]) => ({ label, hint: value, keywords: value, copy: value }))
                : [{ label: 'Could not reach the tabsh daemon.', disabled: true }],
        },
      ],
    }),
    remote: () => remotePage(ctx),
    // Renaming a card: the palette opens on its name (Rename session…, or a card's menu).
    ...Object.fromEntries(
      ctx.sessions.map((s) => [
        `rename:${s.id}`,
        (): PalettePage => ({
          placeholder: '',
          groups: [],
          edit: {
            value: s.title,
            placeholder: 'Name, then Enter  (Esc to cancel)',
            save: (name) => {
              const v = name.trim();
              if (!v) return { problem: 'The name can’t be empty' };
              ctx.renameSession(s.id, v);
              return { next: null };
            },
          },
        }),
      ]),
    ),
    ...Object.fromEntries(
      remoteDevices(ctx.remote).map((d) => [
        `remote:${d.id}`,
        (): PalettePage => ({
          placeholder: `${d.name}…`,
          groups: [
            {
              heading: d.name,
              items: [
                {
                  label: 'Revoke',
                  icon: icons.trash,
                  hint: lastSeen(d, Date.now() / 1000),
                  keywords: 'remove delete forget unpair',
                  run: () => ctx.revokeDevice(d.id),
                  go: 'remote',
                },
              ],
            },
          ],
        }),
      ]),
    ),
    ...Object.fromEntries(saved.providers.map((_, i) => [`provider:${i}`, () => providerPage(saved.providers, i)])),
    theme: () => {
      const entries = Object.entries(THEMES);
      const item = ([id, t]: (typeof entries)[number]): PaletteItem => ({
        label: t.name,
        key: 'theme',
        value: id,
        swatch: t.colors,
      });
      return {
        placeholder: 'Search themes…',
        groups: [
          { heading: 'System', items: entries.filter(([, t]) => t.system).map(item) },
          { heading: 'Dark', items: entries.filter(([, t]) => !t.system && !t.light).map(item) },
          { heading: 'Light', items: entries.filter(([, t]) => !t.system && t.light).map(item) },
        ],
      };
    },
    font: () => ({
      placeholder: 'Search fonts…',
      groups: [
        {
          heading: 'Font',
          items: Object.entries(FONTS).map(([id, f]) => ({
            label: f.name,
            key: 'font',
            value: id,
            hint: f.google ? 'Google Fonts' : 'System',
          })),
        },
      ],
    }),
    typingSound: () => ({
      placeholder: 'Search…',
      groups: [
        {
          heading: 'Typing sound',
          items: Object.entries(TYPING_SOUNDS).map(([id, name]) => ({ label: name, key: 'typingSound', value: id })),
        },
      ],
    }),
    ...Object.fromEntries(
      (['needsInputSound', 'completedSound'] as const).map((key) => [
        key,
        (): PalettePage => ({
          placeholder: 'Search…',
          groups: [
            {
              heading: key === 'needsInputSound' ? 'Needs input sound' : 'Completed sound',
              items: Object.entries(CARD_SOUNDS).map(([id, name]) => ({ label: name, key, value: id })),
            },
          ],
        }),
      ]),
    ),
    fontSize: () => ({
      placeholder: 'Search sizes…',
      groups: [
        { heading: 'Font size', items: FONT_SIZES.map((n) => ({ label: `${n}px`, key: 'fontSize', value: n })) },
      ],
    }),
    tabGrouping: () => ({
      placeholder: 'Group tabs…',
      groups: [
        {
          heading: 'Group tabs',
          items: (Object.entries(GROUPINGS) as [TabGrouping, string][]).map(([value, label]) => ({
            label,
            key: 'tabGrouping',
            value,
          })),
        },
      ],
    }),
    ...Object.fromEntries(
      keyIds.map((id) => [
        id,
        (): PalettePage => {
          const { presets } = KEYBINDINGS[id];
          // A recorded combo is listed too, so it shows as the current one.
          const combos = presets.includes(saved[id]) ? presets : [...presets, saved[id]];
          return {
            placeholder: 'Search shortcuts…',
            groups: [
              {
                heading: KEYBINDINGS[id].name,
                items: combos.map((combo) => ({
                  label: keyLabel(combo, isMac),
                  key: id,
                  value: combo,
                  keywords: keyLabel(combo, isMac, true),
                })),
              },
              {
                heading: 'Custom',
                items: [
                  {
                    label: 'Record shortcut…',
                    icon: icons.keybinding,
                    keywords: 'custom record press new other',
                    record: id,
                  },
                ],
              },
            ],
          };
        },
      ]),
    ),
  };
}

// One provider: its name, startup, resume and ACP commands, and deleting it
// (the last one stays).
function providerPage(list: Provider[], i: number): PalettePage {
  const p = list[i];
  const self = `provider:${i}`;
  const put = (changes: Partial<Provider>) =>
    saveSetting(
      'providers',
      list.map((q, j) => {
        if (j !== i) return q;
        const next = { ...q, ...changes };
        if (changes.acp !== undefined && !changes.acp) delete next.acp;
        return next;
      }),
    );
  const command = (field: 'command' | 'resume' | 'acp', placeholder: string): TextEdit => ({
    value: p[field] ?? '',
    placeholder,
    save: (value) => {
      const v = value.trim();
      if (field === 'command' && !v) return { problem: 'The startup command can’t be empty' };
      put({ [field]: v });
      return { next: self };
    },
  });
  return {
    placeholder: `${p.name}…`,
    groups: [
      {
        heading: p.name,
        items: [
          {
            label: 'Name…',
            icon: icons.edit,
            hint: p.name,
            keywords: 'rename title',
            edit: {
              value: p.name,
              placeholder: 'Name, then Enter  (Esc to cancel)',
              save: (name) => {
                const problem = providerNameProblem(list, i, name);
                if (problem) return { problem };
                put({ name: name.trim() });
                // New card keeps offering it under its new name.
                if (current.saved.agentProvider === p.name) saveSetting('agentProvider', name.trim());
                return { next: self };
              },
            },
          },
          {
            label: 'Startup command…',
            icon: icons.edit,
            hint: p.command,
            keywords: 'launch start run command prompt',
            edit: command(
              'command',
              '{prompt} is the card’s first prompt, {session} a conversation id tabsh picks; Enter saves  (Esc to cancel)',
            ),
          },
          {
            label: 'Resume command…',
            icon: icons.edit,
            hint: p.resume || 'None',
            keywords: 'resume restart continue session restore',
            edit: command(
              'resume',
              '{session} is the conversation (tabsh’s, or what its hooks report); empty for none  (Esc to cancel)',
            ),
          },
          {
            label: 'ACP command…',
            icon: icons.edit,
            hint: p.acp || 'None — UI mode stays off',
            keywords: 'acp ui mode chat agent client protocol',
            edit: command(
              'acp',
              'Command that speaks ACP for UI-mode cards (e.g. opencode acp); empty keeps UI mode off  (Esc to cancel)',
            ),
          },
        ],
      },
      ...(list.length > 1
        ? [
            {
              heading: 'Remove',
              items: [
                {
                  label: 'Delete provider',
                  icon: icons.trash,
                  keywords: 'remove delete',
                  run: () =>
                    saveSetting(
                      'providers',
                      list.filter((_, j) => j !== i),
                    ),
                  go: 'providers',
                },
              ],
            },
          ]
        : []),
    ],
  };
}

function remoteDevices(remote: RemoteView) {
  return remote.info && remote.info !== 'forbidden' ? remote.info.devices : [];
}

// Open on another device: sharing over Tailscale, adding a device (its link
// and QR shown once) and the devices, each opening its page to revoke it.
function remotePage(ctx: { remote: RemoteView; toggleSharing(): void; addDevice(name: string): void }): PalettePage {
  const { info, problem, busy, added } = ctx.remote;
  const notes: PaletteItem[] = [];
  if (problem) notes.push({ label: problem, disabled: true });
  if (info === null) notes.push({ label: 'Loading…', disabled: true });
  const screen = info === null ? null : remoteScreen(info);
  const message = info === null ? null : remoteMessage(info);
  if (message) {
    const download = screen === 'no-tailscale' ? tailscaleDownloadLink(message) : null;
    notes.push({ label: message, disabled: true, href: download?.href });
  }
  const groups: PalettePage['groups'] = [];
  if (notes.length) groups.push({ heading: 'Open on another device', items: notes });
  if (info === null || info === 'forbidden' || (screen !== 'on' && screen !== 'off')) {
    return { placeholder: 'Search devices…', groups };
  }
  groups.push({
    heading: 'Sharing',
    items: [
      {
        label: 'Share over Tailscale',
        icon: icons.activity,
        hint: info.enabled ? `On · ${info.address}:${info.port}` : 'Off',
        keywords: 'tailscale share remote on off enable disable',
        checked: info.enabled,
        disabled: busy,
        run: ctx.toggleSharing,
        go: 'remote',
      },
      ...(info.error ? [{ label: info.error, disabled: true }] : []),
    ],
  });
  if (!info.enabled) return { placeholder: 'Search devices…', groups };
  if (added) {
    groups.push({
      heading: 'New device · shown once',
      items: [
        ...(added.qr ? [{ label: 'Scan with the other device', figure: added.qr }] : []),
        {
          label: 'Copy link',
          icon: icons.send,
          hint: 'or open it on the other device',
          keywords: 'link url copy clipboard',
          copy: added.url,
        },
      ],
    });
  }
  groups.push({
    heading: 'Devices',
    items: [
      {
        label: 'Add device…',
        icon: icons.plus,
        keywords: 'new pair phone tablet qr',
        disabled: busy,
        edit: {
          value: 'iPhone',
          placeholder: 'Name the device, then Enter  (Esc to cancel)',
          save: (name) => {
            ctx.addDevice(name.trim());
            return { next: 'remote' };
          },
        },
      },
      ...info.devices.map((d) => ({
        label: d.name,
        icon: icons.info,
        hint: lastSeen(d, Date.now() / 1000),
        keywords: 'device revoke',
        go: `remote:${d.id}`,
      })),
    ],
  });
  return { placeholder: 'Search devices…', groups };
}
