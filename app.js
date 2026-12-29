// Stadsspel Arnhem: de gedeelde motor.
// Alles blijft op deze telefoon. Alleen de code van de navulset gaat naar het register (bord.js). Geen teller, geen account.
'use strict';
const $ = s => document.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const schoon = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const slaap = ms => new Promise(r => setTimeout(r, ms));
function pakUit(u) { // leest het gewone deflate-formaat, zonder hulp van de browser (oude telefoons)
  let p = 0, bb = 0, bn = 0, n = 0, uit = new Uint8Array(u.length * 4);
  const bits = k => { while (bn < k) { bb |= u[p++] << bn; bn += 8; } const r = bb & ((1 << k) - 1); bb >>>= k; bn -= k; return r; };
  const boom = l => { const t = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(l.length); for (const x of l) t[x]++; t[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + t[i - 1]; l.forEach((x, i) => { if (x) s[o[x]++] = i; }); return { t, s }; };
  const lees = b => { let c = 0, f = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const k = b.t[l]; if (c - k < f) return b.s[i + c - f]; i += k; f = (f + k) << 1; c <<= 1; } throw new Error('inhoud'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], VO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  const zet = b => { if (n === uit.length) { const q = new Uint8Array(n * 2); q.set(uit); uit = q; } uit[n++] = b; };
  for (let eind = 0; !eind;) {
    eind = bits(1); const soort = bits(2);
    if (!soort) { bb = bn = 0; const l = u[p] | u[p + 1] << 8; p += 4; for (let i = 0; i < l; i++) zet(u[p++]); continue; }
    let L, D;
    if (soort === 1) { L = boom(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = boom(new Array(30).fill(5)); }
    else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, c = new Array(19).fill(0); for (let i = 0; i < hc; i++) c[VO[i]] = bits(3); const b = boom(c), l = []; while (l.length < hl + hd) { const x = lees(b); if (x < 16) l.push(x); else { const [w, k] = x === 16 ? [l[l.length - 1], 3 + bits(2)] : x === 17 ? [0, 3 + bits(3)] : [0, 11 + bits(7)]; for (let i = 0; i < k; i++) l.push(w); } } L = boom(l.slice(0, hl)); D = boom(l.slice(hl)); }
    for (; ;) { const x = lees(L); if (x < 256) zet(x); else if (x === 256) break; else { const l = LB[x - 257] + bits(LE[x - 257]), k = lees(D), d = DB[k] + bits(k < 4 ? 0 : (k >> 1) - 1); for (let i = 0; i < l; i++) zet(uit[n - d]); } }
  }
  return uit.subarray(0, n);
}
const INH = (() => { // de inhoud is ingepakt en versluierd, zodat je hem niet per ongeluk leest
  let h = 2166136261; for (const c of 'halve waarheid') h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const b = atob(window.INHOUD), u = new Uint8Array(b.length); window.INHOUD = '';
  for (let i = 0; i < b.length; i++) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; u[i] = b.charCodeAt(i) ^ (h >>> 24); }
  return JSON.parse(new TextDecoder().decode(pakUit(u)));
})();
const BOEK = Oog.maakBoek(INH.zegels), CODES = INH.codes;

// ---------- willekeur die op elke telefoon hetzelfde uitvalt
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(zaad) { let a = hash(zaad); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function schud(lijst, zaad) { const r = rng(zaad), a = [...lijst]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- opslag: stand in localStorage, foto's in IndexedDB
const DAG = 864e5, HOUD = 7 * DAG;
const db = new Promise((ok, nee) => { const q = indexedDB.open('stadsspel', 1); q.onupgradeneeded = () => q.result.createObjectStore('foto'); q.onsuccess = () => ok(q.result); q.onerror = () => nee(q.error); });
db.catch(() => { });
const dbDoe = async (modus, f) => { const d = await db; return new Promise((ok, nee) => { const t = d.transaction('foto', modus), r = f(t.objectStore('foto')); t.oncomplete = () => ok(r && r.result); t.onerror = () => nee(t.error); }); };
// foto's als kale bytes: Safari weigert in een privévenster hele bestanden. Lukt opslaan niet, dan onthoudt de pagina ze zolang hij open is.
const Los = new Map(), bytes = b => b.arrayBuffer ? b.arrayBuffer() : new Promise((ok, nee) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = nee; r.readAsArrayBuffer(b); });
async function fotoBewaar(id, blob) { try { const b = await bytes(blob); await dbDoe('readwrite', s => s.put(b, id)); } catch (e) { Los.set(id, blob); } }
async function fotoHaal(id) { if (Los.has(id)) return Los.get(id); const r = await dbDoe('readonly', s => s.get(id)); return r instanceof ArrayBuffer ? new Blob([r], { type: 'image/jpeg' }) : r; }
async function beeldVan(b) { // foto als tekenbaar beeld, rechtop, ook op oudere iPhones
  try { return await createImageBitmap(b, { imageOrientation: 'from-image' }); } catch (e) { }
  const u = URL.createObjectURL(b), i = new Image(); i.src = u; try { await i.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); } return i;
}
// merkteken van het spel, loopt mee met hoe ver jullie zijn (0 tot 1): de maan krimpt, de ramen gaan aan, de ring vult zich
function merk(id, f = 0) {
  const [gr, li, ho, te, ex] = INH.spel[id].kleur, svg = t => `<svg class="merk" viewBox="-50 -50 100 100" aria-hidden="true">${t}</svg>`;
  if (id === 'leugenaar') { const k = Math.max(.06, 1 - f), r = (Math.abs(1 - 2 * k) * 48).toFixed(1); return svg(`<circle r="48" fill="${ho}"/><path fill="${ex}" d="M0 -48A48 48 0 0 0 0 48A${r} 48 0 0 ${k > .5 ? 0 : 1} 0 -48Z"/>${k > .995 ? `<circle r="48" fill="${ex}"/>` : ''}`); }
  if (id === 'naamdieven') return svg(`<circle r="50" fill="${te}"/><g transform="translate(0 4) scale(.8)"><path fill="${gr}" d="M-32 14C-34 -30 -18 -40 0 -40S34 -30 32 14Z"/><path fill="${li}" d="M-32.400 2H32.400V13H-32.400Z"/><path fill="${gr}" d="M-50 12C-44 24 -20 28 0 28S44 24 50 12C46 16 34 17 32 15H-32C-34 17 -46 16 -50 12Z"/></g>`);
  if (id === 'woordenboek') return svg(`<path fill="none" stroke="${te}" stroke-width="10" d="M-20 -4V-22A20 20 0 0 1 20 -22V-4"/><rect fill="${te}" x="-34" y="-6" width="68" height="52" rx="7"/><path fill="${gr}" d="M0 7A9 9 0 0 1 5 23.500L8 37H-8L-5 23.500A9 9 0 0 1 0 7Z"/>`);
  if (id === 'wachtte') return svg(`<rect fill="${gr}" stroke="${ho}" stroke-width="3" x="-34" y="-48" width="68" height="96"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${i % 2 ? 3 : -26}" y="${-42 + (i >> 1) * 30}" width="23" height="24" fill="${5 - i < Math.round(f * 6) ? te : ho}"/>`).join('')}`);
  return svg([0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${(38 * Math.sin(i * Math.PI / 4)).toFixed(1)}" cy="${(-38 * Math.cos(i * Math.PI / 4)).toFixed(1)}" r="10" stroke="${te}" stroke-width="3.500" fill="${i < Math.round(f * 8) ? te : 'none'}"/>`).join(''));
}
const verte = () => { try { return SP.plekken.filter(p => S.plek[p.id] && S.plek[p.id].klaar).length / SP.plekken.length; } catch (e) { return 0; } };
function zwartWit(im, b, h, sx, sy, sw, sh) { // twee kleuren van het spel in plaats van grijs. Safari kent het filter op een tekenvel niet: dan per beeldpunt
  const c = document.createElement('canvas'); c.width = Math.round(b); c.height = Math.round(h); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, h2 = k => [1, 3, 5].map(i => parseInt(k.substr(i, 2), 16)), a = h2(SP.kleur[0]), z = S.spel === 'wachtte' ? [255, 255, 255] : h2(SP.kleur[1]), T = [0, 1, 2].map(k => Uint8ClampedArray.from({ length: 256 }, (_, i) => { const t = Math.max(0, Math.min(1, ((i - 127.5) * 1.12 + 127.5) / 255)); return a[k] * .8 + (z[k] - a[k] * .8) * t; }));
  for (let i = 0; i < p.length; i += 4) { const l = Math.round(p[i] * .2126 + p[i + 1] * .7152 + p[i + 2] * .0722); p[i] = T[0][l]; p[i + 1] = T[1][l]; p[i + 2] = T[2][l]; } g.putImageData(d, 0, 0); return c;
}
let S = null, SP = null; // stand en spel
const sleutel = id => 'stad.' + id;
function bewaar() { S.laatst = Date.now(); try { localStorage.setItem(sleutel(S.spel), JSON.stringify(S)); } catch (e) { } }
function laad(id) { try { const s = JSON.parse(localStorage.getItem(sleutel(id))); if (s && Date.now() - s.laatst < HOUD) return s; } catch (e) { } return null; }
async function wisSpel(id) { localStorage.removeItem(sleutel(id)); try { await dbDoe('readwrite', s => s.delete(IDBKeyRange.bound(id + '/', id + '/\uffff'))); } catch (e) { } }
async function wisAlles() { for (const id in INH.spel) await wisSpel(id); localStorage.removeItem('stad.meet'); localStorage.removeItem('stad.fout'); localStorage.removeItem('stad.bord'); try { await dbDoe('readwrite', s => s.clear()); } catch (e) { } }
function ruimOud() { try { const b = JSON.parse(localStorage.getItem('stad.bord')); if (b && Date.now() - b.t >= HOUD) localStorage.removeItem('stad.bord'); } catch (e) { } for (const id in INH.spel) { try { const s = JSON.parse(localStorage.getItem(sleutel(id))); if (s && Date.now() - s.laatst >= HOUD) wisSpel(id); } catch (e) { } } }

