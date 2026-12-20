// Gas risers on villa walls and convex mirrors at alley mouths (public/props-ext/alley-life.js)
//  1. a 4 storey villa whose long wall faces an alley gets a yellow riser by a wall end, a meter row at the legal 1.6 to 2.0 m band and a
//     branch into the wall at each upper floor; every box hugs that wall (within 0.3 m) and none goes inside the footprint
//  2. no riser on a wall that faces a main road, on a tower, on a big block, or when a neighbour building stands against that wall end
//  3. a mirror stands at the corner of the alley mouth, off every road surface, facing back up the alley; none when the corner is not free
// Run: node tests/alley-life.mjs
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { parkedIn, riser, wallKit, mirrorSpot, cctvSpot, binSpots, keepSpots, segGrid, pip } from '../public/props-ext/alley-life.js';

// Keep the coarse rejection in pkTile in sync with the actual alley
// catalogue. An empty tile consists of just the eight byte header.
const catalog = JSON.parse(readFileSync(new URL('../public/data/parked-tiles.json',import.meta.url)));
for (const k of catalog.parking.split(',')) {
  const [x,z] = k.split('_').map(Number);
  if (Math.abs(x)>10 || Math.abs(z)>8) {
    assert.equal(statSync(new URL('../public/data/parking/p_'+k+'.bin',import.meta.url)).size, 8, k);
  }
}
// Node has neither a browser asset resolver nor a base URL. An attempted
// fetch at this regional chunk would fail before pkTile could catch it.
assert.deepEqual(await parkedIn(47,-165), []);

