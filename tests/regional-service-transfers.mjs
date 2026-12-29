// Independent enumeration of service-day runs, including trips which
// originate before midnight, loose connections and estimates at a transfer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { createPlanner, CHANGE_MINUTES } from '../public/app-ext/regional-transit/planner.js';

const stops = [0, 1000, 1100, 2000, 3000, 3008, 4000, 5000].map(m =>
  ({ lat: 36 + m / 111195, lon: 128 }));
const line = (stops, departures, offsets, extra = {}) => ({ stops, departures, offsets, ...extra });

{
  // The earliest bus would leave the rider waiting over three hours at
  // the first interchange. The latest feeder still has to allow for a
  // 100 m walk plus two minutes to change. Propagate the slack backwards.
  const routes = [
    line([0, 1], [360, 550, 551], [0, 16]),
    line([2, 3], [440, 570, 571], [0, 18]),
    line([3, 4], [590], [0, 10])
  ];
  const planner = createPlanner({ stops, routes });
  const result = planner.plan(0, 4, 350);
  assert.equal(result.arrive, 600);
  assert.deepEqual(result.legs.map(l => [l.type, l.depart, l.arrive]), [
    ['bus', 550, 566], ['walk', 566, 568], ['bus', 570, 588], ['bus', 590, 600]
  ]);
  assert.equal(result.estimated, true);
  assert.equal(planner.plan(0, 4, 551).status, 'ended');
  assert.equal(planner.plan(0, 4, 350, { maxTransfers: 1 }).status, 'unreachable');
  assert.equal(planner.plan(0, 1, 350).arrive, 376, 'direct arrival is still earliest');
  assert.equal(planner.board(0, 350)[0].depart, 360, 'rescheduling never edits a board');
}

{
  const routes = [
    line([0, 1], [50], [0, 10], {
      departuresEstimated: true, previousDepartures: [1445], previousEstimated: false
    }),
    line([1, 3], [62], [0, 12])
  ];
  const planner = createPlanner({ stops, routes });
  const result = planner.plan(0, 3, 0);
  assert.equal(result.legs[0].depart, 50);
  assert.equal(result.estimated, true, 'recheck provenance after delaying a feeder');
  assert.equal(planner.plan(0, 1, 0).estimated, false);
}

{
  const routes = [
    line([0, 1], [1400], [0, 10], { nextDepartures: [7], nextEstimated: true }),
    line([1, 3], [], [0, 12], { nextDepartures: [19] })
  ];
  const planner = createPlanner({ stops, routes });
  const journey = planner.plan(0, 3, 1390);
  assert.equal(journey.legs[0].depart, 1447);
  assert.equal(journey.legs[0].estimated, true);
  assert.equal(journey.arrive, 1471);
  assert.equal(planner.plan(0, 3, 10).status, 'ended');
  assert.equal(planner.board(1, 1259)[0].ended, true);
  assert.equal(planner.board(1, 1260)[0].depart, 1459);
  assert.equal(planner.board(1, 1460)[0].ended, true);
}

{
  // Friday's last feeder and Saturday's first one are both published.
  // The later 00:30 run is interpolated. Board three minutes downstream.
  const bays = [0, 1000, 2000, 2100, 3000].map(x => ({ x, z: 0 }));
  function trip(changeAt, departure) {
    const pack = withCalendar({ stops: bays, routes: [
      { stops: [0, 1, 2], offsets: [0, 3, 5],
        service: { wd: ['23:30', '23:50', 2], sat: ['00:10', '00:50', 3], est: ['runs'] } },
      { stops: [changeAt, 4], offsets: [0, 5], service: { wd: [departure] } }
    ] }, { yesterday: 4, today: 5, tomorrow: 6 });
    return createPlanner(pack).plan(1, 4, 1433);
  }
  for (const bay of [2, 3]) {
    const result = trip(bay, '24:40');
    const feeder = result.legs[0];
    assert.deepEqual([feeder.depart, feeder.arrive, feeder.estimated], [1453, 1455, false]);
    assert.equal(result.arrive, 1485);
    if (bay === 3) assert.deepEqual([result.legs[1].depart, result.legs[1].arrive], [1455, 1457]);
    assert.equal(trip(bay, '24:16').legs[0].depart, 1433, 'allow time to change buses');
  }
}

