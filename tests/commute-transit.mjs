// Exercise route choice, the real Seoul timetable, in-progress possession,
// service gaps, midnight shifts and the renderer's cancellation/cache rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCommutePlanner } from '../public/npc/commute-planner.js';
import { modeCommute } from '../public/npc/commute-time.js';
import { createCommutes, commuteEnds, commutePosition, scheduledActors, updateCommuter } from '../public/npc/commute.js';
import { spotAt } from '../public/npc/life-spawn.js';
import { readBus, readSubway } from '../public/journey/seoul-transit-core.js';
import { createTransitRouter } from '../public/journey/transit-router.js';
import { capitalPlan } from '../public/journey/capital-transit.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

// A departure removes the guardian and their children together. Neither
// should disappear from the rescue scene while the other is being treated.
for (const patient of ['adult', 'child']) {
  const adult = {npc:{uuid:'adult'}}, child = {npc:{uuid:'child',guardianUuid:'adult'}};
  const other = {npc:{uuid:'other'}}, group = [child, other, adult];
  const person = patient === 'adult' ? adult : child;
  person.fell = {state:'claimed'};
  assert.deepEqual(scheduledActors(group),[other]);
  person.fell = null;
  person.kdT = 1.4;
  assert.deepEqual(scheduledActors(group),[other], 'getting up');
  person.kdT = 0;
  const resumed = scheduledActors(group);
  assert.deepEqual(resumed,[child,other,adult]);
  assert.notEqual(resumed,group, 'splicing the live roster must not skip anyone');
}

const data = name => JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url), 'utf8'));
const stations = data('subway-stations'), table = readSubway(data('seoul-subway-real'));
const rail = createTransitRouter(stations, null, table), buses = readBus(data('seoul-bus-real'));
const plan = createCommutePlanner(rail, buses, table);
const capital = capitalPlan(stations);
assert.equal(rail.stations.size, capital.stations.length);
assert.ok(rail.stations.size >= 661);
const edges = new Set();
for (const [id, links] of Object.entries(capital.links)) {
  const line = capital.lines[id].name;
  for (const [a, b] of links) {
    edges.add(`${line}/${a}/${b}`);
    if (!capital.oneWay?.[id]?.some(([x, y]) => x === a && y === b)) edges.add(`${line}/${b}/${a}`);
  }
}
const people = data('npc/seoul-citizens').citizens, { plans } = data('npc/routines');
const trips = [];
for (const n of people) {
  n.plan = plans[n.uuid] || [];
  for (const b of n.plan) {
    const ends = commuteEnds(n, b);
    if (b[2] !== 'commute_transit') { assert.equal(ends, null); continue; }
    const outward = !n.plan.some(r => r[2] === 'work_focus' && r[1] <= b[0]);
    assert.equal(ends.from, n.anchors[outward ? 'home' : 'work']);
    assert.equal(ends.to, n.anchors[outward ? 'work' : 'home']);
    trips.push({n, b, ends});
  }
}
assert.ok(trips.length >= 100);
// Exercise every named commute in both parts of the day, including short
// walking-only trips. A new citizen must not leave an invalid intermediate stop.
const choices = new Set();
for (const { ends, b } of trips) {
  const journey = plan({ ...ends, minute: b[0] * 60, day: 1, rain: false });
  assert.ok(journey?.legs.length && journey.minutes >= 0 && Number.isFinite(journey.minutes));
  choices.add([...new Set(journey.legs.map(l => l.mode))].join('/'));
  const rides = journey.legs.filter(l => l.mode === 'rail');
  for (const [j, ride] of rides.entries()) {
    if (j) {
      assert.equal(rides[j - 1].points.at(-1).id, ride.points[0].id);
      assert.ok(ride.wait >= 4);
    }
    for (let k = 1; k < ride.points.length; k++) {
      const hop = `${ride.line}/${ride.points[k - 1].id}/${ride.points[k].id}`;
      assert.ok(edges.has(hop), hop);
    }
  }
  const total = journey.legs.reduce((sum, leg) => {
    assert.ok(leg.minutes >= 0 && leg.wait >= 0);
    assert.ok(leg.points.every(p => Number.isFinite(p.lat) && Number.isFinite(p.lon)));
    if (leg.mode !== 'walk') {
      assert.equal(leg.offsets.length, leg.points.length);
      assert.ok(leg.offsets.every((v, i) => !i || v >= leg.offsets[i - 1]));
    }
    return sum + leg.wait + leg.minutes;
  }, 0);
  assert.ok(Math.abs(total - journey.minutes) < 1e-6);
  assert.equal(commutePosition(journey, journey.minute + total + .01).phase, 'arrived');
}
for (const mode of ['walk', 'walk/bus', 'walk/rail', 'walk/bus/rail']) assert.ok(choices.has(mode), mode);
const { n, b, ends } = trips[0];
assert.equal(commuteEnds(n, [20, 21, 'commute_transit', 'work']).from, n.anchors.home);
assert.equal(commuteEnds(n, [6, 7, 'commute_transit', 'home']).from, n.anchors.work);
assert.equal(commuteEnds({anchors:{...n.anchors, home:{lat:35,lon:129}}}, b), null);
assert.equal(createCommutePlanner(null, null)({ ...ends, minute: 510, day: 1 }), null);
assert.equal(plan({ from: {lat:NaN,lon:127}, to: ends.to, minute: 480, day: 1 }), null);
const uneven = { minute: 480, legs: [{ mode: 'rail', wait: 3, minutes: 20, offsets: [0, 2, 20], points: ['a','b','c'] }] };
assert.equal(commutePosition(uneven, 482).phase, 'wait');
assert.equal(commutePosition(uneven, 485).at, 'b', 'short first hop');
assert.equal(commutePosition(uneven, 495).at, 'c', 'nearer the other end of a long hop');

