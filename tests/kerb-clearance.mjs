import assert from 'node:assert/strict';
import { gap } from '../public/traffic-ext/bypass.js';
import { createKerb, tuckPath } from '../public/traffic-ext/kerb.js';

// A patrol car is already abreast of an engine in a two-way alley.
// It can pass parallel to the engine and then steer into the free bay.
const len = 4.635, wid = 1.89;
const truck = [45.4, 1.07, 1, 0, 8.6, 2.45];
const road = {
  s: 44.16, lo: -1.21, len, wid, from: 5, to: 101,
  inner: () => -1.355, kerb: () => 1.355, at: s => [s, 0, 1, 0],
  dots: [], cars: [truck], cost: s => Math.abs(s - 60),
};
const clearance = p => gap(p.x, p.z, p.tx, p.tz, len, wid, ...truck);
const path = tuckPath(road);
assert.ok(path, 'clear the engine before moving over');
assert.ok(path.every(p => clearance(p) >= .11 - 1e-6));
assert.ok(clearance(path.at(-1)) >= .25);
assert.equal(path.at(-1).z, road.kerb());

// Less than ten centimetres of clearance, or no free parallel exit.
assert.equal(tuckPath({ ...road, lo: -1.17 }), null);
assert.equal(tuckPath({
  ...road, cars: [truck, [36, -1.21, 1, 0, 4.7, 1.89], [52, -1.21, 1, 0, 4.7, 1.89]],
}), null);
console.log('[PASS] parallel kerb clearance');

// Early responders can stop with half a turn still to travel. Their
// position is on the curve, not on the destination road's centreline.
function corner(blocked, early = true, { kind, carry, people = [] } = {}) {
  let route;
  const kerb = createKerb({
    laneRight: () => 2.6, laneMin: () => -1.35,
    sample: (edge, p) => { p[1] = 0; p[2] = 1; p[3] = 0; },
  }, {
    around: () => blocked ? [[4, -.5, .3]] : people, bodies: () => [],
    follow: (dispatch, line) => { route = line; },
  });
  const ag = {
    edge: { ly: {}, L: 60 }, len: 4.8, wid: 1.9, lo: 0,
    motion: [0, 0, 0, 0, 2, 0, -2, Math.SQRT1_2, Math.SQRT1_2],
    cv: [0, -8, 0, 0, 8, 0, 8, 1],
  };
  const run = { ag, x: 20, z: 2, o: { early }, kind, carry };
  if (kerb.begin(run)) kerb.step(run, .1);
  return route;
}
const exit = corner(false);
assert.ok(exit && exit[0].x === 2 && exit[0].z === -2);
assert.ok(exit.filter(p => p.s <= 8).every((p, i) => !i || Math.hypot(p.x - exit[i - 1].x, p.z - exit[i - 1].z) <= .301));
assert.ok(Math.abs(exit.at(-1).z - 1.35) < .01);
assert.equal(corner(true), undefined, 'a pedestrian on the bend blocks the approach');
assert.equal(corner(false, false), undefined, 'no early handover during a normal turn');

// A bystander near the bay is clear of the turning van, but would be
// directly behind the doors. Only a crew unloading a bed needs more room.
const crew = { kind: 'ambulance', people: [[15, 2, .3]] };
const arriving = corner(false, true, crew);
assert.deepEqual(arriving[0], exit[0], 'keep the actual position and heading on the bend');
assert.equal(arriving.at(-1).s, 22);
assert.equal(corner(false, true, { ...crew, carry: true }).at(-1).s, 20);
assert.equal(corner(false, true, { ...crew, kind: 'police' }).at(-1).s, 20);
assert.equal(corner(true, true, crew), undefined, 'extra rear clearance never bypasses somebody on the bend');