// ---------- storingen: alleen soort fout en regelnummer, nooit de tekst zelf (daar kan invoer in staan)
function noteer(soort, bron, regel) { try { const l = JSON.parse(localStorage.getItem('stad.fout')) || []; l.push(`${String(soort).replace(/[^A-Za-z]/g, '').slice(0, 30) || 'Error'} ${String(bron || '').split('/').pop().replace(/[^a-z.]/gi, '').slice(0, 20)}:${+regel || 0}`); localStorage.setItem('stad.fout', JSON.stringify(l.slice(-8))); } catch (e) { } }
window.addEventListener('error', e => noteer(e.error && e.error.name, e.filename, e.lineno));
window.addEventListener('unhandledrejection', e => { const m = String(e.reason && e.reason.stack || '').match(/([a-z]+\.js):(\d+)/); noteer(e.reason && e.reason.name, m && m[1], m && m[2]); });

// ---------- tips op tijd: eerst zelf zoeken, na drie minuten een tip, na zes minuten de tweede en een uitweg
const TIPTIJD = 180; // seconden per tip
const klokStart = id => { S.klok = S.klok || {}; if (!S.klok[id]) { S.klok[id] = Date.now(); bewaar(); } };
const klokWeg = id => { if (S && S.klok) delete S.klok[id]; };
const tipN = id => S.klok && S.klok[id] ? Math.max(0, Math.min(2, Math.floor((Date.now() - S.klok[id]) / 1000 / TIPTIJD))) : 0;
const tipOver = id => { const r = Math.max(0, Math.ceil(((tipN(id) + 1) * TIPTIJD * 1000 - (Date.now() - S.klok[id])) / 1000)); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };
const metOver = (T, ok) => T && T.over !== undefined ? { ...T, doe: () => ok(T.over) } : T;
function tipVak(inh, T) { // T: {id, t:[tip 1, tip 2], door, knop, doe, stil}
  klokStart(T.id); const v = el('<section class="tips"><div class="tl" aria-live="polite"></div><p class="kl tk"></p></section>'), l = v.firstElementChild, k = v.lastElementChild, cam = inh.querySelector('.cam');
  if (cam) inh.insertBefore(v, cam); else inh.append(v); let n = -1;
  const tik = () => {
    const m = tipN(T.id);
    if (m !== n) {
      const nieuw = n >= 0; n = m; l.innerHTML = T.t.slice(0, m).map((t, i) => { const [a, b, c] = cam && i < m - 1 ? ['details', 'summary', 'details'] : ['div', 'h3', 'div']; return `<${a} class="tip"><${b}>Tip ${i + 1}</${b}>${esc(typeof t === 'function' ? t() : t).split('\n').map(r => `<p>${r}</p>`).join('')}</${c}>`; }).join('') + (m === 2 && T.door ? `<p class="door">${esc(typeof T.door === 'function' ? T.door() : T.door)}</p>` : '');
      if (m === 2 && T.doe) { const b = el(`<button type="button" class="k w">${esc(T.knop || 'Ga door')}</button>`); b.onclick = () => T.doe(); l.append(b); }
      l.hidden = !m; k.hidden = m === 2; S.gezien = S.gezien || {}; if (S.gezien[T.id] !== m) { S.gezien[T.id] = m; bewaar(); } if (nieuw) { tril(); if (l.getBoundingClientRect().top > innerHeight * .8 || l.getBoundingClientRect().bottom < 60) l.scrollIntoView({ block: 'center' }); }
    }
    if (T.zwijg) k.hidden = true; else if (m < 2) k.textContent = T.stil ? (m ? 'Er komt straks nog een tip.' : 'Neem de tijd. Duurt het lang, dan komt er vanzelf een tip.') : m ? `Nog een tip over ${tipOver(T.id)}.` : `Probeer het eerst zelf. Tip over ${tipOver(T.id)}.`;
  };
  if (S.proef) { const b = el('<button type="button" class="k w">Proefstand: toon de volgende tip nu</button>'); b.onclick = () => { S.klok[T.id] -= TIPTIJD * 1000; bewaar(); tik(); if (tipN(T.id) === 2) b.remove(); }; if (tipN(T.id) < 2) v.append(b); }
  tik(); const t = setInterval(tik, 500); bijVertrek(() => clearInterval(t));
}

// ---------- schermen
let opruim = [];
const bijVertrek = f => opruim.push(f);
function leeg() { for (const f of opruim.splice(0)) try { f(); } catch (e) { } }
function scherm({ kop = '', titel = '', html = '', knoppen = [], donker = false, terug = null, klas = '', tips = null, onder = [] }) { // onder: knoppen die onderaan de tekst staan en niet blijven plakken
  leeg(); document.body.className = donker ? 'donker' : '';
  const a = $('#app'); a.replaceChildren();
  if (S && S.proef) a.append(el('<div class="proef">Proefstand. De plaatsbepaling is uit.</div>'));
  const k = el(`<div class="kop"><span>${SP && kop ? merk(SP.id, S ? verte() : 0) : ''}${esc(kop)}</span></div>`);
  if (terug) { const b = el(`<button type="button">${esc(terug[0])}</button>`); b.onclick = terug[1]; k.append(b); }
  a.append(k);
  const inh = el(`<div class="inh ${klas}">${titel ? `<h1 tabindex="-1">${esc(titel)}</h1>` : ''}${html}</div>`); a.append(inh); if (tips && tips.t && S) tipVak(inh, tips);
  if (onder.length) { const o = el('<div class="onder"></div>'); for (const [t, f] of onder) { const b = el(`<button type="button" class="k w">${esc(t)}</button>`); b.onclick = () => f(b); o.append(b); } inh.append(o); }
  const v = el('<div class="voet"></div>');
  for (const [t, f, w] of knoppen) { const b = el(`<button type="button" class="k ${w || ''}">${esc(t)}</button>`); b.onclick = () => f(b); v.append(b); }
  if (knoppen.length) a.append(v);
  window.scrollTo(0, 0); const h = a.querySelector('h1'); if (h) h.focus({ preventScroll: true });
  return a;
}
const naarKaart = () => ['Kaart', () => kaart()];
const toon = o => new Promise(ok => scherm({ terug: S && S.gestart ? naarKaart() : null, ...o, tips: metOver(o.tips, ok), knoppen: [...(o.extra || []), [o.knop || 'Verder', () => ok(true)]] }));
const kies = (o, opties) => new Promise(ok => {
  const a = scherm({ terug: S && S.gestart ? naarKaart() : null, ...o, html: (o.html || '') + '<div class="keu"></div>' }), d = a.querySelector('.keu');
  opties.forEach((t, i) => { const b = el(`<button type="button">${esc(t)}</button>`); b.onclick = () => ok(i); d.append(b); });
});
function vraag(o, velden) { // velden: [naam, label, {type, keur, wat, hulp}]
  return new Promise(ok => {
    const a = scherm({
      terug: S && S.gestart ? naarKaart() : null, ...o, tips: metOver(o.tips, ok),
      html: (o.html || '') + velden.map(([n, l, v = {}]) => `<label>${esc(l)}<input name="${n}" type="text" inputmode="${v.type === 'getal' ? 'numeric' : 'text'}" class="${v.gz ? 'gz' : ''}" maxlength="${v.max || 60}" autocomplete="off" autocapitalize="${v.gz ? 'characters' : 'sentences'}" spellcheck="false" value="${esc(v.wat || '')}"></label>${v.hulp ? `<p class="kl">${esc(v.hulp)}</p>` : ''}`).join('') + '<div class="fout" hidden role="alert"></div>',
      knoppen: [...(o.extra || []), [o.knop || 'Verder', async () => {
        const u = {}; for (const [n] of velden) u[n] = a.querySelector(`[name="${n}"]`).value.trim();
        const m = o.keur ? await o.keur(u) : ''; const f = a.querySelector('.fout');
        if (m) { f.textContent = m; f.hidden = false; f.scrollIntoView({ block: 'nearest' }); } else ok(u);
      }]]
    });
    a.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); a.querySelector('.voet .k:last-child').click(); } }));
  });
}
function vasthouden(o, tekst, geheim) { // tonen zolang je drukt
  return new Promise(ok => {
    let gezien = false;
    const a = scherm({ terug: naarKaart(), ...o, html: (o.html || '') + `<button type="button" class="vasthou"><span class="gr">${esc(tekst)}</span></button>`, knoppen: [[o.knop || 'Onthouden', () => gezien ? ok() : (a.querySelector('.vasthou span').textContent = 'Eerst kijken: houd je vinger hier.')]] });
    const b = a.querySelector('.vasthou'), s = b.firstElementChild;
    const aan = e => { if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); gezien = true; s.innerHTML = geheim; }, uit = () => { s.textContent = tekst; };
    b.addEventListener('pointerdown', aan); b.addEventListener('keydown', aan); ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur'].forEach(t => b.addEventListener(t, uit)); b.addEventListener('contextmenu', e => e.preventDefault());
  });
}
function aftellen(o, sec, vrij = 0) { // knop komt vrij na `vrij` seconden
  return new Promise(ok => {
    const eind = Date.now() + sec * 1000, begin = Date.now(); let af = false;
    const a = scherm({ terug: naarKaart(), ...o, html: `${o.html || ''}<div class="tel" role="timer">${sec}</div>${o.onder || ''}`, knoppen: [[o.knop || 'Verder', () => ok()]] });
    const t = a.querySelector('.tel'), b = a.querySelector('.voet .k:last-child'); b.disabled = vrij > 0;
    const tik = setInterval(() => {
      const r = Math.max(0, Math.ceil((eind - Date.now()) / 1000)); t.textContent = r > 90 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : r;
      if (Date.now() - begin >= vrij * 1000 || (S && S.proef)) b.disabled = false;
      if (!r && !af) { af = true; b.disabled = false; tril(); if (o.vanzelf) ok(); }
    }, 200); blijfWakker(); bijVertrek(() => { clearInterval(tik); magSlapen(); });
  });
}
function speur(o, vrij = 10) { // zelf rondkijken, zonder aftelklok. De knop komt vrij na een paar tellen
  return new Promise(ok => { const a = scherm({ terug: naarKaart(), ...o, knoppen: [[o.knop || 'Verder', () => ok()]] }), b = a.querySelector('.voet .k:last-child'), begin = Date.now(); b.disabled = true; const t = setInterval(() => { if (Date.now() - begin >= vrij * 1000 || S.proef) { b.disabled = false; clearInterval(t); } }, 200); bijVertrek(() => clearInterval(t)); });
}
const tril = () => { try { navigator.vibrate && navigator.vibrate([90, 60, 90]); } catch (e) { } };

