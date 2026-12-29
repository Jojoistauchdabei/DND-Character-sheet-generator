/* theme – Hell/Dunkel/System. Wird im <head> geladen, damit beim Start nichts aufblitzt. */
(function () {
  const KEY = 'dndTheme';
  const ORDER = ['system', 'light', 'dark'];
  const NAMES = { system: 'System', light: 'Hell', dark: 'Dunkel' };

  function current() {
    try { const v = localStorage.getItem(KEY); return ORDER.includes(v) ? v : 'system'; } catch (e) { return 'system'; }
  }
  function apply(theme) {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-label]').forEach((el) => { el.textContent = 'Darstellung: ' + NAMES[theme]; });
  }
  window.cycleTheme = function () {
    const next = ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length];
    try { localStorage.setItem(KEY, next); } catch (e) { /* gilt dann nur bis zum Neuladen */ }
    apply(next);
  };
  apply(current());
  document.addEventListener('DOMContentLoaded', () => apply(current()));
})();
