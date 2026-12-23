// Prepares public/data/nature/big-parks.json for public/nature/big-parks.js: the footways across the field of Haneul Park cut into
//   24 m pieces, with one bit a metre and side that says where a rope fence may stand (clear of every other way, building and the lookout ring), and
//   dry, level spots for landfill gas wells and shade huts on Haneul and Noeul Park. Input: the road, building and height chunks of the game
//   (OpenStreetMap, ODbL). Run: node scripts/nature/big-parks.mjs
import fs from 'node:fs';
import { decodeChunk, decodeTerrainTile, quadFlip, quadH } from '../../src/chunk-decode.js';
import { hash } from '../../public/nature/kit.js';

const C = new URL('../../public/chunks/', import.meta.url), read = f => { const u = new URL(f, C); return fs.existsSync(u) ? new Uint8Array(fs.readFileSync(u)).buffer : null; };
const tiles = new Map(), tile = (a, b) => { const k = a + '_' + b; if (!tiles.has(k)) { const u = read(`height_${k}.bin`); tiles.set(k, u && decodeTerrainTile(u, true)); } return tiles.get(k); };
const H = (x, z) => { const t = tile(Math.floor(x / 1000), Math.floor(z / 1000)), u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), o = j * t.n + i, h = t.heights; return quadH(h[o], h[o + 1], h[o + t.n], h[o + t.n + 1], u - i, v - j, quadFlip(h, t.cover, o, t.n)); };
const wet = (x, z) => { const t = tile(Math.floor(x / 1000), Math.floor(z / 1000)); return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] === 3; };
const roads = [], builds = [];
for (let a = -20; a <= -15; a++) for (let b = -3; b <= 1; b++) { const u = read(`c_${a}_${b}.bin`); if (!u) continue; const d = decodeChunk(u); roads.push(...d.roads); builds.push(...d.buildings); }
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, L = u * u + v * v || 1, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / L)); return Math.hypot(a + u * t - x, b + v * t - z); };
const lineD = (x, z, p, closed) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) m = Math.min(m, segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3])); if (closed) m = Math.min(m, segD(x, z, p[0], p[1], p[p.length - 2], p[p.length - 1])); return m; };
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const clear = (x, z, r) => !wet(x, z) && roads.every(w => lineD(x, z, w.pts) > w.w / 2 + r) && builds.every(b => !pip(x, z, b.pts) && lineD(x, z, b.pts, true) > r);
// tops of the two former landfill hills, inside their ring roads (read off the same map)
const HANEUL = [-8468, -215, -8335, -404, -8008, -290, -7925, -45, -8040, 105], NOEUL = [-9600, -1000, -9070, -1190, -8700, -880, -8640, -780, -8900, -500];

const seg = [], used = [];
for (const w of roads) {
  if (w.c !== 7) continue;
  const p = w.pts, cum = [0]; for (let i = 2; i < p.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const L = cum[cum.length - 1], at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = i * 2; return [p[a - 2] + (p[a] - p[a - 2]) * t, p[a - 1] + (p[a + 1] - p[a - 1]) * t]; };
  if (L < 8) continue;
  for (let s = 0; s + 6 < L; s += 24) {
    const e = Math.min(L, s + 24), mid = at((s + e) / 2); if (![at(s), mid, at(e)].every(q => pip(...q, HANEUL))) continue;
    const pts = [], m = [0, 0]; for (let q = s; q <= e + .01; q += 4) pts.push(...at(Math.min(q, L)).map(v => Math.round(v * 10)));
    for (let q = 0; q < e - s; q++) { const a = at(s + q), b = at(Math.min(L, s + q + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      [1, -1].forEach((g, k) => { const x = a[0] + nx * g * 3, z = a[1] + nz * g * 3; if (Math.hypot(x + 8104, z - 11.3) > 13 && clear(x, z, 1.3) && used.every(u => Math.hypot(u[0] - x, u[1] - z) > .8)) { m[k] |= 1 << q; used.push([x, z]); } }); }
    if (m[0] | m[1]) seg.push([...pts, ...m]);
  }
}
const spots = (poly, step, r, seed, grade) => { const o = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < poly.length; i += 2) { x0 = Math.min(x0, poly[i]); x1 = Math.max(x1, poly[i]); z0 = Math.min(z0, poly[i + 1]); z1 = Math.max(z1, poly[i + 1]); }
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) for (let k = 0; k < 12; k++) { const u = x + hash(x, z, seed + k) * step * .8, v = z + hash(x, z, seed + 50 + k) * step * .8; if (!pip(u, v, poly) || !clear(u, v, r)) continue; const h = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(q => H(u + q[0], v + q[1])); if (Math.max(...h) - Math.min(...h) > grade) continue; o.push([Math.round(u * 10) / 10, Math.round(v * 10) / 10]); break; } return o; };
const out = { source: 'game road, building and height chunks (OpenStreetMap contributors, ODbL); wells and huts are estimated spots', seg, well: [...spots(HANEUL, 105, 5, 1, .5), ...spots(NOEUL, 170, 6, 2, .6)], hut: spots(NOEUL, 260, 9, 3, .35) };
fs.writeFileSync(new URL('../../public/data/nature/big-parks.json', import.meta.url), JSON.stringify(out));
console.log(seg.length, 'path pieces', out.well.length, 'wells', out.hut.length, 'huts', JSON.stringify(out).length, 'bytes');
