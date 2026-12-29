/* UI-Schicht: Charakter-Header (Hero) und Seitenstatus. Greift nur lesend/über save() auf den Bogen zu. */
(function () {
  const $ = (id) => document.getElementById(id);
  const val = (id) => ($(id) ? String($(id).value || '').trim() : '');
  const num = (id) => {
    const n = parseInt(val(id), 10);
    return Number.isFinite(n) ? n : 0;
  };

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

    $('heroAc').textContent = val('ac-auto') || '10';
    $('heroInit').textContent = val('initiative-display') || '+0';
    $('heroSpeed').textContent = (num('bewegungsrate') || 0) + ' m';
    $('heroProf').textContent = ($('prof-bonus') && $('prof-bonus').textContent.trim()) || '+2';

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
    bar.dataset.state = pct <= 25 ? 'low' : pct <= 50 ? 'mid' : 'ok';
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
    if (typeof save === 'function') save();
    refreshHero();
  };

  function wrap(name, after) {
    const original = window[name];
    if (typeof original !== 'function') return;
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ['updateCalcs', 'load', 'longRest', 'switchSlot', 'newSlot', 'deleteSlot', 'resetForm', 'setAussehenBild'].forEach((fn) => wrap(fn, refreshHero));
  wrap('showPage', markPage);

  document.addEventListener('input', refreshHero);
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
    const first = document.querySelector('#nav > button.active');
    if (first) first.setAttribute('aria-current', 'page');
    refreshHero();
    watchOtherTabs();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
