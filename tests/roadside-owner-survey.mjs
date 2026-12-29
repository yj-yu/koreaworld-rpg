import assert from 'node:assert/strict';
import { appendSite, LOW } from '../public/nature/kit.js';
import { createRoadQueries } from '../src/streamer.js';
import { cellOf } from '../scripts/lib/korea-cells.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { survey, CELL } from '../public/countryside/roadside/survey.js';
import { choose } from '../public/countryside/roadside/places.js';
import * as roadside from '../public/countryside/roadside/index.js';
import { buildSite, testEnv } from './lib/countryside.mjs';

// A slow independent reference: at each of the original 25 probes compare
// every segment in every available owner, with no spatial rejection.
function nearest(around) {
  return (x, z, r) => {
    let way = null;
    let d = r;
    for (const w of around(x, z, r + 20)) {
      for (let k = 1; k < w.pts.length; k++) {
        const [ax, az] = w.pts[k - 1], [bx, bz] = w.pts[k];
        const dx = bx - ax, dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const distance = Math.hypot(ax + dx * t - x, az + dz * t - z) - w.w / 2;
        if (distance < d) { d = distance; way = w; }
      }
    }
    return way && { way, d };
  };
}

const empty = () => { throw Error('unbatched scan'); };
function compare(ways, i, j) {
  let calls = 0;
  const actual = survey({
    road: empty,
    roadWaysAround(x, z, radius) {
      assert(radius <= 350);
      calls++;
      return ways;
    },
  }, i, j);
  assert.equal(calls, 1);
  const expected = survey({ road: nearest(() => ways) }, i, j);
  assert.deepEqual(actual, expected);
  actual?.roads.forEach((r, k) => assert.equal(r.way, expected.roads[k].way));
  return actual;
}

const line = (x, z, dx, dz, w = 7) => ({ c: 3, w, pts: [[x, z], [x + dx, z + dz]] });
const first = line(-100, 80, 380, 0);
const second = line(-100, 80, 380, 0);
const ties = compare([first, second], 0, 0);
assert.equal(ties.roads.length, 1);
assert.equal(ties.roads[0].way, first);
assert.equal(compare([], 0, 0), null);
const dense = [first, line(16, 16, 0, 0), line(-10, -11, 200, 0, 6)];
for (let k = 0; k < 400; k++) {
  const w = line(k % 37 * 18 - 270, k % 49 * 15 - 320, 350 - k, k - 110, 2 + k % 16);
  w.c = k % 8;
  w.bridge = k % 13 === 0;
  dense.push(w);
}
for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) compare(dense, i, j);

// Real SKRR/SKRB roads and buildings. Use the same test relief as
// countryside-roadside.mjs, with the country's land cover and village gates.
const loaded = new Map();
const { roadWaysAround } = createRoadQueries(loaded);
const env = await testEnv({
  roadWaysAround, road: empty, free: clear, cover: lcAt,
  H: (x, z) => 90 + 16 * Math.sin(x / 80) + 12 * Math.cos(z / 70), day: 200, hour: 12,
});
const legacy = { road: nearest(roadWaysAround) };
let gained = 0, built = 0, solids = 0;
for (const [i, j] of [[-21, -295], [-81, -256], [-29, 1049], [-81, 1266], [-32, 1330], [-89, 1341],
  [-61, 1350], [-95, 1428], [-96, 1491], [-3, 1519], [-51, 1602], [-93, 1680], [-36, 1719],
  [672, -155], [631, -306], [655, 1177], [695, 1244], [605, 1608], [627, 587], [755, 177]]) {
  const x = (i + .5) * CELL, z = (j + .5) * CELL;
  const cx = Math.floor(x / 500), cz = Math.floor(z / 500);
  loaded.clear();
  for (let tz = cz - 1; tz <= cz + 1; tz++) for (let tx = cx - 1; tx <= cx + 1; tx++) {
    const rs = cellOf(tx, tz).r.map(([half, P, c, bridge]) => ({
      w: half * 2, c, bridge, pts: Array.from({ length: P.length / 2 }, (_, k) => [P[k * 2], P[k * 2 + 1]]),
    }));
    loaded.set(tx + ',' + tz, { tx, tz, lod: 'near', rs });
  }
  const reference = compare([...loaded.values()].flatMap(e => e.rs), i, j);
  assert.deepEqual(survey(env, i, j), reference);
  if (reference && !survey(legacy, i, j)) gained++;
  env.villages.near(x, z, 1800);
  await new Promise(done => setImmediate(done));
  const site = choose(i, j, env);
  if (!site) continue;
  const geometry = buildSite(roadside, site, env);
  assert(geometry.tris[0] > 0 && geometry.tris[0] <= 450 && geometry.tris[1] <= 900);
  const [far, near] = geometry.shapes;
  const shape = { far, near, R: roadside.R, F: roadside.FINE };
  const shared = [], own = [];
  appendSite(shared, own, site.k, shape, 0, true);
  assert.equal(own.length, 0, 'no extra mobile draw pool');
  assert.equal(shared[0].g, far);
  assert(shared.reduce((n, part) => n + part.g.n, 0) < LOW);
  shared.length = 0;
  appendSite(shared, own, site.k, shape, 110, true);
  assert.equal(shared.length, 0, 'outside the mobile range');
  for (const [sx, sz] of geometry.solids) {
    for (const e of roadsRound(sx, sz, 1)) assert(e.d > 0, site.k + ' on road');
    solids++;
  }
  built++;
}
assert(gained >= 17 && built >= 17 && solids > 0);
loaded.clear();
assert.equal(survey(env, -21, -295), null, 'no stale road retained on departure');
env.villages.away();
console.log('[PASS] roadside owners', { gained, built, solids });
