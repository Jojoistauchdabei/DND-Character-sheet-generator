/* Start: Bogen aufbauen, Service Worker anmelden, pdf-lib vorladen. */
init();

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
