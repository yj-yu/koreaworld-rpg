import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TILE, joinCoach, remainingCoachCalls, replaceRideRoute} from '../public/traffic-ext/bus-net.js';

const get = name => JSON.parse(readFileSync(new URL('../public/bus/coach/' + name + '.json', import.meta.url)));
const ix = get('index'), tiles = new Map(ix.t.map(k => [k, get('t_' + k)]));
const routes = joinCoach(ix, tiles.values());
const streamed = new Set();

// Replay actual 9 km ride windows, including other stops in adjacent tiles.
function local(route, p) {
  const near = [];
  for (let x = Math.floor((p.x-9000)/TILE); x <= Math.floor((p.x+9000)/TILE); x++) {
    for (let z = Math.floor((p.z-9000)/TILE); z <= Math.floor((p.z+9000)/TILE); z++) {
      const tile = tiles.get(x + '_' + z);
      if (tile) near.push(tile);
    }
  }
  return joinCoach(ix, near, {ride:route.id}).get(route.id);
}
const tags = {}, origins = new Set();
let intermediate = 0, outside = 0, affected = 0;

// A tile is evicted beyond 2.5 tile widths from its centre. A further
// half diagonal guarantees the named stop is gone regardless of the
// player's direction. Leave another 340 metres for rounding.
const distant = Math.ceil((2.5 + Math.SQRT1_2) * TILE / 1000) * 1000;
for (const r of routes.values()) {
  const names = r.calls.map(i => ix.s[i][0]);
  assert.equal(new Set(names).size, names.length, r.id + ' ambiguous call');
  const stops = r.stops.filter(s => !s.via);
  assert.deepEqual(stops.map(s => s.name), names);
  let first = false, middle = false;
  const ride = {r, d: -31};
  assert.equal(remainingCoachCalls(ride,ix).length, names.length);
  for (const [i, stop] of stops.entries()) {
    // In a newly loaded area the last call may be the only one nearby.
    replaceRideRoute(ride, {...r, stops:[stop]}, ix);
    ride.d = stop.d;
    const ahead = remainingCoachCalls(ride,ix);
    assert.deepEqual(ahead.map(s => s.name), names.slice(i + 1));
    if (i === stops.length - 1) continue;
    const next = stops[i + 1];
    const p = r.stops.find(q => q.via && q.i > stop.i && q.i < next.i &&
      stops.every(s => s.i > stop.i || Math.hypot(s.x-q.x, s.z-q.z) > distant));
    if (!p) continue;
    const key = r.kind + (i ? '-middle' : '-origin');
    if (!streamed.has(key)) {
      const before = local(r, stop), after = local(r, p);
      assert.ok(before.stops.some(s => !s.via && s.name === stop.name));
      assert.ok(!after.stops.some(s => !s.via && s.d <= p.d + 30));
      const onBoard = {r:before, d:p.d};
      replaceRideRoute(onBoard, after, ix);
      assert.deepEqual(remainingCoachCalls(onBoard, ix), remainingCoachCalls({r, d:p.d}, ix));
      streamed.add(key);
    }
    if (i > 0) middle = true;
    first = true;
    const window = {...r, stops:[p]};
    replaceRideRoute(ride, window, ix);
    ride.d = p.d;
    // No old tile references or historical stop arrays on the vehicle.
    assert.deepEqual(Object.keys(ride).sort(), ['d','nextCall','r']);
    assert.ok(ride.r === window);
    const now = remainingCoachCalls(ride,ix);
    assert.deepEqual(now.map(s => s.name), names.slice(i + 1));
    assert.ok(now.every((s,j) => s.km <= ahead[j].km && s.km >= 0));
    // A second refresh with no calls must not roll progress back.
    replaceRideRoute(ride, {...window, stops:[]}, ix);
    replaceRideRoute(ride, null, ix);
    assert.deepEqual(remainingCoachCalls(ride,ix), now);
    // Old stop data may be streamed back in on a winding road.
    replaceRideRoute(ride, r, ix);
    assert.deepEqual(remainingCoachCalls(ride,ix), now);
  }
  if (first) {
    affected++;
    tags[r.kind] = (tags[r.kind] || 0) + 1;
    origins.add(r.calls[0]);
    if (Math.abs(stops[0].x) >= 26000 || Math.abs(stops[0].z) >= 26000) outside++;
  }
  if (middle) intermediate++;
  // Reusing a vehicle must not hide the first call of its next trip.
  const reset = {...r, id:'new-trip', stops:[]};
  replaceRideRoute(ride, reset, ix);
  assert.equal(remainingCoachCalls(ride,ix).length, names.length);
}
assert.ok(affected > 5000 && intermediate > 800 && origins.size > 300);
assert.ok(streamed.size >= 4);
assert.ok(tags.highway && tags.intercity && tags.airport);
console.log('PASS streamed coach destinations', {routes:routes.size, affected, intermediate, outside, origins:origins.size, tags, streamed});
