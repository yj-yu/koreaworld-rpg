// Granite crags of regional mountains: the satellite class decodes, tiles agree on their shared edge, only wild land high up changes, mapped peaks are rock
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PLACES, place, decode, crag, paint } from '../public/app-ext/crags.js';
const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin, dir = new URL('../public/data/nature/', import.meta.url);
assert.deepEqual(readdirSync(dir).filter(f => f.startsWith('crags-')).map(f => f.slice(6, -5)).sort(), Object.keys(PLACES).sort());
const stream = readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
for (const [k, [a, b, c, d]] of Object.entries(PLACES)) {
  const D = decode(JSON.parse(readFileSync(new URL(`crags-${k}.json`, dir)))), n = 105; assert.equal(D.s.length, D.nx * D.nz); assert(D.x % 10 === 0 && D.z % 10 === 0, 'on the grid of the terrain');
  assert(a * 1000 <= D.x && b * 1000 <= D.z && c * 1000 + 1020 >= D.x + D.nx * 10 && d * 1000 + 1020 >= D.z + D.nz * 10, 'the tiles hold the whole place'); assert.equal(place(a, b), k); assert.equal(place(a - 1, b), undefined);
  for (let q = 0; q < D.s.length; q += 7) { const [up, kind] = crag(D, q % D.nx, Math.floor(q / D.nx)); assert(up >= 0 && up < 50 && [0, 5, 12].includes(kind)); }
  const tile = (tx, tz, kind = 1, y = D.low + 100) => { const h = new Float32Array(n * n).fill(y), v = new Uint8Array(n * n).fill(kind); paint(D, tx * 1000 - 20, tz * 1000 - 20, n, 10, h, v); return { h, v }; };
  const count = new Map(); D.s.forEach((v, q) => { if (v > 3) { const at = Math.floor((D.x + q % D.nx * 10) / 1000) + ',' + Math.floor((D.z + Math.floor(q / D.nx) * 10) / 1000); count.set(at, (count.get(at) || 0) + 1); } });
  const [tx, tz] = [...count].filter(([t]) => place(...t.split(',').map(Number))).sort((p, q) => q[1] - p[1])[0][0].split(',').map(Number), A = tile(tx, tz), B = tile(tx + 1, tz);
  for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { assert.equal(A.h[j * n + 100 + i], B.h[j * n + i], 'seam of two tiles'); assert.equal(A.v[j * n + 100 + i], B.v[j * n + i]); }
  assert(A.v.includes(12) && A.v.includes(5), k); for (const s of [3, 11, 0]) { const t = tile(tx, tz, s); assert(t.v.every(v => v === s) && t.h.every(v => v === D.low + 100), 'water, fields and towns stay'); }
  assert(tile(tx, tz, 1, D.low - 1).h.every(v => v === D.low - 1), 'low ground stays');
}
{ // mapped peaks of Wolchulsan (OpenStreetMap) have rock beside them
  const D = decode(JSON.parse(readFileSync(new URL('crags-wolchulsan.json', dir))));
  for (const [t, la, lo] of [['Gujeongbong', 34.76165, 126.69396], ['Hyangnobong', 34.75923, 126.69344], ['Dalgubong', 34.76276, 126.71298], ['Maebong', 34.76717, 126.71263], ['Janggunbong', 34.77257, 126.7113]]) {
    const i = Math.round(((lo - O.lon) * O.kx - D.x) / 10), j = Math.round(((O.lat - la) * O.kz - D.z) / 10); let top = 0; for (let a = -6; a < 7; a++) for (let b = -6; b < 7; b++) top = Math.max(top, crag(D, i + a, j + b)[0]); assert(top > 10, `${t}: ${top}`);
  }
}
assert(stream.includes("'./crags.js'")); console.log(`[PASS] crags: ${Object.keys(PLACES).join(', ')}`);
