// De regels van de vijf spellen. Elke plek is een rij stappen; de motor onthoudt waar je was.
'use strict';
const REGELS = {};
const Pn = id => SP.plekken.find(p => p.id === id);
const klaarN = () => SP.plekken.filter(p => plekStand(p.id).klaar).length;
const alles = () => klaarN() === SP.plekken.length;
const cijfers = l => `<div class="cijf">${l.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`;
const BRIEF = () => 'blad:' + SP.bladen.find(b => b.z.includes(SP.t.brief)).naam; // de brief is gescand: vanaf nu loopt de tijd voor wat erin verstopt zit
const BORDTIP = p => ({ id: 'bord:' + p.id, zwijg: true, t: ['Straatnaamborden hangen vaak hoog op de hoek van een gevel, of aan een paal bij de oversteek.', 'Is er geen bord te zien? Laat dan staan wat hier al staat en ga door.'] });
const lees = (titel, regels, o = {}) => toon({ kop: SP.naam, titel, html: regels.map((t, i) => `<p class="${o.groot === i || o.groot === true ? 'gr' : ''}">${t}</p>`).join(''), ...o });
const fluisterVan = (p, nr) => (p.fluister && p.fluister[nr - 2]) || SP.fluister[(SP.plekken.indexOf(p) + nr) % SP.fluister.length];
const letters = w => { const t = {}; for (const c of schoon(w)) t[c] = (t[c] || 0) + 1; return t; };
const dagboek = (p, vraag, tekst) => { S.dag = S.dag.filter(d => d.p !== p.id); S.dag.push({ p: p.id, vraag, tekst }); };
const echtLijst = () => `<details><summary>Echt en verzonnen</summary>${SP.echt.map(t => `<p style="margin-bottom:8px">${esc(t)}</p>`).join('')}</details>`;
const geheimLijst = () => `<details><summary>De geheimen: ${S.geheim.length} van ${SP.geheimen.length}</summary>${SP.geheimen.map(g => `<p style="margin-bottom:8px"><b>${esc(g[1])}.</b> ${`${S.geheim.includes(g[0]) ? 'Gevonden: ' : 'Niet gevonden. Het was: '}<b>${esc(g[3])}</b>.`}</p>`).join('')}</details>`;
const deel = (n, van, max) => van ? max * Math.min(1, n / van) : 0; // stukje van de 100 punten voor het scorebord
const woorden10 = () => deel(S.geheim.length, SP.geheimen.length, 10);
const eind = (titel, html, col) => {
  S.uit = true; const T = SP.regels, om = !!T.score; if (om) S.punten = Math.max(0, Math.min(100, Math.round(T.score()))); bewaar(); cameraUit(); T.aandenken = () => toonCollage(col()); if (om) bordBij([eigenRij()]);
  const tel = om ? `<p>Voor het scorebord: <b class="gr">${S.punten}</b> van de 100 punten.</p><details><summary>Zo tellen de punten</summary>${T.telling.map(t => `<p style="margin-bottom:8px">${esc(t)}</p>`).join('')}</details>` : '';
  return scherm({ kop: SP.naam, titel, donker: true, html: html + tel + geheimLijst() + echtLijst(), knoppen: [...(om ? [['Scorebord', () => bord()]] : []), ['Maak ons aandenken', () => T.aandenken()]], onder: [['Koffer inpakken', async () => { await inpakken(); T.slot(); }], ['Nieuw spel', () => { const id = S.spel; S = null; start(id); }]] });
};

// ================= De Derde Leugenaar
REGELS.leugenaar = {
  begin() { S.x = { maan: S.mak ? 12 : 10, vol: S.mak ? 12 : 10, zei: {}, vlucht: 0, kaart: false, dekt: [], pog: 0 }; },
  async intro() {
    await gpsSlot(SP.start, { html: '<p>Het dossier gaat pas open bij de Stadswaag.</p>' });
    await brief({ titel: 'Laat de brief zien', html: '<p>Richt daarna je camera op het teken onderaan de brief, met het zwarte vak ernaast in beeld.</p>' });
    klokStart(BRIEF()); await lees('Aan wie dit vindt', SP.brief.map(esc), { donker: true, groot: true });
    await kijkglas({ titel: 'De sterrenkaart', html: '<p>Leg de sterrenkaart plat. Kijk erdoorheen met je telefoon en schrijf de namen bij de sterren.</p>', glas: SP.glas.ster, zoek: 'Richt op het teken onder de kaart, met de sterren in beeld.', zegt: 'Schrijf de namen over.', knop: 'We hebben alle namen', tips: { door: 'Lukt het niet? Ga gerust door. De plekken staan straks ook in de lijst op je telefoon.' } });
    S.x.kaart = true;
    await lees('Leg de getuigen neer', ['Acht getuigen. Precies drie liegen. Eén van die drie heeft het gedaan.', 'Wie liegt over de stad, geeft ook een valse tip. Wie eerlijk is over de stad, geeft een ware tip.', 'Kies zelf bij wie je begint. De maan wacht niet.'], { groot: 0 });
  },
  manen() { return `<div class="maan" style="grid-template-columns:repeat(${S.x.vol},1fr)" role="img" aria-label="${S.x.maan} manen over">${Array.from({ length: S.x.vol }, (_, i) => `<i class="${i < S.x.maan ? 'v' : ''}"></i>`).join('')}</div>`; },
  stand() { return `<div>${this.manen()}<p class="kl" style="margin-top:7px">Nog ${S.x.maan} ${S.x.maan === 1 ? 'maan' : 'manen'} voordat de dader weg is.${klaarN() < 3 ? ' Beschuldigen mag na drie getuigen.' : ''}</p></div>`; },
  plekNaam: p => p.naam, bij: p => `Volgens ${p.wie}`, af: p => { const z = S.x.zei[p.id]; return `${p.wie} ${p.eerlijk ? 'is eerlijk' : 'liegt'}${z === p.eerlijk ? '' : '. Jullie dachten van niet'}`; },
  knoppen() { const n = 3 - klaarN(); return n > 0 ? [geheimKnop()] : [['Beschuldig iemand', () => this.beschuldig()], geheimKnop()]; },
  kost(n) { S.x.maan = Math.max(0, S.x.maan - n); }, nood() { this.kost(1); },
  geheim(w) { if (/manen/i.test(SP.geheimen.find(g => g[0] === w)[2])) S.x.maan = Math.min(S.x.vol, S.x.maan + 2); },
  fluister: fluisterVan,
  stappen(p, s) {
    const T = this; return [
      () => zegel([p.z], { titel: `Wie zegt dit?`, html: `<p>Houd de getuige voor je camera die zegt dat hij of zij hier was.</p>`, mis: 'Die getuige was hier niet.', wat: `Het is ${p.wie}.` }),
      () => speur({ kop: SP.naam, titel: 'Kijk goed rond', html: `<p class="gr">Straks vertelt ${esc(p.wie)} wat hij of zij hier zag. Nu mag je nog kijken.</p>`, knop: 'We hebben genoeg gezien', tips: { id: p.id, t: p.tips, door: SP.kijkdoor } }),
      async () => { s.foto = await bewijs({ id: p.id, plek: p, bij: p.naam, titel: 'Leg het vast', html: `<p>Maak één foto van wat belangrijk is. Houd ${esc(p.wie)} in beeld, met de plek erachter.</p>`, moet: p.z }); },
      async () => {
        await lees('Draai je om', ['Allemaal met de rug naar de plek. De foto blijft verborgen tot jullie hebben beslist.'], { groot: 0, knop: 'We staan omgedraaid' });
        const k = await kies({ kop: SP.naam, donker: true, titel: p.wie, html: `<p class="cit">“${esc(p.smoes)}”</p><p>Klopt dit met wat jullie zagen?</p>` }, ['Eerlijk', 'Gelogen']);
        S.x.zei[p.id] = k === 0; s.goed = (k === 0) === p.eerlijk; if (!s.goed) T.kost(1);
        const v = schud(SP.vlucht, S.code + 'v')[S.x.vlucht++ % SP.vlucht.length]; T.kost(v[0]); s.v = v; bewaar();
      },
      async () => toon({ kop: SP.naam, titel: p.eerlijk ? `${p.wie} is eerlijk` : `${p.wie} heeft gelogen`, html: `${await fotoHtml(s.foto, 'poolp')}<p>${esc(p.uitleg)}</p><p class="gr">${p.eerlijk ? 'De tip klopt: ' + esc(p.tip) : 'De tip is vals. Draai hem om: ' + esc(p.tipom)}</p>${s.goed ? '' : '<p>Jullie zaten ernaast. Dat kost één maan.</p>'}<p><i>${esc(s.v[1])}</i> ${s.v[0] ? `De dader wint ${s.v[0]} ${s.v[0] === 1 ? 'maan' : 'manen'}.` : 'De dader blijft waar hij is.'}</p>${T.manen()}` }),
      async () => { const u = await vraag({ kop: SP.naam, titel: 'Nog één vraag', html: `<p class="gr">${esc(p.vraag)}</p>`, knop: 'Bewaar' }, [['a', 'Jullie antwoord, voor het aandenken', { max: 70, hulp: 'Mag leeg blijven.' }]]); dagboek(p, p.vraag, u.a); }
    ];
  },
  naPlek() { if (S.x.maan <= 0) { this.slot(); return 'uit'; } },
  weten() { const k = SP.plekken.filter(p => plekStand(p.id).klaar), l = k.filter(p => !p.eerlijk); return `Dit is zeker waar: ${[...new Set(k.map(p => p.eerlijk ? p.tip : p.tipom).map(t => t[0].toUpperCase() + t.slice(1)))].join(' ')} ${l.length ? `Op een leugen betrapt: ${l.map(p => p.wie).join(', ')}. Wie van hen past bij alles wat waar is?` : 'Jullie hebben nog niemand op een leugen betrapt. Bezoek dus eerst nog een getuige.'}`; },
  async beschuldig() {
    const fout = {}, r = await camera({
      titel: 'Wie deed het?', html: '<p>Leg de getuige neer. Leg de scherf <b>Deed het</b> er rechts naast. Kijk ernaar met je telefoon.</p>', aantal: 2, knoppen: [['Nog niet', () => kaart(), 'w']], tips: { id: 'schuldig', t: ['Draai de tip van elke leugenaar om. Zo weten jullie wat de dader droeg. Op elke getuigenkaart staat wat iemand die nacht droeg.', () => this.weten()], door: 'Nog niet zeker? Bezoek dan nog een getuige. Denken jullie aan iemand bij wie jullie nog niet waren? Ga dan eerst naar die plek.', knop: 'Terug naar de kaart', doe: () => kaart() },
      beeld: (z, zeg) => { const q = paar(z); if (!q) { zeg('Leg ze naast elkaar, op dezelfde hoogte.'); return; } const p = SP.plekken.find(x => x.z === q[0]); if (!p || q[1] !== SP.t.deed) { zeg('Getuige links, scherf Deed het rechts.'); return; } if (!plekStand(p.id).klaar || p.eerlijk) { zeg(`Jullie hebben ${p.wie} niet op een leugen betrapt.`); return; } return p; }
    });
    if (await kies({ kop: SP.naam, titel: `Was het ${r.wie}?`, html: '<p>Mis kost drie manen.</p>' }, ['Ja, wij beschuldigen', 'Nee, toch niet']) === 1) return kaart();
    if (!r.dader) { this.kost(3); bewaar(); await lees('Mis', [`${esc(r.wie)} loog, maar niet hierom. De dader lacht en wint drie manen.`], { groot: 0 }); return S.x.maan <= 0 ? this.slot() : kaart(); }
    S.x.dader = true; bewaar(); await lees('Raak', [`Het was ${esc(r.wie)}.`, 'Twee anderen dekten de dader. Weten jullie wie? Elk goed antwoord is een punt. Je mag twee keer raden.'], { groot: 0, donker: true });
    for (let i = S.x.pog; i < 2; i++) {
      const q = await camera({ titel: 'Wie dekte?', html: '<p>Leg een getuige neer, met de scherf <b>Dekte</b> er rechts naast.</p>', aantal: 2, knoppen: [['Overslaan', () => this.slot(), 'w']], tips: { id: 'dekte', t: ['Wie dekte, gaf een valse tip. En jullie weten nu hoe de dader eruitziet.', 'Leg de kaart van de dader neer en lees de tips van alle anderen. Klopt een tip niet met wat de dader droeg, dan loog die getuige.'], door: 'Lukt het niet? Sla het over. Het levert alleen extra punten op.' }, beeld: (z, zeg) => { const c = paar(z); if (!c) { zeg('Leg ze naast elkaar.'); return; } const p = SP.plekken.find(x => x.z === c[0]); if (!p || c[1] !== SP.t.dekte) { zeg('Getuige links, scherf Dekte rechts.'); return; } if (p.dader || S.x.dekt.includes(p.id)) { zeg('Die hebben we al.'); return; } return p; } });
      S.x.pog = i + 1; const ja = !q.eerlijk; if (ja) S.x.dekt.push(q.id); bewaar(); await lees(ja ? 'Klopt' : 'Nee', [ja ? `${esc(q.wie)} dekte de dader.` : `${esc(q.wie)} was gewoon eerlijk.`], { groot: 0 });
    }
    this.slot();
  },
  score() { const x = S.x, juist = SP.plekken.filter(p => x.zei[p.id] === p.eerlijk).length; return (x.dader ? 50 + deel(x.maan, x.vol, 30) + 5 * x.dekt.length : 4 * juist) + woorden10(); },
  telling: ['De dader gevonden: 50 punten.', 'Manen over: tot 30 punten. Hoe minder jullie je vergisten, hoe meer.', 'Wie dekte de dader: 5 punten per getuige.', 'Verborgen woorden: tot 10 punten.', 'Is de dader ontsnapt? Dan telt elke getuige die jullie goed doorhadden voor 4 punten.', 'Snel lopen levert niets op, en tips kosten niets.'],
  slot() {
    const w = S.x.dader;
    return eind(w ? 'De derde leugenaar' : 'De maan is donker', `<img class="held" src="img/${w ? 'raak' : 'leeg'}.webp" width="1080" height="1350" alt=""><p class="gr">${esc(w ? SP.ontknoping[0] : SP.ontknoping[1])}</p>${cijfers([[S.x.maan, 'manen over'], [klaarN(), 'getuigen bezocht'], [S.geheim.length, 'verborgen woorden']])}<p>${esc(SP.recept)}</p>`, () => ({ titel: SP.naam, tegels: S.fotos.map(f => { const p = SP.plekken.find(q => f.id.endsWith('/' + q.id)), d = S.dag.find(q => q.p === p.id); return { foto: f.id, kop: `${p.naam}: ${p.wie} ${p.eerlijk ? 'was eerlijk' : 'loog'}`, tekst: d && d.tekst ? `${d.vraag} ${d.tekst}` : `“${p.smoes}”` }; }), slot: w ? `Dader gepakt met ${S.x.maan} manen over. De negende getuige waren wij.` : 'De dader is ontsnapt. Wij waren de negende getuige.' }));
  }
};

