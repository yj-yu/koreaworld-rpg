import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { transfer } from '../public/god/introductions/dispatch-route.js';
import { dates } from '../public/god/introductions/tour-dates.js';
import { assess } from '../public/god/introductions/tour-coach.js';
import { circuitNetwork, routePlanner, stops } from '../public/god/introductions/tour-circuit.js';
import { concertRun, series } from '../public/god/introductions/tour-series.js';
import { diversion, outages, readiness, replacementLinks, repairedRun, readRepair } from '../public/god/introductions/tour-diversion.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const network = circuitNetwork(db);
const start = index => concertRun(db, index, routePlanner(network, series[index]).solve().cheapest);

function verify(run, event, plan) {
  const job = series[run.index];
  const row = plan.rows[event.day];
  const before = run.plan.rows[event.day];
  const ids = row.link.ids;
  assert.ok(!ids.includes(event.coach.id));
  assert.deepEqual(ids.slice(0, event.leg), before.link.ids.slice(0, event.leg));
  if (ids[event.leg]) {
    const leg = db.byId.get(ids[event.leg]);
    assert.equal(leg.from, event.coach.from);
    assert.ok(leg.depart >= event.coach.depart + transfer);
  } else {
    assert.equal(row.link.to, event.coach.from);
    const due = row.team ? dates[row.index].curtain - 60 : 1080;
    assert.ok(event.coach.depart + transfer + job.cushion <= due);
  }
  assert.deepEqual(plan.rows.slice(0, event.day), run.plan.rows.slice(0, event.day));
  assert.equal(plan.rows.at(-1).link.to, job.base);
  let total = 0, minutes = 0;
  for (const { index, link, team } of plan.rows) {
    if (team) {
      const group = assess(db, dates[index], team.ids);
      assert.ok(group.complete && group.margin >= job.cushion);
      total += group.cost;
    }
    total += link.ids.reduce((n, id) => n + db.byId.get(id).fare, 0);
    if (link.ids.length) minutes += db.byId.get(link.ids.at(-1)).arrive - db.byId.get(link.ids[0]).depart;
  }
  assert.equal(total, plan.cost);
  assert.equal(minutes, plan.minutes);
  assert.ok(total <= job.budget && minutes <= job.limit);
  assert.ok(job.required.every(i => stops(plan).includes(i)));
}

test('audit every baggage loss on the cheapest short tours, including the last trip to base', () => {
  let count = 0, impossible = 0, reordered = 0, simple = 0;
  for (let i = 0; i < 8; i++) {
    const run = start(i);
    for (const event of outages(run)) {
      count++;
      const drill = diversion(db, network, run, event.day, event.leg);
      const same = drill.plan(drill.original).solve();
      const all = drill.plan(drill.locked).solve();
      if (same.cheapest) {
        simple++;
        assert.ok(all.cheapest.cost <= same.cheapest.cost);
        assert.deepEqual(stops(same.cheapest), drill.original);
      } else if (all.cheapest) reordered++;
      else impossible++;
      for (const plan of all.feasible) {
        verify(run, event, plan);
        const next = repairedRun(db, run, event, plan);
        assert.equal(readRepair(db, network, next.code)?.code, next.code);
        assert.deepEqual(outages(next), []);
      }
    }
  }
  assert.ok(count > 30 && simple && impossible && reordered);
});

test('a pinned transfer keeps the first leg and its fare, even on the final return', () => {
  const run = start(1);
  const drill = diversion(db, network, run, 3, 1);
  const choices = drill.offers(null);
  assert.ok(choices.length > 1);
  assert.equal(drill.plan(drill.locked, choices.length), null);
  assert.equal(drill.plan(drill.locked, -1), null);
  assert.equal(drill.plan(drill.locked.slice(1), 0), null);
  let valid = 0;
  for (const [i, route] of choices.entries()) {
    const result = drill.plan(drill.locked, i).solve();
    if (!result.cheapest) continue;
    const plan = result.cheapest;
    verify(run, drill.incident, plan);
    assert.deepEqual(plan.rows[3].link.ids, route.ids);
    const fixed = repairedRun(db, run, drill.incident, plan, i);
    assert.deepEqual(readRepair(db, network, fixed.code).plan.rows[3].link.ids, route.ids);
    valid++;
  }
  assert.ok(valid);
});

