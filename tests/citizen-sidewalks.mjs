import assert from 'node:assert/strict';
import { sidewalkQueue } from '../public/npc/sidewalk-queue.js';

// A unit of generator work costs exactly one ms, independent of the machine.
const roads = new Map(), cache = new Map(), starts = [];
let clock = 0;
const road = (x, z) => roads.get(x + ',' + z);
function* build(tx, tz, key, pk) {
  starts.push(key);
  for (let i = 0; i < 4; i++) { clock++; yield; }
  return { tx, tz, pk, chs: [{}] };
}
function* link(nets) {
  const edges = new Map();
  for (const n of nets) {
    edges.set(n.chs[0], { peers: nets.filter(p => p !== n).map(p => p.pk) });
    clock++;
    yield;
  }
  return edges;
}
const paths = sidewalkQueue(cache, road, build, link, () => clock);
function tick(low = false, x = 0) {
  const before = clock, changed = paths.tick(x, 0, low);
  assert.ok(clock - before <= (low ? 1 : 2));
  return changed;
}
const settle = (low, x) => {
  for (let i = 0; i < 100; i++) tick(low, x);
  const before = clock;
  assert.equal(tick(low, x), false);
  assert.equal(clock, before);
};

roads.set('1,0', {});
roads.set('0,0', {});
roads.set('2,0', {});
tick();
assert.equal(clock, 2);
assert.equal(cache.size, 0);
const replacement = {};
roads.set('0,0', replacement);
tick(true);
assert.equal(clock, 3);
assert.deepEqual(starts, ['0,0', '0,0']);
// One more tick for the final link after the four geometry steps.
for (let i = 0; i < 3; i++) assert.equal(tick(true), false);
assert.equal(cache.size, 0);
assert.equal(paths.at(0, 0), undefined, 'geometry alone is not a walkable route');
assert.equal(tick(true), false);
assert.equal(cache.size, 0);
assert.equal(tick(true), true);
assert.equal(cache.get('0,0').pk, replacement);
const walker = paths.at(0, 0).chs[0];
assert.deepEqual(walker.peers, []);
while (!cache.has('1,0') && clock < 20) tick(true);
tick(true);
assert.deepEqual(walker.peers, [], 'no partial junction on a live chain');
assert.equal(paths.active(0, 0).length, 1);
roads.set('1,0', {});
settle(true);
assert.equal(paths.at(0, 0).chs[0], walker);
assert.equal(walker.peers[0], road(1, 0), 'abandon obsolete links even at the same address');
assert.equal(cache.size, 2);
settle(false);
assert.equal(cache.size, 3);
assert.equal(paths.active(0, 0).length, 2);
assert.equal(paths.at(2, 0), undefined, 'the prefetch ring is not populated');
roads.delete('1,0');
assert.equal(tick(), true);
settle(false);
assert.deepEqual(walker.peers, []);
roads.set('0,0', {});
assert.equal(tick(), true);
assert.equal(paths.at(0, 0), undefined);
roads.set('42,0', {});
settle(false, 42);
assert.deepEqual([...cache.keys()], ['42,0']);
assert.equal(paths.at(42, 0).pk, road(42, 0));
roads.set('43,0', {});
tick(false, 42);
paths.clear();
assert.equal(cache.size, 0);
assert.deepEqual(paths.active(42, 0), []);
settle(false, 42);
assert.equal(paths.active(42, 0).length, 2);
// A slow first render may allow an extra slice. No timer may publish an
// unfinished network, run in a hidden tab or revive a discarded scene.
const timers = new Map(), oldSet = globalThis.setTimeout, oldClear = globalThis.clearTimeout;
const oldDocument = globalThis.document, oldScheduler = globalThis.scheduler;
try {
  globalThis.document = { hidden: false };
  globalThis.scheduler = undefined;
  globalThis.setTimeout = (fn, delay, task) => {
    timers.set(task, () => {
      timers.delete(task);
      clock += delay;
      fn(task);
    });
    return task;
  };
  globalThis.clearTimeout = key => timers.delete(key);
  paths.clear();
  tick();
  assert.equal(timers.size, 1);
  const run = () => timers.values().next().value();
  const start = clock;
  run();
  assert.equal(clock - start, 51);
  document.hidden = true;
  run();
  assert.equal(clock - start, 59);
  assert.equal(timers.size, 0);
  document.hidden = false;
  tick(true);
  run();
  run();
  assert.equal(timers.size, 0, 'junctions finish without waiting for another render');
  assert.equal(cache.size, 0);
  assert.equal(paths.at(0, 0), undefined);
  assert.equal(tick(), true, 'publish on the very next simulation tick');
  assert.equal(paths.at(0, 0), cache.get('0,0'));
  assert.equal(cache.size, 1);
  paths.clear();
  tick();
  paths.clear();
  assert.equal(timers.size, 0);
  const background = [];
  globalThis.scheduler = { postTask(fn, options) {
    assert.equal(options.priority, 'background');
    background.push(fn);
  } };
  tick();
  run();
  assert.equal(background.length, 1);
  roads.set('0,0', {});
  const stale = clock;
  background.shift()();
  assert.equal(clock, stale, 'discard a background task when the road changes');
  tick();
  run();
  paths.clear();
  background.shift()();
  assert.equal(background.length, 0);
  assert.equal(cache.size, 0);
  tick();
  run();
  for (let i = 0; i < 6 && background.length; i++) background.shift()();
  assert.equal(background.length, 0, 'background work stops before publishing');
  assert.equal(paths.at(0, 0), undefined);
  assert.equal(tick(), true);
  assert.equal(paths.at(0, 0).pk, road(0, 0));
} finally {
  if (oldScheduler === undefined) delete globalThis.scheduler;
  else globalThis.scheduler = oldScheduler;
  globalThis.setTimeout = oldSet;
  globalThis.clearTimeout = oldClear;
  if (oldDocument === undefined) delete globalThis.document;
  else globalThis.document = oldDocument;
}
console.log('[PASS] Budgeted sidewalk builds, atomic junctions, replacement, travel and disposal');
