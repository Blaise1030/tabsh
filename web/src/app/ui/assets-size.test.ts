// The built app is committed to src/app-assets/ and embedded in the daemon, so what the
// build emits has a ceiling (F4.3): @pierre/diffs left alone would add 404 files and
// 12 MB. The ceiling leaves room to grow.
// Files raised from 100 to 110 with the Factory page (#472, the developer's call): main's
// build was 100 files, and removing the board's Factory mode changed the import graph so
// Rollup re-split shared kit modules (hugeicons, popup, input, field context) into more
// chunks: 103 files, the same bytes (3.9 MB of the 4 MiB below).
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const MAX_FILES = 110;
const MAX_BYTES = 4 * 1024 * 1024;

test('the committed build stays within its size ceiling', () => {
  const dir = fileURLToPath(new URL('../../../../src/app-assets', import.meta.url));
  const files = readdirSync(dir);
  const bytes = files.reduce((sum, f) => sum + statSync(`${dir}/${f}`).size, 0);
  assert.ok(files.length > 20, `${files.length} files: is this the built app?`);
  assert.ok(files.length <= MAX_FILES, `${files.length} files, over ${MAX_FILES}`);
  assert.ok(
    bytes <= MAX_BYTES,
    `${(bytes / 1048576).toFixed(1)} MB, over ${MAX_BYTES / 1048576} MB (a development build from \`npm run build:dev\` is larger: this is for the committed \`npm run build\`)`,
  );
});