// ---------- plaatsbepaling
const G = { pos: null, fout: null, id: null, tijd: 0 };
const afstand = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371000; };
function gpsAan() {
  G.wil = true;
  if (G.id !== null || !navigator.geolocation) { if (!navigator.geolocation) G.fout = 'geen'; return; }
  G.id = navigator.geolocation.watchPosition(p => { G.pos = p.coords; G.tijd = Date.now(); G.fout = null; }, e => { G.fout = e.code === 1 ? 'geweigerd' : 'zwak'; if (e.code === 1) { navigator.geolocation.clearWatch(G.id); G.id = null; } }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 25000 });
}
function gpsUit() { G.wil = false; if (G.id !== null) { navigator.geolocation.clearWatch(G.id); G.id = null; } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { const w = G.wil; gpsUit(); G.wil = w; } else if (G.wil) gpsAan(); });
let gpsVraag = 0;
function gpsVers() { // sommige telefoons melden niets als je stilstaat: dan vragen we het zelf
  if (!navigator.geolocation || G.fout === 'geweigerd' || Date.now() - G.tijd < 12000 || Date.now() - gpsVraag < 12000) return; gpsVraag = Date.now();
  navigator.geolocation.getCurrentPosition(p => { G.pos = p.coords; G.tijd = Date.now(); G.fout = null; }, () => { }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
const versePlek = () => new Promise(ok => { const k = setTimeout(ok, 9000), klaar = () => { clearTimeout(k); ok(); }; if (!navigator.geolocation) return klaar(); navigator.geolocation.getCurrentPosition(p => { G.pos = p.coords; G.tijd = Date.now(); G.fout = null; klaar(); }, klaar, { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }); });
const totPlek = p => G.pos && Date.now() - G.tijd < 90000 ? afstand(G.pos.latitude, G.pos.longitude, p.lat, p.lon) : null;
const isEr = p => { if (S && S.proef) return true; const d = totPlek(p); return d !== null && G.pos.accuracy < 120 && d <= p.straal + Math.min(30, G.pos.accuracy); };
const afstandTekst = d => d === null ? '' : d < 1000 ? `${Math.max(5, Math.round(d / 5) * 5)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
function gpsSlot(p, o = {}) { // het slot gaat open op de plek, of met de noodcode uit de koffer
  return new Promise(ok => {
    cameraUit(); gpsAan(); const begin = Date.now(); let pog = 0, klaar = false;
    const open = hoe => { if (klaar) return; klaar = true; gpsUit(); if (hoe === 'gps') tril(); ok(hoe); };
    const a = scherm({
      kop: SP.naam, titel: p.naam, terug: naarKaart(),
      html: `<p class="kl">${esc(p.adres || '')}</p><div class="gps"><svg viewBox="-60 -60 120 120" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="56" stroke-width="1"/><circle r="40" stroke-width=".7"/><circle r="24" stroke-width=".7"/></g><path d="M0-13L3.4-3.4 13 0 3.4 3.4 0 13-3.4 3.4-13 0-3.4-3.4z" fill="currentColor"/><circle class="ik" r="5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><div class="af">…</div><p class="kl zeg">Ik zoek jullie. Dat duurt soms een halve minuut.</p></div>${o.html || ''}<div class="nood"></div>`,
      knoppen: S.proef ? [['Doe alsof we er zijn', () => open('proef')]] : [['Controleer opnieuw', () => { pog++; if (G.fout) { G.fout = null; gpsAan(); } tik(); }, 'w']]
    });
    const nood = a.querySelector('.nood');
    const toonNood = () => {
      if (nood.firstChild) return;
      const n = el(`<details><summary>Lukt het niet? Gebruik de noodkaart</summary><p>Vouw de noodkaart uit de koffer open en zoek deze plek op. ${esc(SP.noodstraf || 'Het kost jullie niets.')}</p><label>Noodcode<input type="text" inputmode="numeric" maxlength="3" autocomplete="off"></label><div class="fout" hidden role="alert">Die code hoort niet bij deze plek.</div><button type="button" class="k w" style="margin-top:9px">Open met noodcode</button></details>`);
      n.querySelector('button').onclick = () => { if (n.querySelector('input').value.trim() === p.nood) { S.nood = (S.nood || 0) + 1; bewaar(); open('nood'); } else n.querySelector('.fout').hidden = false; };
      nood.append(n);
    };
    function tik() {
      if (klaar) return; gpsVers(); const zeg = a.querySelector('.zeg'), af = a.querySelector('.af'), ik = a.querySelector('.ik');
      if (S.proef) { af.textContent = '–'; zeg.textContent = 'In de proefstand hoef je er niet te zijn.'; return; }
      if (pog >= 3 || Date.now() - begin > 180000 || G.fout === 'geweigerd' || G.fout === 'geen') toonNood();
      if (G.fout === 'geweigerd') { af.textContent = '?'; zeg.textContent = 'Deze pagina mag je locatie niet zien. Zet locatie aan voor je browser, in de instellingen van je telefoon, en tik op Controleer opnieuw.'; return; }
      if (G.fout === 'geen') { af.textContent = '?'; zeg.textContent = 'Deze telefoon geeft geen locatie door.'; return; }
      const d = totPlek(p); if (d === null) { if (G.fout === 'zwak') zeg.textContent = 'Zwak signaal. Ga even in het open stuk staan, weg van hoge muren.'; return; }
      if (isEr(p)) { af.textContent = 'Jullie zijn er'; zeg.textContent = ''; setTimeout(() => open('gps'), 700); clearInterval(t); return; }
      af.textContent = afstandTekst(d); zeg.textContent = G.pos.accuracy > 60 ? `Nog niet nauwkeurig: het kan ${Math.round(G.pos.accuracy)} meter schelen.` : 'Nog even lopen. Het slot opent vanzelf als jullie er zijn.';
      const hk = Math.atan2((G.pos.longitude - p.lon) * Math.cos(p.lat * Math.PI / 180), G.pos.latitude - p.lat), r = Math.min(54, 14 + d / 8);
      ik.setAttribute('cx', (Math.sin(hk) * r).toFixed(1)); ik.setAttribute('cy', (-Math.cos(hk) * r).toFixed(1));
    }
    const t = setInterval(tik, 1000); bijVertrek(() => { clearInterval(t); klaar = true; }); tik();
  });
}

// ---------- scherm wakker houden bij camera en klok
let wakker = null;
async function blijfWakker() { try { if (navigator.wakeLock && !wakker) { wakker = await navigator.wakeLock.request('screen'); wakker.onrelease = () => { wakker = null; }; } } catch (e) { } }
function magSlapen() { if (wakker) { const w = wakker; wakker = null; w.release().catch(() => { }); } }

