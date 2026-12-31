// Animals of the tidal flats: their year, where their burrows are, that they flee and come back, and the cost
import assert from 'node:assert/strict';
import * as plan from '../public/nature/mud-life-plan.js';
import { HOLES, MOST, SEEN, HOLES_SEEN } from '../public/nature/mud-life.js';
import { HEAD, HOLE, MOVE, animals } from '../public/nature/mud-life-shapes.js';

const { CRAB, FIDDLER, SKIPPER, CELL, WAYS, animal, around, awake, burrow, hop, live } = plan;

// ---- the year ----

assert(awake(CRAB, 200) === 1 && awake(CRAB, 355) < .1, 'mud crabs hardly stir in winter');
for (const d of [310, 355, 20, 100]) assert.equal(awake(SKIPPER, d), 0, `mudskippers rest from November to April, day ${d}`);
assert.equal(awake(SKIPPER, 170), 1);
assert(awake(CRAB, 200, 1) < .3, 'quiet at night');
for (let d = 0; d < 366; d++) for (const k of [CRAB, FIDDLER, SKIPPER]) assert(awake(k, d) >= 0 && awake(k, d) <= 1);

// ---- burrows ----

const mud = { firm: 1, creek: 0, mud: 1, up: .9 };
function share(ground, out) {
  const n = [0, 0, 0];
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) {
    const b = burrow(i, j, ground, out);
    if (!b) continue;
    n[b.kind]++;
    assert(b.x >= i * CELL && b.x <= (i + 1) * CELL && b.z >= j * CELL && b.z <= (j + 1) * CELL, 'inside its cell');
    assert(b.size > .7 && b.size < 1.25);
  }
  return n.map(v => v / 1e4);
}
const high = share(mud, .05);
const upper = share(mud, .2);
assert(high[FIDDLER] > high[CRAB] && high[SKIPPER] === 0, 'fiddler crabs along the seepweed');
assert(upper[CRAB] > .4 && upper[SKIPPER] > .04 && upper[FIDDLER] === 0);
assert(share(mud, .5)[CRAB] < upper[CRAB] && share(mud, .75)[CRAB] === 0, 'fewer further out');
assert.deepEqual(share({ ...mud, mud: .2 }, .2), [0, 0, 0], 'none in sand');
assert.deepEqual(share({ ...mud, creek: .9 }, .2), [0, 0, 0], 'none in a creek');
assert.deepEqual(burrow(5, 8, mud, .1), burrow(5, 8, mud, .1), 'always the same');

// ---- life ----

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hole = { x: 0, z: 0, kind: CRAB, size: 1, turn: 1, luck: .8, i: 0, j: 0 };
for (const kind of [CRAB, FIDDLER, SKIPPER]) {
  const W = WAYS[kind];
  const b = animal({ ...hole, kind }, true);
  let far = 0;
  const seen = new Set();
  for (let t = 0; t < 4000; t++) {
    live(b, 1 / 30, 50, 50, 0, rnd);
    far = Math.max(far, Math.hypot(b.x, b.z));
    seen.add(b.state);
  }
  assert(far <= W.roam + 1e-6, `${kind} strays ${far}`);
  assert(seen.has('feed') && seen.has('walk') && !seen.has('flee'), [...seen].join());
  // somebody walks up
  let t = 0;
  while (b.state !== 'hidden' && t < 200) {
    live(b, 1 / 30, 1, 0, 1.4, rnd);
    t++;
  }
  assert(t < 60, `gone within two seconds: ${t} frames`);
  for (let k = 0; k < 30; k++) live(b, 1 / 30, 1, 0, 1.4, rnd);
  assert.equal(b.up, 0, 'out of sight');
  // and stays there while they stand over the burrow, but comes out once they have left
  for (let k = 0; k < 1500; k++) live(b, 1 / 30, .5, 0, 0, rnd);
  assert.equal(b.state, 'hidden');
  for (let k = 0; k < 1500; k++) live(b, 1 / 30, 30, 0, 0, rnd);
  assert(b.up === 1 && b.state !== 'hidden');
}
{
  // who stands still may be nearer than who walks
  const b = animal({ ...hole }, true);
  live(b, 1 / 30, b.x + 2.4, b.z, 0, rnd);
  assert.notEqual(b.state, 'flee');
  live(b, 1 / 30, b.x + 2.4, b.z, 1.4, rnd);
  assert.equal(b.state, 'flee');
  const w = animal({ ...hole, kind: FIDDLER }, true);
  let wave = 0;
  for (let k = 0; k < 300; k++) wave = Math.max(wave, live(w, 1 / 30, 40, 0, 0, rnd).wave);
  assert(wave > .8 && wave <= 1, 'the claw goes up');
}
assert(hop(0) === 0 && hop(.5) === 1 && hop(1) < 1e-9);

