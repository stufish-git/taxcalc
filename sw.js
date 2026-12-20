const CACHE = 'taxcalc-v3.25.0';
const ASSETS = [
  '/taxcalc/',
  '/taxcalc/index.html',
  '/taxcalc/manifest.json',
  '/taxcalc/icon-192.png',
  '/taxcalc/icon-512.png',
  '/taxcalc/icon-maskable-192.png',
  '/taxcalc/icon-maskable-512.png',
  '/taxcalc/apple-touch-icon.png',
  '/taxcalc/favicon.png',
  '/taxcalc/favicon.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(ASSETS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // The page itself: network first, so a new version shows as soon as it's live; cache when offline
  if (req.mode === 'navigate' || req.url.endsWith('/taxcalc/') || req.url.endsWith('/index.html')) {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(res => {
        if (res && res.status === 200) { const c = res.clone(); caches.open(CACHE).then(x => x.put('/taxcalc/', c)); }
        return res;
      }).catch(() => caches.match('/taxcalc/'))
    );
    return;
  }
  // Icons and manifest: cache first
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (res && res.status === 200 && res.type !== 'opaque') { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return res;
    }))
  );
});
