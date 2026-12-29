/* sync – Supabase-Anbindung: Accounts (E-Mail) + Cloud-Sync der Charakter-Slots.
 * Laeuft bewusst als klassisches Script (kein Build-Step) und haelt die App
 * funktionsfaehig, wenn der CDN-Ladevorgang fehlschlaegt (z.B. offline). */
(function () {
  'use strict';
  if (typeof supabase === 'undefined') return;
  if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined') return;
  const L = window.__dndLocal;
  if (!L) return;

  const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  window.__supabase = client;
  const META_KEY = 'dndCloudMeta';
  const PUSH_DEBOUNCE_MS = 2500;
  const PUSH_TIMEOUT_MS = 60000; // plus 1 s je 10.000 Zeichen

  let user = null;
  let pushTimer = null;
  let flushing = null; // AbortSignal des laufenden Durchgangs
  let nextPushAt = 0; // erste Aenderung waehrend des Durchgangs + 2,5 s
  let dmDirty = false;
  let channel = null;
  let dmEcho = null;
  const dirty = new Set();
  const ownEcho = new Map();
  const ownDeleteEcho = new Map();
  /* Was wir ueber die Cloud wissen, je Slot (und DM, '#' kommt in Slot-IDs nicht vor):
   *   known  Inhalt, der sicher in der Cloud steht (sonst null: im Zweifel hochladen)
   *   rev    zaehlt Upload-Start, Upload-Ende und fremde Aenderungen, wird nie zurueckgesetzt
   *   open   laufende Uploads (auch ueber Abmelden hinweg), key: Inhalt des letzten
   * Regel: Eine Antwort (Upload oder Pull) setzt known nur, wenn rev seit dem Absenden
   * gleich blieb und kein anderer Upload laeuft. Nur im Speicher, nie speichern. */
  const DM = '#dm';
  const cloudState = new Map();

  function readMeta() {
    try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { return {}; }
  }
  function writeMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
  function markSlotUpdated(id, iso) {
    const m = readMeta();
    m.slots = m.slots || {};
    m.slots[id] = iso;
    writeMeta(m);
  }
  function markDmUpdated(iso) { const m = readMeta(); m.dm = iso; writeMeta(m); }
  function slotNameOf(raw) {
    try { return String((JSON.parse(raw) || {}).charaktername || ''); } catch (e) { return ''; }
  }
  function safeDmState() {
    try { return JSON.parse(localStorage.getItem('dndDM_HP') || '{}'); } catch (e) { return {}; }
  }
  function isDataObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  /* JSON mit sortierten Schluesseln, weil jsonb die Reihenfolge aendert. */
  function canon(v) {
    return JSON.stringify(v, (k, x) => isDataObject(x)
      ? Object.fromEntries(Object.keys(x).sort().map(q => [q, x[q]])) : x);
  }
  function contentKey(name, data) { return canon([String(name || ''), data]); }
  function localKey(id) {
    const raw = L.readSlotRaw(id);
    try {
      const data = JSON.parse(raw);
      return isDataObject(data) ? contentKey(slotNameOf(raw).slice(0, 120), data) : null;
    } catch (e) { return null; }
  }
  /* Fingerabdruck je Slot in dndCloudMeta: Konto + updated_at + SHA-256 des Inhalts, den genau
   * diese Zeilenversion in der Cloud hat. Veraltet nie falsch: passt etwas nicht, wird geladen. */
  async function sha(key) {
    try {
      const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
      return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return ''; }
  }
  async function rememberSum(id, uid, iso, key) {
    const old = (readMeta().sums || {})[id];
    if (!iso || (old && old.uid === uid && old.iso === iso)) return;
    const sum = await sha(key);
    const m = readMeta();
    if (!sum || +new Date((m.slots || {})[id]) !== +new Date(iso)) return; // inzwischen ueberholt
    if (!isDataObject(m.sums)) m.sums = {};
    m.sums[id] = { uid, iso, sum };
    writeMeta(m);
  }
  /* Zeile ohne data mit dem lokalen Stand vergleichen: 'same' (data wird aus dem gleichen lokalen
   * Inhalt ergaenzt), 'edited' (nur lokal geaendert) oder 'load' (Inhalt muss geladen werden). */
  async function compareRow(row) {
    const id = row.slot_id;
    const m = readMeta();
    const mark = (m.sums || {})[id];
    const key = localKey(id);
    if (!key || !mark || mark.uid !== user.id || !mark.iso || mark.iso !== row.updated_at
      || +new Date((m.slots || {})[id]) !== +new Date(row.updated_at)
      || !L.getSlotIndex().some(s => s.id === id)) return 'load';
    const sum = await sha(key);
    if (!sum) return 'load';
    if (sum !== mark.sum) return 'edited';
    row.data = JSON.parse(key)[1];
    return 'same';
  }
  function cloud(id) {
    if (!cloudState.has(id)) cloudState.set(id, { known: null, rev: 0, open: 0, key: null });
    return cloudState.get(id);
  }
  function forget(id) { const c = cloud(id); c.known = null; c.rev++; }
  function isOwnEcho(id, key) { const c = cloud(id); return c.open > 0 && c.key === key; }
  async function upload(id, key, query) {
    const c = cloud(id);
    const uid = user.id;
    forget(id);
    const rev = c.rev;
    c.key = key;
    c.open++;
    let res;
    try { res = await query; } catch (e) { res = { error: e }; }
    const sure = c.rev === rev;
    forget(id);
    c.open--;
    if (!res.error && sure) c.known = key;
    // Ueberschneidung: unklar, was zuletzt in der Cloud ankam, also noch einmal hochladen.
    if (!res.error && !sure && !c.open && user && user.id === uid) {
      if (id === DM) dmDirty = true; else dirty.add(id);
      schedulePush();
    }
    return res;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---- Auth-UI ---------------------------------------------------------- */
  function updateAuthUI() {
    const el = document.getElementById('authStatus');
    if (!el) return;
    if (user) {
      el.innerHTML = '<span class="auth-user">✉ ' + escapeHtml(user.email || '') + '</span>' +
        '<button type="button" class="inactive" onclick="dndSignOut()">Abmelden</button>';
    } else {
      el.innerHTML = '<button type="button" onclick="openAuthModal()">🔐 Anmelden / Registrieren</button>';
    }
  }

  window.openAuthModal = function () {
    const o = document.getElementById('authOverlay');
    const e = document.getElementById('authEmail');
    const p = document.getElementById('authPassword');
    const err = document.getElementById('authError');
    if (e) e.value = '';
    if (p) p.value = '';
    if (err) { err.textContent = ''; err.style.display = 'none'; }
    if (o) o.classList.add('active');
    setTimeout(() => { if (e) e.focus(); }, 50);
  };
  window.closeAuthModal = function () {
    const o = document.getElementById('authOverlay');
    if (o) o.classList.remove('active');
  };

  function showAuthError(msg) {
    const err = document.getElementById('authError');
    if (!err) return;
    err.textContent = msg;
    err.style.display = 'block';
  }

  async function doAuth(mode) {
    const email = ((document.getElementById('authEmail') || {}).value || '').trim();
    const pass = (document.getElementById('authPassword') || {}).value || '';
    if (!email || pass.length < 6) {
      showAuthError('Bitte gültige E-Mail und Passwort (mindestens 6 Zeichen).');
      return;
    }
    try {
      if (mode === 'in') {
        const { error } = await client.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      } else {
        const { error } = await client.auth.signUp({ email, password: pass });
        if (error) throw error;
        window.alert('Registriert! Falls die E-Mail-Bestätigung aktiviert ist: Bitte erst bestätigen, dann anmelden.');
      }
      window.closeAuthModal();
    } catch (e) {
      showAuthError(e.message || 'Anmeldung fehlgeschlagen.');
    }
  }
  window.dndSignIn = function () { return doAuth('in'); };
  window.dndSignUp = function () { return doAuth('up'); };
  window.dndSignOut = async function () {
    try { await client.auth.signOut(); } catch (e) {}
    location.reload();
  };

  /* ---- Cloud-Sync ------------------------------------------------------- */
  function schedulePush(wait = PUSH_DEBOUNCE_MS) {
    if (flushing) { nextPushAt = nextPushAt || Date.now() + wait; return; }
    if (pushTimer) return;
    pushTimer = setTimeout(flushPush, wait);
  }

  async function pushDm(uid, signal) {
    dmDirty = false;
    const dmState = safeDmState();
    const dmPayload = isDataObject(dmState) ? dmState : {};
    const key = canon(dmPayload);
    if (cloud(DM).known === key) return;
    const { error, data: pushedDmRows } = await upload(DM, key, client.from('dm_state').upsert({ user_id: user.id, data: dmPayload }).select('updated_at').abortSignal(signal));
    if (user && user.id !== uid) return;
    if (error) {
      dmDirty = true;
      console.warn('DM-Sync fehlgeschlagen:', error.message);
      return;
    }
    const dmIso = Array.isArray(pushedDmRows) && pushedDmRows[0] && pushedDmRows[0].updated_at
      ? String(pushedDmRows[0].updated_at)
      : new Date().toISOString();
    markDmUpdated(dmIso);
    dmEcho = dmIso;
  }

  /* Immer nur ein Durchgang gleichzeitig. Aenderungen waehrenddessen loesen danach den
   * naechsten aus. Fehlgeschlagenes wartet auf die naechste Aenderung oder 'online'. */
  async function flushPush() {
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
    if (!user) return;
    if (flushing) { schedulePush(); return; }
    const ids = [...dirty].filter(isValidSlotId);
    const size = ids.reduce((n, id) => n + (L.readSlotRaw(id) || '').length, 0);
    dirty.clear();
    const abort = new AbortController();
    const signal = flushing = abort.signal;
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => {
        // Ergebnis unbekannt: alles wieder vormerken, sicher Bekanntes wird uebersprungen.
        if (flushing === signal) { ids.forEach(id => dirty.add(id)); dmDirty = true; }
        abort.abort();
        resolve();
      }, PUSH_TIMEOUT_MS + size / 10);
    });
    try {
      await Promise.race([pushDirty(ids, signal), timeout]);
    } finally {
      clearTimeout(timer);
      if (flushing === signal) { // sonst hat stopSync() den Durchgang schon abgeloest
        flushing = null;
        const wait = nextPushAt - Date.now();
        if (nextPushAt) schedulePush(Math.min(PUSH_DEBOUNCE_MS, Math.max(0, wait)));
        nextPushAt = 0;
      }
    }
  }

  async function pushDirty(ids, signal) {
    const uid = user.id;
    const failed = new Set();
    const pushSlot = async (id) => {
      const raw = L.readSlotRaw(id);
      if (raw === null || raw === undefined) return;
      let payload;
      try { payload = JSON.parse(raw); } catch (e) { return; }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) payload = {};
      const safeName = String(slotNameOf(raw) || '').slice(0, 120);
      const key = contentKey(safeName, payload);
      if (cloud(id).known === key) return;
      const { error, data: pushedRows } = await upload(id, key, client.from('sheets').upsert({
        user_id: user.id,
        slot_id: id,
        name: safeName,
        data: payload,
      }).select('slot_id,updated_at').abortSignal(signal));
      if (user && user.id !== uid) return; // inzwischen anderes Konto
      if (error) {
        failed.add(id);
        console.warn('Cloud-Sync (Slot ' + id + ') fehlgeschlagen:', error.message);
        return;
      }
      const pushedIso = Array.isArray(pushedRows) && pushedRows[0] && pushedRows[0].updated_at
        ? String(pushedRows[0].updated_at)
        : new Date().toISOString();
      markSlotUpdated(id, pushedIso);
      if (Array.isArray(pushedRows) && pushedRows[0]) rememberSum(id, uid, pushedRows[0].updated_at, key);
      ownEcho.set(id, pushedIso);
      pruneEchoes();
    };
    await Promise.all(ids.map(id => pushSlot(id).catch(() => { failed.add(id); })));
    if (user && user.id === uid) failed.forEach(x => dirty.add(x));
    if (dmDirty && flushing === signal) await pushDm(uid, signal);
  }

  function pruneEchoes() {
    const now = Date.now();
    [...ownEcho.entries()].forEach(([id, ts]) => { if (now - ts > 20000) ownEcho.delete(id); });
    [...ownDeleteEcho.entries()].forEach(([id, ts]) => { if (now - ts > 20000) ownDeleteEcho.delete(id); });
  }

  /* Eine Remote-Zeile in den lokalen Stand ueberfuehren (Pull und Live).
   * sure: der Inhalt der Zeile ist sicher der aktuelle Cloud-Stand.
   * restore: fehlenden oder unlesbaren lokalen Slot auch ohne neueren Zeitstempel ersetzen. */
  function adoptRemoteRow(row, sure, restore) {
    if (!row || !isValidSlotId(row.slot_id)) return { touched: false, indexChanged: false };
    // Realtime laesst bei Aenderungen ueber 1 MB grosse Felder weg: solche Zeilen nie uebernehmen.
    if (!isDataObject(row.data)) return { touched: false, indexChanged: false };
    const slotId = row.slot_id;
    const key = contentKey(row.name, row.data);
    forget(slotId);
    const iso = row.updated_at || '';
    let touched = false;
    let indexChanged = false;
    const idx = L.getSlotIndex();
    const entry = idx.find(s => s.id === slotId);
    if (!entry) {
      idx.push({ id: slotId, name: String(row.name || '') });
      indexChanged = true;
    } else if (entry.name !== String(row.name || '')) {
      entry.name = String(row.name || '');
      indexChanged = true;
    }
    const metaIso = (readMeta().slots || {})[slotId] || '';
    if (!iso || new Date(iso) > new Date(metaIso || 0) || (restore && localKey(slotId) === null)) {
      L.writeSlot(slotId, row.data);
      markSlotUpdated(slotId, iso);
      if (sure) cloud(slotId).known = key; else dirty.add(slotId);
      if (slotId === L.getActiveSlotId()) touched = true;
    } else {
      if (sure && +new Date(iso) === +new Date(metaIso)) cloud(slotId).known = key;
      if (cloud(slotId).known !== localKey(slotId)) dirty.add(slotId);
    }
    if (user) rememberSum(slotId, user.id, iso, key);
    if (indexChanged) {
      L.setSlotIndex(idx);
      L.renderSlotOptions();
    }
    return { touched, indexChanged };
  }

  /* Remote-Gerät hat einen Slot gelöscht. Lokal mitlöschen, außer wenn hier
   * ungesendete Änderungen liegen (die werden danach wieder hochgeladen). */
  function processRemoteDelete(slotId) {
    forget(slotId);
    if (!isValidSlotId(slotId) || dirty.has(slotId)) return;
    const idx = L.getSlotIndex();
    const rest = idx.filter(s => s.id !== slotId);
    if (rest.length === idx.length) return;
    try { localStorage.removeItem(L.slotKeyOf ? L.slotKeyOf(slotId) : 'dndChar_' + slotId); } catch (e) {}
    const m = readMeta();
    if (m.sums) delete m.sums[slotId];
    if (m.slots) { delete m.slots[slotId]; writeMeta(m); }
    const wasActive = L.getActiveSlotId() === slotId;
    if (rest.length === 0) {
      const nid = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      L.writeSlot(nid, {});
      rest.push({ id: nid, name: '' });
    }
    L.setSlotIndex(rest);
    L.renderSlotOptions();
    if (wasActive) {
      L.setActiveSlotId(rest[0].id);
      if (typeof resetForm === 'function') resetForm();
      L.load();
      if (typeof updateCalcs === 'function') updateCalcs();
    }
  }

  /* Aktiven Slot neu laden. updateCalcs() speichert dabei; war der Slot vorher
   * gleich dem Cloud-Stand, ist das keine echte Aenderung und kein Upload noetig. */
  function reloadActive() {
    const id = L.getActiveSlotId();
    const clean = cloud(id).known !== null && cloud(id).known === localKey(id);
    if (typeof resetForm === 'function') resetForm();
    L.load();
    if (typeof updateCalcs === 'function') updateCalcs();
    if (!clean) return;
    cloud(id).known = localKey(id);
    dirty.delete(id);
  }

  function applyRemoteActive(row) {
    if (adoptRemoteRow(row, !cloud(row.slot_id).open).touched) reloadActive();
  }

  /* ---- Realtime (Live-Sync über WebSocket) -------------------------------- */
  function isValidSlotId(id) {
    return typeof id === 'string' && id.length > 0 && id.length <= 80 && /^[A-Za-z0-9_-]+$/.test(id);
  }

  function subscribeRealtime() {
    if (channel || !user) return;
    const userFilter = 'user_id=eq.' + user.id;
    channel = client.channel('dnd-live-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sheets', filter: userFilter }, (payload) => {
        try {
          if (payload.eventType === 'DELETE') {
            processRemoteDelete((payload.old || {}).slot_id);
            return;
          }
          const row = (payload.new && typeof payload.new === 'object') ? payload.new : null;
          if (!row || !isValidSlotId(row.slot_id)) return;
          if (ownEcho.has(row.slot_id)) {
            if (String(row.updated_at || '') === String(ownEcho.get(row.slot_id))) {
              ownEcho.delete(row.slot_id);
              markSlotUpdated(row.slot_id, row.updated_at || '');
              return;
            }
          }
          if (isDataObject(row.data) && isOwnEcho(row.slot_id, contentKey(row.name, row.data))) {
            markSlotUpdated(row.slot_id, row.updated_at || '');
            return;
          }
          applyRemoteActive(row);
        } catch (e) {
          console.warn('Live-Sync (sheets) Fehler:', (e && e.message) || e);
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dm_state', filter: userFilter }, (payload) => {
        try {
          const row = (payload.new && typeof payload.new === 'object') ? payload.new : null;
          if (payload.eventType === 'DELETE') forget(DM);
          if (!row || !isDataObject(row.data)) return;
          const key = canon(row.data);
          if (String(row.updated_at || '') === String(dmEcho) || isOwnEcho(DM, key)) { dmEcho = null; markDmUpdated(row.updated_at || ''); return; }
          forget(DM);
          const m = readMeta();
          if (row.updated_at && new Date(row.updated_at) > new Date(m.dm || 0)) {
            try {
              localStorage.setItem('dndDM_HP', JSON.stringify(row.data));
            } catch (e) {}
            markDmUpdated(row.updated_at);
            if (!cloud(DM).open) cloud(DM).known = key;
            document.dispatchEvent(new CustomEvent('dnd-dm-synced'));
          }
        } catch (e) {
          console.warn('Live-Sync (dm) Fehler:', (e && e.message) || e);
        }
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.warn('Live-Sync: Kanal-Fehler – Geräte tauschen sich erst beim Reload neu aus.');
          if (channel) { try { client.removeChannel(channel); } catch (e) {} channel = null; }
        }
      });
  }

  function unsubscribeRealtime() {
    if (channel) {
      try { client.removeChannel(channel); } catch (e) {}
      channel = null;
    }
  }

  async function pullMerge() {
    pruneEchoes();
    const startUser = user;
    const startedAt = Date.now();
    // Stand beim Absenden merken: Pull-Inhalt gilt nur, wenn sich seitdem nichts getan hat.
    const snapshot = () => new Map([...cloudState].map(([id, c]) => [id, c.rev]));
    const unchanged = (before, id) => !cloud(id).open && cloud(id).rev === (before.get(id) || 0);
    let before = snapshot();
    const fetchRows = async (cols, ids) => {
      let rows = null, pullErr = null;
      try {
        const query = client.from('sheets').select(cols);
        const res = await (ids ? query.in('slot_id', ids) : query);
        rows = res.data; pullErr = res.error;
      } catch (e) { pullErr = e; }
      if (user === startUser && pullErr) throw pullErr;
      return rows || [];
    };
    // Erst nur Zeitstempel, dann den Inhalt der Slots, deren Cloud-Stand hier nicht bekannt ist.
    const full = 'slot_id,name,data,updated_at';
    const firstLogin = !Object.keys(readMeta().slots || {}).length;
    let rows = await fetchRows(firstLogin ? full : 'slot_id,name,updated_at');
    if (user !== startUser) return; // inzwischen abgemeldet oder anderes Konto
    const edited = new Set();
    if (!firstLogin) {
      rows = rows.filter(row => isValidSlotId(row && row.slot_id));
      const states = await Promise.all(rows.map(compareRow));
      if (user !== startUser) return;
      rows.forEach((row, i) => { if (states[i] === 'edited') edited.add(row.slot_id); });
      const ids = rows.filter((row, i) => states[i] === 'load').map(row => row.slot_id);
      rows = rows.filter((row, i) => states[i] !== 'load');
      if (ids.length) rows = rows.concat(await fetchRows(full, ids));
      if (user !== startUser) return;
    }

    const m = readMeta();
    const remoteIds = new Set();
    let activeTouched = false;

    rows.forEach(row => {
      if (!isValidSlotId(row && row.slot_id)) return;
      remoteIds.add(row.slot_id);
      if (ownDeleteEcho.get(row.slot_id) >= startedAt) return; // hier waehrend des Pulls geloescht
      if (edited.has(row.slot_id)) { forget(row.slot_id); dirty.add(row.slot_id); return; }
      const sure = unchanged(before, row.slot_id);
      const r = adoptRemoteRow(row, sure, sure);
      if (r.touched) activeTouched = true;
    });

    L.getSlotIndex().forEach(s => { if (!remoteIds.has(s.id)) { forget(s.id); dirty.add(s.id); } });
    const idx = L.getSlotIndex();
    if (!L.getActiveSlotId() && idx.length > 0) {
      L.setActiveSlotId(idx[0].id);
      activeTouched = true;
    }

    let dmTouched = false;
    try {
      before = snapshot();
      const { data: dmRow, error: dmErr } = await client.from('dm_state').select('data,updated_at').maybeSingle();
      if (user !== startUser) return;
      if (!dmErr && (!dmRow || isDataObject(dmRow.data))) {
        const sure = unchanged(before, DM);
        forget(DM);
        const metaIso = m.dm || '';
        if (dmRow && dmRow.updated_at && new Date(dmRow.updated_at) > new Date(metaIso || 0)) {
          try {
            localStorage.setItem('dndDM_HP', JSON.stringify(dmRow.data));
          } catch (e) {}
          markDmUpdated(dmRow.updated_at);
          if (sure) cloud(DM).known = canon(dmRow.data); else dmDirty = true;
          dmTouched = true;
        } else {
          const same = dmRow && +new Date(dmRow.updated_at) === +new Date(metaIso);
          if (sure && same) cloud(DM).known = canon(dmRow.data);
          dmDirty = true;
        }
      }
    } catch (e) {}

    L.renderSlotOptions();
    if (activeTouched) reloadActive();
    if (dmTouched) document.dispatchEvent(new CustomEvent('dnd-dm-synced'));

    if ([...dirty].length || dmDirty) schedulePush();
  }

  async function startSync(u) {
    if (user) return;
    user = u;
    updateAuthUI();
    try { await pullMerge(); } catch (e) {
      console.warn('Cloud-Sync (Pull) fehlgeschlagen:', (e && e.message) || e);
    }
    try { await flushPush(); } catch (e) {}
    subscribeRealtime();
  }
  function stopSync() {
    unsubscribeRealtime();
    user = null;
    flushing = null;
    nextPushAt = 0;
    dirty.clear();
    dmDirty = false;
    cloudState.forEach((c, id) => forget(id));
    ownEcho.clear();
    ownDeleteEcho.clear();
    updateAuthUI();
  }

  /* ---- API für sheet.js / dm.js ----------------------------------------- */
  window.__cloudSync = {
    get enabled() { return !!user; },
    onLocalChange(id) {
      if (!user || !isValidSlotId(id)) return;
      dirty.add(id);
      schedulePush();
    },
    onLocalDelete(id) {
      if (!user || !isValidSlotId(id)) return;
      dirty.delete(id);
      forget(id);
      ownEcho.delete(id);
      ownDeleteEcho.set(id, Date.now());
      const m = readMeta();
      if (m.sums) delete m.sums[id];
      if (m.slots) { delete m.slots[id]; writeMeta(m); }
      client.from('sheets')
        .delete()
        .match({ user_id: user.id, slot_id: id })
        .then(r => { if (r && r.error) console.warn('Cloud-Löschen fehlgeschlagen:', r.error.message); })
        .catch(() => {});
    },
    saveDmState() {
      if (!user) return;
      dmDirty = true;
      schedulePush();
    },
  };

  /* ---- Bootstrap -------------------------------------------------------- */
  client.auth.onAuthStateChange((event, session) => {
    if (user && event === 'SIGNED_IN') return;
    if (session && session.user) startSync(session.user);
    else if (event === 'SIGNED_OUT') stopSync();
  });

  client.auth.getSession().then(({ data }) => {
    if (data && data.session && data.session.user) startSync(data.session.user);
    else updateAuthUI();
  }).catch(() => updateAuthUI());

  window.addEventListener('online', () => { if (user && (flushing || dirty.size || dmDirty)) schedulePush(); });
})();
