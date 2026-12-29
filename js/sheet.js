/* Charakterbogen: Aufbau, Speichern in Slots, Berechnungen und Proben. */

    /* Inventar-Zeilen wachsen mit: sobald eine Zeile belegt ist, hängt unten
       automatisch eine neue leere Zeile an (bis maximal INV_MAX_ROWS). */
    const INV_MIN_ROWS = 10;
    const INV_MAX_ROWS = 60;
    let invRowCount = 0;

    function appendInvRow(i) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
          <td><input type="text" id="inv-name-${i}" aria-label="Gegenstand ${i + 1}"></td>
          <td class="inv-num"><input type="number" id="inv-anz-${i}" aria-label="Anzahl ${i + 1}" min="0" inputmode="numeric"></td>
          <td class="inv-num"><input type="number" id="inv-gew-${i}" aria-label="Gewicht ${i + 1} in kg" step="0.1" min="0" inputmode="decimal"></td>
        `;
      document.getElementById('inventar-list').appendChild(tr);
      invRowCount++;
    }

    function ensureInvRows(count) {
      const target = Math.max(INV_MIN_ROWS, Math.min(INV_MAX_ROWS, count));
      while (invRowCount < target) appendInvRow(invRowCount);
    }

    function resetInvRows() {
      document.getElementById('inventar-list').replaceChildren();
      invRowCount = 0;
      ensureInvRows(INV_MIN_ROWS);
    }

    /* Bis zur letzten belegten Zeile auffüllen, plus eine leere. */
    function ensureInvRowsFor(valueOf) {
      let last = INV_MAX_ROWS - 1;
      while (last >= 0 && !['name', 'anz', 'gew'].some(k => String(valueOf(`inv-${k}-${last}`) ?? '').trim())) last--;
      ensureInvRows(last + 2);
    }

    function syncInvRows() {
      ensureInvRowsFor(id => document.getElementById(id)?.value);
    }

    function firstFreeInvRow() {
      for (let i = 0; i < invRowCount; i++) {
        if (!document.getElementById('inv-name-' + i).value.trim()) return i;
      }
      return -1;
    }

    const SPELL_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    function buildSpellBox(title, count, idPrefix, label) {
      const box = document.createElement('div');
      box.className = 'box';
      box.innerHTML = `<h2 class="spell-title">${title} <span class="spell-count"></span></h2>`
        + Array.from({ length: count }, (_, i) => `<div class="spell-row"><input type="text" id="${idPrefix}${i}" aria-label="${label} ${i + 1}"></div>`).join('');
      document.querySelector('.spell-grid').appendChild(box);
    }

    /* Rüstungsauswahl aus armorData, gruppiert nach der erlaubten GES-Obergrenze. */
    function buildArmorOptions() {
      const options = cap => Object.keys(armorData)
        .filter(name => name !== 'Keine' && armorData[name].dexCap === cap)
        .map(name => `<option>${name}</option>`).join('');
      document.getElementById('rüstungstyp').innerHTML = '<option>Keine</option>'
        + `<optgroup label="Leichte Rüstung">${options(null)}</optgroup>`
        + `<optgroup label="Mittlere Rüstung">${options(2)}</optgroup>`
        + `<optgroup label="Schwere Rüstung">${options(0)}</optgroup>`;
    }

    function init() {
      const nav = document.getElementById('nav');
      const navIcons = {
        1: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
        2: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
        3: '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72M14 7l3 3M5 6v4M19 14v4M10 2v2M7 8H3M21 16h-4M11 3H9"/>',
        4: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 10h8M8 18h8M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
        DM: '<path d="M11.56 3.27a.5.5 0 0 1 .88 0l2.95 5.6a1 1 0 0 0 1.52.3l4.27-3.67a.5.5 0 0 1 .8.52l-2.83 10.25a1 1 0 0 1-.96.73H5.81a1 1 0 0 1-.96-.73L2.02 6.02a.5.5 0 0 1 .8-.52l4.27 3.67a1 1 0 0 0 1.52-.3zM5 21h14"/>',
        ADMIN: '<path d="M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3"/>',
      };
      const pages = [
        { n: 1, t: 'Werte & Kampf', short: 'Werte' }, { n: 2, t: 'Herkunft' }, { n: 3, t: 'Zauber' }, { n: 4, t: 'Inventar' },
        { n: 'DM', t: 'DM-Modus', short: 'DM', dm: true },
        { n: 'ADMIN', t: 'Admin' },
      ];
      pages.forEach(p => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.nav = p.n;
        btn.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">${navIcons[p.n]}</svg><span class="nav-long">${p.t}</span><span class="nav-short" aria-hidden="true">${p.short || p.t}</span>`;
        btn.onclick = () => showPage(p.n);
        if (p.dm) btn.classList.add('dm-btn');
        if (p.n === 'ADMIN') { btn.id = 'navAdmin'; btn.hidden = true; }
        if (p.n === 1) btn.classList.add('active');
        nav.appendChild(btn);
      });

      const skillList = document.getElementById('fertigkeiten-list');
      fertigkeiten.forEach(s => {
        const div = document.createElement('div');
        div.className = 'skill-item';
        div.id = `skill-${s.name}`;
        div.onclick = () => toggleSkill(s.name);
        buildCheckRow(div, s.name, s.attr, () => rollSkill(s.name));
        skillList.appendChild(div);
      });

      const rwList = document.getElementById('rettungswuerfe-list');
      savingThrows.forEach(s => {
        const div = document.createElement('div');
        div.className = 'skill-item';
        div.id = `savingthrow-${s.attr}`;
        div.onclick = () => toggleSavingThrow(s.attr);
        buildCheckRow(div, s.name, s.attr, () => rollSavingThrow(s.attr));
        rwList.appendChild(div);
      });

      buildSpellBox('Zaubertricks', 10, 'zauber-trick-', 'Zaubertrick');
      SPELL_LEVELS.forEach(lvl => buildSpellBox(`Stufe ${lvl}`, 12, `zauber-${lvl}-`, `Zauber Stufe ${lvl}, Platz`));
      buildArmorOptions();

      resetInvRows();
      document.getElementById('inventar-list').addEventListener('input', syncInvRows);

      attachDatalist('klasse', klassen);
      attachDatalist('volk', völker);
      attachDatalist('hintergrund', hintergründe);
      attachDatalist('zaubattr', ['STR', 'GES', 'KON', 'INT', 'WEI', 'CHA']);

      document.addEventListener('input', (e) => {
        const el = e.target;
        if (el.isContentEditable && el.innerHTML === '<br>') el.innerHTML = ''; // sonst fehlt der Platzhalter
        if (el.matches(SHEET_FIELDS) && (el.isContentEditable || el.type === 'text' || el.type === 'number')) save();
      });

      window.addEventListener('storage', (e) => {
        if (e.key === SLOT_ACTIVE_KEY || e.key === null) {
          showActiveSlot();
        }
      });

      setDamagedAside();
      migrateStorage();
      showActiveSlot();
    }

    function attachDatalist(inputId, values) {
      const dl = document.createElement('datalist');
      dl.id = inputId + '-optionen';
      values.forEach(v => {
        const opt = document.createElement('option');
        opt.value = v;
        dl.appendChild(opt);
      });
      document.body.appendChild(dl);
      document.getElementById(inputId).setAttribute('list', dl.id);
    }

    function showPage(n) {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      document.getElementById(n === 'ADMIN' ? 'pageAdmin' : 'page' + n).classList.add('active');
      document.querySelectorAll('#nav > button').forEach(b => b.classList.toggle('active', b.dataset.nav === String(n)));
      if (n === 'DM') initDM();
      if (n === 'ADMIN') loadAdminStats();
    }

    /* Alle Felder, die zum Charakter gehören. Dateiauswahl und berechnete Felder nicht. */
    const SHEET_FIELDS = ':is(#page1, #page2, #page3, #page4) :is(input:not([type=file], :disabled), select, .rich-field)';
    const IMAGE_FIELDS = {
      aussehenBild: { alt: 'Aussehen', empty: 'Kein Bild' },
      karteBild: { alt: 'Karte', empty: 'Keine Karte' },
    };

    function collectData() {
      const data = {};
      document.querySelectorAll(SHEET_FIELDS).forEach(el => {
        if (el.type === 'checkbox') data[el.id] = el.checked;
        else if (el.isContentEditable) data[el.id] = sanitizeRichHtml(el.innerHTML);
        else data[el.id] = el.value;
      });
      data.skillProfs = skillProfs;
      data.savingThrowProfs = savingThrowProfs;
      data.inspiration = document.getElementById('inspiration-box').classList.contains('active');
      return data;
    }

    function applyData(data) {
      if (!data || typeof data !== 'object') return;
      if (data.skillProfs) skillProfs = normalizeSkillProfs(data.skillProfs);
      if (data.savingThrowProfs) savingThrowProfs = normalizeSavingThrowProfs(data.savingThrowProfs);
      Object.keys(IMAGE_FIELDS).forEach(key => setImage(key, data[key]));
      ensureInvRowsFor(id => data[id]);
      Object.keys(data).forEach(key => {
        const el = document.getElementById(key);
        // Ältere Speicherstände enthalten auch Schlüssel ohne beschreibbares Feld.
        if (!el || key in IMAGE_FIELDS || !el.matches(SHEET_FIELDS)) return;
        if (el.type === 'checkbox') el.checked = data[key] === true;
        else if (el.isContentEditable) el.innerHTML = sanitizeRichHtml(data[key]);
        else el.value = data[key];
      });
      document.getElementById('inspiration-box').classList.toggle('active', data.inspiration === true);
    }

    let saveWarned = false;

    const SLOT_INDEX_KEY = 'dndCharIndex';
    const SLOT_ACTIVE_KEY = 'dndActiveSlot';
    const SLOT_PREFIX = 'dndChar_';

    function slotKeyOf(id) { return SLOT_PREFIX + id; }
    function readSlotRaw(id) { return id ? localStorage.getItem(slotKeyOf(id)) : null; }
    function getSlotIndex() { try { return JSON.parse(localStorage.getItem(SLOT_INDEX_KEY) || '[]'); } catch (e) { return []; } }
    function setSlotIndex(idx) { localStorage.setItem(SLOT_INDEX_KEY, JSON.stringify(idx)); }
    function getActiveSlotId() { return localStorage.getItem(SLOT_ACTIVE_KEY); }
    function setActiveSlotId(id) { localStorage.setItem(SLOT_ACTIVE_KEY, id); }
    function newSlotId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function writeSlot(id, data) { localStorage.setItem(slotKeyOf(id), JSON.stringify(data)); }

    /* Unlesbare Charaktere sichern (dndBad_<id>) und aus Liste und Sync-Metadaten nehmen.
     * Leeres wird so nie unter ihrer ID hochgeladen, und der nächste Pull holt sie wie
     * einen neuen Charakter aus der Cloud. Einträge ohne Daten gehen denselben Weg. */
    function setDamagedAside() {
      const names = [];
      new Set([getActiveSlotId(), ...getSlotIndex().map(s => s.id)]).forEach(id => {
        const raw = readSlotRaw(id);
        if (raw === null) return;
        try {
          const d = JSON.parse(raw);
          if (d && typeof d === 'object' && !Array.isArray(d)) return;
        } catch (e) {}
        const idx = getSlotIndex();
        try {
          localStorage.setItem(slotKeyOf(id), ''); // schafft Platz; wirft bei gesperrtem Speicher, bevor etwas fehlt
          localStorage.removeItem(slotKeyOf(id));
          localStorage.setItem('dndBad_' + id, raw); // kürzerer Schlüssel, passt also immer
          let meta = null;
          try { meta = JSON.parse(localStorage.getItem('dndCloudMeta')); } catch (e) {}
          if (meta && meta.slots) {
            Object.keys(meta.slots).forEach(k => {
              if (readSlotRaw(k) !== null) return;
              delete meta.slots[k];
              if (meta.unsent) delete meta.unsent[k];
            });
            localStorage.setItem('dndCloudMeta', JSON.stringify(meta));
          }
          setSlotIndex(idx.filter(s => readSlotRaw(s.id) !== null));
          names.push((idx.find(s => s.id === id) || {}).name || '(unbenannt)');
        } catch (e) {
          try { localStorage.setItem(slotKeyOf(id), raw); } catch (e2) {}
        }
      });
      if (names.length) setTimeout(() => uiAlert('Beschädigte Charaktere', 'Nicht mehr lesbar: ' + names.join(', ')
        + '. Sie stehen nicht mehr in der Liste, der beschädigte Text bleibt aber in diesem Browser gespeichert. '
        + 'Falls sie in der Cloud liegen, erscheinen sie nach dem Anmelden oder Neuladen der Seite wieder in der Liste.'), 0);
    }

    function migrateStorage() {
      const active = getActiveSlotId();
      if (active && readSlotRaw(active) !== null) {
        if (!getSlotIndex().some(s => s.id === active)) {
          let data = null;
          try { data = JSON.parse(readSlotRaw(active)); } catch (e) { data = null; }
          setSlotIndex([{ id: active, name: String((data && data.charaktername) || '') }]);
        }
        localStorage.removeItem('dndChar');
        return;
      }
      const idx = getSlotIndex();
      const intact = idx.filter(s => readSlotRaw(s.id) !== null);
      if (intact.length > 0) {
        setSlotIndex(intact);
        setActiveSlotId(intact[0].id);
        return;
      }
      let legacy = null;
      try { legacy = JSON.parse(localStorage.getItem('dndChar') || 'null'); } catch (e) { legacy = null; }
      // Keine neuen IDs stapeln: Falls Kartei-Einträge existieren (Speicher geleert),
      // den ersten Eintrag wiederverwenden statt jedes Mal einen leeren Slot anzulegen.
      const id = idx.length > 0 ? idx[0].id : newSlotId();
      if (!idx.length) idx.push({ id: id, name: String((legacy && legacy.charaktername) || '') });
      setSlotIndex(idx);
      setActiveSlotId(id);
      try { writeSlot(id, legacy && typeof legacy === 'object' ? legacy : {}); } catch (e) { if (legacy) throw e; }
      localStorage.removeItem('dndChar');
    }

    function syncActiveName(name) {
      const idx = getSlotIndex();
      const id = getActiveSlotId();
      const entry = idx.find(s => s.id === id);
      const clean = String(name || '').trim();
      if (entry && entry.name !== clean) {
        entry.name = clean;
        setSlotIndex(idx);
        renderSlotOptions();
      }
    }

    function renderSlotOptions() {
      const sel = document.getElementById('charSlots');
      const active = getActiveSlotId();
      sel.innerHTML = '';
      getSlotIndex().forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name || 'Unbenannter Held';
        if (s.id === active) opt.selected = true;
        sel.appendChild(opt);
      });
    }

    /* Aktiven Slot ins Formular laden. Das Speichern dabei gleicht nur das Format an
     * und zählt nicht als Änderung, sonst würde jedes Öffnen in die Cloud schreiben. */
    let loadingSlot = false;
    function showActiveSlot() {
      loadingSlot = true;
      try {
        resetForm();
        load();
        updateCalcs();
        renderSlotOptions();
      } finally {
        loadingSlot = false;
      }
    }

    /* Vor einem Wechsel muss der aktuelle Stand sicher gespeichert sein. Ein gesperrter
     * (beschädigter) Slot lässt sich nie speichern und darf den Wechsel nicht verhindern. */
    function saveBeforeSwitch() {
      if (blockedSlot !== null && blockedSlot === getActiveSlotId()) return true;
      if (save()) return true;
      renderSlotOptions();
      uiToast('Der aktuelle Charakter ist noch nicht gespeichert. Bitte versuche es gleich noch einmal.', 'error');
      return false;
    }

    function switchSlot(id) {
      if (!id || id === getActiveSlotId() || !saveBeforeSwitch()) return;
      if (readSlotRaw(id) === null) { renderSlotOptions(); return; }
      setActiveSlotId(id);
      showActiveSlot();
    }

    function newSlot() {
      if (!saveBeforeSwitch()) return false;
      const id = newSlotId();
      try {
        writeSlot(id, {});
      } catch (err) {
        console.error('Neuer Charakter konnte nicht gespeichert werden:', err);
        uiAlert('Kein Speicherplatz mehr', 'Für einen neuen Charakter ist kein Platz. Sichere alte Charaktere als PDF oder JSON und lösche sie danach, oder entferne große Bilder.');
        return false;
      }
      const idx = getSlotIndex();
      idx.push({ id: id, name: '' });
      setSlotIndex(idx);
      setActiveSlotId(id);
      showActiveSlot();
      notifySyncChange(id);
      showPage(1);
      document.getElementById('charaktername').focus();
      return true;
    }

    /* Durchschnittswerte statt leerer Felder – sonst stünde überall −5. */
    function applyNewCharacterDefaults() {
      Object.values(attrMap).forEach(attrId => { document.getElementById(attrId).value = 10; });
      document.getElementById('stufe').value = 1;
      document.getElementById('bewegungsrate').value = 9;
    }

    /* true, solange nichts Persönliches eingetragen ist (nur Vorgabewerte). */
    function isBlankCharacter(data = collectData()) {
      const defaults = { stufe: '1', bewegungsrate: '9', 'rüstungstyp': 'Keine' };
      Object.values(attrMap).forEach(attrId => { defaults[attrId] = '10'; });
      return Object.keys(data).every(key => {
        const v = data[key];
        if (key === 'skillProfs' || key === 'savingThrowProfs') return Object.values(v).every(p => !p);
        if (v === false) return true;
        const text = String(v == null ? '' : v).replace(/<(?!img)[^>]*>|&nbsp;/g, '').trim();
        return text === '' || text === '0' || text === defaults[key];
      });
    }

    async function deleteSlot() {
      const id = getActiveSlotId();
      const entry = getSlotIndex().find(s => s.id === id);
      if (!entry) return;
      const ok = await uiDialog({
        title: `„${entry.name || 'Unbenannter Held'}“ löschen?`,
        text: 'Der Charakter wird endgültig entfernt' + (window.__cloudSync && window.__cloudSync.enabled ? ' – auch in der Cloud und auf deinen anderen Geräten' : '') + '. Sichere ihn vorher als PDF, wenn du ihn behalten möchtest.',
        actions: [
          { label: 'Abbrechen', value: false, kind: 'inactive', focus: true },
          { label: 'Endgültig löschen', value: true },
        ],
      });
      if (!ok) return;
      if (!getSlotIndex().some(s => s.id === id)) return;
      localStorage.removeItem('dndBad_' + id);
      if (window.__cloudSync) window.__cloudSync.onLocalDelete(id);
      removeSlot(id);
      uiToast(`„${entry.name || 'Unbenannter Held'}“ wurde gelöscht.`, 'info');
    }

    /* Slot nur auf diesem Gerät entfernen. Es bleibt immer mindestens ein Charakter übrig. */
    function removeSlot(id) {
      localStorage.removeItem(slotKeyOf(id));
      const rest = getSlotIndex().filter(s => s.id !== id);
      if (rest.length === 0) {
        const nid = newSlotId();
        writeSlot(nid, {});
        rest.push({ id: nid, name: '' });
      }
      setSlotIndex(rest);
      if (getActiveSlotId() === id) {
        setActiveSlotId(rest[0].id);
        showActiveSlot();
      } else {
        renderSlotOptions();
      }
    }

    function resetForm() {
      document.querySelectorAll(SHEET_FIELDS).forEach(el => {
        if (el.type === 'checkbox') el.checked = false;
        else if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else if (el.isContentEditable) el.innerHTML = '';
        else el.value = '';
      });
      Object.keys(IMAGE_FIELDS).forEach(key => setImage(key, ''));
      resetInvRows();
      skillProfs = normalizeSkillProfs();
      savingThrowProfs = normalizeSavingThrowProfs();
      document.getElementById('inspiration-box').classList.remove('active');
      document.getElementById('rw-result').textContent = '–';
    }

    /* Verkleinert die Bilder in data; true, wenn sich etwas geändert hat. Nur bei deutlichem
     * Gewinn, sonst würde ein Bild bei jedem Laden erneut verlustbehaftet gespeichert. */
    async function shrinkDataImages(data, maxDim, quality) {
      let changed = false;
      for (const key of Object.keys(IMAGE_FIELDS)) {
        if (typeof data[key] !== 'string' || !data[key].startsWith('data:image')) continue;
        const small = await compressDataUrl(data[key], maxDim, quality);
        if (small && small.length < data[key].length * 0.8) { data[key] = small; changed = true; }
      }
      return changed;
    }

    async function freeSpaceFromOtherSlots(activeId) {
      const idx = getSlotIndex();
      for (const s of idx) {
        if (s.id === activeId) continue;
        const raw = readSlotRaw(s.id);
        if (!raw || !raw.includes('data:image')) continue;
        let d;
        try { d = JSON.parse(raw); } catch (e) { continue; }
        await shrinkDataImages(d, 1000, 0.8);
        try { writeSlot(s.id, d); } catch (e) { /* weiter mit nächstem Slot */ }
      }
    }

    function finalSaveFailureAlert(err) {
      announceSave('error');
      console.error('Speichern fehlgeschlagen:', err);
      if (!saveWarned) {
        saveWarned = true;
        uiAlert('Speichern nicht möglich', 'Der Speicher des Browsers ist voll oder gesperrt. Sichere deine Charaktere jetzt als PDF oder JSON, damit nichts verloren geht. Danach kannst du alte Charaktere löschen oder große Bilder entfernen.');
      }
    }

    let shrinkAlertShown = false;

    /* Ein neuerer Speichervorgang (oder ein Slot-Wechsel, der ebenfalls speichert) macht
     * diesen Versuch überflüssig, erkennbar an saveSeq. */
    async function recoverAndRetrySave(id, data, seq, err) {
      console.warn('Speichern fehlgeschlagen, starte Rettungskaskade:', err);
      const retry = () => {
        if (seq !== saveSeq) return true;
        try {
          writeSlot(id, data);
          syncActiveName(data.charaktername);
          saveWarned = false;
          announceSave('saved');
          notifySyncChange(id);
          return true;
        } catch (e) { return false; }
      };
      if (await shrinkDataImages(data, 1000, 0.8) && retry()) {
        if (seq !== saveSeq) return;
        Object.keys(IMAGE_FIELDS).forEach(key => setImage(key, data[key]));
        if (!shrinkAlertShown) {
          shrinkAlertShown = true;
          uiToast('Große Bilder wurden automatisch verkleinert, damit alles gespeichert werden kann.', 'info');
        }
        return;
      }
      await freeSpaceFromOtherSlots(id);
      if (!retry()) finalSaveFailureAlert(err);
    }

    function ensureActiveSlot() {
      let id = getActiveSlotId();
      if (!id || readSlotRaw(id) === null) {
        migrateStorage();
        renderSlotOptions();
        id = getActiveSlotId();
      }
      return id;
    }

    function announceSave(state) {
      document.dispatchEvent(new CustomEvent('dnd-save', { detail: state }));
    }

    let saveSeq = 0;
    function save() {
      const id = ensureActiveSlot();
      if (id && id === blockedSlot) {
        finalSaveFailureAlert(new DOMException('', 'QuotaExceededError'));
        return false;
      }
      const data = collectData();
      const before = readSlotRaw(id);
      const seq = ++saveSeq;
      try {
        writeSlot(id, data);
        syncActiveName(data.charaktername);
      } catch (err) {
        recoverAndRetrySave(id, data, seq, err);
        return false;
      }
      saveWarned = false;
      announceSave('saved');
      if (!loadingSlot && readSlotRaw(id) !== before) notifySyncChange(id);
      return true;
    }

    let blockedSlot = null;

    function load() {
      const id = getActiveSlotId();
      blockedSlot = null;
      let data;
      try {
        const saved = readSlotRaw(id);
        if (saved === null) return;
        data = JSON.parse(saved);
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('kein Objekt');
      } catch (err) {
        setDamagedAside();
        if (readSlotRaw(id) !== null) { blockedSlot = id; return; } // nicht sicherbar: nie überschreiben
        migrateStorage();
        renderSlotOptions();
        return load();
      }
      if (!Object.keys(data).length) applyNewCharacterDefaults();
      applyData(data);
      shrinkLargeImagesAsync(id);
    }

    function setImage(key, dataUrl) {
      const src = typeof dataUrl === 'string' ? dataUrl : '';
      const preview = document.getElementById(key + 'Preview');
      document.getElementById(key).value = src;
      document.getElementById(key + 'Remove').disabled = !src;
      const content = document.createElement(src ? 'img' : 'span');
      if (src) { content.src = src; content.alt = IMAGE_FIELDS[key].alt; }
      else content.textContent = IMAGE_FIELDS[key].empty;
      preview.replaceChildren(content);
    }

    function compressDataUrl(dataUrl, maxDim, quality) {
      return new Promise(resolve => {
        const img = new Image();
        img.onload = () => {
          try {
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * scale));
            c.height = Math.max(1, Math.round(img.height * scale));
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#fff'; // JPEG kennt keine Transparenz, sonst würde der Grund schwarz
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', quality));
          } catch (e) { resolve(null); }
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      });
    }

    function compressImageFile(file, maxDim, quality) {
      return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) { reject(new Error('Bitte eine Bilddatei auswählen.')); return; }
        if (file.size > 15 * 1024 * 1024) { reject(new Error('Bild ist zu groß (max 15 MB).')); return; }
        const reader = new FileReader();
        reader.onload = (e) => resolve(compressDataUrl(e.target.result, maxDim, quality));
        reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
        reader.readAsDataURL(file);
      });
    }

    async function shrinkLargeImagesAsync(id) {
      const raw = readSlotRaw(id);
      if (!raw || raw.length < 1000000) return;
      const before = JSON.parse(raw);
      const small = { ...before };
      if (!await shrinkDataImages(small, 1200, 0.85)) return;
      // Frischen Stand lesen, damit zwischenzeitliche Eingaben nicht überschrieben werden
      const rawNow = readSlotRaw(id);
      if (!rawNow) return;
      const fresh = JSON.parse(rawNow);
      Object.keys(IMAGE_FIELDS).forEach(key => {
        if (fresh[key] !== before[key]) return;
        fresh[key] = small[key];
        if (id === getActiveSlotId()) setImage(key, small[key]);
      });
      try { writeSlot(id, fresh); } catch (e) { console.error('Automatische Bildverkleinerung fehlgeschlagen:', e); }
    }

    async function importImage(key, event) {
      const file = event.target.files[0];
      const id = getActiveSlotId();
      event.target.value = '';
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 1200, 0.85);
        if (!dataUrl) throw new Error('Bild konnte nicht verarbeitet werden.');
        if (id !== getActiveSlotId()) throw new Error('Der Charakter wurde gewechselt. Bitte wähle das Bild noch einmal aus.');
        setImage(key, dataUrl);
        save();
      } catch (err) {
        uiToast(err.message, 'error');
      }
    }

    function clearImage(key) {
      setImage(key, '');
      save();
    }

    /* Alle abgeleiteten Werte an einer Stelle, für Bogen und PDF. d: Werte nach Feld-ID. */
    function deriveStats(d) {
      const int = key => parseInt(d[key], 10) || 0;
      const attrs = {}, mods = {};
      Object.keys(attrMap).forEach(k => { attrs[k] = int(attrMap[k]); mods[k] = getMod(attrs[k]); });
      const lvl = Math.min(20, Math.max(1, int('stufe')));
      const prof = getProf(lvl);
      const armor = armorData[d['rüstungstyp']] || armorData['Keine'];
      const dex = armor.dexCap === null ? mods.GES : armor.dexCap === 0 ? 0 : Math.min(mods.GES, armor.dexCap);
      const spellAttr = resolveAttrKey(d.zaubattr);
      // profLevel: 0 nicht geübt, 1 geübt, 2 Expertise
      const check = (attr, profLevel) => mods[attr] + prof * profLevel;
      return {
        attrs, mods, lvl, prof, check,
        init: mods.GES + int('initiative'),
        ac: baseAc + armor.bonus + dex + (d.schild ? 2 : 0) + int('ac'),
        spellDc: 8 + prof + (spellAttr ? mods[spellAttr] : 0),
        passivePerception: 10 + check('WEI', skillProfs['Wahrnehmung']),
      };
    }

    function updateCalcs() {
      const d = { schild: document.getElementById('schild').checked };
      [...Object.values(attrMap), 'stufe', 'initiative', 'rüstungstyp', 'ac', 'zaubattr']
        .forEach(id => { d[id] = document.getElementById(id).value; });
      const s = deriveStats(d);

      Object.keys(s.mods).forEach(k => { document.getElementById('mod-' + k).textContent = fmtMod(s.mods[k]); });
      if (String(s.lvl) !== d.stufe) document.getElementById('stufe').value = s.lvl;
      document.getElementById('prof-bonus').textContent = '+' + s.prof;
      document.getElementById('initiative-display').value = fmtMod(s.init);
      document.getElementById('ac-auto').value = s.ac;
      document.getElementById('auto-zaubsg').value = s.spellDc;
      document.getElementById('passive-perc').textContent = s.passivePerception;

      fertigkeiten.forEach(({ name, attr }) => {
        updateCheckRow(document.getElementById(`skill-${name}`), name, skillProfs[name], s.check(attr, skillProfs[name]));
      });
      savingThrows.forEach(({ name, attr }) => {
        updateCheckRow(document.getElementById(`savingthrow-${attr}`), name, savingThrowProfs[attr], s.check(attr, savingThrowProfs[attr]));
      });

      save();
    }

    function toggleSkill(name) {
      skillProfs[name] = (skillProfs[name] + 1) % 3;
      updateCalcs();
    }

    function toggleSavingThrow(attr) {
      savingThrowProfs[attr] = (savingThrowProfs[attr] + 1) % 3;
      updateCalcs();
    }

    function rollSavingThrow(attr) {
      const mod = parseInt(document.getElementById(`savingthrow-${attr}`).dataset.mod, 10);
      const { roll, total } = rollCheck(`Rettungswurf ${attr}`, mod);
      document.getElementById('rw-result').textContent = `${attr}: ${roll} ${fmtMod(mod)} = ${total}`;
    }

    /* ---- Proben direkt vom Bogen würfeln ---- */
    function rollCheck(label, mod) {
      const roll = 1 + Math.floor(Math.random() * 20);
      const total = roll + mod;
      uiRollToast(label, roll, mod);
      pushDiceLog(`${label}: W20 [${roll}] ${mod < 0 ? '−' : '+'} ${Math.abs(mod)} = ${total}`);
      return { roll, total };
    }

    function rollSkill(name) {
      const row = document.getElementById(`skill-${name}`);
      rollCheck(name, parseInt(row.dataset.mod, 10) || 0);
    }

    function rollAttribute(attr) {
      const value = parseInt(document.getElementById(attrMap[attr]).value) || 0;
      rollCheck(`${savingThrows.find(s => s.attr === attr).name}-Probe`, getMod(value));
    }

    function rollInitiative() {
      rollCheck('Initiative', parseInt(document.getElementById('initiative-display').value, 10) || 0);
    }

    /* Zeile für Fertigkeit/Rettungswurf: einmal aufbauen, danach nur Werte
     * aktualisieren – so bleibt der Tastaturfokus beim Umschalten erhalten.
     * Der Klick auf den Umschalter läuft über das onclick der ganzen Zeile. */
    function buildCheckRow(row, name, attr, onRoll) {
      row.innerHTML = `
        <button type="button" class="skill-toggle"><span class="dot"></span><span class="skill-name">${name}</span></button>
        <span class="skill-expert">Expertise</span>
        <span class="skill-attr">${attr}</span>
        <span class="skill-bonus"></span>
        <button type="button" class="skill-roll" aria-label="${name} würfeln" title="${name} würfeln">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="m12 7 5 8.5H7z"/></svg>
        </button>`;
      row.querySelector('.skill-roll').onclick = (e) => { e.stopPropagation(); onRoll(); };
    }

    function updateCheckRow(row, name, profLevel, mod) {
      const state = ['nicht geübt', 'geübt', 'Expertise'][profLevel];
      row.dataset.mod = mod;
      row.querySelector('.dot').classList.toggle('checked', profLevel >= 1);
      row.querySelector('.skill-expert').classList.toggle('active', profLevel === 2);
      row.querySelector('.skill-bonus').textContent = fmtMod(mod);
      const toggle = row.querySelector('.skill-toggle');
      toggle.setAttribute('aria-label', `${name}, ${state}`);
      toggle.title = `${state} – klicken zum Umschalten`;
    }

    function longRest() {
      const max = parseInt(document.getElementById('tpmax').value, 10) || 0;
      if (max <= 0) { uiToast('Trage zuerst deine maximalen Trefferpunkte ein.', 'info'); return; }
      document.getElementById('tpakt').value = max;
      document.getElementById('tptemp').value = 0;
      save();
      uiToast('Lange Rast: Trefferpunkte sind wieder voll.');
    }

    function toggleInspiration() {
      const box = document.getElementById('inspiration-box');
      box.setAttribute('aria-pressed', String(box.classList.toggle('active')));
      save();
    }

    /* Was sync.js vom Bogen braucht. */
    window.__dndLocal = {
      readSlotRaw, writeSlot, getSlotIndex, setSlotIndex, newSlotId, removeSlot,
      getActiveSlotId, setActiveSlotId, renderSlotOptions, showActiveSlot, isBlankCharacter,
    };

    /* Meldet eine lokale Änderung an sync.js; ohne Anmeldung merkt es sie sich nur. */
    function notifySyncChange(id) {
      if (window.__cloudSync) window.__cloudSync.onLocalChange(id);
    }

    