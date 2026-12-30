// Museom village, Yeongju: the log footbridge crosses the water on the mapped line and can be walked from end to end, the stream bed is sand
//   and water without woods, and both tiles of a seam agree (node tests/regional-museom.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MU, LEVEL, SAND, BRIDGE, shore, near, onBridge, paint } from '../public/nature/museom-ground.js';
import { deck, JOINTS } from '../scripts/lib/north-gyeongbuk/museom.mjs';

const rd = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'));
const { origin: O } = rd('chunks/manifest.json'), hero = rd('data/world-static.json').heroLandmarks.find(h => h.id === 'folk-yeongju-museom-village');
const meta = rd('data/landmarks-meta.json').meta.find(m => m.id === hero.id);
assert.ok(Math.hypot((hero.lon - O.lon) * O.kx - MU.x, (O.lat - hero.lat) * O.kz - MU.z) < .1, 'the ground and the model share one middle');

// 1. the walkable top is the one of the model, without a gap or a step, inside the reach of the landmark
assert.deepEqual(meta.plat, deck());
assert.ok(meta.plat.every(p => p.pts.every(q => Math.hypot(...q) < meta.r)));
const top = (x, z) => Math.max(...meta.plat.filter(p => { let c = false; const P = p.pts; for (let i = 0, j = 3; i < 4; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; })
  .map(p => p.slope ? p.slope[0] + p.slope[1] * (z + p.slope[2]) + p.slope[3] * (x + p.slope[4]) : p.h));
let last = null, wet = 0, all = 0;
for (let k = 1; k < JOINTS.length; k++) for (let t = .02; t < 1; t += .05) {
  const [p, q] = [JOINTS[k - 1], JOINTS[k]], x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, y = top(x, z);
  assert.ok(Number.isFinite(y) && (last === null || Math.abs(y - last) < .12), `deck at ${x.toFixed(1)}, ${z.toFixed(1)}: ${last} to ${y}`);
  last = y; all++; if (shore(x, z) < 0) wet++;
}
assert.ok(wet / all > .3, `${(wet / all * 100).toFixed(0)} % of the bridge is over water`);
for (const [i, e] of [[0, BRIDGE[0]], [JOINTS.length - 1, BRIDGE.at(-1)]]) assert.ok(Math.hypot(JOINTS[i][0] - e[0], JOINTS[i][2] - e[1]) < .01);

// 1b. the map draws the same bridge as a paved footway: that one is left out, the paths on both banks stay
const world = P => P.flatMap(([x, z]) => [x + MU.x, z + MU.z]);
assert.ok(onBridge(world(BRIDGE)) && onBridge(world(BRIDGE.slice(3, 9))));
assert.ok(!onBridge(world([[-7, 120], [-5, 154], [-17, 169], [-25, 183]])) && !onBridge(world([[-158, 305], [-171, 310], [-188, 306], [-207, 290]])));

// 2. the terrain
const n = 105, cell = 10, tile = (tx, tz) => { const x0 = tx * 1000 - 20, z0 = tz * 1000 - 20, h = new Float32Array(n * n), c = new Uint8Array(n * n).fill(1);
  for (let q = 0; q < n * n; q++) h[q] = 116 + 2 * Math.sin((x0 + q % n * cell) / 90) + Math.cos((z0 + Math.floor(q / n) * cell) / 70);
  const h0 = h.slice(); paint(x0, z0, n, cell, h, c); return { h, c, h0, at: (x, z) => { const q = Math.round((z - z0) / cell) * n + Math.round((x - x0) / cell); return [h[q], c[q], h0[q]]; } }; };
assert.ok(near(144, 92) && near(145, 92) && !near(143, 92) && !near(144, 94));
const A = tile(144, 92), B = tile(145, 92);
for (let z = 92000; z <= 93000; z += 10) assert.deepEqual(A.at(145000, z), B.at(145000, z), 'seam');
assert.deepEqual(A.at(144950, 92560).slice(0, 2), [A.at(144950, 92560)[2], 1], 'the ground under the village marker is untouched');
for (const [x, z] of [[-60, 0], [-60, 100], [-70, 180], [-90, 212]]) { const [h, c] = A.at(MU.x + x, MU.z + z); assert.ok(c === 8 && h >= LEVEL + SAND - .01 && h < LEVEL + 4, `sand at ${x}, ${z}: ${c}, ${h}`); }
for (const [x, z] of [[-150, 100], [-138, 230], [-40, -168]]) assert.deepEqual(A.at(MU.x + x, MU.z + z).slice(0, 2), [LEVEL, 3]);
console.log(`museom OK: ${meta.plat.length} logs, ${(wet / all * 100).toFixed(0)} % over water`);
