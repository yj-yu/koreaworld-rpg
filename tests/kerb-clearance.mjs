import assert from 'node:assert/strict';
import { createBypass, gap } from '../public/traffic-ext/bypass.js';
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

// A second responder stops in the bay after the route was planned.
// The first 30 cm after a gear change must be checked before pulling away.
for (const dir of [-1, 1]) for (const hz of [20, 60]) {
  const m = new Float64Array(16), q = new Float64Array(16);
  m[0] = m[4] = 20 - .6 * dir;
  m[7] = q[7] = 1;
  const van = { active: true, len: 5, wid: 2, edge: { L: 60 }, motion: m };
  const other = { active: false, len: 5, wid: 2, motion: q };
  const by = createBypass({
    agents: [van, other], st: { mode: 'fly' }, surf: () => 0,
    laneMin: () => -2, laneRight: () => 3, laneCount: () => 1, laneOffset: () => 0,
    sample: (e, p) => { p[1] = 0; p[2] = 1; p[3] = 0; },
  });
  const path = [-.6, -.3, 0, -.3, -.6, -.9].map((d, i) => ({
    x: 20 + dir * d, z: 0, tx: 1, tz: 0, d: i < 3 ? dir : -dir,
  }));
  by.follow({ ag: van, state: 'there' }, path);
  const step = () => van.yard.drive(van, m, 1 / hz);
  for (let i = 0; i < 2 * hz && van.yard.i < 2; i++) step();
  assert.equal(van.yard.i, 2);
  other.active = true;
  q[4] = 20 - 5.14 * dir;
  for (let i = 0; i < hz; i++) {
    step();
    assert.ok(gap(m[4], m[6], m[7], m[8], 5, 2, q[4], 0, 1, 0, 5, 2) >= .139,
      `keep the gap when changing gear from ${dir} at ${hz} Hz`);
  }
  other.active = false;
  for (let i = 0; i < 3 * hz && van.yard; i++) step();
  assert.ok(!van.yard && Math.abs(m[4] - path.at(-1).x) < 1e-6, 'finish once the bay is clear');
}
