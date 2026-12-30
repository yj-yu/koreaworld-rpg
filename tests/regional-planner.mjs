// node tests/regional-planner.mjs
import assert from 'node:assert/strict';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

function platforms(count) {
  return Array.from({ length: count }, (_, id) => ({
    id, name: String(id), lat: 35, lon: 127 + id * 0.01
  }));
}
function route(stops, departures, offsets) {
  return { stops, departures, offsets };
}
function build(routes, stops = platforms(8)) {
  return createPlanner({ stops, routes });
}

{
  // The first boardable call is across the road. The same run returns
  // to the confirmed exit before continuing to the destination.
  const stops = platforms(5);
  stops[2].lon = stops[1].lon + 0.001;
  const resume = (sequence, offsets, now = 600, departure = 605, bays = stops) =>
    build([route(sequence, [departure], offsets)], bays)
      .plan(1, 3, now, { transferArrival: 600, maxTransfers: 0 });

  const trip = resume([2, 1, 3], [0, 3, 10]);
  assert.deepEqual(trip.legs.map(l => [l.type, l.from, l.start, l.depart, l.arrive]),
    [['bus', 1, 1, 608, 615]]);
  assert.equal(trip.estimated, false);
  assert.equal(resume([1, 2, 1, 3], [0, 5, 8, 12], 604, 600).legs[0].start, 2);
  assert.equal(resume([2, 3, 1], [0, 5, 8]).legs[0].type, 'walk');
  const exitOnly = stops.map(s => ({ ...s }));
  exitOnly[1].name = 'A (하차전용)';
  assert.equal(resume([2, 1, 3], [0, 3, 10], 600, 605, exitOnly).legs[0].type, 'walk');
}

{
  const planner = build([
    route([0, 1], [600], [0, 5]),
    route([2, 1, 3, 2], [604], [0, 4, 7, 11]),
    route([4, 1, 5], [604], [0, 4, 7])
  ]);
  const one = { maxTransfers: 1 };
  assert.equal(planner.plan(0, 2, 600, one).arrive, 615, 'return to the target after boarding');
  assert.equal(planner.plan(0, 2, 601, one).status, 'ended');
  assert.equal(planner.plan(0, 4, 600, one).status, 'unreachable', 'target only before boarding');
  assert.equal(planner.plan(0, 2, 600, { maxTransfers: 0 }).status, 'unreachable');
  assert.equal(planner.plan(1, 2, 608, { maxTransfers: 0, transferArrival: 605 }).arrive, 615);
}

{
  // The first and last runs are published, the middle one is interpolated.
  // Test a downstream stop so boarding time differs from the run's origin.
  const planner = build([
    { ...route([0, 1, 2], [600, 630, 660], [0, 3, 5]),
      departuresEstimated: true, publishedOrigins: [600, 660] },
    route([2, 3], [640], [0, 5]),
    route([2, 4], [667], [0, 5])
  ]);
  const trip = planner.plan(1, 3, 603);
  assert.equal(trip.legs[0].depart, 603, 'keep the published feeder despite a longer wait');
  assert.equal(trip.estimated, false);
  assert.equal(trip.arrive, 645);
  const missed = planner.plan(1, 3, 604);
  assert.equal(missed.legs[0].depart, 633, 'still offer an estimate if the published run was missed');
  assert.equal(missed.estimated, true);
  assert.equal(planner.plan(1, 4, 603).legs[0].depart, 663, 'delay to a later published run');
}

{
  const timetable = [620, 600, 620];
  const planner = build([
    route([0, 1, 2, 0, 3], timetable, [0, 3, 6, 9, 13]),
    route([3, 2, 1, 0], [610], [0, 4, 8, 12])
  ]);
  // Every visit has its own position. The terminal is never a boarding.
  assert.deepEqual(planner.board(0, 601).map(e => [e.route, e.index, e.depart, e.last]), [
    [0, 3, 609, 629], [0, 0, 620, 620]
  ]);
  assert.deepEqual(timetable, [620, 600, 620], 'planner does not reorder source data');
  assert.deepEqual([...planner.offsets(0)], [0, 3, 6, 9, 13]);
  const earlier = planner.plan(0, 3, 601);
  assert.deepEqual(earlier, {
    status: 'ok', arrive: 613, estimated: false,
    legs: [{ type: 'bus', from: 0, to: 3, route: 0, start: 3, end: 4,
      depart: 609, arrive: 613, estimated: false }]
  });
  assert.equal(planner.plan(0, 2, 601).arrive, 626);
  assert.equal(planner.plan(3, 1, 610).arrive, 618);
  assert.equal(planner.plan(3, 1, 610.1).status, 'ended');
  assert.equal(planner.plan(2, 4, 800).status, 'unreachable');
  assert.equal(planner.plan(4, 4, 18).arrive, 18);
  assert.deepEqual(planner.plan(4, 4, 18).legs, []);
}

{
  const planner = build([
    route([0, 1, 2], [600], [0, 8, 42]),
    route([1, 2], [610, 620], [0, 8]),
    route([1, 2], [609], [0, 2]),
    route([2, 3], [620], [0, 12])
  ]);
  // A later departure wins. A minute to change vehicles isn't enough.
  assert.deepEqual(planner.plan(0, 2, 598).legs.map(s => s.route), [0, 1]);
  assert.equal(planner.plan(0, 2, 598, { maxTransfers: 0 }).arrive, 642);
  assert.equal(planner.plan(0, 3, 598, { maxTransfers: 1 }).status, 'ended');
  assert.equal(planner.plan(0, 3, 598).arrive, 632);
  assert.equal(planner.plan(0, 3, 601).status, 'ended');
  assert.equal(planner.plan(3, 0, 601).status, 'unreachable');
}

