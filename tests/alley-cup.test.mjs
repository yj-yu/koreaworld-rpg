import { headToHead, progressByEvent } from '../public/journey/alley/cup-report.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { morning } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { outing } from '../public/journey/alley/notebook.js';
import { objectives, postcard } from '../public/journey/alley/challenge.js';
import {
  combineCup, createCup, finish, fixtures, nextSeat, packCup, record, sameSchedule, sampleSchedule,
  standings, unpackCup, venues,
} from '../public/journey/alley/street-cup.js';

const laundry = [{ id: 'laundry', goal: 'raceTurns' }];

function code(row, wait = 0) {
  const moves = trail(row.block, morning(row.block));
  moves.splice(-1, 0, ...Array(wait).fill('watch'));
  const text = postcard(row.block, moves, row.goal);
  assert.ok(text);
  return text;
}

test('preset meets collectively cover each authored street once', () => {
  const ids = fixtures.flatMap(f => f.ids);
  assert.equal(ids.length, venues.length);
  assert.deepEqual(new Set(ids), new Set(venues.map(v => v.id)));
  for (const [i] of fixtures.entries()) {
    const cup = createCup(2, sampleSchedule(i));
    for (const [round, row] of cup.rounds.entries()) {
      const game = outing(row.block);
      assert.equal(finish(cup, round, 0, game), 'cupIncomplete');
      for (const key of trail(row.block, game.state)) game.play(key);
      assert.equal(finish(cup, round, 0, game), 'cupRecorded');
      assert.equal(finish(cup, round, 0, game), 'cupKept');
      assert.equal(record(cup, round, 1, code(row)), 'cupRecorded');
    }
    const board = standings(cup);
    assert.ok(board.final);
    assert.equal(board.completed, cup.rounds.length);
    assert.deepEqual(board.results.map(r => r.rank), [1, 1]);
    assert.equal(nextSeat(cup), null);
    assert.deepEqual(standings(unpackCup(packCup(cup))), board);
  }
});

test('incomplete events do not score and a faster finish triggers a full recount with joint winners', () => {
  const cup = createCup(4, laundry);
  const row = cup.rounds[0];
  for (const [seat, delay] of [2, 0, 1].entries()) record(cup, 0, seat, code(row, delay));
  const board = standings(cup);
  assert.equal(board.submitted, 3);
  assert.equal(board.completed, 0);
  assert.ok(board.results.every(r => r.points === 0 && r.rounds[0] === null));
  assert.deepEqual(nextSeat(cup), { round: 0, team: 3 });
  record(cup, 0, 3, code(row, 0));
  const final = standings(cup);
  assert.deepEqual(final.results.map(r => [r.team, r.rank, r.points]), [[1, 1, 5], [3, 1, 5], [2, 3, 2], [0, 4, 0]]);
  assert.equal(record(cup, 0, 0, code(row, 0)), 'cupRecorded');
  assert.equal(record(cup, 0, 0, code(row, 2)), 'cupKept');
  assert.deepEqual(standings(cup).results.map(r => r.points), [4, 4, 4, 0]);
  assert.deepEqual(standings(cup).results.map(r => r.rank), [1, 1, 1, 4]);
});

test('effort and jumps do not use turns to break a tie', () => {
  for (const goal of ['raceEffort', 'raceJumps']) {
    const cup = createCup(2, [{ id: 'laundry', goal }]);
    record(cup, 0, 0, code(cup.rounds[0]));
    record(cup, 0, 1, code(cup.rounds[0], 2));
    assert.deepEqual(standings(cup).results.map(r => r.draws), [1, 1]);
  }
});

test('independent devices can merge seats without changing the source, then exchange again idempotently', () => {
  const a = createCup(3, sampleSchedule(0));
  record(a, 0, 0, code(a.rounds[0], 2));
  record(a, 1, 2, code(a.rounds[1]));
  const b = unpackCup(packCup(a, true).replaceAll('\n', '\r\n'));
  assert.equal(standings(b).submitted, 0);
  record(b, 0, 0, code(b.rounds[0], 0));
  record(b, 2, 1, code(b.rounds[2]));
  const prior = [packCup(a), packCup(b)];
  const preview = combineCup(a, b);
  assert.deepEqual(preview.changes.map(v => [v.round, v.team]), [[0, 0], [2, 1]]);
  assert.ok(preview.changes[0].before > preview.changes[0].after);
  assert.equal(preview.changes[1].before, null);
  assert.deepEqual([packCup(a), packCup(b)], prior);
  assert.equal(standings(preview.cup).submitted, 3);
  assert.equal(combineCup(preview.cup, b).changes.length, 0);
  assert.equal(packCup(combineCup(b, a).cup), packCup(preview.cup));
  assert.equal(combineCup(a, createCup(2, sampleSchedule(0))), null);
  assert.equal(combineCup(a, createCup(3, sampleSchedule(0).reverse())), null);
});

