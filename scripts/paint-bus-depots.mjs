#!/usr/bin/env node
/**
 * paint-bus-depots.mjs, asphalt yards of Seoul's public bus depots in the terrain tiles (cover bytes only, runtime JS 0 B).
 *   Input: public/data/bus-depots.json (outlines read by eye from satellite pictures, estimate), chunks.
 *   The land cover map had read the yards as lawn, so meadows with trees lay between the bus rows. Lawn, wood, field, bare and plain urban ground
 *   inside an outline -> 14 asphalt. Water, schools, squares, tracks and car parks stay. Idempotent.
 * Usage: node scripts/paint-bus-depots.mjs [--check], afterwards node scripts/build-playgrounds.mjs --dir public/chunks
 */
import fs from 'node:fs';
import path from 'node:path';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const { template, tiles } = read('chunks/manifest.json').terrain, OPEN = new Set([0, 1, 2, 11, 12, 15]), ASPHALT = 14;
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const lots = read('data/bus-depots.json').depots.map(d => ({ lot: d.lot, x0: Math.min(...d.lot.map(p => p[0])), x1: Math.max(...d.lot.map(p => p[0])), z0: Math.min(...d.lot.map(p => p[1])), z1: Math.max(...d.lot.map(p => p[1])) }));

let changed = 0, points = 0;
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), near = lots.filter(l => l.x1 > tx * 1000 - 50 && l.x0 < tx * 1000 + 1050 && l.z1 > tz * 1000 - 50 && l.z0 < tz * 1000 + 1050);
  if (!near.length) continue;
  const file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file), step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2;
  let dirty = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = at + j * n + i, x = tx * 1000 + (i - halo) * step, z = tz * 1000 + (j - halo) * step;
    if (OPEN.has(b[q]) && near.some(l => inside(x, z, l.lot))) { b[q] = ASPHALT; dirty++; }
  }
  if (dirty) { changed++; points += dirty; if (!CHECK) fs.writeFileSync(file, b); }
}
console.log(`[paint-bus-depots] ${points} points in ${changed} tiles` + (CHECK ? ' (check)' : ''));
if (CHECK && changed) process.exit(1);
