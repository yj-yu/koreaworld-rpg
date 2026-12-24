#!/usr/bin/env node
/**
 * paint-han-revetment.mjs, paint the waterline of the Han River (and other wide rivers) as a stone revetment band (cover 6).
 *
 * Problem: in the riverside parks (반포, 여의도, 뚝섬 ...) the lawn ran straight into the water. The real banks of the Han in Seoul
 *   are almost everywhere a built revetment (호안): concrete steps, stone blocks or riprap between the park and the water line.
 * Source: only the existing terrain tiles (water = cover 3 from the DEM build). Width and material are an estimate
 *   (one 10 m vertex row, drawn as granite cover 6); it is not measured per bank.
 * Rule (deterministic, idempotent):
 *   - One world grid from every height tile (halo copies are the same world vertex).
 *   - Wide water: a water vertex at least 40 m from any land vertex (the river is at least about 80 m wide there).
 *   - A land vertex next to water (8 neighbours) and within 70 m of wide water becomes cover 6 if its cover is
 *     0 urban, 1 forest, 2 grass, 8 sand, 11 farmland or 12 bare. Wetland (10), schools, campus and water stay as they are.
 *   - Kept natural: 밤섬 (a protected wetland island with natural banks).
 *   - Kept natural: the shores of lakes and ponds (lib/still-water.mjs), green in satellite pictures.
 *   - Heights are never changed. Only cover bytes of the tile files that hold the vertex (halo copies included).
 *     The overview (80 to 100 m fallback) is unchanged.
 * Order: after smooth-stream-banks (it reads water cover only, so the order is only for clarity), before bakes that read cover.
 * Usage: node scripts/paint-han-revetment.mjs [--check]   (--check: exit 1 if anything would change)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { stillShores } from './lib/still-water.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const CHECK = process.argv.includes('--check');
const CELL = 10, WIDE = 4, NEAR_WIDE = 7, PAINT = new Set([0, 1, 2, 8, 11, 12]);
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
const wx = lon => (lon - O.lon) * O.kx, wz = lat => (O.lat - lat) * O.kz;
const KEEP = [[wx(126.912), wz(37.5435), wx(126.938), wz(37.5355)]]; // 밤섬 [x0, z0, x1, z1]

const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const tiles = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort().map(f => {
  const d = decodeTerrainTile(buf(path.join(DIR, f)));
  if (d.cell !== CELL) throw new Error(`${f}: cell ${d.cell} is not ${CELL}`);
  return { f, d, ch: 0 };
});
let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity;
for (const { d } of tiles) { gx0 = Math.min(gx0, d.x0); gz0 = Math.min(gz0, d.z0); gx1 = Math.max(gx1, d.x0 + (d.n - 1) * CELL); gz1 = Math.max(gz1, d.z0 + (d.n - 1) * CELL); }
const nx = Math.round((gx1 - gx0) / CELL) + 1, nz = Math.round((gz1 - gz0) / CELL) + 1, N = nx * nz;
const Y = new Float32Array(N), C = new Uint8Array(N).fill(255); // a halo copy that is not 6 wins, so a merge that kept the paint in only some copies is repainted everywhere
for (const { d } of tiles) {
  const oi = Math.round((d.x0 - gx0) / CELL), oj = Math.round((d.z0 - gz0) / CELL);
  for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) { const g = (oj + j) * nx + oi + i; Y[g] = d.heights[j * d.n + i]; const c = d.cover[j * d.n + i]; if (C[g] === 255 || C[g] === 6) C[g] = c; }
}

function chamfer(seed) {
  const D = new Float32Array(N).fill(1e9);
  for (let g = 0; g < N; g++) if (seed(g)) D[g] = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const g = j * nx + i; let d = D[g];
    if (i > 0) d = Math.min(d, D[g - 1] + 1);
    if (j > 0) { d = Math.min(d, D[g - nx] + 1); if (i > 0) d = Math.min(d, D[g - nx - 1] + 4 / 3); if (i < nx - 1) d = Math.min(d, D[g - nx + 1] + 4 / 3); }
    D[g] = d;
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const g = j * nx + i; let d = D[g];
    if (i < nx - 1) d = Math.min(d, D[g + 1] + 1);
    if (j < nz - 1) { d = Math.min(d, D[g + nx] + 1); if (i < nx - 1) d = Math.min(d, D[g + nx + 1] + 4 / 3); if (i > 0) d = Math.min(d, D[g + nx - 1] + 4 / 3); }
    D[g] = d;
  }
  return D;
}
const isW = g => C[g] === 3;
const toLand = chamfer(g => C[g] !== 3 && C[g] !== 255);
const toWide = chamfer(g => isW(g) && toLand[g] >= WIDE);
const toWater = chamfer(isW);

const { shore } = stillShores({ cover: C, height: Y, nx, nz, x0: gx0, z0: gz0, cell: CELL, O });

const paint = new Set();
let keptNat = 0;
for (let g = 0; g < N; g++) {
  if (!PAINT.has(C[g]) || toWater[g] > 1.5 || toWide[g] > NEAR_WIDE || shore[g]) continue;
  const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL;
  if (KEEP.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) { keptNat++; continue; }
  paint.add(g);
}
for (const t of tiles) {
  const { d } = t, oi = Math.round((d.x0 - gx0) / CELL), oj = Math.round((d.z0 - gz0) / CELL);
  for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) {
    const q = j * d.n + i;
    if (d.cover[q] !== 6 && paint.has((oj + j) * nx + oi + i)) { d.cover[q] = 6; t.ch++; }
  }
}
const changed = tiles.filter(t => t.ch);
console.log(`[han-revetment] ${paint.size} waterline vertices on wide rivers, kept natural ${keptNat}, tiles ${changed.length}`);
if (CHECK) process.exit(changed.length ? 1 : 0);
for (const t of changed) {
  const m = /^height_(-?\d+)_(-?\d+)\.bin$/.exec(t.f), d = t.d;
  fs.writeFileSync(path.join(DIR, t.f), Buffer.from(encodeTerrainTile({ tx: +m[1], tz: +m[2], cell: d.cell, n: d.n, halo: d.halo, heights: d.heights, cover: d.cover })));
}
