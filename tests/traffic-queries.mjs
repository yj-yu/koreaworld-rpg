// Exercise the same spatial queries used for traffic, impacts and autopilot.
import assert from 'node:assert/strict';
import { createObstacleGrid, CELL_SIZE } from '../src/traffic/obstacles.js';
import { laneOffset, laneCount } from '../src/traffic/lanes.js';

const grid = createObstacleGrid();
const put = (x, z, id) => grid.add(x, 2, z, .5, 0, id, 3, 4);
const ids = (i, j) => grid.at(i, j)?.map(o => o.ref);
for (let k = 0; k < 3; k++) {
  const stride = CELL_SIZE * 128;
  put(-.5, 0, 'left');
  put(stride - .5, 0, 'east');
  put(-.5, -stride, 'south');
  put(-.5, 0, 'left2');
  put(0, 0, 'right');
  assert.deepEqual(ids(-1, 0), ['left', 'left2']);
  assert.deepEqual(ids(127, 0), ['east']);
  assert.deepEqual(ids(-1, -128), ['south']);
  assert.deepEqual(ids(0, 0), ['right']);
  assert.equal(ids(-1, 128), undefined);
  const seen = [];
  grid.visit(-.5, 0, .5, o => seen.push(o.ref));
  assert.deepEqual(seen, ['left', 'left2', 'right']);
  grid.clear();
  grid.visit(0, 0, 1, () => assert.fail('cleared cell visited'));
  for (const [i, j] of [[-1, 0], [127, 0], [-1, -128], [0, 0]]) assert.equal(grid.at(i, j), undefined);
}

// Compare a driver's scan with the full grid, including aliased rows and columns.
for (const i of [-1, 127]) {
  for (const j of [-33, -32, -1, 0, 2, 30, 31, 32, 127]) put(i * CELL_SIZE, j * CELL_SIZE, j);
}
for (const i of [-1, 0, 127, 255]) for (let z = -40; z < 130; z++) for (const width of [3, 5, 7]) {
  const all = [], seen = [];
  for (let j = z; j < z + width; j++) all.push(...(ids(i, j) || []));
  for (let bits = grid.occupied(i, z, width); bits; bits &= bits - 1) {
    seen.push(...(ids(i, z + 31 - Math.clz32(bits & -bits)) || []));
  }
  assert.deepEqual(seen, all);
}
grid.clear();
assert.equal(grid.occupied(-1, -2, 7), 0);

// People on foot enter in one loop: place, speed since the last call, pavement or not.
{
  const { createObstacleGrid } = await import('../src/traffic/obstacles.js');
  const grid = createObstacleGrid(), a = { x: 10, y: 2, z: 5 }, away = { x: 900, z: 0 }, off = { x: 1, z: 1, ab: true };
  let asked = 0;
  const coll = { sidewalkAt: x => { asked++; return x < 10.2 ? 3 : -1e9; } };
  const step = t => { grid.clear(); grid.walkers([a, null, away, off], 0, 1, 0, t, .1, coll); const out = []; grid.visit(0, 0, 40, o => out.push({ ...o })); return out; };
  let [o, ...rest] = step(1);
  assert.equal(rest.length, 0);
  assert.deepEqual([o.x, o.y, o.z, o.r, o.kind, o.vx, o.vz], [10, 2, 5, .45, 4, 0, 0]);
  a.x = 10.1; [o] = step(1.1);
  assert.ok(Math.abs(o.vx - 1) < 1e-9 && o.kind === 4 && o.ref === a);
  assert.equal(asked, 1, 'the pavement is not asked for each step');
  a.x = 10.3; [o] = step(1.2);
  assert.equal(o.kind, 1); assert.equal(asked, 2);
  [o] = step(9);
  assert.equal(o.vx, 0, 'an old place gives no speed'); assert.equal(asked, 3);
}

// Leaving a busy intersection for a small interior does not overwrite
// every slot. Both the general and pedestrian entries must release the
// old people even when that slot will never be used again.
{
  const busy = createObstacleGrid();
  const officers = [{ id: 1 }, { id: 2 }];
  const walkers = Array.from({ length: 12 }, (_, i) => ({ x: i / 2, z: 0 }));
  for (const p of officers) busy.add(-1, 0, 0, .5, 1, p);
  busy.walkers(walkers, 0, 0, 0, 1, .02);
  const rows = [...busy.at(-1, 0), ...busy.at(0, 0)];
  assert.deepEqual(rows.map(o => o.ref), [...officers, ...walkers]);
  const first = {}, second = {}, changed = {}, gate = { rl: 1 }, stopped = {};
  busy.waitFor(first, rows[0]);
  busy.waitFor(first, rows[2]);
  busy.waitFor(second, rows[2]);
  busy.waitFor(changed, rows[2]);
  busy.waitFor(changed, { kind: 0, ref: second });
  busy.waitFor(stopped, { kind: 1, ref: gate });
  assert.equal(first._wr, walkers[0]);
  assert.equal(second._wr, walkers[0]);
  busy.clear();
  assert.equal(first._wr, null);
  assert.equal(second._wr, null);
  assert.equal(changed._wr, second, 'preserve a later decision');
  assert.equal(stopped._wr, gate);
  for (const row of rows) assert.equal(row.ref, null, 'recycled obstacle retains a person');
  const car = {};
  busy.add(100, 0, 100, 0, 0, car);
  assert.equal(busy.at(10, 10)[0], rows[0], 'reuse the row');
  assert.equal(rows[0].ref, car);
  assert.ok(rows.slice(1).every(o => o.ref === null));
  busy.clear();
  assert.equal(rows[0].ref, null);
}

// The first and last surveyed centres are also the limits used to fit a lane.
const reads = [];
const edge = { w: 12, L: 50, ow: true, hd: { ln: {
  n: 3, at(s, lane) { reads.push(lane); return [-3.5, 0, 3.5][lane]; },
} } };
assert.equal(laneCount(edge), 3);
assert.equal(laneOffset(edge, 0, 1.9, 20), -3.5);
assert.deepEqual(reads, [0, 2]);
reads.length = 0;
assert.equal(laneOffset(edge, 2, 1.9, 20), 3.5);
assert.deepEqual(reads, [2, 0]);

// Curbs may arrive or change between calls, including at exactly the same s.
const road = { L: 100, w: 14, clA: [7, 7], crA: [7, 7] };
const original = laneOffset(road, 1, 1.9, 50);
road.crA = [4, 4];
assert.ok(laneOffset(road, 1, 1.9, 50) < original);

// Three points of the same approach share its fixed road limits. Retain the
// narrowest kerb in either direction and resample it for the next vehicle.
{
  let reads = 0, cap;
  const e = { L: 20, w: 12, ow: true, fitLanes: 4, crA: [6, 6, 6, 6, 6],
    get slipLimit() { reads++; return cap; } };
  const outer = width => laneOffset(e, 3, width, 10);
  assert.equal(outer(1.9), 4.5);
  assert.equal(reads, 1, 'one fixed limit per cross section');
  e.crA[3] = 3;
  assert.equal(outer(2.5), 1.45, 'bus approaching a narrower kerb');
  e.crA = [6, 2, 6, 6, 6];
  assert.equal(outer(1.9), 0, 'keep the rear of the car clear');
  e.crA = null;
  cap = 3;
  assert.equal(outer(1.9), 1.5, 'slip limit changed');
  cap = undefined;
  e.taperEnd = .4;
  assert.equal(outer(1.9), 0, 'the forward sample is still inside the taper');
}
console.log('[PASS] Traffic grid collisions, cell reuse, surveyed lanes and updated curbs');
