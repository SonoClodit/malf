// MALF service worker: keeps the app and its bundled photos available offline.
// API calls always go to the network: the app keeps its own copy of the data and knows when it is offline.
const CACHE = 'malf-v4';
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// The copy is taken before the page starts reading the response: a body can be read only once.
const keep = (event, key, response) => {
  const copy = response.clone();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Every route serves the same page. Refreshing it here keeps the offline copy in step with the latest deploy.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => (response.ok ? keep(event, '/', response) : response))
        .catch(() => caches.match('/').then((cached) => cached || new Response('MALF non disponibile offline', { status: 503 }))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => (
      response.ok && /^\/(media|assets)\//.test(url.pathname) ? keep(event, request, response) : response
    ))),
  );
});
