const CACHE = 'jard-2962488353';
const FILES = ['./', 'index.html', 'before.js', 'after.js', 'barcode.js', 'zxing_reader.wasm', 'xlsx.full.min.js', 'html5-qrcode.min.js', 'logo.png', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('jard-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Only this site's files are cached. Database requests are never touched.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
