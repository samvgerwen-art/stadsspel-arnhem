// Scorebord voor meer teams, en de eenmalige code van de navulset. Alles blijft op de telefoon: scores gaan alleen van scherm naar scherm.
'use strict';
const SPELLEN = Object.keys(INH.spel), WEDSTRIJD = SPELLEN.filter(id => id !== 'wachtte');

// ---------- eenmalige code
let Codes = null;
const codesHaal = async () => Codes || (Codes = await (await fetch('codes.json')).json());
const SPEELDAG = 12 * 36e5; // valt een telefoon uit, dan mag dezelfde set op dezelfde dag nog een keer beginnen
const codeSchoon = c => String(c).toUpperCase().replace(/[^A-Z]/g, '');
async function codeAfdruk(id, c) { const E = new TextEncoder(), k = await crypto.subtle.importKey('raw', E.encode(c), 'PBKDF2', false, ['deriveBits']); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: E.encode('stadsspel:' + id), iterations: 300000 }, k, 48))].map(x => x.toString(16).padStart(2, '0')).join(''); }
const opLees = () => { try { return JSON.parse(localStorage.getItem('stad.op')) || {}; } catch (e) { return {}; } };
// Staat de site bij het register, dan beslist dat of een code nog open is. Het krijgt alleen de code, het spel en een willekeurig getal.
const eigenSleutel = () => { let s; try { s = JSON.parse(localStorage.getItem('stad.sleutel')); } catch (e) { } if (!s || !/^[0-9a-f]{32}$/.test(s.k) || Date.now() - s.t > HOUD) { s = { k: [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), t: Date.now() }; try { localStorage.setItem('stad.sleutel', JSON.stringify(s)); } catch (e) { } } return s.k; };
const REGFOUT = { onbekend: () => 'Deze code ken ik niet. Kijk nog eens goed naar elke letter.', gebruikt: () => 'Deze code is al gebruikt. Voor een nieuw spel is een nieuwe code nodig.', dicht: () => 'Deze code werkt niet meer. Vraag het na waar je hebt geboekt.', anderspel: u => `Deze code hoort bij ${(INH.spel[u.spel] || { naam: 'een ander spel' }).naam}.` };
async function codeRegister(id, c) { // null als hier geen register is, zoals op de testsite
  let r, u; try { r = await fetch('api/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c, spel: id, sleutel: eigenSleutel() }), signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); } catch (e) { return { fout: 'Je hebt nu even bereik nodig. Probeer het zo nog eens.' }; }
  try { u = await r.json(); } catch (e) { } if (!u || !u.register) return null;
  return u.ok ? { reg: true, proef: !!u.proef } : { fout: (REGFOUT[u.fout] || (() => 'Het register antwoordt nu niet. Probeer het zo nog eens.'))(u) };
}
async function codeKeur(id, c) { // {fout} of {afdruk, proef}
  c = codeSchoon(c); if (c.length !== 10) return { fout: 'De code heeft tien letters.' };
  const g = await codeRegister(id, c); if (g) return g;
  let L; try { L = await codesHaal(); } catch (e) { return { fout: 'Je hebt nu even bereik nodig. Probeer het zo nog eens.' }; }
  const a = await codeAfdruk(id, c); if (L.proef.includes(a)) return { afdruk: a, proef: true };
  let raak = false; for (let i = 0; i < L[id].length; i += 12) if (L[id].substr(i, 12) === a) raak = true;
  if (!raak) { for (const q of SPELLEN) if (q !== id) { const b = await codeAfdruk(q, c); for (let i = 0; i < L[q].length; i += 12) if (L[q].substr(i, 12) === b) return { fout: `Deze code hoort bij ${INH.spel[q].naam}.` }; } return { fout: 'Deze code ken ik niet. Kijk nog eens goed naar elke letter.' }; }
  const t = opLees()[a]; return t && Date.now() - t > SPEELDAG ? { fout: 'Deze navulset is al gespeeld. Voor een nieuw spel is een nieuwe navulset nodig.' } : { afdruk: a };
}
function codeOp(k) { if (k.proef || k.reg) return; const o = opLees(); if (!o[k.afdruk]) o[k.afdruk] = Date.now(); try { localStorage.setItem('stad.op', JSON.stringify(o)); } catch (e) { } }
async function codeVraag(id, wat = '') {
  let k = null;
  await vraag({ kop: SP.naam, titel: 'Typ jullie code', html: '<p>De code heeft tien letters. Hij staat in het bericht dat je na het betalen kreeg, of in het vak op de brief in de envelop. Hij werkt één keer.</p>', knop: 'Open het spel', extra: [['Ik heb geen code', () => geenCode(id), 'w']], keur: async u => { k = await codeKeur(id, u.code); return k.fout || ''; } }, [['code', 'De code', { gz: true, max: 14, wat: wat ? wat.slice(0, 5) + ' ' + wat.slice(5) : '' }]]);
  return k;
}
async function geenCode(id) { await toon({ kop: SP.naam, titel: 'Geen code?', html: '<p>Elke groep die betaalt, krijgt een eigen code. Kijk in het bericht dat je na het betalen kreeg, of in het vak op de brief.</p><p>Is het vak al zwart, dan speelde iemand anders met deze set. Vraag een nieuwe waar je hebt geboekt.</p>', knop: 'Terug' }); start(id); }
// de brief telt pas als het vak met de code zwart is. Maten in zijden van het teken: het vak staat er rechts naast.
const VAK = [1.42, .05, 2.33, 1.12];
const brief = o => camera({
  ...o, html: `<p><b>Maak eerst het hele vak met de code zwart</b>, met de stift uit de koffer. Zo is deze brief alleen van jullie.</p>${o.html}`, meet: { z: SP.t.brief, vak: VAK },
  tips: { id: 'brief', los: true, zwijg: true, t: ['Kleur het hele vak rechts naast het teken, ook de letters onder de qr-code. Er mag geen wit meer te zien zijn.', SCANTIP[0] + ' Het teken en het zwarte vak moeten allebei in beeld zijn.'], door: 'Is het vak zwart en ziet je telefoon het niet? Dan kunnen jullie gewoon door.', over: SP.t.brief },
  beeld: (z, zeg) => { const q = z.find(x => x.id === SP.t.brief); if (!q) { zeg(z.length ? (SP.zegelnaam[z[0].id] ? `Dat is ${naamZegel(z[0].id)}. Ik zoek de brief.` : 'Dit teken hoort niet bij deze koffer.') : 'Richt op het teken en het vak ernaast.'); return; } if (q.hand || q.zwart > .86) return q.id; zeg(q.zwart > .7 ? 'Bijna. Er schijnt nog wit doorheen.' : 'De code is nog te lezen. Maak het vak helemaal zwart.'); }
});

// ---------- koffer inpakken: wat gaat terug, wat mag mee naar huis
const inpakken = () => new Promise(ok => {
  const rij = t => `<li><label class="vink"><input type="checkbox"><span>${esc(t)}</span></label></li>`;
  scherm({ kop: SP.naam, titel: 'Koffer inpakken', html: `<p>De koffer gaat terug, voor de volgende groep. Vink af wat erin zit.</p><ul class="lijst">${SP.terug.map(rij).join('')}</ul><h2>Dit is van jullie</h2><p>${esc(SP.houden)}</p>`, knoppen: [['Klaar', () => ok()]] });
});

// ---------- scorebord: rijen van [spel, code, team, punten, milder]
const BORD = 'stad.bord', MAXTEAM = 40;
const bordLees = () => { try { const b = JSON.parse(localStorage.getItem(BORD)); if (b && Date.now() - b.t < HOUD) return b.r.filter(rijGoed); } catch (e) { } return []; };
const rijGoed = r => Array.isArray(r) && WEDSTRIJD.includes(SPELLEN[r[0]]) && /^[A-Z]{4}$/.test(r[1]) && typeof r[2] === 'string' && Number.isInteger(r[3]) && r[3] >= 0 && r[3] <= 100;
const sorteer = r => [...r].sort((a, b) => b[3] - a[3] || a[2].localeCompare(b[2], 'nl'));
const plaats = (r, i) => 1 + r.filter(q => q[3] > r[i][3]).length;
function bordBij(nieuw) { // zelfde spel en zelfde code is hetzelfde team
  const m = new Map(bordLees().map(r => [r[0] + r[1], r])); for (const r of nieuw) if (rijGoed(r)) m.set(r[0] + r[1], [r[0], r[1], r[2].replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 24) || 'Team', r[3], r[4] ? 1 : 0]);
  const r = sorteer([...m.values()]).slice(0, MAXTEAM); try { localStorage.setItem(BORD, JSON.stringify({ t: Date.now(), r })); } catch (e) { } return r;
}
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const merkje = t => (hash('halve maan' + t) >>> 0).toString(36);
const bordPak = r => { const t = b64(new TextEncoder().encode(r.map(q => `${q[0]}${q[4]}${q[1]}${String(q[3]).padStart(3, '0')}${q[2]}`).join('\n'))); return `${t}.${merkje(t)}`; };
function bordUit(s) { try { const [t, m] = s.split('.'); if (!t || merkje(t) !== m) return null; const u = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const r = new TextDecoder().decode(Uint8Array.from(u, c => c.charCodeAt(0))).split('\n').map(q => [+q[0], q.slice(2, 6), q.slice(9), +q.slice(6, 9), +q[1]]); return r.length && r.every(rijGoed) ? r : null; } catch (e) { return null; } }
const bordLink = r => `${location.origin}${location.pathname}#bord/${bordPak(r)}`;
const eigenRij = () => S && S.uit && S.punten !== undefined && WEDSTRIJD.includes(S.spel) ? [SPELLEN.indexOf(S.spel), S.code, S.team, S.punten, S.mak ? 1 : 0] : null;
const eigenSleutels = () => { const u = []; for (const id of WEDSTRIJD) { const s = S && S.spel === id ? S : laad(id); if (s && s.uit) u.push(SPELLEN.indexOf(id) + s.code); } return u; };
function bordHtml(r, eigen) {
  const meer = new Set(r.map(q => q[0])).size > 1;
  return `<ol class="stand">${r.map((q, i) => `<li class="${eigen.includes(q[0] + q[1]) ? 'wij' : ''}"><i>${plaats(r, i)}</i><span><b>${esc(q[2])}</b>${meer || q[4] ? `<small>${[meer ? esc(INH.spel[SPELLEN[q[0]]].naam) : '', q[4] ? 'mildere regels' : ''].filter(Boolean).join(', ')}</small>` : ''}</span><em>${q[3]}</em></li>`).join('')}</ol>${meer ? '<p class="kl">Hier staan verschillende spellen door elkaar. Eerlijk vergelijken kan alleen als alle teams hetzelfde spel spelen.</p>' : ''}`;
}
function bord(melding = '') {
  const uitSpel = !!(S && S.uit), r = uitSpel && eigenRij() ? bordBij([eigenRij()]) : bordLees(), eigen = eigenSleutels(), link = r.length ? bordLink(r) : '', qr = link ? QR.svg(link) : '';
  if (!uitSpel) { S = SP = null; document.title = 'Scorebord'; kleuren({ kleur: ['#111111', '#ffffff', '#111111', '#ffd400', '#ffd400'] }); }
  const spel = !uitSpel && WEDSTRIJD.map(id => [id, laad(id)]).filter(x => x[1]).sort((a, b) => b[1].laatst - a[1].laatst)[0];
  scherm({
    kop: uitSpel ? SP.naam : 'Arnhem', titel: 'Scorebord', terug: uitSpel ? ['Uitslag', () => SP.regels.slot()] : null,
    html: `${melding ? `<p class="gr">${esc(melding)}</p>` : ''}${r.length ? bordHtml(r, eigen) : '<p>Er staan nog geen teams op dit bord. Speel een spel uit, of scan de code van een ander team.</p>'}${qr ? `<h2>Zo komen de teams bij elkaar</h2><div class="qrv">${qr}</div><p>Laat een ander team deze code scannen met de gewone camera van de telefoon. Dan staat dit hele bord ook bij hen. Scan daarna hun code.</p><p class="kl">Met veel teams: laat één telefoon alle codes scannen. Daarna scant iedereen die ene telefoon.</p>` : ''}<p class="kl">Alleen de teamnaam en de punten gaan mee, van telefoon naar telefoon. Er staat niets op internet. Na zeven dagen is het bord weg.</p>`,
    knoppen: [
      ...(link ? [['Bord delen', async b => { const q = sorteer(r).map((x, i) => `${plaats(r, i)}. ${x[2]}: ${x[3]}`).join('\n'); try { if (navigator.share) await navigator.share({ title: 'Scorebord', text: q, url: link }); else { await navigator.clipboard.writeText(q + '\n' + link); b.textContent = 'Gekopieerd'; } } catch (e) { } }]] : []),
      ...(uitSpel && r.length > 1 ? [['Zet op ons aandenken', () => SP.regels.aandenken()]] : []), ...(spel ? [[`Naar ${INH.spel[spel[0]].naam}`, () => { location.hash = spel[0]; }]] : []),
    ],
    onder: [
      ...(r.length ? [['Bord leegmaken', async () => { const s = S, sp = SP; if (await kies({ kop: 'Scorebord', titel: 'Bord leegmaken?', html: '<p>De scores van de andere teams verdwijnen van deze telefoon.</p>' }, ['Nee, laat staan', 'Ja, maak leeg']) === 1) localStorage.removeItem(BORD); S = s; SP = sp; bord(); }]] : []), ...(uitSpel ? [] : [['Naar het begin', () => { location.hash = ''; }]])
    ]
  });
  const bij = e => { if (e.key === BORD) bord('Er kwam een score bij.'); }; window.addEventListener('storage', bij); bijVertrek(() => window.removeEventListener('storage', bij));
}
function bordRoute(s) { // iemand scande een code of tikte op een gedeelde link
  const r = s ? bordUit(s) : null, voor = bordLees().length; let t = ''; if (r) { const na = bordBij(r).length; t = na > voor ? (na - voor === 1 ? 'Er kwam één team bij.' : `Er kwamen ${na - voor} teams bij.`) : 'Dit bord was al compleet.'; } else if (s) t = 'Deze code is beschadigd. Scan hem nog eens.';
  if (s) history.replaceState(null, '', '#bord'); bord(t);
}
function bordTeken(g, { W, M, y, ink, li, ho, te, regels }) { // de stand op de poster
  const eigen = eigenRij(); if (!eigen) return y; const r = bordBij([eigen]); if (r.length < 2) return y;
  const n = Math.min(r.length, 10), kol = n > 5 ? 2 : 1, rij = Math.ceil(n / kol), H = 150 + rij * 82, b = (W - 2 * M - 80 - (kol - 1) * 80) / kol, lijst = r.slice(0, n), k = eigen[0] + eigen[1], ik = r.findIndex(q => q[0] + q[1] === k); if (ik >= n) lijst[n - 1] = r[ik];
  g.fillStyle = ink; g.fillRect(M, y, W - 2 * M, H); g.fillStyle = te; g.fillRect(M, y, 16, H); g.fillStyle = li; g.font = 'italic 400 72px "IM Fell Double Pica"'; g.fillText(`De stand, ${r.length} teams`, M + 56, y + 84);
  lijst.forEach((q, i) => { const x = M + 56 + Math.floor(i / rij) * (b + 80), yy = y + 172 + i % rij * 82, wij = q[0] + q[1] === k; if (wij) { g.fillStyle = te; g.fillRect(x - 18, yy - 58, b, 76); } g.fillStyle = wij ? ink : li; g.font = '800 50px "Alegreya Sans"'; g.fillText(`${plaats(r, r.indexOf(q))}.`, x, yy); g.textAlign = 'right'; g.fillText(String(q[3]), x + b - 40, yy); g.textAlign = 'left'; g.font = '400 58px "IM Fell Double Pica"'; g.fillText(regels(q[2], b - 260)[0], x + 84, yy); });
  return y + H + 56;
}
