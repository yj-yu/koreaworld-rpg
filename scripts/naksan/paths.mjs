// Roads and paths along the wall (city tiles). The map's lines ran on the wall itself for 150 m, because the wall was missing in it:
//   inside, the lane keeps 6.4 m and the soil path 2.6 m off the middle of the wall; outside, the road and the brick path keep 8 m or more.
//   Distances read by eye off the aerial picture and the road view of July 2026 (Kakao Map, looked at only): about 0.5 m. Numbers, widths and joins of the roads stay.
//   node scripts/naksan/paths.mjs [--check]     run it on the map's own tiles until --check is content (twice); it allows 2.5 m at the bends
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';
import { LENGTH, at, where } from './line.mjs';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const CHECK = process.argv.includes('--check'), TILES = ['5_-4', '5_-3', '5_-2', '4_-3'], sha = b => createHash('sha256').update(b).digest('hex'), key = (x, z) => x.toFixed(1) + ',' + z.toFixed(1), r = v => Math.round(v * 10) / 10;
const inside = { lane: -6.4, path: -2.6 }, outside = { lane: 8.4, path: 8 };
// The dirt paths used to cross the park steps diagonally. Move both
// copies of the south junction on the tile edge. Widths, the through
// routes and all external connections stay the same. Positions estimated
// from the stair footprints. Sample the centre of the upper landings.
const landings = new Map([
  [key(2534.4, -1535.3), [2528, -1535]],
  [key(2543.5, -1527), [2539.7, -1531.5]],
  [key(2570.6, -1505), [2566.8, -1504]],
  [key(2571.8, -1500.7), [2568.5, -1500.7]],
  [key(2572.6, -1495.5), [2572, -1494]],
]);
/** Where a point of a road belongs: same metre of the wall, only farther from it */
function place(c, x, z) {
  if (c === 7) {
    const q = landings.get(key(x, z));
    if (q) return q;
  }
  const { s, d } = where(x, z); if (s < 6 || s > LENGTH - 18 || Math.abs(d) > 9) return null;
  const lane = c < 6; let to = d;
  if (lane) { if (d < 4) to = Math.min(d, inside.lane); else to = Math.max(d, outside.lane); }
  else if (s < 110) return null;          // the paths at the top cross the wall's end on purpose
  else if (d < 3.4) to = Math.min(d, inside.path); else to = Math.max(d, outside.path);
  if (Math.abs(to - d) < (CHECK ? 2.5 : .7)) return null;
  const p = at(s, to); return [r(p.x), r(p.z)];
}
const tiles = TILES.map(k => { const file = `public/chunks/c_${k}.bin`, src = readFileSync(file), dec = decodeChunk(Uint8Array.from(src).buffer); return { k, file, src, ...dec }; }), moved = new Map(); let n = 0;
const enc = t => Buffer.from(encodeChunk(t.tx, t.tz, t.buildings, t.roads));
// The lane from Yulgok-ro 19-gil round the loop up to Ihwa is one line on the map, marked as a bridge for its whole 420 m, so a viaduct ran over the village.
// It lies on the slope (road view of July 2026 beside the loop). Found by its class and first point.
const GROUND = [['5_-3', 4, 2485.7, -1092.1], ['4_-3', 4, 2457, -1072]]; let bridges = 0;
for (const t of tiles) {
  assert.ok(t.src.equals(enc(t)), 'the tile would lose something');
  for (const [k, c, x, z] of GROUND) if (t.k === k) { const r = t.roads.filter(r => r.c === c && Math.hypot(r.pts[0] - x, r.pts[1] - z) < 1.5); assert.equal(r.length, 1, 'the lane of the loop'); if (r[0].flags) { bridges++; r[0].flags = 0; } }
  for (const road of t.roads) {
    if (road.c < 5 || road.c > 7 || road.flags & 3) continue; const P = Array.from(road.pts, r), near = []; for (let i = 0; i < P.length; i += 2) near.push(place(road.c, P[i], P[i + 1]));
    // long straight pieces cut the bends of the wall: a point every 12 m where the line is touched
    const out = [];
    for (let i = 0; i < P.length; i += 2) {
      const q = near[i / 2]; if (q && Math.hypot(q[0] - P[i], q[1] - P[i + 1]) > .3) { moved.set(key(P[i], P[i + 1]), q); n++; }
      out.push(...(q || [P[i], P[i + 1]])); if (i + 2 >= P.length) break;
      const L = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]), m = Math.floor(L / 12); if (m < 1) continue;
      for (let j = 1; j <= m; j++) { const u = j / (m + 1), x = P[i] + (P[i + 2] - P[i]) * u, z = P[i + 1] + (P[i + 3] - P[i + 1]) * u, e = place(road.c, x, z); if (e) { out.push(...e); n++; } }
    }
    road.pts = Float32Array.from(out);
  }
}
// roads that end on a moved point come along
for (const t of tiles) for (const road of t.roads) for (const i of [0, road.pts.length - 2]) { const q = moved.get(key(road.pts[i], road.pts[i + 1])); if (q) { road.pts[i] = q[0]; road.pts[i + 1] = q[1]; } }
if (CHECK) { assert.equal(bridges, 0); assert.equal(n, 0, `${n} points to move: run without --check`); console.log('paths keep off the wall'); process.exit(); }
let list = readFileSync('public/chunks/manifest.json', 'utf8'), arch = readFileSync('public/data/arch-map/index.json', 'utf8'), total = 0;
for (const t of tiles) {
  const out = enc(t); if (out.equals(t.src)) continue; const head = `"file":"c_${t.k}.bin","bytes":`, inst = `public/data/arch-inst/${t.k}.bin`, bytes = readFileSync(inst), was = sha(t.src), to = sha(out);
  assert.equal(list.split(head + t.src.length).length, 2); list = list.replace(head + t.src.length, head + out.length); total += out.length - t.src.length;
  assert.equal(arch.split(was).length, 2); arch = arch.replace(was, to); assert.equal(bytes.toString('hex', 16, 48), was); bytes.write(to, 16, 'hex');
  writeFileSync(t.file, out); writeFileSync(inst, bytes);
}
if (total) list = list.replace(/"totalChunkBytes":(\d+)/, (_, v) => `"totalChunkBytes":${+v + total}`);
writeFileSync('public/chunks/manifest.json', list); writeFileSync('public/data/arch-map/index.json', arch); console.log(n, 'points moved,', bridges, 'bridges laid on the ground');
