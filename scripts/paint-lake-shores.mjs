#!/usr/bin/env node
/**
 * paint-lake-shores.mjs, green shores of Seoul's lakes and ponds in the terrain tiles (cover bytes only, runtime JS 0 B).
 *   Input: chunks. Every lake had a belt of bare stone round it (cover 6, one point, 10 to 20 m on the screen), because
 *   paint-han-revetment.mjs took it for a wide river.  Satellite pictures of
 *   Seokchon lake, the Olympic Park moat, Ilgamho, Pyeonghwa Park and five more show trees and grass down to the water.
 *   Stone that touches still water (lib/still-water.mjs) -> 2 lawn. Paved squares (lib/squares-mask.mjs) stay, rivers keep their stone banks. Idempotent.
 * Usage: node scripts/paint-lake-shores.mjs [--check], afterwards node scripts/build-playgrounds.mjs --dir public/chunks and build-han-park-trees.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { stillShores } from './lib/still-water.mjs';
import { squaresMask } from './lib/squares-mask.mjs';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const { origin: O, terrain: { template, tiles }, grid: { x0, z0, nx, nz, cell } } = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8'));

const cover = new Uint8Array(nx * nz), height = new Float32Array(nx * nz), load = [];
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2, T = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const cells = (f) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gi = Math.round((tx * 1000 + (i - halo) * step - x0) / cell), gj = Math.round((tz * 1000 + (j - halo) * step - z0) / cell); if (gi >= 0 && gj >= 0 && gi < nx && gj < nz) f(j * n + i, gj * nx + gi); } };
  cells((p, q) => { cover[q] = b[at + p]; height[q] = T.heights[p]; }); load.push({ file, b, at, cells });
}
const { shore, lakes } = stillShores({ cover, height, nx, nz, x0, z0, cell, O });
const square = squaresMask({ O, x0, z0, nx, nz, cell });
let changed = 0; const done = new Set();
for (const { file, b, at, cells } of load) {
  let dirty = false; cells((p, q) => { if (b[at + p] === 6 && shore[q] && !square[q]) { b[at + p] = 2; dirty = true; done.add(q); } });
  if (dirty) { changed++; if (!CHECK) fs.writeFileSync(file, b); }
}
console.log(`[paint-lake-shores] ${lakes} lakes, ${changed} tiles, ${done.size} points of stone to lawn` + (CHECK ? ' (check)' : ''));
if (CHECK && changed) process.exit(1);
