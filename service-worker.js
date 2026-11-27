// JURASSIA AR - High-Performance Service Worker v5 (Ultra-Fast Load & Offline Caching)
const CACHE_NAME = 'jurassia-ar-v5';

// 1. Critical App Shell only (Pre-cached <30ms without choking bandwidth)
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './dino-loading.png'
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

// Fetch: Pure Cache-First with Runtime Caching (0ms response if cached, saves on fetch)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // Fetch from network and store in cache for instant subsequent access
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse;
        }

        const responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });

        return networkResponse;
      }).catch(() => {
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
