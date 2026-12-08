// The diff view's language catalog (what `shiki/langs` is aliased to) and how a file name
// picks its language (F4.1): nine languages are coloured, any other file is one colour.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { langOf } from '../app/panel/lang.ts';
import { bundledLanguages } from './stubs/langs.js';

const NINE = ['css', 'go', 'javascript', 'json', 'python', 'rust', 'tsx', 'typescript', 'yaml'];

test('the catalog names exactly the nine languages, each loading its own grammar', async () => {
  assert.deepEqual(Object.keys(bundledLanguages).sort(), NINE);
  for (const name of NINE) {
    const mod = await bundledLanguages[name as keyof typeof bundledLanguages]();
    const grammars = mod.default as { name: string }[];
    assert.ok(
      grammars.some((g) => g.name === name),
      `${name} loads a different grammar`,
    );
  }
});

test('a file name picks its language, or plain text', () => {
  const want: [string, string][] = [
    ['a.ts', 'typescript'],
    ['src/App.tsx', 'tsx'],
    ['a.js', 'javascript'],
    ['x/y.json', 'json'],
    ['styles/app.css', 'css'],
    ['main.py', 'python'],
    ['main.go', 'go'],
    ['src/lib.rs', 'rust'],
    ['ci.yaml', 'yaml'],
    ['ci.yml', 'yaml'],
    // The extension decides, in any case, and only the last one.
    ['UPPER.TS', 'typescript'],
    ['a.test.ts', 'typescript'],
    ['a.ts.bak', 'text'],
    // Everything else is plain: other languages, no extension, a dotfile, a folder named like one.
    ['notes.txt', 'text'],
    ['README.md', 'text'],
    ['index.html', 'text'],
    ['Makefile', 'text'],
    ['.ts', 'text'],
    ['ts', 'text'],
    ['dir.ts/readme', 'text'],
    ['', 'text'],
  ];
  for (const [file, lang] of want) assert.equal(langOf(file), lang, file);
});

test('every language a file can pick is in the catalog, so it never asks for a grammar the build lacks', () => {
  for (const f of ['a.ts', 'a.tsx', 'a.js', 'a.json', 'a.css', 'a.py', 'a.go', 'a.rs', 'a.yaml', 'a.yml']) {
    assert.ok(Object.hasOwn(bundledLanguages, langOf(f)), f);
  }
});
