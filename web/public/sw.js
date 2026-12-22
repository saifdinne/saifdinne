// Keeps the application itself available when the server cannot be reached.
// Data is never cached here: the app keeps its own copy of the catalogue.
const CACHE = 'rackwell-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add('/'))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const page = e.request.mode === 'navigate';
  const key = page ? '/' : e.request;
  if (!page && url.pathname.startsWith('/assets/')) {
    // File names change with their content, so a cached one is always right.
    e.respondWith(caches.match(key).then(hit => hit ?? store(e.request, key)));
  } else e.respondWith(store(e.request, key).catch(() => caches.match(key).then(hit => hit ?? Response.error())));
});
async function store(request, key) {
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(key, response.clone());
  return response;
}
