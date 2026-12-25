// Файлы приложения доступны без интернета. При выпуске новой версии поменяй номер.
const C = 'rap-pod-bit-v2';
const F = ['./', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'data/words.txt',
  ...['app', 'ai', 'beat', 'detect', 'flow', 'lang', 'player', 'store', 'worker'].map(n => `js/${n}.js`),
  ...['golos-text', 'sofia-sans-extra-condensed'].flatMap(f => ['cyrillic', 'latin'].map(s => `fonts/${f}-${s}-wght-normal.woff2`))];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('rap-pod-bit') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
