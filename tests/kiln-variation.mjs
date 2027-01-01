import assert from 'node:assert/strict';
import { decode, match } from '../public/journey/kiln/draft/record.js';
import { rankings } from '../public/journey/kiln/draft/match.js';
import { archiveOf, asMatch, choose, copyPlan, exchange, policies, simulate } from '../public/journey/kiln/draft/counterplay.js';
import { candidates, claims, compare, notebook, pack, setPiece, unpack } from '../public/journey/kiln/draft/variations.js';

function collect(generator) {
  let step;
  do { step = generator.next(); } while (!step.done);
  return step.value;
}
const roles = ['collector', 'weaver', 'rival', 'collector'];
function archived(seed, n) {
  return archiveOf(match({ players: roles.slice(0, n), seed, theme: seed % 6 }).code);
}

assert.equal(archiveOf('pending'), null);
assert.equal(choose([5, 2, 6], 0, 0, 'shape'), 1);
assert.equal(choose([5, 2, 6], 0, 0, 'color'), 2);
assert.equal(choose([5, 2, 6], 0, 0, 'left'), 0);
assert.equal(choose([5, 5, 5], 5, 2, 'left'), 2);
assert.equal(choose([1, 4], 8, 0, 'color'), 0);

const fixture = archived(1, 3);
const original = copyPlan(fixture, 0);
const board = notebook(fixture, 0);
assert.equal(copyPlan(fixture, 3), null);
assert.equal(board.undo(), false);
assert.equal(board.recall(0), false);
assert.equal(board.save(-1), false);
assert.equal(board.select(9), false);
assert.equal(board.push(copyPlan(fixture, 1)), false);
assert.equal(board.push({ ...original, tickets: Array(9).fill(1) }), false);
assert.equal(board.push({ ...original, cells: Array(9).fill(1) }), false);
assert.equal(board.push({ ...original, pieces: Array(9) }), false);
assert.equal(board.push({ ...original, policy: 'other' }), false);
assert.equal(setPiece(fixture, original, 8, 9), null);
assert.equal(exchange(original, 'pieces', 1, 2), null);
assert.equal(exchange(original, 'cells', 0, 9), null);
assert.equal(exchange(original, 'tickets', 2, 2), null);
assert.equal(board.push(original), false);
assert.ok(board.select(8));
assert.ok(board.save(0));
const desired = setPiece(fixture, original, 8, 7);
assert.ok(board.push(desired));
assert.ok(simulate(fixture, board.plan).days[8].picks[0].substituted);
assert.ok(board.push(exchange(board.plan, 'tickets', 4, 8)));
assert.ok(board.save(1));
const trial = compare(fixture, board.plan);
assert.deepEqual(trial.baseline.totals, [41, 50, 38]);
assert.deepEqual(trial.branch.totals, [46, 43, 33]);
assert.ok(trial.changes[8].reordered);
assert.equal(trial.branch.days[8].picks[0].piece, 7);
assert.equal(trial.branch.rank, 1);
const recording = pack(fixture, board.plan, board.round);
assert.ok(board.undo());
assert.deepEqual(board.plan, desired);
assert.ok(board.redo());
assert.ok(board.recall(0));
assert.equal(asMatch(fixture, simulate(fixture, board.plan)), fixture.code);
assert.ok(board.recall(1));
assert.equal(pack(fixture, board.plan, board.round), recording);
assert.ok(board.reset());
assert.ok(board.undo());
assert.ok(board.push({ ...board.plan, policy: 'left' }));
assert.equal(board.redo(), false);
assert.equal(unpack(archived(2, 3), recording), null);
for (const value of [null, 7, recording + '/', recording.slice(1), 'x'.repeat(181),
  recording.replace(/\/\d{9}\//, '/111111111/'), recording.slice(0, -1) + '9']) {
  assert.equal(unpack(fixture, value), null);
}

// Confirm every suggested exchange by replaying the generated MW1 moves
// in the normal engine, including a game where the acting seat changes.
function verify(archive, plan, round) {
  const imported = unpack(archive, pack(archive, plan, round));
  assert.deepEqual(imported, { plan, round });
  const run = simulate(archive, imported.plan);
  const record = asMatch(archive, run);
  const data = decode(record);
  const replay = match(data.config, data.moves);
  assert.equal(replay.code, record);
  assert.deepEqual(replay.table.boards, run.boards);
  assert.deepEqual(rankings(replay.table), run.results);
  for (const [i, day] of run.days.entries()) {
    if (i) assert.equal(day.pool[0], run.days[i - 1].carry);
    const remaining = day.pool.slice();
    for (const seat of day.order) {
      const pick = day.picks[seat];
      assert.deepEqual(pick.options, remaining);
      assert.equal(remaining.splice(pick.lot, 1)[0], pick.piece);
      if (pick.substituted) assert.ok(!pick.options.includes(pick.wish));
      if (seat !== plan.seat) {
        assert.equal(day.bids[seat], archive.seats[seat][i].token);
        assert.equal(pick.cell, archive.seats[seat][i].cell);
      }
    }
    assert.deepEqual(remaining, [day.carry]);
  }
  return run;
}

let options = 0, takeover = 0, displaced = 0;
for (const size of [2, 3, 4]) {
  for (const seed of [0, 1, 4, 23]) {
    const archive = archived(seed, size);
    const snapshot = JSON.stringify(archive);
    for (let seat = 0; seat < size; seat++) {
      const plan = copyPlan(archive, seat);
      for (const policy of policies) {
        const initial = simulate(archive, { ...plan, policy });
        assert.equal(asMatch(archive, initial), archive.code);
      }
      const round = (seed + seat * 3) % 9;
      const changes = collect(candidates(archive, plan, round));
      assert.ok(changes.length >= 16);
      for (const [i, result] of changes.entries()) {
        const replay = verify(archive, result.next, round);
        assert.equal(result.total, replay.total);
        assert.equal(result.lead, replay.lead);
        if (result.field === 'tickets') assert.deepEqual(replay.boards, archive.table.boards);
        if (i) assert.ok(result.rank >= changes[i - 1].rank);
        options++;
      }
      for (const row of collect(claims(archive, plan, round))) {
        for (const item of row.options) {
          const replay = verify(archive, item.next, round);
          assert.equal(replay.days[round].picks[seat].piece, row.piece);
          assert.equal(item.total, replay.total);
          displaced += item.fallbacks;
          takeover++;
        }
      }
    }
    assert.equal(JSON.stringify(archive), snapshot);
  }
}
assert.ok(takeover > 0 && displaced > 0);
console.log({ options, takeover, displaced });
