// Bewaart het spel op de telefoon, zodat het ook zonder bereik doorgaat.
// Eerst de kern, daarna alleen wat het gekozen spel nodig heeft.
const V = 'stadsspel-10';
const KERN = ['./', 'stijl.css', 'oog.js', 'kijker.js', 'inhoud.js', 'app.js', 'spellen.js', 'qr.js', 'bord.js', 'manifest.webmanifest', 'img/icoon.png', ...['fell', 'fell-i', 'aleg', 'aleg-i', 'sans5', 'sans8'].map(n => `font/${n}.woff2`)];
const SPEL = { leugenaar: ['img/leugenaar.webp', 'img/raak.webp', 'img/leeg.webp'], naamdieven: ['img/naamdieven.webp'], woordenboek: ['img/woordenboek.webp', 'woorden.bin'], wachtte: ['img/wachtte.webp', 'woorden.bin'], gilde: ['img/gilde.webp'] };
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(KERN)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('stadsspel-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => {
  const l = e.data && Object.prototype.hasOwnProperty.call(SPEL, e.data.spel) ? SPEL[e.data.spel] : null; if (!l) return;
  e.waitUntil((async () => {
    const c = await caches.open(V); let goed = true;
    for (const u of [...KERN, ...l]) if (!await c.match(u)) try { await c.add(u); } catch (f) { goed = false; }
    if (e.source) e.source.postMessage({ bewaard: e.data.spel, goed });
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || /\/(api\/|beheer)/.test(new URL(e.request.url).pathname)) return; // het register nooit bewaren
  // eerst het net, met de bewaarde versie als vangnet: zo komen verbeteringen vanzelf binnen
  e.respondWith((async () => { const c = await caches.open(V), oud = await c.match(e.request, { ignoreSearch: true }); const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); if (!oud) return net; return Promise.race([net.catch(() => oud), new Promise(r => setTimeout(() => r(oud), 1500))]); })());
});
