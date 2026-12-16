// Images in the Factory's New request, slice 1 (#480): Attach images → Create → one
// `gh issue create --body-file=./body.md --attach=./<k>-<name> …`, run in a staging folder beside
// the database, and the issue holds one uploaded image line per image.
// One clone, `acme/app`, its `tabsh factory` loop and the daemon share one stateful fake `gh`
// (TABSH_GH, FAKE_GH_STATE), as in factory-sidebar.spec.ts.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDaemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const REPO = 'acme/app';
const L = (role: string) => `tabsh:factory:${role}`;
const ASSET = /^https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}$/;

// A 1×1 PNG and a 1×1 JPEG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);
const png = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG });
const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' }).trim();

// A bare `origin` named `acme/app`, a clone of it, and a HOME with the skills.
function world(root: string) {
  const bare = path.join(root, `remotes/${REPO}.git`);
  mkdirSync(path.dirname(bare), { recursive: true });
  git(root, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = path.join(root, 'seed');
  git(root, 'clone', '-q', bare, seed);
  git(seed, 'checkout', '-q', '-b', 'main');
  writeFileSync(path.join(seed, 'README.md'), 'hello\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'init');
  git(seed, 'push', '-q', 'origin', 'main');
  const clone = path.join(root, 'clone');
  git(root, 'clone', '-q', bare, clone);
  const home = path.join(root, 'home');
  for (const skill of ['shipit', 'buildit']) mkdirSync(path.join(home, '.claude/skills', skill), { recursive: true });
  return { clone, home, state: path.join(root, 'gh-state.json') };
}

type Create = { argv: string[]; cwd: string; files: Record<string, { size: number; sha256: string }> };

test('New request attaches images: picked, removed, uploaded by gh issue create --attach from a staging folder', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-images-')));
  const prompts = path.join(root, 'prompts');
  mkdirSync(prompts);
  const w = world(root);
  const base = {
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_PROMPT_DIR: prompts,
    FAKE_GH_STATE: w.state,
    FAKE_GH_REPO: REPO,
  };
  // F3.4: a staging folder a crash left behind (named as the daemon names them) is cleared
  // when the daemon starts.
  const stateDir = mkdtempSync(path.join(tmpdir(), 'tabsh-e2e-'));
  const leftover = path.join(stateDir, 'request-images', 'deadbeefdeadbeefdeadbeefdeadbeef');
  mkdirSync(leftover, { recursive: true });
  writeFileSync(path.join(leftover, '1-a.png'), PNG);
  const daemon = await startDaemon({ env: base, dir: stateDir });
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const env: Record<string, string | undefined> = {
    ...process.env,
    ...base,
    HOME: w.home,
    TABSH_URL: daemon.baseUrl,
    TABSH_DB: path.join(daemon.dir, 'state.db'),
  };
  delete env.TABSH_SESSION_ID;
  const admin = (...args: string[]) => execFileSync(FAKE_GH, ['__admin__', ...args], { env, encoding: 'utf8' });
  const dump = () =>
    JSON.parse(admin('dump')) as {
      issues: Record<string, { title: string; body: string; labels: string[] }>;
      creates?: Create[];
    };
  // Every `issue create` the daemon ran, in order (the loop only reads issues).
  const creates = () => (JSON.parse(admin('calls')) as string[][]).filter((c) => c[0] === 'issue' && c[1] === 'create');
  // The ones with a body file, with the folder each ran in and the files it attached.
  const staged = () => dump().creates ?? [];
  // The staging folders' parent, beside the database.
  const stagingParent = path.join(realpathSync(daemon.dir), 'request-images');
  let loop: ChildProcess | null = null;

  try {
    // Cleared once the daemon listens.
    await expect.poll(() => existsSync(leftover)).toBe(false);
    // Each thumbnail URL the page lets go of.
    await page.addInitScript(() => {
      const revoked: string[] = [];
      (window as unknown as { revoked: string[] }).revoked = revoked;
      const real = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url: string) => {
        revoked.push(url);
        real(url);
      };
    });
    await setOnboarded(page, daemon, true);
    await page.setViewportSize({ width: 1280, height: 900 });
    await openApp(page, daemon);
    execFileSync(BIN, ['factory', 'labels'], { cwd: w.clone, env });
    loop = spawn(BIN, ['factory'], { cwd: w.clone, env, stdio: ['ignore', 'pipe', 'pipe'] });
    loop.stdout?.resume();
    loop.stderr?.resume();
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(page.locator('#factory')).toBeVisible();
    const newRequest = page.locator('#factory-new-request');
    await expect(newRequest).toBeEnabled({ timeout: 60_000 });

    const dialog = page.locator('#factory-request');
    const attach = dialog.getByRole('button', { name: 'Attach images' });
    const thumbs = dialog.locator('img');
    const removes = dialog.getByRole('button', { name: /^Remove / });
    const titleField = page.locator('#factory-request-title');
    const description = page.locator('#factory-request-body');
    const create = page.locator('#factory-request-create');
    const failure = dialog.getByRole('alert');
    const note = page.locator('#factory-sidebar').getByRole('status');
    const pick = async (...files: { name: string; mimeType: string; buffer: Buffer }[]) => {
      const chooser = page.waitForEvent('filechooser');
      await attach.click();
      const c = await chooser;
      await c.setFiles(files);
      return c;
    };
    const labels = async () => removes.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));

    // 1. F1.1: the picker offers the four types only; each pick is an attachment, in the order added.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    const chooser = await pick(png('one.png'), png('two.png'));
    expect(await chooser.element().getAttribute('accept')).toBe('image/png,image/jpeg,image/gif,image/webp');
    await expect(removes).toHaveCount(2);
    // A second pick adds to the first.
    await pick({ name: 'three.jpg', mimeType: 'image/jpeg', buffer: JPEG });
    await expect(removes).toHaveCount(3);
    expect(await labels()).toEqual(['Remove one.png', 'Remove two.png', 'Remove three.jpg']);
    await expect(dialog.getByText('one.png', { exact: true })).toBeVisible();
    await expect(thumbs).toHaveCount(3);
    const urls = await thumbs.evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
    for (const u of urls) expect(u).toMatch(/^blob:/);
    // Under the description.
    expect((await thumbs.first().boundingBox())!.y).toBeGreaterThan((await description.boundingBox())!.y);

    // F1.4: Remove takes it away and lets go of its thumbnail URL, and only its own.
    await dialog.getByRole('button', { name: 'Remove two.png' }).click();
    await expect(removes).toHaveCount(2);
    await expect(thumbs).toHaveCount(2);
    expect(await labels()).toEqual(['Remove one.png', 'Remove three.jpg']);
    const revoked = () => page.evaluate(() => (window as unknown as { revoked: string[] }).revoked);
    await expect.poll(revoked).toContain(urls[1]);
    expect(await revoked()).not.toContain(urls[0]);
    expect(await revoked()).not.toContain(urls[2]);

    // F1.6: Cancel, and the next open has none.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(thumbs).toHaveCount(0);

    // 2. F2.4, F1.6: gh fails with no URL: its words show, and the text and both images stay.
    const TITLE = 'Images please';
    const BODY = 'See the mockups.';
    await pick(png('first shot.png'), png('../../.github/workflows/x.yml'));
    await titleField.fill(TITLE);
    await description.fill(BODY);
    admin('fail-create', '1');
    await create.click();
    await expect(failure).toHaveText('HTTP 403: Resource not accessible by integration');
    await expect(titleField).toHaveValue(TITLE);
    await expect(description).toHaveValue(BODY);
    await expect(thumbs).toHaveCount(2);
    expect(creates()).toHaveLength(1);
    // F2.1: the failed call's staging folder is gone too.
    expect(readdirSync(stagingParent)).toEqual([]);

    // 3. F2.1, F2.2: Create again: one `issue create`, run in a staging folder beside the database,
    // with the body file and one attachment per image, in order.
    const issuesBefore = Object.keys(dump().issues);
    // While it is sent, no image can be added that would then be dropped unsent.
    admin('slow-create', '2');
    await create.click();
    await expect(attach).toBeDisabled();
    await expect(dialog).toBeHidden();
    await expect(note).toHaveText(/^Requested #(\d+) in acme\/app: the factory starts it on its next poll$/);
    const all = creates();
    expect(all).toHaveLength(2);
    expect(all[1]).toEqual([
      'issue',
      'create',
      '-R',
      REPO,
      `--title=${TITLE}`,
      '--body-file=./body.md',
      '--attach=./1-first_shot.png',
      '--attach=./2-x.png',
      '--label',
      L('request'),
    ]);
    // The `fail-create` call was refused before it read anything, so this is the one entry.
    expect(staged()).toHaveLength(1);
    const [s3] = staged();
    // Beside the database, under a random name; not the shared temporary folder itself.
    expect(path.dirname(s3.cwd)).toBe(stagingParent);
    expect(path.basename(s3.cwd)).toMatch(/^[0-9a-f]{32}$/);
    expect(s3.files).toEqual({
      './1-first_shot.png': { size: PNG.length, sha256: sha256(PNG) },
      './2-x.png': { size: PNG.length, sha256: sha256(PNG) },
    });
    // The issue's body: the description, a blank line, then each image as gh uploaded it, in order.
    const n = Object.keys(dump().issues).find((k) => !issuesBefore.includes(k))!;
    const lines = dump().issues[n].body.split('\n');
    expect(lines.slice(0, 2)).toEqual([BODY, '']);
    expect(lines).toHaveLength(4);
    const [img1, img2] = lines.slice(2).map((l) => l.match(/^!\[([^\]]*)\]\((.*)\)$/)!);
    expect([img1[1], img2[1]]).toEqual(['first_shot.png', 'x.png']);
    expect(img1[2]).toMatch(ASSET);
    expect(img2[2]).toMatch(ASSET);
    expect(img1[2]).not.toBe(img2[2]);
    // No staging folder is left.
    expect(readdirSync(stagingParent)).toEqual([]);
    // F1.6: filed, the next open has no attachments.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(thumbs).toHaveCount(0);

    // 4. F2.5: gh filed the issue and printed its URL, but some uploads failed: it counts as created,
    // the dialog closes, and the sidebar says to check the issue. One `issue create`, no retry.
    admin('partial-attach', '1');
    await pick(png('a.png'), png('b.png'));
    await titleField.fill('Partly uploaded');
    await description.fill('Two images');
    await create.click();
    await expect(dialog).toBeHidden();
    await expect(note).toHaveText(
      /^Requested #(\d+) in acme\/app\. Some images may not have uploaded: check the issue\.$/,
    );
    expect(creates()).toHaveLength(3);
    expect(readdirSync(stagingParent)).toEqual([]);
    // F1.6: filed, if partly: the next open is empty, so Create can't file it again.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(thumbs).toHaveCount(0);
    await expect(titleField).toHaveValue('');
    await expect(description).toHaveValue('');

    // 5. F2.6: a gh older than 2.99.0 refuses --attach: the dialog names the version, and keeps
    // the text and the image. Without images, the same request is filed as today.
    admin('old-gh', '1');
    await pick(png('old.png'));
    await titleField.fill('Old gh');
    await description.fill('Please');
    await create.click();
    await expect(failure).toHaveText('Attaching images needs gh 2.99.0 or later.');
    await expect(titleField).toHaveValue('Old gh');
    await expect(description).toHaveValue('Please');
    await expect(thumbs).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Remove old.png' }).click();
    await expect(thumbs).toHaveCount(0);
    await create.click();
    await expect(dialog).toBeHidden();
    expect(creates().at(-1)).toEqual([
      'issue',
      'create',
      '-R',
      REPO,
      '--title=Old gh',
      '--body=Please',
      '--label',
      L('request'),
    ]);
    expect(creates()).toHaveLength(5);

    // 6. F3.3: 9 MB of images (over axum's 2 MB default) is taken; a body over 14 MB is refused
    // unread, with no `gh` call.
    const ok = { ...auth, Origin: daemon.baseUrl, 'Content-Type': 'application/json' };
    const big = (mb: number) =>
      Buffer.concat([PNG.subarray(0, 8), Buffer.alloc(Math.floor(mb * 1024 * 1024) - 8, 7)]).toString('base64');
    const nine = await page.request.post(`${daemon.baseUrl}/api/factory/request`, {
      headers: ok,
      data: {
        repo: REPO,
        title: 'Nine megabytes',
        body: 'Big ones',
        images: [
          { name: 'a.png', data: big(4.5) },
          { name: 'b.png', data: big(4.5) },
        ],
      },
    });
    expect(nine.status(), await nine.text()).toBe(201);
    expect(creates()).toHaveLength(6);
    const huge = await page.request.post(`${daemon.baseUrl}/api/factory/request`, {
      headers: ok,
      data: JSON.stringify({
        repo: REPO,
        title: 'Too big',
        body: 'x',
        images: [{ name: 'a.png', data: 'A'.repeat(14 * 1024 * 1024) }],
      }),
    });
    expect(huge.status()).toBe(413);
    expect(creates()).toHaveLength(6);

    // 7. F3.6: the spec card the loop starts for the issue gets no image name in its prompt.
    await expect.poll(() => dump().issues[n].labels, { timeout: 90_000 }).toContain(L('spec'));
    const promptFile = path.join(prompts, `${n}.txt`);
    await expect.poll(() => existsSync(promptFile), { timeout: 60_000 }).toBe(true);
    const prompt = readFileSync(promptFile, 'utf8');
    expect(prompt).toContain(`#${n}`);
    for (const secret of ['first_shot', 'x.png', 'user-attachments', 'body.md', 'request-images']) {
      expect(prompt).not.toContain(secret);
    }
  } finally {
    if (loop && loop.exitCode === null && loop.signalCode === null) {
      loop.kill('SIGTERM');
      await new Promise((r) => loop?.on('close', r));
    }
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});

