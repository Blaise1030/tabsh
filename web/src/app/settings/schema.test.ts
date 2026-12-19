import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BOARD_LAYOUTS,
  cleanSettings,
  DEFAULT_PROVIDERS,
  defaults,
  nextLayout,
  providerNameProblem,
} from './schema.ts';

test('cleanSettings keeps valid values and drops unknown ones', () => {
  const d = defaults(true);
  assert.deepEqual(cleanSettings({}, true), d);
  assert.equal(cleanSettings({ theme: 'nord' }, true).theme, 'nord');
  assert.equal(cleanSettings({ theme: 'gone' }, true).theme, 'tabsh');
  assert.equal(cleanSettings({ theme: 'webterm' }, true).theme, 'tabsh');
  assert.equal(cleanSettings({ fontSize: 17 }, true).fontSize, 13);
  // The file pane's width setting is retired with the pane: a File tab sits in the panel.
  assert.equal('paneWidth' in cleanSettings({ paneWidth: 0.3 }, true), false);
  assert.equal(cleanSettings({ typingSound: 'off' }, true).typingSound, 'off');
  assert.equal(cleanSettings({ typingSound: 'topre' }, true).typingSound, 'topre');
  assert.equal(cleanSettings({ typingSound: 'holy-panda' }, true).typingSound, 'drop-holy-panda');
  assert.equal(cleanSettings({ typingSound: 'quirky-quack' }, true).typingSound, d.typingSound);
  assert.equal(cleanSettings({ needsInputSound: 'pop' }, true).needsInputSound, 'pop');
  assert.equal(cleanSettings({ completedSound: 'off' }, true).completedSound, 'off');
  assert.equal(cleanSettings({ completedSound: 'gone' }, true).completedSound, d.completedSound);
});
test('the panel is 0.45 of the drawer wide, and a stored width is clamped to 0.2 to 0.8', () => {
  assert.equal(defaults(true).panelWidth, 0.45);
  assert.equal(cleanSettings({}, true).panelWidth, 0.45);
  assert.equal(cleanSettings({ panelWidth: 0.6 }, true).panelWidth, 0.6);
  assert.equal(cleanSettings({ panelWidth: 0.2 }, true).panelWidth, 0.2);
  assert.equal(cleanSettings({ panelWidth: 0.8 }, true).panelWidth, 0.8);
  assert.equal(cleanSettings({ panelWidth: 0.95 }, true).panelWidth, 0.8);
  assert.equal(cleanSettings({ panelWidth: 0.05 }, true).panelWidth, 0.2);
  assert.equal(cleanSettings({ panelWidth: -1 }, true).panelWidth, 0.2);
  // Not a width at all: the default.
  assert.equal(cleanSettings({ panelWidth: '0.6' }, true).panelWidth, 0.45);
  assert.equal(cleanSettings({ panelWidth: Number.NaN }, true).panelWidth, 0.45);
  assert.equal(cleanSettings({ panelWidth: null }, true).panelWidth, 0.45);
});
test('a keybinding saved on another OS falls back to this OS default', () => {
  assert.equal(cleanSettings({ keyPalette: 'meta+KeyK' }, false).keyPalette, 'ctrl+shift+KeyK');
  assert.equal(cleanSettings({ keyPalette: 'meta+shift+KeyK' }, true).keyPalette, 'meta+shift+KeyK');
});
test('a recorded keybinding is kept if it is still allowed and free', () => {
  assert.equal(cleanSettings({ keyPalette: 'meta+KeyY' }, true).keyPalette, 'meta+KeyY');
  assert.equal(cleanSettings({ keyNextTab: 'ctrl+shift+KeyY' }, false).keyNextTab, 'ctrl+shift+KeyY');
  assert.equal(cleanSettings({ keyPalette: 'ctrl+KeyC' }, true).keyPalette, 'meta+KeyK');
  // Two actions on one combo: the later one gives way.
  const s = cleanSettings({ keyPalette: 'ctrl+shift+BracketRight' }, true);
  assert.equal(s.keyPalette, 'ctrl+shift+BracketRight');
  assert.equal(s.keyNextTab, 'ctrl+shift+ArrowRight');
});
// The explorer's width and open settings are retired with the sidebar: the Explorer is a panel tab, its
// width the panel's (`panelWidth`) and its being open a per-card state of the page.
test('toggling the explorer defaults to its own combo', () => {
  assert.equal(defaults(true).keyToggleExplorer, 'meta+shift+KeyE');
  assert.equal(cleanSettings({ keyToggleExplorer: 'ctrl+shift+KeyE' }, false).keyToggleExplorer, 'ctrl+shift+KeyE');
});
test('searching files defaults to its own combo', () => {
  assert.equal(defaults(true).keySearchFiles, 'meta+shift+KeyF');
  assert.equal(defaults(false).keySearchFiles, 'ctrl+shift+KeyF');
  assert.equal(cleanSettings({ keySearchFiles: 'alt+shift+KeyF' }, false).keySearchFiles, 'alt+shift+KeyF');
  // A combo another action already has gives way to a free preset.
  assert.equal(
    cleanSettings({ keyToggleExplorer: 'ctrl+shift+KeyF', keySearchFiles: 'ctrl+shift+KeyF' }, false).keySearchFiles,
    'alt+shift+KeyF',
  );
});
test('grouping tabs defaults to its own combo', () => {
  assert.equal(defaults(true).keyGroupTabs, 'meta+shift+KeyY');
  assert.equal(defaults(false).keyGroupTabs, 'ctrl+shift+KeyY');
  assert.equal(cleanSettings({ keyGroupTabs: 'alt+shift+KeyY' }, false).keyGroupTabs, 'alt+shift+KeyY');
});