// ================= De Naamdieven
REGELS.naamdieven = {
  begin() { S.x = { munt: S.mak ? 32 : 28, eig: {}, naam: {}, over: false, dossier: 0, gezien: [], meer: false }; },
  waarde: p => schud(SP.waarde, S.code + 'w')[SP.plekken.indexOf(p)], kaartG: p => schud(SP.grijs, S.code + 'g')[SP.plekken.indexOf(p)],
  async intro() {
    await brief({ titel: 'Post van Bureau Grijs', html: '<p>Richt daarna je camera op het teken onderaan de brief, met het zwarte vak ernaast in beeld.</p>' });
    klokStart(BRIEF()); await lees('Beste bewoners', SP.brief.slice(1).map(esc), { donker: true });
    await lees('Verdeel de munten', [`Verdeel ${S.x.munt} munten zo eerlijk mogelijk. Leg de vier bodstenen klaar: 1, 2, 4 en 8. Daarmee leg je elk bod.`, 'Zijn aan het eind jullie plekken samen meer waard dan die van Grijs? Dan houdt Arnhem haar namen.', 'Onderweg mag je overleggen en munten weggeven. Op een plek niet meer.'], { groot: 0 });
    S.x.meer = await kies({ kop: SP.naam, titel: 'Hoeveel telefoons?', html: `<p>Met meer telefoons ziet iedereen een ander stukje van het geheim. Laat de anderen de qr-code op de omslag scannen en "Ik kijk mee" kiezen.</p><p>Spelcode: <b class="gr" style="letter-spacing:.14em">${S.code}</b></p>` }, ['Eén telefoon', 'Twee of meer']) === 1;
  },
  punten(w) { let n = 0; SP.plekken.forEach((p, i) => { if (S.x.eig[p.id] === w) n += this.waarde(p); }); for (const [a, b] of SP.lijn) if (S.x.eig[SP.plekken[a].id] === w && S.x.eig[SP.plekken[b].id] === w) n += 2; return n; },
  stand() { const e = Object.values(S.x.eig); return cijfers([[S.x.munt, 'munten samen'], [e.filter(x => x === 'wij').length, 'plekken van jullie'], [e.filter(x => x === 'grijs').length, 'van Grijs']]); },
  bij: p => p.adres, af: p => (S.x.eig[p.id] === 'wij' ? 'Heet nu: ' : 'Grijs noemt het: ') + S.x.naam[p.id],
  knoppen() { const k = [geheimKnop()], g = SP.plekken.some(p => S.x.eig[p.id] === 'grijs'); if (S.x.dossier > 0 && !alles()) k.unshift(['Lees het dossier van Grijs', () => this.dossier()]); if (klaarN() >= 4 && !S.x.over && S.x.munt >= 10 && g) k.unshift(['Overplakken voor 10 munten', () => this.over(), 'w']); if (klaarN() >= 5) k.push(['Stoppen en optellen', () => this.klaar(), 'w']); return k; },
  nood() { S.x.munt = Math.max(0, S.x.munt - 2); }, geheim() { S.x.munt += 2; },
  fluister(p, nr) { const w = this.waarde(p), r = rng(S.code + p.id + 'f'), an = SP.waarde.filter((x, i, l) => l.indexOf(x) === i && x !== w); const f = [w > 3 ? 'De waarde is hoger dan 3.' : 'De waarde is 3 of lager.', w % 2 ? 'De waarde is oneven.' : 'De waarde is even.', `De waarde is niet ${an[Math.floor(r() * an.length)]}.`, w === 1 || w === 6 ? 'De waarde is het laagste of het hoogste dat kan.' : 'De waarde is niet 1 en niet 6.', `De waarde is ${Math.min(w, an[0]) === w ? w + ' of ' + an[an.length - 1] : an[0] + ' of ' + w}.`]; return f[nr - 1]; },
  stappen(p, s) {
    const T = this, x = S.x, tips = { id: p.id, t: p.tips, door: p.goed ? 'Lukt het niet? Vul een schatting in. Wie het dichtst bij zat, wint de ronde. Daarna hoor je het antwoord.' : 'Lukt het niet? Vul dan samen een schatting in en ga door. Het getal telt niet mee voor de punten.' }; return [
      () => zegel([p.z], { titel: 'Leg de tegel klaar', html: `<p>Zoek het lege naambord van deze plek en richt op het teken.</p>`, mis: 'Dat bord hoort bij een andere plek.', wat: 'De oude naam staat onderaan op het bord, met een streep erdoor.' }),
      () => lees(p.naam, [esc(p.verhaal), esc(p.opdracht)], { groot: 0, knop: 'Gedaan', tips }),
      async () => { const u = await vraag({ kop: SP.naam, titel: p.vraag, tips, keur: v => !/^\d+$/.test(v.a) ? 'Typ een getal.' : !v.k ? 'Wie won deze ronde?' : '' }, [['a', p.eenheid ? `Aantal ${p.eenheid}` : 'Jaar', { type: 'getal', max: 5 }], ['k', 'Wie was het dichtst bij, of won?', { max: 20 }]]); s.kenner = u.k; s.maat = u.a; if (p.goed) await lees(+u.a === p.goed ? 'Precies goed' : `Het was ${p.goed}`, [+u.a === p.goed ? 'Dat had niemand verwacht.' : `Jullie zaten er ${Math.abs(p.goed - u.a)} jaar naast.`], { groot: 0 }); },
      () => x.meer ? vasthouden({ kop: SP.naam, titel: 'Ieder zijn eigen scherm', html: `<p>Open deze plek ook op de andere telefoons. Lees alleen voor jezelf. Je mag niet zeggen wat je zag.</p>`, knop: 'Iedereen heeft gekeken' }, 'Houd je vinger hier', esc(T.fluister(p, 1))) : vasthouden({ kop: SP.naam, titel: `${s.kenner} is de kenner`, html: `<p>Geef de telefoon aan ${esc(s.kenner)}. Alleen de kenner ziet wat deze plek waard is.</p><p>Laat daarna je duim spreken: omlaag is 1 of 2, vlak is 3 of 4, omhoog is 5 of 6.</p>`, knop: 'Duim laten zien' }, 'Kenner: houd je vinger hier', `<span class="tel">${T.waarde(p)}</span>`),
      async () => {
        const g = T.kaartG(p); let bod = null;
        await toon({ kop: SP.naam, titel: 'Grijs biedt', donker: true, html: `<div class="tel">${g}</div><p class="gr">plus de geheime waarde van deze plek.</p><p>Vanaf nu praat niemand. Leg elk stiekem munten onder je hand. Til je hand tegelijk op. Alles samen is jullie bod.</p><p class="kl">Jullie hebben samen ${x.munt} munten.</p>`, knop: 'Handen omhoog' });
        while (bod === null) {
          let vorig = '', keer = 0; const b = await camera({
            titel: 'Leg jullie bod', aantal: 2, html: '<p>Leg naast de tegel de bodstenen die samen jullie bod zijn. Alles moet in één beeld.</p>', knoppen: [['Wij bieden niets', (_, klaar) => klaar(0), 'w']], tips: { id: 'bod:' + p.id, zwijg: true, t: ['Leg de tegel en de stenen dicht bij elkaar, met alle tekens naar boven. Houd je telefoon er recht boven, zonder schaduw.', 'Telt hij niet goed? Tik onder het beeld op "Camera werkt niet?". Typ eerst het getal onder de tegel en dan de getallen onder de stenen, met een spatie ertussen.'] },
            beeld: (z, zeg) => {
              const st = [...new Set(z.map(q => SP.t.steen.indexOf(q.id)).filter(i => i >= 0))], t = z.some(q => q.id === p.z), som = st.reduce((n, i) => n + 2 ** i, 0), k = `${t}${som}`;
              if (z[0] && z[0].hand && t && som) return som; keer = k === vorig ? keer + 1 : 0; vorig = k;
              if (!t) return zeg('Ik zie de tegel van deze plek niet.'); if (!som) return zeg('Ik zie de tegel. Leg er bodstenen naast.');
              zeg(`Ik tel ${som}. Houd stil.`); if (keer >= 4) return som;
            }
          });
          if (b > x.munt) { await lees('Zoveel hebben jullie niet', [`Jullie bod is ${b}, maar er zijn nog ${x.munt} munten.`]); continue; }
          if (await kies({ kop: SP.naam, titel: `Jullie bieden ${b}` }, ['Ja, dat klopt', 'Nee, opnieuw leggen']) === 0) bod = b;
        }
        T.beslis(p, s, bod);
      },
      async () => { const w = T.waarde(p), g = T.kaartG(p), win = x.eig[p.id] === 'wij'; await toon({ kop: SP.naam, titel: win ? 'Van jullie' : 'Voor Grijs', donker: !win, html: cijfers([[s.bod, 'jullie bod'], [g + w, `Grijs: ${g} plus ${w}`]]) + (win ? `<p class="gr">Betaal ${s.bod} munten. Wie het meeste legde, verzint de naam.</p>` : `<p class="gr">Jullie houden je munten. Wie het minste heeft, krijgt er twee bij.</p><p>Bureau Grijs noemt deze plek voortaan <b>${esc(x.naam[p.id])}</b>. Schrijf dat op het bord. Jullie mogen één keer in zijn dossier kijken.</p>`) }); },
      async () => { if (x.eig[p.id] !== 'wij') return; const u = await vraag({ kop: SP.naam, titel: 'Geef het een naam', html: `<p class="gr">${esc(p.opdr)}</p><p>Schrijf de naam op het lege bord, en typ hem hier.</p>`, keur: v => v.n ? '' : 'Zonder naam wint Grijs alsnog.' }, [['n', 'De nieuwe naam', { max: 34 }]]); x.naam[p.id] = u.n; },
      async () => { s.foto = await bewijs({ id: p.id, plek: p, bij: p.naam, titel: 'Het bewijs', html: '<p>Houd het bord met de nieuwe naam omhoog, met de plek erachter. Zo staat het vast.</p>', moet: p.z }); }
    ];
  },
  beslis(p, s, bod) { const x = S.x, win = bod >= this.waarde(p) + this.kaartG(p); s.bod = bod; x.eig[p.id] = win ? 'wij' : 'grijs'; if (win) x.munt -= bod; else { x.munt += 2; x.dossier++; x.naam[p.id] = schud(SP.grijzenaam, S.code + 'n')[SP.plekken.indexOf(p)]; } bewaar(); },
  async dossier() {
    const rest = SP.plekken.filter(p => !plekStand(p.id).klaar && !S.x.gezien.includes(p.id)); if (!rest.length) return lees('Niets nieuws', ['Over de laatste plekken weten jullie alles al.']).then(() => kaart());
    const i = await kies({ kop: SP.naam, titel: 'Welke plek zoeken jullie op?' }, rest.map(p => p.naam)), p = rest[i], w = this.waarde(p), t = w <= 2 ? 'weinig waard' : w <= 4 ? 'gewoon' : 'veel waard';
    const g = { ...SP.glas.dossier, svg: SP.glas.dossier.svg.replace('{A}', esc(p.naam)).replace('{B}', t) }; S.x.gezien.push(p.id); S.x.dossier--; bewaar();
    await kijkglas({ titel: 'Het dossier', html: '<p>Leg het grijze formulier neer en kijk door je telefoon.</p>', glas: g, zoek: 'Richt op het stempel van het formulier.', zegt: 'Snel, voor iemand het ziet.', tijd: 'dossier:' + p.id, tips: { door: `Lukt het niet? In het dossier staat dat deze plek ${t === 'gewoon' ? 'gewoon' : t} is. Ga gerust door.` } }); kaart();
  },
  async over() {
    const p = await camera({ titel: 'Overplakken', aantal: 3, html: '<p>Leg het grijze bord neer met de stenen 8 en 2 ernaast. Dat kost tien munten en kan maar één keer.</p>', knoppen: [['Toch niet', () => kaart(), 'w']], tips: { id: 'over', zwijg: true, t: ['Alleen een bord dat van Grijs is, mag je overplakken. In de lijst zie je welke dat zijn.', 'Leg de stenen 8 en 2 vlak naast het bord. Werkt het niet? Tik op "Camera werkt niet?" en typ de drie getallen onder de tekens, met een spatie ertussen.'], door: 'Het hoeft niet. Je kunt ook gewoon doorspelen.' }, beeld: (z, zeg) => { const q = SP.plekken.find(p => z.some(a => a.id === p.z)); if (!q) { zeg('Ik zoek een bord van Grijs.'); return; } if (S.x.eig[q.id] !== 'grijs') { zeg('Dat bord is niet van Grijs.'); return; } if (![1, 3].every(i => z.some(a => a.id === SP.t.steen[i]))) { zeg('Leg de stenen 8 en 2 ernaast.'); return; } return q; } });
    const u = await vraag({ kop: SP.naam, titel: `${p.naam} is terug`, html: `<p>Betaal tien munten. Streep de grijze naam door en schrijf jullie naam op het bord.</p>`, keur: v => v.n ? '' : 'Verzin een naam.' }, [['n', 'De nieuwe naam', { max: 34 }]]); S.x.over = true; S.x.munt -= 10; S.x.eig[p.id] = 'wij'; S.x.naam[p.id] = u.n; bewaar(); if (alles()) return this.klaar(); kaart();
  },
  async naPlek() { if (alles()) { if (!S.x.over && S.x.munt >= 10 && Object.values(S.x.eig).includes('grijs')) return; await this.klaar(); return 'uit'; } },
  async klaar() { if (!alles() && await kies({ kop: SP.naam, titel: 'Nu al stoppen?', html: '<p>Plekken die jullie overslaan, gaan naar Grijs.</p>' }, ['Doorspelen', 'Stoppen en optellen']) === 0) return kaart(); for (const p of SP.plekken) if (!S.x.eig[p.id]) { S.x.eig[p.id] = 'grijs'; S.x.naam[p.id] = schud(SP.grijzenaam, S.code + 'n')[SP.plekken.indexOf(p)]; } this.slot(); },
  score() { const a = this.punten('wij'), b = this.punten('grijs'); return deel(a, a + b, 90) + woorden10(); },
  telling: ['Jullie deel van alle punten in de stad: tot 90 punten. Boven de 45 hebben jullie gewonnen van Grijs.', 'Verborgen woorden: tot 10 punten.', 'Snel lopen levert niets op, en tips kosten niets.'],
  slot() { const a = this.punten('wij'), b = this.punten('grijs'), w = a > b; return eind(w ? 'Arnhem houdt haar namen' : 'Alles wordt grijs', `${cijfers([[a, 'punten voor jullie'], [b, 'punten voor Grijs']])}<p class="gr">${w ? 'Het bureau trekt zich terug. Voorlopig.' : a === b ? 'Gelijk is voor Grijs. Zo staat het in artikel 14.' : 'Bureau Grijs wint. Maar jullie borden heeft het niet.'}</p><p>Elke plek telt voor zijn geheime waarde. Twee verbonden plekken van dezelfde eigenaar geven twee punten extra.</p><ul class="lijst">${SP.plekken.map(p => `<li><div class="rij"><span><b>${esc(S.x.naam[p.id])}</b><small>${esc(p.naam)}</small></span><em>${S.x.eig[p.id] === 'wij' ? 'jullie' : 'Grijs'}, ${this.waarde(p)}</em></div></li>`).join('')}</ul>`, () => ({ titel: SP.naam, tegels: S.fotos.map(f => { const p = SP.plekken.find(q => f.id.endsWith('/' + q.id)); return { foto: f.id, kop: p.naam, tekst: S.x.eig[p.id] === 'wij' ? `heet voortaan ${S.x.naam[p.id]}` : `volgens Grijs: ${S.x.naam[p.id]}` }; }), slot: w ? `${a} tegen ${b}. Arnhem houdt haar namen.` : `${a} tegen ${b}. Grijs won, maar deze namen zijn van ons.` })); }
};