// Use a fixed pair of terminals with disjoint lines, then return after work.
const byName = name => stations.stations.find(s => s.name === name);
const a = byName('서울역'), z = byName('강남');
const stop = s => ({ lat: s.lat, lon: s.lon, id: s.id, label: s.name });
const trainOnly = createCommutePlanner(rail, null, table);
for (const [from, to, minute] of [[a,z,480], [z,a,1080]]) {
  const trip = trainOnly({ from: stop(from), to: stop(to), minute, day: 1 });
  const rides = trip.legs.filter(l => l.mode === 'rail');
  assert.ok(trip.estimated && rides.length >= 2 && trip.transfers === rides.length - 1);
  assert.ok(rides[0].wait >= 0 && rides[1].wait >= 4);
  assert.equal(rides[0].points[0].id, from.id);
  assert.equal(rides.at(-1).points.at(-1).id, to.id);
  assert.equal(rides[0].points.at(-1).id, rides[1].points[0].id);
  let clock = minute;
  for (const leg of trip.legs) {
    clock += leg.wait;
    if (leg.mode === 'rail') {
      assert.equal(leg.offsets.length, leg.points.length);
      assert.equal(leg.offsets[0], 0);
      assert.equal(leg.offsets.at(-1), leg.minutes);
      for (let i = 1; i < leg.points.length - 1; i++) {
        assert.equal(commutePosition(trip, clock + leg.offsets[i]).at.id, leg.points[i].id, 'published intermediate stop');
      }
    }
    clock += leg.minutes;
  }
  const elapsed = trip.legs.reduce((v, l) => v + l.wait + l.minutes, 0);
  assert.ok(Math.abs(elapsed - trip.minutes) < 1e-6);
  const now = minute + rides[0].wait + rides[0].minutes / 2;
  const pos = commutePosition(trip, now);
  assert.equal(pos.phase, 'ride');
  assert.ok(rides[0].points.includes(pos.at));
  const sample = { anchors: { home: from, work: to }, plan:[[minute / 60, minute / 60 + 2, 'commute_transit', 'work']] };
  const spawn = spotAt(sample, now / 60, null, trip);
  assert.equal(spawn.lat, pos.at.lat);
  assert.equal(spawn.lon, pos.at.lon);
  assert.equal(commutePosition(trip, minute + trip.minutes + .01).phase, 'arrived');
}
const after = trainOnly({from:stop(a),to:stop(z),minute:135,day:1});
assert.deepEqual(after.legs.map(l => l.mode), ['walk'], 'no phantom ride after last train');