// Slice 2 (#481): paste into the description, drop on the dialog, and the hints for left-out
// files and passed limits. No `gh` call is made: a snapshot put by hand offers New request.
test('New request takes pasted and dropped images, leaves out other files, and names a passed limit', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  const daemon = await startDaemon({});
  const auth = { Authorization: `Bearer ${daemon.token}` };
  try {
    await openApp(page, daemon);
    const put = await page.request.put(`${daemon.baseUrl}/api/factory/snapshot`, {
      headers: auth,
      data: { repo: REPO, polled_at: Date.now(), interval_secs: 60, features: [] },
    });
    expect(put.status()).toBe(204);
    await page.goto(`${daemon.baseUrl}/app/factory/`);
    await expect(page.locator('#factory')).toBeVisible();
    await page.locator('#factory-new-request').click();
    const dialog = page.locator('#factory-request');
    await expect(dialog).toBeVisible();
    const description = page.locator('#factory-request-body');
    const removes = dialog.getByRole('button', { name: /^Remove / });
    const hint = dialog.getByRole('status');
    const create = page.locator('#factory-request-create');
    await page.locator('#factory-request-title').fill('Shots');
    await description.fill('See: ');
    await expect(create).toBeEnabled();

    type Spec = { name: string; type: string; size?: number };
    // A synthetic event carrying files: `paste` on the description or `drop` on the dialog.
    // Answers whether the page cancelled it (took the files instead of the browser).
    const send = (target: string, kind: 'paste' | 'drop', files: Spec[]) =>
      page.evaluate(
        ({ target, kind, files, png }) => {
          const dt = new DataTransfer();
          for (const f of files) {
            const bytes = new Uint8Array(f.size ?? png.length);
            bytes.set(png.slice(0, bytes.length));
            dt.items.add(new File([bytes], f.name, { type: f.type }));
          }
          const el = document.querySelector(target)!;
          if (kind === 'paste') {
            return !el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
          }
          el.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
          return !el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
        },
        { target, kind, files, png: [...PNG] },
      );
    const labels = async () => removes.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    const pngs = (n: number, size?: number) =>
      Array.from({ length: n }, (_, i) => ({ name: `s${i + 1}.png`, type: 'image/png', size }));

    // 1. F1.2: a real paste (the system clipboard, then the paste key) into the focused description.
    // An image is attached and the text is unchanged; text is typed.
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const pasteKey = async () => {
      await description.focus();
      await page.keyboard.press('End');
      await page.keyboard.press('ControlOrMeta+V');
    };
    await page.evaluate(async (png) => {
      const blob = new Blob([new Uint8Array(png)], { type: 'image/png' });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    }, [...PNG]);
    await pasteKey();
    await expect(removes).toHaveCount(1);
    await expect(description).toHaveValue('See: ');
    await page.evaluate(() => navigator.clipboard.writeText('pasted words'));
    await pasteKey();
    await expect(description).toHaveValue('See: pasted words');
    await expect(removes).toHaveCount(1);
    // F1.3: pasted anywhere in the dialog, the title too, an image is attached.
    const titleField = page.locator('#factory-request-title');
    await page.evaluate(async (png) => {
      const blob = new Blob([new Uint8Array(png)], { type: 'image/png' });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    }, [...PNG]);
    await titleField.focus();
    await page.keyboard.press('ControlOrMeta+V');
    await expect(removes).toHaveCount(2);
    await expect(titleField).toHaveValue('Shots');
    await dialog.getByRole('button', { name: /^Remove / }).last().click();
    await expect(removes).toHaveCount(1);
    // F1.2: text copied from a spreadsheet or document also carries a picture of it: the text is typed.
    await page.evaluate(async (png) => {
      const blob = new Blob([new Uint8Array(png)], { type: 'image/png' });
      const text = new Blob([' and a table'], { type: 'text/plain' });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob, 'text/plain': text })]);
    }, [...PNG]);
    await pasteKey();
    await expect(description).toHaveValue('See: pasted words and a table');
    await expect(removes).toHaveCount(1);
    // F1.3: a pasted file of another type is left out, with the hint.
    await description.focus();
    expect(await send('#factory-request-body', 'paste', [{ name: 'logo.svg', type: 'image/svg+xml' }])).toBe(true);
    await expect(hint).toHaveText('Only PNG, JPEG, GIF and WebP images can be attached.');
    await expect(removes).toHaveCount(1);
    await expect(description).toHaveValue('See: pasted words and a table');
    // The hint stays until the next paste or drop, not cleared by a Remove.
    await dialog.getByRole('button', { name: /^Remove / }).click();
    await expect(removes).toHaveCount(0);
    await expect(hint).toHaveText('Only PNG, JPEG, GIF and WebP images can be attached.');

    // 2. F1.3: a PNG, an SVG and a PDF dropped on the dialog: the PNG only, and the type hint.
    const dropped = await send('#factory-request', 'drop', [
      { name: 'drop.png', type: 'image/png' },
      { name: 'logo.svg', type: 'image/svg+xml' },
      { name: 'spec.pdf', type: 'application/pdf' },
    ]);
    // Cancelled, so taken by the dialog: the terminal behind it gets nothing (ui/drop.ts skips it).
    expect(dropped).toBe(true);
    expect(await labels()).toEqual(['Remove drop.png']);
    await expect(hint).toHaveText('Only PNG, JPEG, GIF and WebP images can be attached.');
    await expect(create).toBeEnabled();
    await dialog.getByRole('button', { name: 'Remove drop.png' }).click();
    await expect(removes).toHaveCount(0);

    // 3. F1.5: six images: at most 5, and Create disabled. Remove one: Create enabled.
    await send('#factory-request', 'drop', pngs(6));
    await expect(removes).toHaveCount(6);
    await expect(hint).toHaveText('at most 5 images');
    await expect(create).toBeDisabled();
    await dialog.getByRole('button', { name: 'Remove s6.png' }).click();
    await expect(hint).toBeHidden();
    await expect(create).toBeEnabled();
    for (let i = 1; i <= 5; i++) await dialog.getByRole('button', { name: `Remove s${i}.png` }).click();

    // 4. F1.5: one image over 5 MB, then three of 4 MB (12 MB in all).
    const MB = 1024 * 1024;
    await send('#factory-request', 'drop', [{ name: 'big.png', type: 'image/png', size: 6 * MB }]);
    await expect(hint).toHaveText('big.png is over 5 MB');
    await expect(create).toBeDisabled();
    await dialog.getByRole('button', { name: 'Remove big.png' }).click();
    await expect(hint).toBeHidden();
    await expect(create).toBeEnabled();
    await send('#factory-request', 'drop', pngs(3, 4 * MB));
    await expect(hint).toHaveText('the images are over 10 MB in total');
    await expect(create).toBeDisabled();
    await dialog.getByRole('button', { name: 'Remove s3.png' }).click();
    await expect(hint).toBeHidden();
    await expect(create).toBeEnabled();
  } finally {
    await daemon.cleanup();
  }
});
