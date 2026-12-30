import assert from 'node:assert/strict';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { stopsNear } from '../public/traffic-ext/dispatch.js';

// A taxi comes out of a turn before it can pull over. The very first
// sample (4.475 m) is in the junction itself, regardless of road width.
function stops(width, options = {}, request = {}, length = 100) {
  const e = { L: length, w: width, pts: [0, 0, length, 0], cumLen: [0, length] };
  const p = { kind: 'taxi', x: 0, z: width / 2 - 1.4, ...request };
  return stopsNear(p, [e], sampleEdgeAt, { len: 4.95, ...options });
}
const position = (...args) => stops(...args)[0][1];
for (const width of [12, 20, 28]) {
  const s = position(width);
  assert.ok(s >= 15 && s < 32, 'leave room to pull over on a ' + width + ' m road');
  assert.equal(position(width, {}, { x: 60 }), 60.475);
  // Short roads, limited walking range and disallowed kerbs must still
  // yield a legal pickup when there is no room farther down the road.
  assert.ok(position(width, {}, {}, 16) < 11);
  assert.equal(position(width, { reach: 6 }), 4.475);
  assert.equal(position(width, { ok: (e, s) => s < 5 }), 4.475);
  assert.equal(stops(width, { ok: () => false }).length, 0);
  assert.equal(position(width, {}, { kind: 'ambulance' }), 4.475);
  assert.equal(position(width, {}, { lane: () => 0 }), 4.475);
}
assert.equal(position(6), 4.475);
console.log('[PASS] taxi kerb approach, constrained kerbs, narrow roads and emergency priority');
