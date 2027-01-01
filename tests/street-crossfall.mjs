// Streets beside the fitted viaducts (scripts/lib/street-crossfall.mjs) lie level across: the edges of the carriageway
// stand no higher or lower than the middle, but for the few spots where two roads of different heights touch.
import assert from 'node:assert/strict';
import { roadWorker, terrainY } from '../scripts/lib/seoul-road-worker.mjs';
import { viaductControls } from '../scripts/lib/viaduct-controls.mjs';

const { abs, floor, hypot, max } = Math, build = await roadWorker(), chunks = new Set(), seen = new Set(), STEP = 5;
for (const key of viaductControls.keys()) {
  const [a, b, c, d] = key.split(',').map(Number);
  for (const [x, z] of [[a, b], [c, d], [(a+c)/2, (b+d)/2]]) for (const u of [-60, 60]) for (const v of [-60, 60]) chunks.add(floor((x+u)/500)+','+floor((z+v)/500));
}
const BUDGET = 4650, STEEP = 760; // metres left where the levee, a deck joint or a bank holds the ground; 9100 and 1620 before the table
let length = 0, tilted = 0, steep = 0;
const worst = [];
for (const chunk of chunks) for (const s of build(...chunk.split(',').map(Number), true)?.roadSegs || []) {
  const P = s.pts, key = [...P[0], ...P.at(-1), s.w].map(v => v.toFixed(1)).join();
  if (s.c > 4 || s.w < 9 || s.ys || seen.has(key)) continue;
  seen.add(key);
  for (let i = 1, at = 0; i < P.length; i++) {
    const [ax, az] = P[i-1], dx = P[i][0]-ax, dz = P[i][1]-az, l = hypot(dx, dz), out = s.w/2-1;
    if (l < .01) continue;
    for (; at <= l; at += STEP) {
      const x = ax+dx*at/l, z = az+dz*at/l, y = terrainY(x, z), nx = dz/l*out, nz = -dx/l*out;
      const rise = max(abs(terrainY(x+nx, z+nz)-y), abs(terrainY(x-nx, z-nz)-y));
      length += STEP;
      if (rise > 1.5) tilted += STEP;
      if (rise > 3) { steep += STEP; worst.push([rise.toFixed(1), x.toFixed(), z.toFixed()].join(' ')); }
    }
    at -= l;
  }
}
console.log(`Street crossfall ${(length/1000).toFixed(0)} km, ${tilted} m with an edge 1.5 m off the middle, ${steep} m with 3 m`);
if (process.argv.includes('--list')) console.log(worst.join('\n'));
assert.ok(tilted <= BUDGET && steep <= STEEP, `Saw teeth: ${tilted} m, ${steep} m`);
