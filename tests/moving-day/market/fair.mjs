import test from 'node:test';
import assert from 'node:assert/strict';
import { goods, neighbours } from '../../../public/journey/moving-day/market/neighbours.js';
import { fair, marketCount } from '../../../public/journey/moving-day/market/fairs.js';
import {
  act, choices, count, current, met, needs, offerId, openFair
} from '../../../public/journey/moving-day/market/exchange.js';
import { plan, possible } from '../../../public/journey/moving-day/market/plans.js';
import { replay, visit } from '../../../public/journey/moving-day/market/journal.js';

function run(state, ...actions) {
  for (const key of actions) {
    const result = act(state, key);
    assert.ok(result.state, key + ' ' + result.error);
    state = result.state;
  }
  return state;
}

test('all fairs have distinct offers with known neighbours and valid two-sided bundles', () => {
  assert.equal(marketCount, 8);
  assert.throws(() => fair(-1), RangeError);
  assert.throws(() => fair(8), RangeError);
  const clubs = new Set();
  const seenGoods = new Set();
  for (let level = 0; level < marketCount; level++) {
    const day = fair(level);
    const ids = new Set();
    assert.ok(day.capacity >= count(day.start));
    assert.ok(day.capacity >= count(day.target));
    for (const round of day.rounds) {
      assert.ok(round.length >= 3);
      assert.equal(new Set(round.map(o => o.stall)).size, round.length);
      for (const offer of round) {
        assert.ok(neighbours[offer.stall]);
        clubs.add(offer.stall);
        assert.ok(!ids.has(offerId(offer)));
        ids.add(offerId(offer));
        for (const lot of [offer.give, offer.receive]) {
          assert.ok(count(lot) > 0);
          for (const id of Object.keys(lot)) {
            assert.equal(goods[id]?.length, 2);
            seenGoods.add(id);
          }
        }
      }
    }
  }
  assert.deepEqual(clubs, new Set(Object.keys(neighbours)));
  assert.deepEqual(seenGoods, new Set(Object.keys(goods)));
});

test('trades pay and receive whole bundles without mutating the original bag', () => {
  const start = openFair(fair(3));
  const next = run(start, 't0.0');
  assert.deepEqual(next.bag, { box: 1, jar: 1, pan: 1 });
  assert.deepEqual(start.bag, { tray: 1, box: 1 });
  assert.equal(act(next, 't0.0').error, 'gone');
  assert.equal(act(next, 't0.1').error, 'missing');
  assert.equal(act(next, 't1.2').error, 'gone');
  const ready = run(next, 't0.2');
  const incomplete = { ...ready, bag: { jar: 1 } };
  assert.deepEqual(act(incomplete, 't1.2').missing, { pan: 1 });
  assert.deepEqual(incomplete.bag, { jar: 1 });
  const exchanged = run(ready, 't1.2');
  assert.deepEqual(exchanged.bag, { album: 1, mug: 1, plate: 1 });
});

test('capacity is checked after the paid lot has left the bag', () => {
  const state = openFair({ ...fair(3), capacity: 2 });
  assert.equal(act(state, 't0.0').error, 'full');
  assert.equal(act(state, 't0.0').over, 1);
  assert.ok(act(state, 't0.1').state);
  assert.equal(state.slots, 2);
});

test('a reservation costs one turn, requires no goods now and expires after exactly one later round', () => {
  const start = openFair(fair(2));
  assert.equal(act(start, 't0.2').error, 'missing');
  const held = run(start, 'h0.2');
  assert.equal(held.ticket, false);
  assert.equal(held.slots, 1);
  assert.deepEqual(held.bag, start.bag);
  assert.equal(act(held, 'h0.1').error, 'ticket');
  assert.equal(act(held, 't0.2').error, 'gone');
  const second = run(held, 't0.1');
  assert.ok(current(second).includes(held.held));
  assert.equal(act(second, 't0.2').error, 'missing');
  const expired = run(second, 'pass');
  assert.equal(expired.skipped, 2);
  assert.equal(expired.held, null);
  assert.equal(act(expired, 't0.2').error, 'gone');
  const redeemed = run(second, 't1.0', 't0.2');
  assert.equal(redeemed.held, null);
  assert.equal(redeemed.bag.seed, 2);
  assert.equal(redeemed.trades.at(-1).offer.round, 0);
  assert.equal(redeemed.trades.at(-1).when, 1);
  assert.deepEqual(needs(redeemed.bag, redeemed.day.target), { pot: 1 });
});

