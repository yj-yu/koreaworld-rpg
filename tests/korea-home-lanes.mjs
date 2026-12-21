import assert from 'node:assert/strict';
import { createHomeProbes } from '../public/npc/walking.js';
import { homeSearch } from '../public/npc/regional-crowd.js';

// The first street crosses a 6 m carriageway. The only destination is a lane
// beyond that street. Ignore surface kinds inside the lane, never the crossing.
function route({ water, roof, signal } = {}) {
  const graph = { edges: [
    { id: 0, u: 0, v: 1, kr: true, c: 2, w: 10, L: 100, mx: 50, mz: 0, pts: [0, 0, 100, 0] },
    { id: 1, u: 1, v: 2, kr: true, c: 4, w: 4, L: 80, mx: 140, mz: 0, pts: [100, 0, 180, 0] },
  ] };
  const inside = x => x >= 120 && x <= 140;
  let warmed = false, classified = false;
  const { ok, warm } = createHomeProbes({
    roofAt: x => roof && inside(x) ? 10 : -Infinity,
    warmAt(x) {
      assert.ok(!inside(x), 'lane should not build a road grid');
      warmed = true;
      return true;
    },
    kindAt(x) {
      assert.ok(!inside(x), 'lane should not query road triangles');
      classified = true;
      return x >= 45 && x <= 51 ? 1 : 2;
    },
  }, x => water && inside(x) ? 3 : 0);
  const it = homeSearch(graph, 0, 6.6, 0, ok, () => !!signal, warm);
  let r;
  do { r = it.next(); } while (!r.done);
  assert.ok(warmed && classified, 'the street must still check the road surface');
  // A second rider leaving the same stop reuses the route, including
  // negative results for a crossing, water or an obstructed lane.
  const unexpected = () => assert.fail('a cached stretch was probed again');
  const repeat = homeSearch(graph, 0, 6.6, 0, unexpected, unexpected, unexpected);
  let next;
  do { next = repeat.next(); } while (!next.done);
  assert.deepEqual(next.value, r.value);
  return r.value;
}
assert.equal(route()?.e.id, 1);
assert.equal(route({ water: true }), null);
assert.equal(route({ roof: true }), null);
assert.equal(route({ signal: true }), null);
console.log('[PASS] Home lanes avoid water and roofs and keep street signal checks');

// Each yield must release the main thread even where a long curb is blocked.
const turn = { id: 0, u: 0, v: 1, kr: true, c: 2, w: 14, L: 100, mx: 50, mz: 0, pts: [0, 0, 100, 0] };
const alley = { id: 1, u: 1, v: 2, kr: true, c: 4, w: 4, L: 80, mx: 140, mz: 0, pts: [100, 0, 180, 0] };
let probes = 0, total = 0, peak = 0;
const graph = { edges: [turn, alley] };
const it = homeSearch(graph, 0, 8.6, 0, (x, z) => {
  probes++;
  return x > 30 && x < 77 ? -1 : 2;
});
let r;
do {
  probes = 0;
  r = it.next();
  total += probes;
  if (peak < probes) peak = probes;
} while (!r.done);
console.log('Blocked curb, peak and total probes', peak, total);
assert.ok(total >= 60 && !r.value);
assert.ok(peak <= 2, 'blocked curb probes between yields ' + peak);
