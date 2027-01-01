import { forecast } from '../public/god/introductions/contingency.js';
import { bulletins } from '../public/god/introductions/bulletins.js';
import { mailbox } from '../public/god/introductions/mailbox.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { requests } from '../public/god/introductions/neighbours.js';
import { routes } from '../public/god/introductions/encounter.js';
import { crew, shows } from '../public/god/introductions/crews.js';
import { assignmentBoard } from '../public/god/introductions/allocation.js';
import { duets } from '../public/god/introductions/duets.js';
import { solve } from '../public/god/introductions/rendezvous.js';
import {
  criteria, postcard, readCard, retarget, compareCards,
} from '../public/god/introductions/postcards.js';

const pathOf = state => state.path.map(l => l.key);
function verify(card, metrics) {
  assert.ok(card);
  assert.deepEqual(card.metrics, metrics);
  assert.match(card.code, /^SI1-[2-9A-HJ-NP-Z]+$/);
  assert.ok(card.code.length <= 21);
  assert.deepEqual(readCard(card.code), card);
  assert.deepEqual(readCard('  ' + card.code.toLowerCase() + '\n'), card);
  for (const goal of criteria(card.mode)) {
    const changed = retarget(card.code, goal);
    assert.deepEqual(changed.rows, card.rows);
    assert.equal(changed.goal, goal);
    assert.deepEqual(changed.metrics, card.metrics);
    assert.equal(retarget(changed.code, card.goal).code, card.code);
  }
}

test('all saved solo trade-offs reconstruct the same movement, talks and breaks', () => {
  for (const [i, stage] of requests.entries()) {
    for (const s of routes(stage)) {
      const card = postcard('solo', i, pathOf(s));
      verify(card, { time: s.time, walk: s.walk, passes: stage.passes - s.passes });
      assert.deepEqual(card.rows[0].map(l => l.talk), s.path.map(l => l.talk));
      assert.deepEqual(card.rows[0].map(l => l.wait), s.path.map(l => l.wait));
      assert.equal(card.rows[0].filter(l => l.errand).length, stage.errands.length);
    }
  }
});

test('all approved crew proposals include every meeting and finish time', () => {
  for (const [i, show] of shows.entries()) {
    const stage = crew(show);
    const plans = assignmentBoard(stage).preview();
    assert.ok(plans.length);
    for (const plan of plans) {
      const card = postcard('crew', i, plan.picks);
      verify(card, { time: plan.finish, walk: plan.metres, passes: plan.tickets });
      assert.equal(card.rows.length, show.targets.length);
      for (const [j, row] of card.rows.entries()) {
        assert.equal(row[0].depart, show.starts[j]);
        assert.equal(row.at(-1).who, show.targets[j]);
        assert.equal(row.at(-1).finish, stage.jobs[j].menu[plan.picks[j]].finish);
        for (const leg of row) {
          assert.ok(leg.depart < leg.arrive);
          assert.ok(leg.arrive + leg.wait < leg.finish);
        }
      }
    }
  }
});

test('rendezvous codes preserve both paths, including the longest mission', () => {
  for (const [i, stage] of duets.entries()) {
    for (const plan of Object.values(solve(stage))) {
      const card = postcard('pair', i, plan.states.map(pathOf), 'gap');
      verify(card, { time: plan.time, walk: plan.walk, passes: plan.passes, gap: plan.gap });
      assert.deepEqual(card.rows.map(row => row.at(-1).finish), plan.states.map(s => s.time));
    }
  }
});

test('a fixed version has stable codes and rejects every single-character substitution', () => {
  const runs = ['SI1-22222222', 'SI1-232G2K22', 'SI1-3D2A6J6BCH66DC6HY'];
  for (const code of runs) {
    assert.equal(readCard(code)?.code, code);
    for (let j = 0; j < code.length; j++) {
      for (const c of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-') {
        if (c === code[j]) continue;
        const changed = code.slice(0, j) + c + code.slice(j + 1);
        assert.equal(readCard(changed), null, changed);
      }
    }
  }
});

test('never trust stale, unfinished, overlapping or impossible submissions', () => {
  assert.equal(postcard('solo', 0, ['1.0.0']), null);
  assert.equal(postcard('solo', 0, ['1.0.0', '4.0.0', '7.0.1']), null);
  assert.equal(postcard('solo', 0, ['1.0.0', '4.0.0', '7.0.0', '10.0.0']), null);
  assert.equal(postcard('pair', 0, [['1.0.0'], ['1.0.0']]), null);
  assert.equal(postcard('crew', 0, [0, 0]), null);
  assert.equal(postcard('crew', 0, [1, 99]), null);
  assert.equal(postcard('crew', 0, [0, 4], 'gap'), null);
  assert.equal(postcard('crew', 0, Array(2)), null);
  assert.equal(postcard('__proto__', 0, []), null);
  assert.equal(postcard('solo', '0', []), null);
  assert.equal(postcard('pair', 0, [null, null]), null);
  for (const input of [true, 12, null, {}, [], '', 'SI1-', 'SI1-0000', 'SI1-22222222\0',
    'SI1-22222 222', 'SI1-22222222' + ' '.repeat(50), 'SI2-22222222', 'Sı1-22222222']) {
    assert.equal(readCard(input), null);
  }
  assert.equal(retarget('SI1-22222222', 'gap'), null);
  assert.equal(retarget('SI1-22222222', 'constructor'), null);
});

