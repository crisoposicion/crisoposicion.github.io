// Guarda la app para que abra sin conexión y trae siempre la última versión cuando hay red.
const CACHE = 'opos-v20';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('opos-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) {
    // Fuentes de Google: copia guardada si no hay red.
    if (u.host.endsWith('googleapis.com') || u.host.endsWith('gstatic.com')) {
      e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return res; })));
    }
    return;
  }
  const net = fetch(e.request, {cache: 'no-cache'}).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  });
  const saved = () => caches.match(e.request, {ignoreSearch: true});
  const slow = new Promise(res => setTimeout(res, 2500)).then(saved);
  e.respondWith(Promise.race([net.catch(saved), slow.then(r => r || net)]));
});
