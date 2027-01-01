import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar, dayMissions } from '../public/god/introductions/city-calendar.js';
import { meetMissions, meetPlans } from '../public/god/introductions/city-meet.js';
import { teamBook } from '../public/god/introductions/city-team-book.js';
import { cityCode, inspectCity } from '../public/god/introductions/city-archive.js';
import { fits, metrics, criteria, addOutcome, findContracts, nextContract, progress } from '../public/god/introductions/city-contracts.js';

const data = name => JSON.parse(readFileSync(new URL('../public/data/npc/' + name + '.json', import.meta.url)));
const routines = data('routines');
const graph = cityGraph(data('seoul-citizens').citizens, routines.rel, [], calendar(routines));
const rows = await meetMissions(graph, await dayMissions(graph, 0));
const shelf = () => ({ books: new Map(), done: new Set(), rows });
const outcome = (end, used, gap, walk) => ({ end, used, gap, walk });

test('do not combine incompatible minima or treat a zero allowance as no limit', () => {
  const front = [];
  const fast = outcome(600, 1, 0, 500);
  const frugal = outcome(650, 0, 20, 600);
  for (const row of [outcome(700, 2, 30, 800), fast, frugal, { ...fast }]) {
    addOutcome(front, row.end, row.used, row.gap, row.walk);
  }
  assert.deepEqual(front, [fast, frugal]);
  const sample = { ...shelf(), rows: [{ front }] };
  const query = { ...criteria(), limits: { end: 600, used: 0 } };
  const result = findContracts(sample, query);
  assert.equal(result.matches.length, 0);
  assert.deepEqual(result.relax, { end: 650, used: 1 });
  for (const [key, value] of Object.entries(result.relax)) {
    const limits = { ...query.limits, [key]: value };
    assert.equal(findContracts(sample, { ...query, limits }).matches.length, 1);
    limits[key]--;
    assert.equal(findContracts(sample, { ...query, limits }).matches.length, 0);
  }
  assert.ok(fits(fast, { gap: 0 }));
  assert.ok(!fits(frugal, { gap: 0 }));
});

test('indexed outcomes cover every weekday solution without inventing a schedule', () => {
  for (const pair of rows) {
    const plans = meetPlans(graph, pair);
    for (const point of pair.front) {
      assert.ok(plans.some(p => metrics.every(k => point[k] === p.result[k])));
      assert.ok(!pair.front.some(other => other !== point && fits(other, point)));
    }
    for (const plan of plans) assert.ok(pair.front.some(point => fits(point, plan.result)));
  }
});

test('filter either origin, exact host, length and joint performance before sorting', () => {
  const sample = shelf();
  const pair = rows[0];
  for (const mission of pair.missions) {
    const query = { ...criteria(), target: pair.target, start: mission.start, length: pair.length };
    const { matches } = findContracts(sample, query);
    assert.ok(matches.some(r => r.index === 0));
    for (const r of matches) {
      assert.equal(rows[r.index].target, pair.target);
      assert.equal(rows[r.index].length, pair.length);
      assert.ok(rows[r.index].missions.includes(mission));
    }
  }
  const plans = rows.map(pair => meetPlans(graph, pair));
  for (const sort of metrics) {
    const limits = { used: 2, gap: 180, walk: 30000, end: 1140 };
    const { matches } = findContracts(sample, { ...criteria(), limits, sort });
    const expected = plans.map(group => group.map(p => p.result)
      .filter(p => p.used <= 2 && p.gap <= 180 && p.walk <= 30000 && p.end <= 1140))
      .filter(group => group.length).map(group => Math.min(...group.map(p => p[sort]))).sort((a, b) => a - b);
    assert.ok(expected.length);
    assert.deepEqual(matches.map(r => r.best[sort]), expected);
  }
});

test('a constrained hint can repair a prefix valid only in regular play', () => {
  for (const pair of rows) {
    const plans = meetPlans(graph, pair);
    for (const limits of pair.front) {
      const bad = plans.find(p => !fits(p.result, limits));
      if (!bad) continue;
      const book = teamBook(graph, pair);
      const events = bad.paths.flatMap((path, side) => path.map(key => [side, key]));
      for (const [side, key] of events.slice(0, -1)) book.move(side, key);
      const tip = book.hint('time', 0, limits);
      if (!tip.rewind) continue;
      assert.ok(fits(tip.score, limits));
      assert.ok(book.seek(events.length - 1 - tip.rewind));
      assert.ok(book.move(tip.side, tip.move.key, limits));
      assert.equal(book.snapshot().redo, 0);
      assert.equal(book.hint('time', 0, { end: 0 }), null);
      return;
    }
  }
  assert.fail('no route needed repair');
});

test('keep a qualifying tradeoff after later runs, rewind and archive transfer', async () => {
  const index = rows.findIndex(pair => pair.front.length > 3);
  assert.ok(index >= 0);
  const pair = rows[index];
  const book = teamBook(graph, pair);
  const sample = shelf();
  const limits = pair.front[0];
  sample.books.set(index, book);
  assert.equal(progress(sample, index, limits), 'new');
  for (let i = 0; i < pair.length + 2; i++) {
    const tip = book.hint('walk', i % 2, limits);
    assert.equal(tip.rewind, 0);
    assert.ok(book.move(tip.side, tip.move.key, limits));
    if (i === 0) assert.equal(progress(sample, index, limits), 'playing');
  }
  sample.done.add(index);
  assert.equal(progress(sample, index, limits), 'met');
  assert.equal(progress(sample, index, { end: 0 }), 'retry');
  const original = book.snapshot().score;
  book.seek(0);
  const alternative = meetPlans(graph, pair).find(p => !fits(p.result, limits));
  alternative.paths.forEach((path, side) => path.forEach(key => book.move(side, key)));
  book.seek(1);
  assert.deepEqual(book.snapshot().contract, original);
  const saved = book.save();
  const code = await cityCode(graph, [[6, index, saved]]);
  const target = shelf();
  const [record] = await inspectCity(graph, code, () => target);
  assert.ok(record.install());
  const restored = target.books.get(index);
  assert.ok(restored.recall('contract'));
  assert.deepEqual(restored.snapshot().score, original);
  assert.equal(progress(target, index, limits), 'met');
  saved[3].pop();
  assert.equal(teamBook(graph, pair, saved), null);
});

test('next qualifying challenge wraps and skips completed goals and the current entry', () => {
  const matches = [{ index: 4, stage: 'retry' }, { index: 7, stage: 'met' }, { index: 2, stage: 'new' }];
  assert.equal(nextContract(matches, 4), 2);
  assert.equal(nextContract(matches, 2), 4);
  assert.equal(nextContract(matches, 99), 4);
  assert.equal(nextContract(matches.slice(0, 2), 4), null);
  assert.equal(nextContract([], 4), null);
});