// ================= Het Verboden Woordenboek
REGELS.woordenboek = {
  begin() { S.x = { weg: [], goed: 0, woorden: [], wissel: false, tegoed: 0, doel: S.mak ? 7 : 9 }; },
  async intro() {
    await brief({ titel: 'De laatste bladzijde', html: '<p>Richt daarna je camera op het teken onder de brief van de drukker, met het zwarte vak ernaast in beeld.</p>' });
    klokStart(BRIEF()); await lees('Vind je dit boek', SP.brief.slice(1).map(esc), { donker: true });
    await lees('Splits je team', ['Maak twee helften: <b>links</b> en <b>rechts</b>. Leg de zes scherven met de tekens omlaag op tafel, of in je jaszak.', `Bij elke halte bedenkt elke helft één nieuw woord. De andere helft raadt wat het betekent. Na zes haltes moeten er ${S.x.doel} van de 12 goed zijn.`, 'Let op je letterkast. Na elke halte verdwijnt er een letter, voor altijd.'], { groot: 0 });
  },
  gedaan: () => klaarN(),
  stand() { const x = S.x; return cijfers([[x.goed, `goed, van de ${x.doel} die nodig zijn`], [6 - klaarN(), 'haltes te gaan']]) + `<p class="kl">Weg uit de letterkast: <b style="letter-spacing:.12em">${x.weg.join(' ') || 'nog niets'}</b></p>`; },
  bij: p => `${schoon(p.bord).length} letters op het bord`, af: p => S.x.woorden.filter(w => w.p === p.id).map(w => w.w || 'geen woord').join(' en '),
  knoppen() { const k = [geheimKnop()]; if (S.x.tegoed > 0 && S.x.weg.length) k.unshift(['Haal een letter terug', async () => { await this.terug(); kaart(); }]); return k; },
  nood() { S.x.extra = (S.x.extra || 0) + 1; }, geheim() { S.x.tegoed++; }, fluister: fluisterVan,
  letterkies(o, mag, n) { return new Promise(ok => { const g = new Set(), a = scherm({ kop: SP.naam, terug: naarKaart(), ...o, html: `${o.html || ''}<div class="abc">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => `<button type="button" aria-pressed="false" ${mag.includes(l) ? '' : 'disabled'}>${l}</button>`).join('')}</div>`, knoppen: [[o.knop || 'Weg ermee', () => ok([...g])]] }), kn = a.querySelector('.voet .k:last-child'); kn.disabled = true; a.querySelectorAll('.abc button').forEach(b => b.onclick = () => { const l = b.textContent; if (g.has(l)) g.delete(l); else if (g.size < n) g.add(l); a.querySelectorAll('.abc button').forEach(q => q.setAttribute('aria-pressed', g.has(q.textContent))); kn.disabled = g.size !== n; }); }); },
  async terug() { const l = await this.letterkies({ titel: 'Eén letter terug', html: '<p>Welke letter wil je terug in de kast?</p>', knop: 'Terug in de kast' }, S.x.weg, 1); S.x.weg = S.x.weg.filter(x => x !== l[0]); S.x.tegoed = Math.max(0, S.x.tegoed - 1); bewaar(); },
  async voorbeeld(p, s) { // twee verzonnen woorden die met deze letters mogen, als laatste tip
    const r = rng(S.code + p.id + 'v'), kies1 = l => l[Math.floor(r() * l.length)], uit = [], bord = [...schoon(s.bord)].filter(c => !S.x.weg.includes(c));
    for (const leen of ['', ...[...'EAOIU'].filter(c => !S.x.weg.includes(c))]) { if (uit.length) break; const vrij = [...bord, ...leen], kl = vrij.filter(c => 'AEIOU'.includes(c)), md = vrij.filter(c => !'AEIOUQXYC'.includes(c));
    const voor = 'BL BR DR FL FR GL GR KL KN KR PL PR SL SM SN SP ST TR VL VR ZW'.split(' '), na = 'KS LK LM LP LT MP NK NT PS RK RM RP RS RT ST TS'.split(' ');
    for (let i = 0; i < 1500 && kl.length && md.length && uit.length < 2; i++) { const m = () => kies1(md), k = () => kies1(kl), w = kies1([() => kies1(voor) + k() + m(), () => m() + k() + kies1(na), () => m() + k() + m() + k(), () => kies1(voor) + k() + kies1(na), () => m() + k() + m() + k() + m()])(); const h = letters(vrij.join('')), n = letters(w); if (uit.includes(w) || Object.keys(n).some(c => n[c] > (h[c] || 0))) continue; if (await this.keur(w, w.split(leen || '-').length - 1 > bord.filter(c => c === leen).length ? leen : '', s.bord, p.delen) === '') uit.push(w); }
    if (uit.length) s.leen = leen; }
    return uit;
  },
  tips(p, s) { const v = s.vb || []; return { id: p.id, t: ['Plak twee korte stukken aan elkaar: een stukje van een ding en een stukje van een gevoel. Zoek ook huisnummers: een 0 is een O, een 1 een I, een 3 een E, een 4 een A, een 5 een S en een 7 een T.', v.length ? `Met deze letters mag bijvoorbeeld ${v.join(' of ')}.${s.leen ? ` Leen daarvoor de ${s.leen}.` : ''} Neem er een en verander iets, tot het klinkt als jullie betekenis.` : 'Maak het zo kort mogelijk en leen de klinker die je mist van een huisnummer of een winkelruit.'], door: 'Lukt het niet? Ga gerust door en kies straks "Wij hebben geen woord". Dat kost één letter extra. Bij de volgende halte beginnen jullie opnieuw.' }; },
  async keur(w, leen, bord, delen) {
    const x = S.x, W0 = schoon(w), L0 = [...schoon(leen).replace(/[013457]/g, c => SP.leen[c])], min = S.mak ? 3 : 4, maxL = S.mak ? 3 : 2;
    if (W0.length < min) return `Minstens ${min} letters.`; if (/\d/.test(W0)) return 'Schrijf het woord met letters.'; if (L0.length > maxL) return `Je mag ${maxL} letters lenen.`;
    for (const c of W0) if (x.weg.includes(c)) return `De ${c} is weg uit jullie letterkast.`;
    const heeft = letters(bord), nodig = letters(W0), te = []; for (const c in nodig) { const m = nodig[c] - (S.mak && heeft[c] ? nodig[c] : heeft[c] || 0); for (let i = 0; i < m; i++) te.push(c); }
    const l = [...L0]; for (const c of te) { const i = l.indexOf(c); if (i < 0) return `De ${c} staat niet (vaak genoeg) op het bord. Leen hem, of kies een andere.`; l.splice(i, 1); }
    for (const d of delen) if (W0.includes(d)) return `${d} staat al op het bord. Dat is te makkelijk.`;
    if (await bestaat(W0) === true) return `${W0} bestaat al. Dat is hier verboden.`; if (x.woorden.some(q => q.w === W0)) return 'Dat woord hebben jullie al gemaakt.'; return '';
  },
  stappen(p, s) {
    const T = this, x = S.x, bet = i => p.bet[schud([0, 1, 2, 3, 4, 5], S.code + p.id)[i]], H = ['links', 'rechts'], ander = h => H[1 - h];
    const geheim = h => async () => {
      if (h) await lees('Nu helft rechts', ['Geef de telefoon door. Leg de scherf van helft links met het teken omlaag terug.'], { groot: 0, knop: 'Wij zijn helft rechts' });
      for (; ;) {
        const id = await zegel(SP.t.scherf, { titel: `Helft ${H[h]} trekt een scherf`, html: `<p>Helft ${ander(h)} draait zich om. Trek zonder te kijken één scherf en scan hem.</p>`, mis: 'Dat is geen scherf.' }), i = SP.t.scherf.indexOf(id); if (h && i === s.t0) { await lees('Die is al gebruikt', ['Trek een andere scherf.']); continue; }
        await vasthouden({ kop: SP.naam, titel: `Alleen voor helft ${H[h]}`, html: '<p>Hier hoort een woord bij dat nog niet bestaat.</p>' }, 'Houd je vinger hier', esc(bet(i)));
        if (!x.wissel && await kies({ kop: SP.naam, titel: 'Kun je hier iets mee?', html: '<p>Eén keer per spel mag je een andere scherf trekken.</p>' }, ['Ja, wij gaan ervoor', 'Nee, wij ruilen']) === 1) { x.wissel = true; bewaar(); continue; } s['t' + h] = i; return;
      }
    };
    const invoer = h => async () => {
      const u = await vraag({ kop: SP.naam, titel: `Het woord van helft ${H[h]}`, tips: T.tips(p, s), html: `<div class="bord">${esc(s.bord)}</div>${x.weg.length ? `<p class="kl">Niet meer in de kast: ${x.weg.join(' ')}</p>` : ''}`, extra: [['Wij hebben geen woord', async b => { S.x.leeg = true; const i = b.closest('main').querySelector('[name=w]'); i.value = '-'; b.closest('main').querySelector('.voet .k:last-child').click(); }, 'w']], keur: v => v.w === '-' ? '' : T.keur(v.w, v.l, s.bord, p.delen) }, [['w', 'Jullie nieuwe woord', { gz: true, max: 22 }], ['l', 'Geleende letters', { gz: true, max: 5, hulp: `Hooguit ${S.mak ? 3 : 2}, van tekst of huisnummers om je heen. 0 is O, 1 is I, 3 is E, 4 is A, 5 is S, 7 is T.` }]]);
      const w = u.w === '-' ? '' : schoon(u.w); let goed = false;
      if (w) { await lees('Geef de telefoon door', [`Aan helft ${ander(h)}. Lees het woord hardop voor. Uitleggen mag niet.`], { groot: 0, knop: `Wij zijn helft ${ander(h)}` }); const k = await kies({ kop: SP.naam, titel: w, html: '<p>Wat betekent dit?</p>' }, p.bet); goed = p.bet[k] === bet(s['t' + h]); }
      x.woorden = x.woorden.filter(q => !(q.p === p.id && q.h === h)); x.woorden.push({ p: p.id, h, w, bet: bet(s['t' + h]), goed }); s['g' + h] = goed; bewaar();
      await toon({ kop: SP.naam, titel: goed ? 'Goed geraden' : w ? 'Nee' : 'Geen woord', donker: goed, html: `${w ? `<p class="cit">${esc(w)}</p>` : ''}<p class="gr">${esc(bet(s['t' + h]))}</p><p>${goed ? 'Schrijf het in het woordenboek. Het bestaat nu.' : 'Dit woord telt niet mee.'}</p>` });
    };
    return [
      () => zegel([p.z], { titel: 'Sla de bladzijde op', html: '<p>Zoek de bladzijde van deze straat en richt op het teken.</p>', mis: 'Dat is een andere straat.', wat: 'De straatnaam staat bovenaan de bladzijde.' }),
      async () => { const u = await vraag({ kop: SP.naam, titel: 'Zoek het straatnaambord', html: `<p>${esc(p.weetje)}</p><p>Staat er iets anders op het bord? Verander het dan hier.</p>`, tips: BORDTIP(p), keur: v => schoon(v.b).length < 5 ? 'Typ wat er op het bord staat.' : '' }, [['b', 'Op het bord staat', { gz: true, wat: p.bord, max: 30 }]]); s.bord = u.b.toUpperCase(); },
      geheim(0), geheim(1),
      async () => { if (!s.vb) { s.vb = await T.voorbeeld(p, s); bewaar(); } return speur({ kop: SP.naam, titel: 'Maak je woord', html: `<div class="bord">${esc(s.bord)}</div><p>Elke letter zo vaak als hij op het bord staat, plus ${S.mak ? 3 : 2} geleende letters van tekst om je heen. Schrijf mee op papier.</p>${x.weg.length ? `<p class="kl">Niet meer in de kast: ${x.weg.join(' ')}</p>` : ''}`, knop: 'Wij zijn klaar', tips: T.tips(p, s) }); },
      invoer(0), invoer(1),
      async () => { const n0 = [...new Set(x.woorden.filter(q => q.p === p.id).flatMap(q => [...q.w]))].filter(l => !x.weg.includes(l)), fout = [s.g0, s.g1].filter(g => !g).length; const bron = n0.length ? n0 : [...new Set(schoon(s.bord))].filter(l => !x.weg.includes(l)), n = Math.min(bron.length, 1 + fout + (x.extra || 0)); if (!n) return; const l = await T.letterkies({ titel: n === 1 ? 'Eén letter gaat weg' : `${n} letters gaan weg`, html: `<p>Kies ${n === 1 ? 'een letter' : 'letters'} uit de woorden van deze halte${fout ? '. Elk gemist woord kost er één extra' : ''}. Kijk vooruit: welke straten komen nog?</p>` }, bron, n); x.weg.push(...l); x.extra = 0; bewaar(); },
      async () => { if ([1, 3].includes(klaarN())) { x.tegoed++; await T.terug(); } },
      async () => { s.foto = await bewijs({ id: p.id, plek: p, bij: p.naam, titel: 'Zet het in de stad', html: '<p>Schrijf jullie woorden op de bladzijde. Fotografeer hem met het straatnaambord erachter.</p>', moet: p.z }); }
    ];
  },
  naPlek() { if (klaarN() >= 6) { this.slot(); return 'uit'; } },
  score() { return deel(S.x.woorden.filter(q => q.goed).length, 12, 90) + woorden10(); },
  telling: ['Woorden die de andere helft goed raadde: samen tot 90 punten.', 'Verborgen woorden: tot 10 punten.', 'Snel lopen levert niets op, en tips kosten niets.'],
  slot() { const x = S.x, w = x.goed = x.woorden.filter(q => q.goed).length, win = w >= x.doel; return eind(win ? 'Het boek is terug' : 'Het boek blijft dicht', `${cijfers([[w, 'woorden goed'], [x.weg.length, 'letters kwijt']])}<p class="gr">${w >= 11 ? 'Meesterdrukker. Zo goed kende niemand elkaar.' : win ? 'De stad geeft het woordenboek vrij.' : 'De stad houdt het boek nog even verboden. Jullie woorden bestaan nu wel.'}</p><ul class="lijst">${x.woorden.filter(q => q.w).map(q => `<li><div class="rij"><span><b>${esc(q.w)}</b><small>${esc(q.bet)}</small></span><em>${q.goed ? '✓' : ''}</em></div></li>`).join('')}</ul>`, () => ({ titel: SP.naam, tegels: S.fotos.map(f => { const p = SP.plekken.find(q => f.id.endsWith('/' + q.id)), ws = x.woorden.filter(q => q.p === p.id && q.w); return { foto: f.id, kop: p.naam, tekst: ws.map(q => `${q.w}: ${q.bet}.`).join(' ') }; }), slot: `${w} nieuwe woorden die sinds vandaag bestaan.` })); }
};
// goed bijhouden zonder dubbel tellen
const _stand = REGELS.woordenboek.stand; REGELS.woordenboek.stand = function () { S.x.goed = S.x.woorden.filter(q => q.goed).length; return _stand.call(this); };

