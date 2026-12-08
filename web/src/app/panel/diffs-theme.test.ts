// The diff view's colours are the library's CSS-variables theme, tied to the app's own colour
// variables (styles/tokens.css), so light and dark follow the app with no reload (F4.2).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DIFFS_VARIABLES } from './diffs-theme.ts';

const web = fileURLToPath(new URL('../../..', import.meta.url));
const tokens = readFileSync(`${web}/src/styles/tokens.css`, 'utf8');

// The custom properties the blocks of tokens.css for `selector` set, by name.
function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (let at = tokens.indexOf(`\n${selector} {`); at >= 0; at = tokens.indexOf(`\n${selector} {`, at + 1)) {
    const body = tokens.slice(at, tokens.indexOf('\n}', at));
    for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) out.set(m[1], m[2].trim());
  }
  assert.ok(out.size > 0, `no ${selector} block in tokens.css`);
  return out;
}

test('every token role the library asks for is mapped, and to nothing else', () => {
  // The roles are read from the library, so an upgrade that adds one fails here.
  const src = readFileSync(
    `${web}/node_modules/@pierre/diffs/dist/highlighter/themes/createCSSVariablesTheme.js`,
    'utf8',
  );
  const roles = new Set([...src.matchAll(/"(token-[a-z-]+)"/g)].map((m) => m[1]));
  assert.ok(roles.size >= 8, `found only ${[...roles].join(', ')}: the scan is not reading the library`);
  for (const role of roles) assert.ok(Object.hasOwn(DIFFS_VARIABLES, role), `${role} is not mapped`);
  for (const key of Object.keys(DIFFS_VARIABLES)) {
    assert.ok(roles.has(key) || key === 'foreground' || key === 'background', `${key} is not a variable of the theme`);
  }
});

test("each role is one of the app's colour variables, set for the light and the dark theme, with different values", () => {
  const light = declared(':root');
  const dark = declared('.dark');
  for (const [role, value] of Object.entries(DIFFS_VARIABLES)) {
    const m = /^var\((--[\w-]+)\)$/.exec(value);
    assert.ok(m, `${role}: ${value} is not a reference to an app variable`);
    const name = m[1];
    assert.ok(light.has(name), `${name} (${role}) is not set in :root`);
    assert.ok(dark.has(name), `${name} (${role}) is not set in .dark`);
    // The text colour and the background may be the app's own, set by the terminal theme too:
    // a syntax colour that is the same in both themes would be unreadable in one of them.
    if (role.startsWith('token-')) assert.notEqual(light.get(name), dark.get(name), `${name} is the same in both`);
  }
});

test('code in a changed file has more than one colour: the roles do not all share a variable', () => {
  const used = new Set(
    Object.entries(DIFFS_VARIABLES)
      .filter(([k]) => k.startsWith('token-'))
      .map(([, v]) => v),
  );
  assert.ok(used.size >= 5, `only ${used.size} different colours`);
});
