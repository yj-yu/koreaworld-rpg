import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { transfer } from '../public/god/introductions/dispatch-route.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { assess } from '../public/god/introductions/tour-coach.js';
import { circuitNetwork, routePlanner, stops } from '../public/god/introductions/tour-circuit.js';
import { series, seriesDesk, concertRun, compareSeries, readSeries } from '../public/god/introductions/tour-series.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const net = circuitNetwork(db);
const first = () => routePlanner(net, series[0]).solve().cheapest;

function validate(job, plan) {
  const order = stops(plan);
  assert.equal(order.length, job.slots);
  assert.equal(new Set(order).size, job.slots);
  assert.ok(job.required.every(i => order.includes(i)));
  assert.ok(order.every(i => job.allowed.includes(i)));
  assert.equal(plan.rows.length, job.slots + 1);
  let at = job.base, fare = 0, minutes = 0, musicians = 0;
  for (const [day, { link, index, team }] of plan.rows.entries()) {
    assert.equal(link.from, at);
    assert.equal(!!team, day < job.slots);
    const dest = team ? dates[index].venue : job.base;
    const deadline = team ? dates[index].curtain - 60 : 1080;
    if (team) {
      const group = assess(db, dates[index], team.ids);
      assert.ok(group.complete);
      assert.ok(group.margin >= job.cushion);
      musicians += group.cost;
    }
    if (at === dest) {
      assert.equal(link.ids.length, 0);
      continue;
    }
    let ready = 360;
    assert.ok(link.ids.length === 1 || link.ids.length === 2);
    for (const id of link.ids) {
      const coach = db.byId.get(id);
      assert.equal(coach.from, at);
      assert.ok(coach.depart >= ready);
      ready = coach.arrive + transfer + job.cushion;
      fare += coach.fare;
      at = coach.to;
    }
    const arrival = db.byId.get(link.ids.at(-1)).arrive;
    assert.ok(arrival + job.cushion <= deadline);
    minutes += arrival - db.byId.get(link.ids[0]).depart;
    assert.equal(at, dest);
  }
  assert.equal(at, job.base);
  assert.equal(fare, plan.fares);
  assert.equal(musicians + fare, plan.cost);
  assert.equal(minutes, plan.minutes);
  assert.ok(plan.cost <= job.budget && minutes <= job.limit);
}

test('each recording contract has feasible schedules, including all twelve venues and the return trip', () => {
  for (const [index, job] of series.entries()) {
    const routes = routePlanner(net, job).solve();
    assert.ok(routes.feasible.length);
    for (const [i, plan] of routes.feasible.entries()) {
      validate(job, plan);
      const run = concertRun(db, index, plan);
      assert.equal(readSeries(db, net, run.code).code, run.code);
      if (i) {
        assert.ok(plan.cost > routes.feasible[i - 1].cost);
        assert.ok(plan.minutes < routes.feasible[i - 1].minutes);
      }
    }
  }
});

test('the search matches exhaustive route and transfer enumeration on a short contract', () => {
  const job = series[1];
  const all = [];
  function enumerate(order, from, cost, time) {
    if (order.length === job.slots) {
      if (!job.required.every(i => order.includes(i))) return;
      for (const trip of net.connection(from, job.base, 1080, job.cushion)) {
        all.push([cost + trip.cost, time + trip.minutes]);
      }
      return;
    }
    for (const i of job.allowed) {
      if (order.includes(i)) continue;
      const team = net.ensemble(i, job.cushion);
      if (!team) continue;
      for (const trip of net.connection(from, dates[i].venue, dates[i].curtain - 60, job.cushion)) {
        enumerate([...order, i], trip.to, cost + team.cost + trip.cost, time + trip.minutes);
      }
    }
  }
  enumerate([], job.base, 0, 0);
  const best = [];
  for (const pair of all.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    if (!best.length || pair[1] < best.at(-1)[1]) best.push(pair);
  }
  assert.deepEqual(routePlanner(net, job).solve().frontier.map(p => [p.cost, p.minutes]), best);
});