// Starting on a relocated entrance must not send a commuter back to its
// survey coordinates. Sosa uses a secondary exit, not the station's first pin.
for (const [id, i] of [['changdong', 0], ['ov-028', 0], ['osm-355172827', 3]]) {
  const station = rail.stations.get(id);
  const [lat, lon] = station.exits[i], [dx, dz] = station.site.pins[i];
  const entrance = { lat: lat - dz / SEOUL_ORIGIN.kz, lon: lon + dx / SEOUL_ORIGIN.kx };
  for (const outbound of [true, false]) {
    const [from, to] = outbound ? [entrance, stop(a)] : [stop(a), entrance];
    const trip = trainOnly({ from, to, minute: 480, day: 1 });
    const walk = outbound ? trip.legs[0] : trip.legs.at(-1);
    const point = outbound ? walk.points.at(-1) : walk.points[0];
    assert.equal(point.id, id);
    assert.equal(walk.minutes, 0, station.name + ' entrance');
    assert.equal(point.lat, entrance.lat);
    assert.equal(point.lon, entrance.lon);
  }
}

// These terminals only exist as distinct stops on the expanded network.
// Two Yangpyeong stations share a name. The Gwangmyeong shuttle shares a
// line colour with the train to Seoksu but still needs a change at Geumcheon.
const station = (name, line) => capital.stations.find(s => s.name === name && s.lines.includes(line));
for (const [start, end, interchange] of [
  [station('양평', '5'), station('양평', '경의중앙')],
  [station('광명', '1'), station('석수', '1'), station('금천구청', '1')],
]) {
  assert.notEqual(start.id, end.id);
  for (const [from, to, minute] of [[start,end,480], [end,start,1080]]) {
    const trip = trainOnly({ from: stop(from), to: stop(to), minute, day: 1 });
    const rides = trip.legs.filter(l => l.mode === 'rail');
    assert.equal(trip.transfers, 1);
    assert.equal(rides.length, 2);
    assert.equal(rides[0].points[0].id, from.id);
    assert.equal(rides[1].points.at(-1).id, to.id);
    assert.equal(rides[0].points.at(-1).id, rides[1].points[0].id);
    assert.ok(rides[1].wait >= 4);
    if (interchange) assert.equal(rides[1].points[0].id, interchange.id);
    else assert.notEqual(rides[0].line, rides[1].line);
  }
}

// Sinchon rotary is within walking distance of both Sinchon and Sogang Univ.
// Replanning at the northbound 163 stop must keep both rail options.
const boarding = buses.stops.find(s => s.name === '광흥창역.서강동주민센터' && buses.arrivals(s, 480)
  .some(r => r.route.no === '163' && buses.stops[r.route.seq[r.index + 2]]?.name === '신촌로터리'));
const connection = plan({
  from: { stop: boarding.i, lat: 37.5665 - boarding.z / 110950, lon: 126.978 + boarding.x / 88237.38064104556 },
  to: stop(byName('디지털미디어시티')), minute: 480, day: 1,
});
const [feeder, metro] = connection.legs.filter(l => l.mode !== 'walk');
assert.equal(feeder.line, '163');
assert.equal(feeder.points.at(-1).label, '신촌로터리');
assert.equal(metro.points[0].id, station('서강대', '경의중앙').id);

// A bus boarding must follow seq, have a departure and use a concrete stop.
// Check both directions and the connecting ride, not a route-number string.
const rider = trips.filter(({n}) => n.displayName === '김승익');
assert.equal(rider.length, 2);
const modes = [];
for (const {ends, b} of rider) {
  const trip = plan({...ends, minute: b[0] * 60, day: 1});
  assert.ok(trip && trip.minutes > 0);
  const legs = trip.legs.filter(l => l.mode !== 'walk');
  modes.push(legs.map(l => l.mode));
  assert.equal(legs[0].mode, 'bus');
  const first = legs[0], seq = first.points.map(p => p.stop);
  const arrival = buses.arrivals(buses.stops[seq[0]], Math.ceil(trip.minute + trip.legs[0].minutes))
    .find(r => r.wait != null && r.route.no === first.line && seq.every((s, i) => r.route.seq[r.index + i] === s));
  assert.ok(arrival);
  assert.equal(first.minutes, buses.rideMinutes(arrival.route, arrival.index, arrival.index + seq.length - 1));
  assert.equal(first.offsets[0], 0);
  assert.equal(first.offsets.at(-1), first.minutes);
  assert.equal(first.offsets.length, seq.length);
  assert.equal(trip.legs.at(-1).points.at(-1).lat, ends.to.lat);
  assert.equal(trip.legs.at(-1).points.at(-1).lon, ends.to.lon);
}
assert.ok(modes.some(v => v.includes('rail')), 'bus to metro connection');

