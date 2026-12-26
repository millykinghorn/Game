// Service worker: keeps a copy of every game file so it plays offline.
// Online: always fetch the newest version (and refresh the copy).
// Offline: serve the saved copy.
const CACHE = 'across-the-bar-v13';
const FILES = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './js/main.js', './js/world.js', './js/level1.js', './js/obstacles.js', './js/hearts.js', './js/sound.js', './js/three.module.js', './level2.html', './js/level2.js', './js/pint.js', './js/garden.js', './js/celebrate.js',
  './level3.html', './js/level3.js', './js/stadium.js',
  './level4.html', './js/level4.js', './js/kitchen.js',
  './level5.html', './js/level5.js', './js/arcade.js', './js/song.js',
  './level6.html', './js/level6.js', './js/hill.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })      // check for a newer file rather than trusting the browser's copy
      .then((res) => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
