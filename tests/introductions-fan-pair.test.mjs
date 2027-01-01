import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { fanMap } from '../public/god/introductions/fan-route.js';
import { stages, entry, exit } from '../public/god/introductions/fan-stages.js';
import { checkPair, comparePair, invitations, pairGoals, pairOptions, pairSearch } from '../public/god/introductions/fan-pair.js';
import { compareDuet, duet, pairTrip, readDuet, target } from '../public/god/introductions/fan-duet.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const map = fanMap(db);
const options = invitations.map(job => pairOptions(map, job));
const ids = plan => plan.links.map(l => l.ids);
const fresh = (i = 0, choice = 0) => pairTrip(db, i, options[i][choice].best.cost);

// Enumerate every combination of two arrivals, one common ride and
// two returns. Do not use the planner's arrival frontier or bound search.
function exhaustive(job, lists) {
  let count = 0;
  const best = {};
  for (const a of lists[0]) for (const b of lists[1]) {
    const travelling = a.ids.length && b.ids.length;
    const gap = travelling ? Math.abs(a.end - b.end) : 0;
    if (travelling && gap + job.delay > job.wait) continue;
    for (const middle of lists[2]) for (const left of lists[3]) for (const right of lists[4]) {
      const cost = a.cost + b.cost + 2 * middle.cost + left.cost + right.cost;
      if (cost > job.budget) continue;
      const margin = Math.min(travelling ? job.wait - gap : Infinity, a.margin, b.margin,
        middle.margin, left.margin, right.margin);
      if (margin < job.delay) continue;
      count++;
      const home = Math.max(left.end, right.end);
      for (const goal of pairGoals) {
        const values = { cost, gap, home, margin: -margin };
        const key = [values[goal], cost, gap, home];
        const prior = best[goal];
        const diff = prior ? key.findIndex((v, i) => v !== prior[i]) : -1;
        if (!prior || (diff >= 0 && key[diff] < prior[diff])) best[goal] = key;
      }
    }
  }
  return { count, best };
}

test('all invitations admit a pair; every recommendation matches the exhaustive five-ticket search', () => {
  let routes = 0;
  for (const [i, job] of invitations.entries()) {
    assert.notEqual(job.homes[0], job.homes[1]);
    assert.ok(options[i].length, job.title[1]);
    for (const pair of options[i]) {
      const { best, count } = exhaustive(job, pair.lists);
      assert.ok(count > 0);
      routes++;
      for (const key of pairGoals) {
        const plan = pair.best[key];
        const a = stages[plan.first], b = stages[plan.second];
        assert.notEqual(a.venue, b.venue);
        assert.equal((a.mask | b.mask) & job.parts, job.parts);
        assert.deepEqual([key === 'margin' ? -plan.margin : plan[key], plan.cost, plan.gap, plan.home], best[key]);
        assert.deepEqual(checkPair(map, job, pair.first, pair.second, ids(plan)), plan);
        assert.ok(plan.links[2].start >= a.end + exit);
        assert.ok(plan.links[2].end + entry <= b.start);
        assert.ok(plan.home <= job.end);
        assert.ok(plan.links.slice(0, 2).every(r => r.end <= a.start - entry));
        assert.ok(plan.links.slice(3).every(r => r.start >= b.end + exit));
      }
      assert.ok(comparePair(pair.best.cost, pair.best.home, 'cost') <= 0);
    }
  }
  assert.ok(routes > 60);
});

test('manual pins preserve selected services and report the exact overrun for two shared tickets', () => {
  const job = invitations[0];
  const { first, second, lists, best } = options[0][0];
  const plan = best.cost;
  const pins = ids(plan);
  const search = pairSearch(job, first, second, lists, pins);
  for (const key of pairGoals) assert.deepEqual(ids(search.optimal(key)), pins);
  const low = { ...job, budget: plan.cost - 10 };
  assert.deepEqual(pairSearch(low, first, second, lists, pins), { error: 'budget', extra: 10 });
  assert.equal(checkPair(map, low, first, second, pins), null);
  assert.equal(checkPair(map, job, second, first, pins), null);
  assert.equal(checkPair(map, job, first, first, pins), null);
  pins[2] = ['missing'];
  assert.equal(pairSearch(job, first, second, lists, pins).error, 'pin');
  assert.equal(checkPair(map, job, first, second, pins), null);
});

