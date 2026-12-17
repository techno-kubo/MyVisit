// MyVisit Service Worker
// __BUILD__ はデプロイ時に GitHub Actions が「日時-コミットID」へ自動で置き換えます
const VERSION = 'myvisit-__BUILD__';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const LIB = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(APP);
    // 地図ライブラリは失敗してもインストールを止めない
    await Promise.all(LIB.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 地図タイルはキャッシュしない
  if (url.hostname.endsWith('tile.openstreetmap.org')) return;

  // HTML はネット優先（更新を反映）→ 圏外ならキャッシュ
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }

  // その他はキャッシュ優先
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
