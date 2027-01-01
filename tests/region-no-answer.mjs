// A jump across the northern line whose files never answer gives the world back and can be tried again (src/region-travel.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock } from 'node:test';
import { firstBoundary, possible, regionTravel } from '../src/region-travel.js';
import * as module from '../public/app-ext/crossing.js';

const says = [];
let calls = 0, answer = false;
const good = { crossing: async () => ({ needed: () => false, travel: async () => true }) };
const load = () => (calls++, answer ? Promise.resolve(good) : new Promise(() => {}));
const region = regionTravel({}, () => {}, message => says.push(message), load, 50);
const first = region.travel(0, -300000);
assert.equal(region.busy, true);
assert.equal(await Promise.race([first, new Promise(r => setTimeout(r, 2000, 'stuck'))]), false);
assert.equal(region.busy, false, 'the world runs again');
assert.equal(says.length, 1, 'the player is told');
answer = true;
assert.equal(await region.travel(0, -300000), true, 'a second try asks again');
assert.equal(calls, 2);

// The early table must be identical to an ordinary crossing, including
// confirmation on a manual trip. No terrain is requested by the warm-up.
const x = -108108, z = -161199, events = [];
const world = {
  async enableKorea() {
    events.push('Korea');
    return {
      async enableNorth() { events.push('north'); },
      north: { async warm() { events.push('warm'); } },
    };
  },
  async ensureInitial() { events.push('ground'); },
};
const original = globalThis.fetch;
const table = readFileSync(new URL('../public/data/frontier.bin', import.meta.url));
let requests = 0, mode = 'ok';
const files = async () => module;
globalThis.fetch = async url => {
  assert.equal(url, 'data/frontier.bin');
  requests++;
  if (mode === 'hang') return new Promise(() => {});
  return new Response(table, { status: mode === 'ok' ? 200 : 503 });
};
try {
  await firstBoundary(0, 0, files);
  assert.equal(requests, 0);
  await firstBoundary(x, z, files);
  await firstBoundary(x, z, files);
  assert.equal(requests, 1);
  assert.deepEqual(events, []);
  const gate = await module.crossing(world, () => events.push('pause'), possible, async () => false);
  assert.equal(requests, 1, 'travel takes the in-flight lookup');
  assert.equal(gate.needed(x, z), true);
  assert.equal(await gate.travel(x, z, false), false);
  assert.deepEqual(events, ['pause']);
  assert.equal(await gate.travel(x, z, true), true);
  assert.deepEqual(events, ['pause', 'Korea', 'north', 'warm', 'ground']);

  mode = 'fail';
  await firstBoundary(x, z, files);
  await new Promise(resolve => setImmediate(resolve));
  mode = 'ok';
  const retry = await module.crossing(world, () => {}, possible);
  assert.ok(retry.needed(x, z));
  assert.equal(requests, 3, 'a failed warm-up is not cached');
  // Test the short deadline and the real one at the exact boundary. A
  // successful retry still decodes the real file, off the travel clock.
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const wait of [50, undefined]) {
      const before = requests, notices = [];
      events.length = 0;
      mode = 'hang';
      await firstBoundary(x, z, files);
      const back = regionTravel(world, () => {}, message => notices.push(message), files, wait);
      const stalled = back.travel(x, z, true);
      await new Promise(resolve => setImmediate(resolve));
      mock.timers.tick((wait ?? 15000) - 1);
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(back.busy, true);
      assert.equal(requests, before + 1);
      assert.equal(notices.length, 0);
      mock.timers.tick(1);
      assert.equal(await stalled, false);
      assert.equal(back.busy, false);
      assert.equal(notices.length, 1);
      assert.deepEqual(events, [], 'a stalled lookup must not load terrain');
      mode = 'ok';
      assert.equal(await back.travel(x, z, true), true);
      assert.equal(requests, before + 2, 'a timed-out warm-up is never reused');
      assert.deepEqual(events, ['Korea', 'north', 'warm', 'ground']);
      assert.equal(back.busy, false);
      assert.equal(notices.length, 1);
    }
  } finally {
    mock.timers.reset();
  }
} finally {
  globalThis.fetch = original;
}
console.log('region no answer ok');
