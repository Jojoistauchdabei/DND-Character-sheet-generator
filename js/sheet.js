/* sheet – aus index.html ausgelagert, Verhalten unveraendert. */

    /* Inventar-Zeilen wachsen mit: sobald eine Zeile belegt ist, hängt unten
       automatisch eine neue leere Zeile an (bis maximal INV_MAX_ROWS). */
    const INV_MIN_ROWS = 10;
    const INV_MAX_ROWS = 60;
    let invRowCount = 0;

    function invFieldFilled(el) {
      return !!el && String(el.value).trim() !== '';
    }

    function invRowFilled(i) {
      return invFieldFilled(document.getElementById('inv-name-' + i))
        || invFieldFilled(document.getElementById('inv-anz-' + i))
        || invFieldFilled(document.getElementById('inv-gew-' + i));
    }

    function appendInvRow(i) {
      const invList = document.getElementById('inventar-list');
      if (!invList) return;
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--border-light)';
      tr.innerHTML = `
          <td style="padding: 2px;"><input type="text" id="inv-name-${i}" onchange="save()" style="border: none; background: var(--field-bg); border-bottom: 1px solid var(--border); width: 100%;"></td>
          <td style="padding: 2px; text-align: center; width: 40px;"><input type="number" id="inv-anz-${i}" min="0" onchange="save()" style="width: 100%; border: none; background: var(--field-bg); border-bottom: 1px solid var(--border); text-align: center;"></td>
          <td style="padding: 2px; text-align: center; width: 70px;">
            <div class="weight-field">
              <input type="number" id="inv-gew-${i}" step="0.1" min="0" onchange="save()" style="width: 100%; border: none; background: var(--field-bg); border-bottom: 1px solid var(--border); text-align: center;">
            </div>
          </td>
        `;
      invList.appendChild(tr);
      invRowCount++;
    }

    function ensureInvRows(count) {
      const target = Math.max(INV_MIN_ROWS, Math.min(INV_MAX_ROWS, count));
      while (invRowCount < target) appendInvRow(invRowCount);
    }

    function setInvRowCount(count) {
      const invList = document.getElementById('inventar-list');
      if (!invList) return;
      const target = Math.max(INV_MIN_ROWS, Math.min(INV_MAX_ROWS, count));
      while (invRowCount > target && invList.lastElementChild) {
        invList.removeChild(invList.lastElementChild);
        invRowCount--;
      }
      while (invRowCount < target) appendInvRow(invRowCount);
    }

    function syncInvRows() {
      for (let i = invRowCount - 1; i >= 0; i--) {
        if (invRowFilled(i)) { ensureInvRows(i + 2); return; }
      }
      ensureInvRows(INV_MIN_ROWS);
    }

    function ensureInvRowsForData(data) {
      for (let i = INV_MAX_ROWS - 1; i >= 0; i--) {
        const belegt = ['inv-name-' + i, 'inv-anz-' + i, 'inv-gew-' + i].some(k => {
          const v = data[k];
          return v !== undefined && v !== null && String(v).trim() !== '';
        });
        if (belegt) { ensureInvRows(i + 2); return; }
      }
      ensureInvRows(INV_MIN_ROWS);
    }

    function firstFreeInvRow() {
      for (let i = 0; i < invRowCount; i++) {
        const el = document.getElementById('inv-name-' + i);
        if (el && !invFieldFilled(el)) return i;
      }
      return -1;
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
        { n: 1, t: 'Werte & Kampf' }, { n: 2, t: 'Herkunft' }, { n: 3, t: 'Zauber' }, { n: 4, t: 'Inventar' },
        { n: 'DM', t: 'DM-Modus', dm: true },
        { n: 'ADMIN', t: 'Admin' },
      ];
      pages.forEach(p => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">${navIcons[p.n]}</svg><span>${p.t}</span>`;
        btn.onclick = () => showPage(p.n);
        if (p.dm) btn.classList.add('dm-btn');
        if (p.n === 1) btn.classList.add('active');
        nav.appendChild(btn);
      });

      const skillList = document.getElementById('fertigkeiten-list');
      fertigkeiten.forEach(s => {
        const div = document.createElement('div');
        div.className = 'skill-item';
        div.id = `skill-${s.name}`;
        div.onclick = () => toggleSkill(s.name);
        skillList.appendChild(div);
      });

      const rwList = document.getElementById('rettungswuerfe-list');
      if (rwList) {
        savingThrows.forEach(s => {
          const div = document.createElement('div');
          div.className = 'skill-item';
          div.id = `savingthrow-${s.attr}`;
          div.onclick = () => toggleSavingThrow(s.attr);
          rwList.appendChild(div);
        });
      }
      for (let i = 0; i < 10; i++) {
        const div = document.createElement('div');
        div.style.marginBottom = '4px';
        const input = document.createElement('input');
        input.type = 'text';
        input.id = `zauber-trick-${i}`;
        input.onchange = () => save();
        div.appendChild(input);
        document.getElementById('zaubertricks-list').appendChild(div);
      }

      [1, 2, 3, 4, 5, 6].forEach(lvl => {
        const list = document.getElementById(`zauber${lvl}-list`);
        const count = lvl === 1 || lvl === 2 || lvl === 3 || lvl === 4 || lvl === 5 ? 12 : 12;
        for (let i = 0; i < count; i++) {
          const div = document.createElement('div');
          div.style.marginBottom = '4px';
          const input = document.createElement('input');
          input.type = 'text';
          input.id = `zauber-${lvl}-${i}`;
          input.onchange = () => save();
          div.appendChild(input);
          list.appendChild(div);
        }
      });

      const invList = document.getElementById('inventar-list');
      setInvRowCount(INV_MIN_ROWS);
      if (invList) invList.addEventListener('input', syncInvRows);

      attachDatalist('klasse', klassen);
      attachDatalist('volk', völker);
      attachDatalist('hintergrund', hintergründe);
      attachDatalist('zaubattr', ['STR', 'GES', 'KON', 'INT', 'WEI', 'CHA']);

      document.addEventListener('input', (e) => {
        const el = e.target;
        if (!el || !el.id || el.id === 'importFile' || el.id === 'importPdfFile') return;
        if (el.closest && el.closest('#pageDM')) return;
        if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'number'))) {
          save();
        }
      });

      window.addEventListener('storage', (e) => {
        // Anderer Tab hat den beschädigten Charakter wiederhergestellt: neu laden statt überschreiben.
        const restored = e.key === SYNC_META_KEY && waitingSlot !== null
          && waitingSlot === getActiveSlotId() && !isWaitingForCloud(waitingSlot);
        if (e.key === SLOT_ACTIVE_KEY || e.key === null || restored) {
          resetForm();
          load();
          updateCalcs();
          renderSlotOptions();
        }
      });

      migrateStorage();
      renderSlotOptions();

      load();
      updateCalcs();
    }

    function attachDatalist(inputId, values) {
      const input = document.getElementById(inputId);
      if (!input) return;
      const dl = document.createElement('datalist');
      dl.id = inputId + '-optionen';
      values.forEach(v => {
        const opt = document.createElement('option');
        opt.value = v;
        dl.appendChild(opt);
      });
      document.body.appendChild(dl);
      input.setAttribute('list', dl.id);
    }

    function showPage(n) {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      const target = document.getElementById(n === 'DM' ? 'pageDM' : 'page' + n);
      if (target) target.classList.add('active');
      const pageBtns = [...document.querySelectorAll('#nav > button')];
      pageBtns.forEach(b => b.classList.remove('active'));
      const order = [1,2,3,4,'DM','ADMIN'];
      const idx = order.indexOf(n);
      if (pageBtns[idx]) pageBtns[idx].classList.add('active');
      if (n === 'DM') initDM();
      if (n === 'ADMIN') loadAdminStats();
    }

    function collectData() {
      const data = {};
      document.querySelectorAll('#page1 input, #page1 textarea, #page1 select, #page1 .rich-field, #page2 input, #page2 textarea, #page2 select, #page2 .rich-field, #page3 input, #page3 textarea, #page3 select, #page4 input, #page4 textarea, #page4 select').forEach(el => {
        if (el.id && el.id !== 'importFile' && el.id !== 'importPdfFile' && el.id !== 'charSlots' && el.id !== 'initiative-display' && el.id !== 'auto-zaubsg' && el.id !== 'passive-perc' && el.id !== 'ac-auto') {
          if (el.type === 'checkbox') {
            data[el.id] = el.checked;
          } else if (el.isContentEditable) {
            data[el.id] = typeof sanitizeRichHtml === 'function' ? sanitizeRichHtml(el.innerHTML) : el.innerHTML;
          } else {
            data[el.id] = el.value;
          }
        }
      });
      data.skillProfs = skillProfs;
      data.savingThrowProfs = savingThrowProfs;
      data.inspiration = document.getElementById('inspiration-box').classList.contains('active');
      return data;
    }

     function applyData(data) {
       if (!data || typeof data !== 'object') return;
       if (data.skillProfs) {
        skillProfs = normalizeSkillProfs(data.skillProfs);
      }
      if (data.savingThrowProfs) {
        savingThrowProfs = normalizeSavingThrowProfs(data.savingThrowProfs);
      }
      setAussehenBild('');
      setKarteBild('');
      ensureInvRowsForData(data);
      Object.keys(data).forEach(key => {
        if (key === 'skillProfs' || key === 'charSlots') return;
        if (key === 'aussehenBild') {
          setAussehenBild(data[key]);
          return;
        }
        if (key === 'karteBild') {
          setKarteBild(data[key]);
          return;
        }
        const el = document.getElementById(key);
        if (el) {
          if (el.type === 'checkbox') {
            const v = data[key];
            el.checked = (v === true || v === 'true' || v === 1 || v === '1');
          } else if (el.isContentEditable) {
            el.innerHTML = typeof sanitizeRichHtml === 'function' ? sanitizeRichHtml(data[key]) : (data[key] || '');
          } else {
            el.value = data[key];
          }
        }
      });
      if (data.inspiration !== undefined && data.inspiration !== null) {
        const v = data.inspiration;
        document.getElementById('inspiration-box').classList.toggle('active', v === true || v === 'true' || v === 1 || v === '1');
      }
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

    /* ---- Beschädigte Charaktere --------------------------------------------
     * Der unlesbare Text wandert in eine Sicherung, der Slot wird '{}' und sein
     * Zeitstempel in den Sync-Metadaten wird '' ("wartet auf die Cloud"). Solange er
     * wartet, lädt sync.js ihn nicht hoch, und jede Cloud-Version gilt als neuer.
     * Das Präfix ist kürzer als SLOT_PREFIX, damit es auch bei vollem Speicher passt. */
    const BACKUP_PREFIX = 'dndBad_';
    const SYNC_META_KEY = 'dndCloudMeta';
    let waitingSlot = null;   // Slot im Formular, der beim Laden auf die Cloud wartete
    let untouchedForm = null; // Inhalt des leeren Formulars, solange nichts eingegeben wurde
    let unrescued = null;     // Slot, dessen beschädigter Text noch nicht gesichert werden konnte

    function isDamaged(raw) {
      if (raw === null) return false;
      try {
        const d = JSON.parse(raw);
        return !d || typeof d !== 'object' || Array.isArray(d);
      } catch (e) { return true; }
    }
    /* Höchstens zwei je Charakter: die erste (meist die wertvollste) und die neueste. */
    function backupKeysOf(id) { return [BACKUP_PREFIX + id, BACKUP_PREFIX + id + '~']; }
    function removeBackups(id) { backupKeysOf(id).forEach(k => localStorage.removeItem(k)); }
    function readSyncMeta() {
      try { return JSON.parse(localStorage.getItem(SYNC_META_KEY)) || {}; } catch (e) { return {}; }
    }
    function isWaitingForCloud(id) { return (readSyncMeta().slots || {})[id] === ''; }

    /* Liefert false, wenn der Slot beschädigt ist und nicht gesichert werden konnte;
     * dann ist alles unverändert. */
    function rescueDamagedSlot(id) {
      const raw = readSlotRaw(id);
      if (!isDamaged(raw)) return true;
      const [first, latest] = backupKeysOf(id);
      const kept = localStorage.getItem(first);
      const key = kept === null || kept === raw ? first : latest;
      const before = [key, SYNC_META_KEY].map(k => [k, localStorage.getItem(k)]);
      try {
        localStorage.removeItem(slotKeyOf(id)); // erst Platz schaffen
        localStorage.setItem(key, raw);
        writeSlot(id, {});
        const meta = readSyncMeta();
        meta.slots = meta.slots || {};
        meta.slots[id] = '';
        localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
        return true;
      } catch (e) {
        localStorage.removeItem(key);
        localStorage.setItem(slotKeyOf(id), raw);
        before.forEach(([k, v]) => { if (v !== null) localStorage.setItem(k, v); });
        return false;
      }
    }

    function reportDamage(id) {
      const entry = getSlotIndex().find(s => s.id === id);
      const name = entry && entry.name ? ' „' + entry.name + '“' : '';
      setTimeout(() => alert('Die gespeicherten Daten des Charakters' + name + ' sind beschädigt und können nicht gelesen werden. '
        + 'Der beschädigte Text bleibt als Sicherung in diesem Browser erhalten. '
        + 'Liegt der Charakter in der Cloud, wird er von dort wiederhergestellt, sobald Anmeldung und Verbindung bestehen.'), 0);
    }

     function hasActiveCharacter() {
       const raw = readSlotRaw(getActiveSlotId());
       if (!raw) return false;
       try {
         const parsed = JSON.parse(raw);
         if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
         return Object.keys(parsed).length > 0;
       } catch (e) { return true; }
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
      const prevIdx = getSlotIndex();
      const id = prevIdx.length > 0 ? prevIdx[0].id : newSlotId();
      writeSlot(id, legacy && typeof legacy === 'object' ? legacy : {});
      if (!prevIdx.some(s => s.id === id)) prevIdx.push({ id: id, name: String((legacy && legacy.charaktername) || '') });
      setSlotIndex(prevIdx);
      setActiveSlotId(id);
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
      if (!sel) return;
      const active = getActiveSlotId();
      sel.innerHTML = '';
      getSlotIndex().forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name || '(unbenannt)';
        if (s.id === active) opt.selected = true;
        sel.appendChild(opt);
      });
    }

    function switchSlot(id) {
      if (!id || id === getActiveSlotId()) return;
      save();
      setActiveSlotId(id);
      resetForm();
      load();
      updateCalcs();
      renderSlotOptions();
    }

    function newSlot() {
      save();
      const id = newSlotId();
      try {
        writeSlot(id, {});
      } catch (err) {
        console.error('Neuer Charakter konnte nicht gespeichert werden:', err);
        alert('Kein Speicherplatz für einen neuen Charakter. Bitte alte Charaktere löschen, Bilder entfernen oder als JSON/PDF exportieren.');
        return;
      }
      const idx = getSlotIndex();
      idx.push({ id: id, name: '' });
      setSlotIndex(idx);
      setActiveSlotId(id);
      resetForm();
      updateCalcs();
      renderSlotOptions();
      notifySyncChange(id);
      document.getElementById('charaktername').focus();
    }

    function deleteSlot() {
      const idx = getSlotIndex();
      if (idx.length === 0) return;
      if (!window.confirm('Diesen Charakter wirklich löschen?')) return;
      const id = getActiveSlotId();
      localStorage.removeItem(slotKeyOf(id));
      removeBackups(id);
      if (window.__cloudSync) window.__cloudSync.onLocalDelete(id);
      const rest = idx.filter(s => s.id !== id);
      setSlotIndex(rest);
      if (rest.length === 0) {
        const nid = newSlotId();
        writeSlot(nid, {});
        rest.push({ id: nid, name: '' });
        setSlotIndex(rest);
      }
      setActiveSlotId(getSlotIndex()[0].id);
      resetForm();
      load();
      updateCalcs();
      renderSlotOptions();
    }

    function resetForm() {
      document.querySelectorAll('#page1 input, #page1 textarea, #page1 select, #page1 .rich-field, #page2 input, #page2 textarea, #page2 select, #page2 .rich-field, #page3 input, #page4 input').forEach(el => {
        if (el.id === 'importFile' || el.id === 'importPdfFile' || el.id === 'charSlots') return;
        if (el.type === 'checkbox') el.checked = false;
        else if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else if (el.isContentEditable) el.innerHTML = '';
        else el.value = '';
      });
      setAussehenBild('');
      setKarteBild('');
      setInvRowCount(INV_MIN_ROWS);
      skillProfs = normalizeSkillProfs();
      savingThrowProfs = normalizeSavingThrowProfs();
      document.getElementById('inspiration-box').classList.remove('active');
    }

    function shrinkDataImages(data) {
      return new Promise(resolve => {
        const keys = ['aussehenBild', 'karteBild'].filter(k => typeof data[k] === 'string' && data[k].startsWith('data:image'));
        if (!keys.length) { resolve(false); return; }
        Promise.all(keys.map(k => compressDataUrl(data[k], 1000, 0.8).then(nd => {
          if (nd && nd.length < data[k].length) { data[k] = nd; return true; }
          return false;
        }))).then(results => resolve(results.some(Boolean)));
      });
    }

    async function freeSpaceFromOtherSlots(activeId) {
      const idx = getSlotIndex();
      for (const s of idx) {
        if (s.id === activeId) continue;
        const raw = readSlotRaw(s.id);
        if (!raw || !raw.includes('data:image')) continue;
        let d;
        try { d = JSON.parse(raw); } catch (e) { continue; }
        await shrinkDataImages(d);
        try { writeSlot(s.id, d); } catch (e) { /* weiter mit nächstem Slot */ }
      }
    }

    function finalSaveFailureAlert(err) {
      console.error('Speichern fehlgeschlagen:', err);
      if (!saveWarned) {
        saveWarned = true;
        alert('Speichern fehlgeschlagen (' + err.name + '). Der Browser-Speicher ist voll oder gesperrt. Bitte alle Charaktere als JSON/PDF exportieren, alte Charaktere löschen und den Browser-Cache für diese Seite leeren.');
      }
    }

    let shrinkAlertShown = false;

    function syncImageInputsFrom(data) {
      const a = document.getElementById('aussehenBild');
      const k = document.getElementById('karteBild');
      if (a && typeof data.aussehenBild === 'string' && a.value !== data.aussehenBild) a.value = data.aussehenBild;
      if (k && typeof data.karteBild === 'string' && k.value !== data.karteBild) k.value = data.karteBild;
    }

    async function recoverAndRetrySave(id, data, err) {
      console.warn('Speichern fehlgeschlagen, Starte Rettungskaskade:', err && err.name);
      const versucheSchreiben = () => {
        try {
          writeActiveSlot(id, data);
          syncActiveName(data.charaktername);
          saveWarned = false;
          return true;
        } catch (e) { return false; }
      };
      const verkleinert = await shrinkDataImages(data);
      if (verkleinert && versucheSchreiben()) {
        syncImageInputsFrom(data);
        if (!shrinkAlertShown) {
          shrinkAlertShown = true;
          alert('Die Bilder dieses Charakters waren sehr groß und wurden einmalig automatisch verkleinert – Speichern funktioniert wieder.');
        }
        return;
      }
      localStorage.removeItem('dndChar');
      if (versucheSchreiben()) return;
      await freeSpaceFromOtherSlots(id);
      if (versucheSchreiben()) return;
      finalSaveFailureAlert(new DOMException('QuotaExceededError', 'QuotaExceededError'));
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

    /* Beschädigten Text nie überschreiben, bevor er gesichert ist. */
    function writeActiveSlot(id, data) {
      if (unrescued === id) {
        if (!rescueDamagedSlot(id)) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        unrescued = null;
      }
      writeSlot(id, data);
    }

    function save() {
      const id = ensureActiveSlot();
      const data = collectData();
      if (waitingSlot === id && untouchedForm !== null) {
        // Das leere Formular eines beschädigten Charakters ist keine Eingabe.
        const form = JSON.stringify(data);
        if (untouchedForm === '') untouchedForm = form;
        if (untouchedForm === form) return;
        untouchedForm = null;
      }
      try {
        if (id) writeActiveSlot(id, data);
        syncActiveName(data.charaktername);
        saveWarned = false;
      } catch (err) {
        recoverAndRetrySave(id, data, err);
      }
      notifySyncChange(id);
    }

    function load() {
      const id = getActiveSlotId();
      waitingSlot = untouchedForm = unrescued = null;
      const damaged = isDamaged(readSlotRaw(id));
      if (damaged) {
        console.warn('Gespeicherte Charakterdaten sind beschädigt.');
        if (!rescueDamagedSlot(id)) unrescued = id;
        reportDamage(id);
      }
      if (damaged || isWaitingForCloud(id)) {
        waitingSlot = id;
        // Der erste save() danach (aus updateCalcs) merkt sich das leere Formular.
        if (damaged || readSlotRaw(id) === '{}') untouchedForm = '';
        if (window.__cloudSync) window.__cloudSync.restoreFromCloud();
      }
      const saved = readSlotRaw(id);
      if (!saved || unrescued === id) return;
      applyData(JSON.parse(saved));
      shrinkLargeImagesAsync(id);
    }

    function setAussehenBild(dataUrl) {
      const hidden = document.getElementById('aussehenBild');
      const preview = document.getElementById('aussehenBildPreview');
      const removeBtn = document.getElementById('aussehenBildRemove');
      if (hidden) hidden.value = dataUrl || '';
      if (!preview) return;
      preview.innerHTML = '';
      if (dataUrl) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = 'Aussehen Bild';
        preview.appendChild(img);
        if (removeBtn) removeBtn.disabled = false;
      } else {
        const span = document.createElement('span');
        span.textContent = 'Kein Bild';
        preview.appendChild(span);
        if (removeBtn) removeBtn.disabled = true;
      }
    }

    function setKarteBild(dataUrl) {
      const hidden = document.getElementById('karteBild');
      const preview = document.getElementById('karteBildPreview');
      const removeBtn = document.getElementById('karteBildRemove');
      if (hidden) hidden.value = dataUrl || '';
      if (!preview) return;
      preview.innerHTML = '';
      if (dataUrl) {
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = 'Karte Bild';
        preview.appendChild(img);
        if (removeBtn) removeBtn.disabled = false;
      } else {
        const span = document.createElement('span');
        span.textContent = 'Keine Karte';
        preview.appendChild(span);
        if (removeBtn) removeBtn.disabled = true;
      }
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
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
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

    function shrinkLargeImagesAsync(id) {
      const raw = readSlotRaw(id);
      if (!raw || raw.length < 1000000) return;
      let data;
      try { data = JSON.parse(raw); } catch (e) { return; }
      const originals = {};
      const jobs = [];
      ['aussehenBild', 'karteBild'].forEach(k => {
        if (typeof data[k] === 'string' && data[k].startsWith('data:image')) {
          originals[k] = data[k];
          jobs.push(compressDataUrl(data[k], 1200, 0.85).then(nd => ({ key: k, nd })));
        }
      });
      if (!jobs.length) return;
      Promise.all(jobs).then(results => {
        // Frischen Stand lesen, damit zwischenzeitliche Eingaben nicht überschrieben werden
        const rawNow = readSlotRaw(id);
        if (!rawNow) return;
        let fresh;
        try { fresh = JSON.parse(rawNow); } catch (e) { return; }
        let changed = false;
        results.forEach(({ key, nd }) => {
          if (!nd) return;
          if (fresh[key] === originals[key] && nd.length < originals[key].length) {
            fresh[key] = nd;
            changed = true;
          }
        });
        if (!changed) return;
        try { writeSlot(id, fresh); } catch (e) { console.error('Automatische Bildverkleinerung fehlgeschlagen:', e); }
      });
    }

    function importAussehenBild(event) {
      const file = event.target.files[0];
      if (!file) return;
      compressImageFile(file, 1200, 0.85).then(dataUrl => {
        if (!dataUrl) throw new Error('Bild konnte nicht verarbeitet werden.');
        setAussehenBild(dataUrl);
        save();
      }).catch(err => alert(err.message)).finally(() => { event.target.value = ''; });
    }

    function importKarteBild(event) {
      const file = event.target.files[0];
      if (!file) return;
      compressImageFile(file, 1200, 0.85).then(dataUrl => {
        if (!dataUrl) throw new Error('Bild konnte nicht verarbeitet werden.');
        setKarteBild(dataUrl);
        save();
      }).catch(err => alert(err.message)).finally(() => { event.target.value = ''; });
    }

    function clearAussehenBild() {
      setAussehenBild('');
      const fileInput = document.getElementById('aussehenBildFile');
      if (fileInput) fileInput.value = '';
      save();
    }

    function clearKarteBild() {
      setKarteBild('');
      const fileInput = document.getElementById('karteBildFile');
      if (fileInput) fileInput.value = '';
      save();
    }

    function updateCalcs() {
      const attrs = {
        STR: parseInt(document.getElementById('stärke').value) || 0,
        GES: parseInt(document.getElementById('geschicklichkeit').value) || 0,
        KON: parseInt(document.getElementById('konstitution').value) || 0,
        INT: parseInt(document.getElementById('intelligenz').value) || 0,
        WEI: parseInt(document.getElementById('weisheit').value) || 0,
        CHA: parseInt(document.getElementById('charisma').value) || 0,
      };

      Object.keys(attrs).forEach(k => {
        document.getElementById('mod-' + k).textContent = fmtMod(getMod(attrs[k]));
      });

      const lvlInput = document.getElementById('stufe');
      const lvlRaw = parseInt(lvlInput.value);
      const lvl = Math.min(20, Math.max(1, lvlRaw || 1));
      if (lvl !== lvlRaw) lvlInput.value = lvl;
      document.getElementById('prof-bonus').textContent = '+' + getProf(lvl);

      const initBonus = parseInt(document.getElementById('initiative').value) || 0;
      document.getElementById('initiative-display').value = fmtMod(getMod(attrs.GES) + initBonus);

      const armorType = document.getElementById('rüstungstyp').value;
      const armor = armorData[armorType] || armorData["Keine"];
      const dexMod = getMod(attrs.GES);
      const dexAdd = armor.dexCap === null ? dexMod : (armor.dexCap === 0 ? 0 : Math.min(dexMod, armor.dexCap));
      const shieldBonus = document.getElementById('schild').checked ? 2 : 0;
      const acBonus = parseInt(document.getElementById('ac').value) || 0;
      const acAuto = baseAc + armor.bonus + dexAdd + shieldBonus + acBonus;
      document.getElementById('ac-auto').value = acAuto;

      const zaubAttrKey = resolveAttrKey(document.getElementById('zaubattr').value);
      const zaubMod = zaubAttrKey ? getMod(attrs[zaubAttrKey]) : 0;
      document.getElementById('auto-zaubsg').value = (8 + getProf(lvl) + zaubMod);

      const weiMod = getMod(attrs.WEI);
      const percProf = skillProfs['Wahrnehmung'] || 0;
      const percBonus = percProf === 2 ? getProf(lvl) * 2 : percProf === 1 ? getProf(lvl) : 0;
      document.getElementById('passive-perc').textContent = 10 + weiMod + percBonus;

      fertigkeiten.forEach(s => {
        const attrKey = s.attr;
        const profLevel = skillProfs[s.name] || 0;
        const profBonus = profLevel === 2 ? getProf(lvl) * 2 : profLevel === 1 ? getProf(lvl) : 0;
        const mod = getMod(attrs[attrKey]) + profBonus;
        const el = document.getElementById(`skill-${s.name}`);
        if (el) {
          const isProf = profLevel >= 1;
          const isExpert = profLevel === 2;
          el.innerHTML = `
            <div class="dot ${isProf ? 'checked' : ''}"></div>
            <div class="skill-name">${s.name}</div>
            <div class="skill-attr">(${s.attr})</div>
            <div class="skill-bonus">${fmtMod(mod)}</div>
            <div class="skill-expert ${isExpert ? 'active' : ''}">E</div>
          `;
        }
      });

      savingThrows.forEach(s => {
        const attrKey = s.attr;
        const profLevel = savingThrowProfs[attrKey] || 0;
        const profBonus = profLevel === 2 ? getProf(lvl) * 2 : profLevel === 1 ? getProf(lvl) : 0;
        const mod = getMod(attrs[attrKey]) + profBonus;
        const el = document.getElementById(`savingthrow-${attrKey}`);
        if (el) {
          const isProf = profLevel >= 1;
          const isExpert = profLevel === 2;
          el.innerHTML = `
            <div class="dot ${isProf ? 'checked' : ''}"></div>
            <div class="skill-name">${s.name}</div>
            <div class="skill-attr">(${s.attr})</div>
            <div class="skill-bonus">${fmtMod(mod)}</div>
            <div class="skill-expert ${isExpert ? 'active' : ''}">E</div>
            <button type="button" class="skill-roll" onclick="event.stopPropagation(); rollSavingThrow('${attrKey}')">🎲</button>
          `;
        }
      });

      save();
    }
    function toggleSkill(name) {
      const current = skillProfs[name] || 0;
      const next = (current + 1) % 3;
      skillProfs[name] = next;
      updateCalcs();
    }

    function toggleSavingThrow(attr) {
      const current = savingThrowProfs[attr] || 0;
      const next = (current + 1) % 3;
      savingThrowProfs[attr] = next;
      updateCalcs();
    }

    function rollSavingThrow(attr) {
      const lvl = Math.min(20, Math.max(1, parseInt(document.getElementById('stufe').value) || 1));
      const attrInputId = attrMap[attr];
      const attrValue = parseInt(document.getElementById(attrInputId).value) || 0;
      const profLevel = savingThrowProfs[attr] || 0;
      const profBonus = profLevel === 2 ? getProf(lvl) * 2 : profLevel === 1 ? getProf(lvl) : 0;
      const mod = getMod(attrValue) + profBonus;
      const roll = 1 + Math.floor(Math.random() * 20);
      const total = roll + mod;
      const el = document.getElementById('rw-result');
      if (el) el.textContent = `${attr}: ${roll} ${mod >= 0 ? '+' : ''}${mod} = ${total}`;
    }
    function longRest() {
      const max = document.getElementById('tpmax').value;
      const tpakt = document.getElementById('tpakt');
      const tptemp = document.getElementById('tptemp');
      if (tpakt) tpakt.value = max || 0;
      if (tptemp) tptemp.value = 0;
      save();
    }

    function toggleInspiration() {
      const box = document.getElementById('inspiration-box');
      box.classList.toggle('active');
      save();
    }

    /* ---- Sync-Anbindung (sync.js) ----------------------------------------
     * Die Brücke nach außen: sync.js läuft als ES-Modul und sieht weder die
     * `const`-Schlüssel hier noch Funktionen, die nicht explizit am `window`
     * hängen. Statt Schlüssel zu duplizieren, wird alles benannte übergeben.
     */
    window.__dndLocal = {
      SLOT_PREFIX, SLOT_INDEX_KEY, SLOT_ACTIVE_KEY,
      readSlotRaw, writeSlot, getSlotIndex, setSlotIndex,
      getActiveSlotId, setActiveSlotId, renderSlotOptions, load,
      rescueDamagedSlot, backupKeysOf, removeBackups,
    };

    /* Meldet eine lokale Änderung an das Sync-Modul. Ohne Anmeldung ist
     * __cloudSync nicht belegt – die App bleibt dann rein lokal. */
    function notifySyncChange(id) {
      if (window.__cloudSync && id) window.__cloudSync.onLocalChange(id);
    }

    