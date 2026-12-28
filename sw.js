/* Anvil & Ember: offline support.
   The page registers this file as sw.js?v=<version>, so the version number
   lives in one place (js/data.js) and still ends up in the cache name. */
'use strict';

const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const PREFIX = 'anvil-ember-'; // only ever touch this game's caches
const CACHE = PREFIX + 'v' + VERSION;
const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.json',
  'js/data.js',
  'js/rules.js',
  'js/pix.js',
  'js/weapons.js',
  'js/heroes.js',
  'js/icons.js',
  'js/scene.js',
  'js/audio.js',
  'js/app.js',
  'js/game.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

// Fetch everything fresh, so a new version never picks up stale copies.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json')) return; // always asked for live
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit =
        (await cache.match(e.request, { ignoreSearch: true })) ||
        (e.request.mode === 'navigate' && (await cache.match('index.html')));
      if (hit) return hit;
      return fetch(e.request);
    })()
  );
});
