#!/usr/bin/env node
/**
 * paint-stream-terraces.mjs: grass instead of paving slabs on the river terraces (둔치) of Seoul (cover bytes only, runtime JS 0 B).
 *
 * Problem: the 10 m satellite land cover reads the narrow terraces between a river and the expressway or flood wall beside it as
 *   built-up (cover 0), because roads and bridges fill most of a cell. The terrain shader paves cover 0 with slabs, so people walked
 *   over a paved square down to the water of Jungnangcheon where the real bank is grass, reed and soil.
 * Rule (deterministic, a second run changes nothing):
 *   - One world grid from every height tile (halo copies are the same world vertex).
 *   - Start at the water (cover 3) of a river or stream: a connected water body longer than 900 metres (lib/river-water.mjs). Ponds and pools do not count.
 *   - Walk outward over land, at most REACH metres from the water (NARROW at a stream less than about 50 m wide, houses stand close there), and stop at every ground road for cars (class 0 to 5), at railways
 *     (ballast, cover 33), at buildings, at parking lots (14 and 16 to 31) and where the ground lies more than RISE metres above the water.
 *     A thin path or a building smaller than SMALL m2 (a toilet, a shelter) does not stop the walk.
 *   - Where that walk meets paved ground (0) the point becomes lawn without sown trees (32). Every other cover stays, among them
 *     squares and revetment (6), pitches, sand and the holes of public/data/han-parks.json (squares, pools, car parks, pitches).
 *   - Cheonggyecheon keeps its paved banks: its channel stands between walls in the middle of the city.
 *   - A point next to a car road stays paved, that strip is the pavement and the gutter.
 * Estimates, not a survey: which part of a terrace is mown grass, reed or bare soil. Real plazas the map does not list turn green too.
 * Usage: node scripts/paint-stream-terraces.mjs [--check], after paint-worldcover-seoul.py and paint-park-lawn.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { riverGrid } from './lib/river-water.mjs';

const PUB = path.resolve(import.meta.dirname, '../public'), CH = path.join(PUB, 'chunks'), CHECK = process.argv.includes('--check');
const REACH = 140, NARROW = 45, RISE = 6.5, SMALL = 220, LAWN = 32, CELL = 10;
const { min, max, ceil, floor, round, hypot, abs } = Math;
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const { origin: O } = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const { tiles, x0: gx0, z0: gz0, nx, nz, N, Y, C, river, city } = riverGrid(path.join(PUB, '..'));
const X = i => gx0 + i * CELL, Z = j => gz0 + j * CELL, I = x => (x - gx0) / CELL, J = z => (z - gz0) / CELL;

// What stops the walk (1) and what only keeps its own point as it is (2)
const wall = new Uint8Array(N), keep = new Uint8Array(N);
const sweep = (p, r, mark) => {
  for (let k = 0; k + 3 < p.length; k += 2) {
    const [ax, az, bx, bz] = [p[k], p[k + 1], p[k + 2], p[k + 3]], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    for (let j = max(0, ceil(J(min(az, bz) - r))); j <= min(nz - 1, floor(J(max(az, bz) + r))); j++) for (let i = max(0, ceil(I(min(ax, bx) - r))); i <= min(nx - 1, floor(I(max(ax, bx) + r))); i++) {
      const t = max(0, min(1, ((X(i) - ax) * dx + (Z(j) - az) * dz) / L));
      if (hypot(ax + dx * t - X(i), az + dz * t - Z(j)) <= r) mark[j * nx + i] = 1;
    }
  }
};
const fill = (rings, mark) => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of rings) for (let i = 0; i < r.length; i += 2) { x0 = min(x0, r[i]); x1 = max(x1, r[i]); z0 = min(z0, r[i + 1]); z1 = max(z1, r[i + 1]); }
  for (let j = max(0, ceil(J(z0))); j <= min(nz - 1, floor(J(z1))); j++) for (let i = max(0, ceil(I(x0))); i <= min(nx - 1, floor(I(x1))); i++) {
    let hit = false; const x = X(i), z = Z(j);
    for (const r of rings) for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if (r[a + 1] > z !== r[b + 1] > z && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) hit = !hit;
    if (hit) mark[j * nx + i] = 1;
  }
};
const area = P => { let s = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1]; return abs(s) / 2; };
for (const f of fs.readdirSync(CH).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const c = decodeChunk(buf(path.join(CH, f)));
  // half a diagonal of a cell more than the road, or a slanting road would let the walk through between two points
  for (const r of c.roads) if (r.c <= 5 && !(r.flags & RFLAG_BRIDGE)) { sweep(r.pts, max(r.w / 2 + 2, CELL * .72), wall); sweep(r.pts, r.w / 2 + 5, keep); }
  for (const b of c.buildings) { fill([b.pts], keep); if (area(b.pts) >= SMALL) { fill([b.pts], wall); sweep([...b.pts, b.pts[0], b.pts[1]], CELL * .5, wall); } }
}
for (const { h } of JSON.parse(fs.readFileSync(path.join(PUB, 'data/han-parks.json'), 'utf8')).parks) for (const r of h || []) fill([r.map((v, i) => i % 2 ? (O.lat - r[i - 1]) * O.kz : (r[i + 1] - O.lon) * O.kx)], keep);

// Wide water: within 80 m of a point that has water for 20 m all round
const wide = new Uint8Array(N), core = (q, i, j) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b <= 4 && (i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz || C[q + b * nx + a] !== 3)) return false; return true; };
for (let q = 0; q < N; q++) if (river[q] && core(q, q % nx, floor(q / nx))) for (let b = -8; b <= 8; b += 2) for (let a = -8; a <= 8; a += 2) { const p = q + b * nx + a; if (p >= 0 && p < N) wide[p] = 1; }
// Really paved in satellite pictures: [x0, z0, x1, z1]. Quays and warehouses of the Ara canal, the pool of Yeouido, the plaza of Jamsil, the taxiway of
//   Seoul Air Base and a yard at Misa
const PAVED = [[-20000, -16000, -15500, 17000], [-5230, 3480, -4900, 3790], [9430, 5250, 9690, 5470], [11990, 12000, 12330, 12900], [18200, -3080, 18520, -2800]];
for (const [x0, z0, x1, z1] of PAVED) for (let j = max(0, ceil(J(z0))); j <= min(nz - 1, J(z1)); j++) for (let i = max(0, ceil(I(x0))); i <= min(nx - 1, I(x1)); i++) keep[j * nx + i] = 1;
// Outward in rings, each point remembers the water it came from
const from = new Int32Array(N).fill(-1), lawn = [], queue = [];
for (let q = 0; q < N; q++) if (river[q]) { from[q] = q; queue.push(q); }
for (let k = 0; k < queue.length; k++) {
  const q = queue[k], w = from[q], wi = w % nx, wj = floor(w / nx);
  for (const o of [1, -1, nx, -nx]) {
    const p = q + o; if (p < 0 || p >= N || from[p] >= 0 || wall[p]) continue;
    const c = C[p], i = p % nx, j = floor(p / nx);
    if (c === 3 || c === 255 || c === 33 || c === 14 || c > 15 && c < 32 || hypot(i - wi, j - wj) * CELL > (wide[w] ? REACH : NARROW) || Y[p] - Y[w] > RISE) continue;
    if (city(p)) continue;
    from[p] = w; queue.push(p); if (c === 0 && !keep[p]) lawn.push(p);
  }
}
for (const p of lawn) C[p] = LAWN;

let files = 0;
for (const { f, d } of tiles) {
  const oi = round((d.x0 - gx0) / CELL), oj = round((d.z0 - gz0) / CELL), file = path.join(CH, f), out = fs.readFileSync(file), at = 16 + 2 * d.n * d.n; let hit = 0;
  for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) { const g = (oj + j) * nx + oi + i, o = at + j * d.n + i; if (C[g] === LAWN && out[o] === 0) { out[o] = LAWN; hit++; } }
  if (hit) { files++; if (!CHECK) fs.writeFileSync(file, out); }
}
console.log(`[stream-terraces] ${lawn.length} points (${(lawn.length / 1e4).toFixed(2)} km2) of paving become grass, ${files} tiles`);
if (CHECK && files) { console.error('Run node scripts/paint-stream-terraces.mjs'); process.exit(1); }
