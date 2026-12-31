// Run with node tests/bus-hold.mjs. Use synthetic services and isolated storage.
import assert from 'node:assert/strict';
import {
  HOLD_OPTIONS, STORE_KEY, allPlans, choicesFor, comparePlans, compareWithBaseline,
  createBook, evaluate, formatTime, frontier, readBook, validateScenarios,
} from '../public/journey/bus-hold/core.js';
import { SCENARIOS } from '../public/journey/bus-hold/scenarios.js';

assert.deepEqual(HOLD_OPTIONS, [0, 15, 30]);
assert.equal(SCENARIOS.length, 12);
assert.ok(validateScenarios());
const [route, next] = SCENARIOS;
const before = JSON.stringify(SCENARIOS);
const axes = ['latePeople', 'missedConnection', 'missedBoard', 'passengerSeconds', 'terminalDelay', 'worstLate'];
const totalHold = plan => plan.holds.reduce((a, b) => a + b, 0);
const covers = (a, b) => axes.every(key => a.metrics[key] <= b.metrics[key]);

for (const s of SCENARIOS) {
  assert.match(s.context, /가상/);
  assert.match(s.contextEn, /fictional/i);
  assert.ok(s.groups.length >= 6);
  for (const [ko, en] of [
    [s.title, s.titleEn], [s.context, s.contextEn],
    ...s.stops.map(stop => [stop.name, stop.nameEn]),
    ...s.groups.map(g => [g.label, g.labelEn]),
  ]) {
    assert.match(ko, /[가-힣]/);
    assert.match(en, /[A-Za-z]/);
    assert.doesNotMatch(en, /[가-힣]/);
  }

  const base = evaluate(s);
  const first = choicesFor(s, []);
  assert.deepEqual(first.map(p => p.hold), HOLD_OPTIONS);
  // Each route should have a genuine dilemma before the first decision.
  assert.ok(first[1].result.metrics.missedBoard < base.metrics.missedBoard, s.id);
  assert.ok(first[2].result.metrics.missedBoard < first[1].result.metrics.missedBoard, s.id);
  assert.ok(first[2].result.metrics.missedConnection > base.metrics.missedConnection, s.id);
  for (let i = 0; i < 3; i++) {
    const options = choicesFor(s, Array(i).fill(0));
    assert.ok(options[2].result.stops[i].boarded > options[0].result.stops[i].boarded, s.id);
  }

  const plans = allPlans(s);
  assert.equal(plans.length, 27);
  assert.equal(new Set(plans.map(p => p.holds.join(','))).size, 27);
  for (const plan of plans) {
    const { holds, stops, groups, metrics } = plan;
    const comparison = compareWithBaseline(s, holds);
    assert.deepEqual(comparison.baseline, base);
    assert.deepEqual(comparison.actual, plan);
    for (const k of axes) assert.equal(comparison.delta[k], metrics[k] - base.metrics[k]);

    let onboard = s.groups.filter(g => g.from === -1).reduce((n, g) => n + g.count, 0);
    for (const [i, stop] of stops.entries()) {
      onboard += stop.boarded - stop.alighted;
      assert.equal(stop.onboard, onboard);
      assert.ok(onboard >= 0);
      assert.ok(stop.arrival >= s.stops[i].at);
      assert.equal(stop.departure - stop.arrival, holds[i] ?? 0);
      assert.equal(stop.departure - s.stops[i].at, stop.delay);
    }
    assert.equal(onboard, 0);
    assert.equal(metrics.terminalDelay, stops[3].delay);
    let elapsed = 0;
    for (const [i, g] of s.groups.entries()) {
      const r = groups[i];
      assert.equal(r.id, g.id);
      assert.equal(r.boarded, g.from < 0 || g.ready <= stops[g.from].departure);
      assert.equal(r.transferReady, r.busArrival + g.walk);
      assert.equal(r.arrival, r.transferReady + r.connectionWait + g.ride);
      assert.equal(r.late, g.deadline !== null && r.arrival > g.deadline);
      assert.ok(r.firstBusWait >= 0 && r.connectionWait >= 0);
      if (g.connection !== null) {
        assert.equal((r.onwardDeparture - g.connection) % g.headway, 0);
        assert.equal(r.missedConnection, r.transferReady > g.connection);
        if (r.missedConnection) assert.ok(r.connectionWait < g.headway);
      }
      assert.deepEqual(comparison.groups[i], { id: g.id, delta: r.arrival - base.groups[i].arrival });
      elapsed += g.count * (r.arrival - (g.from < 0 ? 0 : g.ready));
    }
    assert.equal(metrics.passengerSeconds, elapsed);
  }

  // Test both directions of Pareto coverage without recreating the sort.
  const best = frontier(s);
  assert.ok(best.length > 0);
  assert.deepEqual(best, frontier(s));
  assert.ok(plans.every(plan => best.some(other => covers(other, plan))));
  for (const [i, p] of best.entries()) {
    if (i) assert.ok(comparePlans(best[i - 1], p) <= 0);
    assert.ok(!best.some(q => p !== q && covers(q, p)));
    const ties = plans.filter(q => covers(q, p));
    assert.ok(ties.length);
    for (const q of ties) assert.deepEqual(q.metrics, p.metrics);
    const least = Math.min(...ties.map(totalHold));
    assert.deepEqual(p.holds, ties.find(q => totalHold(q) === least).holds);
  }
}
assert.equal(JSON.stringify(SCENARIOS), before);