// ---------- camera en zegels
// de herkenning draait in een eigen werkdraad; lukt dat niet, dan gewoon hier
const Kijker = { w: null, stuk: false, nr: 0, wacht: null, buf: null, ms: 0, n: 0 };
function kijkNaar(d, w, h, st) {
  const t = performance.now(), klok = z => { Kijker.ms += performance.now() - t; Kijker.n++; return z; };
  if (!Kijker.w && !Kijker.stuk) try { const q = new Worker('kijker.js'); q.onmessage = e => { const a = Kijker.wacht; if (a && e.data.nr === Kijker.nr) { Kijker.wacht = null; a.ok(e.data.z); } }; q.onerror = () => { Kijker.stuk = true; Kijker.w = null; const a = Kijker.wacht; Kijker.wacht = null; if (a) a.ok([]); }; q.postMessage({ zegels: INH.zegels }); Kijker.w = q; } catch (e) { Kijker.stuk = true; }
  if (Kijker.stuk) return Promise.resolve(klok(Oog.zoek(Oog.grijs(d, w * h), w, h, BOEK, st)));
  return new Promise(ok => { Kijker.wacht = { ok }; Kijker.w.postMessage({ nr: ++Kijker.nr, buf: d.buffer, w, h, st }, [d.buffer]); setTimeout(() => ok(null), 4000); }).then(klok);
}
let stroom = null;
let uitTik = 0;
async function cameraAan() {
  clearTimeout(uitTik);
  if (stroom && stroom.getTracks().every(t => t.readyState === 'live')) return stroom;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('geen camera');
  stroom = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 }, frameRate: { ideal: 24, max: 30 } } });
  try { const t = stroom.getVideoTracks()[0], k = t.getCapabilities ? t.getCapabilities() : {}; if (k.focusMode && k.focusMode.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { }); } catch (e) { }
  return stroom;
}
const cameraUit = () => { clearTimeout(uitTik); if (stroom) { stroom.getTracks().forEach(t => t.stop()); stroom = null; } };
document.addEventListener('visibilitychange', () => { if (document.hidden) cameraUit(); });
const naamZegel = i => (SP && SP.zegelnaam && SP.zegelnaam[i]) || 'dit teken';
/* camera(): toont het beeld en roept `beeld` aan met de gevonden zegels.
   Geeft beeld een waarde terug, dan is het scherm klaar. */
