// tabsh service worker: makes /app/ installable and repeat loads fast.
// Each page (the board at /app/, the Factory at /app/factory/) keeps its own
// shell, stored under its own path.
// It never caches the daemon API, sockets, or anything carrying the token:
// those always go straight to the network.
const CACHE = 'tabsh-app-v2';
const SHELL = [
  '/app/',
  '/app/factory/',
  '/app/manifest.webmanifest',
  '/app/icon-192.png',
  '/app/icon-512.png',
  '/app/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Live daemon traffic: never intercept or cache.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/ws' ||
    url.pathname.startsWith('/sounds/')
  ) {
    return;
  }
  // A page itself: fresh when the daemon is up, its own cached shell when not.
  if (request.mode === 'navigate' || url.pathname === '/app/' || url.pathname === '/app/factory/') {
    const shell = url.pathname;
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(shell, copy));
          return res;
        })
        .catch(() => caches.match(shell).then((hit) => hit || caches.match('/app/'))),
    );
    return;
  }
  // Hashed bundles and PWA icons: immutable, serve from cache first.
  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/app/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
            return res;
          }),
      ),
    );
  }
});
