import test from 'node:test';
import assert from 'node:assert/strict';
import { files } from '../public/god/rewind/cases.js';
import { openCase } from '../public/god/rewind/investigation.js';
import { satisfies } from '../public/god/rewind/deduction.js';
import { clocks } from '../public/god/rewind/clocks.js';

function solve(file, n) {
  const game = openCase(file, { day: '2027-01-01', area: 'A', cast: [] }, n);
  assert.equal(clocks(game.state), null);
  while (game.options().length > 1) {
    const { person, slot } = game.lead();
    game.seek(slot);
    game.inspect(person);
  }
  const [{ person, place }] = game.options();
  assert.equal(game.report(person, place).status, 'solved');
  return game.state;
}

// Reference solver using only the observations and the testimony in the
// player's notebook. In particular it has no access to the puzzle generator.
function solutions(s, records) {
  let permutations = 0;
  const answers = [];
  const hours = Array.from({ length: s.n }, (_, i) => i).join();
  for (let i = 0; i < 125; i++) {
    const offsets = [i % 5 - 2, Math.floor(i / 5) % 5 - 2, Math.floor(i / 25) - 2];
    const path = [];
    records.forEach((clock, j) => {
      for (const { a, slot } of clock) path[a] = slot + offsets[j];
    });
    if (path.slice(0, s.n).sort().join() !== hours || path.slice(s.n).sort().join() !== hours) continue;
    permutations++;
    if ([...s.found].every(id => satisfies(path, s.clues[id]))) answers.push({ offsets, path });
  }
  assert.ok(permutations > 1, 'clock readings alone must leave room for a wrong reconstruction');
  assert.equal(answers.length, 1, 'the recorded testimony must eliminate every alternative');
  return answers[0];
}

test('each file and difficulty has a unique correction backed by visible evidence', () => {
  for (const file of files) {
    for (const n of [3, 4, 5]) {
      const s = solve(file, n);
      let previous;
      for (const round of [0, 1, 2]) {
        const game = clocks(s, round);
        const { clocks: records, ids } = game.read();
        assert.notDeepEqual(records, previous);
        previous = records;
        assert.deepEqual(ids, [...s.found]);
        assert.equal(records.length, 3);
        assert.ok(records.every(clock => clock.some(o => o.a < n) && clock.some(o => o.a >= n)));
        assert.deepEqual(records.flat().map(o => o.a).sort(), Array.from({ length: 2 * n }, (_, i) => i));
        const { offsets, path } = solutions(s, records);
        for (let j = 0; j < 3; j++) assert.ok(game.set(j, offsets[j]));
        assert.ok(game.check());
        assert.deepEqual(game.read().path, path);
        assert.equal(game.read().attempts, 1);
        assert.equal(game.read().assisted, false);
        assert.equal(game.read().feedback.kind, 'accepted');
        assert.ok(!game.set(0, 0) && !game.reset() && !game.check() && !game.hint());
      }
    }
  }
});

test('rejected adjustments explain a real conflict and hints address it without changing the dials', () => {
  const s = solve(files[0], 4);
  const game = clocks(s);
  const { clocks: records } = game.read();
  const { offsets } = solutions(s, records);
  const kinds = new Set();
  for (let value = 0; value < 125; value++) {
    const dials = records.map((_, j) => Math.floor(value / (5 ** j)) % 5 - 2);
    if (dials.every((x, i) => x === offsets[i])) continue;
    const path = [];
    for (const [j, clock] of records.entries()) {
      game.set(j, dials[j]);
      for (const o of clock) path[o.a] = o.slot + dials[j];
    }
    assert.ok(game.check());
    const reading = game.read();
    assert.equal(reading.done, false);
    assert.equal(reading.path, undefined);
    const { kind, a, b, clue, slot, clocks: implicated } = reading.feedback;
    kinds.add(kind);
    if (kind === 'range') {
      assert.ok(slot < 0 || slot >= s.n);
      assert.equal(slot, path[a]);
    } else if (kind === 'duplicate') {
      assert.notEqual(a, b);
      assert.equal(a < s.n, b < s.n);
      assert.equal(path[a], path[b]);
      assert.equal(path[a], slot);
    } else {
      assert.equal(kind, 'testimony');
      assert.ok(s.found.has(clue));
      assert.equal(satisfies(path, s.clues[clue]), false);
    }
    assert.ok(game.hint());
    const result = game.read();
    const { clocks: [clock], correction } = result.feedback;
    assert.ok(result.assisted);
    assert.ok(implicated.includes(clock));
    assert.notEqual(dials[clock], correction);
    assert.equal(correction, offsets[clock]);
    assert.deepEqual(result.corrections, dials);
    assert.equal(result.attempts, reading.attempts);
  }
  assert.deepEqual(kinds, new Set(['range', 'duplicate', 'testimony']));
  assert.ok(game.reset());
  assert.equal(game.read().feedback, null);
  assert.deepEqual(game.read().corrections, [0, 0, 0]);
  assert.equal(game.read().assisted, true);
  assert.equal(game.read().attempts, 124);
});

test('invalid input and modified snapshots cannot bypass the puzzle', () => {
  const s = solve(files[2], 3);
  const game = clocks(s);
  const snapshot = game.read();
  snapshot.clocks[0][0].slot = 50;
  snapshot.ids.length = 0;
  snapshot.corrections.fill(2);
  for (const bad of [-3, 3, null, false, NaN, Infinity, '0', 1.5]) {
    assert.equal(game.set(0, bad), false);
    assert.equal(game.set(bad, 1), false);
  }
  for (const round of [-1, '0', 2 ** 53, 0.3]) assert.equal(clocks(s, round), null);
  assert.deepEqual(game.read(), clocks(s).read());
  assert.equal(clocks({ ...s, found: new Set() }), null);
});
