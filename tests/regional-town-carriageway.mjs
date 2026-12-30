// A residential road runs along four bays. A service way ends in the
// second one because mapped road widths and wall footprints can overlap.
import assert from 'node:assert/strict';
import * as sp from '../src/street-props.js';
import { make, FRONT } from '../public/props/town-fronts.js';

const fronts = make({ ...sp, hash: () => .25 });
const x = -73004, z = 183760;
const house = {
  pts: [x,z, x+18,z, x+18,z+10, x,z+10],
  k: 3, top: 4, x0: x, x1: x+18, z0: z, z1: z+10,
};
const main = { c: 4, w: 5, pts: [[x, z-5], [x+18, z-5]] };
const lane = { c: 5, w: 2, pts: [[x+6.75, z-5], [x+6.75, z]] };
function place(extra = [], shop = null) {
  const rd = sp.run(sp.roadIndex([main, ...extra], 9, undefined, .3));
  return fronts.place({ coll: [house], rd, bAt: () => [house], H: () => 0, mode: 'fullb', shop });
}
const plain = place();
const signs = rows => rows.filter(q => q.t === 1).map(q => q.x - x);
assert.deepEqual(signs(plain), [2.25, 6.75, 11.25, 15.75]);
const clipped = place([lane]);
assert.deepEqual(signs(clipped), [2.25, 11.25, 15.75]);
assert.ok(clipped.every(q => q.x !== x+6.75), 'no orphan frame, shutter, sign or canopy');
for (const q of clipped.filter(v => v.t === 2)) assert.equal(q.z, z - FRONT);
assert.deepEqual(place([{ ...lane, bridge: true }]), plain, 'overpass');
assert.deepEqual(place([{ ...lane, c: 6 }]), plain, 'pedestrian route');
assert.deepEqual(place([{ ...lane, pts: [[x+6.75, z-5], [x+6.75, z-.9]] }]), plain, 'kerb tolerance');

// A real shop band outranks guessed facades on the same wall.
const band = (a, normal) => ({ attributes: {
  position: { array: [a,0,z, a+18,0,z, a+18,3,z, a,3,z] },
  normal: { array: [0,0,normal] },
} });
assert.deepEqual(place([], band(x, -1)), []);
assert.deepEqual(place([], band(x+19, -1)), plain);
assert.deepEqual(place([], band(x, 1)), plain);
console.log('[PASS] regional-town-carriageway: per-bay clearance, bridge, footway, kerb and real bands');
