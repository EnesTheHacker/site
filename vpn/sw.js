// Tünel VPN: uygulamanın kendi dosyalarını saklar, internet yokken de açılsın.
// Önce internetten dener (her zaman en yeni sürüm), olmazsa saklanmışı verir.
// Sunucu listesi ve gecikme ölçümleri buradan geçmez.
const CACHE = 'tunel-v1';
const SHELL = [
  './', 'style.css?v=1', 'app.js?v=1', 'manifest.webmanifest', 'img/icon.svg', 'img/icon-192.png',
  'fonts/sora-latin-wght-normal.woff2', 'fonts/sora-latin-ext-wght-normal.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('tunel-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./') : Response.error()))),
  );
});
