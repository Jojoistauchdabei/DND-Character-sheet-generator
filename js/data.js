/* Regeldaten und gemeinsame Helfer. */
    const klassen = ["Barbar","Barde","Kleriker","Druide","Kämpfer","Mönch","Paladin","Waldläufer","Schurke","Zauberer","Hexenmeister","Magier"];
    const völker = ["Zwerg","Elf","Gnom","Halbelf","Halbork","Halbling","Mensch","Teuflingsblut","Drachenkind"];
    const hintergründe = ["Akoluth","Betrüger","Krimineller","Unterhalter","Volksheld","Gildenhandwerker","Einsiedler","Adliger","Ausgestoßener","Weiser","Seemann","Soldat","Waisenkind","Söldner"];
    const fertigkeiten = [
      { name:"Akrobatik", attr:"GES" }, { name:"Arkane Kunde", attr:"INT" },
      { name:"Athletik", attr:"STR" }, { name:"Auftreten", attr:"CHA" },
      { name:"Einschüchtern", attr:"CHA" }, { name:"Fingerfertigkeit", attr:"GES" },
      { name:"Geschichte", attr:"INT" }, { name:"Heilkunde", attr:"WEI" },
      { name:"Heimlichkeit", attr:"GES" }, { name:"Mit Tieren umgehen", attr:"WEI" },
      { name:"Motiv erkennen", attr:"WEI" }, { name:"Nachforschungen", attr:"INT" },
      { name:"Naturkunde", attr:"INT" }, { name:"Religion", attr:"INT" },
      { name:"Täuschen", attr:"CHA" }, { name:"Überlebenskunst", attr:"WEI" },
      { name:"Überzeugen", attr:"CHA" }, { name:"Wahrnehmung", attr:"WEI" },
    ];

    const attrMap = { STR:"stärke", GES:"geschicklichkeit", KON:"konstitution", INT:"intelligenz", WEI:"weisheit", CHA:"charisma" };

    const attrAliases = {
      STR: 'STR', GES: 'GES', KON: 'KON', INT: 'INT', WEI: 'WEI', CHA: 'CHA',
      STAERKE: 'STR', GESCHICKLICHKEIT: 'GES', KONSTITUTION: 'KON',
      INTELLIGENZ: 'INT', WEISHEIT: 'WEI', CHARISMA: 'CHA'
    };
    function resolveAttrKey(value) {
      const raw = String(value || '').trim().toUpperCase()
        .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE');
      return attrAliases[raw] || null;
    }

    const baseAc = 10;
    const armorData = {
      "Keine": { bonus: 0, dexCap: null },
      "Gepolsterte Rüstung": { bonus: 1, dexCap: null },
      "Leder": { bonus: 1, dexCap: null },
      "Genietetes Leder": { bonus: 2, dexCap: null },
      "Fellrüstung": { bonus: 2, dexCap: 2 },
      "Kettenhemd": { bonus: 3, dexCap: 2 },
      "Schuppenpanzer": { bonus: 4, dexCap: 2 },
      "Brustplatte": { bonus: 4, dexCap: 2 },
      "Halbe Platte": { bonus: 5, dexCap: 2 },
      "Ringpanzer": { bonus: 4, dexCap: 0 },
      "Kettenpanzer": { bonus: 6, dexCap: 0 },
      "Schienenpanzer": { bonus: 7, dexCap: 0 },
      "Plattenpanzer": { bonus: 8, dexCap: 0 }
    };

    /* Stufe je Schlüssel: 0 nicht geübt, 1 geübt, 2 Expertise. Alte Stände speicherten true/false. */
    function normalizeProfs(keys, raw) {
      return Object.fromEntries(keys.map(key => {
        const level = Math.trunc(Number(raw && raw[key])) || 0;
        return [key, Math.max(0, Math.min(2, level))];
      }));
    }
    const normalizeSkillProfs = raw => normalizeProfs(fertigkeiten.map(s => s.name), raw);
    const normalizeSavingThrowProfs = raw => normalizeProfs(savingThrows.map(s => s.attr), raw);

    const savingThrows = [
    { name: "Stärke", attr: "STR" }, { name: "Geschicklichkeit", attr: "GES" },
    { name: "Konstitution", attr: "KON" }, { name: "Intelligenz", attr: "INT" },
    { name: "Weisheit", attr: "WEI" }, { name: "Charisma", attr: "CHA" },
  ];

    let savingThrowProfs = normalizeSavingThrowProfs();
    let skillProfs = normalizeSkillProfs();
    const getMod = (v) => Math.floor((v - 10) / 2);
    const getProf = (lvl) => 2 + Math.floor((lvl - 1) / 4);
    const fmtMod = (v) => v >= 0 ? `+${v}` : `${v}`;
    const safeFilename = (name) => String(name || '').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'charakter';

    /* Sicherheits-Helfer: HTML escapen + Rich-Text aus dem Editor bereinigen
     * (verhindert Script-Injection aus Import/Sync, ohne Formatierung zu verlieren). */
    function escapeHtml(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    }

    const RICH_TAGS = new Set(['P','BR','DIV','SPAN','B','STRONG','I','EM','U','S','STRIKE','DEL','H1','H2','H3','UL','OL','LI','HR','FONT','BLOCKQUOTE','SUB','SUP']);
    const RICH_ATTRS = new Set(['align', 'size', 'face', 'color']);
    const RICH_STYLES = ['text-align', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'color'];

    function sanitizeRichHtml(html) {
      const tpl = document.createElement('template');
      tpl.innerHTML = html == null ? '' : String(html);
      const clean = (node) => {
        [...node.childNodes].forEach(child => {
          if (child.nodeType === 8) { child.remove(); return; }
          if (child.nodeType !== 1) return;
          clean(child);
          if (!RICH_TAGS.has(child.tagName)) {
            child.replaceWith(...(['SCRIPT', 'STYLE'].includes(child.tagName) ? [] : child.childNodes));
            return;
          }
          const styles = RICH_STYLES.map(name => [name, child.style.getPropertyValue(name)]).filter(([, value]) => value);
          [...child.attributes].forEach(a => { if (!RICH_ATTRS.has(a.name)) child.removeAttribute(a.name); });
          styles.forEach(([name, value]) => child.style.setProperty(name, value));
        });
      };
      clean(tpl.content);
      return tpl.innerHTML;
    }

    /* Große Bibliotheken erst laden, wenn sie gebraucht werden. Nach einem Fehlschlag
     * versucht es der nächste Aufruf erneut. */
    const vendorPromises = {};
    function loadVendor(src) {
      vendorPromises[src] = vendorPromises[src] || new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => {
          script.remove();
          delete vendorPromises[src];
          reject(new Error(src + ' konnte nicht geladen werden.'));
        };
        document.head.appendChild(script);
      });
      return vendorPromises[src];
    }
    const ensurePdfLib = () => loadVendor('vendor/pdf-lib.min.js');