// ================= De stad die wachtte
REGELS.wachtte = {
  begin() { S.x = { strook: [], woorden: [], letters: [], drager: {} }; },
  async intro() {
    await brief({ titel: 'De eerste brief', html: '<p>Richt daarna je camera op het teken op de brief, met het zwarte vak ernaast in beeld.</p>' });
    await lees('Je zoekt één woord', SP.brief.slice(1).map(esc), { groot: 0 });
    await lees('Afspraken', SP.gedrag.map(esc), { knop: 'Daar houden wij ons aan' });
  },
  stand() { const x = S.x; return `<p class="kl">Gevonden letters</p><p class="cit" style="letter-spacing:.14em">${x.letters.join(' ') || '–'}</p>${x.strook.length ? `<p class="kl">Draagstrook: <b style="letter-spacing:.12em">${x.strook.join(' ')}</b></p>` : ''}<p class="kl">Eigen woorden: ${x.woorden.map(w => esc(w.w)).join(', ') || 'nog geen'}</p>`; },
  bij: p => p.stil ? 'Hier is het stil' : p.deel, af: p => p.stil ? 'Stilgestaan' : S.x.woorden.filter(w => w.p === p.id).map(w => w.w).join(', ') || 'een lege regel',
  knoppen() { return []; }, fluister: fluisterVan,
  stappen(p, s) {
    const x = S.x, T = this; const verhaal = () => lees(p.naam, p.verhaal.map(esc), { groot: 0 });
    if (p.stil) return [verhaal, () => aftellen({ kop: SP.naam, titel: 'Eén minuut', donker: true, html: '<p class="gr">Leg je telefoon neer, of houd hem stil. Hier worden geen foto\'s gemaakt.</p>', knop: 'Verder lopen' }, 60, 20)];
    const uitleg = { WEG: 'Gebruik de letters van het straatnaambord, plus twee letters die je van een gevel leent.', LEEG: 'Het bord telt hier niet. Je hebt alleen wat je meenam: de letters op je draagstrook. Elke letter mag vaker.', TERUG: 'Je mag het bord en je draagstrook samen gebruiken.' }[p.deel];
    const woord = i => async () => {
      let twijfel = ''; const u = await vraag({
        kop: SP.naam, titel: p.vraag, tips: { id: `woord:${p.id}${i}`, stil: true, t: [SP.deeltips[p.deel], () => T.woordtip(p, s)], door: 'Komt er niets? Zet dan een streep. Aan het eind kunnen jullie een woord van iemand anders krijgen.' }, html: `${p.bord ? `<div class="bord">${esc(s.bord)}</div>` : ''}${p.deel !== 'WEG' ? `<div class="bord">${x.strook.join(' ')}</div>` : ''}<p>${uitleg}</p>${p.n > 1 ? `<p class="kl">Woord ${i + 1} van ${p.n}</p>` : ''}`, extra: [['Geen woord. Zet een streep', b => { const m = b.closest('main'); m.querySelector('[name=w]').value = '-'; m.querySelector('.voet .k:last-child').click(); }, 'w']],
        keur: async v => { if (v.w === '-') return ''; const w = schoon(v.w), l = [...schoon(v.l || '').replace(/[013457]/g, c => ({ 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T' }[c]))], maxL = p.deel === 'WEG' ? (S.mak ? 3 : 2) : 0; if (w.length < 4) return 'Minstens vier letters.'; if (x.woorden.some(q => q.w === w)) return 'Dat woord hebben jullie al.'; if (l.length > maxL) return `Je mag ${maxL} letters lenen.`; const h = letters(p.deel === 'LEEG' ? '' : s.bord), nd = letters(w); for (const c in nd) { if (p.deel !== 'WEG' && x.strook.includes(c)) continue; let te = nd[c] - (h[c] || 0); while (te-- > 0) { const j = l.indexOf(c); if (j < 0) return p.deel === 'WEG' ? `De ${c} staat niet vaak genoeg op het bord. Leen hem, of kies een ander woord.` : `De ${c} hebben jullie hier niet.`; l.splice(j, 1); } } if (await bestaat(w) === false && twijfel !== w) { twijfel = w; return `${w} staat niet in mijn woordenlijst. Klopt het toch? Tik dan nog eens op Verder.`; } return ''; }
      }, [['w', 'Jullie woord', { gz: true, max: 24 }], ...(p.deel === 'WEG' ? [['l', 'Geleende letters', { gz: true, max: 5 }]] : [])]);
      if (u.w !== '-') x.woorden.push({ p: p.id, w: schoon(u.w) }); bewaar();
    };
    return [
      verhaal,
      ...(p.bord ? [async () => { const u = await vraag({ kop: SP.naam, titel: 'Zoek het straatnaambord', html: '<p>Staat er iets anders op? Verander het dan hier.</p>', tips: BORDTIP(p), keur: v => schoon(v.b).length < 4 ? 'Typ wat er op het bord staat.' : '' }, [['b', 'Op het bord staat', { gz: true, wat: p.bord, max: 30 }]]); s.bord = u.b.toUpperCase(); }] : []),
      ...Array.from({ length: p.n }, (_, i) => woord(i)),
      ...(p.id === 'Jansbuitensingel' ? [() => T.strook()] : []),
      async () => { await kijkglas({ titel: p.letters.length > 1 ? 'Twee gebroken letters' : 'Een gebroken letter', html: '<p>Leg de haltekaart neer. Je telefoon maakt heel wat gebroken is. Schrijf het op de woordkaart.</p>', glas: SP.glas[p.id], zoek: 'Richt op het teken van de haltekaart.', zegt: 'Schrijf over wat je ziet.', knop: 'Opgeschreven', tips: { door: `Lukt het niet? Hier hoort ${p.letters.length > 1 ? `een ${p.letters[0]} en een ${p.letters[1]}` : `een ${p.letters[0]}`}. Schrijf dat op en loop gerust door.` } }); if (!s.l) { s.l = 1; x.letters.push(...p.letters); } },
      async () => { s.foto = await bewijs({ id: p.id, plek: p, bij: p.naam, titel: 'Eén beeld', html: `<p>${esc(p.foto)} Houd de haltekaart klein in beeld. Geen onbekenden op de foto.</p>`, moet: p.z }); }
    ];
  },
  woordtip(p, s) { // een woord dat met deze letters kan, zonder het te verklappen
    const x = S.x, leen = p.deel === 'WEG' ? (S.mak ? 3 : 2) : 0, h = letters(p.deel === 'LEEG' ? '' : s.bord || ''), r = SP.thuis.map(([w, z]) => { const n = letters(w), te = []; for (const c in n) if (p.deel === 'WEG' || !x.strook.includes(c)) for (let i = h[c] || 0; i < n[c]; i++) te.push(c); return { w, z, te }; }).filter(q => q.te.length <= leen && !x.woorden.some(v => v.w === q.w)).sort((a, b) => a.te.length - b.te.length || b.w.length - a.w.length)[0];
    return r ? `Er kan zeker een woord van ${r.w.length} letters. Het begint met ${r.w[0]}, en ${r.z}.${r.te.length ? ` Leen daarvoor de ${r.te.join(' en de ')}.` : ''} Het hoeft niet precies bij de vraag te passen.` : 'Zoek een kort woord van vier letters: iets in huis, iets om te eten of een gevoel.';
  },
  strook() {
    return new Promise(ok => {
      const b = new Set(schoon(plekStand('Willemsplein').bord + plekStand('Jansbuitensingel').bord)), g = new Set(), nB = Math.min(10, b.size), a = scherm({ kop: SP.naam, terug: naarKaart(), titel: 'Wat neem je mee?', tips: { id: 'strook', stil: true, t: ['Zonder klinkers maak je geen woorden. Kies dus eerst de A, de E, de I en de O.', 'Kies daarna letters die vaak voorkomen: N, R, S, T, L, D, M en K. De Q, X en Y kun je laten liggen.'] }, html: `<p>Kies twaalf letters voor je draagstrook. Tien van de twee borden, twee naar keuze. Hierna heb je een tijd niets anders.</p><p class="kl" data-t></p><div class="abc">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => `<button type="button" aria-pressed="false" style="${b.has(l) ? '' : 'border-style:dashed'}">${l}</button>`).join('')}</div><p class="kl">Letters met een streepjesrand stonden niet op de borden.</p>`, knoppen: [['Dit nemen we mee', () => { S.x.strook = [...g].sort(); bewaar(); ok(); }]] }), kn = a.querySelector('.voet .k:last-child'), t = a.querySelector('[data-t]');
      const zet = () => { const v = [...g].filter(l => !b.has(l)).length; t.textContent = `${g.size} van ${nB + 2} gekozen, waarvan ${v} van 2 vrij.`; kn.disabled = g.size !== nB + 2; }; zet();
      a.querySelectorAll('.abc button').forEach(q => q.onclick = () => { const l = q.textContent; if (g.has(l)) g.delete(l); else if (g.size < nB + 2 && (b.has(l) || [...g].filter(c => !b.has(c)).length < 2)) g.add(l); q.setAttribute('aria-pressed', g.has(l)); zet(); });
    });
  },
  async naPlek() { if (alles()) { await this.slotwoord(); return 'uit'; } },
  async slotwoord() {
    if (!S.x.gevonden) { await vraag({ kop: SP.naam, titel: 'Tien letters', html: `<p class="cit" style="letter-spacing:.16em">${[...S.x.letters].sort().join(' ')}</p><p>Samen zijn ze één woord. Wat ontbrak er in de bevrijde stad?</p>`, tips: { id: 'slot', stil: true, t: SP.slottips, door: 'Lukt het niet? Laat het dan zien en maak het verhaal af.', knop: 'Laat het woord zien', over: { w: SP.slotwoord } }, keur: v => schoon(v.w) === SP.slotwoord ? '' : 'Dat is het niet. Alle tien letters doen mee.' }, [['w', 'Het woord', { gz: true, max: 14 }]]); S.x.gevonden = true; bewaar(); }
    await this.dragen(); await zegel([SP.t.slot], { titel: 'Open de laatste kaart', html: '<p>Alle letters worden gedragen. Zoek de dichtgevouwen kaart en richt op het teken.</p>' });
    await lees(SP.slotwoord[0] + SP.slotwoord.slice(1).toLowerCase(), SP.slottekst.map(esc), { groot: 0, donker: true }); this.slot();
  },
  verdeel() { const W = S.x.woorden, L = [...SP.slotwoord], cap = S.mak ? 2 : 1, van = L.map(() => -1), nW = W.map(() => []); const ga = (i, z) => { for (let j = 0; j < W.length; j++) if (W[j].w.includes(L[i]) && !z.has(j)) { z.add(j); if (nW[j].length < cap) { nW[j].push(i); van[i] = j; return true; } for (const k of [...nW[j]]) { nW[j] = nW[j].filter(q => q !== k); if (ga(k, z)) { nW[j].push(i); van[i] = j; return true; } nW[j].push(k); } } return false; }; L.forEach((_, i) => ga(i, new Set())); return van; },
  dragen() {
    return new Promise(ok => {
      const T = this, x = S.x, L = [...SP.slotwoord], teken = () => {
        const cap = S.mak ? 2 : 1, teller = {}; Object.values(x.drager).forEach(w => teller[w] = (teller[w] || 0) + 1); const open = L.filter((_, i) => !x.drager[i]).length;
        const a = scherm({ kop: SP.naam, titel: 'Wie draagt welke letter?', tips: { id: 'dragen', stil: true, t: ['Begin met de letters die maar in één of twee van jullie woorden zitten.', 'Tik op "Verdeel ze voor ons". Blijft er een letter open? Tik dan op "Vraag iemand om een woord". Kun je niemand bellen, dan staan daar ook woorden die mogen.'] }, html: `<p>Zet bij elke letter een eigen woord waar die letter in zit. ${cap === 1 ? 'Elk woord mag één keer.' : 'Elk woord mag twee keer.'}</p><div class="draag">${L.map((l, i) => `<div><b>${l}</b><select aria-label="Woord voor letter ${i + 1}, ${l}" data-i="${i}"><option value="">kies een woord</option>${x.woorden.filter(w => w.w.includes(l) && (x.drager[i] === w.w || (teller[w.w] || 0) < cap)).map(w => `<option ${x.drager[i] === w.w ? 'selected' : ''}>${esc(w.w)}</option>`).join('')}</select></div>`).join('')}</div>`, knoppen: [['Vraag iemand om een woord', async () => { const u = await vraag({ kop: SP.naam, titel: 'Vraag hulp', html: `<p>Bel iemand die er niet bij is, of vraag het een voorbijganger. Een woord dat bij thuis past, met een van deze letters: <b>${[...new Set(L.filter((_, i) => !x.drager[i]))].join(', ')}</b>.</p><details><summary>Niemand te bereiken?</summary><p>Dit gaven Amsterdammers in 1945 aan Arnhem, of iets wat daarop leek: ${Object.values(SP.hulp).join(', ')}.</p></details>`, keur: v => schoon(v.w).length < 4 ? 'Een woord van minstens vier letters.' : x.woorden.some(q => q.w === schoon(v.w)) ? 'Dat woord hebben jullie al.' : '' }, [['w', 'Het woord', { gz: true, max: 24 }], ['d', 'Van wie', { max: 24 }]]); x.woorden.push({ w: schoon(u.w), door: u.d || 'de hulpkaart', p: '' }); bewaar(); teken(); }, 'w'], ['Verdeel ze voor ons', () => { x.drager = {}; T.verdeel().forEach((j, i) => { if (j >= 0) x.drager[i] = x.woorden[j].w; }); bewaar(); teken(); }, 'w'], [open ? `Nog ${open} ${open === 1 ? 'letter' : 'letters'} open` : 'Alles wordt gedragen', () => ok()]] });
        a.querySelector('.voet .k:last-child').disabled = open > 0; a.querySelectorAll('select').forEach(s => s.onchange = () => { if (s.value) x.drager[s.dataset.i] = s.value; else delete x.drager[s.dataset.i]; bewaar(); const y = scrollY; teken(); scrollTo(0, y); });
      }; teken();
    });
  },
  slot() {
    const x = S.x, L = [...SP.slotwoord], rij = L.map((l, i) => { const w = x.woorden.find(q => q.w === x.drager[i]) || { w: '' }; return { l, w: w.w, van: w.door ? `van ${w.door}` : w.p || '' }; });
    return eind(SP.slotwoord[0] + SP.slotwoord.slice(1).toLowerCase(), `<div class="draag">${rij.map(r => `<div><b>${r.l}</b><span>${esc(r.w.toLowerCase())}<small class="kl" style="display:block">${esc(r.van)}</small></span></div>`).join('')}</div><p>Stuur een van je woorden aan wie jullie hielp, of aan iemand die dit verhaal kent.</p>`, () => ({
      titel: SP.naam, tegels: S.fotos.slice(0, 7).map(f => ({ foto: f.id, kop: f.plek, tekst: x.woorden.filter(w => w.p === f.plek).map(w => w.w.toLowerCase()).join(', ') })), slot: 'Vandaag stonden wij hier.',
      teken(g, { W, M, y, ink }) { const h = 112, cx = W * .42; g.textAlign = 'left'; rij.forEach((r, i) => { const yy = y + 90 + i * h, w = r.w.toLowerCase(), j = Math.max(0, w.indexOf(r.l.toLowerCase())); g.font = '400 92px "IM Fell Double Pica"'; const bw = g.measureText(r.l).width; g.fillText(r.l, cx - bw / 2, yy); g.globalAlpha = .62; g.textAlign = 'right'; g.fillText(w.slice(0, j), cx - bw / 2 - 6, yy); g.textAlign = 'left'; g.fillText(w.slice(j + 1), cx + bw / 2 + 6, yy); g.globalAlpha = 1; g.font = '500 42px "Alegreya Sans"'; g.textAlign = 'right'; g.fillText(r.van, W - M, yy); g.textAlign = 'left'; }); return y + 90 + 10 * h + 10; }
    }));
  }
};

// ================= Het Stille Gilde
REGELS.gilde = {
  begin() { S.x = { keus: {}, straf: 0, brouw: null, pog: 0 }; },
  async intro() {
    await brief({ titel: 'De brief zonder afzender', html: '<p>Richt daarna je camera op het teken op de brief, met het zwarte vak ernaast in beeld.</p>' });
    klokStart(BRIEF()); await lees('Zoek ons niet', SP.brief.slice(1).map(esc), { donker: true, groot: true });
    await lees('Wat er echt gebeurde, en wat niet', SP.verhaal.map(esc), {});
    await lees('Pak een stok', ['Neem een rechte stok of een potlood. Na elke plek krijgt hij een band. Zo onthoudt hij wat jullie kozen.', 'Op elke kaart staan drie verhalen: één is waar, één is een oude sage, één heeft het Gilde verzonnen. Vind het ware verhaal.', `Zes van de acht goed en het juiste recept: dan horen jullie erbij.`], { groot: 0 });
  },
  stand() { const n = Object.keys(S.x.keus).length, t = {}; Object.values(S.x.keus).forEach(k => t[k] = (t[k] || 0) + 1); return `<p class="kl">Banden om de stok</p><p class="gr">${Object.entries(t).map(([k, v]) => `${esc(k)} ${v}`).join(', ') || 'Nog kaal'}</p>`; },
  bij: p => p.adres, af: p => `Gekozen: ${S.x.keus[p.id]}`, knoppen() { return [geheimKnop()]; }, geheim() { }, nood() { }, fluister: fluisterVan,
  stappen(p, s) {
    const x = S.x, sage = 'ABC'[p.volgorde.indexOf('S')]; return [
      () => zegel([p.z], { titel: 'Leg de kaart neer', html: '<p>Zoek de kaart van deze plek. Lees de drie verhalen hardop voor en richt dan op het teken.</p>', mis: 'Die kaart is van een andere plek.', wat: 'De naam van de plek staat bovenaan de kaart.' }),
      async () => {
        if (p.proef === 'glas') await kijkglas({ titel: 'Eerste proef: wekken', html: '<p>In de zwarte rand slaapt een munt. Kijk ernaar door het glas, tot hij wakker wordt.</p>', glas: SP.glas[p.id], zoek: 'Richt op het teken van de kaart.', zegt: 'Welke letter staat er op de munt?', knop: 'Wij zien een letter', tips: { door: `Lukt het niet? Op de munt staat een ${sage}. Ga gerust door.` } });
        if (p.proef === 'spiegel') { const tips = { id: 'spiegel:' + p.id, t: ['Leg de kaart op iets vlaks, een muurtje of een bankje. De onderkant van je telefoon staat precies op de stippellijn. Ga in de schaduw staan en kijk van schuin boven in het zwart.', `Op het papier staat een halve letter, het zwarte glas maakt de andere helft. Het woord heeft ${p.spiegel.length} letters en begint met ${p.spiegel[0]}.`], door: `Lukt het niet? Er staat ${p.spiegel}. Ga gerust door.`, over: 'door' }; for (; ;) { if (await lees('Tweede proef: spiegelen', ['Dit scherm wordt pikzwart. Zet je telefoon rechtop op de stippellijn van de kaart, met het glas naar het halve woord. Kijk schuin in het zwart.', 'Tik op het scherm als je het woord hebt gelezen.'], { groot: 0, knop: 'Maak mijn scherm zwart', tips }) === 'door') break; await zwartScherm(60); let nog = false; await vraag({ kop: SP.naam, titel: 'Wat stond er?', tips, extra: [['Nog een keer kijken', b => { nog = true; b.closest('main').querySelector('[name=w]').value = p.spiegel; b.closest('main').querySelector('.voet .k:last-child').click(); }, 'w']], keur: v => schoon(v.w) === p.spiegel ? '' : 'Dat staat er niet. Zet het glas precies op de lijn.' }, [['w', 'Het woord', { gz: true, max: 8 }]]); if (!nog) break; } }
        if (p.proef === 'sleutel') await camera({ titel: 'Derde proef: verenigen', aantal: 2, html: '<p>Rechts van de kaart lopen lijnen van het papier af. Eén van de vier sleutels gaat er precies op verder. Leg die er rechts tegenaan.</p>', tips: { id: 'sleutel:' + p.id, t: ['Kijk op welke hoogte de vijf lijnen van de kaart af lopen, en waar de dikke lijnen zitten. Bij de goede sleutel gaan ze op dezelfde hoogte verder.', `Het is de sleutel met het getal ${CODES[SP.t.sleutel[p.sleutel]]} onder het teken. Leg hem rechts tegen de kaart en houd beide tekens in beeld.`], door: 'Wil de camera niet? Ga dan gerust door.', over: 1 }, beeld: (z, zeg) => { const q = paar(z); if (!q) { zeg('Kaart links, sleutel rechts.'); return; } if (q[0] !== p.z) { zeg('Leg de kaart links.'); return; } if (q[1] !== SP.t.sleutel[p.sleutel]) { zeg('De lijnen lopen niet door.'); return; } return 1; } });
        await toon({ kop: SP.naam, titel: `Verhaal ${sage} is de sage`, donker: true, html: `<p class="gr">Dat is ooit echt verteld, maar het is niet waar.</p><p>Nu blijven er twee over. Eén is waar, één is verzonnen. De stad weet welke.</p>` });
      },
      () => speur({ kop: SP.naam, titel: 'Kijk zelf', html: `<p class="gr">${esc(p.kijk)}</p>`, knop: 'We hebben het gezien', tips: { id: p.id, t: p.tips, door: 'Zien jullie het niet? Ga gerust door en kies wat jullie het meest geloven. Een paar fouten mag, en aan het eind hoor je wat waar was.' } }),
      async () => { s.foto = await bewijs({ id: p.id, plek: p, bij: p.naam, titel: 'Bewijs het', html: '<p>Fotografeer wat jullie overtuigde. Houd de plekkaart in beeld.</p>', moet: p.z }); },
      async () => { const k = await camera({ titel: 'Kies het ware verhaal', aantal: 2, html: '<p>Bij elk verhaal hoort een stof. Leg de scherf van de stof van het <b>ware</b> verhaal rechts naast de kaart. Wat ligt, blijft liggen.</p>', tips: { id: 'stof:' + p.id, zwijg: true, t: ['Op de kaart staat naast elk verhaal een stof. Zoek de scherf met de naam van de stof bij het verhaal dat jullie geloven.', 'Leg de kaart links en de scherf er vlak naast, met de tekens op dezelfde hoogte. Wil het niet? Tik op "Camera werkt niet?" en typ eerst het getal van de kaart, dan dat van de stof.'] }, beeld: (z, zeg) => { const q = paar(z); if (!q || q[0] !== p.z) { zeg('Kaart links, stof rechts.'); return; } const i = SP.t.stof.indexOf(q[1]); if (i < 0) { zeg('Dat is geen stof.'); return; } if (!p.stof.includes(SP.stof[i])) { zeg(`${SP.stof[i]} staat niet op deze kaart.`); return; } return SP.stof[i]; } }); if (await kies({ kop: SP.naam, titel: `${k}?`, html: '<p>Jullie horen pas aan het eind of dit klopt.</p>' }, ['Ja, dit is het ware verhaal', 'Nee, anders']) === 1) return 'opnieuw'; x.keus[p.id] = k; await lees('Een band om de stok', [`Knip een band van <b>${esc(k)}</b> uit en wikkel hem om jullie stok.`], { groot: 0 }); },
      async () => { const u = await vraag({ kop: SP.naam, titel: 'Jullie beurt', html: '<p class="gr">Verzin zelf een verhaal over deze plek dat niemand mag geloven.</p>', knop: 'Bewaar' }, [['v', 'In één zin, voor het aandenken', { max: 90, hulp: 'Mag leeg blijven.' }]]); dagboek(p, '', u.v); }
    ];
  },
  sterren() { return Math.max(0, Math.min(8, SP.plekken.filter(p => S.x.keus[p.id] === p.waar).length + S.geheim.length - S.x.straf)); },
  async naPlek() { if (alles()) { await this.brouw(); return 'uit'; } },
  async brouw() {
    const t = {}; Object.values(S.x.keus).forEach(k => t[k] = (t[k] || 0) + 1); await toon({ kop: SP.naam, titel: 'Brouwen', html: `<p class="gr">Kijk naar je stok. Welke twee stoffen komen het vaakst voor?</p><p>Die twee zijn het recept. Leg ze straks tegen elkaar.</p>${cijfers(Object.entries(t).map(([k, v]) => [v, k]))}` });
    while (!S.x.brouw) { const q = await camera({ titel: 'Leg het recept', aantal: 2, html: '<p>Twee stoffen naast elkaar.</p>', tips: { id: 'brouw', t: ['Het recept bestaat uit de twee stoffen die het vaakst om jullie stok zitten.', () => `Om jullie stok zitten: ${Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} keer`).join(', ')}. Leg de twee bovenste scherven naast elkaar. Zijn er stoffen die even vaak voorkomen? Kies dan samen.`], door: 'Wil de camera niet? Tik op "Camera werkt niet?" en typ de getallen onder de twee tekens, met een spatie ertussen.' }, beeld: (z, zeg) => { const c = paar(z), i = c ? c.map(a => SP.t.stof.indexOf(a)) : []; if (!c || i.includes(-1)) { zeg('Leg twee stoffen naast elkaar.'); return; } return i.map(j => SP.stof[j]); } }); if (SP.recept.every(r => q.includes(r))) { S.x.brouw = 'ja'; } else { S.x.pog++; if (S.x.pog === 1) { S.x.straf++; bewaar(); await lees('Het blijft stil', ['Geen schuim, geen kleur. Dat kost een ster. Je mag het nog één keer proberen.'], { groot: 0 }); } else S.x.brouw = 'nee'; } bewaar(); }
    if (S.x.brouw === 'ja') await toon({ kop: SP.naam, titel: 'Het schuimt', html: `<div class="schuim">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;width:${14 + (i * 13) % 34}px;height:${14 + (i * 13) % 34}px;animation-delay:${((i * 7) % 26) / 10}s"></i>`).join('')}</div>` }); this.slot();
  },
  score() { return deel(SP.plekken.filter(p => S.x.keus[p.id] === p.waar).length, 8, 70) + (S.x.brouw === 'ja' ? 20 : 0) + woorden10() - 5 * S.x.straf; },
  telling: ['Ware verhalen gevonden: tot 70 punten.', 'Het recept geslaagd: 20 punten.', 'Verborgen woorden: tot 10 punten.', 'Een strafpunt kost 5 punten.', 'Snel lopen levert niets op, en tips kosten niets.'],
  slot() {
    const n = this.sterren(), w = n >= (S.mak ? 5 : 6) && S.x.brouw === 'ja'; return eind(w ? 'Welkom bij het Gilde' : 'Nog geen lid', `${cijfers([[n, 'sterren van de 8'], [S.x.brouw === 'ja' ? 'Ja' : 'Nee', 'recept geslaagd']])}<p class="gr">${w ? 'Jullie weten nu meer dan de meeste mensen in deze stad. Zwijg erover.' : 'Het Gilde houdt jullie in de gaten. Dat is een compliment.'}</p><details><summary>Het drankje, voor thuis</summary>${SP.drank.map(t => `<p style="margin-bottom:8px">${esc(t)}</p>`).join('')}</details><ul class="lijst">${SP.plekken.map(p => `<li><div class="rij"><span><b>${esc(p.naam)}</b><small>Waar was ${'ABC'[p.volgorde.indexOf('W')]}, bij ${esc(p.waar)}. ${esc(p.uitleg)}</small></span><em>${S.x.keus[p.id] === p.waar ? '★' : ''}</em></div></li>`).join('')}</ul>`, () => ({ titel: SP.naam, tegels: S.fotos.map(f => { const p = SP.plekken.find(q => f.id.endsWith('/' + q.id)), d = S.dag.find(q => q.p === p.id); return { foto: f.id, kop: p.naam, tekst: d && d.tekst ? `Verzonnen door ons: ${d.tekst}` : p.verhalen[p.volgorde.indexOf('W')] }; }), slot: w ? `${n} sterren. Lid van het Stille Gilde.` : `${n} sterren. Kandidaat voor het Stille Gilde.` }));
  }
};

// ================= Meetstand: de looplijst op de telefoon
function meetstand() {
  S = null; SP = null; kleuren({ kleur: ['#111111', '#ffffff'] }); document.title = 'Looplijst Arnhem'; gpsAan(); let M; try { M = JSON.parse(localStorage.getItem('stad.meet')) || {}; } catch (e) { M = {}; } const bew = () => localStorage.setItem('stad.meet', JSON.stringify(M));
  const n = i => { const m = M[i] || {}; return Object.values(m.a || {}).filter(Boolean).length; };
  const verslag = () => INH.meet.map((t, i) => { const m = M[i]; if (!m) return ''; const a = t.v.map(([q], j) => m.a && m.a[j] ? `${i + 1}${'abcdefg'[j]} ${m.a[j]}` : '').filter(Boolean).join('; '); return `${i + 1}. ${t.n}${m.p ? ` [${m.p.map(x => x.toFixed(6)).slice(0, 2).join(', ')} ±${Math.round(m.p[2])} m]` : ''}\n   ${a}${m.o ? `\n   ${m.o}` : ''}`; }).filter(Boolean).join('\n');
  const lijst = () => { const a = scherm({ kop: 'Voor de maker', titel: 'Looplijst', html: `<p>Loop de plekken na, leg de exacte plaats vast en beantwoord de vragen. Alles blijft op deze telefoon tot jij het verslag kopieert.</p><ul class="lijst">${INH.meet.map((t, i) => `<li><button type="button" data-i="${i}"><span><b>${i + 1}. ${esc(t.n)}</b><small>${esc(t.s)}</small></span><em>${n(i)}/${t.v.length}${M[i] && M[i].p ? ' ●' : ''}</em></button></li>`).join('')}</ul><textarea readonly rows="1" hidden></textarea>`, knoppen: [['Kopieer mijn verslag', async b => { const t = verslag() || 'Nog niets ingevuld.', ta = a.querySelector('textarea'); try { await navigator.clipboard.writeText(t); b.textContent = 'Gekopieerd'; } catch (e) { ta.hidden = false; ta.rows = 12; ta.value = t; ta.select(); } }], ['Alles wissen', () => { M = {}; bew(); lijst(); }, 'w']] }); a.querySelectorAll('[data-i]').forEach(b => b.onclick = () => stop(+b.dataset.i)); };
  const stop = i => {
    const t = INH.meet[i], m = M[i] || (M[i] = { a: {} }); const a = scherm({ kop: `Stop ${i + 1}`, titel: t.n, terug: ['Lijst', lijst], html: `${t.w ? `<p>${esc(t.w)}</p>` : ''}<p class="kl" data-g></p>${t.v.map(([q, k], j) => k.includes(' / ') ? `<h3>${i + 1}${'abcdefg'[j]}. ${esc(q)}</h3><div class="keu" data-j="${j}">${[...k.split(' / '), 'twijfel'].map(o => `<button type="button" aria-pressed="${(m.a[j] || '') === o}">${esc(o)}</button>`).join('')}</div>` : `<label>${i + 1}${'abcdefg'[j]}. ${esc(q)}<input type="text" data-j="${j}" maxlength="120" value="${esc(m.a[j] || '')}"></label>`).join('')}<label>Opmerking<input type="text" data-o maxlength="200" value="${esc(m.o || '')}"></label>`, knoppen: [['Leg deze plaats vast', b => meet(b)], [i + 1 < INH.meet.length ? 'Volgende stop' : 'Klaar', () => i + 1 < INH.meet.length ? stop(i + 1) : lijst(), 'w']] });
    a.querySelectorAll('input[data-j]').forEach(q => q.oninput = () => { m.a[q.dataset.j] = q.value; bew(); }); a.querySelector('[data-o]').oninput = e => { m.o = e.target.value; bew(); }; a.querySelectorAll('.keu').forEach(d => d.querySelectorAll('button').forEach(b => b.onclick = () => { m.a[d.dataset.j] = b.textContent; bew(); d.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); }));
    const g = a.querySelector('[data-g]'), zeg = () => { g.textContent = m.p ? `Vastgelegd, op ${Math.round(m.p[2])} meter nauwkeurig. Dat is ${Math.round(afstand(m.p[0], m.p[1], t.lat, t.lon))} meter van mijn kaart.` : G.fout ? 'Ik krijg geen locatie. Zet locatie aan voor je browser.' : G.pos ? `Nu ${afstandTekst(totPlek(t))} van mijn kaart, op ${Math.round(G.pos.accuracy)} meter nauwkeurig.` : 'Ik zoek je locatie.'; }; zeg(); const tk = setInterval(zeg, 1500); bijVertrek(() => clearInterval(tk));
    async function meet(b) { b.disabled = true; const r = []; for (let k = 0; k < 8; k++) { b.textContent = `Blijf staan, nog ${8 - k}`; await slaap(1000); if (G.pos) r.push([G.pos.latitude, G.pos.longitude, G.pos.accuracy]); } b.disabled = false; b.textContent = 'Leg deze plaats vast'; if (!r.length) return; const w = r.map(q => 1 / Math.max(3, q[2]) ** 2), s = w.reduce((x, y) => x + y, 0); m.p = [0, 1].map(k => r.reduce((x, q, j) => x + q[k] * w[j], 0) / s).concat(Math.min(...r.map(q => q[2]))); bew(); zeg(); }
  };
  lijst();
}
