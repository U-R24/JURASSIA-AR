// JURASSIA AR & Book - High-Performance Service Worker v40 (Instant Updates + 100% Offline Book & AR)
const CACHE_NAME = 'jurassia-ar-v40';

const BOOK_PAGES = Array.from({ length: 18 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `./book/pages/page-${num}.jpg`;
});

const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './book/',
  './book/index.html',
  './jurassia_optimized_models/trex.glb',
  'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js',
  ...BOOK_PAGES
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        SHELL_ASSETS.map((url) => cache.add(url).catch((err) => {
          console.warn('[Jurassia SW] Precache skip:', url, err);
        }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (!req.url.startsWith('http')) return;
  if (req.headers.has('range')) return;

  // 1. HTML navigations: Network-First per URL, offline fallback to cached page
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(
      fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(req, { ignoreSearch: true });
          if (cached) return cached;
          if (req.url.includes('/book')) {
            return (await caches.match('./book/index.html')) || (await caches.match('./book/'));
          }
          return (await caches.match('./index.html')) || (await caches.match('./'));
        })
    );
    return;
  }

  // 2. Book pages, 3D GLB Models, Audio & Libraries: Cache-First for instant & offline playback
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(req).then((networkResponse) => {
        if (!networkResponse || (networkResponse.status !== 200 && networkResponse.type !== 'opaque')) {
          return networkResponse;
        }
        const clone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return networkResponse;
      });
    })
  );
});