// One late vehicle does not move the published departures of its successors.
const fixture = {
  id: 'fixture', startMinute: 1439,
  stops: [0, 100, 200, 300].map((at, i) => ({ at, recover: [0, 5, 20, 30][i] })),
  groups: [],
};
function passenger(override, holds = [15, 0, 0]) {
  const g = { id: 'one', count: 3, from: 0, to: 1, ready: 15, walk: 10, deadline: 120,
    connection: null, headway: 0, ride: 0, busHeadway: 60, ...override };
  return evaluate({ ...fixture, groups: [g] }, holds);
}
const exact = passenger({});
assert.deepEqual(exact.stops.map(s => s.arrival), [0, 110, 200, 300]);
assert.equal(exact.groups[0].firstBusWait, 0);
assert.equal(exact.metrics.latePeople, 0);
assert.equal(exact.metrics.passengerSeconds, 315);
const missed = passenger({ ready: 16 }, [15, 30, 30]);
assert.equal(missed.groups[0].firstBusWait, 44);
assert.equal(missed.groups[0].busArrival, 160);
assert.equal(missed.metrics.missedBoard, 3);
assert.equal(missed.metrics.latePeople, 3);
assert.equal(missed.metrics.worstLate, 50);
assert.equal(passenger({ ready: 180 }).groups[0].firstBusWait, 0);
assert.equal(passenger({ ready: 181 }).groups[0].firstBusWait, 59);
assert.equal(passenger({ ready: 31, busHeadway: 10 }, [30]).groups[0].firstBusWait, 9);
const downstream = passenger({ from: 1, to: 2, ready: 126 }, [15, 15, 30]);
assert.equal(downstream.groups[0].firstBusWait, 34);
assert.equal(downstream.groups[0].busArrival, 260);

const change = { connection: 120, headway: 20, ride: 45, deadline: 165 };
assert.equal(passenger(change).groups[0].arrival, 165);
assert.equal(passenger(change).metrics.missedConnection, 0);
const justLate = passenger({ ...change, walk: 11 });
assert.equal(justLate.metrics.missedConnection, 3);
assert.equal(justLate.groups[0].connectionWait, 19);
assert.equal(justLate.groups[0].lateBy, 20);
assert.equal(passenger({ ...change, walk: 71 }).groups[0].onwardDeparture, 200);
assert.equal(formatTime(fixture, 60), '00:00:00');
assert.equal(formatTime(fixture, -1), '23:58:59');
assert.equal(formatTime(fixture, NaN), '');
for (const bad of [[1], ['15'], [null], Array(2), [30, 15, 0, 15], null]) {
  assert.throws(() => evaluate(route, bad), RangeError);
  assert.deepEqual(choicesFor(route, bad), []);
}
assert.deepEqual(choicesFor(route, [0, 15, 30]), []);
for (const bad of [{ count: 0 }, { to: 0 }, { from: -1 }, { busHeadway: 0 }, { connection: 30 }]) {
  assert.throws(() => passenger(bad), RangeError);
}

