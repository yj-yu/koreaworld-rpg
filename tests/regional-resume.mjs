import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparePack } from '../public/phone/transit/catalog.js';
import { joinAreas, detach, areaView, linkedAreas } from '../public/phone/transit/network.js';
import { checkpoint, pendingTransfer, restoreTransfer } from '../public/phone/transit/resume.js';
import { beginTransfer, departureContext, platformStatus, serviceMinute } from '../public/phone/transit/transfer.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { record } from '../public/phone/transit/journal.js';

const data = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const { regions } = data('index');
const project = (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950];
function load(name) {
  const { id } = regions.find(r => r.name === name);
  return preparePack(data(id), id, project);
}

const left = load('영덕'), right = load('울진');
assert.ok(linkedAreas(regions, left.id).some(a => a.id === right.id));
assert.deepEqual(linkedAreas(regions, 'not-an-area'), []);
const pack = joinAreas(left, right);
assert.throws(() => joinAreas(pack, left));
assert.throws(() => joinAreas(left, left));
assert.throws(() => joinAreas({ ...left, serviceDate: '2026-01-01' }, { ...right, serviceDate: '2026-01-02' }));
const planner = createPlanner(pack);
const index = id => pack.stops.findIndex(s => s.id === id);
const start = index('n11721109447'), dest = index('n11721109406');
const journey = planner.plan(start, dest, 600);
const first = journey.legs.shift();
const state = { pack, originArea: left.id, origin: first.to, dest, plannedAt: 600, journey };
beginTransfer(state, first.arrive);
assert.equal(state.footpath.meters, 20);
assert.equal(state.ready, first.arrive + 3);
assert.equal(serviceMinute(1430, 5), 1445);

const time = 1767225600000;
const encoded = JSON.stringify({
  pendingRegional: checkpoint(state, time),
  regional: record(null, pack, first, time)
});
assert.ok(Buffer.byteLength(encoded) < 1500);
const sv = JSON.parse(encoded);
const saved = pendingTransfer(sv, regions);
assert.ok(saved);
const restored = restoreTransfer(pack, saved);
assert.equal(restored.dest, dest);
assert.equal(restored.transferStop, state.transferStop);
assert.equal(restored.ready, state.ready);
const { from, minute, options } = departureContext(restored, 600);
assert.equal(from, first.to);
assert.equal(minute, first.arrive);
assert.equal(options.transferArrival, first.arrive);
assert.equal(departureContext(restored, 790).minute, 790);
const result = planner.plan(from, dest, minute, options);
assert.deepEqual(result.legs, journey.legs);
assert.equal(result.arrive, 650);
const sideA = pack.stops[restored.origin], sideB = pack.stops[restored.transferStop];
assert.equal(platformStatus(sideA, sideB, pack.stops, sideA), 'cross');
assert.equal(platformStatus(sideB, sideB, pack.stops, sideA), 'ready');
assert.equal(platformStatus({ x: sideB.x + 65, z: sideB.z }, sideB, pack.stops), 'far');
assert.equal(platformStatus({ x: 0, z: 0 }, { x: 19, z: 0, name: 'dock' },
  [{ x: 0, z: 0, name: 'dock' }]), 'cross');

for (const change of [
  { areas: ['../bogus'] }, { areas: [] }, { areas: [left.id, right.id, left.id] },
  { time: time + 1 }, { plannedAt: -1 }, { arrival: 3000 }, { board: null }
]) {
  assert.equal(pendingTransfer({ ...sv, pendingRegional: { ...saved, ...change } }, regions), null);
}
assert.equal(restoreTransfer(pack, { ...saved, serviceDate: '2019-01-01' }), null);
assert.equal(restoreTransfer(pack, { ...saved, from: { ...saved.from, lat: 38.1 } }), null);
assert.equal(restoreTransfer(pack, { ...saved, board: saved.target }), null);
const view = areaView(pack, right.id);
const detached = detach(pack, right.id, dest);
assert.equal(detached.pack, right);
assert.equal(right.stops[detached.origin].id, pack.stops[dest].id);
assert.equal(view.stops[detached.origin].index, dest);
assert.throws(() => detach(pack, left.id, dest));