function camera(o) {
  return new Promise(ok => {
    let klaar = false, laatste = [], codes = [];
    const a = scherm({
      kop: SP ? SP.naam : '', terug: S && S.gestart ? naarKaart() : null, ...o, tips: metOver(o.tips, w => eind(w)),
      html: `${o.html || ''}<div class="cam"><video playsinline muted autoplay disablepictureinpicture></video><svg class="kad"></svg><div class="laag" hidden></div><div class="st">Camera start…</div></div><div class="fout" hidden role="alert"></div>
      <details class="hand"><summary>Camera werkt niet?</summary><p class="kl">Onder elk teken staat een getal van vier cijfers. ${o.aantal > 1 ? 'Typ ze van links naar rechts, met een spatie ertussen.' : 'Typ het hier.'}</p><label>Getal onder het teken<input type="text" inputmode="numeric" autocomplete="off" maxlength="30"></label><button type="button" class="k w" style="margin-top:9px">Gebruik dit getal</button></details>`,
      knoppen: o.sluiter ? [[o.sluiter, b => schiet(b)]] : (o.knoppen || []).map(([t, f, w]) => [t, b => f(b, eind), w])
    });
    const vid = a.querySelector('video'), st = a.querySelector('.st'), kad = a.querySelector('.kad'), laag = a.querySelector('.laag'), fout = a.querySelector('.fout'), sl = o.sluiter ? a.querySelector('.voet .k:last-child') : null;
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const zeg = t => { if (st.textContent !== t) st.textContent = t; };
    const eind = w => { if (klaar || w === undefined || w === null) return; klaar = true; tril(); if (o.tips && o.tips.los) klokWeg(o.tips.id); ok(w); };
    if (sl) sl.disabled = !!o.moet;
    const hand = a.querySelector('.hand');
    hand.querySelector('button').onclick = async () => {
      const g = hand.querySelector('input').value.trim().split(/[^0-9]+/).filter(Boolean), ids = g.map(x => CODES.indexOf(x));
      if (!g.length || ids.includes(-1)) { fout.textContent = 'Dat getal ken ik niet. Kijk nog eens onder het teken.'; fout.hidden = false; return; }
      codes = ids; fout.hidden = true;
      if (o.moet) { if (ids.includes(o.moet)) { sl.disabled = false; zeg('Goed. Maak nu de foto.'); if (!stroom) kiesFoto(); } else { fout.textContent = `Dit is niet ${naamZegel(o.moet)}.`; fout.hidden = false; } return; }
      const nep = ids.map((id, i) => ({ id, mx: 100 + i * 120, my: 100, maat: 80, draai: 0, hand: true, k: [[60 + i * 120, 60], [140 + i * 120, 60], [140 + i * 120, 140], [60 + i * 120, 140]] }));
      const r = o.beeld && o.beeld(nep, zeg); if (o.glas && ids.includes(o.glas.z)) { toonVlak(o.glas); return; }
      if (r === undefined || r === null) { fout.textContent = st.textContent; fout.hidden = false; } else eind(r);
    };
    function toonVlak(g) { const d = el(`<div style="border:1.5px solid;aspect-ratio:${g.b}/${g.h};background:#fff;color:#111">${g.volledig || g.svg}</div>`); d.firstElementChild.style.cssText = 'width:100%;height:100%;display:block'; a.querySelector('.cam').replaceWith(d); if (o.gezien) o.gezien(); }
    function kiesFoto() { const i = el('<input type="file" accept="image/*" capture="environment">'); i.onchange = async () => { const f = i.files[0]; if (f) { const im = await beeldVan(f); leverFoto(im, im.width, im.height, true); } }; i.click(); }
    async function schiet(b) {
      if (!stroom) return kiesFoto();
      if (o.moet && !codes.includes(o.moet) && !laatste.some(z => z.id === o.moet)) { zeg(`Ik zie ${naamZegel(o.moet)} niet meer.`); return; }
      b.disabled = true; leverFoto(vid, vid.videoWidth, vid.videoHeight, false);
    }
    function leverFoto(bron, w, h, los) {
      const m = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * m); c.height = Math.round(h * m); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bron, 0, 0, c.width, c.height);
      const mis = keurFoto(g, c.width, c.height, o, los && !codes.length); if (mis) { fout.textContent = mis; fout.hidden = false; if (sl) sl.disabled = false; return; }
      const fw = c.width, fh = c.height; c.toBlob(bl => { c.width = c.height = 0; eind({ blob: bl, w: fw, h: fh }); }, 'image/jpeg', .86);
    }
    let beurt = 0, mist = 0;
    async function lus() {
      if (klaar) return; let rust = 90;
      if (!document.hidden && stroom && vid.readyState >= 2 && vid.videoWidth) {
        const W = vid.videoWidth, H = vid.videoHeight, m = Math.min(1, (o.fijn ? 860 : 700) / Math.max(W, H)); const w = Math.round(W * m), h = Math.round(H * m); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        cx.drawImage(vid, 0, 0, w, h); const z = await kijkNaar(cx.getImageData(0, 0, w, h).data, w, h, beurt++ % 2); if (klaar) return;
        if (z) {
          if (o.meet) for (const q of z) if (q.id === o.meet.z) q.zwart = hoeZwart(cx, w, h, q.k, o.meet.vak);
          for (const q of z) { q.k = q.k.map(p => [p[0] / m, p[1] / m]); q.mx /= m; q.my /= m; q.maat /= m; }
          if (z.length) { laatste = z; mist = 0; } else if (++mist > 4) laatste = [];
          teken(laatste, W, H); if (o.glas) { plak(laatste.find(q => q.id === o.glas.z), W, H); if (plaatst) rust = 20; }
          if (z.length || mist > 4) { if (o.moet) keurZicht(laatste, W); else if (o.beeld) { const r = o.beeld(z, zeg); if (r !== undefined && r !== null) return eind(r); } }
        }
      }
      setTimeout(() => requestAnimationFrame(lus), rust);
    }
    function keurZicht(z, W) {
      const q = z.find(x => x.id === o.moet); sl.disabled = !(q || codes.includes(o.moet));
      if (!q) zeg(z.length ? `Dit is niet ${naamZegel(o.moet)}.` : (o.zoek || `Houd ${naamZegel(o.moet)} in beeld.`)); else if (q.maat > W * .34) { zeg('Houd de kaart verder weg. De plek moet te zien zijn.'); sl.disabled = true; } else zeg('Goed zo. Maak de foto.');
    }
    const past = (W, H) => { const r = vid.getBoundingClientRect(), f = Math.max(r.width / W, r.height / H); return [f, (r.width - W * f) / 2, (r.height - H * f) / 2, r.width, r.height]; };
    function teken(z, W, H) { const [f, dx, dy, bw, bh] = past(W, H); kad.setAttribute('viewBox', `0 0 ${bw} ${bh}`); kad.innerHTML = o.glas ? '' : z.map(q => `<polygon points="${q.k.map(p => `${(p[0] * f + dx).toFixed(1)},${(p[1] * f + dy).toFixed(1)}`).join(' ')}" fill="none" stroke="#ffd400" stroke-width="4" stroke-linejoin="round"/>`).join(''); }
    let plaatst = 0;
    function plak(q, W, H) { // kijkglas: tekening precies op het papier leggen
      if (!q) { if (Date.now() - plaatst > 700) { laag.hidden = true; zeg(o.zoek || `Kijk naar ${naamZegel(o.glas.z)}.`); } return; }
      const g = o.glas, [f, dx, dy] = past(W, H), K = q.k.map(p => [p[0] * f + dx, p[1] * f + dy]), B = 7, Hm = Oog.homografie([[0, 0], [B, 0], [B, B], [0, B]], K); if (!Hm) return;
      if (!laag.firstChild) laag.innerHTML = g.svg; const px = 100; laag.style.width = g.b * px / 10 + 'px'; laag.style.height = g.h * px / 10 + 'px'; // 1 mm = 10 px
      const s = B / g.maat / 10, x0 = g.x * B / g.maat, y0 = g.y * B / g.maat, [A, b, c, d, e, ff, gg, hh, ii] = Hm; // mm -> zegelvak -> scherm
      const M = [A * s, b * s, A * x0 + b * y0 + c, d * s, e * s, d * x0 + e * y0 + ff, gg * s, hh * s, gg * x0 + hh * y0 + ii].map((v, _, l) => v / l[8]);
      laag.style.transform = `matrix3d(${M[0]},${M[3]},0,${M[6]},${M[1]},${M[4]},0,${M[7]},0,0,1,0,${M[2]},${M[5]},0,1)`; laag.hidden = false; if (!plaatst && o.gezien) o.gezien(); plaatst = Date.now(); zeg(o.zegt || 'Houd stil en lees.');
    }
    async function aan(eerst) {
      try { const q = await cameraAan(); if (klaar) return; vid.srcObject = q; q.getTracks().forEach(t => { t.onended = () => { if (!klaar && !document.hidden) { cameraUit(); aan(); } }; }); try { await vid.play(); } catch (e) { if (e.name !== 'NotAllowedError') throw e; zeg('Tik op het beeld om de camera te starten.'); vid.onclick = () => { vid.onclick = null; vid.play().catch(() => { }); zeg(o.zoek || 'Richt op het teken.'); }; if (eerst) lus(); return; } if (klaar) return; blijfWakker(); if (eerst) { zeg(o.zoek || 'Richt op het teken.'); lus(); } }
      catch (e) { if (klaar || (e.name === 'AbortError' && !eerst)) return; st.textContent = e.name === 'NotAllowedError' ? 'Deze pagina mag de camera niet gebruiken. Zet dat aan in je browser, of typ het getal.' : 'Geen camera gevonden. Typ het getal onder het teken.'; hand.open = true; }
    }
    // terug van een ander programma of van de schermvergrendeling: camera opnieuw starten
    const terug = () => { if (!document.hidden && !klaar) aan(); }; document.addEventListener('visibilitychange', terug); aan(true);
    bijVertrek(() => { klaar = true; document.removeEventListener('visibilitychange', terug); vid.pause(); vid.srcObject = null; magSlapen(); clearTimeout(uitTik); uitTik = setTimeout(cameraUit, 20000); });
  });
}
function hoeZwart(cx, w, h, k, v) { // welk deel van een vak naast het teken is zwart? Zwart en wit van het teken zelf zijn de maat
  const H = Oog.homografie([[0, 0], [1, 0], [1, 1], [0, 1]], k); if (!H) return 0; const d = cx.getImageData(0, 0, w, h).data;
  const px = (x, y) => { const [a, b] = Oog.pas(H, x, y), i = Math.round(a), j = Math.round(b); if (i < 0 || j < 0 || i >= w || j >= h) return -1; const o = (j * w + i) * 4; return (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8; };
  let zw = 0, wi = 0, n = 0; for (let i = 1; i < 14; i += 2) { const a = px(i / 14, 1 / 14), b = px(i / 14, 13 / 14), c = px(i / 14, -.07), e = px(-.07, i / 14); if (a < 0 || b < 0 || c < 0 || e < 0) return 0; zw += a + b; wi += c + e; n += 2; }
  const grens = (zw + wi) / n / 2; let z = 0, t = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 14; x++) { const q = px(v[0] + (v[2] - v[0]) * (x + .5) / 14, v[1] + (v[3] - v[1]) * (y + .5) / 16); if (q < 0) return 0; t++; if (q < grens) z++; } return z / t;
}
function keurFoto(g, w, h, o, zoekZelf) { // licht, beeldinhoud en (bij een losse foto) het teken
  const d = g.getImageData(0, 0, w, h).data, n = w * h; let s = 0, s2 = 0, c = 0; for (let i = 0; i < n; i += 97) { const v = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; s += v; s2 += v * v; c++; }
  const m = s / c, sd = Math.sqrt(s2 / c - m * m); if (m < 22) return 'Te donker. Zoek wat licht op en probeer het nog eens.'; if (sd < 12) return 'Hier is niets op te zien. Zorg dat de plek achter de kaart staat.';
  if (zoekZelf && o.moet) { const k = Math.min(1, 900 / Math.max(w, h)), q = document.createElement('canvas'); q.width = Math.round(w * k); q.height = Math.round(h * k); const x = q.getContext('2d'); x.drawImage(g.canvas, 0, 0, q.width, q.height); const gr = Oog.grijs(x.getImageData(0, 0, q.width, q.height).data, q.width * q.height); if (![0, 1].some(t => Oog.zoek(gr, q.width, q.height, BOEK, t).some(z => z.id === o.moet))) return `Ik zie ${naamZegel(o.moet)} niet op deze foto. Probeer het nog eens.`; }
  return '';
}
// één teken scannen
const SCANTIP = ['Houd je telefoon recht boven het teken, zo hoog dat het hele teken in beeld is. Zorg voor licht, zonder schaduw.', 'Lukt het nog niet? Tik onder het beeld op "Camera werkt niet?" en typ de vier cijfers die onder het teken staan.'];
const zegel = (ids, o) => camera({ tips: { id: 'scan:' + ids[0], t: o.wat ? [o.wat + ' ' + SCANTIP[0], SCANTIP[1]] : SCANTIP, los: true, zwijg: true }, ...o, beeld: (z, zeg) => { const q = z.find(x => ids.includes(x.id)); if (q) return q.id; if (z.length) zeg(o.mis || (SP.zegelnaam[z[0].id] ? `Dat is ${naamZegel(z[0].id)}. Ik zoek iets anders.` : 'Dit teken hoort niet bij deze koffer.')); else zeg(o.zoek || 'Richt op het teken.'); } });
// twee tekens naast elkaar, links en rechts maakt uit
function paar(z) { for (const a of z) for (const b of z) if (a !== b && (a.hand ? z.indexOf(b) === z.indexOf(a) + 1 : Oog.naast(a, b))) return [a.id, b.id]; return null; }
async function bewijs(o) { // foto met de kaart in beeld, op de plek zelf
  for (; ;) {
    if (o.plek) gpsAan();
    const f = await camera({ sluiter: 'Maak de foto', fijn: true, ...o });
    const teVer = () => o.plek && plekStand(o.plek.id).open !== 'nood' && !isEr(o.plek) && totPlek(o.plek) !== null;
    if (teVer()) { const m = el('<p class="even" role="status">Even kijken waar jullie staan</p>'); document.body.append(m); await versePlek(); m.remove(); } // een telefoon die net wakker is, kent soms alleen de vorige plek
    if (teVer()) { await toon({ kop: SP.naam, titel: 'Te ver weg', html: '<p>De foto telt alleen als jullie nog op de plek staan.</p>', knop: 'Opnieuw' }); continue; }
    const id = `${S.spel}/${o.id}`; try { await fotoBewaar(id, f.blob); } catch (e) { }
    gpsUit();
    S.fotos = S.fotos.filter(x => x.id !== id); S.fotos.push({ id, plek: o.bij || '', w: f.w, h: f.h, t: Date.now() }); bewaar(); return id;
  }
}
async function fotoHtml(id, klas = '') { try { const b = await fotoHaal(id); if (!b) return ''; const u = URL.createObjectURL(b); setTimeout(() => bijVertrek(() => URL.revokeObjectURL(u)), 400); return `<img class="foto ${klas}" src="${u}" alt="Jullie foto">`; } catch (e) { return ''; } }
const GLASTIP = ['Leg het papier plat neer. Houd je telefoon er recht boven, zo hoog dat het teken en de tekening samen in beeld zijn.', 'Zie je nog niets? Tik onder het beeld op "Camera werkt niet?" en typ de vier cijfers onder het teken. Dan komt de tekening vanzelf op je scherm.'];
const kijkglas = (o) => new Promise(async klaar => { let gezien = false; const tid = 'glas:' + (o.tijd || o.glas.z), ok = () => { klokWeg(tid); klaar(); }; const k = camera({ ...o, tips: { id: tid, zwijg: true, t: GLASTIP, door: 'Lukt het niet? Dan kunnen jullie gewoon door.', doe: ok, ...o.tips }, gezien: () => { gezien = true; const b = $('.voet .k:last-child'); if (b) b.disabled = false; }, knoppen: [[o.knop || 'Ik heb het', () => gezien && ok()]] }); const b = $('.voet .k:last-child'); if (b) b.disabled = true; await k; ok(); });
function zwartScherm(sec = 45) { return new Promise(ok => { const d = el('<button type="button" class="zwart" aria-label="Zwart scherm. Tik om te stoppen."></button>'); const weg = () => { clearTimeout(t); d.remove(); ok(); }; d.onclick = weg; document.body.append(d); const t = setTimeout(weg, sec * 1000); bijVertrek(() => { clearTimeout(t); d.remove(); }); }); }

