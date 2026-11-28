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

  function start() {
    document.body.dataset.page = '1';
    const first = document.querySelector('#nav > button.active');
    if (first) first.setAttribute('aria-current', 'page');
    refreshHero();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
