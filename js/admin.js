/* admin – App-Statistiken aus der Supabase Edge Function admin-stats. */

async function loadAdminStats() {
  const content = document.getElementById('adminContent');
  content.innerHTML = '<div class="admin-loading">Statistiken werden geladen ...</div>';
  if (!window.__supabase) {
    content.innerHTML = '<div class="admin-error">Supabase ist nicht verfügbar.</div>';
    return;
  }
  const { data, error } = await window.__supabase.functions.invoke('admin-stats');
  if (error) {
    const status = error.context && error.context.status;
    if (status === 401 || status === 403) localStorage.removeItem('dndAdmin');
    const text = { 401: 'Bitte zuerst anmelden.', 403: 'Kein Admin-Recht für dieses Konto.' }[status];
    content.innerHTML = `<div class="admin-error">${text || 'Statistiken konnten nicht geladen werden.'}</div>`;
    return;
  }
  renderAdminDashboard(data);
  try { localStorage.setItem('dndAdmin', '1'); } catch (e) { /* Tab bleibt dann über #admin erreichbar */ }
}

const adminDay = iso => new Date(iso).toLocaleDateString('de-DE', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' });

function adminBars(entries, labelOf) {
  if (!entries.length) return '<div class="admin-empty">Keine Daten.</div>';
  const max = Math.max(1, ...entries.map(e => e.count));
  return entries.map(e => `<div class="admin-bar-row">
      <div class="admin-bar-label">${escapeHtml(labelOf(e))}</div>
      <div class="admin-bar-track"><div class="admin-bar-fill" style="width: ${Math.round(e.count / max * 100)}%"></div></div>
      <div class="admin-bar-value">${e.count}</div>
    </div>`).join('');
}

function renderAdminDashboard(data) {
  const o = data.overview;
  const card = (value, label) => `<div class="admin-stat-card"><div class="admin-stat-value">${value.toLocaleString('de-DE', { maximumFractionDigits: 1 })}</div><div class="admin-stat-label">${label}</div></div>`;
  const box = (title, body) => `<div class="box"><div class="admin-chart-title">${title}</div>${body}</div>`;
  const byDay = e => adminDay(e.date);
  const rows = data.topCharacters.map(c => `<tr>
      <td>${escapeHtml(c.charaktername || '-')}</td>
      <td>${escapeHtml(c.klasse || '-')}${c.stufe ? ` (Stufe ${escapeHtml(c.stufe)})` : ''}</td>
      <td>${escapeHtml(c.email || '-')}</td>
      <td>${adminDay(c.updated_at)}</td>
    </tr>`).join('');

  document.getElementById('adminGeneratedAt').textContent = adminDay(data.generated_at);
  document.getElementById('adminContent').innerHTML = `
    <div class="admin-stats-grid">
      ${card(o.totalUsers, 'Registrierte Nutzer')}
      ${card(o.activeUsers30d, 'Aktive (30 Tage)')}
      ${card(o.totalCharacters, 'Charaktere')}
      ${card(o.totalDmStates, 'DM-Zustände')}
      ${card(o.charactersPerUser, 'Charaktere je Nutzer mit Charakter')}
    </div>
    <div class="grid2">
      ${box('Registrierungen (letzte 30 Tage)', adminBars(data.signupsByDay, byDay))}
      ${box('Zuletzt geänderte Charaktere (letzte 30 Tage)', adminBars(data.updatesByDay, byDay))}
    </div>
    ${box('Zuletzt geänderte DM-Stände (letzte 30 Tage)', adminBars(data.dmUpdatesByDay, byDay))}
    <div class="grid2">
      ${box('Klassen-Verteilung', adminBars(data.classDistribution, e => e.klasse))}
      ${box('Stufen-Verteilung', adminBars(data.levelDistribution, e => e.stufe || 'Ohne'))}
    </div>
    ${box('Zuletzt bearbeitete Charaktere', `<table class="admin-table"><thead><tr><th>Charakter</th><th>Klasse / Stufe</th><th>Spieler</th><th>Zuletzt bearbeitet</th></tr></thead><tbody>${rows}</tbody></table>`)}`;
}
