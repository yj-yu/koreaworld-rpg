// V47 construction site vehicles stand on the hard ground the game draws (gpu-a shots-1213-b.md section 1: a crane on the grass beside a
//   site's gravel pad near Gimhae, a mixer on a lawn between offices in Sejong). Outside Seoul the ground is ESA WorldCover drawn on the
//   10 m terrain grid (scripts/lib/korea-landcover.mjs, a copy of the src/korea-stream.js vote): every body point of every site-veh
//   (dump, excavator) and site-big (mixer, crane) vehicle outside Seoul chunks has built-up (0), bare (12) or no-data ground at all 4 grid
//   vertices around it; none of the vehicles near the two photographed spots is left on grass. Counts stay in the hundreds per kind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { hardGround, groundAt } from '../scripts/lib/korea-landcover.mjs';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin, xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const read = D => { const rows = []; for (const f of fs.readdirSync(path.join('public/data', D))) {
  const m = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fs.readFileSync(path.join('public/data', D, f));
  for (let i = 0, n = b.readUInt32LE(4); i < n; i++) { const o = 8 + i * 6; rows.push({ x: +m[1] * 6000 + b.readUInt16LE(o) * .15, z: +m[2] * 6000 + b.readUInt16LE(o + 2) * .15, yaw: b[o + 4] * Math.PI / 128, k: b[o + 5] }); }
} return rows; };
const all = [...read('site-veh'), ...read('site-big')], inSeoul = (x, z) => !!manifest.chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)];
// [kind]: [half length, half width] as in scripts/bake-site-vehicles.mjs
const SZ = { 7: [4, 1.25], 8: [2.6, 1.1], 12: [4.9, 1.25], 13: [4.8, 2.6] }, count = {};
let bad = 0, n = 0;
for (const c of all) {
  count[c.k] = (count[c.k] || 0) + 1;
  if (inSeoul(c.x, c.z)) continue;
  n++;
  const [L, W] = SZ[c.k], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), pts = [[c.x, c.z]];
  for (const a of [L, 0, -L]) for (const s of [W, -W]) pts.push([c.x + fx * a + fz * s, c.z + fz * a - fx * s]);
  if (pts.some(([px, pz]) => !inSeoul(px, pz) && !hardGround(px, pz))) bad++;
}
console.log(`[info] ${n} regional site vehicles checked; on drawn grass, forest, farmland or wetland: ${bad}; counts ${JSON.stringify(count)}`);
assert.equal(bad, 0, 'regional site vehicles on hard ground');
assert.ok(count[7] > 1000 && count[8] > 1000 && count[12] > 400 && count[13] > 400, 'still hundreds of each kind');
for (const [name, la, lo] of [['Gimhae', 35.15257, 128.88593], ['Sejong', 36.49721, 127.33235]]) {
  const [x, z] = xz(la, lo), near = all.filter(c => Math.hypot(c.x - x, c.z - z) < 150);
  const soft = near.filter(c => groundAt(c.x, c.z).some(g => g !== 0 && g !== 12 && g !== 255));
  console.log(`[info] ${name}: ${near.length} site vehicles within 150 m, ${soft.length} on drawn soft ground`);
  assert.equal(soft.length, 0, `${name}: none on grass`);
}
console.log(`[PASS] site vehicle ground: all ${n} regional construction site vehicles stand on drawn built-up or bare ground`);