test('a lost connection can require a change of show and cannot replace an already played date', () => {
  const run = start(3);
  const drill = diversion(db, network, run, 0, 1);
  assert.equal(drill.plan(drill.original).solve().cheapest, undefined);
  const plan = drill.plan([]).solve().cheapest;
  assert.ok(plan);
  assert.notEqual(plan.rows[0].index, run.plan.rows[0].index);
  assert.ok(run.record([2000]));
  assert.equal(diversion(db, network, run, 0, 1), null);
  assert.ok(outages(run).every(event => event.day >= 1));
  const later = diversion(db, network, run, 1, 0);
  assert.equal(later.plan([]), null);
  assert.equal(later.plan([0]), null);
  assert.equal(later.plan([...later.locked, later.locked[0]]), null);
});

test('first service after the notice must allow a new ticket and the arrival buffer', () => {
  const coach = { id: 'old', from: 'a', to: 'b', depart: 500 };
  const local = { outgoing: new Map([['a', [
    coach,
    { ...coach, id: 'early', depart: 511, arrive: 535, fare: 2 },
    { ...coach, id: 'ok', depart: 512, arrive: 540, fare: 4 },
    { ...coach, id: 'late', depart: 513, arrive: 541, fare: 3 },
  ]]]) };
  const issue = { leg: 0, coach };
  const broken = { from: 'a', legs: [coach] };
  assert.deepEqual(replacementLinks(local, broken, issue, 'b', 550, 10).map(l => l.ids), [['ok']]);
  assert.equal(replacementLinks(local, broken, issue, 'a', 521, 10).length, 0);
  assert.equal(replacementLinks(local, broken, issue, 'a', 522, 10)[0].cost, 0);
});

test('the original show, the selected coach, and the new performance replay independently', () => {
  const run = start(0);
  run.record([2000, 6000]);
  const baseline = run.code;
  const drill = diversion(db, network, run, 1, 0);
  const plan = drill.plan(drill.original, 0).solve().cheapest;
  const fixed = repairedRun(db, run, drill.incident, plan, 0);
  assert.equal(fixed.shows[0].code, run.shows[0].code);
  assert.ok(fixed.record([2000]));
  const again = readRepair(db, network, fixed.code);
  assert.ok(again.complete);
  assert.deepEqual(again.total, fixed.total);
  assert.equal(again.repair.pin, 0);
  assert.equal(run.code, baseline);
  assert.equal(run.complete, false);
  for (const edit of [
    d => d[0] = fixed.code, d => d[1] = 0, d => d[2] = 1, d => d[3] = 99999,
    d => d[4].reverse(), d => d[5]--, d => d[6]++, d => d[7].push([]),
    d => d[7][0].push(2000), d => d.push(0),
  ]) {
    const data = JSON.parse(fixed.code.slice(4));
    edit(data);
    assert.equal(readRepair(db, network, 'FIX1' + JSON.stringify(data)), null);
  }
  for (const bad of [null, baseline, 'FIX1[', 'FIX1' + ' '.repeat(18000)]) {
    assert.equal(readRepair(db, network, bad), null);
  }
});

test('readiness counts each loss once and quotes the largest single extra fare', async () => {
  const run = start(3);
  const before = run.code;
  const audit = await readiness(db, network, run, () => true, () => {});
  assert.equal(audit.results.length, outages(run).length);
  assert.deepEqual(audit.counts, { retained: 3, changed: 2, over: 0, stranded: 0 });
  assert.equal(audit.reserve, Math.max(0, ...audit.results.map(r => r.plan.cost - run.plan.cost)));
  assert.equal(run.code, before);
  const islands = await readiness(db, network, start(5), () => true, () => {});
  assert.equal(islands.counts.over + islands.counts.stranded, 2);
  for (const item of islands.results) {
    if (item.status === 'over') assert.ok(item.frontier.length);
    if (item.status === 'stranded') assert.equal(item.frontier.length, 0);
  }
});

test('leaving an audit discards partial answers without advancing the recording', async () => {
  const run = start(1);
  let live = true;
  const result = await readiness(db, network, run, () => live, n => { if (n === 1) live = false; });
  assert.equal(result, null);
  assert.equal(run.shows.length, 0);
});
