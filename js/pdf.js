/* Export und Import: JSON-Sicherung und PDF. Das PDF trägt die Charakterdaten am Ende
 * mit sich und lässt sich deshalb wieder importieren. */
    const PDF_DATA_START = '%%DNDJSON:';
    const PDF_DATA_END = '%%ENDDNDJSON';

    /* false, wenn die Umgebung keine Downloads kann (WebView der Android-App). */
    function downloadFile(content, type, filename) {
      if (/Android/.test(navigator.userAgent) && location.hostname === 'tauri.localhost') {
        uiAlert('In der App nicht möglich', 'Die Android-App kann noch keine Dateien speichern. Melde dich an, dann liegt dein Charakter in der Cloud und du kannst ihn im Browser als PDF oder JSON sichern.');
        return false;
      }
      const url = URL.createObjectURL(new Blob([content], { type }));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    }

    function exportJSON() {
      const data = collectData();
      const saved = downloadFile(JSON.stringify(data, null, 2), 'application/json', safeFilename(data.charaktername) + '.json');
      if (saved) uiToast('Sicherung als JSON gespeichert.');
    }

    /* Gemeinsamer Import für PDF und JSON. Fragt nach, bevor etwas ersetzt wird. */
    async function importCharacter(data) {
      const known = data && typeof data === 'object' && !Array.isArray(data)
        && ['charaktername', 'klasse', 'stufe', 'stärke', 'skillProfs'].some(key => key in data);
      if (!known) throw new Error('Diese Datei enthält keinen Charakter aus dieser App.');
      const name = String(data.charaktername || '').trim() || 'Unbenannter Held';
      const slot = getActiveSlotId();
      let target = 'replace';
      if (!isBlankCharacter()) {
        const current = document.getElementById('charaktername').value.trim() || 'Unbenannter Held';
        target = await uiDialog({
          title: `„${name}“ importieren`,
          text: `Möchtest du einen neuen Charakter anlegen oder „${current}“ ersetzen? Beim Ersetzen gehen die bisherigen Werte verloren.`,
          actions: [
            { label: 'Abbrechen', value: null, kind: 'inactive' },
            { label: `„${current}“ ersetzen`, value: 'replace', kind: 'inactive' },
            { label: 'Als neuen Charakter', value: 'new', focus: true },
          ],
        });
      }
      if (!target) return;
      if (target === 'replace' && slot !== getActiveSlotId()) throw new Error('Der Charakter wurde inzwischen gewechselt. Bitte starte den Import noch einmal.');
      if (target === 'new' && !newSlot()) return;
      resetForm();
      applyData(data);
      updateCalcs();
      showPage(1);
      uiToast(`„${name}“ wurde importiert.`);
    }

    function toBase64Utf8(text) {
      let binary = '';
      new TextEncoder().encode(text).forEach(b => { binary += String.fromCharCode(b); });
      return btoa(binary);
    }

    function fromBase64Utf8(b64) {
      return new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
    }

    function extractJsonFromPdf(buffer) {
      const text = new TextDecoder('latin1').decode(buffer);
      const start = text.lastIndexOf(PDF_DATA_START);
      const end = text.indexOf(PDF_DATA_END, start);
      if (start === -1 || end === -1) throw new Error('Dieses PDF stammt nicht aus dieser App und enthält keine Charakterdaten.');
      return fromBase64Utf8(text.slice(start + PDF_DATA_START.length, end).trim());
    }

    async function importFile(event) {
      const file = event.target.files[0];
      if (!file) return;
      try {
        const buffer = await file.arrayBuffer();
        const isPdf = new TextDecoder('latin1').decode(buffer.slice(0, 1024)).includes('%PDF-');
        await importCharacter(JSON.parse(isPdf ? extractJsonFromPdf(buffer) : new TextDecoder().decode(buffer)));
      } catch (err) {
        const damaged = err instanceof SyntaxError || err instanceof DOMException;
        uiToast(damaged ? 'Die Datei ist beschädigt oder hat das falsche Format.' : err.message, 'error');
      } finally {
        event.target.value = '';
      }
    }

    /* Die Standard-Schriften im PDF kennen nur Windows-1252 und brechen bei anderen Zeichen ab.
     * Buchstaben mit fremden Akzenten verlieren den Akzent, Emojis entfallen. */
    const PDF_UNSAFE = /[^\u0020-\u007E\u00A0-\u00FF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/gu;
    const PDF_REPLACEMENTS = { 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ı': 'i', 'ẞ': 'SS', '→': '->', '←': '<-', '−': '-', '‐': '-', '‑': '-', '≥': '>=', '≤': '<=', '★': '*', '✓': 'x' };
    function pdfText(value) {
      return String(value ?? '').normalize('NFC').replace(PDF_UNSAFE, (c) => {
        if (/\s/.test(c)) return ' ';
        if (c in PDF_REPLACEMENTS) return PDF_REPLACEMENTS[c];
        const base = c.normalize('NFD').replace(/\p{M}/gu, '');
        if (base && !base.match(PDF_UNSAFE)) return base;
        return /\p{L}/u.test(c) ? '?' : '';
      });
    }

    /* Formatierten Text in Zeilen auflösen: Absätze, Umbrüche und Listen bleiben erkennbar. */
    function richToLines(html) {
      const blocks = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'HR']);
      let out = '';
      const newLine = () => { if (out && !out.endsWith('\n')) out += '\n'; };
      const walk = (node) => {
        if (node.nodeType === 3) { out += node.data.replace(/\s+/g, ' '); return; }
        if (node.nodeName === 'BR') { out += '\n'; return; }
        const block = blocks.has(node.nodeName);
        if (block) newLine();
        if (node.nodeName === 'LI') {
          out += node.parentNode.nodeName === 'OL' ? `${[...node.parentNode.children].indexOf(node) + 1}. ` : '• ';
        }
        node.childNodes.forEach(walk);
        if (block) newLine();
      };
      walk(new DOMParser().parseFromString(sanitizeRichHtml(html), 'text/html').body);
      return out.trim().split('\n');
    }

    async function buildPdf(data) {
      const { PDFDocument, StandardFonts, rgb } = PDFLib;
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.TimesRoman);
      const fontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
      const stats = deriveStats(data);

      const [pageW, pageH] = [595.28, 841.89];
      const margin = 36;
      const contentW = pageW - margin * 2;
      const gap = 8;
      const contentTop = 56;
      const contentBottom = pageH - margin - 8;
      const listSize = 9;
      const listLine = 12;
      const columnW = (count) => (contentW - gap * (count - 1)) / count;

      const color = (r, g, b) => rgb(r / 255, g / 255, b / 255);
      const colors = {
        bg: color(250, 246, 238),
        panel: color(240, 232, 213),
        ink: color(42, 26, 14),
        accent: color(139, 90, 43),
        border: color(201, 168, 124),
      };

      let page;
      const text = (value, x, yTop, size, usedFont = font, textColor = colors.ink) => {
        page.drawText(pdfText(value), { x, y: pageH - yTop - usedFont.heightAtSize(size, { descender: false }), size, font: usedFont, color: textColor });
      };
      const frame = (x, yTop, w, h, fill, borderColor = colors.border) => {
        page.drawRectangle({ x, y: pageH - yTop - h, width: w, height: h, borderColor, borderWidth: 1, color: fill });
      };
      const newPage = (title) => {
        page = pdfDoc.addPage([pageW, pageH]);
        page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: colors.bg });
        frame(margin - 10, margin - 10, contentW + 20, pageH - (margin - 10) * 2);
        frame(margin - 5, margin - 5, contentW + 10, pageH - (margin - 5) * 2, undefined, colors.accent);
        text(title, margin, 10, 12, fontBold, colors.accent);
      };
      const sectionTitle = (title, yTop) => {
        text(title.toUpperCase(), margin, yTop, 9, fontBold, colors.accent);
        const y = pageH - yTop - 12;
        page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, color: colors.border, thickness: 1 });
      };

      const fits = (value, maxW, size) => font.widthOfTextAtSize(value, size) <= maxW;
      const ellipsize = (value, maxW, size) => {
        let out = pdfText(value);
        if (fits(out, maxW, size)) return out;
        while (out && !fits(out + '…', maxW, size)) out = out.slice(0, -1);
        return out + '…';
      };
      const wrap = (paragraphs, maxW, size) => paragraphs.flatMap((paragraph) => {
        const lines = [];
        let line = '';
        pdfText(paragraph).split(' ').filter(Boolean).forEach((word) => {
          if (line && fits(line + ' ' + word, maxW, size)) { line += ' ' + word; return; }
          if (line) lines.push(line);
          while (!fits(word, maxW, size)) { // längere Wörter hart umbrechen
            let n = word.length - 1;
            while (n > 1 && !fits(word.slice(0, n), maxW, size)) n--;
            lines.push(word.slice(0, n));
            word = word.slice(n);
          }
          line = word;
        });
        return [...lines, line];
      });

      const box = (x, yTop, w, h, label, value, size = 11) => {
        frame(x, yTop, w, h, colors.panel);
        text(label, x + 6, yTop + 4, 8, fontBold, colors.accent);
        text(ellipsize(value, w - 12, size), x + 6, yTop + 16, size);
      };
      const boxRow = (yTop, h, cells, size) => {
        const w = columnW(cells.length);
        cells.forEach(([label, value], i) => box(margin + i * (w + gap), yTop, w, h, label, value, size));
      };

      /* Passt ein Text nicht in sein Feld, steht er vollständig auf den Fortsetzungsseiten. */
      const overflow = [];
      const richBox = (x, yTop, w, h, label, html) => {
        frame(x, yTop, w, h, colors.panel);
        text(label, x + 6, yTop + 4, 8, fontBold, colors.accent);
        const paragraphs = richToLines(html);
        let lines = wrap(paragraphs, w - 12, listSize);
        const maxLines = Math.floor((h - 18) / 11);
        if (lines.length > maxLines) {
          overflow.push({ label, paragraphs });
          lines = [...lines.slice(0, maxLines - 1), '… vollständig auf den letzten Seiten'];
        }
        lines.forEach((line, i) => text(line, x + 6, yTop + 16 + i * 11, listSize));
      };
      const richRow = (yTop, h, cells) => {
        const w = columnW(cells.length);
        cells.forEach(([label, html], i) => richBox(margin + i * (w + gap), yTop, w, h, label, html));
      };

      const checkColumns = (yTop, h, rows) => {
        const w = columnW(2);
        const half = rows.length / 2;
        [rows.slice(0, half), rows.slice(half)].forEach((column, c) => {
          const x = margin + c * (w + gap);
          frame(x, yTop, w, h, colors.panel);
          column.forEach(({ label, attr, level }, i) => {
            const y = yTop + 6 + i * listLine;
            const bonus = fmtMod(stats.check(attr, level));
            text(label, x + 6, y, listSize);
            text(bonus, x + w - 18 - fontBold.widthOfTextAtSize(bonus, listSize), y, listSize, fontBold, colors.accent);
            text(['', 'P', 'E'][level], x + w - 12, y, listSize, fontBold, colors.accent);
          });
        });
      };

      const spellList = (x, yTop, w, h, title, idPrefix, count) => {
        frame(x, yTop, w, h, colors.panel);
        text(title, x + 6, yTop + 4, 9, fontBold, colors.accent);
        for (let i = 0; i < count; i++) {
          text(ellipsize(data[idPrefix + i] || '-', w - 12, listSize), x + 6, yTop + 20 + i * listLine, listSize);
        }
      };

      /* ---- Werte ---- */
      newPage('D&D Charakterbogen');
      let y = contentTop;
      sectionTitle('Basis', y);
      y += 16;
      boxRow(y, 32, [['Charaktername', data.charaktername], ['Spielername', data.spielername], ['Erfahrungspunkte', data.erfahrungspunkte]]);
      y += 40;
      boxRow(y, 32, [['Klasse', data.klasse], ['Stufe', stats.lvl], ['Volk', data.volk], ['Hintergrund', data.hintergrund]]);
      y += 48;
      sectionTitle('Attribute', y);
      y += 16;
      boxRow(y, 50, Object.keys(attrMap).map(k => [k, `${stats.attrs[k]}  (${fmtMod(stats.mods[k])})`]), 12);
      y += 68;
      sectionTitle('Kampfwerte', y);
      y += 16;
      boxRow(y, 32, [['Rüstungsklasse', stats.ac], ['davon Bonus', data.ac || 0], ['Rüstungsart', data['rüstungstyp']], ['Schild', data.schild ? 'Getragen' : '-']]);
      y += 40;
      boxRow(y, 32, [['Initiative', fmtMod(stats.init)], ['davon Bonus', data.initiative || 0], ['Bewegungsrate (m)', data.bewegungsrate]]);
      y += 40;
      boxRow(y, 32, [['TP Maximum', data.tpmax], ['TP Aktuell', data.tpakt], ['TP Temporär', data.tptemp]]);
      y += 50;
      sectionTitle('Rettungswürfe', y);
      y += 16;
      checkColumns(y, 48, savingThrows.map(s => ({ label: s.name, attr: s.attr, level: savingThrowProfs[s.attr] })));
      y += 64;
      sectionTitle('Fertigkeiten', y);
      y += 16;
      checkColumns(y, 120, fertigkeiten.map(s => ({ label: `${s.name} (${s.attr})`, attr: s.attr, level: skillProfs[s.name] })));
      text('P = geübt, E = Expertise', margin, y + 124, 8, font, colors.accent);
      y += 142;
      box(margin, y, 160, 32, 'Passive Wahrnehmung', stats.passivePerception, 12);

      /* ---- Herkunft ---- */
      newPage('Hintergrund');
      y = contentTop;
      sectionTitle('Details', y);
      y += 16;
      boxRow(y, 32, [['Alter', data.alter], ['Glaube/Gottheit', data.glaube], ['Größenkategorie', data['größenkategorie']]]);
      y += 40;
      boxRow(y, 32, [['Körpergröße', data['körpergröße']], ['Gewicht (kg)', data.gewicht], ['Geschlecht', data.geschlecht]]);
      y += 40;
      boxRow(y, 32, [['Gesinnung', data.gesinnung], ['Augenfarbe', data.augenfarbe], ['Haarfarbe', data.haarfarbe]]);
      y += 48;
      sectionTitle('Aussehen & Geschichte', y);
      y += 16;
      richRow(y, 140, [['Aussehen', data.aussehen], ['Hintergrundgeschichte', data.hintergrundgeschichte]]);
      y += 156;
      sectionTitle('Persönlichkeit', y);
      y += 16;
      richRow(y, 100, [['Persönlichkeitsmerkmale', data['persönlichkeit']], ['Ideale', data.ideale]]);
      y += 108;
      richRow(y, 100, [['Bindungen', data.bindungen], ['Makel', data.makel]]);
      y += 108;
      richRow(y, contentBottom - y, [['Notizen', data.notizen]]);

      const images = [['Aussehen', data.aussehenBild], ['Karte', data.karteBild]].filter(([, src]) => src);
      if (images.length) {
        newPage('Bilder');
        const maxH = (contentBottom - contentTop) / 2 - 32;
        for (const [i, [title, src]] of images.entries()) {
          y = contentTop + i * (maxH + 32);
          sectionTitle(title, y);
          const jpeg = await compressDataUrl(src, 1600, 0.9); // null bei beschädigten Bildern
          if (!jpeg) { text('Dieses Bild konnte nicht gelesen werden.', margin, y + 20, 10); continue; }
          const image = await pdfDoc.embedJpg(jpeg);
          const { width, height } = image.scaleToFit(contentW, maxH);
          page.drawImage(image, { x: margin, y: pageH - y - 20 - height, width, height });
        }
      }

      /* ---- Zauber ---- */
      newPage('Zauber');
      y = contentTop;
      sectionTitle('Zauberwerte', y);
      y += 16;
      boxRow(y, 32, [['Zauberklasse', data.zaubklasse], ['Attribut', data.zaubattr], ['Zauber-SG', data.zaubsg], ['Zauber-SG (berechnet)', stats.spellDc]]);
      y += 48;
      const filled = lvl => Object.keys(data).some(key => key.startsWith(`zauber-${lvl}-`) && data[key]);
      const lastLevel = SPELL_LEVELS.filter(filled).pop() || 0;
      const lists = [['Zaubertricks', 'zauber-trick-', 10], ...SPELL_LEVELS.filter(lvl => lvl <= Math.max(5, lastLevel)).map(lvl => [`Stufe ${lvl}`, `zauber-${lvl}-`, 12])];
      sectionTitle('Zauberlisten', y);
      y += 16;
      lists.forEach(([title, prefix, count], i) => {
        const listH = 172;
        if (i && i % 3 === 0) y += listH + gap;
        if (y + listH > contentBottom) { newPage('Zauber'); y = contentTop; }
        spellList(margin + (i % 3) * (columnW(3) + gap), y, columnW(3), listH, title, prefix, count);
      });

      /* ---- Inventar ---- */
      const items = [];
      for (let i = 0; i < INV_MAX_ROWS; i++) {
        const item = ['name', 'anz', 'gew'].map(k => String(data[`inv-${k}-${i}`] || '').trim());
        if (item.some(Boolean)) items.push(item);
      }
      const rowH = 14;
      const tableH = 600;
      const rowsPerPage = Math.floor((tableH - 24) / rowH);
      for (let first = 0; first === 0 || first < items.length; first += rowsPerPage) {
        newPage('Inventar');
        y = contentTop;
        sectionTitle(first ? 'Inventar (Fortsetzung)' : 'Inventar', y);
        y += 16;
        frame(margin, y, contentW, tableH, colors.panel);
        const cols = [[margin + 6, contentW - 150], [margin + contentW - 120, 52], [margin + contentW - 62, 56]];
        ['Gegenstand', 'Anz.', 'Gew. (kg)'].forEach((label, c) => text(label, cols[c][0], y + 4, 9, fontBold, colors.accent));
        items.slice(first, first + rowsPerPage).forEach((item, r) => {
          item.forEach((value, c) => text(ellipsize(value || '-', cols[c][1], 9), cols[c][0], y + 20 + r * rowH, 9));
        });
      }
      y += tableH + 16;
      sectionTitle('Währung', y);
      y += 16;
      boxRow(y, 32, [['PM', data['währung-pp']], ['GM', data['währung-gm']], ['SM', data['währung-sm']], ['KM', data['währung-km']]]);

      /* ---- Fortsetzungen langer Texte ---- */
      if (overflow.length) {
        newPage('Texte');
        y = contentTop;
        overflow.forEach(({ label, paragraphs }) => {
          if (y + 60 > contentBottom) { newPage('Texte'); y = contentTop; }
          sectionTitle(label, y);
          y += 18;
          wrap(paragraphs, contentW, 10).forEach((line) => {
            if (y + 12 > contentBottom) { newPage('Texte'); y = contentTop; }
            text(line, margin, y, 10);
            y += 12;
          });
          y += 14;
        });
      }

      const pages = pdfDoc.getPages();
      pages.forEach((p, i) => {
        page = p;
        const label = `Seite ${i + 1}/${pages.length}`;
        text(label, pageW - margin - fontBold.widthOfTextAtSize(label, 9), 12, 9, fontBold, colors.accent);
      });
      return pdfDoc.save();
    }

    async function exportPDF() {
      const data = collectData();
      try {
        await ensurePdfLib();
      } catch (err) {
        uiToast('Für das erste PDF brauchst du eine Internetverbindung. Du kannst den Charakter solange als JSON sichern.', 'error');
        return;
      }
      try {
        const pdf = await buildPdf(data);
        const embedded = `\n${PDF_DATA_START}${toBase64Utf8(JSON.stringify(data))}\n${PDF_DATA_END}`;
        const saved = downloadFile(new Blob([pdf, embedded]), 'application/pdf', safeFilename(data.charaktername) + '.pdf');
        if (saved) uiToast('PDF erstellt. Du kannst es später auch wieder importieren.');
      } catch (err) {
        console.error(err);
        uiToast('Das PDF konnte nicht erstellt werden. Sichere den Charakter solange als JSON.', 'error');
      }
    }