{
  // Boeun: line 331 reaches the same bay as 950 in time for line 214.
  // The snapshot estimates timing for all three services.
  const file = new URL('../public/data/regional-transit/kr-chungcheong-boeun.json', import.meta.url);
  const pack = withCalendar(JSON.parse(readFileSync(file)), { yesterday: 0, today: 1, tomorrow: 2 });
  const planner = createPlanner(pack);
  const journey = planner.plan(17, 121, 375);
  assert.deepEqual(journey.legs.map(l => [pack.routes[l.route].id, l.start, l.end, l.depart, l.arrive]), [
    ['boeun-guess-331', 56, 60, 536, 543], ['boeun-guess-214', 0, 48, 600, 695]
  ]);
  assert.ok(journey.estimated);
  const [feeder, onward] = journey.legs;
  assert.equal(feeder.to, onward.from);
  assert.equal(pack.stops[feeder.to].name, '보은시외버스터미널');
  const direct = planner.plan(17, feeder.to, 375);
  assert.equal(direct.arrive, 450, 'direct passengers still take the earliest feeder');
  assert.equal(feeder.depart - direct.legs[0].depart, 109);
}

{
  // Two operators share both physical stops. Changing area would also
  // change the agency-scoped ID restored at a saved transfer.
  const area = { areaId: 'a' };
  const routes = [
    line([0, 1], [360], [0, 12], area),
    line([2, 3], [432], [0, 10], { areaId: 'b' }),
    line([5, 0, 6, 0, 1], [397], [0, 5, 11, 21, 29], area),
    line([0, 1], [424], [0, 4], { areaId: 'b' }),
    line([0, 1], [420], [0, 8], { ...area, departuresEstimated: true }),
    line([0, 1], [421], [0, 7], { ...area, offsetsEstimated: true }),
    line([0, 1], [422], [0, 6], { ...area, orderEstimated: true }),
    line([0, 1], [425], [0, 4], area) // misses the walk plus change by a minute
  ];
  const planner = createPlanner({ stops, routes });
  const [bus, walk, next] = planner.plan(0, 3, 350).legs;
  assert.equal(bus.route, 2);
  assert.deepEqual([bus.start, bus.end], [3, 4], 'board the second visit to the loop stop');
  assert.deepEqual([bus.depart, bus.arrive, walk.depart, walk.arrive, next.depart], [418, 426, 426, 428, 432]);
  assert.equal(bus.estimated, false);
  assert.equal(planner.board(0, 350)[0].route, 0);
  assert.equal(planner.plan(0, 3, 350, { maxTransfers: 0 }).status, 'unreachable');
}

{
  const routes = [
    line([0, 1], [360], [0, 10]),
    line([1, 3], [372], [0, 10]),
    line([3, 7], [470], [0, 10]),
    line([1, 3], [450], [0, 10]),
    line([0, 1], [438], [0, 10])
  ];
  const times = lines => createPlanner({ stops, routes: lines }).plan(0, 7, 350).legs.map(l => l.depart);
  assert.deepEqual(times(routes), [438, 450, 470], 'both feeder changes propagate together');
  assert.deepEqual(times(routes.slice(0, 4)), [360, 372, 470], 'moving a wait upstream saves nothing');
  const resumed = createPlanner({ stops, routes }).plan(2, 7, 360, { transferArrival: 355 });
  assert.deepEqual(resumed.legs.map(l => [l.type, l.depart, l.arrive]), [
    ['walk', 355, 357], ['bus', 450, 460], ['bus', 470, 480]
  ], 'the confirmed exit walk is charged exactly once');
}

{
  const routes = [
    line([0, 1], [1400], [0, 10], { offsetsEstimated: true }),
    line([1, 3], [], [0, 12], { nextDepartures: [20] }),
    line([0, 1], [], [0, 8], { nextDepartures: [9], nextEstimated: true }),
    line([0, 1], [], [0, 14], { nextDepartures: [3] })
  ];
  const first = () => createPlanner({ stops, routes }).plan(0, 3, 1390).legs[0];
  assert.equal(first().route, 0, 'reject slower rides and uncertain origins even on an estimated leg');
  routes[2].publishedOrigins = [1449];
  const leg = first();
  assert.equal(leg.route, 2);
  assert.deepEqual([leg.depart, leg.arrive, leg.estimated], [1449, 1457, false]);
}

