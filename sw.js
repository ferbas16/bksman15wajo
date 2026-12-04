// Service worker sederhana: tampilan tetap terbuka saat sinyal lemah.
// Data Supabase TIDAK di-cache (selalu diambil langsung dari server).
const CACHE = 'bk-sman15wajo-v2';
const ASET = ['./', './index.html', './portal.html', './assets/css/style.css', './assets/css/portal.css', './assets/js/config.js', './assets/js/mock.js', './assets/js/core.js',
  './assets/js/landing.js', './assets/js/portal.js', './assets/js/riasec.js', './assets/img/icon.svg', './assets/img/guru.jpg', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASET)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase, CDN, font: langsung ke jaringan
  // network-first: selalu versi terbaru, cache hanya cadangan saat offline
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
