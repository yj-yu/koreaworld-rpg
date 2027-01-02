#!/usr/bin/env node
// Buildings of the Han river parks -> public/data/hangang-park-houses.json for public/hanriver/park-houses.js
// Source: data/hangang/park-houses.json (place, size, kind), the ground of the terrain tiles, the paths and roads of the chunks (OpenStreetMap, ODbL).
// The door looks to the long side with a path or road nearest: an ESTIMATE. The floor lies at the ground before the door, the foot goes down to the lowest ground
// under the walls: a house on a slope stands in the bank with its back.
// Output: houses: [x, z, ux, uz, half length, half width, kind, y of the floor, how far the ground falls away below it, variant, storeys], by x; the door looks along (uz, -ux).
// Run again when the terrain or the paths change. Usage: node scripts/nature/park-houses.mjs [--check]
import fs from 'node:fs';
import { decodeChunk } from '../../src/chunk-decode.js';
import { hanGround } from '../lib/han-ground.mjs';

const ROOT = new URL('../../', import.meta.url), OUT = new URL('public/data/hangang-park-houses.json', ROOT), { hypot, min, max, floor, round, ceil } = Math;
const { houses } = JSON.parse(fs.readFileSync(new URL('data/hangang/park-houses.json', ROOT), 'utf8')), { ground } = hanGround(ROOT.pathname), ways = new Map(), r = (v, n = 10) => round(v * n) / n;
const OPEN = new Set(['shell', 'disc', 'flower', 'peak', 'parasol', 'row', 'masts', 'sail', 'ring', 'pipes', 'pergola']);
const tile = (a, b) => { const k = a + '_' + b; if (!ways.has(k)) { const f = new URL(`public/chunks/c_${k}.bin`, ROOT), L = []; if (fs.existsSync(f)) { const d = fs.readFileSync(f); for (const { pts, c, w } of decodeChunk(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)).roads) if (c < 8) for (let q = 2; q < pts.length; q += 2) L.push([pts[q - 2], pts[q - 1], pts[q], pts[q + 1], w / 2]); } ways.set(k, L); } return ways.get(k); };
function toPath(x, z) { let best = 99; const a = floor(x / 500), b = floor(z / 500); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const [x0, z0, x1, z1, w] of tile(i, j)) { const dx = x1 - x0, dz = z1 - z0, t = max(0, min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); best = min(best, hypot(x - x0 - t * dx, z - z0 - t * dz) - w); } return best; }
let moved = 0; const onPath = [], rows = houses.map(({ x, z, u: [ux, uz], a, b, kind, v, f }) => {
  // off the paths and roads as the game draws them, 6 m at most
  const clear = (x, z) => { let d = 99; for (const s of [-1, -.5, 0, .5, 1]) for (const t of [-1, 0, 1]) d = min(d, toPath(x + ux * a * s - uz * b * t, z + uz * a * s + ux * b * t)); return d; };
  if (clear(x, z) < .2) { let to = null; for (let d = .5; d <= 6 && !to; d += .5) for (let k = 0; k < 16 && !to; k++) { const p = [r(x + d * Math.cos(k * Math.PI / 8)), r(z + d * Math.sin(k * Math.PI / 8))]; if (clear(...p) >= .2) to = p; } if (to) { moved++; [x, z] = to; } else onPath.push(`${kind} ${x}, ${z}`); }
  const at = (s, t) => [x + ux * s - uz * t, z + uz * s + ux * t]; // room for a ramp on the door side first, then the nearer path
  const gap = t => min(...[-1, -.5, 0, .5, 1].map(s => toPath(...at(a * s, t)))), front = gap(-b), back = gap(b), rank = d => d < 1.6 ? 200 - d : d;
  if (!OPEN.has(kind) && rank(back) < rank(front) - .5) { ux = -ux; uz = -uz; }
  let lo = Infinity, hi = -Infinity; const n = ceil(a / 2), m = ceil(b / 2); for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) { const y = ground(...at(a * i / n, b * j / m)); lo = min(lo, y); hi = max(hi, y); }
  const door = max(...[-1, -.5, 0, .5, 1].flatMap(s => [.3, 1.2].map(t => ground(...at(a * s * .9, -b - t))))), y = OPEN.has(kind) ? ground(x, z) : min(hi, door) + .03; return [x, z, ux, uz, a, b, kind, r(y, 100), r(max(.1, y - lo + .1), 100), ...(v || f ? [v || ''] : []), ...(f ? [f] : [])];
}).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
const txt = JSON.stringify({ source: 'scripts/nature/park-houses.mjs, data/hangang/park-houses.json (Overture Maps / OpenStreetMap contributors, ODbL)', houses: rows }) + '\n', same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt;
console.log(`[park-houses] ${rows.length} buildings, ground falls by ${max(...rows.map(h => h[8]))} m at most, ${moved} moved off a path, ${same ? 'current' : 'changed'}`);
if (onPath.length) console.log(`[park-houses] a path or road runs through ${onPath.length}: ${onPath.join('; ')}`);
if (process.argv.includes('--check')) process.exit(same ? 0 : 1);
fs.writeFileSync(OUT, txt);
