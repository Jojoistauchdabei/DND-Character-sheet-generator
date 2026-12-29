/* feedback – Hinweise (Toasts), Dialoge und Fokus-Steuerung für alle Overlays.
 * Ersetzt alert()/confirm(). Texte werden immer als Text gesetzt, nie als HTML. */
(function () {
  const ICONS = {
    success: '<path d="M20 6 9 17l-5-5"/>',
    error: '<circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16.5v.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v5M12 7.5v.01"/>',
    roll: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="m12 7 5 8.5H7zM12 2v5M3 7l4 8.5M21 7l-4 8.5M12 22l-5-6.5M12 22l5-6.5"/>',
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---- Toasts ---- */
  function toastHost() {
    let host = document.getElementById('toastHost');
    if (!host) {
      host = el('div', 'toast-host');
      host.id = 'toastHost';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }

  function showToast(node, duration) {
    const host = toastHost();
    host.appendChild(node);
    while (host.children.length > 3) host.firstElementChild.remove();
    const close = () => {
      if (!node.isConnected) return;
      node.classList.add('leaving');
      setTimeout(() => node.remove(), 180);
    };
    if (duration) {
      let timer = setTimeout(close, duration);
      node.addEventListener('mouseenter', () => clearTimeout(timer));
      node.addEventListener('mouseleave', () => { timer = setTimeout(close, 1500); });
    }
    return close;
  }

  function closeButton(onClick) {
    const btn = el('button', 'toast-close', '×');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Hinweis schließen');
    btn.onclick = onClick;
    return btn;
  }

  window.uiToast = function (message, type, options) {
    const opts = options || {};
    const kind = ICONS[type] ? type : 'success';
    const node = el('div', 'toast toast-' + kind);
    node.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + ICONS[kind] + '</svg>';
    node.appendChild(el('span', 'toast-text', message));
    let close;
    if (opts.action) {
      const action = el('button', 'toast-action', opts.action);
      action.type = 'button';
      action.onclick = () => { close(); opts.onAction(); };
      node.appendChild(action);
    }
    node.appendChild(closeButton(() => close()));
    close = showToast(node, opts.sticky ? 0 : (kind === 'error' ? 8000 : 4000));
  };

  /* Wurf-Ergebnis: große Zahl, darunter der Rechenweg. */
  window.uiRollToast = function (label, roll, mod) {
    const total = roll + mod;
    const node = el('div', 'toast toast-roll' + (roll === 20 ? ' crit' : roll === 1 ? ' fumble' : ''));
    node.appendChild(el('strong', 'toast-total', String(total)));
    const text = el('span', 'toast-text');
    text.appendChild(el('b', '', label));
    const note = roll === 20 ? ' · Natürliche 20!' : roll === 1 ? ' · Natürliche 1' : '';
    text.appendChild(el('span', 'toast-sub', 'W20: ' + roll + (mod < 0 ? ' − ' : ' + ') + Math.abs(mod) + note));
    node.appendChild(text);
    let close;
    node.appendChild(closeButton(() => close()));
    document.querySelectorAll('.toast-roll').forEach((old) => old.remove());
    close = showToast(node, 6000);
  };

  /* ---- Fokus in Overlays halten und danach zurückgeben ---- */
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
  const openStack = [];

  function release(overlay) {
    const i = openStack.findIndex((entry) => entry.overlay === overlay);
    if (i < 0) return;
    const [entry] = openStack.splice(i, 1);
    if (!openStack.length) document.body.classList.remove('has-overlay');
    if (entry.returnTo && entry.returnTo.isConnected) entry.returnTo.focus();
  }

  /* Beobachtet ein vorhandenes Overlay (Klasse .active) – die bestehenden
   * Öffnen/Schließen-Funktionen bleiben dadurch unverändert. */
  window.uiManageOverlay = function (overlay, close) {
    if (!overlay) return;
    new MutationObserver(() => {
      const isOpen = overlay.classList.contains('active');
      const known = openStack.some((entry) => entry.overlay === overlay);
      if (isOpen && !known) {
        openStack.push({ overlay, close, returnTo: document.activeElement });
        document.body.classList.add('has-overlay');
        if (!overlay.contains(document.activeElement)) {
          const first = overlay.querySelector('[data-autofocus]') || overlay.querySelector(FOCUSABLE);
          if (first) first.focus();
        }
      } else if (!isOpen && known) release(overlay);
    }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  };

  document.addEventListener('keydown', (e) => {
    const top = openStack[openStack.length - 1];
    if (!top) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      top.close();
    } else if (e.key === 'Tab') {
      const items = [...top.overlay.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (!top.overlay.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---- Dialoge ----
   * uiDialog({title, text, actions:[{label, value, kind}]}) → Promise<value|null>
   * Abbrechen, Escape und Klick auf den Hintergrund liefern null. */
  let dialogId = 0;
  window.uiDialog = function (opts) {
    return new Promise((resolve) => {
      const id = 'uiDialog' + (++dialogId);
      const overlay = el('div', 'editor-overlay');
      const box = el('div', 'dialog');
      box.setAttribute('role', 'alertdialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-labelledby', id + 't');
      box.setAttribute('aria-describedby', id + 'd');
      const title = el('h2', 'dialog-title', opts.title);
      title.id = id + 't';
      const text = el('p', 'dialog-text', opts.text);
      text.id = id + 'd';
      const row = el('div', 'dialog-actions');
      const finish = (value) => {
        overlay.classList.remove('active');
        release(overlay);
        overlay.remove();
        resolve(value);
      };
      opts.actions.forEach((action) => {
        const btn = el('button', action.kind || '', action.label);
        btn.type = 'button';
        if (action.focus) btn.setAttribute('data-autofocus', '');
        btn.onclick = () => finish(action.value);
        row.appendChild(btn);
      });
      box.append(title, text, row);
      overlay.appendChild(box);
      overlay.onclick = (e) => { if (e.target === overlay) finish(null); };
      document.body.appendChild(overlay);
      openStack.push({ overlay, close: () => finish(null), returnTo: document.activeElement });
      document.body.classList.add('has-overlay');
      overlay.classList.add('active');
      (box.querySelector('[data-autofocus]') || row.lastElementChild).focus();
    });
  };

  window.uiAlert = function (title, text) {
    return window.uiDialog({ title, text, actions: [{ label: 'Verstanden', value: true, focus: true }] });
  };
})();