test('legal check digits alone cannot qualify an invalid route', () => {
  // Reproduce just the public typo check to feed invalid payloads to the replay layer.
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function envelope(body) {
    const values = [...body].map(c => alphabet.indexOf(c));
    const a = values.reduce((s, n) => s + n, 0);
    const b = values.reduce((s, n, i) => s + n * (values.length - i), 0);
    return 'SI1-' + body + alphabet[a % 32] + alphabet[b % 32];
  }
  for (const body of ['22222', '2222222', '222223', '222ZZZ', '2Z2222', '225222', '322222',
    '322ZZZZZZ', '42222', '422ZZ', 'ZZZZZZ']) {
    assert.equal(readCard(envelope(body)), null, body);
  }
});

test('comparison uses the sender’s chosen objective and finds the first different leg', () => {
  const fast = readCard('SI1-232G2K22');
  const frugal = readCard('SI1-232G2JZZ');
  const forward = compareCards(fast, frugal);
  assert.equal(forward.result, 'win');
  assert.equal(forward.rows[0].fork, 2);
  assert.deepEqual(forward.rows[0].legs[2].changes, ['travel']);
  assert.equal(forward.differences.time, -6);
  assert.equal(forward.differences.passes, 1);
  assert.equal(compareCards(fast, retarget(frugal.code, 'passes')).result, 'loss');
  assert.equal(compareCards(fast, fast).rows[0].fork, -1);
  assert.equal(compareCards(fast, fast).result, 'tie');
  assert.equal(compareCards(fast, readCard('SI1-22222222')), null);
  assert.equal(compareCards(fast, null), null);
});

test('bulletins encode the common moves once and prove both alternative deliveries', () => {
  for (const [i, event] of bulletins.entries()) {
    const solver = forecast(event);
    const { trunk, tails, margin } = solver.optimum();
    const card = postcard('alerts', i, [trunk, tails]);
    const { branches } = solver.inspect(trunk, tails);
    verify(card, {
      reserve: margin,
      maxWalk: Math.max(...branches.map(b => b.state.walk)),
      maxPasses: event.passes - Math.min(...branches.map(b => b.state.passes)),
    });
    assert.equal(card.code.length, 9 + event.fork + tails[0].length + tails[1].length);
    assert.deepEqual(card.rows[0].slice(0, event.fork), card.rows[1].slice(0, event.fork));
    assert.equal(postcard('alerts', i, [trunk, [tails[0], []]]), null);
    assert.equal(postcard('alerts', i, [trunk, tails], 'gap'), null);
    assert.equal(postcard('alerts', i, [trunk.slice(1), tails]), null);
    assert.equal(retarget(card.code, 'time'), null);
  }
});

test('bulletin personal records maximize spare time and minimize worst-case walking and tickets', () => {
  const trunk = ['1.0.0', '4.0.0'];
  const deliver = ride => postcard('alerts', 2, [trunk, [
    ['7.2.0', '10.0.0'], ['8.1.' + ride, '11.2.0'],
  ]]);
  const bike = deliver(1);
  const walk = deliver(0);
  const box = mailbox();
  assert.equal(box.receive(walk.code), 'received');
  assert.equal(box.match(walk.code).personal, null);
  assert.ok(box.record(walk.code));
  assert.ok(box.record(bike.code));
  assert.equal(box.record(walk.code), false);
  assert.equal(box.match(walk.code).personal.code, bike.code);
  assert.equal(box.list('cleared')[0].comparison.result, 'win');
  assert.equal(box.list('behind').length, 0);
  const result = compareCards(bike, walk);
  assert.deepEqual(result.differences, { reserve: 2, maxWalk: -295, maxPasses: 1 });
  assert.equal(result.rows[0].fork, -1);
  assert.equal(result.rows[1].fork, 2);
  for (const goal of criteria('alerts')) {
    const opponent = retarget(walk.code, goal);
    const local = retarget(bike.code, goal);
    const save = goal === 'maxPasses';
    assert.equal(compareCards(local, opponent).result, save ? 'loss' : 'win');
    assert.equal(compareCards(opponent, local).result, save ? 'win' : 'loss');
    assert.equal(box.sent().find(c => c.goal === goal).code, save ? opponent.code : local.code);
  }
});
