import assert from 'node:assert/strict';
import test from 'node:test';
import { shift, shiftCount } from '../../../public/journey/moving-day/recycle/shifts.js';
import { combine, materials, missing, quantity, recipes } from '../../../public/journey/moving-day/recycle/workshop.js';
import {
  apply, complete, demand, inspect, maxPower, openWorkshop, options, summary
} from '../../../public/journey/moving-day/recycle/engine.js';
import { examples } from '../../../public/journey/moving-day/recycle/guide.js';
import { lowerBound, solve } from '../../../public/journey/moving-day/recycle/solver.js';
import { restore, session } from '../../../public/journey/moving-day/recycle/session.js';

function advance(state, keys) {
  for (const key of keys) {
    const result = apply(state, key);
    assert.ok(result.state, key + ' ' + result.error);
    state = result.state;
  }
  return state;
}

test('part counts and shortages combine without mutating earlier inventories', () => {
  const original = { metal: 1, glass: 3 };
  const taken = combine(original, { metal: 1, glass: 1 }, -1);
  assert.deepEqual(taken, { glass: 2 });
  assert.deepEqual(missing(taken, { glass: 1, metal: 3 }), { metal: 3 });
  assert.deepEqual(original, { metal: 1, glass: 3 });
});

test('repair and dismantle are mutually exclusive with different payoffs', () => {
  const state = openWorkshop(shift(0));
  const repair = advance(state, ['fix0']);
  const strip = advance(state, ['take0']);
  assert.deepEqual(repair.stock, { crate: 1 });
  assert.deepEqual(strip.stock, { metal: 1, wood: 3 });
  assert.equal(repair.time, 2);
  assert.equal(strip.time, 1);
  assert.equal(repair.power, state.power - 1);
  assert.equal(strip.power, state.power);
  assert.equal(apply(repair, 'take0').error, 'invalid');
  assert.equal(apply(strip, 'fix0').error, 'invalid');
  assert.deepEqual(state, openWorkshop(shift(0)));
});

test('no fabricated or duplicate goods and no out-of-order rewards', () => {
  const start = openWorkshop(shift(0));
  assert.equal(apply(start, 'give0').error, 'short');
  assert.equal(apply(start, 'make-lamp').error, 'invalid');
  assert.equal(apply(start, 'make-pad').error, 'short');
  const made = advance(start, ['fix0']);
  assert.equal(apply(made, 'make-crate').error, 'invalid');
  const given = advance(made, ['give1']);
  assert.equal(apply(given, 'give1').error, 'invalid');
  assert.deepEqual(given.stock, {});
  assert.equal(given.power, 3);
  assert.equal(given.delivered[1], 3);
  assert.equal(complete(given), false);
});

test('demand counts shared components for distinct orders without double spending', () => {
  const start = openWorkshop(shift(4));
  assert.equal(demand(start).parts.pad, 5);
  const made = advance(start, ['take4', 'make-pad']);
  assert.equal(demand(made).parts.pad, 4);
  const used = advance(made, ['make-cushion']);
  assert.equal(demand(used).parts.pad, 4);
  assert.equal(used.stock.pad, undefined);
  assert.equal(used.stock.cushion, 1);
});

test('warehouse slots are checked after the exchange, including voluntary sharing', () => {
  const state = openWorkshop({ ...shift(0), capacity: 4 });
  const full = advance(state, ['take3']);
  assert.equal(quantity(full.stock), 4);
  assert.equal(apply(full, 'take2').over, 3);
  const reduced = advance(full, ['make-cover', 'share-wood']);
  assert.deepEqual(reduced.stock, { metal: 1, cover: 1 });
  assert.equal(reduced.shared, 1);
  assert.equal(apply(reduced, 'share-cover').error, 'invalid');
  assert.equal(apply(reduced, 'share-wood').error, 'invalid');
});

test('battery is limited, zero power still permits manual work', () => {
  const state = openWorkshop({ ...shift(0), power: 0 });
  assert.equal(apply(state, 'fix0').error, 'power');
  const manual = advance(state, ['take2', 'make-pad']);
  assert.equal(manual.power, 0);
  const full = advance(manual, ['charge', 'charge']);
  assert.equal(full.power, maxPower);
  assert.equal(apply(full, 'charge').error, 'invalid');
  assert.equal(full.charged, 2);
});

