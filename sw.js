const SHELL_CACHE = 'ollie-garage-shell-v1';
const MEDIA_CACHE = 'ollie-garage-media-v1';

const SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/atlas-data.js',
  './js/plate-data.js',
  './js/spring.js',
  './js/app.js',
  './assets/ollie-logo.svg',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

const BYPASS_HOSTS = new Set([
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'volces.com',
]);

function shouldBypassHost(hostname) {
  if (BYPASS_HOSTS.has(hostname)) return true;
  return hostname.endsWith('.volces.com');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, MEDIA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (shouldBypassHost(url.hostname)) return;

  // Same-origin: network-first with cache fallback so updates arrive cleanly
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (request.mode === 'navigate') {
              return caches.match('./index.html');
            }
            return Response.error();
          })
        )
    );
    return;
  }

  // Cross-origin images (car logos, flags, photos): cache-first with runtime caching
  const isImageHost =
    url.hostname === 'upload.wikimedia.org' ||
    url.hostname === 'flagcdn.com' ||
    url.hostname.endsWith('.wikimedia.org');

  if (request.destination === 'image' || isImageHost) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && (response.ok || response.type === 'opaque')) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached || Response.error());
        })
      )
    );
  }
});
