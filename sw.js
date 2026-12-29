/* D&D Charakterbogen – Service Worker (App-Shell offline). */
const CACHE = 'dnd-char-v25';
const ASSETS = [
  './',
  'index.html',
  'wiki.html',
  'manifest.webmanifest',
  'css/styles.css',
  'vendor/pdf-lib.min.js',
  'vendor/supabase.js',
  'js/theme.js',
  'js/feedback.js',
  'js/data.js',
  'js/supabase-config.js',
  'js/sheet.js',
  'js/sync.js',
  'js/editor.js',
  'js/pdf.js',
  'js/dm.js',
  'js/main.js',
  'js/admin.js',
  'js/ui.js',
  'fonts/inter-latin-wght-normal.woff2',
  'fonts/inter-latin-ext-wght-normal.woff2',
  'fonts/cinzel-latin-wght-normal.woff2',
  'fonts/cinzel-latin-ext-wght-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'papier.webp'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      }).catch(() => caches.match('index.html'));
    })
  );
});
