// The added lots of Myeongdong: free of the chunk buildings, of the lanes and of each other, and the rules of the samples.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { decodeChunk } from '../src/chunk-decode.js';
import { LOTS, BEAUTY, LIPS, wallOf, onLot, openNow, feel, lipOf, sheets, heightOf } from '../public/sites/myeongdong-alley-rules.js';

const grid = (l, f) => { const c = Math.cos(l.yaw), s = Math.sin(l.yaw); for (let i = -9; i <= 9; i++) for (let k = -9; k <= 9; k++) { const a = i / 18 * l.w, d = k / 18 * l.d; f(l.x + a * c + d * s, l.z - a * s + d * c); } };
LOTS.forEach((l, i) => { grid(l, (x, z) => LOTS.forEach((m, j) => assert(i === j || !onLot(m, x, z, -.12), `lots ${i} and ${j}`))); assert(heightOf(l) < 25 && l.shops); });
for (const l of LOTS) for (const k of 'nsew') { const w = wallOf(l, k), m = [w.ax + w.rx * w.len / 2, w.az + w.rz * w.len / 2]; assert(onLot(l, m[0] - w.nx * .1, m[1] - w.nz * .1) && !onLot(l, m[0] + w.nx * .1, m[1] + w.nz * .1)); assert(Math.abs(w.rx * w.nx + w.rz * w.nz) < 1e-9); assert(w.rx * w.nz - w.rz * w.nx > .99, 'right hand side of someone facing the wall'); }

// against the real chunks where they are at hand (a sparse checkout has none)
const dir = process.env.CHUNKS || new URL('../public/chunks', import.meta.url).pathname;
if (fs.existsSync(dir + '/c_1_0.bin')) {
  const P = [], R = []; for (const k of ['0_0', '1_0', '0_1', '1_1']) { let b = fs.readFileSync(`${dir}/c_${k}.bin`); if (b[0] === 31) b = zlib.gunzipSync(b); const c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); P.push(...c.buildings.map(q => q.pts)); R.push(...c.roads); }
  const hit = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const seg = (p, i, x, z) => { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z); };
  const close = P.filter(p => p[0] > 430 && p[0] < 740 && p[1] > 270 && p[1] < 640);
  LOTS.forEach((l, n) => { const own = close.filter(p => hit(p, l.x, l.z)); if (own.length) return; // filled by a later chunk: the module leaves it out
    grid(l, (x, z) => { assert(!close.some(p => hit(p, x, z)), `lot ${n} inside a building`); for (const r of R) for (let i = 0; i + 3 < r.pts.length; i += 2) assert(seg(r.pts, i, x, z) > r.w / 2, `lot ${n} on a lane`); }); });
}
for (const b of BEAUTY) assert(LOTS[b.lot].shops.includes(b.side));
assert(openNow(12) && !openNow(9) && !openNow(23)); assert(sheets(22) > sheets(20.5) && sheets(20.5) > sheets(12)); assert.equal(new Set([0, 1, 2, 3, 4, 5, 6].map(lipOf)).size, LIPS.length);
for (const g of ['mask', 'cream', 'lip']) for (let month = 1; month < 13; month++) for (const weather of ['clear', 'rain', 'snow', 'storm']) for (const hour of [11, 22]) assert(feel(g, { month, weather, hour, day: month }).length > 8);
assert.notEqual(feel('mask', { month: 7 }), feel('mask', { month: 1 })); assert.notEqual(feel('cream', { month: 5 }), feel('cream', { month: 12 }));
console.log('site-myeongdong-alley ok');
