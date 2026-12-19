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
console.log('[PASS] Traffic grid collisions, cell reuse, surveyed lanes and updated curbs');
