/* theme – Hell/Dunkel/System. Wird im <head> geladen, damit beim Start nichts aufblitzt. */
(function () {
  const KEY = 'dndTheme';
  const NAMES = { system: 'System', light: 'Hell', dark: 'Dunkel' };
  const COLORS = { light: '#f3ede3', dark: '#141113' };
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  let theme = 'system';
  try { theme = localStorage.getItem(KEY) || theme; } catch (e) { /* Speicher gesperrt */ }
  if (!(theme in NAMES)) theme = 'system';

  function apply() {
    const shown = theme !== 'system' ? theme : systemDark.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = shown;
    document.querySelector('meta[name="theme-color"]').content = COLORS[shown];
    document.querySelectorAll('[data-theme-label]').forEach((el) => { el.textContent = 'Darstellung: ' + NAMES[theme]; });
  }
  window.cycleTheme = function () {
    const order = Object.keys(NAMES);
    theme = order[(order.indexOf(theme) + 1) % order.length];
    try { localStorage.setItem(KEY, theme); } catch (e) { /* gilt dann nur bis zum Neuladen */ }
    apply();
  };
  apply();
  systemDark.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', apply);
})();
