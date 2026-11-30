// Peel service worker: offline app shell + Android "Share to Peel".
const VERSION = 'peel-0.4.1';
const SHELL = [
  './',
  './index.html',
  './privacy.html',
  './css/app.css',
  './js/app.js',
  './js/specs.js',
  './js/address.js',
  './js/store.js',
  './js/config.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache so a new version never installs stale files.
  event.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'peel-share').map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Share target: stash what was shared on the device, then open the app.
  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      const form = await event.request.formData();
      const file = form.get('vcard');
      const data = {
        title: form.get('title') || '',
        text: form.get('text') || '',
        url: form.get('url') || '',
        vcard: file && typeof file.text === 'function' ? await file.text() : '',
      };
      const cache = await caches.open('peel-share');
      await cache.put('shared', new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }));
      return Response.redirect('./?shared=1', 303);
    })());
    return;
  }

  if (event.request.method !== 'GET') return;

  // Same-origin: network first so updates show up, cache as fallback for offline.
  // cache: 'no-cache' revalidates with the server instead of trusting GitHub Pages'
  // 10-minute cache, so a new version shows up on the next open.
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))),
    );
    return;
  }

  // Google Fonts (emoji fonts) and the emoji picker from jsDelivr: cache after first use.
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com') || url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(
      caches.match(event.request).then((hit) => hit || fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(event.request, copy));
        return res;
      })),
    );
  }
});
