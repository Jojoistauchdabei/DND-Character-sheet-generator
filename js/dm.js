/* DM-Modus: Würfel, Charakter-Assistent, Bestiarium, Arsenal, Kampfplaner und Wiki. */
    const DICE_TYPES = [4, 6, 8, 10, 12, 20, 100];

    const WIKI = {
      goblin:{t:'Goblin',img:'👺',body:'Kleine Humanoide. Meister des Hinterhalts: Flinke Flucht erlaubt Verstecken oder Rückzug als Bonusaktion.',links:['ork','heiltrank']},
      ork:{t:'Ork',img:'👹',body:'Aggressiv: darf sich als Bonusaktion auf Feinde zubewegen.',links:['goblin','langschwert']},
      eulenbaer:{t:'Eulenbär',img:'🦉',body:'Multiangriff Schnabel (1W10+5) + Klauen (2W8+5).',links:['troll','wolf']},
      troll:{t:'Troll',img:'🧌',body:'Regeneriert 10 TP pro Runde. Wird nur durch <b>Feuer</b> oder <b>Säure</b> dauerhaft getötet.',links:['jungdrache','feuerballstab']},
      jungdrache:{t:'Junger Roter Drache',img:'🐲',body:'Feuerodem 16W6 (SG 17 GES). Fliegt 24 m. Ideal als Akt-Boss.',links:['beholder','feuerballstab']},
      beholder:{t:'Betrachter',img:'👁️',body:'Antimagie-Kegel + 10 Augenstrahlen (Desintegration, Todesstrahl …).',links:['geist','jungdrache']},
      geist:{t:'Gespenst',img:'👻',body:'Kann besetzen, altert Opfer mit Horror-Blick. Resistenz gegen nicht-magische Waffen.',links:['skelett','bewusstlos']},
      skelett:{t:'Skelett',img:'💀',body:'Immun gegen Gift & Erschöpfung. Anfällig für Wuchtschaden.',links:['geist','vergiftet']},
      wolf:{t:'Düsterwolf',img:'🐺',body:'Rudeltaktik: <b>Vorteil</b>, wenn ein Verbündeter nah am Ziel ist. Kann umreißen (SG 13 STR).',links:['goblin','vorteil','liegend']},
      mimik:{t:'Mimik',img:'📦',body:'Tarnt sich als Truhe. Klebt Opfer fest (Entkommen SG 13).',links:['schleim','festgehalten']},
      schleim:{t:'Gallertwürfel',img:'🟩',body:'Fast unsichtbar in Gängen. Verschlungene Opfer sind zurückgehalten, ersticken und nehmen Säureschaden.',links:['mimik','zurueckgehalten']},
      bandit:{t:'Banditenhauptmann',img:'🥷',body:'Multiangriff + Parieren (+2 RK als Reaktion).',links:['ork','langschwert']},
      langschwert:{t:'Langschwert +1',img:'🗡️',body:'Magische Waffe. +1 auf Angriff & Schaden. 1W8+1 Hieb, vielseitig 1W10+1.',links:['bogen','angriffswurf']},
      feuerballstab:{t:'Stab des Feuerballs',img:'🔥',body:'7 Ladungen. Feuerball 8W6, SG 15. Regeneriert 1W6+1 bei Morgengrauen.',links:['jungdrache','zaubern']},
      heiltrank:{t:'Heiltrank',img:'🧪',body:'Superior: 8W4+8 TP. Aktion zum Trinken oder Verabreichen.',links:['amulett','lange-rast']},
      amulett:{t:'Amulett der Gesundheit',img:'📿',body:'Setzt KON auf 19 solange getragen. Braucht Einstimmung.',links:['heiltrank','konstitution']},
      ring:{t:'Ring des Schutzes',img:'💍',body:'+1 RK, +1 Rettungswürfe. Einstimmung erforderlich.',links:['umhang','rettungswurf']},
      umhang:{t:'Umhang der Elfen',img:'🧥',body:'Vorteil auf Heimlichkeit. In Schatten fast unsichtbar.',links:['stiefel','heimlichkeit']},
      kettenhemd:{t:'Mithril-Kettenhemd',img:'⛓️',body:'RK 13 + GES (max 2). Kein Nachteil auf Heimlichkeit, keine Stärke-Voraussetzung.',links:['langschwert','ruestungsklasse']},
      bagholding:{t:'Beutel des Haltens',img:'🎒',body:'Hält 250 kg / 2 m³, wiegt außen nur 7 kg. <b>Achtung:</b> Lebewesen ersticken darin.',links:['teppich','wuerfel']},
      bogen:{t:'Schwurbogen (Oathbow)',img:'🏹',body:'1W8 Schaden. Gegen den Schwurfeind Vorteil und +3W6 Schaden. Der Schwur endet, wenn er fällt oder nach 7 Tagen.',links:['langschwert','angriffswurf']},
      stiefel:{t:'Stiefel der Geschwindigkeit',img:'🥾',body:'Bonusaktion: Bewegung verdoppelt, Gelegenheitsangriffe gegen dich mit Nachteil.',links:['umhang','gelegenheit']},
      teppich:{t:'Fliegender Teppich',img:'🧞',body:'Fliegt 9 m, trägt bis 400 kg. Folgt per Befehlswort.',links:['bagholding','initiative']},
      wuerfel:{t:'Würfel der Macht',img:'🎲',body:'Einmal pro Tag einen Wurf wiederholen. DM-Laune inklusive.',links:['vorteil','bagholding']},
      staerke:{t:'Stärke (STR)',img:'💪',body:'Misst Körperkraft. Mod = (Wert-10)/2. Wichtig für <b>Athletik</b>, Nahkampf und Traglast.',links:['athletik','angriffswurf']},
      geschicklichkeit:{t:'Geschicklichkeit (GES)',img:'🤸',body:'Misst Flinkheit. Wichtig für RK, Initiative, Heimlichkeit und Fernkampf.',links:['initiative','ruestungsklasse']},
      konstitution:{t:'Konstitution (KON)',img:'❤️',body:'Misst Zähigkeit. Bestimmt TP pro Stufe und KON-Rettungswürfe (Konzentration).',links:['trefferpunkte','konzentration']},
      intelligenz:{t:'Intelligenz (INT)',img:'🧠',body:'Misst Wissen. Wichtig für Arkane Kunde, Nachforschungen und Magier-Zaubern.',links:['arkane-kunde','magier']},
      weisheit:{t:'Weisheit (WEI)',img:'🦉',body:'Misst Wahrnehmung und Einsicht. Wichtig für Wahrnehmung, Heilkunde und Kleriker.',links:['wahrnehmung','kleriker']},
      charisma:{t:'Charisma (CHA)',img:'✨',body:'Misst Ausstrahlung. Wichtig für Überzeugen, Auftreten und Hexenmeister / Barden.',links:['ueberzeugen','hexenmeister']},
      akrobatik:{t:'Akrobatik',img:'🤸',body:'GES-Fertigkeit: Balance, Saltos, Stürze abfangen. Nützlich bei Verfolgung und Fallen.',links:['geschicklichkeit','athletik']},
      'arkane-kunde':{t:'Arkane Kunde',img:'🔮',body:'INT-Fertigkeit: Wissen über Magie, Zauber, Ebenen und magische Kreaturen.',links:['intelligenz','zaubern']},
      athletik:{t:'Athletik',img:'🏋️',body:'Stärke-Fertigkeit: Klettern, Schwimmen, Springen, Ringen.',links:['staerke','akrobatik']},
      auftreten:{t:'Auftreten',img:'🎭',body:'CHA-Fertigkeit: Bühnenkunst, Musik, Ablenkung. Beeindruckt Publikum.',links:['charisma','taeuschen']},
      einschuechtern:{t:'Einschüchtern',img:'😠',body:'CHA-Fertigkeit: Drohen, verhören, Gegner zum Rückzug zwingen.',links:['charisma','veraengstigt']},
      fingerfertigkeit:{t:'Fingerfertigkeit',img:'🖐️',body:'GES-Fertigkeit: Schlösser, Fallen, Taschendiebstahl, feine Werkzeuge.',links:['geschicklichkeit','heimlichkeit']},
      geschichte:{t:'Geschichte',img:'📜',body:'INT-Fertigkeit: Wissen über Reiche, Kriege, Legenden und Adelslinien.',links:['intelligenz','religion']},
      heilkunde:{t:'Heilkunde',img:'🌿',body:'WEI-Fertigkeit: Wunden versorgen, Krankheiten erkennen, Verbündete stabilisieren.',links:['weisheit','heiltrank']},
      heimlichkeit:{t:'Heimlichkeit',img:'🥷',body:'GES-Fertigkeit: Leise bewegen, sich verstecken. Gegen passive Wahrnehmung.',links:['geschicklichkeit','umhang']},
      tiere:{t:'Mit Tieren umgehen',img:'🐴',body:'WEI-Fertigkeit: Reittiere beruhigen, Tiere zähmen, Absichten deuten.',links:['weisheit','naturkunde']},
      motiv:{t:'Motiv erkennen',img:'👁️',body:'WEI-Fertigkeit: Lügen durchschauen, Absichten lesen. Gegen Täuschen.',links:['weisheit','taeuschen']},
      nachforschungen:{t:'Nachforschungen',img:'🔍',body:'INT-Fertigkeit: Hinweise suchen, Bibliotheken wälzen, Spuren auswerten.',links:['intelligenz','wahrnehmung']},
      naturkunde:{t:'Naturkunde',img:'🌲',body:'INT-Fertigkeit: Pflanzen, Tiere, Wetter und Wildnis-Wissen. Für Druiden ideal.',links:['intelligenz','druide']},
      religion:{t:'Religion',img:'⛪',body:'INT-Fertigkeit: Götter, Riten, Untote und heilige Symbole erkennen.',links:['intelligenz','kleriker']},
      taeuschen:{t:'Täuschen',img:'🃏',body:'CHA-Fertigkeit: Lügen, Verkleiden, Fälschen. Gegen Motiv erkennen.',links:['charisma','motiv']},
      ueberlebenskunst:{t:'Überlebenskunst',img:'🏕️',body:'WEI-Fertigkeit: Spuren lesen, jagen, Orientierung, Wetter vorhersagen.',links:['weisheit','naturkunde']},
      ueberzeugen:{t:'Überzeugen',img:'💬',body:'CHA-Fertigkeit: Verhandeln, ehrlich überreden, Allianzen schmieden.',links:['charisma','motiv']},
      wahrnehmung:{t:'Wahrnehmung',img:'👀',body:'WEI-Fertigkeit: Wichtigste Fertigkeit. Hinterhalte, Fallen und Geheimtüren entdecken.',links:['weisheit','nachforschungen']},
      blind:{t:'Blind',img:'🙈',body:'Sieht nichts. Angriffe des Blinden mit Nachteil, Angriffe gegen ihn mit <b>Vorteil</b>.',links:['vorteil','taub']},
      bezaubert:{t:'Bezaubert',img:'💘',body:'Kann Bezauberer nicht angreifen. Bezauberer hat Vorteil auf soziale Würfe gegen dich.',links:['veraengstigt','motiv']},
      taub:{t:'Taub',img:'🙉',body:'Hört nichts. Automatischer Fehlschlag bei Würfen, die Gehör erfordern.',links:['blind','wahrnehmung']},
      veraengstigt:{t:'Verängstigt',img:'😱',body:'Nachteil auf Würfe solange Quelle sichtbar. Kann sich nicht freiwillig nähern.',links:['bezaubert','einschuechtern']},
      festgehalten:{t:'Festgehalten',img:'🤼',body:'Tempo 0. Angriffe gegen dich oft mit Vorteil. Entkommen per Athletik.',links:['zurueckgehalten','athletik']},
      handlungsunfaehig:{t:'Handlungsunfähig',img:'🚫',body:'Keine Aktionen und Reaktionen. Oberbegriff für viele harte Zustände.',links:['betaeubt','bewusstlos']},
      unsichtbar:{t:'Unsichtbar',img:'👤',body:'Angriffe mit Vorteil, Angriffe gegen dich mit Nachteil. Braucht Sicht zum Zielen.',links:['heimlichkeit','vorteil']},
      gelaehmt:{t:'Gelähmt',img:'🧊',body:'Handlungsunfähig, kein Move. STR/DEX-Rettung Fehlschlag. Angriffe mit Vorteil, Treffer aus 1,5 m kritisch.',links:['betaeubt','versteinert']},
      versteinert:{t:'Versteinert',img:'🗿',body:'Verwandelt in Stein. Handlungsunfähig, Resistenz gegen alles, immun gegen Gift. Gewicht x10.',links:['gelaehmt','vergiftet']},
      vergiftet:{t:'Vergiftet',img:'🤢',body:'Nachteil auf Angriffs- und Attributswürfe. Gift-Schaden variiert stark.',links:['versteinert','konstitution']},
      liegend:{t:'Liegend',img:'🛌',body:'Nahkampf gegen dich mit Vorteil, Fernkampf mit Nachteil. Aufstehen kostet halbe Bewegung.',links:['bewusstlos','gelegenheit']},
      zurueckgehalten:{t:'Zurückgehalten',img:'🕸️',body:'Tempo 0, Nachteil auf Angriffe und GES-Rettung. Angriffe gegen dich mit Vorteil.',links:['festgehalten','gelaehmt']},
      betaeubt:{t:'Betäubt',img:'💫',body:'Zustand: handlungsunfähig, kein Move, automatischer Fehlschlag bei STR/DEX-Rettung. Angriffe haben Vorteil.',links:['bewusstlos','handlungsunfaehig']},
      bewusstlos:{t:'Bewusstlos',img:'😵',body:'Liegend, handlungsunfähig. Angriffe aus 1,5m sind kritisch bei Treffer.',links:['betaeubt','liegend']},
      erschoepfung:{t:'Erschöpfung',img:'🥵',body:'6 Stufen: von Nachteil bis Tod. Lange Rast heilt 1 Stufe. Gefährlichster Langzeit-Zustand.',links:['lange-rast','vergiftet']},
      vorteil:{t:'Vorteil / Nachteil',img:'🎲',body:'Würfle 2W20, nimm höher (Vorteil) oder niedriger (Nachteil). Stapelt nicht.',links:['betaeubt','unsichtbar']},
      rast:{t:'Rast',img:'⛺',body:'Kurze Rast (1h): Hit Dice zum Heilen. Lange Rast (8h): alles voll, halbe Hit Dice zurück.',links:['heiltrank','kurze-rast']},
      'kurze-rast':{t:'Kurze Rast',img:'🔥',body:'Mind. 1 Stunde. Gib Trefferwürfel aus zum Heilen. Zauberer regeneriert Slots (Arkane Erholung).',links:['rast','lange-rast']},
      'lange-rast':{t:'Lange Rast',img:'🌙',body:'8 Stunden (6 Schlaf). TP voll, halbe Trefferwürfel zurück, 1 Erschöpfung weg. Max 1x pro 24h.',links:['rast','kurze-rast']},
      initiative:{t:'Initiative',img:'⚡',body:'W20 + GES-Mod zu Kampfbeginn. Höchster Wert handelt zuerst. Gleichstand: GES-Vergleich.',links:['geschicklichkeit','gelegenheit']},
      ruestungsklasse:{t:'Rüstungsklasse (RK)',img:'🛡️',body:'Angriff trifft bei Wurf >= RK. Basis 10 + GES + Rüstung + Schild. Höher ist besser.',links:['geschicklichkeit','kettenhemd']},
      trefferpunkte:{t:'Trefferpunkte (TP)',img:'❤️',body:'Bei 0 TP bewusstlos + Todesrettungswürfe (3 Erfolge leben). Heilung und Hit Dice füllen auf.',links:['konstitution','bewusstlos']},
      uebungsbonus:{t:'Übungsbonus',img:'🎖️',body:'+2 (Stufe 1) bis +6 (Stufe 17+). Addiert auf geübte Angriffe, Rettungen und Fertigkeiten.',links:['angriffswurf','rettungswurf']},
      rettungswurf:{t:'Rettungswurf',img:'🎲',body:'W20 + Attributs-Mod (+Übung wenn geübt) gegen SG. Erfolg = halb/kein Schaden.',links:['uebungsbonus','zauber-sg']},
      konzentration:{t:'Konzentration',img:'🧘',body:'Max 1 Konzentrations-Zauber aktiv. Schaden: KON-Rettung SG 10 oder halber Schaden. Endet bei Bewusstlosigkeit.',links:['zaubern','konstitution']},
      gelegenheit:{t:'Gelegenheitsangriff',img:'⚔️',body:'Reaktion: ein Nahkampfangriff wenn Gegner deine Reichweite verlässt. Einmal pro Runde.',links:['initiative','stiefel']},
      schwierigkeit:{t:'Herausforderung (HG)',img:'💀',body:'HG misst Monsterstärke. HG 1/4 = 50 XP, HG 5 = 1800 XP. Passt HG an Gruppenstufe an.',links:['xp','wolf']},
      xp:{t:'Erfahrungspunkte (XP)',img:'⭐',body:'Monster-XP durch Gruppe teilen. Stufenaufstieg nach DM-Tabelle. Kampf-Rechner nutzt adjustierte XP.',links:['schwierigkeit','uebungsbonus']},
      zaubern:{t:'Zaubern',img:'✨',body:'Aktion + Slots verbrauchen. Volle Zauberer kennen viele Zauber, Hexenmeister wenige aber flexible.',links:['zaubergrad','konzentration']},
      zaubergrad:{t:'Zaubergrad',img:'📚',body:'Grad 0 = Zaubertrick (immer). Grad 1-9 braucht Slots. Höher wirken = stärkerer Effekt.',links:['zaubern','zauber-sg']},
      'zauber-sg':{t:'Zauber-SG',img:'🎯',body:'SG = 8 + Übung + Zauberattribut-Mod. Gegner würfelt Rettung dagegen. Steigt mit Stufe.',links:['rettungswurf','zaubergrad']},
      angriffswurf:{t:'Zauberangriff',img:'🔥',body:'W20 + Übung + Zauber-Mod gegen RK. Krit bei 20 (doppelter Schaden). Zaubertricks skalieren.',links:['zauber-sg','uebungsbonus']},
      barbar:{t:'Barbar',img:'🪓',body:'W12 TP. <b>Wut:</b> +Schaden +Resistenz. Ungerüstete Verteidigung, brutale Krits.',links:['kaempfer','staerke']},
      barde:{t:'Barde',img:'🎶',body:'W8 TP. Bardeninspiration (W6+), Vielkönner, volle Zauber (CHA). Meister der Worte.',links:['schurke','charisma']},
      kleriker:{t:'Kleriker',img:'🙏',body:'W8 TP. Göttliche Magie (WEI). Heilt, vertreibt Untote, trägt mittlere Rüstung.',links:['paladin','weisheit']},
      druide:{t:'Druide',img:'🌿',body:'W8 TP. Wildgestalt (Tierform), Naturmagie (WEI). Spricht Druidisch.',links:['waldlaeufer','naturkunde']},
      kaempfer:{t:'Kämpfer',img:'⚔️',body:'W10 TP. Kampfstil, Taktischer Geist, Extra-Angriffe. Vielseitigster Krieger.',links:['barbar','paladin']},
      moench:{t:'Mönch',img:'🥋',body:'W8 TP. Ki-Punkte: Flurry, Stunning Strike, unbewaffnet stark. Hohe Mobilität.',links:['schurke','geschicklichkeit']},
      paladin:{t:'Paladin',img:'🛡️',body:'W10 TP. Göttliches Niederstrecken (Smite), Aura, Heilung. Eid + CHA-Zauber.',links:['kleriker','kaempfer']},
      waldlaeufer:{t:'Waldläufer',img:'🏹',body:'W10 TP. Lieblingsfeind, Jägerzauber, Wildnis-Experte. Bogen oder zwei Waffen.',links:['druide','ueberlebenskunst']},
      schurke:{t:'Schurke',img:'🗡️',body:'W8 TP. Hinterhältiger Angriff (+Schaden mit Vorteil), Expertise, Gauner-Talente.',links:['barde','heimlichkeit']},
      zauberer:{t:'Zauberer (Sorcerer)',img:'🌟',body:'W6 TP. Angeborene Magie (CHA), Zauberpunkte + Metamagie. Wenige Zauber, flexibel.',links:['magier','hexenmeister']},
      hexenmeister:{t:'Hexenmeister',img:'😈',body:'W8 TP. Paktmagie (CHA, kurze Rast!), Anrufungen, okkulter Patron.',links:['zauberer','kurze-rast']},
      magier:{t:'Magier',img:'🧙',body:'W6 TP. Zauberbuch, Arkane Erholung, größte Zauberliste (INT). Zerbrechlich aber mächtig.',links:['zauberer','intelligenz']},
      zwerg:{t:'Zwerg',img:'⛰️',body:'+2 KON. Gift-Resistenz, Dunkelsicht, Steinspürnase. Langsam aber zäh (7,5 m).',links:['mensch','konstitution']},
      elf:{t:'Elf',img:'🧝',body:'+2 GES. Feensinn (Schlafimmun), Dunkelsicht, 4h-Trance statt Schlaf.',links:['halbelf','geschicklichkeit']},
      gnom:{t:'Gnom',img:'🔧',body:'+2 INT. Gnomenschlauheit (Vorteil INT/WEI/CHA-Rettung vs. Magie). Klein, pfiffig.',links:['halbling','intelligenz']},
      halbelf:{t:'Halbelf',img:'🌗',body:'+2 CHA, +1/+1 frei. Feenblut, 2 freie Fertigkeiten. Charismatisch und vielseitig.',links:['elf','mensch']},
      halbork:{t:'Halbork',img:'👹',body:'+2 STR, +1 KON. Durchhalten (1x bei 0 TP auf 1 TP), brutale Krits. Einschüchternd.',links:['zwerg','staerke']},
      halbling:{t:'Halbling',img:'🍀',body:'+2 GES. Glück: 1en wiederholen. Klein, mutig, schleicht durch Beine.',links:['gnom','geschicklichkeit']},
      mensch:{t:'Mensch',img:'🧑',body:'+1 alle Attribute (Standard). Vielseitig, ehrgeizig, überall zuhause. Beste Wahl für Einsteiger.',links:['halbelf','zwerg']},
      teuflingsblut:{t:'Teuflingsblut (Tiefling)',img:'😈',body:'+2 CHA, +1 INT. Höllenresistenz (Feuer), Thaumaturgie, Dunkelsicht. Dramatisch.',links:['hexenmeister','mensch']},
      drachenkind:{t:'Drachenkind',img:'🐲',body:'+2 STR, +1 CHA. Odemwaffe (Element nach Drache) + Schadensresistenz. Stolz.',links:['halbork','jungdrache']},
    };
    function readDmHP() {
      try {
        const v = JSON.parse(localStorage.getItem('dndDM_HP'));
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      } catch (e) { return {}; }
    }
    let dmHP = readDmHP();

    function saveDmHP() {
      try {
        localStorage.setItem('dndDM_HP', JSON.stringify(dmHP));
      } catch (e) {
        uiToast('Die Trefferpunkte konnten nicht gespeichert werden, der Speicher ist voll.', 'error');
        return;
      }
      if (window.__cloudSync) window.__cloudSync.saveDmState();
    }
    function hpOf(id, max) {
      const hp = dmHP[id];
      return hp >= 0 && hp <= max ? hp : max;
    }
    function dmgHeal(id, max, delta) {
      dmHP[id] = Math.max(0, Math.min(max, hpOf(id, max) + delta));
      saveDmHP();
      const call = document.activeElement.getAttribute('onclick');
      renderCreatures();
      const again = [...document.querySelectorAll('#creatureList button')].find(b => b.getAttribute('onclick') === call);
      if (again) again.focus();
    }
    function resetAllHp() {
      const before = dmHP;
      dmHP = {};
      saveDmHP();
      renderCreatures();
      uiToast('Alle Trefferpunkte sind wieder voll.', 'success', { action: 'Rückgängig', onAction: () => { dmHP = before; saveDmHP(); renderCreatures(); } });
    }

    const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---- Reiter ---- */
    const DM_TABS = ['dmDice', 'dmCreator', 'dmCreatures', 'dmItems', 'dmFight', 'dmWiki'];
    let dmTab = 'dmDice';
    function showDMTab(id) {
      dmTab = DM_TABS.includes(id) ? id : 'dmDice';
      document.querySelectorAll('#pageDM .dm-tab').forEach(b => {
        const on = b.dataset.dmtab === dmTab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center' });
      });
      document.querySelectorAll('#pageDM .dm-panel').forEach(p => p.classList.toggle('active', p.id === dmTab));
      if (dmTab === 'dmDice') threeInitDice();
      if (dmTab === 'dmFight') loadPartyFromSlots();
      try { localStorage.setItem('dndDM_Tab', dmTab); } catch (e) { /* nur Komfort */ }
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
    function bindDMTabs() {
      document.querySelectorAll('#pageDM .dm-tab').forEach(b => { b.onclick = () => showDMTab(b.dataset.dmtab); });
      document.getElementById('dmTabs').onkeydown = (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = DM_TABS[(DM_TABS.indexOf(dmTab) + step + DM_TABS.length) % DM_TABS.length];
        showDMTab(next);
        document.querySelector(`#dmTabs [data-dmtab="${next}"]`).focus();
      };
    }

    /* ---- Würfel: Auswahl, Wurf und flache Ansicht ohne WebGL ---- */
    const DICE_GLYPH = { 4: '▲', 6: '■', 8: '◆', 10: '⬠', 12: '⬟', 20: '⬢', 100: '%' };
    let currentDie = 20;
    let rollTimer = null;

    function buildDiceCube(sides, label) {
      document.getElementById('diceCube').innerHTML =
        `<div class="dice-shape d${sides}"><span>${label}</span><small>W${sides}</small></div>`;
    }
    function renderDiceSelect() {
      const box = document.getElementById('diceSelect');
      box.innerHTML = '';
      DICE_TYPES.forEach(d => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `${DICE_GLYPH[d]} W${d}`;
        b.className = d === currentDie ? 'picked' : 'inactive';
        b.setAttribute('aria-pressed', String(d === currentDie));
        b.onclick = () => { selectDie(d); box.children[DICE_TYPES.indexOf(d)].focus(); };
        box.appendChild(b);
      });
    }
    function selectDie(d) {
      clearTimeout(rollTimer);
      currentDie = d;
      document.getElementById('diceResult').textContent = '–';
      document.getElementById('diceLabel').textContent = 'W' + d;
      buildDiceCube(d, d === 100 ? '00' : d);
      threeSetDie(d);
      renderDiceSelect();
    }
    function pushDiceLog(text) {
      const log = document.getElementById('diceLog');
      log.querySelector('.dm-empty')?.remove();
      const div = document.createElement('div');
      div.textContent = text;
      log.prepend(div);
    }
    function clearDiceLog() {
      document.getElementById('diceLog').innerHTML = '<div class="dm-empty">Noch keine Würfe.</div>';
    }

    const diceMod = () => parseInt(document.getElementById('diceMod').value, 10) || 0;
    const modText = mod => mod ? ` ${mod < 0 ? '−' : '+'} ${Math.abs(mod)}` : '';
    const rollDie = sides => 1 + Math.floor(Math.random() * sides);

    /* shown: Augenzahl auf dem Würfel, total: Ergebnis mit Modifikator. */
    function showRoll(shown, total, label) {
      const cube = document.getElementById('diceCube');
      cube.classList.remove('rolling');
      void cube.offsetWidth; // startet die Animation neu
      cube.classList.add('rolling');
      threeRoll(shown);
      clearTimeout(rollTimer);
      rollTimer = setTimeout(() => {
        document.getElementById('diceResult').textContent = total;
        document.getElementById('diceLabel').textContent = label;
        buildDiceCube(currentDie, shown);
      }, reducedMotion() ? 0 : 450);
    }
    function rollDice3D() {
      const count = Math.max(1, Math.min(20, parseInt(document.getElementById('diceCount').value, 10) || 1));
      const mod = diceMod();
      const rolls = Array.from({ length: count }, () => rollDie(currentDie));
      const total = rolls.reduce((a, b) => a + b, mod);
      showRoll(rolls[0], total, 'W' + currentDie + (count > 1 ? ` x${count}` : ''));
      pushDiceLog(`${count}W${currentDie} [${rolls.join(', ')}]${modText(mod)} = ${total}`);
    }
    function rollAdvantage(isAdv) {
      if (currentDie !== 20) selectDie(20);
      const rolls = [rollDie(20), rollDie(20)];
      const win = isAdv ? Math.max(...rolls) : Math.min(...rolls);
      const mod = diceMod();
      const label = isAdv ? 'Vorteil' : 'Nachteil';
      showRoll(win, win + mod, label);
      pushDiceLog(`${label} [${rolls.join(', ')}] → ${win}${modText(mod)} = ${win + mod}`);
    }

    /* ---- 3D-Würfel (three.js); bis zum Laden und ohne WebGL gilt die flache Ansicht ---- */
    let threeDice = null;
    let threeInitStarted = false;

    function makeNumberTexture(text) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const ctx = cv.getContext('2d');
      ctx.font = 'bold 150px Cinzel, Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(245,236,217,0.95)';
      ctx.strokeText(text, 128, 136);
      ctx.fillStyle = '#6b4423';
      ctx.fillText(text, 128, 136);
      const tex = new THREE.CanvasTexture(cv);
      tex.anisotropy = 4;
      return tex;
    }

    /* Druckt labels auf die Flächen von geo und merkt sich je Fläche in faces, wie sie
     * liegt. coneOnly lässt die Böden der Kegel aus, die im Inneren des W10 liegen. */
    function addFaceNumbers(holder, geo, labels, size, pushOut, faces, coneOnly) {
      const T = THREE;
      const pos = geo.attributes.position;
      const corner = i => new T.Vector3().fromBufferAttribute(pos, geo.index ? geo.index.array[i] : i);
      const groups = []; // Dreiecke mit gleicher Normale bilden eine Fläche (Fünfecke des W12)
      for (let i = 0; i < (geo.index ? geo.index.count : pos.count); i += 3) {
        const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
        const normal = new T.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (normal.length() < 1e-6) continue;
        normal.normalize();
        if (coneOnly && Math.hypot(normal.x, normal.z) < 0.3) continue;
        let group = groups.find(g => g.normal.dot(normal) > 0.998);
        if (!group) { group = { normal, centers: [] }; groups.push(group); }
        group.centers.push(a.add(b).add(c).multiplyScalar(1 / 3));
      }
      groups.forEach(({ normal, centers }, i) => {
        const mesh = new T.Mesh(
          new T.PlaneGeometry(size, size),
          new T.MeshBasicMaterial({ map: makeNumberTexture(labels[i]), transparent: true, depthWrite: false })
        );
        mesh.renderOrder = 2;
        centers.forEach(c => mesh.position.add(c));
        mesh.position.multiplyScalar(pushOut / centers.length);
        holder.add(mesh);
        faces.push({ label: labels[i], holder, normal, mesh });
      });
    }

    const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

    /* Baut den Würfel. userData.faces: je Fläche Beschriftung, der drehbare Körper (body)
     * und die Lage der Zahl darin (basis). Beim W100 sind es zwei Körper. */
    function threeDieGroup(sides) {
      const T = THREE;
      const die = new T.Group();
      const faces = die.userData.faces = [];
      const mat = new T.MeshStandardMaterial({ color: 0xead9b8, roughness: 0.5, metalness: 0.25, flatShading: true });
      const edge = new T.LineBasicMaterial({ color: 0x8b5a2b });

      const solid = (geo, labels, size, pushOut = 1.05, coneOnly = false) => {
        const holder = new T.Group();
        holder.add(new T.Mesh(geo, mat), new T.LineSegments(new T.EdgesGeometry(geo, 15), edge));
        addFaceNumbers(holder, geo, labels, size, pushOut, faces, coneOnly);
        return holder;
      };
      const bipyramid = (scale, labels) => {
        const body = new T.Group();
        const cone = () => new T.ConeGeometry(1.0, 0.95, 5);
        const upper = solid(cone(), labels.slice(0, 5), 0.5, 1.1, true);
        const lower = solid(cone(), labels.slice(5), 0.5, 1.1, true);
        upper.position.y = 0.475;
        lower.position.y = -0.475;
        lower.rotation.set(Math.PI, Math.PI / 5, 0);
        body.add(upper, lower);
        body.rotation.y = Math.PI / 5;
        body.scale.setScalar(scale);
        return body;
      };

      const digits = range(0, 9);
      if (sides === 4) die.add(solid(new T.TetrahedronGeometry(1.55), range(1, 4), 0.55));
      else if (sides === 6) die.add(solid(new T.BoxGeometry(1.5, 1.5, 1.5), ['1', '6', '2', '5', '3', '4'], 0.55));
      else if (sides === 8) die.add(solid(new T.OctahedronGeometry(1.35), range(1, 8), 0.5));
      else if (sides === 10) die.add(bipyramid(1.15, digits));
      else if (sides === 12) die.add(solid(new T.DodecahedronGeometry(1.2), range(1, 12), 0.45));
      else if (sides === 20) die.add(solid(new T.IcosahedronGeometry(1.25), range(1, 20), 0.42));
      else {
        const tens = bipyramid(0.78, digits.map(d => d + '0'));
        const ones = bipyramid(0.78, digits);
        tens.position.x = -0.85;
        ones.position.x = 0.85;
        die.add(tens, ones);
        faces.forEach(f => { f.body = f.holder.parent; });
      }

      // Zahlen aufrecht auf ihre Flächen legen, in Ruhelage zeigt oben nach +Y.
      die.updateMatrixWorld(true);
      const up = new T.Vector3(0, 1, 0);
      faces.forEach(f => {
        const holderQ = f.holder.getWorldQuaternion(new T.Quaternion());
        const z = f.normal.applyQuaternion(holderQ);
        const x = new T.Vector3().crossVectors(up, z);
        if (x.length() < 1e-3) x.set(1, 0, 0);
        x.normalize();
        const y = new T.Vector3().crossVectors(z, x);
        const world = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
        f.mesh.quaternion.copy(holderQ.invert().multiply(world));
        f.basis = f.body ? f.body.quaternion.clone().invert().multiply(world) : world;
      });
      return die;
    }

    function threeSetDie(sides) {
      const d = threeDice;
      if (!d) return;
      d.shown = d.settle = null;
      d.held = false;
      d.vx = d.vy = d.vz = 0;
      if (d.die) {
        d.group.remove(d.die);
        d.die.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (o.material.map) o.material.map.dispose();
            o.material.dispose();
          }
        });
      }
      d.die = threeDieGroup(sides);
      d.group.add(d.die);
    }

    function threeRoll(shown) {
      const d = threeDice;
      if (!d) return;
      d.shown = shown;
      d.settle = null;
      d.held = false;
      if (reducedMotion()) {
        threeBeginSettle(d);
        d.settle.t = 1;
        return;
      }
      const spin = () => (10 + Math.random() * 8) * (Math.random() < 0.5 ? -1 : 1);
      d.vx = spin();
      d.vy = spin();
      d.vz = Math.random() * 6 - 3;
      d.rollT = 0;
    }

    /* Das Ergebnis aufrecht zur Kamera drehen. */
    function threeBeginSettle(d) {
      const value = d.shown;
      d.shown = null;
      const labels = currentDie === 100
        ? [Math.floor(value / 10) % 10 + '0', String(value % 10)]
        : [String(currentDie === 10 ? value % 10 : value)];
      const turns = labels.map((label) => {
        const face = d.die.userData.faces.find(f => f.label === label);
        const obj = face.body || d.group;
        return { obj, from: obj.quaternion.clone(), to: d.camera.quaternion.clone().multiply(face.basis.clone().invert()) };
      });
      // Beim W100 drehen sich die beiden Körper einzeln, nebeneinander stehend.
      if (currentDie === 100) turns.push({ obj: d.group, from: d.group.quaternion.clone(), to: new THREE.Quaternion() });
      d.settle = { t: 0, turns };
    }

    function threeTick() {
      const d = threeDice;
      requestAnimationFrame(threeTick);
      const now = performance.now();
      const dt = Math.min(0.05, (now - d.last) / 1000);
      d.last = now;
      const visible = ['pageDM', 'dmDice'].every(id => document.getElementById(id).classList.contains('active'));
      if (!visible) return;
      if (d.settle) {
        d.settle.t += dt / 0.6;
        const k = 1 - Math.pow(1 - Math.min(1, d.settle.t), 3);
        d.settle.turns.forEach(({ obj, from, to }) => obj.quaternion.slerpQuaternions(from, to, k));
        d.group.position.y *= 0.9;
        if (d.settle.t >= 1) { d.settle = null; d.held = true; }
      } else if (Math.hypot(d.vx, d.vy, d.vz) > 3.0) {
        d.group.rotation.x += d.vx * dt;
        d.group.rotation.y += d.vy * dt;
        d.group.rotation.z += d.vz * dt;
        const damp = Math.pow(0.1, dt);
        d.vx *= damp; d.vy *= damp; d.vz *= damp;
        d.rollT += dt;
        d.group.position.y = Math.abs(Math.sin(Math.min(1, d.rollT / 1.3) * Math.PI)) * 0.45;
      } else {
        d.vx = d.vy = d.vz = 0;
        if (d.shown != null) threeBeginSettle(d);
        else if (!d.held && !reducedMotion()) d.group.rotation.y += dt * 0.5;
        d.group.position.y *= 0.9;
      }
      d.renderer.render(d.scene, d.camera);
    }

    async function threeInitDice() {
      if (threeInitStarted) return;
      threeInitStarted = true;
      try {
        await loadVendor('vendor/three.min.js');
        const T = THREE;
        const mount = document.getElementById('dice3d');
        const W = 240, H = 200;
        const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
        mount.appendChild(renderer.domElement);
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(38, W / H, 0.1, 100);
        camera.position.set(0, 0.9, 4.8);
        camera.lookAt(0, 0, 0);
        scene.add(new T.AmbientLight(0xfff2dd, 0.8));
        const key = new T.DirectionalLight(0xffffff, 0.85);
        key.position.set(3, 5, 4);
        const rim = new T.DirectionalLight(0xd6a670, 0.45);
        rim.position.set(-4, -2, -3);
        const group = new T.Group();
        scene.add(key, rim, group);
        threeDice = { renderer, scene, camera, group, die: null, shown: null, settle: null, held: false, vx: 0, vy: 0, vz: 0, rollT: 0, last: performance.now() };
        threeSetDie(currentDie);
        mount.style.display = 'block';
        document.querySelector('#pageDM .dice-scene').style.display = 'none';
        requestAnimationFrame(threeTick);
      } catch (e) {
        console.warn('3D-Würfel nicht verfügbar:', e);
        threeInitStarted = !!window.THREE; // nicht geladen: beim nächsten Öffnen erneut versuchen
      }
    }

    /* ---- Charakter-Assistent ---- */
    const CREATOR_VOLK = [
      { n: 'Mensch', bonus: { STR: 1, GES: 1, KON: 1, INT: 1, WEI: 1, CHA: 1 }, d: 'Vielseitig, ehrgeizig' },
      { n: 'Elf', bonus: { GES: 2 }, d: 'Feensinn, lange Rast 4h' },
      { n: 'Halbelf', bonus: { CHA: 2 }, d: 'Dazu +1 auf zwei Attribute nach Wahl' },
      { n: 'Zwerg', bonus: { KON: 2 }, speed: 7.5, d: 'Gift-Resistenz, Steinspürnase' },
      { n: 'Halbling', bonus: { GES: 2 }, speed: 7.5, d: 'Glück: 1en wiederholen' },
      { n: 'Drachenkind', bonus: { STR: 2, CHA: 1 }, d: 'Odemwaffe + Resistenz' },
      { n: 'Gnom', bonus: { INT: 2 }, speed: 7.5, d: 'Gnomenschlauheit' },
      { n: 'Halbork', bonus: { STR: 2, KON: 1 }, d: 'Durchhalten bei 1 TP' },
      { n: 'Teuflingsblut', bonus: { CHA: 2, INT: 1 }, d: 'Höllenresistenz, Thaumaturgie' },
    ];
    const CREATOR_KLASSE = [
      { n: 'Kämpfer', hd: 10, d: 'Kampfstil, Tatendrang' },
      { n: 'Magier', hd: 6, d: 'Zauberbuch, Arkane Erholung' },
      { n: 'Kleriker', hd: 8, d: 'Heilung, Göttliche Macht' },
      { n: 'Schurke', hd: 8, d: 'Hinterhältiger Angriff, Expertise' },
      { n: 'Barbar', hd: 12, d: 'Kampfrausch, ungerüstete Verteidigung' },
      { n: 'Barde', hd: 8, d: 'Bardeninspiration, Vielkönner' },
      { n: 'Druide', hd: 8, d: 'Tiergestalt, Naturmagie' },
      { n: 'Paladin', hd: 10, d: 'Göttliches Niederstrecken, Aura, Heilung' },
      { n: 'Waldläufer', hd: 10, d: 'Lieblingsfeind, Jäger' },
      { n: 'Hexenmeister', hd: 8, d: 'Paktmagie, Anrufungen' },
      { n: 'Mönch', hd: 8, d: 'Ki, Kampfkunst' },
      { n: 'Zauberer', hd: 6, d: 'Metamagie, Herkunft' },
    ];
    const GESINNUNGEN = ['Rechtschaffen Gut', 'Neutral Gut', 'Chaotisch Gut', 'Rechtschaffen Neutral', 'Neutral', 'Chaotisch Neutral', 'Rechtschaffen Böse', 'Neutral Böse', 'Chaotisch Böse'];
    const CREATOR_TITLES = ['1 Volk', '2 Klasse', '3 Attribute', '4 Details', '5 Fertig'];
    const ATTR_KEYS = Object.keys(attrMap);
    const creatorState = { step: 0, volk: 'Mensch', klasse: 'Kämpfer', attrs: { STR: 15, GES: 14, KON: 13, INT: 12, WEI: 10, CHA: 8 }, racial: false, name: '', hintergrund: 'Soldat', gesinnung: 'Neutral Gut' };

    const creatorVolk = () => CREATOR_VOLK.find(v => v.n === creatorState.volk);
    function bonusText({ bonus }) {
      const keys = Object.keys(bonus);
      return keys.length === ATTR_KEYS.length ? '+1 alle Attribute' : keys.map(k => `+${bonus[k]} ${k}`).join(', ');
    }
    function creatorFinalAttr(k) {
      const base = creatorState.attrs[k];
      return creatorState.racial ? Math.min(20, base + (creatorVolk().bonus[k] || 0)) : base;
    }

    function renderCreator() {
      const s = creatorState;
      const esc = escapeHtml;
      const dots = document.getElementById('creatorSteps');
      dots.innerHTML = '';
      CREATOR_TITLES.forEach((title, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'creator-dot' + (i === s.step ? ' active' : '');
        if (i === s.step) dot.setAttribute('aria-current', 'step');
        dot.textContent = title;
        dot.onclick = () => { s.step = i; renderCreator(); dots.children[i].focus(); };
        dots.appendChild(dot);
      });
      document.getElementById('creatorPrevBtn').disabled = s.step === 0;
      document.getElementById('creatorNextBtn').disabled = s.step === CREATOR_TITLES.length - 1;

      const cards = (key, list, sub) => `<div class="pick-grid">${list.map(v =>
        `<button type="button" class="pick-card ${s[key] === v.n ? 'selected' : ''}" aria-pressed="${s[key] === v.n}" onclick="creatorPick('${key}', '${v.n}')"><b>${v.n}</b><span>${sub(v)}<br>${v.d}</span></button>`).join('')}</div>`;
      const steps = [
        () => '<p class="field-label">Volk wählen</p>' + cards('volk', CREATOR_VOLK, bonusText),
        () => '<p class="field-label">Klasse wählen</p>' + cards('klasse', CREATOR_KLASSE, v => `W${v.hd} TP`),
        () => `<p class="field-label">Werte setzen oder 4W6 würfeln</p>
          <div class="attr-list">${ATTR_KEYS.map(k => `<div class="attr-row"><span class="attr-key">${k}</span><button type="button" class="mini-button" onclick="creatorAttr('${k}',-1)" aria-label="${k} verringern">−</button><span class="attr-val">${s.attrs[k]} (${fmtMod(getMod(s.attrs[k]))})</span><button type="button" class="mini-button" onclick="creatorAttr('${k}',1)" aria-label="${k} erhöhen">+</button></div>`).join('')}</div>
          <div class="dm-toolbar"><button type="button" class="mini-button" onclick="creatorRollAttrs()">4W6 würfeln (niedrigster weg)</button><button type="button" class="mini-button" onclick="creatorStandardArray()">Standardwerte (15–8)</button></div>
          <div class="checkbox-field"><input type="checkbox" id="creatorRacial" ${s.racial ? 'checked' : ''} onchange="creatorState.racial=this.checked"><label for="creatorRacial">Volksbonus beim Übernehmen addieren: ${s.volk} (${bonusText(creatorVolk())})</label></div>`,
        () => `<div class="grid2">
            <div><label for="creatorName">Charaktername</label><input type="text" id="creatorName" value="${esc(s.name)}" oninput="creatorState.name=this.value"></div>
            <div><label for="creatorHintergrund">Hintergrund</label><input type="text" list="hintergrund-optionen" id="creatorHintergrund" value="${esc(s.hintergrund)}" oninput="creatorState.hintergrund=this.value"></div>
          </div>
          <div style="margin-top:8px;"><label for="creatorGesinnung">Gesinnung</label><select id="creatorGesinnung" onchange="creatorState.gesinnung=this.value">${GESINNUNGEN.map(g => `<option ${s.gesinnung === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>`,
        () => `<div class="dm-card"><h3>Bereit fürs Abenteuer</h3>
          <div class="text"><b>${esc(s.name || 'Noch ohne Namen')}</b> – ${s.volk} ${s.klasse}<br><span class="sub">${esc([s.hintergrund, s.gesinnung].filter(Boolean).join(' · '))}</span></div>
          <div class="stat-row">${ATTR_KEYS.map(k => `<span class="dm-chip">${k} ${creatorFinalAttr(k)}</span>`).join('')}</div>
          <div class="text sub">„Auf Bogen übernehmen“ trägt diese Werte in den Charakterbogen ein.${s.racial ? ' Der Volksbonus ist eingerechnet.' : ''}</div></div>`,
      ];
      document.getElementById('creatorBody').innerHTML = steps[s.step]();
    }
    function creatorPick(key, name) {
      creatorState[key] = name;
      renderCreator();
      document.querySelector('#creatorBody .selected').focus();
    }
    function creatorAttr(k, d) {
      creatorState.attrs[k] = Math.max(3, Math.min(20, creatorState.attrs[k] + d));
      renderCreator();
      document.querySelector(`#creatorBody [onclick="creatorAttr('${k}',${d})"]`).focus();
    }
    function creatorRollAttrs() {
      ATTR_KEYS.forEach(k => {
        const rolls = [1, 2, 3, 4].map(() => rollDie(6));
        creatorState.attrs[k] = rolls.reduce((a, b) => a + b) - Math.min(...rolls);
      });
      renderCreator();
    }
    function creatorStandardArray() {
      ATTR_KEYS.forEach((k, i) => { creatorState.attrs[k] = [15, 14, 13, 12, 10, 8][i]; });
      renderCreator();
    }
    function creatorPrev() { creatorState.step--; renderCreator(); }
    function creatorNext() { creatorState.step++; renderCreator(); }
    function creatorRandom() {
      const pick = list => list[Math.floor(Math.random() * list.length)].n;
      creatorState.volk = pick(CREATOR_VOLK);
      creatorState.klasse = pick(CREATOR_KLASSE);
      creatorRollAttrs();
    }
    async function creatorApply() {
      const s = creatorState;
      const slot = getActiveSlotId();
      let asNew = document.getElementById('creatorNewSlot').checked;
      if (!asNew && !isBlankCharacter()) {
        const current = document.getElementById('charaktername').value.trim() || 'Unbenannter Held';
        const choice = await uiDialog({
          title: 'Charakter übernehmen',
          text: `Möchtest du einen neuen Charakter anlegen oder die Grundwerte von „${current}“ überschreiben?`,
          actions: [
            { label: 'Abbrechen', value: null, kind: 'inactive' },
            { label: `„${current}“ überschreiben`, value: 'replace', kind: 'inactive' },
            { label: 'Als neuen Charakter', value: 'new', focus: true },
          ],
        });
        if (!choice) return;
        asNew = choice === 'new';
        if (!asNew && slot !== getActiveSlotId()) { uiToast('Der Charakter wurde inzwischen gewechselt. Bitte versuche es noch einmal.', 'error'); return; }
      }
      if (asNew && !newSlot()) return;
      const tp = Math.max(1, CREATOR_KLASSE.find(k => k.n === s.klasse).hd + getMod(creatorFinalAttr('KON')));
      const values = {
        charaktername: s.name.trim(), hintergrund: s.hintergrund.trim(), gesinnung: s.gesinnung,
        volk: s.volk, klasse: s.klasse, stufe: 1, bewegungsrate: creatorVolk().speed || 9, tpmax: tp, tpakt: tp,
      };
      ATTR_KEYS.forEach(k => { values[attrMap[k]] = creatorFinalAttr(k); });
      // Was im Assistenten leer blieb, überschreibt nichts auf dem Bogen.
      Object.keys(values).filter(id => values[id] !== '').forEach(id => { document.getElementById(id).value = values[id]; });
      updateCalcs();
      showPage(1);
      uiToast('Charakter übernommen. Viel Spaß beim Spielen!');
    }

    /* ---- Kreaturen & Gegenstände ---- */
    /* Füllt Liste und Trefferzahl zu einem Suchfeld. */
    function renderSearch(prefix, all, textOf, unit, empty, cardOf) {
      const q = document.getElementById(prefix + 'Search').value.trim().toLowerCase();
      const list = all.filter(entry => textOf(entry).toLowerCase().includes(q));
      document.getElementById(prefix + 'Count').textContent = list.length ? `${list.length} von ${all.length} ${unit}` : 'Keine Treffer';
      document.getElementById(prefix + 'List').innerHTML = list.map(cardOf).join('') || `<p class="dm-empty">${empty}</p>`;
    }
    function renderCreatures() {
      renderSearch('creature', CREATURES, c => c.name + ' ' + c.desc, 'Kreaturen', 'Keine Kreatur gefunden. Suchbegriff zurücksetzen?', (c) => {
        const cur = hpOf(c.id, c.hp);
        const pct = Math.round(100 * cur / c.hp);
        const hpButton = (delta, label) => `<button type="button" class="${delta < 0 ? 'hp-minus' : 'hp-plus'}" aria-label="${c.name}: ${label}" onclick="dmgHeal('${c.id}',${c.hp},${delta})">${delta < 0 ? '−' : '+'}${Math.abs(delta)}</button>`;
        return `<div class="dm-card${cur === 0 ? ' defeated' : ''}">
          <div class="dm-card-head"><span class="emoji" aria-hidden="true">${c.emoji}</span><div><h3>${c.name}</h3><div class="sub">HG ${c.cr} · ${c.xp} XP · RK ${c.ac} · ${c.speed}</div></div></div>
          <div class="stat-row"><span class="dm-chip">STR ${c.str}</span><span class="dm-chip">GES ${c.dex}</span></div>
          <div class="text">${c.desc}<br><i class="sub">${c.trait}</i></div>
          <div class="hp-tracker">${hpButton(-5, '5 Schaden')}${hpButton(-1, '1 Schaden')}<span class="hp-val">${cur}/${c.hp}</span>${hpButton(1, '1 heilen')}${hpButton(5, '5 heilen')}</div>
          <div class="hp-bar" data-state="${pct <= 25 ? 'low' : pct <= 50 ? 'mid' : 'ok'}"><div style="width:${pct}%"></div></div>
          <div class="dm-card-actions"><button type="button" class="mini-button" onclick="dmgHeal('${c.id}',${c.hp},${c.hp})">Zurücksetzen</button><button type="button" class="mini-button" onclick="openWiki('${c.id}')">Wiki</button><button type="button" class="mini-button" onclick="addMonsterToEncounter('${c.id}')">Zum Kampf</button></div>
        </div>`;
      });
    }
    function renderItems() {
      renderSearch('item', ITEMS, c => [c.name, c.desc, c.rarity].join(' '), 'Gegenständen', 'Kein Gegenstand gefunden. Suchbegriff zurücksetzen?', c => `<div class="dm-card">
          <div class="dm-card-head"><span class="emoji" aria-hidden="true">${c.emoji}</span><div><h3>${c.name}</h3><div class="sub">${c.type} · ${c.rarity}</div></div><span class="dm-chip">${c.price}</span></div>
          <div class="text">${c.desc}</div>
          <div class="dm-card-actions"><button type="button" class="mini-button" onclick="openWiki('${c.id}')">Wiki</button><button type="button" class="mini-button" onclick="giveItemToChar('${c.name}')">Ins Inventar legen</button></div>
        </div>`);
    }
    function giveItemToChar(name) {
      let i = firstFreeInvRow();
      if (i < 0) { ensureInvRows(invRowCount + 1); i = firstFreeInvRow(); }
      if (i < 0) {
        showPage(4);
        uiToast(`Das Inventar ist voll (max. ${INV_MAX_ROWS} Zeilen). „${name}“ wurde nicht hinzugefügt.`, 'error');
        return;
      }
      document.getElementById('inv-name-' + i).value = name;
      const count = document.getElementById('inv-anz-' + i);
      if (!count.value) count.value = 1;
      syncInvRows();
      save();
      document.dispatchEvent(new Event('change')); // Traglast in ui.js
      uiToast(`„${name}“ liegt jetzt im Inventar.`, 'success', { action: 'Ansehen', onAction: () => showPage(4) });
    }

    /* ---- Kampfplaner ---- */
    const encounterRows = [{ id: 'goblin', count: 4 }];
    /* XP-Schwellen je Stufe: leicht, mittel, schwer, tödlich. */
    const XP_TABLE = {1:[25,50,75,100],2:[50,100,150,200],3:[75,150,225,400],4:[125,250,375,500],5:[250,500,750,1100],6:[300,600,900,1400],7:[350,750,1100,1700],8:[450,900,1400,2100],9:[550,1100,1600,2400],10:[600,1200,1900,2800],11:[800,1600,2400,3600],12:[1000,2000,3000,4500],13:[1100,2200,3400,5100],14:[1250,2500,3800,5700],15:[1400,2800,4300,6400],16:[1600,3200,4800,7200],17:[2000,3900,5900,8800],18:[2100,4200,6300,9500],19:[2400,4900,7300,10900],20:[2800,5700,8500,12700]};

    function loadPartyFromSlots() {
      const box = document.getElementById('partyList');
      const skipped = new Set([...box.querySelectorAll('input:not(:checked)')].map(input => input.dataset.slot));
      box.innerHTML = getSlotIndex().map((s) => {
        let d = null;
        try { d = JSON.parse(readSlotRaw(s.id)); } catch (e) { /* beschädigt: mit Vorgabewerten zeigen */ }
        d = d || {};
        const lvl = Math.max(1, Math.min(20, parseInt(d.stufe, 10) || 1));
        return `<label class="dm-row"><input type="checkbox" ${skipped.has(s.id) ? '' : 'checked'} data-slot="${escapeHtml(s.id)}" data-plvl="${lvl}" onchange="refreshEncounter()"><span class="dm-row-name"><b>${escapeHtml(d.charaktername || s.name || 'Unbenannter Held')}</b> · Stufe ${lvl}</span><span class="dm-chip">TP ${escapeHtml(d.tpmax || '?')}</span></label>`;
      }).join('');
      refreshEncounter();
    }
    function addEncounterRow(id = 'goblin') {
      encounterRows.push({ id, count: 1 });
      renderEncounterRows();
    }
    function renderEncounterRows() {
      document.getElementById('encounterList').innerHTML = encounterRows.map((r, i) => `<div class="dm-row">
          <select aria-label="Gegner ${i + 1}" onchange="encounterRows[${i}].id=this.value; refreshEncounter()">${CREATURES.map(c => `<option value="${c.id}" ${c.id === r.id ? 'selected' : ''}>${c.emoji} ${c.name} (HG ${c.cr})</option>`).join('')}</select>
          <div class="count-stepper"><button type="button" onclick="encCount(${i},-1)" aria-label="Weniger">−</button><span id="enc-count-${i}">${r.count}×</span><button type="button" onclick="encCount(${i},1)" aria-label="Mehr">+</button></div>
          <button type="button" class="mini-button" onclick="encRemove(${i})" aria-label="Zeile entfernen">✕</button>
        </div>`).join('');
      refreshEncounter();
    }
    function encCount(i, d) {
      const row = encounterRows[i];
      row.count = Math.max(1, Math.min(30, row.count + d));
      document.getElementById('enc-count-' + i).textContent = row.count + '×';
      refreshEncounter();
    }
    function encRemove(i) {
      encounterRows.splice(i, 1);
      if (!encounterRows.length) encounterRows.push({ id: 'goblin', count: 1 });
      renderEncounterRows();
      document.querySelector('#encounterList .dm-row:last-child .mini-button').focus();
    }
    function addMonsterToEncounter(id) {
      addEncounterRow(id);
      showDMTab('dmFight');
    }

    /* Multiplikator nach Gegnerzahl; kleine Gruppen zählen eine Stufe höher, große eine niedriger. */
    function encounterMultiplier(enemies, party) {
      const tier = [1, 2, 6, 10, 14].filter(limit => enemies > limit).length + 1;
      return [0.5, 1, 1.5, 2, 2.5, 3, 4, 5][tier + (party < 3 ? 1 : party > 5 ? -1 : 0)];
    }
    /* Eine schon gezeigte Auswertung an geänderte Eingaben anpassen. */
    function refreshEncounter() {
      if (document.getElementById('encounterVerdict').style.display !== 'none') analyzeEncounter();
    }
    function analyzeEncounter() {
      const lvls = [...document.querySelectorAll('#partyList input:checked')].map(c => Number(c.dataset.plvl));
      const res = document.getElementById('encounterResult');
      const verdict = document.getElementById('encounterVerdict');
      if (!lvls.length) {
        res.innerHTML = '<span class="dm-empty">Bitte mindestens einen Charakter in der Gruppe anhaken.</span>';
        verdict.style.display = 'none';
        return;
      }
      const [easy, med, hard, dead] = [0, 1, 2, 3].map(i => lvls.reduce((sum, l) => sum + XP_TABLE[l][i], 0));
      const count = encounterRows.reduce((sum, r) => sum + r.count, 0);
      const totalXP = encounterRows.reduce((sum, r) => sum + r.count * CREATURES.find(c => c.id === r.id).xp, 0);
      const mult = encounterMultiplier(count, lvls.length);
      const adj = totalXP * mult;
      const [diff, color, advice] = adj >= dead ? ['Tödlich', 'var(--hp-low)', 'Sehr gefährlich! Ein Charakter könnte sterben. Heilung, Fluchtweg oder Verbündete einplanen.']
        : adj >= hard ? ['Schwer', 'var(--hp-mid)', 'Fordernd aber schaffbar. Gruppe sollte voll ausgeruht sein & Taktik nutzen.']
        : adj >= med ? ['Mittel', 'var(--hp-ok)', 'Gute Standard-Herausforderung. Ressourcen werden verbraucht.']
        : adj >= easy ? ['Leicht', 'var(--hp-ok)', 'Zum Aufwärmen. Passt für erschöpfte Gruppen.']
        : ['Trivial', 'var(--accent)', 'Lockere Übung. Gegner erhöhen oder Überraschung einbauen.'];
      const avgLvl = (lvls.reduce((a, b) => a + b) / lvls.length).toLocaleString('de-DE', { maximumFractionDigits: 1 });
      const chips = list => `<div class="stat-row">${list.map(t => `<span class="dm-chip">${t}</span>`).join('')}</div>`;
      const multText = mult.toLocaleString('de-DE');
      res.innerHTML = `<div class="dm-card dm-card-plain">${chips([`Gruppe: ${lvls.length}`, `Ø Stufe ${avgLvl}`, `Gegner: ${count}`, `Multiplikator ×${multText}`])}<div class="text">Monster-XP <b>${totalXP}</b> × ${multText} = <b>${adj}</b> angepasste XP</div>${chips([`Leicht ab ${easy}`, `Mittel ab ${med}`, `Schwer ab ${hard}`, `Tödlich ab ${dead}`])}</div>`;
      verdict.style.display = 'block';
      verdict.style.borderColor = color;
      verdict.style.color = color;
      verdict.innerHTML = `<div>${diff}</div><div class="advice">${advice}</div>`;
    }

    /* ---- Wiki ---- */
    let wikiCurrent = 'goblin';
    function renderWikiList() {
      const q = document.getElementById('wikiSearch').value.trim().toLowerCase();
      const keys = Object.keys(WIKI).filter(k => (WIKI[k].t + ' ' + WIKI[k].body).toLowerCase().includes(q));
      document.getElementById('wikiCount').textContent = keys.length ? `${keys.length} Artikel` : 'Keine Treffer';
      document.getElementById('wikiList').innerHTML = keys.map(k =>
        `<button type="button" class="dm-list-item${k === wikiCurrent ? ' active' : ''}" data-key="${k}" onclick="showWikiArticle('${k}')"><span class="dm-list-emoji" aria-hidden="true">${WIKI[k].img}</span><span class="dm-list-title">${WIKI[k].t}</span></button>`).join('')
        || '<p class="dm-empty">Kein Artikel gefunden.</p>';
    }
    function wikiHtml(key) {
      const e = WIKI[key];
      const c = CREATURES.find(x => x.id === key);
      const it = ITEMS.find(x => x.id === key);
      const facts = c ? `<div class="stat-row">${[`HG ${c.cr}`, `${c.xp} XP`, `RK ${c.ac}`, `TP ${c.hp}`].map(t => `<span class="dm-chip">${t}</span>`).join('')}</div>`
        : it ? `<div class="sub">${it.type} • ${it.rarity} • ${it.price}</div>` : '';
      const links = e.links.map(l => `<button type="button" class="wiki-link" onclick="openWiki('${l}')">${WIKI[l].t}</button>`).join(' • ');
      return `<h2>${e.img} ${e.t}</h2>${facts}<p style="font-size:14px;line-height:1.5;">${e.body}</p><p style="font-size:12px;margin-top:8px;">Siehe auch: ${links}</p>`;
    }
    function showWikiArticle(key) {
      wikiCurrent = key;
      document.getElementById('wikiArticle').innerHTML = wikiHtml(key);
      document.querySelectorAll('#wikiList .dm-list-item').forEach(el => el.classList.toggle('active', el.dataset.key === key));
    }
    function openWiki(key) {
      document.getElementById('wikiPopupBody').innerHTML = wikiHtml(key);
      document.getElementById('wikiOverlay').classList.add('active');
    }
    function closeWiki() { document.getElementById('wikiOverlay').classList.remove('active'); }

    let dmInitDone = false;
    function initDM() {
      if (dmInitDone) return;
      dmInitDone = true;
      bindDMTabs();
      selectDie(20);
      renderCreator();
      renderCreatures();
      renderItems();
      renderEncounterRows();
      renderWikiList();
      showWikiArticle(wikiCurrent);
      let saved = 'dmDice';
      try { saved = localStorage.getItem('dndDM_Tab'); } catch (e) { /* Vorgabe */ }
      showDMTab(saved);
    }

    /* ---- DM-State von anderen Geräten (Cloud-Sync) und Tabs übernehmen ----
     * Nur lesen und anzeigen, nie speichern: sonst löst jedes Update einen Upload aus. */
    function refreshDmHP() {
      dmHP = readDmHP();
      if (dmInitDone) renderCreatures();
    }
    document.addEventListener('dnd-dm-synced', refreshDmHP);
    window.addEventListener('storage', e => { if (e.key === 'dndDM_HP') refreshDmHP(); });
