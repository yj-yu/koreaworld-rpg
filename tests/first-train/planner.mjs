import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, shortlist, priorities, targets, maxLegs } from '../../public/journey/first-train/planner.js';
import { start, step, options, outcome } from '../../public/journey/first-train/engine.js';
import { nights } from '../../public/journey/first-train/nights.js';

function verify(initial, path) {
  const stops = [initial.at];
  let current = initial;
  for (const action of path.actions) {
    assert.deepEqual(options(current).find(a => a.key === action.key), action);
    assert.equal(action.loses, false);
    current = step(current, action.key);
    if (current.at !== stops.at(-1)) stops.push(current.at);
  }
  assert.deepEqual(path.visited, stops);
  assert.equal(stops.length, new Set(stops).size);
  assert.equal(stops.length, path.legs + 1);
  assert.ok(path.legs <= maxLegs);
  assert.deepEqual(path.state, current);
}

test('suggestions replay exactly, with no exceptions for deadlines or insufficient cash', async () => {
  for (const id of Object.keys(nights)) {
    const s = start(id);
    const before = structuredClone(s);
    const results = await plan(s, 'home', { pause: true });
    assert.deepEqual(s, before);
    const suggestions = shortlist(results);
    assert.ok(suggestions.length);
    for (const path of suggestions) {
      verify(s, path);
      assert.equal(path.state.at, 'home');
      assert.equal(outcome(path.state), ['relay', 'crossing'].includes(id) ? 'home' : 'won', id);
    }
  }
});

test('different ways to reach the same destination compete on independent measures', async () => {
  const s = start();
  const result = await plan(s, 'home');
  const front = result.success;
  for (const [key, compare] of Object.entries(priorities)) {
    const best = shortlist(result, key)[0];
    for (const candidate of front) assert.ok(compare(best.state, candidate.state) <= 0);
  }
  assert.equal(shortlist(result, 'cheap')[0].state.cash, s.cash);
  assert.equal(shortlist(result, 'easy')[0].state.walked, 0);
});

test('filters apply to every action including the optional first purchase', async () => {
  const s = start();
  const free = await plan(s, 'home', { noSpending: true, pause: true });
  assert.ok(free.success.length > 0);
  assert.ok(free.success.every(p => p.state.spent === 0));
  const ride = await plan(s, 'home', { noWalk: true, noTaxi: true });
  assert.ok(ride.success.length > 0);
  assert.ok(ride.success.every(p => p.actions.every(a => a.line)));
  assert.deepEqual(shortlist(await plan(s, 'home', { noWalk: true, noSpending: true })), []);
});

test('route to recipient includes hand-off and a plan never silently abandons a parcel', async () => {
  const s = step(start('crossing'), 'take/bread');
  assert.equal(targets(s)[1], 'hapjeong');
  const toClerk = await plan(s, 'hapjeong');
  assert.ok(toClerk.arrival.length);
  for (const path of shortlist(toClerk)) {
    verify(s, path);
    assert.equal(path.actions.at(-1).kind, 'give');
    assert.equal(path.state.carry, null);
    assert.deepEqual(path.state.done, ['bread']);
  }
  const toHome = await plan(s, 'home');
  assert.ok(toHome.success.length);
  for (const path of shortlist(toHome)) {
    verify(s, path);
    assert.deepEqual(path.state.done, ['bread']);
    assert.ok(path.state.bridge);
  }
});

test('obsolete queries stop without delivering results', async () => {
  const s = start();
  const result = await plan(s, 'home', {}, { active: () => false });
  assert.equal(result, null);
  await assert.rejects(plan(s, 'hongdae'), RangeError);
  await assert.rejects(plan(s, 'not-a-stop'), RangeError);
});
