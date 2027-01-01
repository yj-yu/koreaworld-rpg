#!/usr/bin/env node
/**
 * level-levee-spots.mjs: main carriageways on the 10 m ground beside the Han that fit-han-levee.mjs left with humps and pits, because the ground
 * points of the ramps crossing them were drawn in too (terrain data, runtime JS 0 B).
 * BANDS: [x, z, height, x, z, height, half width in m]. The ground points of the band become a straight grade between its two ends; the first band that
 * holds a point counts. The end heights are those of the levelled lanes there; the grade between them is an estimate.
 * --write puts the heights into data/hangang/han-levee-beds.json, every other run puts those of the bands into the tiles, so a second run changes nothing.
 * Run after fit-han-levee.mjs, before lay-han-levee.mjs. Usage: node scripts/level-levee-spots.mjs [--write] [--check]
 */
import fs from 'node:fs';
import path from 'node:path';

// Olympic-daero at the ramps of Gayang bridge: both carriageways, then the lanes beside them on the river side.
const BANDS = [[-10640, 13, 14.7, -10440, 159, 14.6, 26], [-10590, 34, 13.8, -10500, 87, 14.4, 17], [-10500, 87, 14.4, -10440, 131, 14.5, 17]];
// Yard of the flats at (10650, 3215): corners the building held on the old slope stood 3 to 5 m above the yard (20 to 21 m) and the road (16 to 18 m)
// on its two sides. An estimate between them: [x, z, height in 0.1 m].
const YARD = [[10640, 3200, 212], [10650, 3210, 195], [10640, 3210, 205], [10650, 3220, 183], [10660, 3220, 172], [10650, 3230, 172], [10650, 3200, 183],
  // and the yard of the Caelitus towers, level with their entrances where the 1 m survey begins
  [100, 5500, 175], ...[183, 183, 183, 183, 184, 184, 184, 183].map((h, i) => [110 + i * 10, 5500, h])];
const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), FILE = path.join(ROOT, 'data/hangang/han-levee-beds.json'), CHECK = process.argv.includes('--check'), { hypot, floor, round } = Math;
const J = JSON.parse(fs.readFileSync(FILE, 'utf8')), points = new Map(), beds = new Map(J.rows.flatMap(([x, z, ...h]) => h.map((v, i) => [x + i * 10 + ',' + z, v])));
for (const [a, b, ya, c, d, yb, half] of BANDS) for (let x = floor((Math.min(a, c) - half) / 10) * 10; x <= Math.max(a, c) + half; x += 10) for (let z = floor((Math.min(b, d) - half) / 10) * 10; z <= Math.max(b, d) + half; z += 10) {
  const u = c - a, v = d - b, t = ((x - a) * u + (z - b) * v) / (u * u + v * v), k = x + ',' + z;
  if (t < 0 || t > 1 || hypot(x - a - u * t, z - b - v * t) > half || points.has(k)) continue;
  points.set(k, [x, z, round((ya + (yb - ya) * t) * 10)]);
}
if (process.argv.includes('--write')) {
  for (const [k, p] of points) beds.set(k, p[2]);
  const rows = new Map(); for (const [k, v] of beds) { const [x, z] = k.split(',').map(Number); if (!rows.has(z)) rows.set(z, []); rows.get(z).push([x, v]); }
  J.rows = [...rows].sort((p, q) => p[0] - q[0]).flatMap(([z, r]) => { const out = []; let last; for (const [x, v] of r.sort((p, q) => p[0] - q[0])) { if (last !== x - 10) out.push([x, z]); out.at(-1).push(v); last = x; } return out; });
  fs.writeFileSync(FILE, JSON.stringify(J) + '\n');
}
for (const p of YARD) { points.set(p[0] + ',' + p[1], p); beds.set(p[0] + ',' + p[1], p[2]); }
let moved = 0; const tiles = new Map();
for (const [k, [x, z]] of points) for (let i = floor((x - 21) / 1000); i <= floor((x + 20) / 1000); i++) for (let j = floor((z - 21) / 1000); j <= floor((z + 20) / 1000); j++) {
  const f = path.join(DIR, `height_${i}_${j}.bin`); if (!fs.existsSync(f)) continue; if (!tiles.has(f)) tiles.set(f, { b: fs.readFileSync(f), hit: false });
  const h = beds.get(k); if (h === undefined) throw Error('no bed at ' + k); const { b } = tiles.get(f), T = { x0: b.readInt16LE(6) * 1000 - b.readUInt16LE(14) * 10, z0: b.readInt16LE(8) * 1000 - b.readUInt16LE(14) * 10, n: b.readUInt16LE(12), head: 16 }, u = (x - T.x0) / 10, v = (z - T.z0) / 10; if (u < 0 || v < 0 || u >= T.n || v >= T.n) continue;
  const at = T.head + (v * T.n + u) * 2; if (b.readInt16LE(at) !== h) { b.writeInt16LE(h, at); tiles.get(f).hit = true; moved++; }
}
if (!CHECK) for (const [f, { b, hit }] of tiles) if (hit) fs.writeFileSync(f, b);
console.log(`[levee-spots] ${moved} heights ${CHECK ? 'to move' : 'moved'}`); if (CHECK && moved) process.exit(1);
