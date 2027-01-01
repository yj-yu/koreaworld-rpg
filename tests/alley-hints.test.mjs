import test from 'node:test';
import assert from 'node:assert/strict';
import { morning, choice, possible, replay } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { floods } from '../public/journey/alley/flood-streets.js';
import { searches } from '../public/journey/alley/search-streets.js';
import { remainingStops } from '../public/journey/alley/distances.js';
import { construct, template } from '../public/journey/alley/blueprint.js';

// Reference deliberately retains distinct energy levels. It uses neither
// the relaxed distances nor the dominance rule from the hint planner.
function breadthFirst(block, start) {
  let front = [start];
  while (front.length) {
    const layer = new Map();
    for (const state of front) {
      for (const { next } of possible(block, state)) {
        if (next.result === 'home') return next.turn - start.turn;
        if (next.result) continue;
        const id = [next.at, next.energy, next.trust, next.found, next.pump, next.used].join('/');
        layer.set(id, next);
      }
    }
    front = [...layer.values()];
  }
  return null;
}

for (const block of [...floods, ...searches, construct(template('search')).block]) {
  test(block.id + ' guided hints agree with exhaustive moves and remain valid after scrubbing', () => {
    const start = morning(block);
    const path = trail(block, start);
    const length = breadthFirst(block, start);
    assert.equal(path.length, length);
    const states = [start, ...replay(block, path).events.map(e => e.next)];
    const bound = remainingStops(block);
    for (const state of states.slice(0, -1)) assert.ok(bound(state) <= length - state.turn);
    const original = path.slice();
    path.fill('watch');
    for (const state of states.reverse()) {
      const suffix = trail(block, state);
      assert.deepEqual(suffix, original.slice(state.turn));
      suffix.pop();
    }
    assert.deepEqual(trail(block, start), original);
  });
}

test('changing available energy or pump duration cannot reuse the old suffix', () => {
  const block = floods[1];
  const start = morning(block);
  const initial = trail(block, start);
  const tired = { ...start, energy: 0 };
  const alternative = trail(block, tired);
  assert.equal(alternative?.length ?? null, breadthFirst(block, tired));
  assert.ok(choice(block, tired, initial[0]).error);
  const events = replay(block, initial).events;
  const pump = events.find(event => event.key === 'drainWater').next;
  trail(block, pump);
  const spent = { ...pump, pump: 0 };
  assert.equal(trail(block, spent)?.length ?? null, breadthFirst(block, spent));
});

test('one earlier call changes the number of interactions left on the final perch', () => {
  const block = floods[0];
  const start = morning(block);
  const events = replay(block, trail(block, start)).events;
  const soothed = events.find(e => e.event === 'soothed').next;
  const reset = { ...soothed, trust: 0 };
  for (const state of [soothed, reset]) {
    assert.equal(trail(block, state)?.length ?? null, breadthFirst(block, state));
  }
  assert.equal(remainingStops(block)(reset), remainingStops(block)(soothed) + 1);
});

test('a late arrival, changed reading schedule or completed game cannot borrow an earlier solution', () => {
  const block = searches[2];
  const start = morning(block);
  const path = trail(block, start);
  assert.equal(trail(block, { ...start, turn: block.turns - 1 }), null);
  assert.deepEqual(trail(block, replay(block, path).state), []);
  const closed = { ...block, search: { ...block.search,
    stations: block.search.stations.map(s => ({ ...s, window: [0, 0] })),
  } };
  assert.equal(trail(closed, start), null);
  assert.deepEqual(trail(block, start), path);
});
