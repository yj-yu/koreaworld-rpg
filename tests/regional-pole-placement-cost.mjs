// Local road polylines need not stop at 500 m tile boundaries. Compare
// the streamed array path with the full grid used for iterable inputs.
import assert from 'node:assert/strict';
import * as sp from '../src/street-props.js';
import { make } from '../public/props/street-poles.js';

function place(roads, index) {
  let entries = 0;
  const { placePoles } = make({
    ...sp,
    *gridSteps(segments, ...args) {
      entries += segments.length;
      return yield* sp.gridSteps(segments, ...args);
    },
  });
  const poles = placePoles({
    roads, index, heightAt: (x, z) => .003 * x - .001 * z,
    isBlocked: (x, z) => x < -400 && z < -1,
  });
  return { poles, entries };
}

const lane = (x, z, X, Z, c = 4, w = 6) => ({ c, w, pts: [[x,z], [X,Z]] });
const own = [lane(-530, -1, 40, -1), lane(-490, -30, -50, -30, 3, 9)];
const far = Array.from({ length: 800 }, (_, i) => {
  const x = i % 40 * 20 - 600, z = i < 400 ? -360 : 320;
  return lane(x, z, x + 20, z + 10);
});
const cross = lane(-520, -280, -520, 280);
const broad = lane(-250, 31, -90, 31, 1, 60);
const junction = lane(-55, -28, -56, 60, 6, 2);
const index = [...far, cross, ...own, broad, junction];
const full = place(new Set(own), index);
const small = place(own, index);
assert.ok(full.poles.some(p => p.prev), 'checks spans as well as pole positions');
assert.deepEqual(small.poles, full.poles);
assert.equal(full.entries, index.length);
assert.equal(small.entries, 5, 'wide and crossing roads must survive the broad phase');
assert.notDeepEqual(place(own, own).poles, small.poles, 'neighbouring roads change placement');
assert.deepEqual(place([broad, { ...own[0], bridge: true }], index), { poles: [], entries: 0 });

for (let i = 0; i < 24; i++) {
  const r = [lane(-200 - i, i - 20, i, 120), lane(-120, 60, 55, i)];
  const nearby = [...far, ...r, ...index.slice(far.length)];
  assert.deepEqual(place(r, nearby).poles, place(new Set(r), nearby).poles);
}
console.log('[PASS] regional pole grids: 805 to 5 entries, crossing, wide and off-tile roads retained');
