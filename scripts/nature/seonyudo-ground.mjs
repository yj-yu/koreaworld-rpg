#!/usr/bin/env node
// Level top of Seonyudo island. The old water works stand on a flat fill behind a concrete bank, but the 10 m heights of the game carry the tops of
// trees and buildings on it (up to 19.1 m beside the river, a bare cone). This cuts what rises over the fill, nothing is raised, water and cover stay.
// Level of the fill: 11.2 m, the most common height of its upper part in the same data (ESTIMATE, not a survey).
// Usage: node scripts/nature/seonyudo-ground.mjs --check | --write [--dir=path of a copy of public/chunks]
// Afterwards: node scripts/build-bank-heights.mjs (its input are these tiles). A second run changes nothing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile, decodeTerrainOverview, encodeTerrainOverview } from '../../src/chunk-format.js';
export const LEVEL = 11.2, AREA = [-7110, 2380, -6630, 2700]; // x0, z0, x1, z1. The abutment of Yanghwa Bridge lies east of it, the west point with the power mast west
export const level = (x, z, h, cover) => cover !== 3 && x >= AREA[0] && x <= AREA[2] && z >= AREA[1] && z <= AREA[3] && x * .806 - z * .592 > -7140 && h > LEVEL ? LEVEL : h;
const arg = process.argv.slice(2), write = arg.includes('--write'); assert.ok(write !== arg.includes('--check'), 'Use --write or --check');
const dir = arg.find(a => a.startsWith('--dir='))?.slice(6) || path.resolve(import.meta.dirname, '../../public/chunks'), todo = []; let cut = 0, most = 0;
const { terrain } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../public/chunks/manifest.json')));
for (const id of terrain.tiles) {
  const [a, b] = id.split(',').map(Number); if (a * 1000 - 20 > AREA[2] || a * 1000 + 1020 < AREA[0] || b * 1000 - 20 > AREA[3] || b * 1000 + 1020 < AREA[1]) continue; // halos of the neighbours too
  const file = path.join(dir, `height_${a}_${b}.bin`), old = fs.readFileSync(file), t = decodeTerrainTile(Uint8Array.from(old).buffer); assert.ok(old.equals(Buffer.from(encodeTerrainTile(t))), file);
  let n = 0; for (let k = 0; k < t.heights.length; k++) { const x = t.x0 + k % t.n * t.cell, z = t.z0 + Math.floor(k / t.n) * t.cell, h = level(x, z, t.heights[k], t.cover[k]); if (t.heights[k] - h > .04) { n++; most = Math.max(most, t.heights[k] - h); t.heights[k] = h; } }
  if (n) { cut += n; todo.push([file, Buffer.from(encodeTerrainTile(t))]); }
}
{ const file = path.join(dir, 'terrain_overview.bin'), v = decodeTerrainOverview(fs.readFileSync(file)); let n = 0; // the 100 m overview for the distance
  for (let k = 0; k < v.heights.length; k++) { const h = level(v.x0 + k % v.nx * v.cell, v.z0 + Math.floor(k / v.nx) * v.cell, v.heights[k], v.cover?.[k]); if (v.heights[k] - h > .06) { n++; v.heights[k] = h; } } if (n) { cut += n; todo.push([file, Buffer.from(encodeTerrainOverview(v))]); } }
if (write) for (const [f, d] of todo) fs.writeFileSync(f, d);
console.log(`Seonyudo ground: ${cut} samples over ${LEVEL} m${write ? ' cut' : ''}, at most ${most.toFixed(1)} m, ${todo.length} files`);
if (!write && todo.length) process.exitCode = 1;
