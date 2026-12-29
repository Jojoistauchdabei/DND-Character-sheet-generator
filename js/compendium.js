/* Kreaturen und Gegenstände, für den DM-Modus und das Nachschlagewerk. */
const CREATURES = [
  { id:'goblin', name:'Goblin', emoji:'👺', cr:'1/4', xp:50, hp:7, ac:15, speed:'9m', str:8, dex:14, desc:'Kleiner, gemeiner Humanoid. Liebt Hinterhalte.', trait:'Flinke Flucht: Kann sich als Bonusaktion verstecken.' },
  { id:'ork', name:'Ork', emoji:'👹', cr:'1/2', xp:100, hp:15, ac:13, speed:'9m', str:16, dex:12, desc:'Brutaler Krieger mit Kriegsaxt. Kämpft bis zum Tod.', trait:'Aggressiv: Bonusaktion Bewegung auf Gegner zu.' },
  { id:'skelett', name:'Skelett', emoji:'💀', cr:'1/4', xp:50, hp:13, ac:13, speed:'9m', str:10, dex:14, desc:'Untoter Diener dunkler Magie. Immun gegen Gift.', trait:'Anfälligkeit für Wucht-Schaden.' },
  { id:'wolf', name:'Düsterwolf', emoji:'🐺', cr:'1', xp:200, hp:37, ac:14, speed:'15m', str:17, dex:15, desc:'Rudeljäger mit Rudeltaktik (Vorteil bei Verbündeten).', trait:'Umreißen: SG 13 Stärke oder liegend.' },
  { id:'eulenbaer', name:'Eulenbär', emoji:'🦉', cr:'3', xp:700, hp:59, ac:13, speed:'12m', str:20, dex:12, desc:'Brüllende Bestie aus Feder und Fell. Sehr territorial.', trait:'Multiangriff: Schnabel + Klauen.' },
  { id:'mimik', name:'Mimik', emoji:'📦', cr:'2', xp:450, hp:58, ac:12, speed:'4,5m', str:17, dex:12, desc:'Verwandelt sich in Truhen. Klebt Opfer fest.', trait:'Klebrig + Scheingestalt.' },
  { id:'troll', name:'Troll', emoji:'🧌', cr:'5', xp:1800, hp:84, ac:15, speed:'9m', str:18, dex:13, desc:'Regeneriert 10 TP/Runde. Nur Feuer & Säure stoppen ihn.', trait:'Regeneration + Multiangriff.' },
  { id:'jungdrache', name:'Junger Roter Drache', emoji:'🐲', cr:'10', xp:5900, hp:178, ac:18, speed:'12m, fliegend 24m', str:23, dex:10, desc:'Feuerodem (16W6, SG 17). Boss für Stufe 5-8.', trait:'Feuerodem: Kegel von 9 m, lädt sich bei 5–6 auf.' },
  { id:'beholder', name:'Betrachter', emoji:'👁️', cr:'13', xp:10000, hp:180, ac:18, speed:'schwebend 6m', str:10, dex:14, desc:'Zentralauge = Antimagie. 10 Augenstrahlen.', trait:'Augenstrahlen: Desintegration, Tod u.v.m.' },
  { id:'schleim', name:'Gallertwürfel', emoji:'🟩', cr:'2', xp:450, hp:84, ac:6, speed:'4,5m', str:14, dex:3, desc:'Unsichtbar in Gängen. Verschlingt alles.', trait:'Verschlingen: Opfer sind zurückgehalten und nehmen Säureschaden.' },
  { id:'bandit', name:'Banditenhauptmann', emoji:'🥷', cr:'2', xp:450, hp:65, ac:15, speed:'9m', str:15, dex:16, desc:'Anführer mit Multiangriff & Parieren.', trait:'Parieren (+2 RK als Reaktion).' },
  { id:'geist', name:'Gespenst', emoji:'👻', cr:'4', xp:1100, hp:45, ac:11, speed:'fliegend 12m', str:7, dex:13, desc:'Besessenheit + Schreckensantlitz (Altern).', trait:'Ätherisch: Resistenz nicht-magisch.' },
];
const ITEMS = [
  { id:'langschwert', name:'Langschwert +1', emoji:'🗡️', rarity:'Ungewöhnlich', type:'Waffe', desc:'+1 Angriff & Schaden. 1W8+1 (1W10+1 zweihändig) Hieb.', price:'500 GM' },
  { id:'feuerballstab', name:'Stab des Feuerballs', emoji:'🔥', rarity:'Sehr selten', type:'Stab', desc:'Wirkt Feuerball (8W6, SG 15). 7 Ladungen, regeneriert 1W6+1.', price:'2500 GM' },
  { id:'heiltrank', name:'Heiltrank (Superior)', emoji:'🧪', rarity:'Selten', type:'Verbrauch', desc:'Heilt 8W4+8 TP als Aktion. Muss getrunken werden.', price:'450 GM' },
  { id:'kettenhemd', name:'Mithril-Kettenhemd', emoji:'⛓️', rarity:'Ungewöhnlich', type:'Rüstung', desc:'RK 13+DEX (max 2). Kein Nachteil auf Heimlichkeit, kein Stärkebedarf.', price:'800 GM' },
  { id:'umhang', name:'Umhang der Elfen', emoji:'🧥', rarity:'Ungewöhnlich', type:'Wundersam', desc:'Vorteil auf Heimlichkeit. Kapuze = fast unsichtbar.', price:'600 GM' },
  { id:'bagholding', name:'Beutel des Haltens', emoji:'🎒', rarity:'Ungewöhnlich', type:'Wundersam', desc:'250 kg / 2m³ innen, nur 7 kg außen. Atmen beachten!', price:'700 GM' },
  { id:'bogen', name:'Oathbow (Schwurbogen)', emoji:'🏹', rarity:'Sehr selten', type:'Waffe', desc:'1W8 Stich. Gegen den Schwurfeind Vorteil und 3W6 extra, bis er fällt oder 7 Tage vergehen.', price:'unbezahlbar' },
  { id:'amulett', name:'Amulett der Gesundheit', emoji:'📿', rarity:'Selten', type:'Wundersam', desc:'Konstitution = 19 (solange getragen).', price:'1200 GM' },
  { id:'stiefel', name:'Stiefel der Geschwindigkeit', emoji:'🥾', rarity:'Selten', type:'Wundersam', desc:'Bonusaktion: doppelte Bewegung, Gelegenheitsangriffe mit Nachteil.', price:'900 GM' },
  { id:'ring', name:'Ring des Schutzes', emoji:'💍', rarity:'Selten', type:'Ring', desc:'+1 RK und +1 auf alle Rettungswürfe. Einstimmung.', price:'1500 GM' },
  { id:'teppich', name:'Fliegender Teppich', emoji:'🧞', rarity:'Sehr selten', type:'Wundersam', desc:'Fliegt 9m, trägt bis 400 kg. Spricht Befehlswort.', price:'4000 GM' },
  { id:'wuerfel', name:'Würfel der Macht', emoji:'🎲', rarity:'Legendär', type:'Artefakt', desc:'Einmal pro Tag einen Wurf wiederholen. DM-Laune inklusive.', price:'???' },
];
