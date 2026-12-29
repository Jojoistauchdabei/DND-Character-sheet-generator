/* main – aus index.html ausgelagert, Verhalten unveraendert. */
    init();

/* supabase-js laedt async und darf den Start nicht aufhalten. sync.js braucht es und
 * kommt deshalb erst danach dazu. Faellt supabase-js aus, bleibt die App rein lokal. */
(() => {
  const loadSync = () => {
    if (window.__cloudSync) return;
    const script = document.createElement('script');
    script.src = 'js/sync.js';
    document.body.appendChild(script);
  };
  if (window.supabase) loadSync();
  else document.getElementById('supabaseJs')?.addEventListener('load', loadSync);
})();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* pdf-lib erst nach dem Start im Leerlauf laden: bremst den Aufbau nicht,
 * liegt aber für den Offline-Export im Browser-Cache. */
window.addEventListener('load', () => {
  const warmPdfLib = () => { ensurePdfLib().catch(() => {}); };
  if ('requestIdleCallback' in window) requestIdleCallback(warmPdfLib);
  else setTimeout(warmPdfLib, 1000);
});
