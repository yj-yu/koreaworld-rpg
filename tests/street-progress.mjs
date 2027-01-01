import assert from 'node:assert/strict';
import { along, findWay, streetGraph } from '../public/nav/street-graph.js';
import { follow } from '../public/nav/street-route.js';

const road = [3, 6, 0, 0, 100, 0];
// The final ring can be smaller than the initial 200 m, or fall
// between expansion steps. Both origin and destination use it.
const simple = streetGraph([{ roads: [road] }]);
for (const mode of ['walk', 'drive']) {
  for (const far of [0, 35, 199, 200, 201, 700, 701, 2450, 2499, 2500]) {
    const start = [10, -far], end = [90, far];
    const way = findWay(simple, start, end, { mode, far });
    assert.equal(way.len, 80);
    assert.equal(way.end, far);
    assert.equal(findWay(simple, start, [90, far + .01], { mode, far }), null);
    assert.equal(findWay(simple, [10, -far - .01], end, { mode, far }), null);
  }
}

// The reverse carriageway is inside 200 m. The closer heading match
// lies just outside. A pedestrian ignores the heading of the vehicle.
{
  const graph = streetGraph([{ roads: [[3, 6, 0, 199, 100, 199], [3, 6, 0, 206, 100, 206]], ow: '21' }]);
  const yaw = -Math.PI / 2;
  assert.deepEqual(findWay(graph, [10, 0], [90, 206], { yaw }).pts, [[10, 206], [90, 206]]);
  assert.deepEqual(findWay(graph, [10, 0], [90, 199], { yaw, mode: 'walk' }).pts, [[10, 199], [90, 199]]);
}

// A pin exactly at either junction need not travel along the one-way street.
// A pin just inside the segment still has to respect the arrow.
for (const dir of ['1', '2']) {
  const roads = [road, [3, 6, 0, 0, 0, 100], [3, 6, 100, 0, 100, 100]];
  const graph = streetGraph([{ roads, ow: dir + '00' }]);
  const start = dir === '1' ? 0 : 100, end = 100 - start;
  assert.equal(findWay(graph, [start, 0], [start, 50]).len, 50);
  assert.equal(findWay(graph, [end, 50], [end, 0]).len, 50);
  assert.equal(findWay(graph, [end, 0], [start, 0]), null);
  assert.equal(findWay(graph, [end, 0], [start, 0], { mode: 'walk' }).len, 100);
  const inside = start ? 99 : 1;
  assert.equal(findWay(graph, [inside, 0], [start, 50]), null);
  assert.equal(findWay(graph, [end, 50], [100 - inside, 0]).end, 1);
}

// Independent full scan, including retraced segments and repeated points.
function reference(pts, x, z, from) {
  let rest = 0, score = Infinity, result;
  for (let i = pts.length - 1; i > 0; i--) {
    const [a, b] = pts[i - 1], dx = pts[i][0] - a, dz = pts[i][1] - b;
    const length = Math.sqrt(dx * dx + dz * dz);
    const t = length ? Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))) : 0;
    const off = Math.hypot(a + t * dx - x, b + t * dz - z);
    const rank = off + (Math.abs(from - i) > 12 ? 15 : 0);
    if (rank < score) {
      result = { i, off, left: rest + (1 - t) * length };
      score = rank;
    }
    rest += length;
  }
  return result;
}
for (const n of [2, 31, 64, 65, 66, 96, 97, 128, 256, 4097]) {
  const pts = Array.from({ length: n }, (_, i) => [i % 170, Math.floor(i / 170) * 12]);
  if (n > 64) pts[32] = pts[31];
  for (let j = 0; j < 120; j++) {
    const from = j * 53 % n, x = j * 17 % 211, z = j * 29 % 315;
    assert.deepEqual(along({ pts }, x, z, from), reference(pts, x, z, from));
  }
}
const line = { pts: Array.from({ length: 300 }, (_, i) => [i * 10, 0]) };
assert.deepEqual(along(line, 2005, 25, 1), { i: 201, off: 25, left: 985 });
line.pts.push([3000, 0]);
assert.deepEqual(along(line, 2005, 25, 1), { i: 201, off: 25, left: 995 });
assert.deepEqual(along({ pts: [[0, 0]] }, 3, 4), { i: 0, off: 5, left: 0 });

// Drive the real follower with a manual clock. Deliver queued replies and
// errors even after termination to exercise both cancellation paths.
const workers = [], timers = new Set();
let now = 0, updates = 0;
class Planner {
  constructor() { workers.push(this); }
  postMessage(data) { if (data.to) this.request = data; }
  terminate() { this.closed = true; }
  finish() { this.onmessage({ data: { way: { pts: [[0, 0], this.request.to], len: 80, end: 0 } } }); }
}
const mocks = {
  Worker: Planner, document: { hidden: false }, performance: { now: () => now },
  setInterval(fn) { timers.add(fn); return fn; },
  clearInterval(fn) { timers.delete(fn); }
};
const saved = Object.getOwnPropertyDescriptors(globalThis);
function tick(ms) {
  now += ms;
  for (const fn of [...timers]) fn();
}
try {
  Object.assign(globalThis, mocks);
  const goal = { x: 100, z: 0, walkTo: { x: 80, z: 0 } };
  const map = { phoneGoal: goal, network: () => ({ key: 1, sets: [] }), streetChanged() { updates++; } };
  const st = { pos: { x: 0, z: 0 }, mode: 'walk' };
  follow({ map, st });
  assert.deepEqual(workers[0].request.to, [80, 0]);
  goal.walkTo.x = 90;
  tick(500);
  assert.ok(workers[0].closed);
  assert.equal(workers.length, 1);
  tick(3500);
  assert.deepEqual(workers[1].request.to, [90, 0]);
  workers[0].finish();
  workers[0].onerror();
  assert.equal(updates, 0);
  assert.ok(!workers[1].closed);
  workers[1].finish();
  assert.equal(map.street(goal).left, 90);
  st.mode = 'drive';
  tick(4000);
  assert.equal(map.street(goal), null);
  assert.equal(workers[2].request.options.mode, 'drive');
  goal.x = 120;
  workers[2].finish();
  assert.equal(map.street(goal), null);
  tick(4000);
  assert.deepEqual(workers[3].request.to, [120, 0]);
  map.phoneGoal = null;
  tick(500);
  workers[3].finish();
  assert.ok(workers.every(w => w.closed));
  assert.equal(timers.size, 0);
  assert.equal(map.street(goal), null);
} finally {
  for (const key of Object.keys(mocks)) {
    if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
    else delete globalThis[key];
  }
}
console.log('street progress ok');
