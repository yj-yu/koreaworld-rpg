import assert from 'node:assert/strict';
import test from 'node:test';
import { applyInPlace, decode, encode, merge, validate } from '../public/journey/save-code.js';
import { addressBook } from '../public/journey/move/open.js';
import { levelIds, readMoves } from '../public/journey/move/record.js';
import { moveSession } from '../public/journey/move/session.js';

function complete(level) {
  const game = moveSession(level);
  const { plan, room } = game.state;
  for (const move of plan.solution) game.drop(...move);
  game.depart();
  for (const [id] of plan.solution.slice().reverse()) game.place(...room.solution[id]);
  return game.eat(0).state.data;
}

function cityWith(saved = {}) {
  return {
    core: { saved },
    storeMovingHomes(value) {
      saved.movingHomes = value;
      return true;
    },
  };
}

test('completed homes and a replay in progress survive both SWJ1 formats', async () => {
  const movingHomes = {};
  for (const [i, id] of levelIds.entries()) {
    const home = complete(i);
    const current = { ...home, delivery: home.delivery.slice(0, i), meal: null };
    movingHomes[id] = { home, current };
  }
  const data = { cities: { 부산: 12345 }, movingHomes };
  for (const compress of [true, false]) {
    const code = await encode(data, { compress });
    const result = await decode(code);
    assert.deepEqual(result.dropped, []);
    assert.deepEqual(result.data, data);
    assert.deepEqual(merge(data, result.data), data);
  }
  const later = structuredClone(data);
  later.movingHomes.radio.current.delivery.push(movingHomes.radio.home.delivery[0]);
  later.movingHomes.radio.home = null;
  for (const combined of [merge(later, data), merge(data, later)]) {
    assert.deepEqual(combined.movingHomes.radio.home, movingHomes.radio.home);
    assert.deepEqual(combined.movingHomes.radio.current, later.movingHomes.radio.current);
  }
});

test('a well-formed envelope cannot import an impossible move or a fabricated meal', () => {
  const mutations = [
    h => { h.load[0][1] = -1; },
    h => { h.load[0][2] = 1; },
    h => { h.load[0][2] = undefined; },
    h => { h.load.push(h.load[0]); },
    h => { h.delivery.reverse(); },
    h => { h.delivery.pop(); },
    h => { h.delivery[0][1] = 45; },
    h => { h.delivery[0][1] = 1.5; },
    h => { h.delivery[0] = h.delivery[1]; },
    h => { h.meal = 10; },
    h => { h.meal = null; },
    h => { h.coins = 123; },
  ];
  for (const mutate of mutations) {
    const home = complete(0);
    mutate(home);
    const movingHomes = { radio: { home, current: null } };
    assert.equal(readMoves(movingHomes), null, String(mutate));
    assert.throws(() => validate({ movingHomes }), { code: 'schema' });
  }
  assert.equal(readMoves(JSON.parse('{"__proto__":{}}')), null);
});

test('a restored city invalidates cached sessions even with an in-place object update', () => {
  const city = cityWith();
  const original = addressBook(city).get(0);
  original.drop(...original.state.plan.solution[0]);
  const before = city.core.saved.movingHomes;
  applyInPlace(city.core.saved, { movingHomes: { radio: { home: complete(0), current: null } } });
  assert.equal(city.core.saved.movingHomes, before);
  original.undo();
  assert.equal(original.saved, false);
  const next = addressBook(city).get(0);
  assert.equal(next.state.stage, 'settled');
  assert.equal(next.restart(), true);
  assert.equal(next.home.stars, 3);
  applyInPlace(city.core.saved, { cities: {} });
  assert.equal(addressBook(city).get(0), next);
});

test('quota failure retains session progress and retries the entire book on the next write', () => {
  const city = cityWith();
  const store = city.storeMovingHomes;
  city.storeMovingHomes = () => false;
  const game = addressBook(city).get(1);
  const [first, second] = game.state.plan.solution;
  game.drop(...first);
  assert.equal(game.saved, false);
  assert.equal(city.core.saved.movingHomes, undefined);
  assert.equal(addressBook(city).get(1), game);
  city.storeMovingHomes = store;
  game.drop(...second);
  assert.equal(game.saved, true);
  const load = () => city.core.saved.movingHomes.bakery.current.load;
  assert.deepEqual(load(), [first, second]);
  game.rewind(0);
  assert.deepEqual(load(), []);
  game.undo();
  assert.deepEqual(load(), [first, second]);
  game.redo();
  game.drop(...second);
  assert.equal(game.canRedo, false);
  assert.deepEqual(load(), [second]);
});
