// JURASSIA AR - High-Performance Service Worker v4 (Fast Load & Offline Caching)
const CACHE_NAME = 'jurassia-ar-v4';

// 1. Critical App Shell only (Instantly pre-cached <50ms without choking bandwidth)
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './dino-loading.png',
  './cute_plesio.glb'
];

// Heavy assets to cache progressively in the background when idle
const BACKGROUND_ASSETS = [
  './jurassia_optimized_models/trex.glb',
  './jurassia_optimized_models/triceratops.glb',
  './jurassia_optimized_models/apatosaurus.glb',
  './jurassia_optimized_models/mosasaurus.glb',
  './jurassia_optimized_models/thalassomedon.glb',
  './jurassia_optimized_models/archaeopteryx.glb',
  './sounds/trex.mp3',
  './sounds/triceratops.mp3',
  './sounds/apatosaurus.mp3',
  './sounds/mosasaurus.mp3',
  './sounds/thalassomedon.mp3',
  './sounds/archaeopteryx.mp3',
  './sounds/piko-trex.mp3',
  './sounds/piko-mosasaurus.mp3',
  './sounds/piko-archaeopteryx.mp3',
  './sounds/riri-triceratops.mp3',
  './sounds/riri-apatosaurus.mp3',
  './sounds/riri-thalassomedon.mp3',
  './sounds/yayy.mp3',
  './sounds/bgm.mp3'
];

// Install: Cache ONLY critical shell assets (Fast & Instant!)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Jurassia SW] Fast install: caching lightweight app shell...');
      return cache.addAll(SHELL_ASSETS).catch((err) => {
        console.warn('[Jurassia SW] Shell caching warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old bloated caches immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Jurassia SW] Cleaning old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Cache-First with Runtime Caching (Instant response for cached, dynamically caches new assets)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return instantly from local cache!
        return cachedResponse;
      }

      // Fetch from network and save to cache for next time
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

// Progressive Background Pre-caching on Idle (Triggered after first dino renders)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'START_IDLE_PRECACHE') {
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[Jurassia SW] Starting lazy background pre-caching for remaining dinos...');
      for (const url of BACKGROUND_ASSETS) {
        try {
          const match = await cache.match(url);
          if (!match) {
            // Fetch one by one with gentle delay so user never experiences lag
            await new Promise((r) => setTimeout(r, 600));
            const resp = await fetch(url);
            if (resp && resp.status === 200) {
              await cache.put(url, resp);
              console.log('[Jurassia SW] Background cached:', url);
            }
          }
        } catch (e) {
          // ignore background fetch glitches
        }
      }
    });
  }
});
