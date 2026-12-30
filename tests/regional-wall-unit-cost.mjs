import * as THREE from 'three';
import assert from 'node:assert/strict';
import * as street from '../src/street-props.js';
import { make } from '../public/props/wall-units.js';

// Fix the placement hashes to exercise every eligible window.
const { place, placeSteps } = make({ THREE, ...street, rnd: () => 0, hash: () => 0 });
function block(x0, z0, x1, z1, top, k = 2) {
  return { x0, z0, x1, z1, top, k, pts: [x0,z0, x1,z0, x1,z1, x0,z1] };
}
const home = { ...block(0, 0, 12, 10, 12), fl: 4 };
const options = {
  coll: [home], H: () => 0, ter: () => true, rd: () => false, bAt: () => [home],
};
const plain = place(options);
const north = items => items.filter(v => v.z === 0);

assert.equal(plain.length, 90);
assert.equal(plain.filter(v => v.s).length, 36, 'two rows of bars on 18 windows');
const first = rows => north(rows).filter(v => v.x < 2);
const bay = first(plain);
assert.equal(bay.length, 5);
assert.ok(bay.slice(0,3).every(v => v.hose && v.off === 1.16));

// A crowded 20 m cell is not itself evidence of a roof at a probe.
// Ground is needed for the centre and the 18 first-floor window sills.
const others = Array.from({ length: 20 }, (_, i) => block(17, i, 19, i+2, 6));
let heights = 0;
assert.deepEqual(place({
  ...options,
  H: () => { heights++; return 0; },
  bAt: () => others,
}), plain);
assert.equal(heights, 19);

// Exercise the centre and both ends of the unit at each depth. A 4 m
// neighbour has roof clearance up to 7.3 m and leaves the top unit alone.
for (const d of [.02, .2, .45]) for (const offset of [-.45, 0, .45]) {
  const x = bay[0].x + offset;
  const neighbour = block(x-.07, -d-.01, x+.07, -d+.01, 4);
  const results = first(place({ ...options, bAt: () => [home, neighbour] }));
  assert.deepEqual(results.filter(v => !v.s), [bay[2]]);
  assert.equal(results.filter(v => v.s).length, d === .45 ? 2 : 0);
}

// A tall non-residential wall or a road blocks the unit at 45 cm, but
// not the bars. A non-residential wall behind that plane has no roof test.
const wall = block(.9, -.5, 1.5, -.4, 15, 3);
assert.deepEqual(first(place({ ...options, bAt: () => [wall] })), bay.slice(3));
assert.deepEqual(first(place({ ...options, rd: (x,z) => x < 2 && z === -.45 })), bay.slice(3));
const back = block(.9, -.3, 1.5, -.1, 15, 3);
assert.deepEqual(first(place({ ...options, bAt: () => [back] })), bay);

const it = placeSteps({ ...options, coll: [wall, home], maxCount: 1 });
assert.equal(it.next().done, false, 'keep a yield even for skipped commercial buildings');
assert.equal(it.next().done, false);
const end = it.next();
assert.ok(end.done);
assert.deepEqual(end.value.filter(v => !v.s), [bay[0]]);
console.log('[PASS] wall units: 19 terrain reads, all 9 probes, hanok clearance and work slicing');
