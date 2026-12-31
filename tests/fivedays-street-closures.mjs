import assert from 'node:assert/strict';
import { createClosures, shareAlong } from '../public/fivedays/streets.js';
import * as theme from '../public/fivedays/theme.js';

const edge = (pts, more) => ({
  kr: 1, c: 3, pts,
  mx: (pts[0] + pts[2]) / 2,
  mz: (pts[1] + pts[3]) / 2,
  cf: 0, ...more,
});
const edges = [
  edge([0, 0, 60, 0]),
  edge([30, -30, 30, 30]),
  edge([0, 0, 60, 0], { c: 2 }),
  edge([0, 0, 60, 0], { cf: 1 }),
];
let traffic = { edges };
const closures = createClosures(() => traffic);
const market = { no: 4, x: 0, z: 0, closed: [[0, 0, 60, 0]], traders: [1], now: { hour: 10 } };

assert.equal(shareAlong([0, 1, 60, 1], market.closed), 1);
assert(shareAlong([-60, 1, 60, 1], market.closed) < .6);
closures.update(market);
assert.deepEqual(edges.map(e => e.cf), [1, 0, 0, 1]);
assert.deepEqual(closures.status, { active: true, market: 4, edges: 1, metres: 60 });

closures.update({ ...market, now: { hour: 19 } });
assert.deepEqual(edges.map(e => e.cf), [0, 0, 0, 1]);
assert.deepEqual(closures.status, { active: false, market: null, edges: 0, metres: 0 });

console.log('Five-day market road closure status passed');

// Replacing the graph with a list that shares its tail must still release
// the old market marks and apply the closure to the new edge objects.
closures.update(market);
const replacement = edge([0, 0, 60, 0]);
traffic = { edges: [replacement, ...edges.slice(1)] };
closures.update(market);
assert.equal(edges[0].cf, 0);
assert.equal(replacement.cf, 1);
assert.equal(edges[3].cf, 1);
const current = closures.status;
closures.update(market);
assert.equal(closures.status, current, 'unchanged graph does not allocate status');
traffic = null;
closures.update(null);
assert.equal(replacement.cf, 0);
assert.equal(edges[3].cf, 1);
const inactive = closures.status;
closures.update(null);
assert.equal(closures.status, inactive, 'idle scans reuse the inactive record');

// Exercise the public scene hook through theme.sites, including the lazy
// live module and the owner that survives while the countryside is unloaded.
const previous = globalThis.__game;
const scene = { userData: {} };
const signal = new AbortController();
globalThis.__game = { scene, hour: 20 };
try {
  const env = { signal: signal.signal, json: async () => ({ markets: [] }) };
  const owner = await theme.load(env);
  theme.sites(owner, 0, 0, 190, env);
  const api = scene.userData.fiveDays;
  assert.equal(api.roadClosures(), null, 'no live controller yet');
  traffic = { edges };
  closures.update(market);
  owner.live = { closures, visit() {}, dispose() { closures.dispose(); } };
  assert.equal(api.roadClosures(), closures.status, 'query uses the current owner');
  theme.away(owner);
  assert.equal(api.roadClosures(), null, 'leave releases the controller');
  assert.equal(edges[0].cf, 0);
  assert.equal(edges[3].cf, 1);
  signal.abort();
  assert.equal(scene.userData.fiveDays, undefined);
} finally {
  globalThis.__game = previous;
}
console.log('Five-day market road closure scene handoff passed');