test('late arrivals widen the gap unless a friend can meet locally', () => {
  const leg = (t, local = false) => ({ legs: local ? [] : [{}], end: t, cost: 1, margin: 100 });
  const job = { wait: 20, delay: 10, budget: 20, end: 1300 };
  const lists = [[leg(500)], [leg(510)], [leg(800)], [leg(950)], [leg(1100)]];
  assert.equal(pairSearch(job, 0, 1, lists).optimal('margin').margin, 10);
  lists[1] = [leg(511)];
  assert.equal(pairSearch(job, 0, 1, lists).error, 'wait');
  lists[0] = [leg(350, true)];
  const plan = pairSearch(job, 0, 1, lists).optimal('margin');
  assert.equal(plan.margin, 100);
  assert.equal(plan.gap, 0);
});

const taps = side => Array.from({ length: 16 }, (_, bar) => target(bar, side) * 1000);
test('alternating beats converge on every fourth bar, and bonus depends on relative timing', () => {
  const round = duet();
  assert.deepEqual([target(0, 0), target(0, 1), target(3, 0), target(3, 1)], [1, 3, 14, 14]);
  assert.equal(round.press(0, .449), null);
  assert.equal(round.press(0, .45).points, 1);
  assert.equal(round.press(0, 1), null);
  assert.equal(round.press(1, 2.59).points, 1);
  assert.equal(round.report(3.999).points, 0);
  assert.equal(round.report(4).bonus, 1);
  assert.equal(round.press(0, 5).points, 2);
  assert.equal(round.press(1, 7.141).points, 2);
  assert.equal(round.report(8).bonus, 1);
  assert.equal(round.press(2, 10), null);
  assert.equal(round.press(1, 64), null);
  assert.equal(round.press(1, NaN), null);
  const perfect = duet();
  for (const side of [0, 1]) for (const t of taps(side)) perfect.press(side, t / 1000);
  assert.equal(perfect.report().points, 80);
  assert.equal(perfect.report().streak, 16);
});

test('two separate players can finish both shows and combine in either order', () => {
  const a = fresh(), b = fresh();
  assert.equal(a.total.listeners, 0);
  assert.equal(a.record(1, [taps(0), null]), false);
  for (const n of [0, 1]) {
    assert.ok(a.record(n, [taps(0), null]));
    assert.ok(b.record(n, [null, taps(1)]));
  }
  assert.equal(a.complete, false);
  assert.equal(a.total.bonus, 0);
  const left = readDuet(db, map, a.code), right = readDuet(db, map, b.code);
  assert.ok(left.combine(b));
  assert.ok(right.combine(a));
  assert.equal(left.code, right.code);
  assert.equal(left.total.points, 160);
  assert.equal(left.total.bonus, 32);
  assert.ok(left.total.listeners > 0);
  assert.equal(left.complete, true);
  assert.equal(left.combine(b), false);
  assert.equal(compareDuet(left, right), 0);
  assert.equal(compareDuet(a, right), null);
  assert.equal(readDuet(db, map, left.code).code, left.code);
});

test('a conflicting second show rejects the whole merge and invalid input cannot partially write a round', () => {
  const mine = fresh(), friend = fresh();
  mine.record(0, [[], null]);
  mine.record(1, [[], null]);
  friend.record(0, [[], taps(1)]);
  friend.record(1, [taps(0), taps(1)]);
  const before = mine.code;
  assert.equal(mine.combine(friend), false);
  assert.equal(mine.combine(fresh(0, 1)), false);
  assert.equal(mine.record(0, [null, [3000, 3000]]), false);
  assert.equal(mine.record(1, [[], []]), false);
  assert.equal(mine.code, before);
  assert.equal(mine.records[0][1], null);
  const copy = mine.records;
  copy[0][0].push(1000);
  assert.equal(mine.code, before);
});

test('reject foreign timetables, wrong seats, forged totals and out-of-order duets', () => {
  const a = fresh();
  a.record(0, [[1000], [3000]]);
  for (const edit of [
    d => d[0] = 'wrong', d => d[1] = 'other', d => d[2] = -1, d => d[3] = d[4],
    d => d[5][2] = [], d => d[5].push([]), d => d[6][0][0].push(1000),
    d => d[6].reverse(), d => d[6][0][1] = [1000], d => d[6][0].push([]), d => d.push(160),
  ]) {
    const data = JSON.parse(a.code.slice(4));
    edit(data);
    assert.equal(readDuet(db, map, 'DUO1' + JSON.stringify(data)), null);
  }
  for (const code of [null, 'DUO1[', 'DUO1' + ' '.repeat(6000), a.code.replace('DUO1', 'DUO2')]) {
    assert.equal(readDuet(db, map, code), null);
  }
});
