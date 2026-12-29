// Maakt een qr-code van een tekst, helemaal op de telefoon (ISO 18004, alleen bytes).
(function (R) {
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); }
  const maal = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  // foutcorrectie per versie: bytes per blok en aantal blokken, voor laag (L) en midden (M)
  const EC = { L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
  const BL = { L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
  const ruw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r >> 3; };
  const ruimte = (v, e) => ruw(v) - EC[e][v] * BL[e][v];
  function rest(d, n) { // Reed-Solomon
    let g = [1]; for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= maal(c, EXP[i]); }); g = h; }
    const r = new Array(n).fill(0); for (const b of d) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= maal(g[i + 1], f); } return r;
  }
  function maak(tekst, forceer) { // geeft rijen met 0 en 1
    const b = new TextEncoder().encode(tekst); let v = 1, e = 'M'; const past = (v, e) => 4 + (v > 9 ? 16 : 8) + 8 * b.length <= 8 * ruimte(v, e);
    if (forceer && forceer.e) e = forceer.e; while (v <= 40 && !past(v, e)) v++; if (!forceer && v > 9) { e = 'L'; v = 1; while (v <= 40 && !past(v, e)) v++; } if (v > 40) return null;
    const cap = ruimte(v, e), B = []; const zet = (w, n) => { for (let i = n - 1; i >= 0; i--) B.push(w >> i & 1); }; zet(4, 4); zet(b.length, v > 9 ? 16 : 8); b.forEach(x => zet(x, 8)); zet(0, Math.min(4, 8 * cap - B.length)); while (B.length % 8) B.push(0);
    const D = []; for (let i = 0; i < B.length; i += 8) D.push(parseInt(B.slice(i, i + 8).join(''), 2)); for (let p = 0xec; D.length < cap; p ^= 0xec ^ 0x11) D.push(p);
    const nb = BL[e][v], ne = EC[e][v], tot = ruw(v), kort = nb - tot % nb, len = Math.floor(tot / nb), X = []; for (let i = 0, k = 0; i < nb; i++) { const d = D.slice(k, k + len - ne + (i < kort ? 0 : 1)); k += d.length; X.push([d, rest(d, ne)]); }
    const U = []; for (let i = 0; i <= len - ne; i++) for (const [d] of X) if (i < d.length) U.push(d[i]); for (let i = 0; i < ne; i++) for (const [, r] of X) U.push(r[i]);
    const N = v * 4 + 17, M = Array.from({ length: N }, () => new Uint8Array(N)), F = Array.from({ length: N }, () => new Uint8Array(N)); const vast = (x, y, w) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = w ? 1 : 0; F[y][x] = 1; } };
    for (let i = 0; i < N; i++) { vast(6, i, i % 2 === 0); vast(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); vast(cx + x, cy + y, d !== 2 && d !== 4); }
    if (v > 1) { const n = Math.floor(v / 7) + 2, st = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, P = [6]; for (let p = N - 7; P.length < n; p -= st) P.splice(1, 0, p); P.forEach((cx, i) => P.forEach((cy, j) => { if (!i && !j || !i && j === n - 1 || i === n - 1 && !j) return; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) vast(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
    const vorm = m => { const d = (e === 'L' ? 1 : 0) << 3 | m; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const w = (d << 10 | r) ^ 0x5412, q = i => w >> i & 1; for (let i = 0; i < 6; i++) vast(8, i, q(i)); vast(8, 7, q(6)); vast(8, 8, q(7)); vast(7, 8, q(8)); for (let i = 9; i < 15; i++) vast(14 - i, 8, q(i)); for (let i = 0; i < 8; i++) vast(N - 1 - i, 8, q(i)); for (let i = 8; i < 15; i++) vast(8, N - 15 + i, q(i)); vast(8, N - 8, 1); };
    vorm(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const w = v << 12 | r; for (let i = 0; i < 18; i++) { const q = w >> i & 1, a = N - 11 + i % 3, c = Math.floor(i / 3); vast(a, c, q); vast(c, a, q); } }
    let i = 0; for (let re = N - 1; re > 0; re -= 2) { if (re === 6) re = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const x = re - j, y = (re + 1 & 2) === 0 ? N - 1 - k : k; if (!F[y][x] && i < U.length * 8) { M[y][x] = U[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
    const MA = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const draai = m => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && !MA[m](x, y)) M[y][x] ^= 1; };
    const straf = () => { let s = 0, zw = 0; for (let k = 0; k < 2; k++) for (let y = 0; y < N; y++) { let r = 0, w = -1, t = ''; for (let x = 0; x < N; x++) { const q = k ? M[x][y] : M[y][x]; t += q; if (q === w) { r++; if (r === 5) s += 3; else if (r > 5) s++; } else { w = q; r = 1; } } t = '0000' + t + '0000'; for (let p = t.indexOf('1011101'); p >= 0; p = t.indexOf('1011101', p + 1)) { if (t.substr(p - 4, 4) === '0000') s += 40; if (t.substr(p + 7, 4) === '0000') s += 40; } } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { zw += M[y][x]; if (x < N - 1 && y < N - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; } return s + Math.floor(Math.abs(zw * 20 - N * N * 10) / (N * N)) * 10; };
    let be = forceer && forceer.m !== undefined ? forceer.m : -1; if (be < 0) { let laag = 1e9; for (let m = 0; m < 8; m++) { draai(m); vorm(m); const s = straf(); if (s < laag) { laag = s; be = m; } draai(m); } } draai(be); vorm(be); return M;
  }
  const svg = tekst => { const M = maak(tekst); if (!M) return ''; const n = M.length; return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="Qr-code"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}H-4z"/><path fill="#000" shape-rendering="crispEdges" d="${M.map((r, y) => { let d = ''; for (let x = 0; x < n; x++) if (r[x]) { let w = 1; while (x + w < n && r[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } return d; }).join('')}"/></svg>`; };
  R.QR = { maak, svg };
})(typeof module !== 'undefined' ? module.exports : self);