// Local IDs may collide between operators. Shared OSM identity needs the
// namespace, node ID, coordinates and name, even when labels are identical.
const one = { id: 'osm-one', name: 'One', stops: [left.stops[0]], routes: [] };
const two = { ...one, id: 'osm-two' };
assert.equal(joinAreas(one, two).stops.length, 1);
assert.equal(joinAreas(one, { ...two, id: 'tago-1' }).stops.length, 2);
assert.equal(joinAreas(one, { ...two, stops: [{ ...two.stops[0], name: 'new' }] }).stops.length, 2);
// After the 10:03 bus leaves, try a second bay before making the rider
// wait until 15:00. The far bay is within 180 m of this second bay but
// not the exit. A second walk to unlock it must never be allowed.
{
  const stops = [0, 30, 115, 230, 2000, 4000].map(d => ({ lon: 129, lat: 36 + d / 111195 }));
  const line = (a, b, departures, time) => ({ stops: [a, b], departures, offsets: [0, time] });
  const routes = [
    line(1, 5, [603, 900], 6), line(2, 4, [603, 607, 610], 10),
    line(4, 5, [622], 10), line(3, 5, [604], 5), line(0, 5, [601], 3)
  ];
  const engine = createPlanner({ stops, routes });
  const options = { transferArrival: 600 };
  const initial = engine.plan(0, 5, 600, options);
  const state = { journey: initial, origin: 0, plannedAt: 590 };
  beginTransfer(state, 600);
  assert.equal(state.transferStop, 1);
  assert.equal(state.ready, 603);
  assert.equal(initial.arrive, 609);
  assert.equal(engine.plan(0, 4, 600, options).legs[1].depart, 607, 'allow time to cross and change');
  assert.equal(engine.plan(0, 5, 600).arrive, 604, 'ordinary boarding needs no transfer buffer');
  assert.equal(engine.plan(0, 5, 604).status, 'ended', 'ordinary trips cannot walk to another origin');
  assert.equal(engine.plan(1, 5, 604).arrive, 906, 'locking to the old bay strands the rider');
  const update = departureContext(state, 604);
  state.journey = engine.plan(update.from, 5, update.minute, update.options);
  beginTransfer(state, state.arrival);
  assert.equal(state.transferStop, 2);
  assert.equal(state.ready, 604);
  assert.equal(state.footpath.from, 0);
  assert.equal(state.footpath.to, 2);
  assert.equal(state.journey.estimated, true);
  assert.deepEqual(state.journey.legs.map(l => [l.type, l.depart, l.arrive]), [
    ['walk', 600, 602], ['bus', 610, 620], ['bus', 622, 632]
  ]);
  assert.equal(engine.plan(0, 5, 604, { ...options, maxTransfers: 0 }).arrive, 906);
  assert.equal(engine.plan(0, 5, 611, options).arrive, 906, 'a refresh cannot board departed buses');
  assert.equal(engine.plan(0, 5, 901, options).status, 'ended');
  assert.equal(engine.plan(0, 5, 599, options).status, 'invalid');
  assert.equal(engine.plan(0, 5, 600, { transferArrival: NaN }).status, 'invalid');
}

// A village branch at each end, separated by three connecting buses.
// After the first exit the ordinary limit still misses the destination.
{
  const stops = Array.from({ length: 7 }, (_, index) => ({
    id: 'bay-' + index, index, name: 'Bay ' + index, lat: 36 + index / 100, lon: 127
  }));
  const routes = stops.slice(1).map((_, i) => ({
    stops: [i, i + 1], departures: [420 + 12 * i], offsets: [0, 10]
  }));
  const pack = { id: 'county', stops, routes };
  const engine = createPlanner(pack);
  const state = { pack, origin: 0, originArea: pack.id, dest: 5, plannedAt: 420 };
  function find(s, now) {
    const { from, minute, options } = departureContext(s, now);
    return engine.plan(from, s.dest, minute, options);
  }
  assert.equal(find(state, 420).status, 'unreachable');
  state.extended = true;
  assert.equal(find({ ...state, dest: 6 }, 420).status, 'unreachable', 'still bounded');
  state.journey = find(state, 420);
  assert.equal(state.journey.arrive, 478);
  assert.equal(state.journey.legs.length, 5);
  assert.equal(find(state, 421).status, 'ended');
  for (let index = 1; index < 5; index++) {
    const leg = state.journey.legs.shift();
    state.origin = leg.to;
    beginTransfer(state, leg.arrive);
    const saved = JSON.parse(JSON.stringify(checkpoint(state, index)));
    const resumed = restoreTransfer(pack, saved);
    assert.equal(resumed.extended, true);
    assert.deepEqual(find(resumed, 420).legs, state.journey.legs);
    assert.equal(find(resumed, state.ready + 1).status, 'ended', 'missed last feeder');
    if (index === 1) {
      delete saved.extended;
      assert.equal(find(restoreTransfer(pack, saved), 420).status, 'unreachable');
      saved.extended = 'true';
      assert.equal(restoreTransfer(pack, saved).extended, false);
    }
  }
}

console.log('PASS cross-area recovery, 20 m walk, time continuity, stale stops, agency IDs and wrong curb');
