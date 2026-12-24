#!/usr/bin/env node
/**
 * paint-squares-seoul.mjs, paved ground of Seoul's squares in the terrain tiles (cover bytes only, runtime JS 0 B).
 *   Input: data/overture-squares.json (scripts/fetch-overture-squares.py, OSM via Overture, ODbL), chunks.
 *   Satellite land cover read shaded or light paving as lawn, so the plaza of the Peace Gate and the one of Yeouido Park were meadows with trees.
 *   Lawn, wood, field and plain urban ground inside a square -> 6 paved square (the few asphalt ones too: worn asphalt is as light as stone from above).
 *   Only places at least two points (20 m) wide: a narrower strip would come out as a row of dots. Water, bare soil, school yards, campuses and car parks stay.
 *   Idempotent.
 * Usage: node scripts/paint-squares-seoul.mjs [--check], afterwards node scripts/build-playgrounds.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { origin: O, terrain: { template, tiles }, grid: { x0, z0, nx, nz, cell } } = read('public/chunks/manifest.json');

const inside = (x, z, rings) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};

const want = new Uint8Array(nx * nz);
for (const [, raw] of read('data/overture-squares.json').rows) {
  const rings = raw.map(r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push([(r[i] - O.lon) * O.kx, (O.lat - r[i + 1]) * O.kz]); return p; });
  const X = rings[0].map(p => p[0]), Z = rings[0].map(p => p[1]);
  const i0 = Math.max(0, Math.ceil((Math.min(...X) - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(...X) - x0) / cell));
  const j0 = Math.max(0, Math.ceil((Math.min(...Z) - z0) / cell)), j1 = Math.min(nz - 1, Math.floor((Math.max(...Z) - z0) / cell));
  const w = i1 - i0 + 1, h = j1 - j0 + 1;
  if (w < 2 || h < 2) continue;
  const hit = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) hit[j * w + i] = inside(x0 + (i0 + i) * cell, z0 + (j0 + j) * cell, rings);
  for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) {
    const q = j * w + i;
    if (hit[q] && hit[q + 1] && hit[q + w] && hit[q + w + 1]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) want[(j0 + j + b) * nx + i0 + i + a] = 6;
  }
}

const OPEN = new Set([0, 1, 2, 11, 15, 32]), was = {};
let changed = 0;
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2;
  let dirty = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gi = Math.round((tx * 1000 + (i - halo) * step - x0) / cell), gj = Math.round((tz * 1000 + (j - halo) * step - z0) / cell);
    if (gi < 0 || gj < 0 || gi >= nx || gj >= nz) continue;
    const id = want[gj * nx + gi], old = b[at + j * n + i];
    if (!id || id === old || !OPEN.has(old)) continue;
    b[at + j * n + i] = id; dirty = true; was[old] = (was[old] || 0) + 1;
  }
  if (dirty) { changed++; if (!CHECK) fs.writeFileSync(file, b); }
}
console.log(`[paint-squares-seoul] ${changed} tiles, points painted by former cover: ${JSON.stringify(was)}` + (CHECK ? ' (check)' : ''));
if (CHECK && changed) process.exit(1);
