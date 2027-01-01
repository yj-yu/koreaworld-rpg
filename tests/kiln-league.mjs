import assert from 'node:assert/strict';
import { bracket, league, schedule, standings, restore } from '../public/journey/kiln/draft/league.js';
import { outlook, projected, report, reviewFixture } from '../public/journey/kiln/draft/season.js';
import { advice } from '../public/journey/kiln/draft/strategy.js';

const roster = ['collector', 'rival', 'weaver', 'collector', 'weaver', 'rival', 'collector', 'rival'];
const create = size => league({ seed: 9999, roster: roster.slice(0, size) });

for (const invalid of [undefined, null, {}, { seed: 0, roster: Array(4) },
  { seed: -1, roster }, { seed: '8', roster }, { seed: 9, roster: ['local', 'local', 'rival', 'other'] }]) {
  assert.equal(league(invalid), null);
}
for (const size of [1, 2, 3, 5, 7, 9]) assert.equal(schedule(size), null);
for (const code of ['KCL1/1/4444', 'KCL1/01/0000', 'KCL1/3/1111/', '', null, 'x'.repeat(2501)]) {
  assert.equal(restore(code), null);
}

const events = [];
for (const size of [4, 6, 8]) {
  const days = schedule(size);
  assert.equal(days.length, size - 1);
  const first = Array(size).fill(0);
  const pairs = new Set();
  for (const day of days) {
    assert.equal(day.flat().length, size);
    assert.deepEqual(day.flat().sort(), Array.from({ length: size }, (_, id) => id));
    for (const pair of day) {
      first[pair[0]]++;
      pairs.add(pair.slice().sort().join('/'));
    }
  }
  assert.equal(pairs.size, size * (size - 1) / 2);
  assert.ok(first.every(n => Math.abs(2 * n - size + 1) === 1));

  let cup = create(size);
  assert.equal(cup.summary().table.length, size);
  const empty = cup.checkpoint();
  const start = cup.start();
  assert.equal(cup.start(), start);
  assert.equal(cup.finish(create(size).start()), false);
  assert.ok(cup.finish(start));
  assert.equal(cup.finish(start), false);
  assert.equal(cup.register(start.code), false);
  assert.equal(restore(cup.checkpoint() + '/' + start.code), null);
  while (cup.summary().played.length < pairs.size - size / 2) assert.ok(cup.auto());
  const last = cup.summary();
  const code = cup.checkpoint();
  const expected = last.days.at(-1).map(() => [15, 24]);
  const rows = projected(last, expected);
  assert.equal(rows.reduce((n, row) => n + row.total, 0),
    last.table.reduce((n, row) => n + row.total, 0) + size / 2 * 39);
  assert.deepEqual(projected(last, expected.map(() => null)), last.table);
  for (const bad of [[], [0], [0, 73], [NaN, 0], [4, 2.5], [1, -1]]) {
    assert.equal(projected(last, [bad, ...expected.slice(1)]), null);
  }
  assert.equal(cup.checkpoint(), code);
  assert.equal(restore(empty).summary().played.length, 0);
  cup = restore(code);
  while (cup.auto()) {
    const snapshot = cup.summary();
    if (snapshot.played.length === pairs.size) {
      assert.equal(snapshot.series.length, 2);
      assert.deepEqual(snapshot.series[0].pair, [snapshot.table[0].team, snapshot.table[3].team]);
    }
  }
  const final = cup.summary();
  assert.equal(final.played.length, pairs.size + 6);
  assert.equal(final.next, null);
  assert.equal(cup.start(), null);
  assert.equal(final.champion, final.series.at(-1).winner);
  for (let i = pairs.size; i < final.played.length; i += 2) {
    const [a, b] = final.played.slice(i, i + 2);
    assert.deepEqual(a.pair.slice().reverse(), b.pair);
    assert.equal(a.config.seed, b.config.seed);
    assert.equal(a.config.theme, b.config.theme);
    const left = a.scores[0] + b.scores[1], right = a.scores[1] + b.scores[0];
    const series = final.series[(i - pairs.size) / 2];
    assert.equal(series.winner, left >= right ? a.pair[0] : b.pair[0]);
  }
  assert.equal(final.table.reduce((n, row) => n + row.margin, 0), 0);
  const restored = restore(cup.checkpoint());
  assert.deepEqual(restored.summary(), final);
  assert.equal(restore(cup.checkpoint() + '/' + start.code), null);
  assert.equal(restore(cup.checkpoint().replace('/MW1-', '/MWX-')), null);
  for (const [rank, row] of final.table.entries()) {
    const range = outlook(last.table, row.team);
    assert.ok(range.best <= rank + 1 && range.worst >= rank + 1);
    const stats = report(final, row.team);
    const total = stats.games.reduce((n, r) => n + r.score.total, 0);
    assert.equal(stats.tokens.reduce((n, r) => n + r.gain, 0), total);
    assert.equal(Object.values(stats.awards).reduce((n, a) => n + a, 0), total);
    assert.equal(stats.wins + stats.ties + stats.losses, stats.games.length);
  }
  events.push([size, final.played.length, cup.checkpoint().length]);
}

const ties = schedule(4).flat().map(pair => ({ pair, scores: [8, 8], stage: 'league' }));
const even = standings(4, ties);
assert.deepEqual(even.map(row => row.points), [3, 3, 3, 3]);
assert.deepEqual(even.map(row => row.team), [0, 1, 2, 3]);
const semi = bracket(even, [
  { stage: 'semi', series: 0, pair: [0, 3], scores: [21, 24] },
  { stage: 'semi', series: 0, pair: [3, 0], scores: [32, 35] },
]);
assert.equal(semi[0].winner, 0);
const local = league({ seed: 7, roster: ['local', 'weaver', 'local', 'rival'] });
let turns = 0;
while (local.summary().next) {
  if (local.auto()) continue;
  const code = local.checkpoint();
  const session = local.start();
  assert.equal(local.finish(session), false);
  while (session.table.phase !== 'done') {
    assert.ok(session.play(advice(session.table)));
    assert.equal(local.start(), session);
    assert.equal(local.checkpoint(), code);
    turns++;
  }
  assert.ok(local.finish(session));
  assert.equal(reviewFixture(local.summary().played.at(-1)).code, session.code);
}
assert.equal(restore(local.checkpoint()).summary().champion, local.summary().champion);
console.log({ events, turns });
