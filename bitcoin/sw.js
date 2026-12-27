/* Works without a connection: every file is taken from the network when there is one, and from the last copy when it is offline or slow.
   Nobody gets an old lesson because of the cache. Registered by app.js, only on https. */
const CACHE = 'site ' + self.registration.scope;   // one for each site: several can share a host
const WAIT_MS = 3000;                               // fall back to cache on slow mobile connections while the fetch finishes in the background
/* The first visit already puts the page and its files aside: they were loaded before this program could see them */
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async c => {
  const page = await fetch('./', { cache: 'no-cache' }); if (!page.ok) return; await c.put('./', page.clone());
  const files = [...(await page.text()).matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g)].map(m => m[1]);
  files.push('manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-mask.png');
  await Promise.allSettled([...new Set(files)].map(f => c.add(new Request(f, { cache: 'no-cache' }))));
}).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const cached = () => caches.match(r, { ignoreSearch: true }).then(hit => hit || (r.mode === 'navigate' ? caches.match('./') : null));
  const net = fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise(resolve => {
    let done = false; const give = res => { if (!done) { done = true; clearTimeout(t); resolve(res); } };
    const t = setTimeout(() => { cached().then(hit => { if (hit) give(hit); }); }, WAIT_MS);
    net.then(give, () => cached().then(hit => give(hit || Response.error())));
  }));
});
