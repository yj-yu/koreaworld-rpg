import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { walkBetween } from '../public/app-ext/regional-transit/planner-walk.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { joinAreas } from '../public/phone/transit/network.js';
import { checkpoint, restoreTransfer } from '../public/phone/transit/resume.js';
import { platformStatus } from '../public/phone/transit/transfer.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
const load = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const { regions } = load('index');
function monday(city) {
  const { id } = regions.find(r => r.id.endsWith('-' + city));
  return withCalendar(preparePack(load(id), id, project),
    { today: 1, yesterday: 0, tomorrow: 2, date: '2026-12-28' });
}

// At Asan's Gongsu 4-ri platform this 11.2 by 38.4 m offset is exactly
// 40 m, even though subtracting the world coordinates can round it up.
{
  const pack = monday('asan');
  const stop = pack.stops.find(s => s.id === 'asan-ASB288010614');
  assert.deepEqual([stop.x, stop.z], [5762.2, 88163.9]);
  const edge = { x: 5773.4, z: 88202.3 };
  assert.equal(platformStatus(edge, stop, pack.stops), 'ready');
  assert.equal(platformStatus({ ...edge, z: edge.z + .001 }, stop, pack.stops), 'far');
  const opposite = { name: stop.name, x: edge.x, z: edge.z - 36 };
  assert.equal(platformStatus(edge, stop, [stop, opposite]), 'ready');
  opposite.z += .001;
  assert.equal(platformStatus(edge, stop, [stop, opposite]), 'cross');
  assert.equal(platformStatus(edge, stop, pack.stops, opposite), 'cross');
  const near = { x: 5764.6, z: 88167.1 };
  assert.equal(platformStatus(near, stop, pack.stops, near), 'ready');
  const outside = { ...near, z: near.z + .001 };
  assert.equal(platformStatus(outside, stop, pack.stops, outside), 'cross');
}

// Equal feed coordinates across two agencies can still lead to different
// in-game shelters. The player needs to move before boarding the next bus.
for (const [from, to, meters] of [
  ['jinan-K313000138', 'muju-TSB313000139', 8],
  ['gongju-GOB293064071', 'sejong-SJB293064139', 9]
]) {
  const left = monday(from.split('-')[0]), right = monday(to.split('-')[0]);
  // The Muju destination itself also has a verified Jinan call. Check
  // the new direct option, then exercise the original transfer when the
  // incoming feed is agency-local and cannot certify that destination.
  if (right.id.endsWith('-muju')) {
    const joined = joinAreas(left, right);
    const dest = joined.views[1].stops.find(s => s.id === to);
    assert.equal(joined.stops[dest.index].id, 'jinan-TSB313000139');
    const trip = createPlanner(joined).plan(left.stops.find(s => s.id === from).index, dest.index, 360);
    assert.deepEqual(trip.legs.map(l => l.type), ['bus']);
    assert.equal(trip.arrive, 522);
    const pair = joined.views.map(v => v.stops.find(s => s.id.endsWith('-TSB313000601')));
    assert.notEqual(pair[0].index, pair[1].index);
    assert.deepEqual(walkBetween(...pair), { meters, minutes: 1 });
  }
  const pack = joinAreas(left, right.id.endsWith('-muju') ? { ...right, id: 'local-muju' } : right);
  const index = id => pack.stops.findIndex(s => s.id === id);
  const dest = pack.views[1].stops.find(s => s.id === to).index, plannedAt = 360;
  const journey = createPlanner(pack).plan(index(from), dest, plannedAt);
  assert.deepEqual(journey.legs.map(l => l.type), ['bus', 'walk', 'bus']);
  const first = journey.legs.shift(), walk = journey.legs[0];
  const a = pack.stops[walk.from], b = pack.stops[walk.to];
  assert.deepEqual([a.lat, a.lon], [b.lat, b.lon]);
  assert.equal(Math.ceil(Math.hypot(a.x - b.x, a.z - b.z)), meters);
  assert.equal(walk.meters, meters);
  assert.equal(platformStatus(a, b, pack.stops, a), 'cross');
  assert.equal(platformStatus(b, b, pack.stops, a), 'ready');
  const saved = checkpoint({ pack, origin: first.to, originArea: left.id,
    arrival: first.arrive, journey, dest, plannedAt }, 1000);
  assert.deepEqual(restoreTransfer(pack, saved).footpath, walk);
}

// A one-metre relocation changes the minimum wait at the 70 m boundary.
// Moving the shelter again can bring a formerly distant bay into range.
const point = x => ({ lat: 37.5665, lon: 126.978 + x / 88237.38064104556 });
const network = x => createPlanner({
  stops: [point(-2000), { ...point(0), shelter: [0, 0] },
    { ...point(79), shelter: [x, 0] }, point(2000)],
  routes: [{ stops: [0, 1], offsets: [0, 10], departures: [400] },
    { stops: [2, 3], departures: [413, 440] }]
});
const near = network(70), far = network(71);
assert.equal(near.plan(0, 3, 400).legs[2].depart, 413);
assert.equal(far.plan(0, 3, 400).legs[2].depart, 440);
assert.deepEqual(near.offsets(1), far.offsets(1));
const zero = { ...point(0), shelter: [0, 0] };
assert.deepEqual(walkBetween(zero, { ...point(205), shelter: [180, 0] }), { meters: 180, minutes: 3 });
assert.equal(walkBetween(zero, { ...point(165), shelter: [181, 0] }), null);
assert.equal(walkBetween(zero, { ...point(230), shelter: [100, 0] }), null);
console.log('PASS shifted rural platforms, timed transfers and saved walking legs');