test('tab grouping is none, repo or tag, and none by default', () => {
  assert.equal(defaults(true).tabGrouping, 'none');
  assert.equal(cleanSettings({ tabGrouping: 'tag' }, true).tabGrouping, 'tag');
  assert.equal(cleanSettings({ tabGrouping: 'repo' }, true).tabGrouping, 'repo');
  assert.equal(cleanSettings({ tabGrouping: 'folder' }, true).tabGrouping, 'none');
});

test('agent commands are kept as a short list of strings', () => {
  assert.deepEqual(defaults(true).providers, DEFAULT_PROVIDERS);
  assert.equal(defaults(true).agentProvider, 'Claude Code');
});
test('the board shows its setup screen until it is marked as onboarded', () => {
  assert.equal(defaults(true).boardOnboarded, false);
  assert.equal(cleanSettings({ boardOnboarded: true }, true).boardOnboarded, true);
  assert.equal(cleanSettings({ boardOnboarded: 'yes' }, true).boardOnboarded, false);
});
test('the board is laid out as a list unless columns is saved', () => {
  assert.equal(defaults(true).boardLayout, 'list');
  assert.equal(cleanSettings({ boardLayout: 'columns' }, true).boardLayout, 'columns');
  assert.equal(cleanSettings({ boardLayout: 'grid' }, true).boardLayout, 'list');
});
test('a stored focus layout is kept, and the layouts are columns, list and focus', () => {
  assert.deepEqual([...BOARD_LAYOUTS], ['columns', 'list', 'focus']);
  assert.equal(cleanSettings({ boardLayout: 'focus' }, true).boardLayout, 'focus');
  assert.equal(cleanSettings({ boardLayout: 'Focus' }, true).boardLayout, 'list');
});
test('nextLayout steps columns, list, focus and wraps back to columns', () => {
  assert.equal(nextLayout('columns'), 'list');
  assert.equal(nextLayout('list'), 'focus');
  assert.equal(nextLayout('focus'), 'columns');
});
test('welcomeSeen keeps only the allowed value and there is no start view', () => {
  const d = defaults(true);
  assert.equal(d.welcomeSeen, false);
  assert.equal('startView' in d, false);
  assert.equal(cleanSettings({}, true).welcomeSeen, false);
  assert.equal(cleanSettings({ welcomeSeen: true }, true).welcomeSeen, true);
  assert.equal(cleanSettings({ welcomeSeen: 'yes' }, true).welcomeSeen, false);
  // The old choice no longer opens the app: the board is the only workspace.
  assert.equal('startView' in cleanSettings({ startView: 'terms' }, true), false);
});
test('cleanSettings fills keyBack and keyForward', () => {
  assert.equal(cleanSettings({}, true).keyBack, 'ctrl+shift+Minus');
  assert.equal(cleanSettings({}, true).keyForward, 'ctrl+shift+Equal');
  assert.equal(cleanSettings({}, false).keyBack, 'alt+shift+ArrowLeft');
  // A stored combo another action holds gives way to a free preset.
  const s = cleanSettings({ keyBack: 'meta+KeyK' }, true);
  assert.notEqual(s.keyBack, s.keyPalette);
  assert.equal(s.keyBack, 'ctrl+shift+Minus');
});
test('providers are cleaned: named, with a command, names unique', () => {
  const s = cleanSettings(
    {
      providers: [
        { name: ' Mine ', command: ' my-agent {prompt} ', resume: 'my-agent -r {session}' },
        { name: 'Mine', command: 'other' },
        { name: '', command: 'x' },
        { name: 'No command', command: '  ' },
        'junk',
        { name: 'Bare', command: 'bare', resume: 3 },
      ],
      agentProvider: 'Bare',
    },
    true,
  );
  assert.deepEqual(s.providers, [
    { name: 'Mine', command: 'my-agent {prompt}', resume: 'my-agent -r {session}' },
    { name: 'Bare', command: 'bare', resume: '' },
  ]);
  assert.equal(s.agentProvider, 'Bare');
  assert.equal(cleanSettings({ agentProvider: 'Gone' }, true).agentProvider, 'Claude Code');
  assert.deepEqual(cleanSettings({ providers: [] }, true).providers, DEFAULT_PROVIDERS);
  assert.deepEqual(
    cleanSettings(
      {
        providers: [
          { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
          { name: 'Codex', command: 'codex {prompt}', resume: 'codex resume {session}' },
          { name: 'Gemini CLI', command: 'gemini -i {prompt}', resume: 'gemini --resume {session}' },
          {
            name: 'OpenCode',
            command: 'opencode --session ses_{session} --prompt {prompt}',
            resume: 'opencode --session ses_{session}',
          },
        ],
      },
      true,
    ).providers,
    DEFAULT_PROVIDERS,
  );
});
test('recent agent commands from before providers become providers', () => {
  const s = cleanSettings({ agentCommands: ['aider {prompt}', 'claude {prompt}', 3, 'aider {prompt}'] }, true);
  assert.deepEqual(s.providers, [
    ...DEFAULT_PROVIDERS,
    { name: 'aider {prompt}', command: 'aider {prompt}', resume: '' },
  ]);
  assert.equal(Object.hasOwn(s, 'agentCommands'), false);
});
test('default providers carry their ACP commands', () => {
  const byName = new Map(DEFAULT_PROVIDERS.map((p) => [p.name, p]));
  assert.ok(byName.get('Cursor CLI')?.acp?.includes('acp'));
  assert.equal(byName.get('Cursor CLI')?.acp, 'cursor-agent acp');
  assert.equal(byName.get('OpenCode')?.acp, 'opencode acp');
  assert.equal(byName.get('OpenCode')?.command, 'opencode --model {model} --session ses_{session} --prompt {prompt}');
  assert.equal(byName.get('OpenCode')?.resume, 'opencode --session ses_{session}');
  assert.equal(byName.get('Claude Code')?.acp, 'npx --yes @agentclientprotocol/claude-agent-acp');
  assert.equal(byName.get('Codex')?.acp, 'npx --yes @agentclientprotocol/codex-acp');
});
test('the stock providers take a {model} for New card to fill', () => {
  const byName = new Map(DEFAULT_PROVIDERS.map((p) => [p.name, p.command]));
  assert.equal(byName.get('Claude Code'), 'claude --model {model} {prompt}');
  assert.equal(byName.get('Codex'), 'codex -m {model} {prompt}');
  assert.equal(byName.get('Cursor CLI'), 'agent --model {model} {prompt}');
});
test('a provider still on its old stock command picks up {model}; an edited one is kept', () => {
  const s = cleanSettings(
    {
      providers: [
        { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
        { name: 'Codex', command: 'codex --full-auto {prompt}', resume: 'codex resume {session}' },
        { name: 'Mine', command: 'mine {prompt}', resume: '' },
        {
          name: 'OpenCode',
          command: 'opencode --session ses_{session} --prompt {prompt}',
          resume: 'opencode --session {session}',
        },
      ],
    },
    true,
  );
  const byName = new Map(s.providers.map((p) => [p.name, p.command]));
  assert.equal(byName.get('Claude Code'), 'claude --model {model} {prompt}');
  assert.equal(byName.get('OpenCode'), 'opencode --model {model} --session ses_{session} --prompt {prompt}');
  assert.equal(byName.get('Codex'), 'codex --full-auto {prompt}');
  assert.equal(byName.get('Mine'), 'mine {prompt}');
});
test("New card's model lists and picks are cleaned: plain ids only", () => {
  assert.deepEqual(defaults(true).agentModels, {});
  assert.deepEqual(defaults(true).agentModel, {});
  const s = cleanSettings(
    {
      agentModels: {
        'Claude Code': {
          models: [
            { id: 'opus', name: 'Opus', description: 'Best', extra: 1 },
            { id: 'bad id', name: 'Bad' },
            { id: 'sonnet' },
          ],
          at: 5,
        },
        Junk: 'nope',
        Codex: { models: 'nope', at: 1 },
      },
      agentModel: { 'Claude Code': 'opus', Codex: 'x; rm', Other: 3 },
    },
    true,
  );
  assert.deepEqual(s.agentModels, {
    'Claude Code': { models: [{ id: 'opus', name: 'Opus', description: 'Best' }], at: 5 },
  });
  assert.deepEqual(s.agentModel, { 'Claude Code': 'opus' });
});
test('cleaning keeps a non-empty acp and strips an empty one', () => {
  const s = cleanSettings(
    {
      providers: [
        { name: 'Mine', command: 'mine {prompt}', resume: '', acp: ' mine acp ', extra: 'ignored' },
        { name: 'Bare', command: 'bare', resume: '', acp: '' },
        { name: 'Blank', command: 'blank', resume: '', acp: '   ' },
      ],
    },
    true,
  );
  assert.deepEqual(s.providers, [
    { name: 'Mine', command: 'mine {prompt}', resume: '', acp: 'mine acp' },
    { name: 'Bare', command: 'bare', resume: '' },
    { name: 'Blank', command: 'blank', resume: '' },
  ]);
  assert.equal(Object.hasOwn(s.providers[0], 'extra'), false);
});
test('cleaning fills a stock ACP when a known provider is missing one', () => {
  const s = cleanSettings(
    {
      providers: [
        { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
        {
          name: 'Cursor CLI',
          command: 'cursor-agent {prompt}',
          resume: 'cursor-agent --resume={session}',
        },
        { name: 'opencode', command: 'opencode --prompt {prompt}', resume: 'opencode --session {session}' },
        { name: 'Mine', command: 'mine {prompt}', resume: '' },
        {
          name: 'Codex',
          command: 'codex {prompt}',
          resume: 'codex resume {session}',
          acp: 'my-codex-acp',
        },
      ],
    },
    true,
  );
  const byName = new Map(s.providers.map((p) => [p.name, p]));
  assert.equal(byName.get('Claude Code')?.acp, 'npx --yes @agentclientprotocol/claude-agent-acp');
  assert.equal(byName.get('Cursor CLI')?.acp, 'cursor-agent acp');
  assert.equal(byName.get('opencode')?.acp, 'opencode acp');
  assert.equal(byName.get('Codex')?.acp, 'my-codex-acp');
  assert.equal(byName.get('Mine')?.acp, undefined);
  assert.equal(byName.get('opencode')?.command, 'opencode --prompt {prompt}');
});
test('the pre-ACP stock providers pick up the new defaults', () => {
  assert.deepEqual(
    cleanSettings(
      {
        providers: [
          { name: 'Claude Code', command: 'claude {prompt}', resume: 'claude --resume {session}' },
          { name: 'Codex', command: 'codex {prompt}', resume: 'codex resume {session}' },
          { name: 'Cursor CLI', command: 'agent {prompt}', resume: 'agent --resume={session}' },
        ],
      },
      true,
    ).providers,
    DEFAULT_PROVIDERS,
  );
});
test('a provider name must be there and unique', () => {
  assert.equal(providerNameProblem(DEFAULT_PROVIDERS, -1, 'Aider'), null);
  assert.equal(providerNameProblem(DEFAULT_PROVIDERS, 0, ' Claude Code '), null, 'its own name');
  assert.equal(providerNameProblem(DEFAULT_PROVIDERS, -1, 'Codex'), 'Another provider has that name');
  assert.equal(providerNameProblem(DEFAULT_PROVIDERS, 1, '  '), 'A provider needs a name');
});

test('the panel may show unless it was hidden with the Panel button', () => {
  assert.equal(defaults(true).panelOpen, true);
  assert.equal(cleanSettings({}, true).panelOpen, true);
  assert.equal(cleanSettings({ panelOpen: false }, true).panelOpen, false);
  assert.equal(cleanSettings({ panelOpen: 'no' }, true).panelOpen, true);
});

test('projects is null until saved; an empty list stays empty; bad rows drop', () => {
  assert.equal(defaults(true).projects, null);
  assert.equal(cleanSettings({}, true).projects, null);
  assert.equal(cleanSettings({ projects: null }, true).projects, null);
  assert.deepEqual(cleanSettings({ projects: [] }, true).projects, []);
  assert.deepEqual(
    cleanSettings(
      {
        projects: [
          { name: 'A', path: '/a' },
          { name: '', path: '/b' },
          { name: 'C', path: '  ' },
          { name: ' Dup ', path: '/a' },
          { name: ' D ', path: ' /d ' },
          'nope',
        ],
      },
      true,
    ).projects,
    [
      { name: 'A', path: '/a' },
      { name: 'D', path: '/d' },
    ],
  );
});

test('a stored lastProject is dropped: New card no longer remembers the last project', () => {
  assert.equal('lastProject' in defaults(true), false);
  assert.equal('lastProject' in cleanSettings({ lastProject: '/a/b' }, true), false);
});

test('diffs draw Stacked (unified) by default, and a stored Split is kept', () => {
  assert.equal(defaults(true).diffLayout, 'unified');
  assert.equal(cleanSettings({}, true).diffLayout, 'unified');
  assert.equal(cleanSettings({ diffLayout: 'split' }, true).diffLayout, 'split');
  assert.equal(cleanSettings({ diffLayout: 'unified' }, true).diffLayout, 'unified');
  assert.equal(cleanSettings({ diffLayout: 'Split' }, true).diffLayout, 'unified');
  assert.equal(cleanSettings({ diffLayout: true }, true).diffLayout, 'unified');
});
