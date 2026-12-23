// V45 tow truck roof beacon reads as a light bar, not a slab in the cab colour (gpu-a shots-1212-z.md section 3), on the baked traffic pack
// (truck_1t "tow"), every vertex through the traffic shader's class test (non-TGLB path, as in tests/site-big-vehicles.mjs):
//   - the amber lenses (class 9: dim when off, orange blink with the hazard signal) are 4 segments at least 3 cm apart over at least 1.2 m,
//     raised at least 0.1 m above the cab roof (measured from the painted cab)
//   - a dark base under them (every vertex colour channel < 0.05, so the yellow tow livery times it stays dark) spans the lenses
//   - no other light classes but head (1) and tail (2) lamps; class 6 only on the shared cab roof edge (|x| = 1.2)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
globalThis.fetch = async u => { const b = fs.readFileSync(path.join(ROOT, 'public', String(u))); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { loadTrafficPack, parkedGeometry } = await import('../src/fleet/models.js');
await loadTrafficPack('models/traffic-pack.fmb');
const g = parkedGeometry('truck_1t', 'tow'), P = g.attributes.position, C = g.attributes.color, cls = {}, lens = [], black = [];
let roof = 0;
for (let i = 0; i < P.count; i++) {
  const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = C.getX(i), gg = C.getY(i), b0 = C.getZ(i), b = b0 < -0.0005 ? -b0 - 0.001 : b0, Z = 2, B = Math.abs(x) > 1.2 || Math.abs(z) > 4.8;
  const k = y > 1.5 && Math.abs(r - .62) < .03 && Math.abs(gg - .3) < .03 && b < .03 ? 9 : y > 1.5 && (Math.abs(r - .6) < .03 && gg < .03 || Math.abs(b - .55) < .03 && r < .05 && gg > .04) ? 8 : gg > .8 && r < .05 ? 5 : z < -Z && r > gg * 3 && b > gg * .6 ? 2 : z > Z * 1.1 && b > .62 && b > r * 1.1 ? 1 : B && y > 1.4 && b > .1 && gg > r * 1.7 ? 3 : y > 1.44 && Math.abs(x) < .25 && r > b * 1.8 && gg > .4 ? 4 : r > .9 && gg > .2 && gg < .45 && b < .05 ? 7 : B && y > 2.7 ? 6 : 0;
  if (k) cls[k] = (cls[k] || 0) + 1;
  if (k === 6) assert.ok(Math.abs(x) < 1.21 && Math.abs(z) <= 4.8, `class 6 off the cab at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
  if (k === 9) lens.push([x, y, z]);
  if (z > 1.2 && Math.min(r, gg, b) > .8) roof = Math.max(roof, y);
  if (z > 1.2 && Math.max(r, gg, b) < .05) black.push([x, y, z]);
}
assert.ok(!cls[3] && !cls[4] && !cls[5] && !cls[7] && !cls[8], `light classes ${JSON.stringify(cls)}`);
// segments from the lens bottom faces: each lens box gives one left and one right x there; neighbours must be apart (a dark gap)
const y0 = Math.min(...lens.map(v => v[1])), xs = [...new Set(lens.filter(v => v[1] < y0 + .005).map(v => v[0].toFixed(3)))].map(Number).sort((a, b) => a - b), segs = [];
for (let i = 0; i + 1 < xs.length; i += 2) segs.push([xs[i], xs[i + 1]]);
assert.ok(xs.length % 2 === 0 && segs.every((sg, i) => !i || sg[0] - segs[i - 1][1] >= .03), `lens bottoms ${xs.join(', ')}`);
const dark = black.filter(v => v[1] > roof && v[1] < y0 + .01);
const x0 = Math.min(...lens.map(v => v[0])), x1 = Math.max(...lens.map(v => v[0]));
const d0 = Math.min(...dark.map(v => v[0])), d1 = Math.max(...dark.map(v => v[0]));
console.log(`[info] tow beacon: ${lens.length} lens vertices in ${segs.length} segments over ${(x1 - x0).toFixed(2)} m, lens bottom ${y0.toFixed(2)} m, cab roof ${roof.toFixed(2)} m; dark base ${d0.toFixed(2)}..${d1.toFixed(2)}; classes ${JSON.stringify(cls)}`);
assert.equal(segs.length, 4, 'four lens segments');
assert.ok(x1 - x0 >= 1.2, 'bar at least 1.2 m wide');
assert.ok(roof > 2 && y0 >= roof + .1, 'lenses raised at least 0.1 m above the cab roof');
assert.ok(d0 <= x0 && d1 >= x1, 'dark base spans the lenses');
console.log(`[PASS] tow beacon bar: 4 amber lens segments over ${(x1 - x0).toFixed(2)} m on a dark raised base`);
process.exit(0);
