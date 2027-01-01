import assert from 'node:assert/strict';
import test from 'node:test';
import { relays } from '../public/god/introductions/relay-stages.js';
import { commands, depot, earliest, evaluate, relayHint, relayStatus, replayRelay, searchRelay } from '../public/god/introductions/relay.js';
import { relayBoard } from '../public/god/introductions/relay-board.js';
import { restoreEntry } from '../public/god/introductions/travel-log.js';

function solve(stage, start) {
  const search = searchRelay(stage, start);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}

// Small-stage reference search. No deadline bound, state compression
// or pruning other than the terminal states of the actual game.
function reference(stage) {
  let layer = [depot(stage)];
  while (layer.length) {
    const next = new Map();
    for (const state of layer) {
      if (relayStatus(stage, state) === 'done') return state.round;
      for (const a of commands(stage, state, 0)) {
        for (const b of commands(stage, state, 1)) {
          const result = evaluate(stage, state, [a, b]);
          if (result.next) next.set(JSON.stringify(result.next), result.next);
        }
      }
    }
    layer = [...next.values()];
  }
  return null;
}

for (const stage of relays) {
  test(stage.title[1] + ' delivers on time and conserves stock during every handoff', () => {
    const plan = solve(stage);
    assert.ok(plan);
    if (stage.starts.length === 2) assert.equal(plan.length, reference(stage));
    const run = replayRelay(stage, plan);
    assert.equal(run.status, 'done');
    assert.equal(Math.max(...run.state.delivered), plan.length);
    for (const { before, moves, after } of run.log) {
      const used = before.stock.map(() => 0);
      const active = new Set();
      for (const [i, move] of moves.entries()) {
        assert.ok(move.from === i || move.from === i + 1);
        if (move.kind === 'ride') {
          assert.ok(!stage.stairs?.includes(i));
          assert.ok(++used[move.from] <= before.stock[move.from]);
        }
        if (move.load >= 0) {
          assert.ok(!active.has(move.load));
          active.add(move.load);
          assert.ok(before.round >= (stage.cargo[move.load].ready ?? 0));
          if (move.kind !== 'arrive') assert.equal(before.cargo[move.load], move.from);
          else assert.equal(before.teams[i].walking, move.load);
        }
      }
      assert.equal(after.stock.reduce((a, b) => a + b), stage.bikes.length);
      stage.cargo.forEach((p, i) => {
        assert.ok(earliest(stage, before, i) <= run.state.delivered[i]);
        assert.equal(after.cargo[i] === -1, after.teams.some(t => t.walking === i));
        if (after.delivered[i] !== null) {
          assert.ok(after.delivered[i] <= p.due);
          assert.equal(after.cargo[i], p.to);
        }
      });
    }
    assert.equal(replayRelay(stage, [...plan, plan[0]]), null);
  });
}

test('a bicycle cannot be double booked, borrowed before arrival or teleported through stairs', () => {
  const stage = relays[1];
  const initial = depot(stage);
  const copy = structuredClone(initial);
  assert.deepEqual(evaluate(stage, initial, [2, 2]), { error: 'bike', at: 1 });
  assert.deepEqual(initial, copy);
  const lesson = relays[0];
  assert.equal(evaluate(lesson, depot(lesson), [4, 2]).error, 'command');
  const upper = relays[4];
  const stairs = replayRelay(upper, [[4, 0, 0], [0, 4, 0]]).state;
  assert.equal(stairs.stock[2], 1);
  assert.deepEqual(commands(upper, stairs, 2), [0, 1, 3]);
  const mid = evaluate(upper, stairs, [0, 0, 3]).next;
  assert.deepEqual(commands(upper, mid, 2), [0]);
  assert.equal(mid.cargo[0], -1);
  assert.equal(evaluate(upper, mid, [0, 0, 0]).next.delivered[0], 4);
});

