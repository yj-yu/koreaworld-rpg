import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { manifests } from '../public/god/introductions/dispatch-manifests.js';
import {
  begin, complete, ready, used, status, progress, metrics, pickup, ride, perform, replay,
} from '../public/god/introductions/dispatch-batch.js';
import { search, recommendations, compare, needed } from '../public/god/introductions/dispatch-search.js';
import { newShelf, courier, categories } from '../public/god/introductions/dispatch-shelf.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const moves = state => state.track.map(e => e.id);
function solve(board, job, initial) {
  const gen = search(board, job, initial);
  let step;
  do { step = gen.next(); } while (!step.done);
  return step.value;
}

test('each manifest has an affordable solution and every recommendation replays without private state', () => {
  for (const job of manifests) {
    const list = solve(db, job);
    assert.ok(list.length, job.title[1]);
    for (const candidate of list) {
      const book = replay(db, job, moves(candidate));
      assert.deepEqual(book.at(-1), candidate);
      assert.ok(complete(job, candidate));
      assert.equal(used(job, candidate), 0);
      assert.ok(candidate.rides <= job.max && candidate.spent <= job.budget);
      const receipts = progress(job, candidate);
      assert.ok(receipts.every(r => r.phase === 'delivered' && r.received < r.arrival && r.remaining >= 0));
      assert.equal(metrics(job, candidate).tightest, Math.min(...receipts.map(r => r.remaining)));
      assert.equal(metrics(job, candidate).receipts.length, job.parcels.length);
      let travelTime = 0;
      for (const [i, step] of candidate.track.entries()) {
        assert.ok(used(job, book[i]) <= job.capacity);
        const leg = db.byId.get(step.id);
        if (!leg) continue;
        assert.ok(leg.depart >= ready(book[i]));
        assert.equal(leg.from, book[i].at);
        travelTime += leg.arrive - leg.depart;
      }
      assert.equal(job.open + metrics(job, candidate).waiting + travelTime + job.parcels.length * 10, candidate.time);
      assert.equal(replay(db, job, [...moves(candidate), 0]), null);
    }
  }
});

test('the shortest and cheapest trips can disagree on the same shipment', () => {
  const options = solve(db, manifests[0]);
  const first = options[0];
  const cheap = options.sort((a, b) => compare(a, b, 'fare'))[0];
  assert.ok(first.time < cheap.time && first.spent > cheap.spent);
  const stop = replay(db, manifests[0], moves(first)).at(-2);
  const follow = solve(db, manifests[0], stop);
  assert.equal(follow[0].time, first.time);
  assert.deepEqual(moves(follow[0]).slice(0, -1), moves(stop));
});

test('release, bulky loads, double pickup and invalid commands leave the timeline intact', () => {
  const job = manifests.at(-1);
  const start = begin(job);
  const next = pickup(job, start, 0);
  assert.equal(next.time, job.parcels[0].release + 5);
  assert.equal(status(next, 0), 'aboard');
  assert.equal(pickup(job, next, 0), 'unavailable');
  assert.equal(pickup(job, next, 1), 'full');
  assert.equal(pickup(job, next, 3), 'unavailable');
  assert.equal(perform(db, job, next, '0'), 'unavailable');
  assert.deepEqual(start, begin(job));
  for (const value of [null, [-1], [0, 0], [{}], ['__proto__'], [1.5], [4], [0, 1], Array(16).fill(1)]) {
    assert.equal(replay(db, job, value), null);
  }
});

function example(deadline = 105) {
  return { from: 'a', open: 0, budget: 30, capacity: 2, max: 3,
    parcels: [
      { from: 'a', to: 'b', release: 0, due: deadline + 5, size: 1 },
      { from: 'a', to: 'b', release: 0, due: deadline, size: 1 },
      { from: 'b', to: 'a', release: 100, due: 200, size: 1 },
    ] };
}
function network() {
  const outgoing = new Map([['a', []], ['b', []], ['c', []]]);
  const byId = new Map();
  function add(id, from, to, depart, arrive, fare) {
    const leg = { id, from, to, depart, arrive, fare };
    outgoing.get(from).push(leg);
    byId.set(id, leg);
  }
  add('a1', 'a', 'b', 10, 100, 12);
  add('a2', 'a', 'b', 15, 108, 9);
  add('a3', 'a', 'c', 20, 48, 4);
  add('a4', 'a', 'b', 30, 120, 12);
  add('c1', 'c', 'b', 60, 90, 5);
  add('c2', 'c', 'b', 70, 96, 3);
  add('b1', 'b', 'a', 112, 150, 18);
  add('b2', 'b', 'a', 115, 160, 16);
  add('b3', 'b', 'a', 140, 195, 8);
  return { outgoing, byId };
}