test('closing time is inclusive and independent of the promised time', () => {
  const state = openWorkshop({ ...shift(0), limit: 2 });
  const final = advance(state, ['fix0']);
  assert.equal(final.time, 2);
  assert.equal(apply(final, 'give1').error, 'closed');
  const late = advance(openWorkshop(shift(0)), ['charge', ...examples[0]]);
  assert.equal(complete(late), true);
  assert.equal(summary(late).late, 2);
  assert.deepEqual(options(late), []);
});

test('every workshop uses valid production chains and can finish before every deadline', () => {
  assert.equal(shiftCount, 8);
  assert.throws(() => shift(-1), RangeError);
  assert.throws(() => shift(8), RangeError);
  const used = new Set();
  for (let level = 0; level < shiftCount; level++) {
    const day = shift(level);
    const known = new Set(Object.keys(materials));
    for (const id of day.book) {
      assert.ok(Object.keys(recipes[id].input).every(part => known.has(part)));
      known.add(id);
      used.add(id);
    }
    let state = openWorkshop(day);
    for (const key of examples[level]) {
      assert.ok(lowerBound(state) <= day.limit - state.time);
      const job = options(state).find(j => j.key === key);
      const before = structuredClone(state);
      const preview = inspect(state, job);
      assert.deepEqual(before, state);
      state = advance(state, [key]);
      assert.deepEqual(preview.state, state);
      assert.ok(quantity(state.stock) <= day.capacity);
      assert.ok(state.power >= 0 && state.power <= maxPower);
      assert.ok(Object.values(state.stock).every(n => Number.isInteger(n) && n > 0));
    }
    assert.ok(complete(state));
    assert.equal(summary(state).late, 0);
    assert.equal(summary(state).repaired + summary(state).salvaged, day.donors.length);
  }
  assert.deepEqual(used, new Set(Object.keys(recipes)));
});

test('solver recovers from a dismantled box the worked schedule would repair', () => {
  const start = advance(openWorkshop(shift(0)), ['take0']);
  const route = solve(start, ['take0']);
  assert.ok(route.includes('make-crate'));
  assert.ok(complete(advance(start, route)));
  assert.equal(solve(start, ['take0'], 0), null);
  const deadEnd = { ...start, time: start.shift.limit };
  assert.equal(solve(deadEnd), null);
});

test('all schedules can be completed through save, resume and hints', () => {
  for (let level = 0; level < shiftCount; level++) {
    let data = null;
    let game = session(level, data, next => { data = next; });
    for (let i = 0; i < 40 && !game.result; i++) {
      const key = game.hint();
      assert.notEqual(key, 'undo');
      assert.equal(game.hint(), key);
      assert.ok(game.play(key).state);
      const loaded = session(level, data, next => { data = next; });
      assert.deepEqual(loaded.state, game.state);
      assert.ok(JSON.stringify(data).length <= 32768);
      game = loaded;
    }
    assert.equal(game.result.moves, examples[level].length);
    assert.equal(game.result.score, 100 - game.result.moves * 2);
    assert.equal(game.hint(), null);
    const last = data.log.at(-1);
    assert.ok(game.undo());
    assert.equal(game.result, null);
    game.play(last);
    assert.equal(game.result.moves, examples[level].length + 1);
  }
});

test('unknown, impossible and oversized journals cannot replace an earlier draft', () => {
  const base = { version: 1, level: 0, log: [], hints: 0, undos: 0 };
  for (const patch of [
    { version: 2 }, { level: 3 }, { log: ['fix0', 'take0'] }, { log: ['give0'] },
    { log: ['take100'] }, { log: ['make-__proto__'] }, { log: [null] },
    { log: Array(40).fill('charge') }, { hints: -1 }, { undos: 1.5 }
  ]) {
    const damaged = { ...base, ...patch };
    assert.equal(restore(shift(0), damaged), null);
    const game = session(0, damaged, () => assert.fail('Unexpected write'));
    assert.ok(game.readOnly);
    game.play(game.hint());
    game.undo();
  }
  const game = session(0, { ...base, score: 100, delivered: [1, 1] }, () => {});
  assert.equal(game.result, null);
  assert.deepEqual(game.state.delivered, [null, null]);
});
