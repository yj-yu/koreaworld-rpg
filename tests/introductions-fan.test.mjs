import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard, terminals } from '../public/god/introductions/dispatch-board.js';
import { transfer } from '../public/god/introductions/dispatch-route.js';
import { stages, cities, entry, exit } from '../public/god/introductions/fan-stages.js';
import { fanMap, fanSteps, findTours, traceFan, compareFan, criteria } from '../public/god/introductions/fan-route.js';
import { fanDesk, fanJobs, fanTrip, readFan } from '../public/god/introductions/fan-pass.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const map = fanMap(db);

// An independent timetable scan, retaining even dominated departures.
// Each show fixes the next leg's starting time, so the cheapest tickets
// for a fixed order give an exact feasibility check for that order.
function scan(from, to, open, end, delay) {
  if (open > end) return [];
  if (from === to) return [{ cost: 0, end: open, rides: 0, margin: Infinity }];
  const list = [];
  for (const a of db.outgoing.get(from)) {
    if (a.depart < open || a.arrive + delay > end) continue;
    if (a.to === to) {
      list.push({ cost: a.fare, end: a.arrive, rides: 1, margin: end - a.arrive });
      continue;
    }
    for (const b of db.outgoing.get(a.to)) {
      if (b.to !== to || b.depart < a.arrive + transfer + delay || b.arrive + delay > end) continue;
      list.push({ cost: a.fare + b.fare, end: b.arrive, rides: 2,
        margin: Math.min(end - b.arrive, b.depart - a.arrive - transfer) });
    }
  }
  return list;
}
const cheapest = offers => offers.reduce((v, o) => Math.min(v, o.cost), Infinity);
function oracle(job, reachable) {
  let fare = Infinity, home = Infinity, rides = Infinity, margin = -1;
  function visit(city, open, mask, picked, tickets, spent) {
    if (picked.length === job.count) {
      if ((mask & job.parts) !== job.parts || (job.must && !picked.some(i => stages[i].venue === job.must))) return;
      const back = scan(city, job.home, open, job.end, job.delay);
      const cost = spent + cheapest(back);
      if (cost > job.budget) return;
      picked.forEach(i => reachable.add(i));
      fare = Math.min(fare, cost);
      for (const link of back) if (spent + link.cost <= job.budget) home = Math.min(home, link.end);
      const lists = [...tickets, back];
      // Minimum cost at each possible ride count, with no use of the
      // production venue mask or pruning logic.
      let costs = [0];
      for (const offers of lists) {
        const next = [];
        costs.forEach((value, k) => {
          for (const option of offers) {
            const n = k + option.rides;
            next[n] = Math.min(next[n] ?? Infinity, value + option.cost);
          }
        });
        costs = next;
      }
      rides = Math.min(rides, costs.findIndex(x => x <= job.budget));
      let lo = job.delay, hi = 1440;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        const price = lists.reduce((sum, list) => sum + cheapest(list.filter(o => o.margin >= mid)), 0);
        if (price <= job.budget) lo = mid;
        else hi = mid;
      }
      margin = Math.max(margin, lo);
      return;
    }
    for (const [id, target] of stages.entries()) {
      if (target.start < open + entry || target.end + exit > job.end ||
        picked.some(i => stages[i].venue === target.venue)) continue;
      const list = scan(city, target.venue, open, target.start - entry, job.delay);
      const cost = spent + cheapest(list);
      if (cost > job.budget) continue;
      visit(target.venue, target.end + exit, mask | target.mask, [...picked, id], [...tickets, list], cost);
    }
  }
  visit(job.home, job.start, 0, [], [], 0);
  return { cost: fare, home, rides, margin };
}

test('all festival challenges agree with independent service enumeration and all stamps are reachable', () => {
  assert.deepEqual(new Set(cities), new Set(Object.keys(terminals)));
  assert.equal(stages.length, 36);
  const reached = new Set();
  for (const [i, job] of fanJobs.entries()) {
    const result = oracle(job, reached);
    const desk = fanDesk(map, i);
    assert.ok(desk.plans().length, job.title[1]);
    for (const key of criteria) {
      desk.prefer(key);
      const winner = desk.plans()[0];
      assert.equal(key === 'home' ? winner.at : winner[key], result[key], job.title[1] + '/' + key);
      assert.deepEqual(traceFan(map, job, fanSteps(winner)), winner);
      assert.ok(winner.done);
      assert.equal(winner.city, job.home);
      assert.equal(winner.count, job.count);
      assert.ok(winner.margin >= job.delay);
    }
  }
  assert.equal(reached.size, stages.length);
});

