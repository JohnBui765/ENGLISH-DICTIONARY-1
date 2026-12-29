// Offline support. VERSION and PRECACHE are rewritten by
// `node tools/update-sw.mjs` — run it after changing any app file.
//
// Every app on johnbui765.github.io shares one origin and one list of caches,
// so this worker only opens, reads and deletes caches whose name starts with
// PREFIX (the repo name). Entry packs (data/packs/, data/open/basic/) are not
// cached here: the app keeps them in IndexedDB.
const PREFIX = 'english-dictionary-1-';
const VERSION = 'b410eb2c61';
const CACHE = PREFIX + VERSION;
const PRECACHE = [
  './',
  'css/app.css',
  'data/index.json',
  'data/manifest.json',
  'data/open/levels-c1c2.json',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon.svg',
  'icons/maskable-512.png',
  'index.html',
  'js/app.js',
  'js/core/export.js',
  'js/core/forms.js',
  'js/core/search.js',
  'js/core/text.js',
  'js/data/db.js',
  'js/data/packs.js',
  'js/data/store.js',
  'js/screens/entry.js',
  'js/screens/saved.js',
  'js/screens/search.js',
  'js/screens/settings.js',
  'js/ui/dom.js',
  'js/ui/nav.js',
  'js/ui/speech.js',
  'manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((p) => new Request(p, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => { if (event.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path.startsWith('data/packs/') || path.startsWith('data/open/basic/')) return; // straight to the network
  if (path === 'data/manifest.json') { event.respondWith(networkFirst(req)); return; }
  if (req.mode === 'navigate') { event.respondWith(caches.open(CACHE).then((c) => c.match('./').then((r) => r || fetch(req)))); return; }
  event.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((r) => r || fetch(req))));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || Response.error();
  }
}
