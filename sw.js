/* D&D Charakterbogen – Service Worker (App-Shell offline). */
const CACHE = 'dnd-char-v41';
const ASSETS = [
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
  'js/compendium.js',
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

/* Cloudflare leitet /wiki.html auf /wiki um. Umgeleitete Antworten lehnt der Browser
 * bei Seitenaufrufen ab, deshalb nur den Inhalt ablegen. */
async function store(cache, key, res) {
  await cache.put(key, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async (path) => {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) throw new Error(path + ': ' + res.status);
      await store(cache, path, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (e.request.mode === 'navigate') {
      const page = /\/wiki(\.html)?$/.test(url.pathname) ? 'wiki.html' : 'index.html';
      return await cache.match(page) || fetch(e.request);
    }
    const hit = await cache.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) e.waitUntil(store(cache, e.request, res.clone()));
    return res;
  })());
});