test('deliver the most urgent item first and include both transfer and counter time', () => {
  const job = example(), board = network();
  const book = replay(board, job, [0, 1, 'a1', 2, 'b2']);
  assert.deepEqual(book[3].track.at(-1).deliveries, [{ index: 1, time: 105 }, { index: 0, time: 110 }]);
  assert.equal(ready(book[3]), 112);
  assert.equal(ready(book[4]), 115);
  assert.equal(ride(job, book[4], board.byId.get('b1')), 'missed');
  assert.equal(ride(example(104), book[2], board.byId.get('a1')), 'late');
  assert.equal(ride({ ...job, budget: 27 }, book[4], board.byId.get('b2')), 'fare');
  assert.equal(ride({ ...job, max: 1 }, book[2], board.byId.get('a1')), 'limit');
  assert.deepEqual([...needed(job, book[4])], ['a']);
  assert.equal(book.at(-1).at, 'a');
  assert.ok(complete(job, book.at(-1)));
});

// Enumerate every action, including loading in either order, travelling
// empty and returning to the depot. No dominance rules or route pruning.
function enumerate(board, job, s, answers) {
  if (complete(job, s)) {
    answers.push(s);
    return;
  }
  const commands = [...job.parcels.keys(), ...board.outgoing.get(s.at).map(l => l.id)];
  for (const id of commands) {
    const next = perform(board, job, s, id);
    if (typeof next !== 'string') enumerate(board, job, next, answers);
  }
}
test('time, fare and fewest rides match exhaustive schedules under changing constraints', () => {
  const board = network();
  for (const deadline of [94, 95, 101, 105, 127]) {
    for (const budget of [14, 15, 17, 22, 30]) {
      for (const max of [2, 3]) {
        const job = { ...example(deadline), budget, max };
        const all = [];
        enumerate(board, job, begin(job), all);
        const options = solve(board, job);
        assert.equal(!!options.length, !!all.length);
        if (!all.length) continue;
        for (const mode of categories) {
          const order = (a, b) => compare(a, b, mode);
          assert.equal(order(options.sort(order)[0], all.sort(order)[0]), 0);
        }
      }
    }
  }
});

test('changing the active delivery cancels pending guidance without changing the game', async () => {
  const job = manifests.at(-1), state = begin(job);
  const controller = new AbortController();
  let pauses = 0;
  const none = await recommendations(db, job, state, controller.signal, () => { pauses++; controller.abort(); });
  assert.equal(none, null);
  assert.equal(pauses, 1);
  assert.deepEqual(state, begin(job));
  const result = await recommendations(db, job, state, new AbortController().signal, async () => {});
  assert.deepEqual(result.flatMap(x => x.modes).sort(), [...categories].sort());
});

test('personal bests survive branch edits, switching jobs and rebuilding the timetable session', () => {
  const memory = newShelf();
  const game = courier(db, memory);
  const options = solve(db, manifests[0]);
  const fastest = options[0], cheapest = options.sort((a, b) => compare(a, b, 'fare'))[0];
  for (const id of moves(fastest)) assert.ok(game.take(id));
  assert.ok(game.seek(0));
  assert.ok(game.snapshot().canRedo);
  assert.equal(game.take('nope'), false);
  assert.ok(game.snapshot().canRedo);
  for (const id of moves(cheapest)) assert.ok(game.take(id));
  assert.equal(game.snapshot().canRedo, false);
  assert.ok(game.open(2));
  assert.equal(game.open(1000), false);
  const restored = courier(db, memory);
  assert.equal(restored.snapshot().index, 2);
  restored.open(0);
  const { state, best } = restored.snapshot();
  assert.deepEqual(state, cheapest);
  assert.deepEqual(best.find(x => x.mode === 'time').state, fastest);
  assert.deepEqual(best.find(x => x.mode === 'fare').state, cheapest);
  assert.deepEqual([...restored.winners()], [0]);
});
