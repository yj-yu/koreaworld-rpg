import test from 'node:test';
import assert from 'node:assert/strict';
import { manifest, stages } from '../../../public/journey/moving-day/truck/catalogue.js';
import {
  available, balance, command, counterweights, drop, exposed, initial,
  pressure, readyToDrive, release, room, skyline, waiting
} from '../../../public/journey/moving-day/truck/engine.js';
import { reference, solve } from '../../../public/journey/moving-day/truck/solver.js';

function play(state, keys) {
  for (const key of keys) {
    const result = command(state, key);
    assert.ok(result.state, key + ' rejected: ' + result.error);
    state = result.state;
  }
  return state;
}

function loaded(level, extra = false) {
  const start = initial(manifest(level, extra));
  return play(start, reference(start.move));
}

test('total load is conserved and redistributed across offset lids', () => {
  // A and B are offset. Part of C's weight travels through both lids.
  const deck = [
    { id: 'A', x: 0, w: 2, weight: 8, limit: 5 },
    { id: 'B', x: 1, w: 2, weight: 6, limit: 10 },
    { id: 'C', x: 2, w: 1, weight: 5, limit: 0 }
  ];
  const result = pressure(deck, 3);
  assert.deepEqual(result.lanes, [6.75, 6.75, 5.5]);
  assert.equal(result.loads.get('A'), 5.5);
  assert.equal(result.loads.get('B'), 5);
  assert.deepEqual(result.overload, { id: 'A', limit: 5, onTop: 5.5 });
  deck[0].limit = 5.5;
  assert.equal(pressure(deck, 3).overload, null);
});

test('drop rejects unsupported overhang, wrong orientation, duplicate cargo and damage', () => {
  const start = initial(manifest(0));
  assert.equal(drop(start, 'A', 4).error, 'edge');
  assert.equal(drop(start, 'A', -1).error, 'edge');
  assert.equal(drop(start, 'A', 1.5).error, 'edge');
  assert.equal(drop(start, 'A', 1, true).error, 'upright');
  assert.equal(drop(start, 'G', 0, true).box.h, 2);
  const next = play(start, ['pH1']);
  assert.equal(command(next, 'pA0').error, 'gap');
  assert.equal(command(next, 'pH2').error, 'notWaiting');
  assert.equal(command(next, 'pB1').error, 'crush');
  assert.deepEqual(skyline(next), [0, 1, 0, 0, 0]);
  assert.deepEqual(start, initial(manifest(0)));
});

test('wheel wells count as support, never as cargo', () => {
  const start = initial(manifest(2));
  assert.deepEqual(skyline(start), [1, 0, 0, 0, 1]);
  assert.equal(command(start, 'pA0').error, 'gap');
  const flat = play(start, ['pA1', 'pB3']);
  assert.deepEqual(skyline(flat), [1, 1, 1, 1, 1]);
  assert.equal(command(flat, 'pF0').box.y, 1);
  assert.equal(balance(flat).mass, 39);
});

test('roof and partial coverage check every lane, including the right half', () => {
  const state = play(initial(manifest(0)), ['pA0', 'pB1', 'pI1']);
  assert.equal(drop(state, 'J', 1).error, 'roof');
  assert.deepEqual(exposed(state).map(b => b.id), ['I']);
  assert.equal(command(state, 'go').error, 'incomplete');
  assert.equal(command(state, 'uI').error, 'unloadingOnly');
});

test('a later parcel must wait in the bay until the current room is empty', () => {
  const start = play(loaded(3), ['go']);
  assert.equal(release(start, 'A').error, 'buried');
  const parked = play(start, ['uL']);
  assert.equal(parked.transfers, 1);
  assert.equal(parked.staged[0].room, 2);
  assert.equal(release(parked, 'L').error, 'later');
  const open = play(parked, ['uJ', 'uG', 'uK']);
  assert.equal(release(open, 'H').error, 'noSpace');
  assert.equal(room(open), 1);
  const second = play(open, ['uI']);
  assert.equal(room(second), 2);
  assert.equal(play(second, ['uL']).staged.length, 0);
  assert.equal(command(second, 'pI0').error, 'loadingOnly');
});

