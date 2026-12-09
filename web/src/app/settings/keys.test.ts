import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comboFromEvent, comboProblem, type KeyId, keybindings, keyLabel, matchesKey } from './keys.ts';
import { cleanSettings, defaults } from './schema.ts';

test('keyLabel', () => {
  assert.equal(keyLabel('meta+KeyK', true), '⌘K');
  assert.equal(keyLabel('ctrl+shift+BracketRight', true), '⌃⇧]');
  assert.equal(keyLabel('ctrl+shift+BracketRight', false), 'Ctrl+Shift+]');
  assert.equal(keyLabel('meta+KeyK', true, true), 'Cmd+K');
  assert.equal(keyLabel('ctrl+shift+Digit5', false), 'Ctrl+Shift+5');
  assert.equal(keyLabel('meta+alt+F7', true), '⌥⌘F7');
});
test('matchesKey compares code and every modifier', () => {
  const e = { code: 'KeyK', ctrlKey: false, shiftKey: false, altKey: false, metaKey: true };
  assert.ok(matchesKey(e, 'meta+KeyK'));
  assert.ok(!matchesKey({ ...e, shiftKey: true }, 'meta+KeyK'));
  assert.ok(!matchesKey(e, 'ctrl+KeyK'));
});
test('presets differ by platform and never repeat across actions', () => {
  for (const mac of [true, false]) {
    const all = Object.values(keybindings(mac)).flatMap((k) => k.presets);
    assert.equal(new Set(all).size, all.length);
  }
  assert.equal(keybindings(true).keyPalette.presets[0], 'meta+KeyK');
  assert.equal(keybindings(false).keyPalette.presets[0], 'ctrl+shift+KeyK');
});

