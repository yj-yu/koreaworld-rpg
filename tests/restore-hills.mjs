// Hills that a filter had shaved off the ground of Seoul (scripts/restore-hills.mjs): the step is done, the top is level, no road on the side is a cliff.
// Run: node tests/restore-hills.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
const U = f => new URL('../' + f, import.meta.url), read = f => new Uint8Array(fs.readFileSync(U('public/chunks/' + f))).buffer, T = {};
const H = (x, z) => { const a = Math.floor(x / 1000), b = Math.floor(z / 1000), t = T[a + '_' + b] ??= decodeTerrainTile(read(`height_${a}_${b}.bin`), true), u = (x - t.x0) / 10, v = (z - t.z0) / 10, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = j * t.n + i, h = t.heights; return (h[o] * (1 - p) + h[o + 1] * p) * (1 - q) + (h[o + t.n] * (1 - p) + h[o + t.n + 1] * p) * q; };
const run = spawnSync(process.execPath, [fileURLToPath(U('scripts/restore-hills.mjs')), '--check'], { encoding: 'utf8' }); assert.equal(run.status, 0, run.stdout + run.stderr);
// Haneul Park: field, lookout and the spot of the old 108 m pillar are one level top above the city at its foot
for (const [x, z] of [[-8104, 11], [-7990, -10], [-8300, -250], [-8000, -150], [-8200, -100], [-8400, -200]]) { const h = H(x, z); assert.ok(h > 94 && h < 99, `Haneul Park at ${x}, ${z}: ${h.toFixed(1)} m`); }
// hills given by middle and radius: each has a top again, near the source and no cliff is left (Umyeonsan had steps of 51 m between two points 10 m apart)
for (const [id, x, z, r, lo, hi] of [['Ujangsan', -11793, 1484, 500, 80, 105], ['Baebongsan', 7612, -1686, 300, 90, 115], ['Godeoksan', 14976, 245, 500, 75, 110], ['Maebongsan', 5886, 8456, 400, 75, 105], ['Yongwangsan', -9010, 2664, 380, 60, 85], ['Eungbongsan', 4528, 2026, 280, 70, 100], ['Umyeonsan east', 4708, 9651, 450, 85, 135], ['Onsu', -14158, 7616, 520, 80, 130], ['Hangdong', -14157, 10352, 420, 60, 110],
  // second batch
  ['Seodalsan north-east ridge', 300, 7450, 250, 75, 105], ['Segok Park', 10480, 10690, 400, 80, 105], ['Chihyeonsan', -14230, -1650, 340, 60, 80], ['Gaehwasan north', -15320, -2400, 250, 75, 95], ['Ilwon', 10000, 8760, 480, 65, 90], ['Maebongsan Sangam', -7430, -720, 280, 70, 95], ['Seoripul', 2660, 7690, 250, 75, 95], ['Choansan', 6770, -7600, 300, 90, 115], ['Iljasan south', 15080, 4760, 300, 75, 105], ['Suseo', 10760, 9250, 340, 70, 95]]) { let m = 0, steep = 0; for (let a = -r; a <= r; a += 10) for (let b = -r; b <= r; b += 10) if (a * a + b * b < r * r) { const h = H(x + a, z + b); m = Math.max(m, h); steep = Math.max(steep, Math.abs(H(x + a + 10, z + b) - h) / 10); } console.log(`[info] ${id}: top ${m.toFixed(0)} m, steepest ${steep.toFixed(2)}`); assert.ok(m > lo && m < hi && steep < 1.7, `${id}: top ${m.toFixed(1)} m, steepest ${steep.toFixed(2)}`); }
assert.ok(H(-8020, 380) < 30 && H(-7620, 20) < 30, 'foot of the hill');
// houses of the second batch stand on terraces: the oil tanks of Sangam and the school under the Seodalsan ridge do not sink into the slope
for (const [x, z, r] of [[-7384, -618, 8], [-7541, -620, 8], [-7461, -654, 8], [-58, 7874, 14]]) { const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => H(x + a, z + b)), d = Math.max(...h) - Math.min(...h); assert.ok(d < 3.5, `terrace at ${x}, ${z}: ${d.toFixed(1)} m of fall`); }
let worst = 0, n = 0;
for (const c of ['-17_-2', '-17_-1', '-17_0', '-18_-1', '-16_-1', '-16_0', '-17_-1']) for (const r of decodeChunk(read(`c_${c}.bin`)).roads) {
  if (r.c === 7) continue; const p = r.pts;
  for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), x = p[i], z = p[i + 1]; if (l < 8 || H(x, z) < 45 || x < -8480 || x > -7780 || z < -540 || z > 260) continue; n++; worst = Math.max(worst, Math.abs(H(x, z) - H(p[i - 2], p[i - 1])) / l); }
}
assert.ok(n > 40 && worst < .24, `${n} road pieces on the hill, steepest ${worst.toFixed(2)}`);
// Naksan is one long ridge under the city wall: no row of pillars (it fell 33 m within 20 m), high in the middle, down to the city at both ends
{ const R = [2559, -2004, 2571, -1941, 2581, -1893, 2591, -1862, 2588, -1840, 2573, -1809, 2563, -1789, 2555, -1768, 2559, -1743, 2570, -1724, 2609, -1691, 2646, -1656, 2680, -1624, 2713, -1572, 2690, -1400, 2690, -1200, 2700, -1000, 2710, -850]; let top = 0, fall = 0; const g = [];
  for (let i = 2; i < R.length; i += 2) { const l = Math.hypot(R[i] - R[i - 2], R[i + 1] - R[i - 1]), m = Math.ceil(l / 10); for (let k = 0; k < m; k++) g.push(H(R[i - 2] + (R[i] - R[i - 2]) * k / m, R[i - 1] + (R[i + 1] - R[i - 1]) * k / m)); }
  for (let i = 0; i < g.length; i++) { top = Math.max(top, g[i]); if (i > 1) fall = Math.max(fall, Math.abs(g[i] - g[i - 2])); } console.log(`[info] Naksan along the wall: top ${top.toFixed(0)} m, largest step in 20 m ${fall.toFixed(1)} m`);
  assert.ok(top > 104 && top < 125 && fall < 12.5 && g[0] > 63 && g.at(-1) < 60, `Naksan: top ${top.toFixed(1)}, step ${fall.toFixed(1)}, ends ${g[0].toFixed(1)} ${g.at(-1).toFixed(1)}`); }
console.log(`[PASS] restored hills: Haneul Park top level, ${n} road pieces, steepest ${(worst * 100).toFixed(0)}%`);