// Exercise the worker entry point with the same messages as the game. At
// 00:10 on Saturday the last trains still use Friday's timetable. At 08:00
// on that same date they use Saturday's. A bus request reuses the indexes.
{
  const fetch = globalThis.fetch, self = globalThis.self, replies = [], requests = [];
  try {
    globalThis.self = { postMessage: trip => replies.push(structuredClone(trip)) };
    globalThis.fetch = async url => {
      requests.push(url.href);
      return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) };
    };
    await import('../public/npc/commute-worker.js');
    const date = Date.parse('2026-11-28T08:00:00+09:00');
    const route = { from: stop(a), to: stop(z) };
    for (const [pair, minute, day, mode] of [[route, 10, 1, 'rail'], [route, 480, 2, 'rail'], [rider[1].ends, 480, 2, 'bus']]) {
      const data = { ...pair, minute, rain: false, date };
      await globalThis.self.onmessage({ data });
      const expected = plan({ ...data, day });
      assert.ok(expected.legs.some(l => l.mode === mode));
      assert.deepEqual(replies.splice(0), [expected]);
    }
    const files = ['subway-stations', 'seoul-bus-real', 'seoul-subway-real'];
    assert.deepEqual(requests.sort(), files.map(f => new URL('../public/data/' + f + '.json', import.meta.url).href).sort());
  } finally {
    globalThis.fetch = fetch;
    if (self === undefined) delete globalThis.self;
    else globalThis.self = self;
  }
}

// A trip can outlast the allotted commute. Follow its actual stop sequence
// across later activities without shifting those activities or inventing a
// trip on a cold start. Another departure supersedes the cached one.
{
  const queue = [], mock = { postMessage: m => queue.push(m), terminate() {} };
  const routes = createCommutes(() => mock);
  const ride = [8, 8.25, 'commute_transit', 'work'];
  const coffee = [8.25, 8.5, 'cafe_break', 'cafe'], shift = [8.5, 10, 'work_focus', 'work'];
  const schedule = [ride, coffee, shift], before = structuredClone(schedule);
  const commuter = { ...n, commute: 'transit', plan: schedule };
  const points = [n.anchors.home, {lat: 37.53, lon: 127}, n.anchors.work];
  const trip = { minute: 480, minutes: 45, legs: [{ mode: 'rail', wait: 2, minutes: 43, points, offsets: [0, 16, 43] }] };
  assert.equal(routes.position(commuter, shift, 8.5, false), null);
  assert.equal(queue.length, 0);
  const job = routes.slot(commuter, ride, false);
  assert.equal(routes.position(commuter, coffee, 8.25, false), null, 'worker pending');
  mock.onmessage({ data: trip });
  await job.promise;
  for (const [block, hour] of [[ride, 8.1], [coffee, 8.25], [shift, 8.5], [shift, 8.74]]) {
    assert.deepEqual(routes.position(commuter, block, hour, false), commutePosition(trip, hour * 60));
  }
  // A walker already on screen can receive the timetable after spawning.
  // The conversation must move off the previous place, then back to work.
  const actor = { npc: commuter, activity: 'social_chat', target: n.anchors.work, placeLabel: 'old' };
  const waiting = routes.position(commuter, ride, 8.01, false);
  updateCommuter(actor, waiting, ride);
  assert.equal(actor.commute, 'wait');
  assert.equal(actor.activity, 'commute_transit');
  assert.equal(actor.target, waiting.at);
  assert.equal(actor.placeLabel, waiting.at.label);
  const done = routes.position(commuter, shift, 8.75, false);
  assert.equal(done, null, 'arrived');
  updateCommuter(actor, done, shift);
  assert.equal(actor.commute, undefined);
  assert.equal(actor.activity, 'work_focus');
  assert.equal(actor.target, n.anchors.work);
  assert.equal(actor.placeLabel, n.anchors.work.label);
  assert.equal(routes.position(commuter, shift, 8.5, true).phase, 'ride', 'do not replan during a ride');
  assert.deepEqual(schedule, before);
  commuter.commute = 'car';
  assert.equal(routes.position(commuter, shift, 8.5, false), null);
  commuter.commute = 'transit';
  commuter.plan = [ride, [8.25, 8.5, 'commute_transit', 'home'], shift];
  assert.equal(routes.position(commuter, shift, 8.5, false), null);
  commuter.plan = [[...ride], coffee, shift];
  assert.equal(routes.position(commuter, shift, 8.5, false), null, 'new daily plan');
  commuter.plan = schedule;
  commuter.anchors = { ...n.anchors, work: { ...n.anchors.work } };
  assert.equal(routes.position(commuter, shift, 8.5, false), null, 'changed workplace');
  assert.equal(queue.length, 1);
  routes.dispose();
}

