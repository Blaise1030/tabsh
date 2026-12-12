// Images in the Factory's New request, slice 1 (#480): Attach images → Create → the issue holds
// one line per image, linked by the commit that stored them on `tabsh-factory-attachments`.
// One clone, `acme/app`, its `tabsh factory` loop and the daemon share one stateful fake `gh`
// (TABSH_GH, FAKE_GH_STATE), as in factory-sidebar.spec.ts.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
const BRANCH = 'refs/heads/tabsh-factory-attachments';
const L = (role: string) => `tabsh:factory:${role}`;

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

type GitObjects = {
  blobs: Record<string, { size: number }>;
  trees: Record<string, { base_tree: string | null; tree: { path: string; mode: string; type: string; sha: string }[] }>;
  commits: Record<string, { message: string; tree: string; parents: string[] }>;
  refs: Record<string, string>;
};

test('New request attaches images: picked, removed, committed on their own branch and linked from the issue', async ({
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
  const daemon = await startDaemon({ env: base });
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
      git: GitObjects;
    };
  // The daemon's own writes: the Git Data calls and `issue create`, in order (the loop only reads issues).
  const writes = () =>
    (JSON.parse(admin('calls')) as string[][]).filter(
      (c) => (c[0] === 'api' && c.some((a) => a.includes('/git/'))) || (c[0] === 'issue' && c[1] === 'create'),
    );
  const said = (c: string[]) =>
    c[0] === 'issue' ? 'issue create' : `${c.includes('-X') ? c[c.indexOf('-X') + 1] : 'GET'} ${c.find((a) => a.startsWith('repos/'))}`;
  let loop: ChildProcess | null = null;

  try {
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
    const pick = async (...files: { name: string; mimeType: string; buffer: Buffer }[]) => {
      const chooser = page.waitForEvent('filechooser');
      await attach.click();
      const c = await chooser;
      await c.setFiles(files);
      return c;
    };

    // F1.1: the picker offers the four types only; each pick is an attachment, in the order added.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    const chooser = await pick(png('one.png'), png('two.png'));
    expect(await chooser.element().getAttribute('accept')).toBe('image/png,image/jpeg,image/gif,image/webp');
    await expect(removes).toHaveCount(2);
    // A second pick adds to the first.
    await pick({ name: 'three.jpg', mimeType: 'image/jpeg', buffer: JPEG });
    await expect(removes).toHaveCount(3);
    expect(await removes.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual([
      'Remove one.png',
      'Remove two.png',
      'Remove three.jpg',
    ]);
    await expect(dialog.getByText('one.png', { exact: true })).toBeVisible();
    await expect(thumbs).toHaveCount(3);
    const urls = await thumbs.evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
    for (const u of urls) expect(u).toMatch(/^blob:/);
    // Under the description.
    const description = page.locator('#factory-request-body');
    expect((await thumbs.first().boundingBox())!.y).toBeGreaterThan((await description.boundingBox())!.y);

    // F1.4: Remove takes it away and lets go of its thumbnail URL.
    await dialog.getByRole('button', { name: 'Remove two.png' }).click();
    await expect(removes).toHaveCount(2);
    await expect(thumbs).toHaveCount(2);
    expect(await removes.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual([
      'Remove one.png',
      'Remove three.jpg',
    ]);
    const revoked = () => page.evaluate(() => (window as unknown as { revoked: string[] }).revoked);
    await expect.poll(revoked).toContain(urls[1]);
    // Only its own: the others still show.
    expect(await revoked()).not.toContain(urls[0]);
    expect(await revoked()).not.toContain(urls[2]);

    // F1.6: Cancel, and the next open has none.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(thumbs).toHaveCount(0);

    // F2.4: a failing images call files no issue; gh's words show and the text and images stay.
    const TITLE = 'Images please';
    const BODY = 'See the mockups.';
    await pick(png('first shot.png'), png('../../.github/workflows/x.yml'));
    await page.locator('#factory-request-title').fill(TITLE);
    await description.fill(BODY);
    admin('fail-api', '1');
    const create = page.locator('#factory-request-create');
    await create.click();
    const failure = dialog.locator('.factory-request-failure');
    await expect(failure).toHaveText('gh: simulated api failure (HTTP 502)');
    await expect(page.locator('#factory-request-title')).toHaveValue(TITLE);
    await expect(description).toHaveValue(BODY);
    await expect(thumbs).toHaveCount(2);
    expect(writes().map(said)).toEqual([
      `GET repos/${REPO}/git/ref/heads/tabsh-factory-attachments`,
      `POST repos/${REPO}/git/blobs`,
    ]);

    // F2.5: the images are committed, then `issue create` fails: gh's words, everything kept.
    admin('fail-create', '1');
    const before = writes().length;
    await create.click();
    await expect(failure).toHaveText('HTTP 403: Resource not accessible by integration');
    await expect(page.locator('#factory-request-title')).toHaveValue(TITLE);
    await expect(description).toHaveValue(BODY);
    await expect(thumbs).toHaveCount(2);
    const first = writes().slice(before);
    expect(first.map(said)).toEqual([
      `GET repos/${REPO}/git/ref/heads/tabsh-factory-attachments`,
      `POST repos/${REPO}/git/blobs`,
      `POST repos/${REPO}/git/blobs`,
      `POST repos/${REPO}/git/trees`,
      `POST repos/${REPO}/git/commits`,
      `POST repos/${REPO}/git/refs`,
      'issue create',
    ]);
    // F3.4: every JSON body went on stdin.
    for (const c of first.filter((c) => c[0] === 'api' && c.includes('POST'))) {
      expect(c.slice(-2)).toEqual(['--input', '-']);
      expect(c.join(' ')).not.toContain('{');
    }
    let g = dump().git;
    const c1 = g.refs[BRANCH];
    expect(Object.keys(g.refs)).toEqual([BRANCH]);
    expect(g.commits[c1].parents).toEqual([]);
    expect(g.commits[c1].message).toMatch(/\[skip ci\]$/);
    const paths1 = g.trees[g.commits[c1].tree].tree.map((e) => e.path);
    expect(paths1).toHaveLength(2);
    const [, stamp] = paths1[0].match(/^requests\/(\d{4}-\d{2}-\d{2}-\d{6})\/1-first_shot\.png$/)!;
    // The daemon's clock in UTC: within a minute of now.
    const [, y, mo, dd, hh, mi, ss] = stamp.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})$/)!.map(Number);
    expect(Math.abs(Date.UTC(y, mo - 1, dd, hh, mi, ss) - Date.now())).toBeLessThan(60_000);
    expect(paths1[1]).toBe(`requests/${stamp}/2-x.png`);

    // F2.2: Create again: a new commit on the first, the ref moved without force, then the issue.
    await page.waitForTimeout(1_100); // a retry a second later: a new folder (F2.5)
    const again = writes().length;
    const issuesBefore = Object.keys(dump().issues);
    // While it is sent, no image can be added that would then be dropped unsent.
    admin('slow-api', '2');
    await create.click();
    await expect(attach).toBeDisabled();
    await expect(dialog).toBeHidden();
    const second = writes().slice(again);
    expect(second.map(said)).toEqual([
      `GET repos/${REPO}/git/ref/heads/tabsh-factory-attachments`,
      `GET repos/${REPO}/git/commits/${c1}`,
      `POST repos/${REPO}/git/blobs`,
      `POST repos/${REPO}/git/blobs`,
      `POST repos/${REPO}/git/trees`,
      `POST repos/${REPO}/git/commits`,
      `PATCH repos/${REPO}/git/refs/heads/tabsh-factory-attachments`,
      'issue create',
    ]);
    g = dump().git;
    const c2 = g.refs[BRANCH];
    expect(c2).not.toBe(c1);
    expect(g.commits[c2].parents).toEqual([c1]);
    const t2 = g.trees[g.commits[c2].tree];
    expect(t2.base_tree).toBe(g.commits[c1].tree);
    const paths2 = t2.tree.map((e) => e.path);
    const [, stamp2] = paths2[0].match(/^requests\/(\d{4}-\d{2}-\d{2}-\d{6})\/1-first_shot\.png$/)!;
    expect(stamp2).not.toBe(stamp);
    const issueBody = (second.at(-1) as string[]).find((a) => a.startsWith('--body='))!.slice('--body='.length);
    expect(issueBody).toBe(
      `${BODY}\n\n` +
        `![first_shot.png](https://github.com/${REPO}/blob/${c2}/requests/${stamp2}/1-first_shot.png?raw=true)\n` +
        `![x.png](https://github.com/${REPO}/blob/${c2}/requests/${stamp2}/2-x.png?raw=true)`,
    );
    const n = Object.keys(dump().issues).find((k) => !issuesBefore.includes(k))!;
    expect(dump().issues[n].body).toBe(issueBody);
    // F1.6: filed, the next open has no attachments.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(thumbs).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    // F3.3: 9 MB of images (over axum's 2 MB default) is taken; a body over 14 MB is refused unread.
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
    const written = writes().length;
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
    expect(writes()).toHaveLength(written);

    // F3.6: the spec card the loop starts for the issue gets no image name in its prompt.
    await expect.poll(() => dump().issues[n].labels, { timeout: 90_000 }).toContain(L('spec'));
    const promptFile = path.join(prompts, `${n}.txt`);
    await expect.poll(() => existsSync(promptFile), { timeout: 60_000 }).toBe(true);
    const prompt = readFileSync(promptFile, 'utf8');
    expect(prompt).toContain(`#${n}`);
    for (const secret of ['first_shot', 'x.png', 'requests/', 'tabsh-factory-attachments', c2]) {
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