{
  const stops = platforms(8);
  stops[1] = { id: 'a', name: 'Station', lat: 35.9999, lon: 126.9999 };
  stops[2] = { id: 'b', name: 'Station', lat: 36.0001, lon: 127.0001 };
  stops[3] = { id: 'c', name: 'Station', lat: 36.0016, lon: 127.0001 };
  const planner = build([
    route([4, 1], [400], [0, 5]),
    route([2, 5], [407, 408], [0, 7]),
    route([3, 6], [420], [0, 7])
  ], stops);
  assert.deepEqual(planner.board(1, 400), []);
  const result = planner.plan(4, 5, 400);
  assert.equal(result.estimated, true);
  assert.equal(result.arrive, 415);
  assert.deepEqual(result.legs.map(s => s.type), ['bus', 'walk', 'bus']);
  const link = result.legs[1];
  assert.equal(link.from, 1);
  assert.equal(link.to, 2);
  assert.ok(link.meters >= 27 && link.meters <= 30);
  assert.equal(planner.plan(4, 6, 400).status, 'unreachable', 'no chained walks');
  assert.equal(planner.plan(1, 5, 400).status, 'unreachable', 'no silent boarding across road');
  assert.equal(planner.plan(4, 2, 400).status, 'unreachable', 'no silent change of destination');
}

{
  const planner = build([
    route([0, 1, 2], [1435], [0, 10, 25]),
    route([1, 3], [1450], [0, 12])
  ]);
  assert.equal(planner.plan(0, 3, 1435).arrive, 1462);
  assert.equal(planner.plan(0, 3, 1436).status, 'ended');
  assert.equal(planner.board(1, 3)[0].depart, 5);
  assert.equal(planner.plan(1, 2, 3).arrive, 20);
  assert.equal(planner.plan(1, 3, 6).arrive, 22);
  assert.equal(planner.plan(1, 2, 1445).arrive, 1460);
  assert.equal(planner.board(1, 1451).every(e => e.ended && e.depart === null), true);
}

{
  const planner = build([
    { stops: [0, 1, 2], kind: 'rural' },
    { stops: [0, 3], kind: 'branch' },
    { stops: [0, 4], kind: 'bus' },
    route([0, 5, 6], [400]),
    route([0, 7], [], [0, 9])
  ]);
  assert.deepEqual(planner.board(0, 361).map(e => [e.route, e.depart, e.estimated]), [
    [2, 375, true], [1, 390, true], [3, 400, false], [0, 420, true], [4, null, false]
  ]);
  assert.equal(planner.board(5, 361)[0].estimated, true);
  assert.equal(planner.board(0, 361)[2].travelEstimated, true);
  assert.equal(planner.plan(0, 6, 361).estimated, true);
  assert.equal(planner.plan(0, 7, 361).status, 'ended');
  assert.equal(planner.plan(0, 2, 1201).status, 'ended');
  assert.equal(planner.board(0, 1380).every(e => e.ended), true);
  assert.equal(planner.plan(0, 2, 100).legs[0].depart, 360);
  assert.equal(planner.plan(0, 3, -1).status, 'invalid');
  assert.equal(planner.plan(-1, 2, 10).status, 'invalid');
  assert.equal(planner.plan(0, 8, 10).status, 'invalid');
  assert.equal(planner.plan(0, 2, 10, { maxTransfers: Infinity }).status, 'invalid');
  assert.deepEqual(planner.board(0, NaN), []);
  assert.deepEqual(planner.board(1.1, 100), []);
  assert.throws(() => build([route([0, 1], ['600'])]), RangeError);
  assert.throws(() => build([route([0, 1], [600], [0])]), RangeError);
  assert.throws(() => build([route([0, 1, 2], [600], [0, 10, 9])]), RangeError);
  assert.throws(() => build([route([0, 8], [600])]), RangeError);
}
console.log('[PASS] regional boards, timed routing, interchanges, midnight and service provenance');

// An independent, deliberately slow exhaustive search checks the optimised
// route sweep against all boardings, including loops and empty timetables.
{
  let seed = 87463;
  const random = n => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed % n;
  };
  const stops = platforms(9); // Too far apart for the walking model.
  for (let network = 0; network < 30; network++) {
    const routes = Array.from({ length: 15 }, () => {
      const sequence = Array.from({ length: 2 + random(7) }, () => random(stops.length));
      const starts = Array.from({ length: random(6) }, () => 380 + random(150));
      return route(sequence, starts, sequence.map((_, i) => 4 * i));
    });
    const planner = build(routes, stops);
    for (let from = 0; from < stops.length; from++) {
      const now = 390 + random(60);
      let previous = stops.map((_, i) => i === from ? now : Infinity);
      for (let round = 0; round < 3; round++) {
        const best = previous.slice();
        for (const r of routes) {
          for (const departure of r.departures) {
            for (let i = 0; i < r.stops.length; i++) {
              if (previous[r.stops[i]] + (round ? 2 : 0) > departure + r.offsets[i]) continue;
              for (let j = i + 1; j < r.stops.length; j++) {
                const to = r.stops[j];
                best[to] = Math.min(best[to], departure + r.offsets[j]);
              }
            }
          }
        }
        previous = best;
      }
      for (let to = 0; to < stops.length; to++) {
        const plan = planner.plan(from, to, now);
        assert.equal(plan.arrive ?? Infinity, previous[to], JSON.stringify({ network, from, to, now }));
      }
    }
  }
}
console.log('[PASS] regional planner matches exhaustive boarding search');
