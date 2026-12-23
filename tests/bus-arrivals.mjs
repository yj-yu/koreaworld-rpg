// Direction, turnbacks, last bus, real stop profiles and the actual shelter queue.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBus, encProfile } from '../public/journey/seoul-transit-core.js';
import { createShelterWait, createBusRiders, setBusStopHours } from '../public/npc/regional-crowd.js';
import { loadTransitPoints, TRANSIT_KIND } from '../public/traffic-ext/transit-points.js';

// Route numbers use white text, including when a branch or circular line
// appears first at the platform. Check every bus type, even on an empty board.
const palette = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url))).busC;
for (const key of ['blue', 'green', 'red', 'yellow']) {
  const rgb = palette[key];
  assert.match(rgb, /^#[0-9a-f]{6}$/i);
  const channels = rgb.slice(1).match(/../g).map(hex => {
    const c = parseInt(hex, 16) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  const luminance = channels.reduce((l, c, i) => l + [.2126, .7152, .0722][i] * c, 0);
  assert.ok(1.05 / (.05 + luminance) >= 4.5, 'White bus numbers on ' + key);
}

// Street traffic and the phone use the same request, including when opened together.
// A failed load must not leave the other consumer with a permanent empty result.
{
  const original = globalThis.fetch;
  const url = new URL('../public/data/seoul-transit-points.bin', import.meta.url);
  let requests = 0;
  try {
    globalThis.fetch = async () => ++requests === 1
      ? new Response(null, { status: 503 })
      : new Response(readFileSync(url));
    assert.equal(await loadTransitPoints(url), null);
    const traffic = loadTransitPoints(url), phone = loadTransitPoints(url.href);
    assert.equal(traffic, phone);
    const points = await traffic;
    assert.ok(points.kinds.includes(TRANSIT_KIND.BUS) && points.kinds.includes(TRANSIT_KIND.BIKE));
    assert.equal(await loadTransitPoints(url), points);
    assert.equal(requests, 2);
  } finally {
    globalThis.fetch = original;
  }
}

const stops = [
  [0, 0, 'A', '00001', '0'],
  [0, 100, 'B', '00002', '0'],
  [0, 200, 'C', '00003', '0'],
  [0, 0, 'D', '00004', '0'],
];
const service = (no, first, last, term = 10) => readBus({
  routes: [[no, 3, term, first, last, 'A', 'C', '0,1,2,1,3', 40]], stops
});
const bus = service('150', 23 * 60, 60);
const calls = (s, m) => bus.arrivals(bus.stops[s], m);
assert.equal(calls(0, 1379)[0].status, 'closed');
assert.equal(calls(0, 1380)[0].wait, 0);
assert.equal(calls(0, 1438)[0].following, 12);
assert.equal(calls(0, 53)[0].status, 'last');
assert.equal(calls(0, 53)[0].following, null);
assert.equal(calls(0, 61)[0].wait, null);
assert.deepEqual(calls(1, 61).map(r => [r.next.name, r.offset, r.wait]), [['C', 10, 9], ['D', 30, 9]]);
assert.equal(calls(1, 71)[0].next.name, 'D', 'the return side still runs');
assert.deepEqual(calls(3, 20), [], 'no boarding a terminating service');
assert.deepEqual(bus.platform(0, 100, 0, -1, 15).active.map(r => r.next.name), ['D']);
assert.deepEqual(bus.platform(0, 100, 0, 1, 15).active.map(r => r.next.name), ['C']);
assert.equal(bus.platform(0, 700, 0, 1, 15), null);
assert.equal(bus.rideMinutes(bus.routes[0], 1, 3), 20);
for (const pair of [[0, 0], [3, 1], [-1, 1], [0, 10], [.5, 1]]) {
  assert.equal(bus.rideMinutes(bus.routes[0], ...pair), null);
}
const night = service('N26', 0, 205, 23);
assert.equal(night.rideMinutes(night.routes[0], 1, 2), 10);
assert.equal(night.rideMinutes(night.routes[0], 1, 3), null);
assert.equal(night.rideMinutes(night.routes[0], 2, 4), 20);
assert.equal(night.arrivals(night.stops[2], 0)[0].wait, 0);
assert.equal(night.arrivals(night.stops[0], 204)[0].wait, 1);
const single = service('E', 210, 210, 0);
assert.equal(single.arrivals(single.stops[0], 210)[0].status, 'last');
assert.equal(single.arrivals(single.stops[0], 211)[0].wait, null);
const unknown = service('X', null, null, 0);
assert.equal(unknown.arrivals(unknown.stops[0], 500)[0].status, 'unknown');

// A quiet street, one published service at this stop, a morning peak in
// card boardings and a different distribution of alightings.
const profile = encProfile(Array.from({length: 24}, (_, h) => +(h === 8)));
const local = readBus({
  routes: [['101', 3, 10, 360, 1200, 'A', 'B', '0,1', 6]],
  stops: [[-2, 4, 'A', '00001', '0', 84, 12, profile, profile], [-2, 304, 'B', '00002', '0']]
});
const platform = local.platform(-2, 4, 0, 1, 480);
assert.equal(platform.queue, 7);
assert.equal(platform.exits, 2);
assert.equal(local.platform(-2, 4, 0, 1, 540).queue, 0);
assert.equal(local.platform(-2, 4, 0, 1, 60).queue, 0);
const opt = { seoul: 1, bus: local, sido: () => assert.fail('do not rescale measured Seoul demand') };
const riders = createBusRiders(opt), wait = createShelterWait(riders, opt);
riders.env = { h: 8 };
const crowd = Array.from({length: 10}, (_, i) => ({ x:-3, z:4+i, hs0:i, npc:{uuid:'q'+i} }));
const vehicle = (no, fz = 1) => ({ isBus:true, active:true, spawnN:1, slot:2, lineNo:no, len:11,
  edge:{ id:1 }, motion:[0,0,9,0,0,0,0,0,fz], doorAt:1, _dw:9 });
const ctx = { px:0, pz:0, unseen:()=>true };
const frame = (t, agents, h = 8) => wait.frame(1, t, h, [{x:-2,z:4,tx:0,tz:1}], agents, crowd, ctx);
for (let t = 0; t < 80; t++) frame(t, []);
assert.deepEqual(wait.waiting, [7]);
assert.ok(crowd.filter(a => a._rd === 10).every(a => a._waitNo === '101'));
frame(80, [vehicle('101', -1)]);
frame(81, [vehicle('202')]);
assert.ok(!crowd.some(a => a._rd === 11), 'wrong direction and wrong service both rejected');
const match = vehicle('101');
frame(82, [match]);
const chosen = crowd.find(a => a._rd === 11);
assert.equal(chosen._bus, match);
chosen.ab = 1;
frame(83, [match]);
assert.equal(riders.pool, 1);
assert.equal(wait.stats.boarded, 1);
assert.equal(chosen._waitNo, null);
frame(84, [], 22);
assert.deepEqual(wait.waiting, [0], 'waiting ends when service closes');

// Two buses can have the same number and heading in parallel lanes.
// A fence at x = -3 separates the island from the outer carriageway.
{
  const crossesMedian = (x, z, u) => (x + 3) * (u + 3) <= 0;
  const island = [{ x:-2, z:4, tx:0, tz:1, md:1 }];
  const view = { px:-2, pz:4, crossesMedian, h:8, unseen:(x,z) => Math.hypot(x + 2,z - 4) > 16 };
  const passer = { x:-7, z:5, hs0:1 }, rider = { x:0, z:50, hs0:2 };
  const shelter = createShelterWait(null, opt);
  const step = (t, agents) => shelter.frame(1, t, 8, island, agents, [passer, rider], view);
  for (let t = 0; t < 10; t++) step(t, []);
  assert.ok(!passer._rd && rider._rd === 10);
  rider.x = rider.st.x; rider.z = rider.st.z;
  const outer = vehicle('101');
  outer.motion[4] = -6;
  step(10, [outer]);
  assert.equal(rider._rd, 10, 'keep waiting for a door on the accessible side');
  const inner = vehicle('101');
  step(11, [inner]);
  assert.equal(rider._bus, inner);
  rider.ab = 1;
  step(12, [inner]);
  assert.equal(shelter.stats.boarded, 1);

  // A person near the front door can also board without a shelter queue.
  const people = Array.from({length:8}, (_, hs0) => ({ x:-7, z:hs0, hs0 }));
  const parallel = people.map(a => ({ ...a, x:-2 }));
  const exit = { x:0, z:60, hs0:20 };
  const direct = createBusRiders(opt), group = [...people, ...parallel, exit];
  for (let t = 0; t <= 2; t++) direct.frame(1, t, [inner], group, view);
  assert.ok(people.every(a => !a._rd), 'no short cut across the fence to the front door');
  assert.ok(parallel.some(a => a._rd === 1));
  assert.ok(exit.pts && exit.pts[2] > -3 && exit.pts[4] > -3, 'step down on the island');
}

// Hold the stop, time and available pedestrians fixed. Only regional queues
// should follow the local share of bus commuters, even with Seoul data loaded.
function regionalQueue(sido) {
  const options = { bus: local, sido: () => sido };
  const shelter = createShelterWait(createBusRiders(options), options);
  const stop = [{ x: 6, z: 0, tx: 0, tz: 1 }];
  const people = Array.from({ length: 8 }, (_, i) => ({ x: 5, z: i, hs0: i }));
  for (let t = 0; t < 60; t++) shelter.frame(1, t, 8, stop, [], people, ctx);
  return shelter.waiting[0];
}
const average = regionalQueue(null);
assert.ok(regionalQueue('전남') < average && average < regionalQueue('부산'));

// The compressed stop table and the platform profile describe the same
// taps. Make them disagree so either double counting or losing the fallback
// shows up in the people standing under the shelter.
{
  const packed = Buffer.alloc(7);
  packed.writeInt16LE(-1, 0);
  packed.writeInt16LE(2, 2);
  packed.writeUInt16LE(600, 4);
  const shape = Array.from({ length: 24 }, (_, h) => h === 18 ? 1000 : 0);
  const unmeasured = readBus({
    routes: [['101', 3, 10, 360, 1200, 'A', 'B', '0,1', 6]],
    stops: [[-2, 4, 'A', '00001', '0'], [-2, 304, 'B', '00002', '0']]
  });
  function waiting(bus, h) {
    const s = createShelterWait(null, {seoul: 1, bus});
    const line = Array.from({length: 10}, (_, hs0) => ({x:-3, z:4+hs0, hs0}));
    for (let t = 0; t < 80; t++) s.frame(1, t, h, [{x:-2,z:4,tx:0,tz:1}], [], line, ctx);
    return s.waiting[0];
  }
  assert.ok(waiting(unmeasured, 8.5) > 0);
  setBusStopHours({s: packed.toString('base64'), mean: Array(24).fill(20), shapes: [shape]});
  try {
    assert.equal(waiting(unmeasured, 8.5), 0);
    assert.equal(waiting(unmeasured, 18.5), 7);
    assert.equal(waiting(local, 8.5), 7);
    assert.equal(waiting(local, 18.5), 0);
    assert.equal(waiting(service('101', 360, 1080), 18.5), 0);
    assert.equal(waiting(unknown, 18.5), 0);
    assert.equal(regionalQueue(null), average);

    // At this quieter platform the event doubles two people to four,
    // below the cap. It must not create demand on a closed service.
    const quiet = readBus({
      routes: [['101', 3, 10, 360, 1200, 'A', 'B', '0,1', 6]],
      stops: [[-2, 4, 'A', '00001', '0', 24, 0, profile, profile], [-2, 304, 'B', '00002', '0']]
    });
    assert.equal(waiting(quiet, 8.5), 2);
    const previous = globalThis.__game;
    try {
      globalThis.__game = { news: { crowd: () => 2 } };
      assert.equal(waiting(quiet, 8.5), 4);
      assert.equal(waiting(quiet, 18.5), 0);
      assert.equal(waiting(quiet, 21), 0);
      assert.ok(regionalQueue(null) > average);
    } finally {
      if (previous === undefined) delete globalThis.__game;
      else globalThis.__game = previous;
    }
  } finally { setBusStopHours(null); }
}

// Exercise every published route at opening, at midnight and after the
// service boundary. Missing data must never look like a midnight departure.
const release = readBus(JSON.parse(readFileSync(new URL('../public/data/seoul-bus-real.json', import.meta.url))));
assert.ok(release.routes.length > 600 && release.stops.length > 11000);
assert.ok(release.stops.filter(s => s.pOn || s.pOff).length > 10000);
assert.ok(!release.stops.some(s => s.name.includes('(가상)')));
assert.ok(!release.routes.some(r => r.no.startsWith('한강버스(')));
for (const r of release.routes) {
  assert.ok(r.seq.length > 1);
  const first = release.stops[r.seq[0]];
  for (const at of [0, r.first ?? 720, (r.last ?? 720) + 1]) {
    const row = release.arrivals(first, at).find(a => a.route === r && a.index === 0);
    assert.ok(row, r.no);
    if (at === r.first) assert.equal(row.wait, 0, r.no);
    if (at === r.last + 1 || r.first == null) assert.equal(row.wait, null, r.no);
    if (row.following != null) assert.ok(row.following > row.wait, r.no);
  }
}
console.log('[PASS] Seoul stop arrivals, service windows, queue and demand', release.routes.length, release.stops.length);