// ---------- verborgen woorden op de bladen uit de koffer
const bladOpen = b => b.w.filter(w => !S.geheim.includes(w[0]));
const bladTips = b => { const o = bladOpen(b), twee = o.length > 1, t = n => o.map((w, i) => (twee ? `${['Eerste', 'Tweede'][i]} woord: ` : '') + w[n]).join('\n'); return { id: 'blad:' + b.naam, t: [() => t(1), () => t(2)], door: 'Lukt het niet? Speel gerust door. Dit blad blijft bij Verborgen woorden staan, en aan het eind van het spel hoor je het antwoord.' }; };
const bladBezig = () => (SP.bladen || []).filter(b => S.klok && S.klok['blad:' + b.naam]);
const nieuweTips = () => bladBezig().filter(b => bladOpen(b).length && tipN('blad:' + b.naam) > ((S.gezien || {})['blad:' + b.naam] || 0)).length;
const geheimKnop = () => [nieuweTips() ? 'Verborgen woorden: nieuwe tip' : `Verborgen woorden: ${S.geheim.length} van ${SP.geheimen.length}`, geheimen, 'w'];
function geheimen() {
  const L = bladBezig(), a = scherm({
    kop: SP.naam, titel: 'Verborgen woorden', terug: naarKaart(),
    html: `<p>In de koffer zijn ${SP.geheimen.length} woorden verstopt. Jullie vonden er ${S.geheim.length || 'nog geen'}.</p><p class="kl">Ze zijn extra: je kunt het spel ook zonder uitspelen en winnen. Vertrouw je een blad niet? Scan het teken dat erop staat. Vanaf dan loopt de tijd.</p>${L.length ? `<ul class="lijst">${L.map((b, i) => `<li><button type="button" data-b="${i}"><span><b>${esc(b.naam)}</b><small data-s></small></span><em>${bladOpen(b).length ? '' : '✓'}</em></button></li>`).join('')}</ul>` : ''}`,
    knoppen: [['Onderzoek een blad', onderzoek], ['Wij hebben een woord', () => geheimInvoer(), 'w']]
  });
  const tik = () => a.querySelectorAll('[data-b]').forEach(k => { const b = L[+k.dataset.b], n = tipN('blad:' + b.naam); k.querySelector('[data-s]').textContent = !bladOpen(b).length ? 'Gevonden' : n === 2 ? 'Beide tips staan klaar' : n ? `Eén tip staat klaar. De volgende over ${tipOver('blad:' + b.naam)}` : `Eerst zelf zoeken. Tip over ${tipOver('blad:' + b.naam)}`; });
  if (L.length) { tik(); const t = setInterval(tik, 500); bijVertrek(() => clearInterval(t)); }
  a.querySelectorAll('[data-b]').forEach(k => k.onclick = () => blad(L[+k.dataset.b]));
}
async function onderzoek() {
  const id = await camera({ titel: 'Onderzoek een blad', html: '<p>Kies een blad uit de koffer, of de omslag, en richt op het teken.</p>', knoppen: [['Terug', () => geheimen(), 'w']], beeld: (z, zeg) => { const q = z.find(x => SP.bladen.some(b => b.z.includes(x.id))); if (q) return q.id; if (z.length) zeg(SP.zegelnaam[z[0].id] ? `Op ${naamZegel(z[0].id)} is geen woord verstopt.` : 'Dit teken hoort niet bij deze koffer.'); else zeg('Richt op het teken.'); } });
  blad(SP.bladen.find(b => b.z.includes(id)));
}
function blad(b) {
  const n = bladOpen(b).length, ster = SP.glas.ster && b.z.includes(SP.glas.ster.z); cameraUit();
  return scherm({
    kop: SP.naam, titel: b.naam, terug: naarKaart(), tips: n ? bladTips(b) : null,
    html: n ? `<p class="gr">${n > 1 ? 'Hier zitten twee woorden verstopt.' : 'Hier zit een woord verstopt.'}</p><p class="kl">Verder spelen mag altijd. De tijd loopt dan gewoon door.</p>` : '<p class="gr">Dit blad heeft geen geheimen meer voor jullie.</p>',
    knoppen: [...(n && ster ? [['Kijk door je telefoon', async () => { await kijkglas({ titel: 'De sterrenkaart', html: '<p>Kijk rustig de hele kaart rond.</p>', glas: SP.glas.ster, zoek: 'Richt op het teken onder de kaart, met de sterren in beeld.', zegt: 'Zie je iets vreemds?', knop: 'Terug', tips: { t: null } }); blad(b); }, 'w']] : []), ...(n ? [['Wij hebben een woord', () => geheimInvoer(b)]] : []), ['Verder spelen', () => kaart(), 'w']]
  });
}
async function geheimInvoer(b) {
  let raak = null;
  await vraag({ kop: SP.naam, titel: 'Iets gevonden?', html: `<p>Typ het woord dat verstopt zat.</p>`, knop: 'Klopt dit?', tips: b ? bladTips(b) : null, extra: [['Terug', () => b ? blad(b) : geheimen(), 'w']], keur: u => { const v = schoon(u.w); raak = SP.geheimen.find(g => v === g[0] || v === schoon(g[3])); const w = raak && raak[0]; return !v ? 'Typ het woord dat je vond.' : !raak ? 'Nee. Kijk nog eens goed.' : S.geheim.includes(w) ? 'Dat woord hadden jullie al.' : ''; } }, [['w', 'Het verborgen woord', { gz: true, max: 20 }]]);
  S.geheim.push(raak[0]); if (SP.regels.geheim) SP.regels.geheim(raak[0]); bewaar();
  await toon({ kop: SP.naam, titel: raak[3], donker: true, html: `<p class="gr">${esc(raak[1])}.</p><p>${esc(raak[2])}</p>` }); kaart();
}

// ---------- kaart: het beginscherm tijdens het spel
function plekStand(id) { return S.plek[id] || (S.plek[id] = { stap: 0, klaar: false }); }
function kaart() {
  if (S.uit) return SP.regels.slot(); bewaar(); cameraUit(); gpsAan();
  const vast = SP.vast, open = SP.plekken.filter(p => !plekStand(p.id).klaar), volgende = open[0];
  const naam = p => SP.regels.plekNaam ? SP.regels.plekNaam(p) : p.naam;
  const a = scherm({
    kop: SP.naam, terug: ['Meer', () => meer()],
    html: `${SP.regels.stand()}<ul class="lijst">${SP.plekken.map((p, i) => { const s = plekStand(p.id), dicht = vast && p !== volgende && !s.klaar; return `<li><${dicht || s.klaar ? 'div class="rij af"' : 'button type="button"'} data-p="${p.id}"><span><b>${dicht ? 'Volgende plek' : esc(naam(p))}</b><small>${s.klaar ? esc(SP.regels.af ? SP.regels.af(p) : 'Klaar') : dicht ? 'Eerst de plek hierboven' : esc(SP.regels.bij ? SP.regels.bij(p) : p.adres || '')}</small></span><em>${s.klaar ? '✓' : ''}</em></${dicht || s.klaar ? 'div' : 'button'}></li>`; }).join('')}</ul>`,
    knoppen: SP.regels.knoppen()
  });
  const tik = () => gpsVers() || a.querySelectorAll('button[data-p]').forEach(b => { const p = SP.plekken.find(x => x.id === b.dataset.p); b.querySelector('em').textContent = S.proef ? '' : afstandTekst(totPlek(p)); });
  const t = setInterval(tik, 1500); bijVertrek(() => clearInterval(t)); tik();
  a.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => speelPlek(SP.plekken.find(x => x.id === b.dataset.p)));
}
async function speelPlek(p) {
  const s = plekStand(p.id);
  if (!s.open) { s.open = await gpsSlot(p); if (s.open === 'nood' && SP.regels.nood) SP.regels.nood(p); bewaar(); }
  const st = SP.regels.stappen(p, s);
  while (s.stap < st.length) { const r = await st[s.stap](); if (r === 'opnieuw') continue; s.stap++; bewaar(); }
  s.klaar = true; bewaar(); if (SP.regels.naPlek && await SP.regels.naPlek(p, s) === 'uit') return; kaart();
}
function meer() {
  scherm({ kop: SP.naam, titel: 'Meer', terug: naarKaart(), html: `<p>Spelcode voor andere telefoons: <b style="letter-spacing:.12em">${S.code}</b></p><p class="kl">Scan met een tweede telefoon de qr-code op de omslag, kies "Ik kijk mee" en typ deze code. Elke telefoon ziet iets anders.</p><p class="kl">${esc(INH.privacy)}</p>`, knoppen: [...(SP.geheimen.length ? [['Verborgen woorden', geheimen]] : []), ['Spelregels in het kort', async () => { await toon({ kop: SP.naam, titel: 'In het kort', html: SP.kort.map(t => `<p>${esc(t)}</p>`).join(''), knop: 'Terug' }); kaart(); }, 'w'], ['Stoppen en alles wissen', async () => { if (await kies({ kop: SP.naam, titel: 'Alles wissen?', html: '<p>Foto\'s, antwoorden en de stand verdwijnen van deze telefoon. Dat kan niet terug. Een navulset werkt voor één spel, dus na vandaag kunnen jullie met deze set niet opnieuw beginnen.</p>' }, ['Nee, terug naar het spel', 'Ja, wis alles']) === 1) { const id = S.spel; S = null; await wisSpel(id); start(id); } else kaart(); }, 'w']] });
}

