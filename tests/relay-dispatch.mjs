import assert from 'node:assert/strict';
import { recommend, tripStats, serviceRecord } from '../public/journey/regional-pass/relay/dispatch.js';

const stop = (lat, lon) => Object.freeze(['우체국', 'Post office', lat, lon]);
const route = (id, district, ...stops) => Object.freeze({
  id: 'rel-' + id, district, name: '배달', en: 'Delivery', stops: Object.freeze(stops),
});
const ids = rows => rows.map(row => row.id);
const day = '2026-12-27';
const origin = Object.freeze([35, 128]);
const a = route('a', 'A', stop(35,128), stop(35.2,128));
const b = route('b', 'A', stop(35.01,128), stop(35.04,128));
const c = route('c', 'B', stop(37.5,129), stop(37.51,129));
const d = route('d', 'C', stop(33.5,126.5), stop(33.54,126.5));
const routes = Object.freeze([b,d,a,c]);
const done = new Set([a.id, c.id, 'rel-retired']);

// Distances use the entire path, including returns. The route is not
// implicitly closed, and co-located counters are valid individual stops.
const there = stop(0, 1), here = stop(0, 0);
const run = route('round','D', here, there, there, here);
const { km, legs } = tripStats(run);
assert(Math.abs(legs[0] - 111.19508) < .00001);
assert.equal(legs[1], 0);
assert.equal(legs[2], legs[0]);
assert.equal(km, 2 * legs[0]);
assert(Math.abs(tripStats(route('date','D',stop(0,179.5),stop(0,-179.5))).km - legs[0]) < 1e-8);
assert(Number.isFinite(tripStats(route('far','D',here,stop(0,180))).km));
assert(tripStats(route('parallel','D',stop(60,0),stop(60,1))).km < 56);

assert.deepEqual(recommend(routes, { origin }), [a,b,d,c]);
assert.deepEqual(recommend(routes, { origin, done, limit: 3 }), [b,d,a]);
assert.deepEqual(recommend(routes, { mode: 'short' }), [c,b,d,a]);
assert.deepEqual(recommend(routes, { mode: 'short', done }), [b,d,c,a]);
assert.deepEqual(recommend(routes, { origin: null }), [c,b,d,a]);
assert.deepEqual(recommend([route('z','X',...a.stops),a], { origin })[0], a);

// The same date gives the same deliveries even after a different bundle
// finishes loading first, without disturbing the player's route log.
const daily = { day, mode: 'daily', limit: 3 };
const today = recommend(routes, daily);
assert.deepEqual(recommend([...routes].reverse(), daily), today);
assert.deepEqual(recommend(routes, { day, origin: null, limit: 3 }), today);
assert.deepEqual(recommend(routes, { day, origin: [NaN,128], limit: 3 }), today);
assert.equal(new Set(today.map(r => r.district)).size, 3);
assert.equal(new Set(ids(recommend(routes, { day, mode:'daily' }))).size, 4);
const week = new Set();
for (let i = 1; i <= 7; i++) {
  const board = recommend(routes, { ...daily, day: '2027-01-0' + i });
  week.add(ids(board).join());
}
assert(week.size > 1);
assert.deepEqual(new Set(recommend(routes, { ...daily, done, limit:2 })), new Set([b,d]));
const all = new Set(ids(routes));
assert.deepEqual(recommend(routes, { ...daily, done: all }), today);
assert.deepEqual(recommend([a,b,a,b], { ...daily, limit: 6 }).length, 2);

const incomplete = route('bad','D', here, there, stop(NaN, 1), here);
for (const invalid of [null, {}, incomplete, route('one','D',here), route('lon','E',here,stop(0,181))]) {
  assert.deepEqual(tripStats(invalid), {km:0, legs:[]});
  assert.deepEqual(recommend([invalid]), []);
}
for (const limit of [0, -1, NaN, Infinity]) assert.deepEqual(recommend(routes,{limit}), []);
assert.equal(recommend(routes, {limit:1.9}).length, 1);
assert.deepEqual(serviceRecord([], done), { completed:0, total:0, km:0, districts:0 });
assert.deepEqual(serviceRecord([...routes, a, incomplete], done), {
  completed:2, total:4, km:tripStats(a).km + tripStats(c).km, districts:2,
});
assert.equal(serviceRecord(routes, all).districts, 3);
assert.deepEqual([...done], ['rel-a','rel-c','rel-retired']);
console.log('PASS postal distances, priority, Korean calendar rotation, replays and service totals');