test('a cheaper alternative cannot bypass the time limit and a faster one cannot bypass the budget', () => {
  const job = series[1];
  const { frontier } = routePlanner(net, job).solve();
  const budget = frontier[0].cost;
  const limit = frontier[0].minutes;
  assert.equal(routePlanner(net, { ...job, budget, limit }).solve().feasible.length, 1);
  assert.equal(routePlanner(net, { ...job, budget, limit: limit - 1 }).solve().feasible.length, 0);
  assert.equal(routePlanner(net, { ...job, budget: budget - 1, limit }).solve().feasible.length, 0);
});

test('the editor allows repairs, preserves prefixes, and distinguishes missing mandatory bookings', async () => {
  const desk = seriesDesk(net, 0);
  assert.equal(desk.add(0), true);
  assert.equal(desk.add(0), false);
  assert.equal(desk.add(11), false);
  desk.add(5);
  assert.equal(desk.inspect().error, 'required');
  assert.equal(desk.add(2), false);
  assert.equal(desk.move(1, 1), false);
  assert.ok(desk.move(1, -1));
  assert.deepEqual(desk.order, [5, 0]);
  desk.undo();
  desk.undo();
  desk.redo();
  assert.deepEqual(desk.order, [0, 5]);
  desk.drop(1);
  assert.equal(desk.canRedo, false);
  const result = await desk.suggest(false, () => true, () => {});
  assert.deepEqual(stops(result.cheapest), [0, 2]);
  assert.deepEqual(desk.order, [0]);
  assert.ok(desk.set(stops(result.cheapest)));
  assert.ok(desk.inspect().cheapest);
  assert.equal(desk.set([2, 2]), false);
});

test('a cancelled search leaves the route untouched and can restart', async () => {
  const desk = seriesDesk(net, 8);
  desk.add(2);
  let active = true;
  assert.equal(await desk.suggest(true, () => active, () => { active = false; }), null);
  assert.deepEqual(desk.order, [2]);
  const small = seriesDesk(net, 0);
  assert.ok((await small.suggest(true, () => true, () => {})).cheapest);
});

test('a partial recording resumes at the next show and recomputes the album score', () => {
  const run = concertRun(db, 0, first());
  const other = concertRun(db, 0, first());
  assert.equal(run.record([2000, 2000]), false);
  assert.equal(run.shows.length, 0);
  assert.ok(run.record([2000, 6000]));
  const restored = readSeries(db, net, run.code);
  assert.equal(restored.day.index, run.day.index);
  assert.equal(compareSeries(run, other), null);
  assert.ok(restored.record([]));
  assert.ok(restored.complete);
  assert.equal(restored.record([]), false);
  assert.ok(other.record([]) && other.record([]));
  assert.ok(compareSeries(restored, other) < 0);
  assert.equal(compareSeries(restored, readSeries(db, net, restored.code)), 0);
  assert.equal(run.complete, false);
});

test('a recording cannot skip a venue, forge cheaper tickets, replay a tap or change the timetable', () => {
  const run = concertRun(db, 0, first());
  run.record([2000]);
  for (const change of [
    x => x[1] = 'another', x => x[2] = -1, x => x[3].pop(), x => x[3][0] = x[3][1],
    x => x[3][1] = 11, x => x[4]--, x => x[5]++, x => x[6][0].push(2000),
    x => x[6].push([], []), x => x.push(0),
  ]) {
    const data = JSON.parse(run.code.slice(4));
    change(data);
    assert.equal(readSeries(db, net, 'SET1' + JSON.stringify(data)), null);
  }
  for (const bad of [null, '', 'SET1[', 'SET1' + ' '.repeat(12000), run.code.replace('SET1', 'SET2')]) {
    assert.equal(readSeries(db, net, bad), null);
  }
});