// Model two tabs sharing a key. Also catch writes to unrelated game storage.
function memory(raw = null) {
  return {
    raw, writes: 0,
    getItem(key) { assert.equal(key, STORE_KEY); return this.raw; },
    setItem(key, value) { assert.equal(key, STORE_KEY); this.raw = value; this.writes++; },
  };
}
const storage = memory();
const book = createBook(storage);
const id = route.id;
assert.equal(book.status, 'saved');
assert.equal(book.choose(15), false);
assert.equal(book.begin('unknown'), false);
assert.equal(book.restart('__proto__'), false);
assert.equal(storage.writes, 0);
assert.ok(book.begin(id));
assert.equal(book.undo(), false);
assert.equal(book.choose(14), false);
assert.ok(book.choose(15));
assert.ok(book.begin(id));
const resumed = createBook(storage);
assert.deepEqual(resumed.snapshot().current, { id, holds: [15] });
assert.ok(resumed.undo());
const ordered = allPlans(route).sort(comparePlans);
const best = ordered[0].holds, worst = ordered.at(-1).holds;
const play = (session, choices) => choices.forEach(h => assert.ok(session.choose(h)));
play(resumed, worst);
assert.equal(resumed.choose(30), false);
assert.equal(resumed.undo(), false);
assert.equal(resumed.snapshot().records[id].attempts, 1);
for (const choices of [best, worst]) {
  assert.ok(resumed.restart(id));
  play(resumed, choices);
}
const external = resumed.snapshot();
external.records[id].last.fill(-1);
external.current.holds.pop();
assert.deepEqual(resumed.snapshot().records[id], { best, last: worst, attempts: 3 });
assert.deepEqual(resumed.snapshot(), readBook(storage.raw));
assert.ok(resumed.begin(next.id));
assert.ok(resumed.begin(id));
assert.deepEqual(resumed.snapshot().current, { id, holds: worst });
assert.equal(resumed.snapshot().records[id].attempts, 3);

// A stale handle can still play in memory without clobbering the newer book.
const fresh = storage.raw;
assert.ok(book.choose(0));
assert.equal(book.status, 'changed');
assert.ok(book.restart(next.id));
play(book, best);
assert.equal(storage.raw, fresh);
assert.deepEqual(createBook(storage).snapshot(), resumed.snapshot());
const capped = resumed.snapshot();
capped.records[id].attempts = 9999;
const full = createBook(memory(JSON.stringify(capped)));
full.restart(id);
play(full, best);
assert.equal(full.snapshot().records[id].attempts, 9999);

const invalid = ['{', 'null', '{}', '[]'];
for (const edit of [
  b => { b.v++; },
  b => { b.future = true; },
  b => { b.current.holds = [NaN]; },
  b => { b.current.id = 'constructor'; },
  b => { b.current.holds = best; },
  b => { b.records[id].attempts = 10000; },
  b => { b.records[id].best = [0]; },
  b => { b.records[id].last = [60, 0, 0]; },
  b => { b.records[id].future = []; },
  b => { b.records[id].best = worst; b.records[id].last = best; b.current.holds = best; },
  b => { b.records = { ['__proto__']: b.records[id] }; },
]) {
  const copy = resumed.snapshot();
  edit(copy);
  invalid.push(JSON.stringify(copy));
}
for (const raw of invalid) {
  assert.equal(readBook(raw), null);
  const backing = memory(raw), session = createBook(backing);
  assert.equal(session.status, 'incompatible');
  session.restart(id);
  play(session, best);
  assert.equal(backing.writes, 0);
  assert.equal(backing.raw, raw);
}
for (const backing of [
  null,
  { getItem() { throw Error('storage disabled'); } },
  { getItem() { return null; }, setItem() { throw Error('quota exceeded'); } },
]) {
  const session = createBook(backing);
  session.begin(id);
  play(session, best);
  assert.equal(session.status, 'temporary');
  assert.equal(session.snapshot().records[id].attempts, 1);
}

console.log('[PASS] Bus hold: 12 routes, 324 plans, boarding and transfer boundaries, frontiers, replay and safe storage');
