const CACHE_NAME = 'study-3d-hub-v1';
const FILES = [
  './',
  './index.html',
  './style.css',
  './wallpaper.js',
  './scene.js',
  './app.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((res) => res || fetch(event.request))
  );
});