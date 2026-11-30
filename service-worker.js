// JURASSIA AR - High-Performance Service Worker v11 (Ultra-Fast Load & Offline Caching)
const CACHE_NAME = 'jurassia-ar-v11';

// 1. Critical App Shell only (Pre-cached <30ms without choking bandwidth)
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Install: Cache ONLY lightweight shell assets (<100KB)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Jurassia SW] Instant install: caching app shell...');
      return cache.addAll(SHELL_ASSETS).catch((err) => {
        console.warn('[Jurassia SW] Shell warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Immediately purge all old versions from device memory
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Jurassia SW] Removing outdated cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Network-First for HTML documents (instant latest updates), Cache-First for 3D GLB & Media
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // 1. HTML documents: Fetch network first so updates are immediate, fallback to cache when offline
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => caches.match('./index.html') || caches.match(event.request))
    );
    return;
  }

  // 2. Heavy 3D Models & Audio & Images: Cache-first for instant 0ms responses
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }

        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });

        return networkResponse;
      });
    })
  );
});
