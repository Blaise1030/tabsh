// The built app (`npm run build` writes src/app-assets/) is embedded in the daemon, so what the
// build emits has a ceiling (F4.3): @pierre/diffs left alone would add 404 files and
// 12 MB. The ceiling leaves room to grow.
// Files raised from 100 to 110 with the Factory page (#472, the developer's call): main's
// build was 100 files, and removing the board's Factory mode changed the import graph so
// Rollup re-split shared kit modules (hugeicons, popup, input, field context) into more
// chunks: 103 files, the same bytes (3.9 MB of the 4 MiB below).
// Raised to 135 files and 7 MiB with clackety's typing sounds (the developer's call): each of
// its 23 switches is its own lazy chunk, about 2.3 MB in all, none of it on the first load.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const MAX_FILES = 135;
const MAX_BYTES = 7 * 1024 * 1024;

const dir = fileURLToPath(new URL('../../../../src/app-assets', import.meta.url));
// The build is not committed: CI runs `npm run build` before this test.
const skip = !existsSync(dir) && 'src/app-assets/ is not built: run `npm run build` first';

test('the embedded build stays within its size ceiling', { skip }, () => {
  const files = readdirSync(dir);
  const bytes = files.reduce((sum, f) => sum + statSync(`${dir}/${f}`).size, 0);
  assert.ok(files.length > 20, `${files.length} files: is this the built app?`);
  assert.ok(files.length <= MAX_FILES, `${files.length} files, over ${MAX_FILES}`);
  assert.ok(
    bytes <= MAX_BYTES,
    `${(bytes / 1048576).toFixed(1)} MB, over ${MAX_BYTES / 1048576} MB (a development build from \`npm run build:dev\` is larger: this is for \`npm run build\`)`,
  );
});