test('course, seat, objective and submission must all agree before a result is accepted', () => {
  const cup = createCup(3, sampleSchedule(1));
  const row = cup.rounds[0];
  const before = packCup(cup);
  assert.equal(record(cup, 0, -1, code(row)), 'cupWrongSeat');
  assert.equal(record(cup, 0, 3, code(row)), 'cupWrongSeat');
  assert.equal(record(cup, 1.5, 2, code(row)), 'cupWrongSeat');
  assert.equal(record(cup, 0, 0, code(cup.rounds[1])), 'cupWrongStreet');
  assert.equal(record(cup, 0, 0, code({ ...row, goal: 'raceJumps' })), 'cupWrongGoal');
  assert.equal(record(cup, 0, 0, 'PAW1.broken'), 'raceBad');
  assert.equal(packCup(cup), before);
});

test('round order and seat count must survive parsing without silent truncation', () => {
  const cup = createCup(2, sampleSchedule(0));
  record(cup, 0, 1, code(cup.rounds[0]));
  const valid = packCup(cup);
  const lines = valid.split('\n');
  for (const invalid of [
    null, 3, '', 'x'.repeat(4097), valid.slice(0, -1), valid + ':EXTRA', valid + '\n' + lines[2],
    valid.replace('CUP1:2', 'CUP1:3'), valid.replace('PAW1', 'PAW3'), valid.replace('LAUNDRY:0', 'LAUNDRY:1'),
    valid.replace('FLORIST', 'LAUNDRY'), valid.replace('BAKERY', 'UNKNOWN'), valid.replace('BAKERY:2', 'BAKERY:5'),
    valid.replace('LAUNDRY:0', 'QUAY:0'), valid.replace('PAW1', 'CAT3'), valid.replace(':-:', '::'),
  ]) assert.equal(unpackCup(invalid), null);
  for (const n of [1, 7, 2.5, '2', null]) assert.equal(createCup(n, laundry), null);
  assert.equal(createCup(2, [...laundry, ...laundry]), null);
  assert.equal(createCup(2, []), null);
  assert.equal(createCup(2, [null]), null);
});

test('largest schedule stays within input limits and each pair gives exactly two points per event', () => {
  const schedule = venues.slice(0, 6).map(({ id }, n) => ({ id, goal: objectives[n % 3] }));
  const cup = createCup(6, schedule);
  for (const [i, row] of cup.rounds.entries()) {
    const value = code(row);
    for (let team = 0; team < 6; team++) record(cup, i, team, value);
  }
  const text = packCup(cup);
  assert.ok(text.length <= 4096);
  const copy = unpackCup(text);
  assert.ok(sameSchedule(cup, copy));
  const board = standings(copy);
  assert.equal(board.submitted, 36);
  assert.equal(board.results.reduce((n, r) => n + r.points, 0), 6 * 6 * 5);
  assert.ok(board.results.every(r => r.draws === 30 && r.rank === 1));
});

test('head-to-head can include provisional results without awarding points for absent teams', () => {
  const cup = createCup(3, sampleSchedule(0));
  const [row] = cup.rounds;
  record(cup, 0, 0, code(row));
  record(cup, 0, 1, code(row, 2));
  assert.deepEqual(progressByEvent(cup), []);
  const report = headToHead(cup, 0, 1);
  assert.equal(report.wins, 1);
  assert.equal(report.rounds[0].gap, 2);
  assert.equal(report.rounds[0].fork, row.entries[0].stats.raceTurns);
  assert.equal(report.rounds[0].counted, false);
  assert.equal(headToHead(cup, 1, 0).losses, 1);
  assert.equal(headToHead(cup, 0, 2).rounds.length, 0);
  for (const seat of [-1, 0, 3, undefined, '2']) assert.equal(headToHead(cup, 0, seat), null);
  record(cup, 0, 2, code(row));
  assert.equal(headToHead(cup, 0, 2).rounds[0].fork, null);
  assert.equal(headToHead(cup, 0, 1).rounds[0].counted, true);
});

test('checkpoints follow event order, omit missing events and reconcile to the final standings', () => {
  const cup = createCup(3, sampleSchedule(0));
  for (const i of [2, 0]) {
    for (const seat of [0, 1, 2]) record(cup, i, seat, code(cup.rounds[i], i === 0 ? seat : 0));
  }
  const partial = progressByEvent(cup);
  assert.deepEqual(partial.map(p => p.index), [0, 2]);
  assert.deepEqual(partial[0].values.map(v => v.points), [4, 2, 0]);
  for (const team of [1, 0, 2]) record(cup, 1, team, code(cup.rounds[1]));
  const all = progressByEvent(cup);
  assert.deepEqual(all.map(p => p.index), [0, 1, 2]);
  for (const { team, points, rank } of standings(cup).results) {
    assert.deepEqual(all.at(-1).values[team], { team, points, rank });
  }
  assert.deepEqual(partial[0], all[0]);
});