// Reference search enumerates every run of every route in every round,
// without the production reverse index, binary searches or spatial grid.
// All fixture points lie on one meridian, so distances are known directly.
const positions = [0, 1000, 1100, 2000, 3000, 3008, 4000, 5000];
function distance(a, b) {
  return Math.abs(positions[a] - positions[b]);
}
function reference(routes, from, minute) {
  let ready = new Map([[from, minute]]);
  const result = Array(stops.length).fill(Infinity);
  result[from] = minute;
  for (let round = 0; round < 3; round++) {
    const next = new Map();
    for (const r of routes) {
      const visits = r.stops;
      const runs = [
        ...r.previousDepartures.map(t => t - 1440), ...r.departures,
        ...(minute >= 1260 ? r.nextDepartures.map(t => t + 1440) : [])
      ];
      for (const run of runs) {
        let onboard = false;
        for (let i = 0; i < visits.length; i++) {
          const platform = visits[i];
          const time = run + r.offsets[i];
          // Never use a loop back to the origin to unlock an initial walk.
          if (onboard && platform !== from) {
            result[platform] = Math.min(result[platform], time);
            for (let k = 0; k < stops.length; k++) {
              const d = distance(platform, k);
              if (d > 180) continue;
              const candidate = time + 2 + Math.ceil(d / 70);
              if (candidate < (next.get(k) ?? Infinity)) next.set(k, candidate);
            }
          }
          if (time < minute + 1440 && ready.get(platform) <= time) onboard = true;
        }
      }
    }
    ready = next;
  }
  return result;
}

function checkLegs(result, routes, from, to, minute) {
  if (!result.legs.length) return;
  let platform = from, time = minute, buses = 0;
  for (const leg of result.legs) {
    assert.equal(leg.from, platform);
    if (leg.type === 'walk') {
      assert.equal(leg.depart, time);
      assert.ok(distance(leg.from, leg.to) <= 180);
      assert.equal(leg.arrive - leg.depart, Math.ceil(distance(leg.from, leg.to) / 70));
    } else {
      assert.ok(leg.depart >= time + (buses++ ? CHANGE_MINUTES : 0));
      const route = routes[leg.route];
      assert.equal(route.stops[leg.start], platform);
      assert.equal(route.stops[leg.end], leg.to);
      assert.ok(leg.start < leg.end);
      const origin = leg.depart - route.offsets[leg.start];
      assert.ok(route.departures.includes(origin) || route.previousDepartures.includes(origin + 1440)
        || (minute >= 1260 && route.nextDepartures.includes(origin - 1440)));
      assert.equal(leg.arrive, origin + route.offsets[leg.end]);
    }
    time = leg.arrive;
    platform = leg.to;
  }
  assert.equal(platform, to);
  assert.equal(time, result.arrive);
  assert.ok(buses <= 3);
}

let seed = 287, cases = 0;
const random = n => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed >>> 8) % n;
};
const runs = (start, span) => Array.from({ length: random(5) }, () => start + random(span));
for (let network = 0; network < 20; network++) {
  const routes = Array.from({ length: 8 }, () => {
    const sequence = Array.from({ length: 2 + random(5) }, () => random(stops.length));
    return line(sequence, [...runs(0, 180), ...runs(1330, 200)], sequence.map((_, i) => 5 * i),
      { previousDepartures: runs(1390, 160), nextDepartures: runs(0, 180) });
  });
  const planner = createPlanner({ stops, routes });
  for (const now of [0, 32, 360, 1380, 1450]) {
    for (let from = 0; from < stops.length; from++) {
      const answers = reference(routes, from, now);
      for (let to = 0; to < stops.length; to++) {
        const result = planner.plan(from, to, now);
        assert.equal(result.arrive ?? Infinity, answers[to], JSON.stringify({ network, from, to, now }));
        checkLegs(result, routes, from, to, now);
        cases++;
      }
    }
  }
}
console.log('[PASS] sparse feeder timing and exhaustive overnight transfer checks', cases);