// ---------- begin van een spel
function kleuren(sp) { const r = document.documentElement.style; ['--acc', '--licht', '--hoofd', '--tegen', '--extra'].forEach((n, i) => r.setProperty(n, sp.kleur[i])); document.querySelector('meta[name=theme-color]')?.remove(); document.head.append(el(`<meta name="theme-color" content="${sp.kleur[0]}">`)); }
async function start(id, code = '') {
  SP = INH.spel[id]; SP.id = id; SP.regels = REGELS[id]; kleuren(SP); document.title = SP.naam; const oud = laad(id);
  const kn = [['Begin een nieuw spel', nieuw], ['Ik kijk mee met een ander', () => meekijk(id), 'w']]; if (oud) kn.unshift([oud.uit ? 'Terug naar de uitslag' : `Verder spelen als ${oud.team}`, () => { S = oud; if (S.gestart || S.uit) kaart(); else inleiding(); }]);
  scherm({ kop: 'Arnhem', titel: SP.naam, donker: true, html: `<p class="gr">${esc(SP.zin)}</p><img class="held" src="img/${id}.webp" width="1080" height="1350" alt=""><p class="kl">${esc(SP.maat)}</p>${/iPhone|iPad/.test(navigator.userAgent) ? "<details><summary>iPhone: maar één keer toestemming geven</summary><p class=\"kl\">Tik in Safari op het teken links in de adresbalk en kies Website-instellingen. Zet Camera en Locatie op Sta toe. Dan vraagt je telefoon het niet steeds opnieuw.</p></details>" : ""}<p class="kl" data-net ${Bewaard[id] ? "" : "hidden"}>Dit spel staat op je telefoon. Het werkt nu ook zonder bereik.</p>`, knoppen: kn });
  async function nieuw() {
    await toon({ kop: SP.naam, titel: 'Wat deze pagina doet', html: `<p>Je hebt de koffer, een dichte navulset en een code nodig. Zonder koffer doet je telefoon niets, en zonder telefoon de koffer ook niet.</p><p>De pagina gebruikt je <b>locatie</b> om te zien of jullie op de plek staan, en je <b>camera</b> voor de tekens en jullie foto's.</p><p>${esc(INH.privacy)}</p><p class="kl">Neem een volle accu mee, en blijf op de stoep als je op je scherm kijkt.</p>` });
    const set = await codeVraag(id, code); if (!set) return;
    const u = await vraag({ kop: SP.naam, titel: 'Wie zijn jullie?', keur: v => v.team ? '' : 'Geef jullie team een naam.' }, [['team', 'Naam van het team', { max: 24, hulp: id === 'wachtte' ? '' : 'Spelen jullie tegen andere teams? Dan komt deze naam op het scorebord.' }], ['namen', 'Jullie voornamen, voor het aandenken', { max: 60, hulp: 'Mag leeg blijven.' }]]);
    const mak = await kies({ kop: SP.naam, titel: 'Hoe spelen jullie?', html: `<p class="kl">${esc(SP.makuitleg)}</p>` }, ['Gewoon', 'Met kinderen, iets milder']);
    wisSpel(id); const r = crypto.getRandomValues(new Uint8Array(4)), abc = 'ABCDEFGHJKLMNPRSTUVWXYZ';
    S = { spel: id, team: u.team, namen: u.namen, mak: mak === 1, code: [...r].map(x => abc[x % abc.length]).join(''), begin: Date.now(), plek: {}, fotos: [], geheim: [], dag: [], x: {} };
    if (/^proefstand$/i.test(u.team.replace(/\W/g, '')) || hash(schoon(u.team)) === INH.proef) S.proef = true;
    codeOp(set); SP.regels.begin(); inleiding();
  }
  async function inleiding() { gpsAan(); await SP.regels.intro(); S.gestart = true; bewaar(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } kaart(); }
}
async function meekijk(id) { // tweede telefoon: eigen fluistering per plek
  const u = await vraag({ kop: SP.naam, titel: 'Meekijken', html: '<p>De spelcode staat op de eerste telefoon, onder Meer.</p>', keur: v => /^[A-Z]{4}$/.test(schoon(v.code)) ? '' : 'De code heeft vier letters.' }, [['code', 'Spelcode', { gz: true, max: 6 }]]);
  const nr = 2 + await kies({ kop: SP.naam, titel: 'Welke telefoon ben jij?', html: '<p class="kl">Kies elk een ander nummer. Dan ziet niemand hetzelfde.</p>' }, ['Telefoon 2', 'Telefoon 3', 'Telefoon 4', 'Telefoon 5']);
  S = { spel: id, code: schoon(u.code), mee: nr, plek: {}, x: {}, geheim: [], fotos: [], dag: [], team: '' }; gpsAan();
  const lijst = () => { const a = scherm({ kop: SP.naam, titel: `Telefoon ${nr}`, terug: ['Stoppen', () => { S = null; start(id); }], html: `<p>Kies de plek waar jullie nu zijn. Lees alleen voor jezelf.</p><ul class="lijst">${SP.plekken.map((p, i) => `<li><button type="button" data-i="${i}"><span><b>${esc(p.naam)}</b></span><em></em></button></li>`).join('')}</ul>` }); a.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { const p = SP.plekken[+b.dataset.i]; const nood = p.nood; S.gestart = false; await meeSlot({ ...p, nood }); await vasthouden({ kop: `Telefoon ${nr}`, titel: p.naam, terug: ['Lijst', lijst], html: '<p>Alleen voor jou. Laat niemand meekijken.</p>', knop: 'Terug naar de lijst' }, 'Houd je vinger hier', `${esc(SP.regels.fluister(p, nr))}`); lijst(); }); };
  const meeSlot = p => { const k = kaart; return gpsSlot(p); };
  lijst();
}
// de kaartknop op een meekijktelefoon gaat naar het begin
const _kaart = kaart; kaart = function () { if (S && S.mee) { const id = S.spel; S = null; return start(id); } return _kaart(); };

// ---------- collage
async function collage(o) { // {titel, regel, tegels:[{foto,kop,tekst}], slot, teken?}
  const W = 2480, H = 3508, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const [ink, li, ho, te] = SP.kleur; await document.fonts.ready;
  await Promise.all(['400 100px "IM Fell Double Pica"', 'italic 400 100px "IM Fell Double Pica"', '800 40px "Alegreya Sans"', '500 40px "Alegreya Sans"'].map(f => document.fonts.load(f)));
  g.fillStyle = li; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.textBaseline = 'alphabetic';
  const M = 150; const past = (t, f, max, van) => { let n = van; do { g.font = f(n); n -= 4; } while (g.measureText(t).width > max && n > 24); };
  const regels = (t, max) => { const u = []; let r = ''; for (const w of String(t).split(/\s+/)) { if (r && g.measureText(r + ' ' + w).width > max) { u.push(r); r = w; } else r = r ? r + ' ' + w : w; } if (r) u.push(r); return u; };
  past(o.titel, n => `400 ${n}px "IM Fell Double Pica"`, W - 2 * M, 300); const ty = 390; // titel, doorgesneden zoals op de omslag
  for (const [y0, y1, dx, kl] of S.spel === 'wachtte' ? [[0, ty + 110, 0, ink]] : [[0, ty - 72, 10, ink], [ty - 72, ty + 110, -10, ho]]) { g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip(); g.fillStyle = kl; g.fillText(o.titel, M + dx, ty); g.restore(); }
  g.fillStyle = ink; g.fillRect(0, 0, W, 64); g.fillRect(0, H - 64, W, 64); g.fillStyle = te; g.fillRect(0, 64, W, 14); g.fillRect(0, H - 78, W, 14); g.fillStyle = ink;
  try { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(merk(S.spel, 1).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" ')); await im.decode(); g.drawImage(im, W - M - 210, 440, 210, 210); } catch (e) { }
  g.font = 'italic 400 76px "IM Fell Double Pica"'; const datum = new Date(S.begin).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }); g.fillText(`${S.team}, Arnhem, ${datum}`.slice(0, 66), M, 520);
  if (S.namen) { g.font = '500 54px "Alegreya Sans"'; g.fillText(regels(S.namen, W - 2 * M - 260)[0], M, 600); }
  let y = 680; if (o.teken) y = o.teken(g, { W, H, M, y, ink, li, regels }); else y = bordTeken(g, { W, M, y, ink, li, te, regels });
  g.fillStyle = ink; g.textAlign = 'left';
  const T = o.tegels.slice(0, 9), n = T.length, slotH = 330;
  if (n) {
    const kol = n <= 2 ? n : n <= 4 ? 2 : 3, rij = Math.ceil(n / kol), gx = 56, bh = (H - slotH - y - (rij - 1) * 40) / rij, bw = (W - 2 * M - (kol - 1) * gx) / kol, th = Math.min(210, bh * .3);
    for (let i = 0; i < n; i++) {
      const t = T[i], r = Math.floor(i / kol), inRij = r === rij - 1 ? n - r * kol : kol, off = (kol - inRij) * (bw + gx) / 2, x = M + off + (i % kol) * (bw + gx), yy = y + r * (bh + 40), fh = bh - th; let im = null;
      try { const b = t.foto && await fotoHaal(t.foto); if (b) im = await beeldVan(b); } catch (e) { }
      if (im) { const f = Math.max(bw / im.width, fh / im.height), sw = bw / f, sh = fh / f; const sx = (im.width - sw) / 2, sy = (im.height - sh) / 2; if (SP.zwartwit) { const q = zwartWit(im, bw, fh, sx, sy, sw, sh); g.drawImage(q, x, yy, bw, fh); q.width = q.height = 0; } else g.drawImage(im, sx, sy, sw, sh, x, yy, bw, fh); im.close && im.close(); } else { g.fillStyle = ho; g.fillRect(x, yy, bw, fh); g.fillStyle = li; g.font = 'italic 400 64px "IM Fell Double Pica"'; g.textAlign = 'center'; regels(t.leeg || 'zonder foto', bw - 80).slice(0, 4).forEach((q, j) => g.fillText(q, x + bw / 2, yy + fh / 2 + j * 70)); g.textAlign = 'left'; g.fillStyle = ink; }
      g.lineWidth = 5; g.strokeStyle = ink; g.strokeRect(x, yy, bw, fh); g.font = '800 42px "Alegreya Sans"'; g.fillText(regels(t.kop, bw)[0] || '', x, yy + fh + 54); g.font = 'italic 400 50px "IM Fell Double Pica"'; regels(t.tekst || '', bw).slice(0, Math.max(1, Math.floor((th - 64) / 54))).forEach((q, j) => g.fillText(q, x, yy + fh + 108 + j * 54));
    }
  }
  g.fillStyle = te; g.fillRect(M, H - slotH + 40, W - 2 * M, 12); g.fillStyle = ink; g.font = '400 84px "IM Fell Double Pica"'; regels(o.slot, W - 2 * M).slice(0, 2).forEach((q, j) => g.fillText(q, M, H - slotH + 140 + j * 86));
  return c;
}
async function toonCollage(o) {
  scherm({ kop: SP.naam, titel: 'Even geduld', html: '<p>Jullie aandenken wordt gemaakt, op deze telefoon.</p>' }); const c = await collage(o), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); c.width = c.height = 0; const naam = `${SP.naam.toLowerCase().replace(/\W+/g, '-')}-${schoon(S.team).toLowerCase() || 'team'}.jpg`, file = new File([blob], naam, { type: 'image/jpeg' });
  const fs = []; for (const f of S.fotos) { try { const b = await fotoHaal(f.id); if (b) fs.push(new File([b], f.id.replace(/\W+/g, '-') + '.jpg', { type: 'image/jpeg' })); } catch (e) { } }
  const deel = navigator.canShare && navigator.canShare({ files: [file] }), u = URL.createObjectURL(blob);
  const a = scherm({ kop: SP.naam, titel: 'Jullie aandenken', terug: ['Uitslag', () => SP.regels.slot()], html: `<p>Een poster op A4, klaar om te bewaren of te printen.</p><img class="foto" style="border:1.5px solid" src="${u}" alt="Collage van jullie dag"><p class="kl">De foto's verdwijnen na zeven dagen vanzelf van deze pagina. Bewaar de poster dus nu.</p>`, knoppen: [...(deel ? [['Bewaren of delen', () => navigator.share({ files: [file] }).catch(() => { })]] : []), ['Downloaden', () => { const l = el(`<a href="${u}" download="${naam}"></a>`); document.body.append(l); l.click(); l.remove(); }, deel ? 'w' : ''], ['Losse foto\'s bewaren', async () => { if (navigator.canShare && navigator.canShare({ files: fs })) navigator.share({ files: fs }).catch(() => { }); else for (const f of fs) { const l = el(`<a href="${URL.createObjectURL(f)}" download="${f.name}"></a>`); document.body.append(l); l.click(); l.remove(); await slaap(400); } }, 'w']] });
  a.dataset.klaar = '1'; bijVertrek(() => URL.revokeObjectURL(u));
}