// A flood sends each species home before the mouth disappears. Splashes
// around the boundary must not let it pop back out. On the ebb a quiet
// observer gets a closer look, but walking forward sends it back inside.
for (const kind of [CRAB, FIDDLER, SKIPPER]) {
  for (const fps of [10, 30, 60]) {
    const b = animal({ ...hole, kind }, true);
    const margin = plan.wetMargin(b.hole);
    const distance = WAYS[kind].flee * .8;
    const tick = (dry, speed = 0) => live(b, 1 / fps, distance, 0, speed, () => .5, dry);
    tick(margin);
    assert.equal(b.state, 'return');
    for (let i = 0; i < 10 * fps; i++) tick(margin + .01);
    assert.equal(b.state, 'hidden');
    assert.equal(b.up, 0);
    assert(Math.hypot(b.x, b.z) < .004);
    for (let i = 0; i < 10 * fps; i++) tick(margin + .04);
    assert.equal(b.up, 1);
    assert(!b.sheltered);
    tick(margin + .04, 2.5);
    assert(['flee', 'hidden'].includes(b.state));
  }
}
{
  const fish = animal({ ...hole, kind: SKIPPER }, true);
  const male = animal({ ...hole, kind: FIDDLER }, true);
  const other = animal({ ...hole, kind: FIDDLER, luck: .3 }, true);
  let dips = 0, waves = 0;
  for (let i = 0; i < 240; i++) {
    const beforeDip = fish.dip, beforeWave = male.wave;
    for (const b of [fish, male, other]) live(b, 1 / 60, 20, 20, 0, rnd);
    if (beforeDip < .5 && fish.dip >= .5) dips++;
    if (beforeWave < .5 && male.wave >= .5) waves++;
    assert.equal(other.wave, 0);
  }
  assert.equal(dips, 3);
  assert.equal(waves, 2);
  live(fish, 1 / 60, 0, 0, 3, rnd);
  assert.equal(fish.dip, 0);
}

// ---- grid and cost ----

const near = around(100, -40, HOLES_SEEN);
for (let k = 1; k < near.length; k++) assert(near[k][2] >= near[k - 1][2], 'nearest first');
assert(near.every(([, , d]) => d < HOLES_SEEN) && SEEN < HOLES_SEEN);
const S = animals();
assert(S.P.length === S.C.length && S.P.length === S.A.length);
const each = S.P.length / 9;
const all = each * MOST + 2 * HOLES;
assert(all < 12000, `${all} triangles`);
assert(S.C.every(v => v >= 0 && v < .8));
const kinds = new Set();
for (let k = 0; k < S.A.length; k += 3) kinds.add(S.A[k]);
assert.deepEqual([...kinds].sort(), [0, 1, 2], 'crab, mudskipper, big claw');
for (const name of ['aPart', 'aLife']) assert(HEAD.includes(name) && MOVE.includes(name));
assert(HOLE.includes('void mhPaint'));
console.log(`[OK] ${each} triangles an animal, ${all} at most`);