// a 10 x 12 m villa, alley (class 5, 4 m wide) along its south wall at z = 14, local street (class 4) along x = -3
const P = [0, 0, 10, 0, 10, 12, 0, 12];
const ways = { '0,0': [{ c: 5, w: 4, pts: [[-3, 14], [60, 14]] }, { c: 4, w: 6, pts: [[-3, -40], [-3, 60]] }] };
const cls = segGrid((a, b) => ways[a + ',' + b] || [], 0, 0);
assert.equal(cls(20, 14, .5), 5); assert.equal(cls(-3, 5, .5), 4); assert.equal(cls(20, 30, .5), 9);
let made = 0, fails = 0;
for (let seed = 0; seed < 400; seed++) {
  const B = riser(P, 0, 13.3, cls, () => false, seed);
  if (!B) continue;
  made++;
  const ys = B.filter(b => b[6] === 1).map(b => b[1]);
  assert.ok(ys.length >= 1 && ys.length <= 4, 'meter count');
  for (const y of ys) assert.ok(y >= 1.6 && y <= 2, 'meter centre height ' + y);
  // meters stay inside the 0.85 m between the wall end and the first window
  for (const b of B.filter(b => b[6] === 1)) { const e = Math.min(Math.hypot(b[0], b[2] - 12), Math.hypot(b[0] - 10, b[2] - 12), Math.hypot(b[0], b[2]), Math.hypot(b[0] - 10, b[2]), Math.hypot(b[0] - 10, b[2] - 12)); assert.ok(e < .9, 'meter by the wall end ' + e.toFixed(2)); }
  assert.equal(B.filter(b => b[6] === 0 && b[4] > 5).length, 1, 'one tall riser');
  assert.equal(B.filter(b => b[6] === 0 && b[3] > .5 && b[1] > 4).length, 3, 'a branch at each of the 3 upper floors');
  for (const [x, , z] of B) {
    if (pip(x, z, P)) fails++;
    const d = Math.min(Math.abs(z - 12), Math.abs(z), Math.abs(x), Math.abs(x - 10));
    assert.ok(d < .3, 'box hugs the wall ' + d.toFixed(2));
  }
}
assert.equal(fails, 0, 'no box inside the footprint');
assert.ok(made > 220 && made < 340, 'about 70 % of houses ' + made);
// main road frontage, tower, big block, neighbour against the wall
const main = segGrid(() => [{ c: 2, w: 20, pts: [[-40, 22], [60, 22]] }, { c: 2, w: 20, pts: [[-12, -40], [-12, 60]] }], 0, 0);
for (let seed = 0; seed < 50; seed++) {
  assert.equal(riser(P, 0, 13.3, main, () => false, seed), null, 'main road frontage');
  assert.equal(riser(P, 0, 40, cls, () => false, seed), null, 'tower');
  assert.equal(riser([0, 0, 40, 0, 40, 30, 0, 30], 0, 13, cls, () => false, seed), null, 'big block');
  assert.equal(riser(P, 0, 13.3, cls, () => true, seed), null, 'neighbour against the wall');
}
// downpipes and air conditioner units on the same villa wall
let pipes = 0, acs = 0, kits = 0;
for (let seed = 0; seed < 400; seed++) {
  const r = riser(P, 0, 13.3, cls, () => false, seed), K = wallKit(P, 13.3, 0, cls, () => false, seed, r ? [[r[0][0], r[0][2]]] : []);
  if (!K) continue;
  kits++;
  const tall = K.filter(b => b[4] > 5);
  pipes += tall.length;
  assert.ok(tall.length <= 1, 'one downpipe');
  if (r && tall.length) assert.ok(Math.hypot(tall[0][0] - r[0][0], tall[0][2] - r[0][2]) > 1, 'downpipe away from the gas riser');
  const units = K.filter(b => b[6] === 5);
  acs += units.length;
  for (const u of units) {
    const f = (u[1] - .4) / ((13.3 - .9) / 4);
    assert.ok(Math.abs(f - Math.round(f)) < .01 && Math.round(f) >= 1, 'unit hung at an upper floor level ' + u[1].toFixed(2));
  }
  for (const [x, , z] of K) {
    assert.ok(!pip(x, z, P), 'kit box outside the footprint');
    const d = Math.min(Math.abs(z - 12), Math.abs(z), Math.abs(x), Math.abs(x - 10));
    assert.ok(d < .62, 'kit box near the wall ' + d.toFixed(2));
  }
}
assert.ok(pipes > 280 && pipes < 400, 'downpipes on most such houses ' + pipes);
assert.ok(acs > 300 && acs < 700, 'about 0.4 units per upper floor ' + acs);
for (let seed = 0; seed < 30; seed++) assert.equal(wallKit(P, 13.3, 0, main, () => false, seed), null, 'no kit on main road frontage');
// mirror: alley (class 5, 4 m) running north and ending at z = 0 on an east-west local street (class 4, 6 m)
const W = { '0,0': [{ c: 5, w: 4, pts: [[0, 40], [0, 0]] }, { c: 4, w: 6, pts: [[-60, -3], [60, -3]] }] };
const mc = segGrid((a, b) => W[a + ',' + b] || [], 0, 0);
const cross = (x, z, ux, uz) => (Math.abs(uz) > .6 && Math.abs(z + 3) < 3.5 ? W['0,0'][1] : null);
let ms = 0;
for (let seed = 0; seed < 200; seed++) {
  const s = mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed);
  if (!s) continue;
  ms++;
  const [x, z, yaw] = s;
  assert.equal(mc(x, z, .15), 9, 'off the road surfaces');
  assert.ok(Math.abs(Math.abs(x) - 2.35) < .01 && z > 3 && z < 4.5, 'at the mouth corner ' + x.toFixed(2) + ',' + z.toFixed(2));
  assert.ok(Math.cos(yaw) > .8, 'faces up the alley');
  assert.equal(mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => false, seed), null, 'corner taken');
}
assert.ok(ms > 70 && ms < 130, 'about half of the mouths ' + ms);
assert.equal(mirrorSpot([0, 0], [0, 10], 4, mc, () => null, () => true, 3), null, 'no street at the end');
// 4. CCTV poles: about 30 % of dense alley ends, off every road surface, facing the junction; none in sparse blocks
let cs = 0;
for (let seed = 0; seed < 400; seed++) {
  const s = cctvSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, true);
  assert.equal(cctvSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, false), null, 'sparse block');
  if (!s) continue;
  cs++;
  assert.equal(mc(s[0], s[1], .2), 9, 'pole off the road');
  const fx = Math.sin(s[2]), fz = Math.cos(s[2]), tx = -s[0], tz = -s[1], l = Math.hypot(tx, tz);
  assert.ok((fx * tx + fz * tz) / l > .99, 'arm turned to the junction');
}
assert.ok(cs > 80 && cs < 160, 'about 30 % of the ends ' + cs);
// 5. clothing bins: against the wall (walls at |x| > 3.5 beside a 4 m alley along z), inside it never, facing the alley, the alley kept 2.6 m clear
let bs = 0, groups = 0;
const wallAt = (x, z) => Math.abs(x) > 3.5 && z > 0, freeB = (x, z) => !wallAt(x, z);
for (let seed = 0; seed < 1000; seed++) {
  assert.deepEqual(binSpots([0, 0], [0, 20], 4, wallAt, freeB, seed, false), [], 'sparse block');
  assert.deepEqual(binSpots([0, 0], [0, 20], 4, () => false, freeB, seed, true), [], 'no wall to stand against');
  const B = binSpots([0, 0], [0, 20], 4, wallAt, freeB, seed, true);
  if (!B.length) continue;
  groups++; bs += B.length;
  assert.ok(B.length <= 3);
  for (const [x, z, yaw] of B) {
    assert.ok(Math.abs(Math.abs(x) - 2.95) < .25, 'back near the wall ' + x.toFixed(2));
    assert.ok(z > 3.5 && z < 13, 'a few metres into the alley ' + z.toFixed(2));
    assert.ok(Math.sin(yaw) * -Math.sign(x) > .99, 'faces the alley');
  }
  // a narrow alley (2.4 m between walls at 1.2): never
  assert.deepEqual(binSpots([0, 0], [0, 20], 2.4, (x, z) => Math.abs(x) > 1.2, (x, z) => Math.abs(x) <= 1.2, seed, true), [], 'too narrow');
}
assert.ok(groups > 80 && groups < 160, 'about 12 % of ends ' + groups);
// 6. 주차금지 markers: just inside the road edge (|x| = 2 - 0.35 beside a 4 m alley), only where a wall is near, about 10 % of 15 m samples
let ks = 0;
for (let seed = 0; seed < 300; seed++) {
  assert.deepEqual(keepSpots([[0, 0], [0, 300]], 4, () => false, () => true, seed), [], 'no wall');
  for (const [x, z, yaw, part] of keepSpots([[0, 0], [0, 300]], 4, (x) => Math.abs(x) > 3, () => true, seed)) {
    ks++;
    assert.ok(Math.abs(Math.abs(x) - 1.65) < 1e-6, 'at the road edge ' + x);
    assert.ok(z > 4 && z < 296 && part >= 3 && part <= 5);
  }
}
assert.ok(ks / 300 > 1.6 && ks / 300 < 3.2, 'markers per 300 m ' + (ks / 300).toFixed(2));
console.log('PASS alley-life', { risers: made, mirrors: ms, kits, pipes, acs, cctv: cs, binGroups: groups, bins: bs, keep: ks });
