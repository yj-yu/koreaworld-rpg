import assert from 'node:assert/strict';
import test from 'node:test';
import { interruptVisitors } from '../public/lib/visitor.js';
import { startRide } from '../public/visit/east/ride.js';
import { createSite } from '../public/visit/east/site.js';

function scene() {
  const g = { st: { pos: { x: 0, z: 0 } }, npc: { life: { n: { uuid: 'a' } } } };
  const jobs = [];
  let used = 0;
  const site = createSite({
    G: () => g, L: text => text, clear() {}, onFoot: () => true,
    person: () => new Promise((resolve, reject) => jobs.push({ resolve, reject })),
  }, {
    at: [0, 0],
    offers(_, offer) { offer(0, 0, 2, '', 'ride', () => ++used); },
  });
  site.on = true;
  return { g, jobs, site, used: () => used, action() {
    const out = [];
    site.near(0, 0, out);
    return out[0].run;
  } };
}

function actor() {
  return { exits: 0, leave() { this.exits++; } };
}

for (const late of ['resolved', 'rejected']) {
  test('reopening a stand keeps the new host when the previous request is ' + late, async () => {
    const { site, jobs } = scene();
    const old = actor(), current = actor();
    const first = site.host('guide', {});
    site.dismiss('guide');
    const second = site.host('guide', {});
    jobs[1].resolve(current);
    await second;
    if (late === 'resolved') jobs[0].resolve(old);
    else jobs[0].reject(new Error('gone'));
    await first;
    assert.equal(site.person('guide'), current);
    assert.equal(old.exits, late === 'resolved' ? 1 : 0);
    site.dispose();
    assert.equal(current.exits, 1);
  });
}

test('two requests share a pending host and disposal releases a late arrival', async () => {
  const { site, jobs } = scene();
  const a = actor();
  const pending = site.host('guide', {});
  await site.host('guide', {});
  assert.equal(jobs.length, 1);
  assert.equal(site.person('guide'), null);
  site.dispose();
  jobs[0].resolve(a);
  await pending;
  assert.equal(a.exits, 1);
  assert.equal(site.person('guide'), null);
});

test('a failed first request cannot erase a pending replacement', async () => {
  const { site, jobs } = scene();
  const first = site.host('guide', {});
  site.dismiss('guide');
  const second = site.host('guide', {});
  jobs[0].reject(new Error('cancelled'));
  await first;
  const a = actor();
  jobs[1].resolve(a);
  await second;
  assert.equal(site.person('guide'), a);
  site.dispose();
});

test('stale actions cannot start a trip for another visitor or stop another ride', () => {
  const { site, g, used, action } = scene();
  const first = action();
  interruptVisitors(g.st);
  first();
  const second = action();
  g.npc.life.n.uuid = 'b';
  second();
  assert.equal(used(), 0);
  assert.equal(action()(), 1);
  g.st.mode = 'walk';
  const board = () => startRide(site, { place() {} });
  const ride = board();
  assert.ok(ride?.seated);
  const stop = action();
  // A different passenger controller can take the seat before the next
  // site update. No previous prompt should be offered or remain usable.
  const seat = g.st.seat;
  g.st.seat = () => true;
  const offers = [];
  site.near(0, 0, offers);
  assert.deepEqual(offers, []);
  stop();
  assert.equal(used(), 1);
  g.st.seat = seat;
  assert.equal(action()(), 2);
  ride.stop();
  const next = board();
  assert.ok(next?.seated);
  stop();
  assert.equal(used(), 2);
  assert.equal(site.ride, next);
  next.stop();
  const last = action();
  site.dispose();
  last();
  assert.equal(used(), 2);
});
