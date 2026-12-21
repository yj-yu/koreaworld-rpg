// Exercise the same service patterns as the in-game planner, including late services.
import { capitalPlan } from '../public/journey/capital-transit.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capitalMatch, createTransitRouter } from '../public/journey/transit-router.js';
import { readSubway } from '../public/journey/seoul-transit-core.js';
const data = file => JSON.parse(readFileSync(new URL('../public/data/' + file + '.json', import.meta.url)));
const city = data('subway-stations'), s = capitalPlan(city), raw = data('seoul-subway-real'), t = readSubway(raw);
const r = createTransitRouter(city, null, t), base = createTransitRouter(s);
assert.equal(r.stations.size, 661);
{
  const stop = { lat: 37.4, lon: 126.6, lines: ['인천1', '인천2'] };
  const otherLine = { ...stop, lines: ['인천1'] };
  const far = { ...stop, lat: 37.403 };
  const close = { ...stop, lat: 37.4001 };
  assert.equal(capitalMatch([otherLine, far, close], stop), close);
  assert.equal(capitalMatch([close, otherLine, { ...stop }], stop), null);
  assert.equal(capitalMatch([otherLine, far], stop), null);
}
const id = name => s.stations.find(x => x.name === name).id;
const names = p => p.ids.map(x => r.stations.get(x).name);
const plan = (from, to, extras = {}, router = r) => router.route(id(from), id(to), { minute: 480, ...extras });
assert.equal(plan('강남', '강남').minutes, 0);
assert.equal(r.route('unknown', id('사당')), null);
assert.equal(plan('서울역', '시청', { minute: NaN }), null);
assert.equal(plan('서울역', '시청', { day: 4 }), null);
const near = r.near(37.5547, 126.9707, 1, 200);
assert.equal(near[0].station.id, 'seoul-stn');
assert.equal(r.near(0, 0).length, 0);
assert.ok(t.size >= 320 && t.runs.length > 500);
assert.ok(t.hourAt(['4'], '서울역', 8) > 1000);
assert.ok(t.get('4', '서울역').tt.some(row => row.dest === '숙대입구' && row.day === 1 && row.times.length > 100));
for (const day of [1, 2, 3]) {
  const fast = plan('서울역', '강남', { day });
  const simple = plan('서울역', '강남', { mode: 'fewest', day });
  assert.ok(fast.minutes <= simple.minutes && fast.transfers >= simple.transfers);
  assert.ok(simple.legs.every(leg => leg.scheduled));
  assert.equal(simple.transfers, 1);
  assert.equal(simple.ids[0], 'seoul-stn');
  assert.equal(simple.ids.at(-1), 'gangnam');
  assert.ok(simple.legs[1].wait >= 4 && simple.minutes > 20 && simple.minutes < 60);
  for (const leg of simple.legs) {
    const board = r.stations.get(leg.ids[0]);
    const tt = t.get(leg.line, board.name).tt.find(row => row.day === day && row.to === leg.ids[1]);
    assert.ok(tt.times.includes(leg.departure), 'uses an actual departure in the right direction');
  }
  assert.equal(plan('서울역', '강남', { minute: 220, day }), null);
  assert.ok(plan('서울역', '강남', { minute: 220, day, ignoreHours: true })?.legs.length);
}
assert.deepEqual(plan('서울역', '강남', { minute: 10 }), plan('서울역', '강남', { minute: 1450 }));
assert.deepEqual(names(plan('성수', '건대입구')), ['성수', '건대입구']);
assert.deepEqual(names(plan('역촌', '응암', { mode: 'fewest' })), ['역촌', '불광', '독바위', '연신내', '구산', '응암']);
for (const router of [r, base]) {
  const ring = plan('신촌', '건대입구', { mode: 'fewest' }, router);
  assert.equal(ring.transfers, 0);
  assert.ok(ring.minutes < 50 && ring.ids.includes(id('성수')));
  const branch = plan('용답', '건대입구', { mode: 'fewest' }, router);
  assert.equal(branch.transfers, 1);
  assert.ok(branch.ids.includes(id('성수')));
  for (const [a, b] of [['신답', '성수'], ['신도림', '양천구청']]) {
    for (const [x, y] of [[a, b], [b, a]]) {
      const shuttle = plan(x, y, { mode: 'fewest' }, router);
      assert.equal(shuttle.transfers, 0, x + ' to ' + y + ' stays on the shuttle');
      assert.equal(shuttle.legs.length, 1);
    }
  }
  const fork = plan('마천', '강일', {}, router);
  assert.equal(fork.transfers, 1);
  assert.equal(fork.legs[0].ids.at(-1), id('강동'));
}
// Junction-local rules cannot tell a passenger arriving from Yeoncheon that
// the southbound train started on a shared stretch of Line 1 at Kwangwoon.
for (const router of [r, base]) {
  for (const [a,b,changes] of [
    ['연천','신창',1], ['연천','인천',0], ['광명','석수',1], ['운정중앙','동탄',2],
    ['철산','광명사거리',0], ['검단호수공원','김포공항',1],
  ]) {
    for (const [start,end] of [[a,b],[b,a]]) {
      const p = plan(start,end,{ mode:'fewest' },router);
      assert.equal(p?.transfers, changes, start + ' → ' + end);
      assert.equal(p.ids[0], id(start));
      assert.equal(p.ids.at(-1), id(end));
    }
  }
}
const fixture = {
  stations: ['a','b','c','d','e'].map((id,i) => ({ id, name:id, lat:37, lon:127+i*.01, lines:['x'] })),
  lines:{ x:{ name:'x' }, y:{ name:'y' } }, links:{ x:[['a','b'],['b','c']], y:[['b','d']] },
};
const local = createTransitRouter(fixture, null, { runs:[
  { line:'x', day:1, path:['a','b'], trips:[[600,602]] },
  { line:'x', day:1, path:['a','b','c'], trips:[[610,612,616]] },
  { line:'y', day:1, path:['b','d'], trips:[[605,615]] },
] });
assert.equal(local.route('a','c',{ minute:599 }).legs[0].departure, 610, 'avoid short turn trains');
assert.equal(local.route('a','d',{ minute:599 }), null, 'missed last connection');
assert.equal(local.route('a','e'), null);
assert.equal(local.route('a','b',{ minute:611 }), null, 'no fallback after the last train');
// Test the deployed timetables and the planner together. A link with valid IDs
// can still lose service when a direction, day or branch is indexed incorrectly.
const regional = data('regional-transit');
const network = createTransitRouter(s, regional, t);
assert.equal(network.stations.size, 661 + regional.stations.length - 88, 'one record per Incheon stop');
assert.equal(network.resolve('kr-s2801-3107'), id('검단호수공원'));
let checks = 0;
for (const source of [s, regional]) for (const [line, pairs] of Object.entries(source.links)) {
  for (const [a, b] of pairs) {
    const oneWay = source.oneWay?.[line]?.some(([x, y]) => x === a && y === b);
    for (const [from, to] of oneWay ? [[a, b]] : [[a, b], [b, a]]) for (const day of [1, 2, 3]) {
      const trip = network.route(from, to, { minute: 720, day, mode: 'fewest' });
      const where = [line, from, to, day].join('/');
      // Parallel services can offer a faster ride, including extra intermediate stops.
      assert.equal(trip?.transfers, 0, where);
      assert.ok(trip.minutes > 0 && Number.isFinite(trip.minutes), where);
      for (const leg of trip.legs) {
        assert.equal(leg.offsets.length, leg.ids.length, where);
        assert.ok(leg.wait >= 0 && leg.offsets.every((x, i) => !i || x >= leg.offsets[i - 1]), where);
      }
      checks++;
    }
  }
}
console.log('[PASS]', checks, 'directed journeys over three service days');
console.log('[PASS] Transit planner, service days, schedules, transfers, loops, branches and last departures');
