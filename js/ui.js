/* UI-Schicht: Charakter-Header (Hero), Speicherstatus, Menü. Hängt sich an die Funktionen des Bogens. */
(function () {
  const $ = (id) => document.getElementById(id);
  const val = (id) => $(id).value.trim();
  const num = (id) => parseInt(val(id), 10) || 0;

  function initialsOf(name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  function refreshHero() {
    const name = val('charaktername');
    const level = num('stufe') || 1;
    const sub = [val('volk'), val('klasse'), val('hintergrund')].filter(Boolean).join(' · ');

    $('heroName').textContent = name || 'Unbenannter Held';
    $('heroEyebrow').textContent = 'Stufe ' + level + (val('spielername') ? ' · gespielt von ' + val('spielername') : '');
    $('heroSub').textContent = sub || 'Volk, Klasse und Hintergrund festlegen';

    const img = val('aussehenBild');
    const avatar = $('heroAvatar');
    if (img && /^(data:image\/|https?:)/.test(img)) {
      avatar.style.backgroundImage = 'url("' + img.replace(/"/g, '%22') + '")';
      avatar.classList.add('has-image');
    } else {
      avatar.style.backgroundImage = '';
      avatar.classList.remove('has-image');
    }
    $('heroInitials').textContent = initialsOf(name);

    $('heroAc').textContent = val('ac-auto');
    $('heroInit').textContent = val('initiative-display');
    $('heroSpeed').textContent = (parseFloat(val('bewegungsrate').replace(',', '.')) || 0).toLocaleString('de-DE');
    $('heroProf').textContent = $('prof-bonus').textContent;

    const max = Math.max(0, num('tpmax'));
    const cur = Math.max(0, num('tpakt'));
    const temp = Math.max(0, num('tptemp'));
    const pct = max > 0 ? Math.min(100, (cur / max) * 100) : 0;
    const tempPct = max > 0 ? Math.min(100 - pct, (temp / max) * 100) : 0;
    $('heroHpText').textContent = cur + ' / ' + max + (temp ? ' (+' + temp + ')' : '');
    $('heroHpFill').style.width = pct + '%';
    $('heroHpTemp').style.left = pct + '%';
    $('heroHpTemp').style.width = tempPct + '%';
    const bar = $('heroHpBar');
    bar.setAttribute('aria-valuemax', String(max));
    bar.setAttribute('aria-valuenow', String(cur));
    bar.setAttribute('aria-valuetext', $('heroHpText').textContent);
    const down = max > 0 && cur === 0;
    $('heroHpLabel').textContent = down ? 'Bewusstlos' : 'Trefferpunkte';
    $('heroHpLabel').classList.toggle('danger', down);
    const inspiration = $('inspiration-box');
    inspiration.setAttribute('aria-pressed', String(inspiration.classList.contains('active')));
    refreshSpells();
    refreshLoad();
    $('welcomeCard').hidden = !isBlankCharacter();
    bar.dataset.state = pct <= 25 ? 'low' : pct <= 50 ? 'mid' : 'ok';
  }

  /* Zauberlisten: belegte Zeilen plus eine freie zeigen. Alle Felder bleiben im
   * Dokument, gespeichert und exportiert wird also weiterhin alles. */
  function refreshSpells() {
    document.querySelectorAll('.spell-grid .box').forEach((box) => {
      const rows = [...box.querySelectorAll('.spell-row')];
      const inputs = rows.map((row) => row.querySelector('input'));
      const filled = inputs.filter((input) => input.value.trim()).length;
      let last = -1;
      inputs.forEach((input, i) => { if (input.value.trim() || input === document.activeElement) last = i; });
      const visible = Math.max(3, last + 2);
      rows.forEach((row, i) => { row.hidden = i >= visible; });
      const free = inputs.findIndex((input) => !input.value.trim());
      inputs.forEach((input, i) => { input.placeholder = i === free ? 'Zauber eintragen …' : ''; });
      box.querySelector('.spell-count').textContent = filled || '';
    });
  }

  /* Traglast nach 5E: Stärke × 15 Pfund, gerundet 7,5 kg je Punkt. */
  function refreshLoad() {
    let total = 0;
    document.querySelectorAll('#inventar-list tr').forEach((row, i) => {
      const weight = parseFloat(val('inv-gew-' + i)) || 0;
      const count = val('inv-anz-' + i) === '' ? 1 : Math.max(0, num('inv-anz-' + i));
      total += weight * count;
    });
    const names = [...document.querySelectorAll('[id^="inv-name-"]')];
    const free = names.find((input) => !input.value.trim());
    names.forEach((input) => { input.placeholder = input === free ? 'Neuer Gegenstand' : ''; });
    const limit = num('stärke') * 7.5;
    const fmt = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
    const info = $('loadInfo');
    info.textContent = 'Traglast: ' + fmt(total) + ' von ' + fmt(limit) + ' kg';
    info.classList.toggle('danger', total > limit);
  }

  window.heroAdjustHp = function (direction) {
    const amount = Math.max(1, parseInt($('heroHpAmount').value, 10) || 1);
    const max = Math.max(0, num('tpmax'));
    let cur = Math.max(0, num('tpakt'));
    let temp = Math.max(0, num('tptemp'));
    if (direction < 0) {
      const absorbed = Math.min(temp, amount);
      temp -= absorbed;
      cur = Math.max(0, cur - (amount - absorbed));
    } else {
      cur = max > 0 ? Math.min(max, cur + amount) : cur + amount;
    }
    $('tpakt').value = cur;
    $('tptemp').value = temp;
    save();
    refreshHero();
  };

  function wrap(name, after) {
    const original = window[name];
    window[name] = function () {
      const result = original.apply(this, arguments);
      after.apply(this, arguments);
      return result;
    };
  }

  function markPage(n) {
    document.body.dataset.page = String(n);
    document.querySelectorAll('#nav > button').forEach((b) => {
      if (b.classList.contains('active')) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  ['updateCalcs', 'load', 'longRest', 'switchSlot', 'newSlot', 'deleteSlot', 'resetForm', 'setImage'].forEach((fn) => wrap(fn, refreshHero));
  wrap('showPage', markPage);

  /* Modifikatoren sofort beim Tippen neu berechnen, nicht erst beim Verlassen des Felds. */
  const LIVE_FIELDS = new Set(['stärke', 'geschicklichkeit', 'konstitution', 'intelligenz', 'weisheit', 'charisma', 'ac', 'initiative', 'zaubattr']);
  document.addEventListener('input', (e) => {
    if (e.target && LIVE_FIELDS.has(e.target.id)) window.updateCalcs();
    else refreshHero();
  });

  /* ---- Speicherstatus ---- */
  const STATUS = {
    local: 'Auf diesem Gerät gespeichert',
    syncing: 'Wird synchronisiert …',
    synced: 'In der Cloud gespeichert',
    pending: 'Lokal gespeichert, Cloud nicht erreichbar',
    error: 'Speichern fehlgeschlagen',
  };
  let failed = false;
  function setStatus(state) {
    if ($('saveStatus').dataset.state === state) return;
    $('saveStatus').dataset.state = state;
    $('saveStatusText').textContent = STATUS[state];
  }
  document.addEventListener('dnd-save', (e) => {
    failed = e.detail === 'error';
    if (failed) setStatus('error');
    else if (!window.__cloudSync || !window.__cloudSync.enabled) setStatus('local');
  });
  document.addEventListener('dnd-sync', (e) => { if (!failed) setStatus(e.detail); });

  /* ---- Menü auf kleinen Bildschirmen ---- */
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    $('menuToggle').setAttribute('aria-expanded', String(open));
  }
  $('menuToggle').onclick = () => setMenu(!document.body.classList.contains('menu-open'));
  document.addEventListener('click', (e) => {
    if (!document.body.classList.contains('menu-open')) return;
    if (e.target.closest('#menuToggle')) return;
    if (!e.target.closest('#sidebarMenu') || (e.target.closest('button') && !e.target.closest('[onclick^="cycleTheme"]'))) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !document.body.classList.contains('menu-open')) return;
    setMenu(false);
    $('menuToggle').focus();
  });

  /* ---- Admin: nur sichtbar nach erfolgreichem Laden oder über #admin ---- */
  function checkAdmin() {
    const direct = location.hash === '#admin';
    let known = false;
    try { known = localStorage.getItem('dndAdmin') === '1'; } catch (e) { /* bleibt ausgeblendet */ }
    $('navAdmin').hidden = !(direct || known);
    if (direct) showPage('ADMIN');
  }
  window.addEventListener('hashchange', checkAdmin);

  /* ---- Neue App-Version ---- */
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      uiToast('Eine neue Version ist da.', 'info', { sticky: true, action: 'Neu laden', onAction: () => location.reload() });
    }, { once: true });
  }
  document.addEventListener('change', refreshHero);

  /* Hinweis, solange der Bogen noch in einem anderen Tab offen ist: Beide Tabs speichern
   * denselben Charakter und können sich gegenseitig überschreiben. Liest und speichert nichts. */
  function watchOtherTabs() {
    if (typeof BroadcastChannel !== 'function') return;
    const channel = new BroadcastChannel('dnd-tabs');
    const box = document.createElement('div');
    box.className = 'tab-notice';
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
    let answered = false;
    let dismissed = false;
    let timer = 0;

    function show(on) {
      if (!on) dismissed = false;
      const visible = on && !dismissed;
      if (visible === box.classList.contains('visible')) return;
      box.classList.toggle('visible', visible);
      box.textContent = visible ? 'Der Charakterbogen ist noch in einem anderen Tab offen. Bitte schließe einen davon, sonst können Änderungen verloren gehen.' : '';
      if (!visible) return;
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.textContent = 'Verstanden';
      ok.onclick = () => { dismissed = true; show(true); };
      box.appendChild(ok);
    }

    function check() {
      answered = false;
      channel.postMessage('hallo');
      clearTimeout(timer);
      timer = setTimeout(() => { if (!answered) show(false); }, 1000);
    }

    channel.onmessage = (e) => {
      if (e.data === 'tschuess') { check(); return; }
      if (e.data === 'hallo') channel.postMessage('hier');
      answered = true;
      show(true);
    };
    window.addEventListener('pagehide', () => channel.postMessage('tschuess'));
    window.addEventListener('pageshow', (e) => { if (e.persisted) check(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    check();
  }

  function start() {
    document.body.dataset.page = '1';
    document.querySelector('#nav > button.active').setAttribute('aria-current', 'page');
    // Die Overlays stehen im Dokument hinter den Skripten, deshalb erst hier.
    uiManageOverlay($('editorOverlay'), closeTextEditor);
    uiManageOverlay($('wikiOverlay'), closeWiki);
    uiManageOverlay($('authOverlay'), () => window.closeAuthModal());
    refreshHero();
    checkAdmin();
    watchOtherTabs();
  }
  document.addEventListener('DOMContentLoaded', start);
})();