// ---------- woordenlijst: weet of een woord bestaat, zonder internet
let bloem = null;
async function bestaat(w) { try { if (!bloem) bloem = new Uint8Array(await (await fetch('woorden.bin')).arrayBuffer()); const n = bloem.length * 8; w = schoon(w).toLowerCase(); const a = hash(w), b = (hash('x' + w) | 1) >>> 0; for (let i = 0; i < 8; i++) { const p = (a + i * b + i * i * 7919) % 4294967296 % n; if (!(bloem[Math.floor(p / 8)] >> (p % 8) & 1)) return false; } return true; } catch (e) { return null; } }

// ---------- voorpagina
function voordeur() {
  S = SP = null; document.title = 'Stadsspel Arnhem'; kleuren({ kleur: ['#111111', '#ffffff', '#111111', '#ffd400', '#ffd400'] });
  const a = scherm({ kop: 'Arnhem', titel: 'Welke koffer heb je?', html: `<ul class="lijst">${Object.entries(INH.spel).map(([id, s]) => `<li><button type="button" data-id="${id}" class="mt">${merk(id, id === 'wachtte' || id === 'gilde' ? 1 : .3)}<span><b>${esc(s.naam)}</b><small>${esc(s.zin)}</small></span></button></li>`).join('')}</ul><p class="kl">${esc(INH.privacy)}</p><p class="kl">${esc(INH.bron)}</p>`, knoppen: [...(bordLees().length ? [['Scorebord', () => { location.hash = 'bord'; }]] : []), ['Alles op deze telefoon wissen', async b => { await wisAlles(); b.textContent = 'Gewist'; b.disabled = true; }, 'w']] });
  a.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { location.hash = b.dataset.id; });
}
async function zelftest() { // technisch verslag zonder naam, plaats, foto of toestelnummer; de speler kopieert het zelf
  S = SP = null; document.title = 'Zelftest'; kleuren({ kleur: ['#111111', '#ffffff', '#111111', '#ffd400', '#ffd400'] });
  const u = navigator.userAgent, br = (u.match(/(Firefox|FxiOS|SamsungBrowser|EdgA?|CriOS|Chrome)\/(\d+)/) || u.match(/(Version)\/(\d+).*Safari/) || ['', 'onbekend', '']), R = [];
  R.push(`Browser: ${br[1] === 'Version' ? 'Safari' : br[1]} ${br[2]}`, `Systeem: ${/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : 'anders'}`);
  scherm({ kop: 'Voor de maker', titel: 'Zelftest', html: '<p>Even geduld. Ik meet hoe snel deze telefoon tekens leest.</p>' });
  const w = 525, h = 700, bak = document.createElement('canvas'); bak.width = w; bak.height = h; const x = bak.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#9b7f6b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `hsl(20 20% ${25 + i * 37 % 50}%)`; x.fillRect(i * 83 % w, i * 131 % h, 34, 14); }
  const z0 = INH.zegels[0], m = 26; x.fillStyle = '#fff'; x.fillRect(130, 240, m * 9, m * 9); x.fillStyle = '#111'; x.fillRect(130 + m, 240 + m, m * 7, m * 7); x.fillStyle = '#fff'; for (let i = 0; i < 25; i++) if (z0[i] === '1') x.fillRect(130 + m * (2 + i % 5), 240 + m * (2 + Math.floor(i / 5)), m, m);
  let goed = 0; const tijd = []; for (let i = 0; i < 12; i++) { const d = x.getImageData(0, 0, w, h).data, t = performance.now(), z = await kijkNaar(d, w, h, 0); tijd.push(performance.now() - t); if (z && z.length === 1 && z[0].id === 0) goed++; }
  tijd.sort((a, b) => a - b); R.push(`Tekens lezen: ${goed} van 12 goed, ${Math.round(tijd[6])} ms per beeld`, `Aparte werkdraad: ${Kijker.stuk ? 'nee' : 'ja'}`);
  const kan = k => k ? 'ja' : 'nee'; R.push(`Camera beschikbaar: ${kan(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)}`, `Locatie beschikbaar: ${kan(navigator.geolocation)}`, `Scherm wakker houden: ${kan(navigator.wakeLock)}`, `Delen van foto's: ${kan(navigator.canShare)}`);
  let op = 'nee'; try { await fotoBewaar('test/0', new Blob(['x'])); op = await fotoHaal('test/0') ? 'ja' : 'nee'; await dbDoe('readwrite', s => s.delete('test/0')); } catch (e) { } R.push(`Foto's bewaren: ${op}`);
  let off = 'nee'; try { await Promise.race([navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready), slaap(8000)]); off = await caches.match('app.js') ? 'ja' : 'nee'; } catch (e) { } R.push(`Werkt zonder bereik: ${off}`);
  let f = []; try { f = JSON.parse(localStorage.getItem('stad.fout')) || []; } catch (e) { } R.push(`Storingen: ${f.length ? f.join(', ') : 'geen'}`);
  const t = R.join('\n'); scherm({ kop: 'Voor de maker', titel: 'Zelftest', html: `<pre class="kl" data-klaar="1" style="white-space:pre-wrap">${esc(t)}</pre><p class="kl">Dit verslag bevat geen naam, plaats, foto of toestelnummer. Het gaat nergens heen, tenzij jij het kopieert en verstuurt.</p>`, knoppen: [['Kopieer het verslag', async b => { try { await navigator.clipboard.writeText(t); b.textContent = 'Gekopieerd'; } catch (e) { b.textContent = 'Houd de tekst ingedrukt om te kopiëren'; } }], ['Terug', () => { location.hash = ''; }, 'w']] });
}
const Bewaard = {}; // welke spellen al op deze telefoon staan
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.goed) { Bewaard[e.data.bewaard] = 1; const p = document.querySelector('[data-net]'); if (p) p.hidden = false; } });
window.addEventListener('online', () => { const h = location.hash.slice(1); if (INH.spel[h] && !Bewaard[h]) bewaarVoorOnderweg(h); });
let bewaarTik = 0;
function bewaarVoorOnderweg(id) { // pas na het eerste scherm, en alleen wat dit spel nodig heeft
  if (!('serviceWorker' in navigator) || !isSecureContext) return; clearTimeout(bewaarTik);
  const doe = async () => { try { await navigator.serviceWorker.register('sw.js'); const r = await navigator.serviceWorker.ready; if (id && r.active) r.active.postMessage({ spel: id }); } catch (e) { } };
  bewaarTik = setTimeout(doe, document.readyState === 'complete' ? 300 : 1800);
}
function route() { leeg(); cameraUit(); const h = location.hash.slice(1); S = null; if (h === 'meet') return meetstand(); if (h === 'test') return zelftest(); const [a, b] = h.split('/'); bewaarVoorOnderweg(INH.spel[a] ? a : ''); if (a === 'bord') return bordRoute(b); if (INH.spel[a]) { if (b) history.replaceState(null, '', '#' + a); return start(a, codeSchoon(b || '')); } voordeur(); }
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => { ruimOud(); route(); });
