// Register van eenmalige codes. Bewaart alleen: spel, volgnummer, code, en wanneer die is gemaakt en gebruikt.
// Geen namen, geen e-mail, geen ip-adressen. Het volgnummer zet je zelf bij de betaling in je administratie.
import BEHEER from './beheer.html';
const SPELLEN = ['leugenaar', 'naamdieven', 'woordenboek', 'wachtte', 'gilde'], ABC = 'ACDEFHJKMNPQRTUVWXY'; // zonder letters die op elkaar lijken
const UUR = 36e5, OPNIEUW = 12 * UUR, PROEFTIJD = 14 * 24 * UUR; // na 12 uur kan ook de eigen telefoon niet meer opnieuw beginnen
const TABEL = 'CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, spel TEXT NOT NULL, nr INTEGER NOT NULL, soort TEXT NOT NULL, gemaakt INTEGER NOT NULL, gebruikt INTEGER, sleutel TEXT, dicht INTEGER, UNIQUE (spel, nr))';
let klaar; const db = async env => { klaar ||= env.DB.prepare(TABEL).run(); try { await klaar; } catch (e) { klaar = null; throw e; } return env.DB; };
const zeg = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const maakCode = () => { let c = ''; while (c.length < 10) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 247 && c.length < 10) c += ABC[x % 19]; return c; }; // 247 = 13 x 19, dus elke letter even vaak
const lees = async q => { if (+(q.headers.get('content-length') || 0) > 2000) return {}; try { const o = await q.json(); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };

async function openen(q, env) { // een groep typt de code in
  const u = await lees(q), code = String(u.code || '').toUpperCase().replace(/[^A-Z]/g, ''), spel = u.spel, nu = Date.now();
  if (code.length !== 10 || !SPELLEN.includes(spel) || !/^[0-9a-f]{32}$/.test(u.sleutel || '')) return zeg({ register: 1, fout: 'onbekend' });
  const d = await db(env), sl = await sha(u.sleutel);
  // in één opdracht, zodat twee telefoons nooit allebei door kunnen
  const r = await d.prepare("UPDATE codes SET gebruikt = ?1, sleutel = ?2 WHERE code = ?3 AND spel = ?4 AND gebruikt IS NULL AND dicht IS NULL AND soort = 'klant'").bind(nu, sl, code, spel).run();
  if (r.meta.changes === 1) { await d.prepare('UPDATE codes SET sleutel = NULL WHERE sleutel IS NOT NULL AND gebruikt < ?1').bind(nu - OPNIEUW).run(); return zeg({ register: 1, ok: true }); }
  const c = await d.prepare('SELECT spel, soort, gemaakt, gebruikt, sleutel, dicht FROM codes WHERE code = ?1').bind(code).first();
  if (!c) return zeg({ register: 1, fout: 'onbekend' });
  if (c.dicht) return zeg({ register: 1, fout: 'dicht' });
  if (c.soort === 'proef') return nu - c.gemaakt < PROEFTIJD ? zeg({ register: 1, ok: true, proef: true }) : zeg({ register: 1, fout: 'dicht' });
  if (c.spel !== spel) return zeg({ register: 1, fout: 'anderspel', spel: c.spel });
  if (c.sleutel === sl && nu - c.gebruikt < OPNIEUW) return zeg({ register: 1, ok: true, opnieuw: true });
  return zeg({ register: 1, fout: 'gebruikt' });
}

async function beheer(q, env) {
  if (!env.BEHEER || env.BEHEER.length < 20) return zeg({ fout: 'geen-sleutel' }, 503);
  const s = (q.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (await sha('b' + s) !== await sha('b' + env.BEHEER)) return zeg({ fout: 'verkeerd' }, 401); // we vergelijken afdrukken, zo verraadt de tijd niets
  const d = await db(env), u = q.method === 'POST' ? await lees(q) : {}; let nieuw = [];
  if (u.doe === 'maak') {
    const n = Math.floor(+u.aantal), soort = u.soort === 'proef' ? 'proef' : 'klant'; if (!SPELLEN.includes(u.spel) || !(n >= 1 && n <= 20)) return zeg({ fout: 'invoer' }, 400);
    const op = Array.from({ length: n }, () => d.prepare('INSERT INTO codes (code, spel, nr, soort, gemaakt) SELECT ?1, ?2, COALESCE(MAX(nr), 0) + 1, ?3, ?4 FROM codes WHERE spel = ?2 RETURNING code, nr').bind(maakCode(), u.spel, soort, Date.now()));
    nieuw = (await d.batch(op)).map(r => r.results[0]);
  } else if (u.doe === 'sluit') {
    const r = await d.prepare('UPDATE codes SET dicht = ?1 WHERE code = ?2 AND dicht IS NULL AND gebruikt IS NULL').bind(Date.now(), String(u.code || '')).run(); if (!r.meta.changes) return zeg({ fout: 'niet-open' }, 409);
  } else if (q.method === 'POST') return zeg({ fout: 'invoer' }, 400);
  const [l, t] = await d.batch([d.prepare('SELECT code, spel, nr, soort, gemaakt, gebruikt, dicht FROM codes ORDER BY gemaakt DESC, nr DESC LIMIT 200'), d.prepare("SELECT spel, COUNT(*) AS gemaakt, COUNT(gebruikt) AS gebruikt FROM codes WHERE soort = 'klant' GROUP BY spel")]);
  return zeg({ nieuw, lijst: l.results, totaal: t.results, proefdagen: PROEFTIJD / UUR / 24 });
}

export default {
  async fetch(q, env) {
    const p = new URL(q.url).pathname;
    try {
      if (p === '/api/open') return q.method === 'POST' ? await openen(q, env) : zeg({ register: 1 });
      if (p === '/api/beheer') return await beheer(q, env);
      if (p === '/beheer') return new Response(BEHEER, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'" } });
      if (p.startsWith('/api/')) return zeg({ fout: 'onbekend adres' }, 404);
    } catch (e) { return zeg({ register: 1, fout: 'storing' }, 503); }
    return env.ASSETS.fetch(q);
  }
};
