import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// The welcome tour styles through Tailwind classes in its view; the
// stylesheets hold none of its rules (its layout is checked in
// e2e/welcome.spec.ts, by what the page draws).
const app = readFileSync(new URL('../../styles/app.css', import.meta.url), 'utf8');

test('app.css holds no welcome rules', () => {
  assert.doesNotMatch(app, /\.welcome-|#welcome/);
});