test('a returning stall may trade twice but stamps only once', () => {
  const start = openFair(fair(0));
  const changed = run(start, 't0.0', 't0.1', 't1.2', 't1.1');
  const last = act(changed, 't2.1');
  assert.equal(last.fresh, false);
  assert.equal(last.state.stamps.length, 4);
  assert.equal(last.state.trades.length, 5);
  assert.equal(last.state.phase, 'won');
  assert.equal(act(last.state, 'pass').error, 'over');
});

test('the last round cannot accept reservations and the bell closes incomplete visits', () => {
  const final = run(openFair(fair(2)), 'pass', 'pass');
  assert.equal(act(final, 'h2.0').error, 'last');
  const closed = run(final, 'pass');
  assert.equal(closed.phase, 'closed');
  assert.equal(closed.slots, 0);
  assert.equal(possible(closed), false);
  assert.equal(plan(closed), null);
  assert.deepEqual(choices(closed), []);
});

test('all routes satisfy the bag, time and stamp goals including the reservation-only fairs', () => {
  for (let level = 0; level < marketCount; level++) {
    let state = openFair(fair(level));
    const route = plan(state);
    assert.ok(route, 'fair ' + level);
    assert.ok(route.length <= state.day.rounds.length * 2);
    if ([2, 5, 7].includes(level)) assert.ok(route.some(k => k.startsWith('h')));
    for (const key of route) {
      assert.ok(possible(state));
      const snapshot = structuredClone(state);
      const legal = choices(state);
      assert.deepEqual(snapshot, state);
      assert.ok(legal.some(choice => choice.key === key));
      state = run(state, key);
      assert.equal(state.stamps.length, new Set(state.stamps).size);
      assert.ok(count(state.bag) <= state.day.capacity);
      assert.ok(Object.values(state.bag).every(n => n > 0));
    }
    assert.ok(met(state));
    assert.equal(state.phase, 'won');
    assert.deepEqual(plan(state), []);
  }
});

test('hints survive every journal checkpoint and cannot change a closed result', () => {
  for (let level = 0; level < marketCount; level++) {
    let draft = null;
    const load = () => visit(level, draft, next => { draft = next; });
    let game = load();
    for (let i = 0; i < 12 && !game.result; i++) {
      const suggested = game.hint();
      assert.equal(game.hint(), suggested);
      assert.notEqual(suggested, 'undo');
      game.play(suggested);
      const resumed = load();
      assert.deepEqual(resumed.state, game.state);
      assert.ok(JSON.stringify(draft).length <= 32768);
      game = resumed;
    }
    assert.ok(game.result);
    assert.equal(game.result.score, 100 - game.result.moves * 2);
    assert.equal(game.hint(), null);
    const score = game.result.score;
    const key = draft.steps.at(-1);
    assert.equal(game.undo(), true);
    assert.equal(game.result, null);
    game.play(key);
    assert.equal(game.result.score, score - 1);
  }
});

test('stale, malformed and implausible saved commands are never trusted or overwritten', () => {
  const base = { version: 1, level: 0, hints: 0, undos: 0, steps: [] };
  for (const patch of [
    { version: 2 }, { level: 1 }, { hints: -1 }, { undos: 0.5 }, { steps: ['t2.0'] },
    { steps: ['t0.0', 't0.0'] }, { steps: ['h0.1', 'h0.2'] }, { steps: ['t0.2'] },
    { steps: [null] }, { steps: Array(8).fill('pass') }, { steps: ['t0.0.extra'] }
  ]) {
    const data = { ...base, ...patch };
    assert.equal(replay(fair(0), data), null);
    const game = visit(0, data, () => assert.fail('Cannot overwrite draft'));
    assert.ok(game.practice);
    game.play(game.hint());
    game.undo();
  }
  const game = visit(0, { ...base, score: 100, phase: 'won', bag: { pan: 1, tray: 1 } }, () => {});
  assert.equal(game.result, null);
  assert.deepEqual(game.state.bag, fair(0).start);
});