test('recommended completions preserve manual tickets, even on the four-show contract', () => {
  const desk = fanDesk(map, 17);
  const optimum = desk.plans()[0];
  const steps = fanSteps(optimum);
  for (const [n, [id, ids]] of steps.entries()) {
    assert.ok(desk.add(id, ids));
    assert.deepEqual(fanSteps(desk.current), steps.slice(0, n + 1));
    assert.ok(desk.plans().every(p => compareFan(p, optimum) === 0));
    assert.ok(desk.plans().every(p => JSON.stringify(fanSteps(p).slice(0, n + 1)) === JSON.stringify(steps.slice(0, n + 1))));
  }
  assert.equal(desk.add(null, []), false);
  assert.ok(desk.truncate(2));
  assert.equal(desk.current.count, 2);
  assert.ok(desk.undo());
  assert.ok(desk.current.done);
  assert.ok(desk.redo());
  assert.ok(desk.truncate(0));
  assert.equal(desk.canRedo, false);
  assert.equal(desk.truncate(-1), false);
});

test('missing instruments, wrong terminals, over-budget fares and repeat venues cannot pass', () => {
  const job = fanJobs[0];
  const steps = fanSteps(findTours(map, job)[0]);
  const desk = fanDesk(map, 0);
  assert.equal(desk.choices(null).error, 'more');
  assert.ok(desk.add(12, []));
  assert.equal(desk.choices(13).error, 'seen');
  assert.equal(desk.add(13, []), false);
  assert.equal(desk.add('12', []), false);
  assert.equal(traceFan(map, { ...job, budget: 0 }, steps), null);
  assert.equal(traceFan(map, { ...job, must: 'central' }, steps), null);
  assert.equal(traceFan(map, { ...job, parts: 63 }, steps), null);
  assert.equal(traceFan(map, { ...job, delay: 1440 }, steps), null);
  assert.equal(traceFan(map, job, [[12, ['missing']]]), null);
  assert.equal(traceFan(map, job, [steps[0], steps[2], steps[1]]), null);
  assert.equal(traceFan(map, job, [...steps, [null, []]]), null);
});

test('the ticket works exactly at the door, exit, budget and home deadlines', () => {
  const original = fanJobs[0];
  const plan = findTours(map, original)[0];
  const route = fanSteps(plan);
  const job = { ...original, start: stages[12].start - entry, end: plan.at, budget: plan.cost, delay: 0 };
  assert.ok(traceFan(map, job, route).done);
  assert.equal(traceFan(map, { ...job, start: job.start + 1 }, route), null);
  assert.equal(traceFan(map, { ...job, end: job.end - 1 }, route), null);
  assert.equal(traceFan(map, { ...job, budget: job.budget - 1 }, route), null);
});

test('festival codes restore a partial show list without trusting totals or accepting duplicate claps', () => {
  const desk = fanDesk(map, 0);
  assert.equal(fanTrip(db, desk.current, 0), null);
  const trip = fanTrip(db, desk.plans()[0], 0);
  assert.equal(trip.record([2000, 2000]), false);
  assert.ok(trip.record([2000, 6000]));
  assert.equal(trip.points, 4);
  const next = readFan(db, map, trip.code);
  assert.equal(next.mask, stages[12].mask);
  assert.equal(next.complete, false);
  assert.ok(next.record([]));
  assert.equal(next.complete, true);
  assert.equal(next.record([]), false);
  assert.equal(trip.shows.length, 1);
  assert.equal(readFan(db, map, next.code).code, next.code);
  for (const change of [
    d => d[0] = 'unknown', d => d[1] = 'old', d => d[2] = -1, d => d[3].pop(),
    d => d[3][1][1] = [], d => d[4][0].push(6000), d => d[4].push([], []), d => d.push(999),
  ]) {
    const data = JSON.parse(trip.code.slice(4));
    change(data);
    assert.equal(readFan(db, map, 'FAN1' + JSON.stringify(data)), null);
  }
  for (const bad of [null, 'FAN1[', 'FAN1' + ' '.repeat(6000), trip.code.replace('FAN1', 'FAN2')]) {
    assert.equal(readFan(db, map, bad), null);
  }
});
