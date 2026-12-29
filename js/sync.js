/* sync – Supabase-Anbindung: Konto und Cloud-Sync der Charakter-Slots.
 * Ohne die Supabase-Bibliothek läuft die App rein lokal weiter. */
(function () {
  'use strict';
  if (typeof supabase === 'undefined') return;
  const L = window.__dndLocal;

  // Vor createClient lesen: Supabase räumt die Adresse nach dem Einlesen auf.
  const linkParams = new URLSearchParams(location.hash.slice(1));
  const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  window.__supabase = client;
  const META_KEY = 'dndCloudMeta';
  const PUSH_DEBOUNCE_MS = 2500;
  const PULL_TIMEOUT_MS = 60000;
  const PUSH_TIMEOUT_MS = 60000; // plus 1 s je 10.000 Zeichen
  const RETRY_MIN_MS = 15000;
  const RETRY_MAX_MS = 300000;

  let user = null;
  let pushTimer = null;
  let retryTimer = null;
  let retryDelay = RETRY_MIN_MS;
  let needPull = false; // erst lesen, dann schreiben: sonst überschreibt alter Stand neuen
  let flushing = null; // AbortSignal des laufenden Durchgangs
  let nextPushAt = 0; // erste Aenderung waehrend des Durchgangs + 2,5 s
  let dmDirty = false;
  let channel = null;
  let channelLost = false;
  let dmEcho = null;
  const dirty = new Set();
  const ownEcho = new Map();
  /* Was wir ueber die Cloud wissen, je Slot (und DM, '#' kommt in Slot-IDs nicht vor):
   *   known  Inhalt, der sicher in der Cloud steht (sonst null: im Zweifel hochladen)
   *   rev    zaehlt Upload-Start, Upload-Ende und fremde Aenderungen, wird nie zurueckgesetzt
   *   open   laufende Uploads (auch ueber Abmelden hinweg), key: Inhalt des letzten
   * Regel: Eine Antwort (Upload oder Pull) setzt known nur, wenn rev seit dem Absenden
   * gleich blieb und kein anderer Upload laeuft. Nur im Speicher, nie speichern. */
  const DM = '#dm';
  const cloudState = new Map();

  /* Gespeicherter Abgleichstand:
   *   uid      Konto, zu dem die Angaben gehören
   *   slots    letzter bekannter Cloud-Zeitstempel je Slot, dm: derselbe für den DM-Stand
   *   unsent   Slots mit Änderungen, die noch nicht in der Cloud stehen
   *   deleted  hier gelöschte Slots, deren Löschung die Cloud noch nicht bestätigt hat
   *   parked   beim Kontowechsel zurückgelegte Slots mit ungesendeten Änderungen, je Konto */
  function readMeta() {
    let m = {};
    try { m = JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { /* neu anfangen */ }
    return { ...m, slots: m.slots || {}, unsent: m.unsent || {}, deleted: m.deleted || {}, parked: m.parked || {} };
  }
  function changeMeta(change) {
    const m = readMeta();
    change(m);
    try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) { console.warn('Sync-Stand nicht gespeichert:', e); }
  }
  function markSlotUpdated(id, iso) { changeMeta(m => { m.slots[id] = iso; }); }
  function markDmUpdated(iso) { changeMeta(m => { m.dm = iso; }); }
  function markUnsent(id) {
    const m = readMeta();
    if (m.uid && !m.unsent[id]) changeMeta(x => { x.unsent[id] = true; });
  }
  function forgetSlotMeta(id) { changeMeta(m => { delete m.slots[id]; delete m.unsent[id]; }); }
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
  /* ---- Auth-UI ---------------------------------------------------------- */
  function updateAuthUI() {
    const el = document.getElementById('authStatus');
    if (user) {
      el.innerHTML = '<span class="auth-user">' + escapeHtml(user.email) + '</span>' +
        '<button type="button" class="inactive" onclick="dndSignOut()">Abmelden</button>' +
        '<button type="button" class="link-button" onclick="dndDeleteAccount()">Konto löschen</button>';
    } else {
      el.innerHTML = '<button type="button" onclick="openAuthModal()">Anmelden</button>';
    }
  }

  /* 'login' oder 'recovery' (neues Passwort nach Klick auf den Link in der E-Mail). */
  let authMode = 'login';
  function setAuthMode(mode) {
    authMode = mode;
    const recovery = mode === 'recovery';
    document.getElementById('authOverlay').dataset.mode = mode;
    document.getElementById('authTitle').textContent = recovery ? 'Neues Passwort festlegen' : 'Dein Konto';
    document.getElementById('authPasswordLabel').textContent = (recovery ? 'Neues Passwort' : 'Passwort') + ' (mindestens 6 Zeichen)';
    document.getElementById('authPassword').autocomplete = recovery ? 'new-password' : 'current-password';
    document.getElementById('authSubmit').textContent = recovery ? 'Passwort speichern' : 'Anmelden';
  }

  window.openAuthModal = function (mode) {
    setAuthMode(mode === 'recovery' ? 'recovery' : 'login');
    const o = document.getElementById('authOverlay');
    const e = document.getElementById('authEmail');
    const p = document.getElementById('authPassword');
    const err = document.getElementById('authError');
    e.value = '';
    p.value = '';
    err.textContent = '';
    err.style.display = 'none';
    o.classList.add('active');
    setTimeout(() => (authMode === 'recovery' ? p : e).focus(), 50);
  };
  window.closeAuthModal = function () {
    document.getElementById('authOverlay').classList.remove('active');
  };

  function showAuthError(msg) {
    const err = document.getElementById('authError');
    err.textContent = msg;
    err.style.display = 'block';
  }

  /* Supabase meldet Fehler auf Englisch – die häufigen Fälle übersetzen. */
  function authErrorText(e) {
    const msg = String((e && e.message) || '');
    if (/invalid login credentials/i.test(msg)) return 'E-Mail oder Passwort ist falsch.';
    if (/email not confirmed/i.test(msg)) return 'Bitte bestätige zuerst deine E-Mail-Adresse über den Link in der E-Mail.';
    if (/already registered/i.test(msg)) return 'Für diese E-Mail gibt es schon ein Konto. Bitte melde dich an.';
    if (/rate limit|too many/i.test(msg)) return 'Zu viele Versuche. Bitte warte einen Moment.';
    if (/different from the old/i.test(msg)) return 'Das ist dein bisheriges Passwort. Bitte wähle ein neues.';
    if (/password/i.test(msg)) return 'Dieses Passwort ist zu schwach. Bitte wähle ein längeres.';
    if (/invalid.*email|email.*invalid/i.test(msg)) return 'Diese E-Mail-Adresse ist ungültig.';
    if (/fetch|network/i.test(msg)) return 'Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung.';
    return 'Das hat nicht geklappt. Bitte versuche es später noch einmal.';
  }

  function announceSync(state) {
    document.dispatchEvent(new CustomEvent('dnd-sync', { detail: state }));
  }

  async function doAuth(mode) {
    const email = document.getElementById('authEmail').value.trim();
    const pass = document.getElementById('authPassword').value;
    if (!email || pass.length < 6) {
      showAuthError('Bitte gültige E-Mail und Passwort (mindestens 6 Zeichen).');
      return;
    }
    const buttons = document.querySelectorAll('#authOverlay .auth-actions button');
    buttons.forEach(b => { b.disabled = true; });
    try {
      if (mode === 'in') {
        const { error } = await client.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      } else {
        const { error } = await client.auth.signUp({ email, password: pass });
        if (error) throw error;
        uiToast('Konto erstellt. Falls du eine E-Mail von uns bekommst, bestätige sie bitte vor dem Anmelden.', 'info', { sticky: true });
      }
      window.closeAuthModal();
    } catch (e) {
      showAuthError(authErrorText(e));
    } finally {
      buttons.forEach(b => { b.disabled = false; });
    }
  }
  window.dndSignUp = function () { return doAuth('up'); };
  window.dndAuthSubmit = function () { return authMode === 'recovery' ? saveNewPassword() : doAuth('in'); };

  window.dndResetPassword = async function () {
    const email = document.getElementById('authEmail').value.trim();
    if (!email) {
      showAuthError('Gib oben deine E-Mail-Adresse ein, dann schicken wir dir einen Link.');
      document.getElementById('authEmail').focus();
      return;
    }
    // In der Desktop-App ist die eigene Adresse von außen nicht erreichbar; dann gilt die Site-URL aus Supabase.
    const isWeb = /^https?:$/.test(location.protocol) && location.hostname !== 'tauri.localhost';
    try {
      const { error } = await client.auth.resetPasswordForEmail(email, isWeb ? { redirectTo: location.origin + location.pathname } : undefined);
      if (error) throw error;
      window.closeAuthModal();
      uiToast('Falls es ein Konto mit dieser E-Mail gibt, bekommst du gleich einen Link zum Zurücksetzen.', 'info', { sticky: true });
    } catch (e) {
      showAuthError(authErrorText(e));
    }
  };

  async function saveNewPassword() {
    const password = document.getElementById('authPassword').value;
    if (password.length < 6) { showAuthError('Das Passwort braucht mindestens 6 Zeichen.'); return; }
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      window.closeAuthModal();
      uiToast('Dein neues Passwort ist gespeichert.');
    } catch (e) {
      showAuthError(authErrorText(e));
    }
  }

  window.dndSignOut = async function () {
    // Nur dieses Gerät abmelden. Ungesendetes bleibt vorgemerkt und folgt bei der nächsten Anmeldung.
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) { uiToast('Abmelden hat nicht geklappt. Bitte versuche es noch einmal.', 'error'); return; }
    localStorage.removeItem('dndAdmin');
    location.reload();
  };

  let deletingAccount = false; // hält startSync auf, auch wenn die Sitzung dabei erneuert wird
  window.dndDeleteAccount = async function () {
    if (!user) return;
    const uid = user.id;
    const ok = await uiDialog({
      title: 'Konto endgültig löschen?',
      text: `Das Konto ${user.email} und alle Charaktere in der Cloud werden gelöscht. Das lässt sich nicht rückgängig machen. Charaktere auf diesem Gerät bleiben hier erhalten.`,
      actions: [
        { label: 'Abbrechen', value: false, kind: 'inactive', focus: true },
        { label: 'Konto löschen', value: true },
      ],
    });
    if (!ok || !user || user.id !== uid) return;
    // Während des Löschens nichts hochladen und nichts von der leeren Cloud übernehmen.
    const account = user;
    deletingAccount = true;
    stopSync();
    const { error } = await client.functions.invoke('delete-account', { method: 'POST' });
    if (error) {
      console.warn('Konto löschen fehlgeschlagen:', error.message);
      deletingAccount = false;
      startSync(account);
      uiToast('Dein Konto konnte nicht gelöscht werden. Bitte versuche es später noch einmal.', 'error', { sticky: true });
      return;
    }
    // Abgleichstand vergessen: Sonst hielte die nächste Anmeldung mit einem anderen Konto
    // die Charaktere hier für anderswo gesichert und würde sie entfernen.
    const { parked } = readMeta();
    delete parked[uid];
    localStorage.setItem(META_KEY, JSON.stringify({ parked }));
    localStorage.removeItem('dndAdmin');
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
    location.reload();
  };

  /* ---- Cloud-Sync ------------------------------------------------------- */
  function schedulePush(wait = PUSH_DEBOUNCE_MS) {
    if (flushing) { nextPushAt = nextPushAt || Date.now() + wait; return; }
    if (pushTimer) return;
    pushTimer = setTimeout(flushPush, wait);
  }

  /* Nach einem Fehlschlag in wachsenden Abständen erneut versuchen. */
  function scheduleRetry() {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(flushPush, retryDelay);
    retryDelay = Math.min(RETRY_MAX_MS, retryDelay * 2);
  }

  function withTimeout(promise, ms, abort) {
    let timer;
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => { reject(new Error('Zeitüberschreitung')); abort.abort(); }, ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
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

  /* Immer nur ein Durchgang gleichzeitig: lesen (falls nötig), löschen, hochladen.
   * Änderungen währenddessen lösen danach den nächsten aus. */
  async function flushPush() {
    clearTimeout(pushTimer);
    pushTimer = null;
    if (!user) return;
    if (flushing) { schedulePush(); return; }
    clearTimeout(retryTimer);
    const abort = new AbortController();
    const signal = flushing = abort.signal;
    let ids = [];
    let ok = false;
    try {
      if (needPull) {
        await withTimeout(pullMerge(signal), PULL_TIMEOUT_MS, abort);
        if (flushing !== signal) return;
        needPull = false;
      }
      ids = [...dirty].filter(isValidSlotId);
      if (ids.length || dmDirty) announceSync('syncing');
      dirty.clear();
      const size = ids.reduce((n, id) => n + (L.readSlotRaw(id) || '').length, 0);
      ok = await withTimeout(pushDirty(ids, signal), PUSH_TIMEOUT_MS + size / 10, abort);
    } catch (e) {
      console.warn('Cloud-Sync fehlgeschlagen:', (e && e.message) || e);
      // Ergebnis unbekannt: alles wieder vormerken, sicher Bekanntes wird übersprungen.
      if (flushing === signal) { ids.forEach(id => dirty.add(id)); dmDirty = true; }
    } finally {
      if (flushing === signal) { // sonst hat stopSync() den Durchgang schon abgelöst
        flushing = null;
        announceSync(ok ? 'synced' : 'pending');
        if (ok) retryDelay = RETRY_MIN_MS; else scheduleRetry();
        if (nextPushAt) schedulePush(Math.min(PUSH_DEBOUNCE_MS, Math.max(0, nextPushAt - Date.now())));
        nextPushAt = 0;
      }
    }
  }

  /* Vorgemerkte Löschungen senden; true, wenn keine offen bleibt. */
  async function pushDeletes(uid, signal) {
    const ids = Object.keys(readMeta().deleted);
    if (!ids.length) return true;
    const { error } = await client.from('sheets').delete().eq('user_id', uid).in('slot_id', ids).abortSignal(signal);
    if (error) { console.warn('Cloud-Löschen fehlgeschlagen:', error.message); return false; }
    if (user && user.id === uid) changeMeta(m => { ids.forEach(id => { delete m.deleted[id]; }); });
    return true;
  }

  async function pushDirty(ids, signal) {
    const uid = user.id;
    const failed = new Set();
    const deleted = await pushDeletes(uid, signal);
    const pushSlot = async (id) => {
      const raw = L.readSlotRaw(id);
      if (raw === null) return;
      let payload;
      try { payload = JSON.parse(raw); } catch (e) { return; }
      if (!isDataObject(payload)) return; // beschädigt: nie als leeren Bogen hochladen
      const safeName = slotNameOf(raw).slice(0, 120);
      const key = contentKey(safeName, payload);
      const settle = () => { if (localKey(id) === key) changeMeta(m => { delete m.unsent[id]; }); };
      if (cloud(id).known === key) { settle(); return; }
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
      ownEcho.set(id, pushedIso);
      settle();
    };
    await Promise.all(ids.map(id => pushSlot(id).catch(() => { failed.add(id); })));
    if (user && user.id === uid) failed.forEach(x => dirty.add(x));
    if (dmDirty && flushing === signal) await pushDm(uid, signal);
    return deleted && !failed.size && !dmDirty;
  }

  /* Lokale Fassung als eigenen Charakter behalten, bevor die Cloud-Fassung sie ersetzt. */
  function keepLocalCopy(slotId) {
    const data = JSON.parse(L.readSlotRaw(slotId));
    if (L.isBlankCharacter(data)) return;
    const name = data.charaktername || 'Unbenannter Held';
    data.charaktername = name + ' (Kopie)';
    const id = L.newSlotId();
    L.writeSlot(id, data);
    L.setSlotIndex([...L.getSlotIndex(), { id, name: data.charaktername }]);
    markUnsent(id);
    dirty.add(id);
    uiToast(`„${name}“ wurde auch auf einem anderen Gerät geändert. Deine Fassung von hier liegt jetzt als „${data.charaktername}“ daneben.`, 'info', { sticky: true });
  }

  /* Bei vollem Speicher weicht der gesicherte beschädigte Text der lesbaren Fassung. */
  function writeOverDamaged(slotId, data) {
    try { L.writeSlot(slotId, data); } catch (e) {
      const key = 'dndBad_' + slotId;
      const bad = localStorage.getItem(key);
      if (bad === null) throw e;
      localStorage.removeItem(key);
      try { L.writeSlot(slotId, data); } catch (e2) { localStorage.setItem(key, bad); throw e2; }
    }
  }

  /* Eine Remote-Zeile in den lokalen Stand überführen; true, wenn der aktive Slot neu geladen
   * werden muss. sure: der Inhalt der Zeile ist sicher der aktuelle Cloud-Stand.
   * live: beide Geräte sind gerade verbunden, dann gewinnt die ungesendete Eingabe hier. */
  function adoptRemoteRow(row, sure, live) {
    const slotId = row.slot_id;
    // Realtime lässt bei Änderungen über 1 MB große Felder weg: solche Zeilen nie übernehmen.
    if (!isValidSlotId(slotId) || !isDataObject(row.data)) return false;
    const m = readMeta();
    if (m.deleted[slotId]) return false;
    const key = contentKey(row.name, row.data);
    const local = localKey(slotId);
    const ownUpload = cloud(slotId).key === key;
    forget(slotId);
    const iso = row.updated_at || '';
    const metaIso = m.slots[slotId] || '';
    const newer = !iso || new Date(iso) > new Date(metaIso || 0);

    if (local !== null && (!newer || local === key || (m.unsent[slotId] && (live || ownUpload)))) {
      changeMeta(x => {
        if (newer) x.slots[slotId] = iso;
        if (local === key) delete x.unsent[slotId];
      });
      if (sure && (newer || +new Date(iso) === +new Date(metaIso))) cloud(slotId).known = key;
      if (cloud(slotId).known !== local) { dirty.add(slotId); if (live) schedulePush(); }
      return false;
    }

    try {
      if (local !== null && m.unsent[slotId]) keepLocalCopy(slotId);
      writeOverDamaged(slotId, row.data);
    } catch (e) {
      console.warn('Charakter aus der Cloud passt nicht in den Speicher:', e);
      uiToast(`„${row.name || 'Unbenannter Held'}“ konnte nicht geladen werden, der Speicher dieses Browsers ist voll.`, 'error');
      return false;
    }
    changeMeta(x => { x.slots[slotId] = iso; delete x.unsent[slotId]; });
    if (sure) cloud(slotId).known = key; else dirty.add(slotId);
    const idx = L.getSlotIndex();
    const entry = idx.find(s => s.id === slotId);
    const name = String(row.name || '');
    if (!entry) idx.push({ id: slotId, name });
    else entry.name = name;
    L.setSlotIndex(idx);
    L.renderSlotOptions();
    return slotId === L.getActiveSlotId();
  }

  /* Ein anderes Gerät hat den Slot gelöscht. Hier mitlöschen, außer es liegen
   * ungesendete Änderungen vor: die legen ihn in der Cloud wieder an. */
  function processRemoteDelete(slotId) {
    forget(slotId);
    if (!L.getSlotIndex().some(s => s.id === slotId)) return;
    if (readMeta().unsent[slotId]) { dirty.add(slotId); schedulePush(); return; }
    dirty.delete(slotId);
    forgetSlotMeta(slotId);
    L.removeSlot(slotId);
  }

  /* Aktiven Slot neu laden. Das gleicht das Format an; war der Slot vorher gleich
   * dem Cloud-Stand, ist das keine echte Änderung und kein Upload nötig. */
  function reloadActive() {
    const id = L.getActiveSlotId();
    const clean = cloud(id).known !== null && cloud(id).known === localKey(id);
    L.showActiveSlot();
    if (!clean) return;
    cloud(id).known = localKey(id);
    dirty.delete(id);
  }

  function applyRemoteActive(row) {
    if (adoptRemoteRow(row, !cloud(row.slot_id).open, true)) reloadActive();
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
            // Löschungen filtert Realtime nicht nach Konto.
            if (payload.old.user_id === user.id) processRemoteDelete(payload.old.slot_id);
            return;
          }
          const row = payload.new;
          if (ownEcho.has(row.slot_id) && row.updated_at === ownEcho.get(row.slot_id)) {
            ownEcho.delete(row.slot_id);
            return;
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
          if (payload.eventType === 'DELETE') { forget(DM); return; }
          const row = payload.new;
          if (!isDataObject(row.data)) return;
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
        // Die Bibliothek verbindet von selbst neu; danach fehlt, was in der Lücke geschah.
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') channelLost = true;
        else if (status === 'SUBSCRIBED' && channelLost) {
          channelLost = false;
          needPull = true;
          schedulePush(0);
        }
      });
  }

  function unsubscribeRealtime() {
    if (channel) client.removeChannel(channel);
    channel = null;
    channelLost = false;
  }

  async function pullMerge(signal) {
    const startUser = user;
    // Stand beim Absenden merken: Pull-Inhalt gilt nur, wenn sich seitdem nichts getan hat.
    const snapshot = () => new Map([...cloudState].map(([id, c]) => [id, c.rev]));
    const unchanged = (before, id) => !cloud(id).open && cloud(id).rev === (before.get(id) || 0);
    let before = snapshot();
    const { data: rows, error: pullErr } = await client.from('sheets').select('slot_id,name,data,updated_at').abortSignal(signal);
    if (user !== startUser) return; // inzwischen abgemeldet oder anderes Konto
    if (pullErr) throw pullErr;

    const remoteIds = new Set(rows.map(row => row.slot_id));
    let activeTouched = false;
    rows.forEach(row => { if (adoptRemoteRow(row, unchanged(before, row.slot_id))) activeTouched = true; });

    const m = readMeta();
    L.getSlotIndex().filter(s => !remoteIds.has(s.id)).forEach(({ id }) => {
      forget(id);
      if (!m.unsent[id]) {
        // Auf einem anderen Gerät gelöscht. Eine ganz leere Cloud ist kein Beleg dafür.
        const deletedElsewhere = m.slots[id] && rows.length;
        const untouched = !m.slots[id] && isBlankSlot(id);
        if (deletedElsewhere || (untouched && rows.length)) { forgetSlotMeta(id); L.removeSlot(id); return; }
        if (untouched) return; // der leere Startcharakter muss nicht in die Cloud
      }
      dirty.add(id);
    });

    let dmTouched = false;
    try {
      before = snapshot();
      const { data: dmRow, error: dmErr } = await client.from('dm_state').select('data,updated_at').abortSignal(signal).maybeSingle();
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

  }

  function isBlankSlot(id) {
    try { return L.isBlankCharacter(JSON.parse(L.readSlotRaw(id)) || {}); } catch (e) { return false; }
  }

  /* Beim Wechsel zu einem anderen Konto dessen Charaktere von denen des alten trennen:
   * was sicher in der Cloud liegt, verschwindet hier; Ungesendetes wird zurückgelegt.
   * Nie hochgeladene Charaktere bleiben und kommen ins neue Konto. */
  function bindAccount(uid) {
    const m = readMeta();
    if (m.uid === uid) return;
    const back = m.parked[uid];
    delete m.parked[uid];
    let next = { ...m, uid };
    if (m.uid) {
      const mine = L.getSlotIndex().filter(s => m.slots[s.id]);
      const unsent = mine.filter(s => m.unsent[s.id]);
      const raws = unsent.map(s => L.readSlotRaw(s.id));
      mine.forEach(s => L.removeSlot(s.id));
      unsent.forEach((s, i) => localStorage.setItem('dndChar_' + s.id, raws[i]));
      if (unsent.length || Object.keys(m.deleted).length) {
        m.parked[m.uid] = { index: unsent, slots: m.slots, unsent: m.unsent, deleted: m.deleted };
      }
      if (unsent.length) uiToast(`Änderungen an ${unsent.map(s => `„${s.name || 'Unbenannter Held'}“`).join(', ')} sind noch nicht in der Cloud. Sie erscheinen wieder, wenn du dich mit dem vorherigen Konto anmeldest.`, 'info', { sticky: true });
      localStorage.removeItem('dndDM_HP');
      document.dispatchEvent(new CustomEvent('dnd-dm-synced'));
      next = { uid, parked: m.parked };
    }
    if (back) {
      Object.assign(next, { slots: back.slots, unsent: back.unsent, deleted: back.deleted });
      L.setSlotIndex([...L.getSlotIndex(), ...back.index]);
      L.renderSlotOptions();
    }
    localStorage.setItem(META_KEY, JSON.stringify(next));
  }

  function startSync(u) {
    if (deletingAccount) return;
    if (user && user.id === u.id) return;
    if (user) stopSync();
    user = u;
    bindAccount(u.id);
    needPull = true;
    updateAuthUI();
    subscribeRealtime();
    flushPush();
  }
  function stopSync() {
    unsubscribeRealtime();
    clearTimeout(pushTimer);
    clearTimeout(retryTimer);
    pushTimer = null;
    retryDelay = RETRY_MIN_MS;
    user = null;
    flushing = null;
    nextPushAt = 0;
    dirty.clear();
    dmDirty = false;
    cloudState.forEach((c, id) => { forget(id); c.key = null; });
    ownEcho.clear();
    updateAuthUI();
  }

  /* ---- API für sheet.js / dm.js ----------------------------------------- */
  window.__cloudSync = {
    get enabled() { return !!user; },
    onLocalChange(id) {
      markUnsent(id);
      if (!user) return;
      announceSync('syncing');
      dirty.add(id);
      schedulePush();
    },
    onLocalDelete(id) {
      dirty.delete(id);
      forget(id);
      ownEcho.delete(id);
      changeMeta(m => {
        if (user || m.slots[id]) m.deleted[id] = true;
        delete m.slots[id];
        delete m.unsent[id];
      });
      if (user) schedulePush();
    },
    saveDmState() {
      if (!user) return;
      dmDirty = true;
      schedulePush();
    },
  };

  /* ---- Bootstrap -------------------------------------------------------- */
  if (linkParams.get('error_code')) {
    history.replaceState(null, '', location.pathname + location.search);
    uiToast('Dieser Link ist abgelaufen oder wurde schon benutzt. Bitte fordere einen neuen an.', 'error', { sticky: true });
  }

  // Meldet beim Start auch die gespeicherte Sitzung (INITIAL_SESSION). Das Ereignis
  // PASSWORD_RECOVERY geht an alle offenen Tabs, gemeint ist nur der mit dem Link.
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && linkParams.get('type') === 'recovery') window.openAuthModal('recovery');
    if (session) startSync(session.user);
    else if (event === 'SIGNED_OUT') stopSync();
    else updateAuthUI();
  });

  window.addEventListener('online', () => { if (needPull || dirty.size || dmDirty) flushPush(); });
  // Wird die App verlassen, nicht erst die Wartezeit abwarten.
  document.addEventListener('visibilitychange', () => { if (document.hidden && pushTimer) flushPush(); });
})();
