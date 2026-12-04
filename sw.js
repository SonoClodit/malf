const SHELL_CACHE = 'malf-shell-v2';
const DATA_CACHE = 'malf-data-v2';
const ASSET_CACHE = 'malf-assets-v2';
const SHELL = ['/', '/album', '/menu/', '/manifest.webmanifest', '/favicon.svg', '/offline.html'];

async function cacheResponse(cacheName, request, response) {
  if (!response || !response.ok || response.type === 'opaque') return response;
  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok && response.type !== 'opaque') await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw new Error('Offline and no cached response');
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const update = fetch(request).then((response) => {
    if (response.ok && response.type !== 'opaque') cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    update.catch(() => {});
    return cached;
  }
  return update;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL.map(async (path) => {
      try {
        const response = await fetch(new Request(path, { cache: 'reload' }));
        if (response.ok) await cache.put(path, response);
      } catch {
        // A failed optional precache must not prevent the service worker from installing.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, DATA_CACHE, ASSET_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('malf-') && !keep.has(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname === '/api/album' || url.pathname === '/api/photo') {
    event.respondWith(networkFirst(request, DATA_CACHE).catch(() => new Response(
      JSON.stringify({ offline: true, error: 'Contenuto non ancora disponibile offline.' }),
      { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } },
    )));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE).catch(async () => {
      const cache = await caches.open(SHELL_CACHE);
      return (await cache.match(request)) ||
        (await cache.match(url.pathname)) ||
        (await cache.match('/offline.html')) ||
        new Response('Sei offline. Riapri MALF quando torni online.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }));
    return;
  }

  if (['script', 'style', 'image', 'font'].includes(request.destination) || url.pathname.startsWith('/assets/')) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE).catch(() =>
      caches.match(request).then((cached) => cached || Response.error()),
    ));
  }
});
