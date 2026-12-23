// Offline copy of the viewer. The model file name changes with each new model, so it is kept forever (cache first);
// the page loads fresh when there is internet (saved copy without it); libraries come from the copy and refresh in the background.
const CACHE = 'plymouth-3d-v1';
const MODEL = 'car-5ffe4d57.bin';
const FILES = ['./', 'index.html', MODEL, 'lib/three.min.js', 'lib/GLTFLoader.js', 'lib/OrbitControls.js', 'lib/RoomEnvironment.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  for (const r of await c.keys()) if (/car-[0-9a-f]+\.bin$/.test(r.url) && !r.url.endsWith(MODEL)) await c.delete(r); // old models
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /car\.json$/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = u.pathname.endsWith('/') ? './' : e.request;
    const hit = await c.match(key, {ignoreSearch: true});
    if (hit && /\.bin$/.test(u.pathname)) return hit;
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    // the page itself: newest from the internet first (up to 5 s), the saved copy only without internet (Ed, 20 Dec 2026)
    if (hit && (key === './' || /\.html$/.test(u.pathname))) {
      const late = new Promise(res => setTimeout(() => res(null), 5000));
      const fresh = await Promise.race([net.catch(() => null), late]);
      if (fresh && fresh.ok) return fresh;
      e.waitUntil(net.catch(() => {})); return hit;
    }
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
