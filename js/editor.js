/* Texteditor für die formatierbaren Felder (.rich-field). */
    let editorTarget = null; // { slot, field, original }

    const editorOverlay = () => document.getElementById('editorOverlay');
    const editorContent = () => document.getElementById('editorContent');

    function openTextEditor(targetId, title) {
      const field = document.getElementById(targetId);
      document.getElementById('editorTargetTitle').textContent = title;
      editorContent().innerHTML = sanitizeRichHtml(field.innerHTML);
      editorTarget = { slot: getActiveSlotId(), field, original: editorContent().innerHTML };
      editorOverlay().classList.add('active');
    }

    /* Schließen ohne Übernehmen: bei Änderungen erst nachfragen. */
    async function closeTextEditor() {
      if (editorContent().innerHTML !== editorTarget.original && !await uiDialog({
        title: 'Änderungen verwerfen?',
        text: 'Du hast den Text geändert, aber noch nicht übernommen.',
        actions: [
          { label: 'Weiter bearbeiten', value: false, kind: 'inactive', focus: true },
          { label: 'Verwerfen', value: true },
        ],
      })) return;
      editorOverlay().classList.remove('active');
    }

    function saveTextEditor() {
      if (editorTarget.slot !== getActiveSlotId()) {
        uiAlert('Anderer Charakter geöffnet', 'Der Charakter wurde inzwischen gewechselt. Kopiere deinen Text und wechsle zurück, damit er nicht beim falschen Charakter landet.');
        return;
      }
      editorTarget.field.innerHTML = sanitizeRichHtml(editorContent().innerHTML);
      save();
      editorOverlay().classList.remove('active');
    }

    function applyEditorFormat(val) {
      if (val.startsWith('font-')) document.execCommand('fontSize', false, val.replace('font-', ''));
      else document.execCommand('formatBlock', false, '<' + val + '>');
    }

    document.addEventListener('keydown', (e) => {
      if (!editorOverlay().classList.contains('active')) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        saveTextEditor();
      }
    });

    /* Eingefügtes sofort bereinigen, damit nichts erscheint, das beim Speichern wieder verschwindet. */
    document.addEventListener('paste', (e) => {
      if (!e.target.closest('.rich-field, #editorContent')) return;
      const html = e.clipboardData.getData('text/html');
      if (!html && e.clipboardData.files.length) {
        e.preventDefault();
        uiToast('Bilder kannst du auf der Seite „Herkunft“ hinzufügen.', 'info');
      }
      if (!html) return;
      e.preventDefault();
      document.execCommand('insertHTML', false, sanitizeRichHtml(html));
    });