test('out-of-balance decks cannot depart', () => {
  const deck = loaded(0);
  const offCenter = { ...deck, move: { ...deck.move, tolerance: 0 } };
  assert.notEqual(balance(offCenter).offset, 0);
  assert.equal(command(offCenter, 'go').error, 'tilted');
  assert.deepEqual(available(offCenter), []);
});

test('straps can pass through either cell of a wide crate', () => {
  const state = initial(manifest(1, true));
  assert.equal(command(state, 'pC1').error, 'strap');
  assert.equal(command(state, 'rD0').error, 'strap');
  assert.ok(command(state, 'rD1').state);
  assert.ok(command(state, 'rD2').state);
  assert.equal(command(state, 'd2').error, 'incomplete');
  assert.equal(command(loaded(1, true), 'go').error, 'ballast');
});

test('each new donation stop requires an independent legal departure', () => {
  const state = loaded(2, true);
  assert.equal(readyToDrive(state), true);
  assert.equal(command(state, 'd9').error, 'edge');
  assert.equal(command(state, 'd0').error, 'tilted');
  const next = play(state, ['d4', 'uK', 'uM', 'uL', 'uI']);
  assert.equal(next.phase, 'stop');
  assert.equal(command(next, 'uL').error, 'unloadingOnly');
  assert.equal(next.staged[0].id, 'L');
  assert.equal(balance(next).mass, next.deck.reduce((sum, b) => sum + b.weight, 0) + next.staged[0].weight);
  const options = counterweights(next);
  assert.equal(options.length, 5);
  assert.ok(options[4].good);
  assert.ok(options[1].offset < options[2].offset);
  const arrived = play(next, ['d4', 'uL']);
  assert.deepEqual(arrived.departures, [4, 4]);
  assert.equal(arrived.staged.length, 0);
});

test('bounded search adapts to a non-reference start without changing the board', () => {
  const start = play(initial(manifest(0)), ['pC0']);
  const snapshot = structuredClone(start);
  assert.equal(solve(start, 0), null);
  const route = solve(start);
  assert.ok(route);
  assert.equal(play(start, route).phase, 'done');
  assert.deepEqual(start, snapshot);
});

test('all moving and donation manifests pack exactly and can be delivered', () => {
  assert.equal(stages, 8);
  assert.throws(() => manifest(-1), RangeError);
  assert.throws(() => manifest(stages), RangeError);
  const fingerprints = new Set();
  for (let level = 0; level < stages; level++) {
    for (const extra of [false, true]) {
      const move = manifest(level, extra);
      assert.ok(move.pieces.length >= 10);
      assert.equal(new Set(move.pieces.map(b => b.id)).size, move.pieces.length);
      const area = move.pieces.reduce((sum, p) => sum + p.width * p.height, 0);
      assert.equal(area + move.floor.reduce((a, b) => a + b), move.width * move.height);
      const full = loaded(level, extra);
      fingerprints.add(reference(move).join());
      assert.deepEqual(skyline(full), Array(move.width).fill(move.height));
      assert.equal(pressure(full.deck, move.width).overload, null);
      assert.equal(waiting(full).length, 0);
      let state = initial(move);
      const solution = solve(state);
      assert.ok(solution);
      for (const key of solution) {
        assert.ok(available(state).includes(key), key);
        state = play(state, [key]);
        assert.ok(state.staged.length <= move.bays);
        const accounted = [...waiting(state), ...state.deck, ...state.staged, ...state.delivered];
        assert.equal(new Set(accounted.map(p => p.id)).size, move.pieces.length);
        assert.equal(accounted.length, move.pieces.length);
      }
      assert.deepEqual(available(state), []);
      assert.equal(state.phase, 'done');
      assert.equal(state.delivered.length, move.pieces.length);
      const order = state.delivered.map(b => b.room);
      assert.deepEqual(order, [...order].sort());
      if (extra) assert.equal(state.departures.length, 3);
    }
  }
  assert.equal(fingerprints.size, 16);
});