const press = (code: string, mods: string[] = []) => ({
  code,
  ctrlKey: mods.includes('ctrl'),
  shiftKey: mods.includes('shift'),
  altKey: mods.includes('alt'),
  metaKey: mods.includes('meta'),
});
test('comboFromEvent writes presets the way they are spelled', () => {
  assert.equal(comboFromEvent(press('ShiftLeft', ['shift'])), null);
  assert.equal(comboFromEvent(press('MetaRight', ['meta'])), null);
  for (const mac of [true, false]) {
    for (const k of Object.values(keybindings(mac))) {
      for (const combo of k.presets) {
        const parts = combo.split('+');
        assert.equal(comboFromEvent(press(parts.pop() as string, parts)), combo);
      }
    }
  }
});
test('comboProblem allows only combos the shell and browser leave free', () => {
  const mac = keybindings(true);
  const saved = {
    keyPalette: 'meta+KeyK',
    keyNextTab: 'ctrl+shift+BracketRight',
    keyPrevTab: 'ctrl+shift+BracketLeft',
    keyToggleExplorer: 'meta+shift+KeyE',
    keySearchFiles: 'meta+shift+KeyF',
    keyGroupTabs: 'meta+shift+KeyY',
    keyToggleBoard: 'meta+KeyB',
    keyNewCard: 'meta+shift+KeyC',
    keyBack: 'ctrl+shift+Minus',
    keyForward: 'ctrl+shift+Equal',
    keyVoice: 'alt+Space',
  };
  const ok = (combo: string, isMac = true) => comboProblem(combo, 'keyPalette', saved, isMac) === null;
  assert.ok(ok('meta+KeyY'));
  assert.ok(ok('ctrl+shift+KeyY'));
  assert.ok(ok('meta+shift+Digit5'));
  assert.ok(ok('alt+shift+F7', false));
  assert.ok(!ok('ctrl+KeyC')); // the shell's
  assert.ok(!ok('alt+KeyB')); // the shell's
  assert.ok(!ok('shift+KeyA')); // typing
  assert.ok(!ok('KeyA'));
  assert.ok(!ok('meta+KeyC')); // copy
  assert.ok(!ok('meta+Digit1')); // browser tab
  assert.ok(!ok('ctrl+shift+KeyC', false)); // terminal copy
  assert.ok(!ok('meta+shift+KeyY', false)); // the Windows key
  assert.ok(!ok('meta+Enter'));
  assert.equal(
    comboProblem('ctrl+shift+BracketRight', 'keyPalette', saved, true),
    `Already used by ${mac.keyNextTab.name}`,
  );
  // Rebinding an action to its own combo is fine.
  assert.equal(comboProblem('ctrl+shift+BracketRight', 'keyNextTab', saved, true), null);
});
test('every preset passes comboProblem', () => {
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const saved = {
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
    for (const id of Object.keys(k) as (keyof typeof k)[]) {
      for (const combo of k[id].presets) assert.equal(comboProblem(combo, id, saved, mac), null, combo);
    }
  }
});
test('toggling the explorer has a default combo that no other action shares', () => {
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const [first] = k.keyToggleExplorer.presets;
    assert.equal(first, mac ? 'meta+shift+KeyE' : 'ctrl+shift+KeyE');
    for (const [id, other] of Object.entries(k)) {
      if (id !== 'keyToggleExplorer') assert.ok(!other.presets.includes(first), id);
    }
  }
});
test('searching files has a default combo that no other action shares', () => {
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const [first] = k.keySearchFiles.presets;
    assert.equal(first, mac ? 'meta+shift+KeyF' : 'ctrl+shift+KeyF');
    for (const [id, other] of Object.entries(k)) {
      if (id !== 'keySearchFiles') assert.ok(!other.presets.includes(first), id);
    }
  }
});
test('grouping tabs has a default combo that no other action shares', () => {
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const [first] = k.keyGroupTabs.presets;
    assert.equal(first, mac ? 'meta+shift+KeyY' : 'ctrl+shift+KeyY');
    for (const [id, other] of Object.entries(k)) {
      if (id !== 'keyGroupTabs') assert.ok(!other.presets.includes(first), id);
    }
  }
});
test('a new card has a default combo that no other action shares', () => {
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const [first] = k.keyNewCard.presets;
    assert.equal(first, mac ? 'meta+shift+KeyC' : 'alt+shift+KeyN');
    for (const [id, other] of Object.entries(k)) {
      if (id !== 'keyNewCard') assert.ok(!other.presets.includes(first), id);
    }
  }
});
test('back and forward presets are valid', () => {
  assert.deepEqual(keybindings(true).keyBack.presets, ['ctrl+shift+Minus', 'meta+BracketLeft']);
  assert.deepEqual(keybindings(true).keyForward.presets, ['ctrl+shift+Equal', 'meta+BracketRight']);
  assert.deepEqual(keybindings(false).keyBack.presets, ['alt+shift+ArrowLeft', 'ctrl+alt+shift+ArrowLeft']);
  assert.deepEqual(keybindings(false).keyForward.presets, ['alt+shift+ArrowRight', 'ctrl+alt+shift+ArrowRight']);
  for (const mac of [true, false]) {
    const k = keybindings(mac);
    const saved = defaults(mac);
    for (const id of ['keyBack', 'keyForward'] as const) {
      for (const combo of k[id].presets) {
        const other = Object.keys(k).find((o) => o !== id && saved[o as KeyId] === combo);
        assert.equal(comboProblem(combo, id, saved, mac), other ? `Already used by ${k[other as KeyId].name}` : null);
      }
    }
  }
});
test('F1.11 voice input is a shortcut found by "voice", ⌥Space on a Mac and Ctrl+Alt+Space elsewhere by default', () => {
  const mac = keybindings(true).keyVoice;
  const other = keybindings(false).keyVoice;
  assert.equal(mac.name, 'Voice input');
  assert.match(`${mac.name} ${mac.keywords}`.toLowerCase(), /voice/);
  assert.deepEqual(mac.presets, ['alt+Space', 'ctrl+alt+Space']);
  assert.deepEqual(other.presets, ['ctrl+alt+Space', 'ctrl+shift+Period']);
  assert.equal(defaults(true).keyVoice, 'alt+Space');
  assert.equal(defaults(false).keyVoice, 'ctrl+alt+Space');
});
test('F1.11 the voice defaults survive a reload, and a user can go back to them after rebinding', () => {
  for (const mac of [true, false]) {
    const d = defaults(mac);
    // Saved settings with no voice key yet (an older app) get the default.
    assert.equal(cleanSettings({}, mac).keyVoice, d.keyVoice);
    // Rebound elsewhere, then picked again from the presets: kept, not swapped for another preset.
    for (const combo of keybindings(mac).keyVoice.presets) {
      assert.equal(comboProblem(combo, 'keyVoice', { ...d, keyVoice: 'ctrl+shift+Digit9' }, mac), null, combo);
      assert.equal(cleanSettings({ keyVoice: combo }, mac).keyVoice, combo);
    }
  }
});
test('Alt+Space is free only for push-to-talk shapes: a lone Alt or Ctrl+Alt, not Ctrl+Space', () => {
  const saved = defaults(false);
  assert.equal(comboProblem('ctrl+Space', 'keyVoice', saved, false), 'Add Shift with Ctrl or Alt');
  assert.equal(comboProblem('Space', 'keyVoice', saved, false), 'Add Shift with Ctrl or Alt');
  assert.equal(comboProblem('alt+KeyB', 'keyVoice', saved, false), 'Add Shift with Ctrl or Alt');
  assert.equal(comboProblem('ctrl+alt+Space', 'keyPalette', saved, false), 'Already used by Voice input');
});