// Retire an idle worker without losing a passenger's trip. A new departure
// cancels retirement. Its deadline still cancels every request if it hangs.
{
  const workers = [], timers = new Map(), save = { setTimeout, clearTimeout };
  const routes = createCommutes(() => {
    const w = { postMessage() {}, terminate() { this.stopped = true; } };
    workers.push(w);
    return w;
  });
  globalThis.setTimeout = (fn, ms) => { const token = {}; timers.set(token, { fn, ms }); return token; };
  globalThis.clearTimeout = token => timers.delete(token);
  function expire() {
    assert.equal(timers.size, 1);
    const [{ fn, ms }] = timers.values();
    timers.clear();
    fn();
    return ms;
  }
  try {
    const cached = routes.slot(n, b, false);
    workers[0].onmessage({ data: after });
    assert.equal(await cached.promise, after);
    const second = routes.slot(trips[2].n, trips[2].b, false);
    assert.equal(workers.length, 1);
    assert.equal(timers.size, 1, 'a new lookup replaces the idle timeout');
    workers[0].onmessage({ data: after });
    assert.equal(await second.promise, after);
    assert.equal(expire(), 30000);
    assert.ok(workers[0].stopped);
    assert.equal(routes.slot(n, b, false), cached);
    assert.equal(workers.length, 1, 'a cache hit does not rebuild the index');
    const wet = routes.slot(n, b, true);
    assert.equal(workers.length, 2);
    workers[1].onmessage({ data: after });
    assert.equal(await wet.promise, after);
    const job = routes.slot(n, b, false), waiting = routes.slot(trips[4].n, trips[4].b, false);
    assert.equal(expire(), 15000);
    assert.ok(workers[1].stopped);
    assert.equal(await job.promise, null);
    assert.equal(await waiting.promise, null);
    assert.equal(routes.slot(n, b, true), null);
    assert.equal(timers.size, 0);
  } finally {
    routes.dispose();
    Object.assign(globalThis, save);
  }
}

// The worker is lazy. A selected citizen can jump the speculative queue.
// A late reply or a new forecast does not mutate another cached slot.
const messages = [], worker = { postMessage: m => messages.push(m), terminate() { this.done = true; } };
const client = createCommutes(() => worker);
assert.equal(client.slot(n, [11,12,'work_focus','work'], false), null);
// The Seoul timetable also covers nearby regional residents. The activity
// remains commute_transit even when their local routine specifies a car or walk.
const local = [[7,8,'commute_transit','shelter'], [8,17,'work_focus','work'], [17,18,'commute_transit','shelter']];
for (const commute of ['walk','car','transit']) {
  const citizen = { ...n, commute, plan: modeCommute(local, commute) };
  for (const i of [0,2]) {
    const block = citizen.plan[i];
    if (commute === 'transit') {
      assert.equal(commuteEnds(citizen, block).to, n.anchors[i ? 'home' : 'work']);
    } else {
      assert.equal(commuteEnds(citizen, block), null, commute);
      assert.equal(client.slot(citizen, block, false, true), null, commute);
    }
  }
}
assert.equal(messages.length, 0);
const first = client.slot(n,b,false);
assert.equal(first, client.slot(n,b,false));
n.commute = 'car';
assert.equal(client.slot(n,b,false), null, 'do not reuse a transit route for a driver');
delete n.commute;
assert.equal(messages.length, 1);
const pending = client.slot(trips[2].n, trips[2].b, false);
const player = client.slot(trips[4].n, trips[4].b, false);
assert.equal(player, client.slot(trips[4].n, trips[4].b, false, true));
worker.onmessage({data:after});
assert.equal(await first.promise, after);
assert.equal(messages[1].from.lat, trips[4].ends.from.lat);
assert.ok(!('uuid' in messages[1]) && !('displayName' in messages[1]));
const wet = client.slot(n,b,true);
assert.notEqual(first,wet);
client.dispose();
assert.ok(worker.done);
for (const job of [pending, player, wet]) assert.equal(await job.promise, null);
const fail = createCommutes(() => { throw Error('Worker unavailable'); });
assert.equal(await fail.slot(n,b,true).promise, null);
assert.equal(fail.slot(n,b,true), null);
console.log('[PASS] Seoul commute: ' + trips.length + ' duty directions, scheduled rail, feeder bus, reverse trip, off-hours and worker cache');
