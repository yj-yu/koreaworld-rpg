#!/usr/bin/env node
/**
 * level-false-mounds.mjs: hills beside the Han river that are not there (terrain data only, runtime JS 0 B).
 *
 * 1. The lawn of Yeouido Hangang Park east of Mapo Bridge: eleven single height points of the 1 m survey patches stood 2 to 5 m above the lawn round them. Each became a pointed cone 15 to 25 m wide.
 *   Road view shows a gently sloping lawn there. The points are most likely heights of trees or lamp posts.
 *   Every cone is cut out (R metres round its top) and the hole is closed with the smoothest surface that meets the ground at its rim.
 *   The new surface is an ESTIMATE between surveyed heights, not a survey.
 * 2. The north bank at Godeok-Topyeong Bridge (Guri): the 10 m ground stood up to 146 m high on a spot 60 m wide, with the cycle path running over it. The
 *   surface model most likely caught the pylon. These corners take the height between the ground around them, an ESTIMATE too.
 * Order: after scripts/yeouido_meter.py, before resnap-baked-ground.mjs. Idempotent: a top that no longer stands out is left alone.
 * Usage: node scripts/level-false-mounds.mjs [--check]
 */
import fs from 'node:fs';
import { editBank } from './lib/han-meter.mjs';
import { decodeTerrainTile } from '../src/chunk-format.js';
import './lib/han-river.mjs';

const PYLON = [17960, 18060, -1690, -1610, 40]; // x, x, z, z, higher than this is no ground
const TOPS = [[-4086, 4090], [-4056, 4120], [-4047, 4146], [-4028, 4162], [-4024, 4149], [-4015, 4148], [-3987, 4196], [-3987, 4185], [-3977, 4174], [-3963, 4183], [-3941, 4208]];
const R = 14, OUT = 1, CHECK = process.argv.includes('--check'), { floor, hypot, round, cos, sin, PI, max, abs } = Math;
const files = ['-5_4', '-4_4'].map(k => new URL(`../public/chunks/height_${k}.bin`, import.meta.url)), edits = files.map(f => editBank(fs.readFileSync(f)));
// Patches are 50 m wide and share their edge points.
const spots = (x, z) => { const o = []; for (const a of x % 50 ? [0] : [0, 1]) for (const b of z % 50 ? [0] : [0, 1]) { const i = floor(x / 50) - a, j = floor(z / 50) - b; for (const { tile } of edits) { const h = tile.fine.get(i * 2048 + j); if (h) o.push([h, (z - j * 50) * 51 + x - i * 50]); } } return o; };
const at = (x, z) => { const [s] = spots(x, z); if (!s) throw Error(`no survey at ${x},${z}`); return s[0][s[1]] / 100; };
const stands = ([x, z]) => { const rim = Array.from({ length: 16 }, (_, k) => at(round(x + R * cos(k * PI / 8)), round(z + R * sin(k * PI / 8)))).sort((a, b) => a - b); return at(x, z) - rim[8]; };
const high = TOPS.filter(t => stands(t) > OUT), spire = [];
// Both tiles hold the border between them, so the corners are filled on one grid.
const tall = new Map(), ground = new Map(), tiles = ['17_-2', '18_-2'].map(k => { const f = new URL(`../public/chunks/height_${k}.bin`, import.meta.url), b = fs.readFileSync(f), t = decodeTerrainTile(b), [l, r, u, d, top] = PYLON;
  t.heights.forEach((h, q) => { const x = t.x0 + q % t.n * 10, z = t.z0 + floor(q / t.n) * 10, key = x + ',' + z; ground.set(key, h); if (x >= l && x <= r && z >= u && z <= d && h > top) tall.set(key, [x, z]); }); return { f, b, t }; });
if (tall.size) {
  for (const k of tall.keys()) ground.set(k, 15);
  for (let i = 0; i < 400; i++) for (const [k, [x, z]] of tall) { let s = 0, c = 0; for (const [a, b] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) { const h = ground.get(x + a + ',' + (z + b)); if (h !== undefined) { s += h; c++; } } ground.set(k, s / c); }
  for (const { f, b, t } of tiles) { let n = 0; for (const [k, [x, z]] of tall) { const i = (x - t.x0) / 10, j = (z - t.z0) / 10; if (i < 0 || j < 0 || i >= t.n || j >= t.n) continue; b.writeInt16LE(round(ground.get(k) * 10), 16 + (j * t.n + i) * 2); n++; } spire.push([f, b, n]); }
}
console.log(`[false-mounds] ${high.length} of ${TOPS.length} cones and ${tall.size} corners of the spire stand`);
if (CHECK) process.exit(high.length || spire.length ? 1 : 0);
for (const [f, b] of spire) fs.writeFileSync(f, b);
if (!high.length) process.exit(0);

const hole = new Map();
for (const [x, z] of TOPS) for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (hypot(a, b) < R) hole.set(x + a + ',' + (z + b), [x + a, z + b]);
const P = [...hole.values()], index = new Map(P.map(([x, z], i) => [x + ',' + z, i])), v = new Float64Array(P.length);
const side = P.map(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { const i = index.get(x + a + ',' + (z + b)); return i === undefined ? [-1, at(x + a, z + b)] : [i, 0]; }));
const rim = side.flat().filter(s => s[0] < 0).map(s => s[1]); v.fill(rim.reduce((a, b) => a + b, 0) / rim.length);
for (let n = 0, move = 1; n < 5000 && move > 1e-5; n++) { move = 0; for (let i = 0; i < v.length; i++) { let s = 0; for (const [j, h] of side[i]) s += j < 0 ? h : v[j]; const d = (s / 4 - v[i]) * 1.85; v[i] += d; move = max(move, d < 0 ? -d : d); } }
P.forEach(([x, z], i) => { for (const [h, k] of spots(x, z)) h[k] = round(v[i] * 100); });
edits.forEach((e, i) => fs.writeFileSync(files[i], e.encode()));
console.log(`[false-mounds] ${high.length} cones cut, ${P.length} points laid anew`);
