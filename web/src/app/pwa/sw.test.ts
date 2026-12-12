// The service worker itself (web/public/app/sw.js), run in a sandbox with a fake cache and
// network, so the test drives the real file: what a navigation stores, and what comes back offline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const SOURCE = readFileSync(new URL('../../../public/app/sw.js', import.meta.url), 'utf8');
const ORIGIN = 'http://127.0.0.1:7681';

interface Res {
  page: string;
  ok: boolean;
  clone(): Res;
}
type Handler = (event: { request: unknown; respondWith(p: Promise<unknown>): void }) => void;

function worker() {
  const listeners: Record<string, Handler> = {};
  const stored = new Map<string, unknown>();
  // As the Cache API keys: the whole URL, query included (a string resolves against the worker's origin).
  const key = (k: string | { url: string }) => new URL(typeof k === 'string' ? k : k.url, ORIGIN).href;
  const cache = {
    put: async (k: string | { url: string }, v: unknown) => void stored.set(key(k), v),
    match: async (k: string | { url: string }) => stored.get(key(k)),
    addAll: async (list: string[]) => {
      for (const k of list) stored.set(k, { page: `precached ${k}` });
    },
  };
  let online = true;
  // Paths the daemon refuses (a 401 for a path that isn't a page or an asset).
  const refused = new Set<string>();
  const sandbox = {
    self: {
      addEventListener: (t: string, f: Handler) => {
        listeners[t] = f;
      },
      location: { origin: ORIGIN },
    },
    caches: { open: async () => cache, match: cache.match, keys: async () => [], delete: async () => true },
    fetch: async (req: { url: string }): Promise<Res> => {
      if (!online) throw new TypeError('offline');
      const page = new URL(req.url).pathname;
      const res: Res = { page, ok: !refused.has(page), clone: () => res };
      return res;
    },
    URL,
    Promise,
  };
  vm.runInNewContext(SOURCE, sandbox);
  const navigate = async (path: string) => {
    let answer: Promise<unknown> | undefined;
    listeners.fetch({
      request: { method: 'GET', mode: 'navigate', url: ORIGIN + path },
      respondWith: (p) => {
        answer = p;
      },
    });
    const res = await answer;
    await new Promise((r) => setTimeout(r, 0)); // the copy is stored after the answer
    return res as Res | undefined;
  };
  const offline = () => {
    online = false;
  };
  const refuse = (path: string) => void refused.add(path);
  return { navigate, stored, offline, refuse };
}

test("F14.1: each page's shell is stored under its own path, so one never replaces the other", async () => {
  const sw = worker();
  await sw.navigate('/app/?tab=x');
  await sw.navigate('/app/factory/');
  assert.equal((sw.stored.get(`${ORIGIN}/app/`) as Res).page, '/app/');
  assert.equal((sw.stored.get(`${ORIGIN}/app/factory/`) as Res).page, '/app/factory/');
});

test('F14.1: offline, each page comes back as its own shell', async () => {
  const sw = worker();
  await sw.navigate('/app/');
  await sw.navigate('/app/factory/');
  sw.offline();
  assert.equal((await sw.navigate('/app/factory/?tab=y'))?.page, '/app/factory/');
  assert.equal((await sw.navigate('/app/'))?.page, '/app/');
});

test('F14.1: only the two pages are stored as shells, and a refused answer never replaces one', async () => {
  const sw = worker();
  await sw.navigate('/app/');
  await sw.navigate('/app/factory/');
  const before = new Set(sw.stored.keys());
  sw.refuse('/app/nope');
  sw.refuse('/app/factory/');
  await sw.navigate('/app/nope');
  await sw.navigate('/app/sw.js');
  await sw.navigate('/app/factory/');
  assert.deepEqual(new Set(sw.stored.keys()), before);
  assert.equal((sw.stored.get(`${ORIGIN}/app/factory/`) as Res).page, '/app/factory/');
  assert.equal((sw.stored.get(`${ORIGIN}/app/factory/`) as Res).ok, true);
  sw.offline();
  assert.equal((await sw.navigate('/app/nope'))?.page, '/app/');
});