test('released goods may be picked up on the boundary and never before', () => {
  const stage = relays[3];
  const wait = [0, 0];
  assert.ok(!commands(stage, depot(stage), 0).includes(6));
  const ready = replayRelay(stage, [wait, wait]).state;
  assert.ok(commands(stage, ready, 0).includes(6));
  const late = evaluate(stage, ready, wait).next;
  assert.equal(relayStatus(stage, late), 'late');
  assert.deepEqual(commands(stage, late, 0), []);
  assert.equal(solve(stage, late), null);
});

test('hint repairs the smallest failed suffix and cooperative search stops on cancellation', async () => {
  const board = relayBoard(relays[0]);
  board.pick(0, 4);
  board.advance();
  board.advance();
  assert.equal(board.snapshot().status, 'late');
  assert.deepEqual(await board.hint(), { rewind: 1, move: [0, 4], finish: 2 });
  const controller = new AbortController();
  let count = 0;
  await assert.rejects(relayHint(relays.at(-1), [], {
    signal: controller.signal, pause() { count++; controller.abort(); },
  }), { name: 'AbortError' });
  assert.equal(count, 1);
});

test('undo preserves an earned record and a new move replaces only the future', () => {
  const stage = relays[0];
  const board = relayBoard(stage);
  assert.equal(board.save(), null);
  assert.equal(board.pick(-1, 2), false);
  assert.ok(board.pick(0, 4));
  assert.ok(board.advance());
  assert.ok(board.pick(1, 4));
  assert.ok(board.advance());
  assert.equal(board.advance(), false);
  assert.ok(board.seek(1));
  board.clear();
  assert.ok(board.advance());
  assert.equal(board.snapshot().status, 'late');
  assert.equal(board.snapshot().redo, 0);
  const data = board.save();
  const saved = relayBoard(stage, data);
  data[3][0][0] = -1;
  assert.ok(saved.recall());
  assert.deepEqual(saved.snapshot().score, { finish: 2, empty: 0, rides: 2 });
});

test('only drafts may contain a bike conflict, imports verify committed moves and best proofs', () => {
  const board = relayBoard(relays[1]);
  board.pick(0, 2);
  board.pick(1, 2);
  assert.equal(board.advance(), false);
  const { restored } = restoreEntry(['relay', 1, board.save(), []]);
  assert.equal(restored.board.snapshot().preview.error, 'bike');
  const win = [[4, 0], [0, 4]];
  for (const data of [
    [[], 0, [0, 0], null], [[], 0, [0, 4], null], [win, 3, [0, 0], win],
    [win, 1, [0, 4], null], [win, 2, [0, 1], win], [[], 0, [4, 0], [[4, 0]]],
    [[[0, 0], [0, 0]], 0, [0, 0], 2], [[[4, 2]], 0, [0, 0], null],
  ]) assert.throws(() => restoreEntry(['relay', 0, data, []]));
});

test('a tied finish prefers fewer empty trips first and then fewer rides', () => {
  const stage = relays[3];
  const score = rows => {
    const board = relayBoard(stage);
    for (const row of rows) {
      row.forEach((key, block) => assert.ok(board.pick(block, key)));
      assert.ok(board.advance());
    }
    const result = board.snapshot();
    assert.equal(result.status, 'done');
    return result.score;
  };
  const extraRide = [[4, 0], [0, 3], [0, 0], [2, 1], [6, 0], [0, 6]];
  assert.deepEqual(score(extraRide), { finish: 6, empty: 2, rides: 4 });
  assert.deepEqual(score(solve(stage)), { finish: 6, empty: 2, rides: 2 });
  const first = relays[0];
  const walkOnly = { ...first, bikes: [], cargo: [{ ...first.cargo[0], to: 1, due: 2 }] };
  const best = solve(walkOnly);
  assert.deepEqual(best, [[3, 0], [0, 0]]);
  assert.equal(replayRelay(walkOnly, [[3, 1], [0, 0]]).status, 'done');
});
