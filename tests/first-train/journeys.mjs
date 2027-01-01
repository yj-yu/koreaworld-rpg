import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, options, outcome } from '../../public/journey/first-train/engine.js';
import { nights, wetMinutes, clock } from '../../public/journey/first-train/nights.js';
import { places, walks, nextServices } from '../../public/journey/first-train/network.js';
import { neighbors } from '../../public/journey/first-train/neighbors.js';

function play(id, keys) {
  let state = start(id);
  for (const key of keys.split(' ')) {
    const before = structuredClone(state);
    const action = options(state).find(a => a.key === key);
    assert.ok(action, key);
    assert.equal(action.blocked, undefined, key);
    state = step(state, key);
    assert.equal(state.at, action.to);
    assert.equal(state.minute - before.minute, action.minutes);
    assert.equal(state.energy - before.energy, action.energy);
    assert.equal(state.spent + state.cash, nights[id].cash);
    assert.ok(state.energy >= 0 && state.energy <= 100);
  }
  return state;
}

const solutions = {
  clear: 'press/home',
  rain: 'soup taxi walk/home',
  frugal: 'walk/hapjeong walk/dangsan walk/home',
  shift: 'press/home',
  crossing: 'take/bread walk/hapjeong give eat walk/dangsan walk/home',
  transfer: 'press/hapjeong river/station walk/home',
  wake: 'alarm first/home',
  relay: 'take/bread walk/hapjeong give take/types walk/dangsan give walk/home'
};

test('all nights have a playable solution starting from a fresh wallet', () => {
  assert.deepEqual(Object.keys(solutions), Object.keys(nights));
  for (const [id, keys] of Object.entries(solutions)) {
    const result = play(id, keys);
    assert.equal(outcome(result), 'won', id);
    assert.deepEqual(options(result), []);
    assert.throws(() => step(result, 'rest'), RangeError);
  }
});

test('arriving home is separate from meeting the personal challenge', () => {
  const tired = play('rain', 'taxi walk/home');
  assert.ok(tired.energy < 40);
  assert.equal(outcome(tired), 'home');
  const expired = play('transfer', 'owl/hapjeong river/station walk/home');
  assert.equal(expired.transfers, 0);
  assert.equal(outcome(expired), 'home');
  const connected = play('transfer', solutions.transfer);
  assert.equal(connected.transfers, 1);
  assert.equal(connected.spent, 2100 + 2300 - 1000);
});

test('the timetable uses the current stop, includes the exact departure, and never runs backwards', () => {
  function owl(minute) {
    return nextServices('hongdae', minute).filter(r => r.line.id === 'owl');
  }
  assert.deepEqual(owl(20).map(r => r.to), ['hapjeong', 'hall', 'dangsan']);
  assert.equal(owl(20)[0].wait, 0);
  assert.equal(owl(21)[0].departure, 58);
  assert.equal(owl(293).length, 0);
  assert.equal(nextServices('home', 0).length, 0);
  assert.equal(nextServices('sinchon', 330, 8)[0].departure, 330);
  assert.equal(clock(334), '05:34');
});

test('transfer validity is measured at departure, not when the button is pressed', () => {
  const state = start();
  function fare(until, line) {
    const s = { ...state, ticket: { until, line } };
    return options(s).find(a => a.key === 'owl/hall').cost;
  }
  assert.equal(fare(19, 'river'), 2500);
  assert.equal(fare(20, 'river'), 1500);
  assert.equal(fare(21, 'owl'), 2500);
});

test('rain overlaps half-open intervals and the umbrella only changes effort', () => {
  const night = nights.rain;
  assert.equal(wetMinutes(night, 0, 40), 0);
  assert.equal(wetMinutes(night, 39, 2), 1);
  assert.equal(wetMinutes(night, 135, 110), 0);
  assert.equal(wetMinutes(night, 130, 120), 10);
  const state = start('rain');
  const bare = step(state, 'walk/hapjeong');
  const dry = step({ ...state, umbrella: true }, 'walk/hapjeong');
  assert.equal(bare.minute, dry.minute);
  assert.equal(dry.wet, 11);
  assert.ok(dry.energy > bare.energy);
});

test('an unfinished errand is returned once even if the journey continues', () => {
  const state = play('clear', 'take/bread alarm');
  assert.equal(state.carry, null);
  assert.deepEqual(state.missed, ['bread']);
  assert.equal(state.snack, false);
  assert.throws(() => step(state, 'give'));
  const returned = play('clear', 'take/bread return');
  assert.throws(() => step(returned, 'take/bread'));
  const delivered = play('clear', 'take/bread walk/hapjeong give');
  assert.equal(delivered.snack, true);
  assert.throws(() => step(step(delivered, 'eat'), 'eat'));
});

test('all walks have a reverse edge and all neighbors are on the board', () => {
  for (const id of Object.keys(places)) {
    const routes = walks(id);
    assert.ok(routes.length > 0);
    for (const route of routes) {
      const reverse = walks(route.to).find(r => r.to === id);
      assert.equal(reverse.minutes, route.minutes);
      assert.equal(reverse.bridge, route.bridge);
    }
  }
  for (const { from, to } of Object.values(neighbors)) {
    assert.ok(places[from] && places[to]);
    assert.notEqual(from, to);
  }
});

test('an illegal command cannot mutate the wallet or skip the deadline', () => {
  const state = start('shift');
  const before = structuredClone(state);
  for (const key of ['first/home', 'give', 'walk/home', 'constructor', null]) {
    assert.throws(() => step(state, key), RangeError);
  }
  assert.deepEqual(state, before);
  assert.throws(() => step({ ...state, cash: 0 }, 'taxi'));
  assert.throws(() => step({ ...state, energy: 0 }, 'walk/sangsu'));
  assert.equal(outcome({ ...state, minute: 119 }), 'late');
  assert.throws(() => start('constructor'));
});
