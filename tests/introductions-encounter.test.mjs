import assert from 'node:assert/strict';
import test from 'node:test';
import { neighbours, favours, requests, network } from '../public/god/introductions/neighbours.js';
import {
  begin, status, appointment, options, replay, routes, advice, notebook,
} from '../public/god/introductions/encounter.js';

test('the neighbourhood links advance one tier and the first contact has three distinct choices', () => {
  assert.equal(neighbours.length, 18);
  const tiers = [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6];
  assert.deepEqual(network[0].map(e => e.id), [1, 2, 3]);
  network.forEach((edges, i) => {
    if (edges.length) assert.equal(favours[i].length, 2);
    for (const edge of edges) {
      assert.equal(tiers[edge.id], tiers[i] + 1);
      assert.ok(edge.metres > 0);
      assert.ok(edge.trust >= 0 && edge.trust <= 2);
    }
  });
});

test('introduction, bike and conversation constraints are checked during replay', () => {
  const r = requests[0];
  assert.equal(replay(r, ['7.2.0']), null);
  assert.equal(replay(r, ['2.0.0']), null);
  assert.equal(replay(r, ['1.0.1']), null);
  assert.equal(replay(r, ['1.3.0']), null);
  assert.equal(replay(r, Array(1)), null);
  assert.equal(replay(r, '1.0.0'), null);
  assert.equal(replay(r, [...Array(7)].fill('1.0.0')), null);
  const ped = { ...r, passes: 1, noBike: [2] };
  assert.equal(replay(ped, ['2.1.1']), null);
  const withBike = replay(ped, ['1.0.1']);
  assert.equal(withBike.passes, 0);
  assert.equal(withBike.walk, 0);
  assert.equal(options(ped, withBike).some(c => c.leg.ride), false);
});

test('a break delays the entire conversation but permits exact boundary arrivals', () => {
  const r = { ...requests[0], breaks: { 0: [6, 10] } };
  const initial = begin(r);
  assert.deepEqual(appointment(r, initial, 2), { wait: 0, leave: 6 });
  assert.deepEqual(appointment(r, { ...initial, time: 1 }, 2), { wait: 9, leave: 16 });
  assert.deepEqual(appointment(r, { ...initial, time: 6 }, 1), { wait: 4, leave: 13 });
  assert.deepEqual(appointment(r, { ...initial, time: 10 }, 1), { wait: 0, leave: 13 });
});

test('arriving at an errand location does not count as lending a hand', () => {
  const r = requests[2];
  const arrived = replay(r, ['1.0.0']);
  assert.equal(arrived.next, 0);
  const missed = replay(r, ['1.0.0', '4.0.0']);
  assert.equal(status(r, missed), 'missed');
  assert.equal(replay(r, ['1.0.0', '4.0.0', '9.1.1']), null);
  const helped = replay(r, ['1.0.0', '4.2.0']);
  assert.equal(helped.next, 1);
  assert.equal(helped.path[1].errand, true);
  assert.equal(advice(r, missed).back, 1);
  assert.equal(advice(r, helped).back, 0);
});

test('end of a wrong branch, late arrival and an on-time arrival stay distinct', () => {
  const r = requests[0];
  const wrong = replay(r, ['1.0.0', '4.0.0', '8.2.0']);
  assert.equal(status(r, wrong), 'lost');
  const arrived = replay(r, ['1.0.0', '4.0.0', '7.0.0']);
  assert.equal(status({ ...r, deadline: arrived.time - 1 }, arrived), 'late');
  assert.equal(status({ ...r, deadline: arrived.time }, arrived), 'done');
  assert.deepEqual(options(r, arrived), []);
  assert.equal(advice({ ...r, deadline: 0 }, begin(r)), null);
});

test('advice rolls back only to the most recent recoverable choice', () => {
  const r = requests[1];
  const blocked = replay(r, ['1.0.0']);
  assert.equal(status(r, blocked), 'open');
  assert.equal(routes(r, blocked).length, 0);
  const hint = advice(r, blocked);
  assert.equal(hint.back, 1);
  assert.ok([2, 3].includes(hint.leg.to));
  assert.equal(status(r, hint.best), 'done');
  const save = advice(r, begin(r), 'passes');
  assert.equal(save.best.passes, 1);
  assert.ok(save.best.time > hint.best.time);
});

// Traverse every legal action without memoization. Compare all distinct
// time, walking and fare triples, including ties across different paths.
function exhaustive(r) {
  const all = new Map();
  function walk(state) {
    if (status(r, state) === 'done') {
      all.set([state.time, state.walk, state.passes].join('/'), state);
      return;
    }
    for (const option of options(r, state)) walk(option.after);
  }
  walk(begin(r));
  const records = [...all.values()];
  return [...all.keys()].filter(key => {
    const a = all.get(key);
    return !records.some(b => a !== b && a.time >= b.time && a.walk >= b.walk && a.passes <= b.passes);
  }).sort();
}

for (const r of requests) {
  test(r.title[1] + ' has reproducible optimal routes', () => {
    const records = routes(r);
    assert.ok(records.length);
    const metrics = records.map(s => [s.time, s.walk, s.passes].join('/')).sort();
    assert.deepEqual(metrics, exhaustive(r));
    assert.equal(advice(r, begin(r), 'walk').best.walk, Math.min(...records.map(s => s.walk)));
    for (const record of records) {
      assert.deepEqual(record.path.filter(l => l.errand).map(l => l.from), r.errands);
      assert.deepEqual(replay(r, record.path.map(l => l.key)), record);
      assert.equal(record.at, r.target);
      assert.ok(record.time <= r.deadline);
      assert.ok(record.passes >= 0);
    }
  });
}

test('undo, redo, branching and reset keep completed route records separate', () => {
  const r = requests[1];
  const book = notebook(r);
  const [first, second] = routes(r);
  assert.equal(book.seek(-1), false);
  assert.equal(book.seek(1), false);
  first.path.forEach(l => assert.ok(book.move(l.key)));
  assert.equal(book.move('1.0.0'), false);
  assert.ok(book.seek(0));
  assert.equal(book.snapshot().redo, 3);
  assert.equal(book.move('invalid'), false);
  assert.equal(book.snapshot().redo, 3);
  assert.ok(book.seek(3));
  assert.deepEqual(book.snapshot().state, first);
  assert.ok(book.seek(0));
  second.path.forEach(l => assert.ok(book.move(l.key)));
  assert.equal(book.snapshot().redo, 0);
  book.reset();
  const snapshot = book.snapshot();
  assert.deepEqual(snapshot.records, [first, second]);
  snapshot.records[0].path.length = 0;
  assert.deepEqual(book.snapshot().records, [first, second]);
  assert.equal(book.seek(1), false);
  assert.deepEqual(notebook(r).snapshot().records, []);
});
