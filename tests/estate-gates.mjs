// Main gates and porches of the new estates (public/props-ext/estate-gates.js, scripts/add-estate-gates.mjs)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { gateParts, gateArms, doorParts, doorSpots, GATES, NEAR, FAR, MAX_BOXES } from '../public/props-ext/estate-gates.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(read(p)), { hypot, floor } = Math;
execFileSync('node', ['scripts/add-estate-gates.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const data = json('public/data/estate-gates.json'), chunks = json('public/chunks/manifest.json').chunks;
assert.ok(/추정/.test(data.source) && data.gates.length >= 30);
const tile = new Map(), at = (x, z) => { const k = floor(x / 500) + ',' + floor(z / 500); if (!tile.has(k)) tile.set(k, chunks[k] ? decodeChunk(read('public/chunks/' + chunks[k].file)) : { roads: [], buildings: [] }); return tile.get(k); };
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };

const cost = [];
for (const g of data.gates) g.at.forEach((spot, i) => {
  const [x, z, yaw, w, L, R] = spot, c = Math.cos(yaw), s = Math.sin(yaw), boxes = [], solids = [];
  const sign = gateParts(g, spot, !i, (...b) => boxes.push(b), (...b) => solids.push(b));
  for (const [a, y, b, sx, sy, sz, col] of boxes) {
    assert.ok([a, y, b, sx, sy, sz, ...col].every(Number.isFinite) && sx > 0 && sy > 0 && sz > 0, g.n + ' has a broken box');
    assert.ok(a - sx / 2 > -L - .2 && a + sx / 2 < R + .2, g.n + ' stays on its free ground');
    // nothing hangs lower than a fire engine or a removal van over the drive
    if (Math.abs(a) - sx / 2 < w / 2) assert.ok(y >= 4.4, g.n + ' leaves the drive open');
  }
  for (const [a, b, sx] of solids) {
    assert.ok(Math.abs(a) - sx / 2 >= w / 2 + .3, g.n + ' has no solid on the drive');
    for (const e of [-sx / 2, 0, sx / 2]) {
      const X = x + (a + e) * c + b * s, Z = z - (a + e) * s + b * c;
      assert.ok(!at(X, Z).buildings.some(o => inside(X, Z, o.pts)), `${g.n}: gate ${i} stands in a building`);
    }
  }
  assert.ok(sign.w > 1 && sign.h > .4 && g.n && !/[A-Za-z]{12}/.test(g.n));
  let arms = 0; gateArms(spot, true, () => arms++);
  cost.push([x, z, boxes.length + arms]);
});
// gates of one estate or of neighbours do not stand on top of each other
for (let i = 0; i < cost.length; i++) for (let j = 0; j < i; j++) assert.ok(hypot(cost[i][0] - cost[j][0], cost[i][1] - cost[j][1]) >= 69);

// a tower 30 by 14 m: one porch, on the long side to the north (-z); nothing where the ground before it is taken
const tower = [0, 0, 30, 0, 30, 14, 0, 14], open = doorSpots(tower, () => true);
assert.equal(open.length, 1); assert.ok(open[0].nz < -.99 && open[0].x === 15 && open[0].z === 0);
assert.deepEqual(doorSpots([...tower].reverse().flatMap((v, i, a) => i % 2 ? [v, a[i - 1]] : []), () => true).map(d => [d.x, d.z, d.nx + 0, d.nz]), [[15, 0, 0, -1]], 'the order of the corners does not matter');
assert.ok(doorSpots(tower, (x, z) => z > 14)[0].nz > .99); assert.equal(doorSpots(tower, () => false).length, 0);
const parts = near => { let n = 0; doorParts(5.8, [.1, .1, .1], near, () => n++, () => {}); return n; };

// boxes at the busiest gate and between the towers of the densest estate
const towers = json('public/data/building-colors.json').estates.flatMap(e => e.at.flatMap((v, i) => i % 2 ? [[e.at[i - 1], v]] : []));
let most = 0;
for (const [x, z] of [...towers, ...cost]) {
  let n = 0;
  for (const [a, b, k] of cost) if (hypot(a - x, b - z) < GATES) n += k;
  // up to two porches a tower, distances to walls are about 15 m shorter than to the middle
  for (const [a, b] of towers) { const d = hypot(a - x, b - z) - 15; if (d < FAR) n += parts(d < NEAR) * 1.3; }
  most = Math.max(most, n);
}
assert.ok(most < MAX_BOXES * .5, 'boxes at the busiest place: ' + most);
assert.ok(most * 12 < 10000, 'triangles at the busiest place: ' + most * 12);
assert.ok(read('public/props-ext/sign-extras.js').includes('egt?.dispose()'));
console.log(`estate-gates: PASS (${data.gates.length} estates, ${cost.length} gates, at most ${Math.round(most)} boxes, ${Math.round(most * 12)} triangles)`);
