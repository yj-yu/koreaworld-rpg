// A visit produces a reward event once per circuit, even across imports and route edits.
import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createTourCore } from '../public/journey/tour-core.js';
import { buildTours } from '../public/journey/tour-core.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { FOOD_DATA } from '../public/journey/food-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { applyInPlace, decode, encode, merge, validate } from '../public/journey/save-code.js';

const tours = buildTours({
  cities: CITY_DATA.cities, photo: PHOTO_DATA.cities, food: FOOD_DATA.cities,
  views: VIEW_DATA.views, tops: VIEW_TOP,
}, (lat,lon) => [lon * 88237, lat * 110950]);
const daegu = tours.find(t => t.id === '대구');
const busan = tours.find(t => t.id === '부산');
const visit = (game, s) => game.step(s.x, s.z, 123);
const state = {};
const game = createTourCore(tours, state);
const [a,b,c,d,e] = daegu.stops;
const [y] = busan.stops;
game.start(daegu.id);
assert.equal(visit(game, d).n, 1);
assert.equal(visit(game, b).n, 2);
assert.equal(game.start('missing'), null);
assert.equal(game.active, daegu);
game.start(daegu.id);
assert.equal(game.next().stop.name, c.name);
game.stop();
game.stop();
assert.equal(game.active, null);
assert.equal(visit(game, c), null);
assert.deepEqual(state.tour.paused, { [daegu.id]: [d.name, b.name] });
game.progress(daegu.id).pop();
assert.deepEqual(game.progress(daegu.id), [d.name, b.name]);
game.start(busan.id);
visit(game, y);
game.start(daegu.id);
assert.deepEqual(game.got, [3,1]);
assert.deepEqual(game.progress(busan.id), [y.name]);
assert.equal(visit(game, b), null);
assert.equal(visit(game, d), null);

for (const compress of [false,true]) {
  const data = (await decode(await encode(state, {compress}))).data;
  assert.deepEqual(data.tour, state.tour);
  const edited = { id:daegu.id, stops:[d,e,c,b,a] };
  const resumed = createTourCore([edited,busan], data);
  assert.deepEqual(resumed.got, [0,3]);
  assert.equal(resumed.next().stop.name, a.name);
  assert.equal(visit(resumed, b), null);
  visit(resumed, a);
  visit(resumed, e);
  assert.equal(visit(resumed, c).done, true);
  assert.equal(visit(resumed, c), null);
  assert.equal(data.tour.done[daegu.id], 123);
  assert.deepEqual(resumed.progress(daegu.id), []);
  resumed.start(daegu.id);
  assert.deepEqual(resumed.got, [], 'a new lap starts after completion');
  resumed.stop();
  assert.deepEqual(Object.keys(data.tour.paused), [busan.id]);
}

// Editing the itinerary must drop deleted stops without awarding new ones.
const stale = { tour: { paused: {
  [daegu.id]: [a.name, a.name, d.name, 'removed'],
  [busan.id]: 'bad', missing: [b.name],
} } };
const edited = { id:daegu.id, stops:[b,d,c] };
const migrated = createTourCore([edited,busan], stale);
assert.deepEqual(migrated.saved.paused, { [daegu.id]: [d.name] });
migrated.start(daegu.id);
assert.deepEqual(migrated.got, [1]);
assert.equal(migrated.next().stop.name, c.name);

// Imports replace records held by the running game. Preserve the local active
// trip, and retain the other device's interrupted trip in its own city.
const incoming = {};
const other = createTourCore(tours, incoming);
other.start(busan.id);
visit(other,y);
visit(other,busan.stops[1]);
const combined = merge(state, incoming);
assert.equal(combined.tour.active.id, daegu.id);
assert.equal(combined.tour.paused[busan.id].length, 2);
assert.equal(game.progress(busan.id).length, 1);
applyInPlace(state, combined);
assert.equal(game.progress(busan.id).length, 2);
applyInPlace(state, structuredClone(incoming));
assert.equal(game.active, busan);
assert.equal(game.next().i, 2);
applyInPlace(state, {});
assert.equal(game.active, null);
assert.deepEqual(game.got, []);
assert.deepEqual(game.saved.done, {});
assert.deepEqual(game.saved.paused, undefined);

for (const tour of [
  { paused: { x: [1] } },
  { paused: { x: ['one','one'] } },
  { paused: { x: ['a','b','c','d','e'] } },
  { paused: { constructor: ['a'] } },
  { active: { id:'a', got:[2], order:['a','b'] } },
  { active: { id:'a', got:[0] }, paused:{ a:['x'] } },
]) assert.throws(() => validate({tour}), {code:'schema'});

// Merge never finishes a loop from complementary visits on two devices.
const one = { tour: { active: null, paused: { [daegu.id]: [a.name,b.name] } } };
const two = { tour: { active: null, paused: { [daegu.id]: [e.name,c.name,d.name] } } };
const richer = merge(one,two);
const legacyTrip = { tour: { active: { id: daegu.id, got: [0] } } };
for (const pair of [[legacyTrip, two], [two, legacyTrip]]) {
  const imported = merge(...pair, tours);
  assert.deepEqual(createTourCore(tours, imported).progress(daegu.id), [e.name,c.name,d.name]);
}
assert.deepEqual(legacyTrip.tour.active, { id: daegu.id, got: [0] });
assert.deepEqual(richer.tour.paused[daegu.id], [e.name,c.name,d.name]);
assert.deepEqual(richer.tour.done, {});
const tie = merge(one, {tour:{ paused:{ [daegu.id]:[c.name,d.name] } }});
assert.deepEqual(tie.tour.paused[daegu.id], [a.name,b.name]);
const running = {tour:{active:{id:daegu.id,order:[d.name,b.name,c.name,e.name,a.name],got:[1]}}};
assert.deepEqual(merge(running,two).tour.active.got, [3,2,0]);

// The retry button can still be visible during an initial load. Share
// the read only for that save, including on a single-use district walk.
for (const prefix of ['district:', 'district:walk:']) {
  const id = prefix + '경북 울릉군';
  const route = { id, stops: [a, b, c] };
  const lap = i => ({ tour: {
    active: { id, order: route.stops.map(s => s.name), got: [i] },
    done: { '경북 울릉군': 123 },
  } });
  const data = lap(0), reads = [];
  const core = createTourCore([], data, key => {
    assert.equal(key, id);
    return new Promise((resolve, reject) => reads.push({ resolve, reject }));
  });
  const first = core.restore();
  assert.equal(core.restore(), first);
  assert.equal(reads.length, 1);
  applyInPlace(data, lap(1));
  const second = core.restore();
  assert.notEqual(second, first);
  assert.equal(reads.length, 2);
  reads[0].resolve(route);
  await first;
  assert.equal(core.restore(), second);
  assert.deepEqual(core.pending.got, [1]);
  reads[1].reject(Error('offline'));
  await second;
  assert.deepEqual(core.pending.got, [1]);
  const retry = core.restore();
  assert.equal(core.restore(), retry);
  assert.equal(reads.length, 3);
  reads[2].resolve(route);
  await retry;
  assert.equal(core.active, route);
  assert.equal(core.next().i, 2);
  assert.deepEqual(core.got, [1]);
  core.stop();
  assert.deepEqual(core.progress(id), [b.name]);
}

// Worst case in a normal save: each city stopped with one stop still unvisited.
const all = {};
const maximum = createTourCore(tours, all);
for (const t of tours) {
  maximum.start(t.id);
  for (const s of t.stops.slice(0,-1)) visit(maximum,s);
}
maximum.stop();
const bytes = new TextEncoder().encode(JSON.stringify(all.tour)).length;
assert.ok(bytes < 32*1024);
const restored = createTourCore(tours, (await decode(await encode(all))).data);
for (const t of tours) {
  restored.start(t.id);
  assert.equal(restored.next().i, t.stops.length-1);
  assert.equal(visit(restored,t.stops.at(-1)).done, true);
}
assert.deepEqual(restored.saved.paused, undefined);
assert.equal(Object.keys(restored.saved.done).length, tours.length);

// A device still following an older timetable must not erase a valid
// run on another device. Intercity stops must be reached in order.
{
  const id = 'district:link:경북 안동시 ↔ 경북 예천군';
  const done = { 'district:walk:경북 안동시': 123 };
  const stops = [a,b,c,d,e];
  const order = stops.map(s => s.name);
  const route = { id, stops };
  const lap = got => ({ tour: { done, active: { id, order, got } } });
  const pause = indices => ({ tour: { done, paused: { [id]: indices.map(i => order[i]) } } });
  for (const [current, otherStops, expected] of [
    [[0], [1,0], [0]],
    [[0], [0,1,3,2], [0,1]],
    [[0,1], [0,2,1], [0,1]],
    [[0,2,1], [0,1], [0,1]],
    [[], [0,1,2,3], [0,1,2,3]],
  ]) {
    for (const pair of [[lap(current),pause(otherStops)], [pause(otherStops),lap(current)]]) {
      const data = (await decode(await encode(merge(...pair)))).data;
      const trip = createTourCore([],data,async () => route);
      await trip.restore();
      assert.deepEqual(trip.got,expected);
      assert.equal(trip.next().i,expected.length);
      assert.equal(trip.saved.done[id],undefined);
      for (const stop of stops.slice(expected.length)) assert.ok(visit(trip,stop));
      assert.ok(trip.saved.done[id]);
      assert.equal(trip.start(id,route),null);
    }
  }

  // Neither a stale response nor a newly earned completion stamp can
  // attach the wrong itinerary during asynchronous restoration.
  const data = lap([0]);
  let resolve;
  const trip = createTourCore([],data,() => new Promise(r => { resolve = r; }));
  const first = trip.restore();
  resolve({ ...route, id: 'district:walk:경북 안동시' });
  await first;
  assert.equal(trip.active,null);
  assert.equal(trip.pending.id,id);
  const retry = trip.restore();
  data.tour.done = { ...done, [id]: 456 };
  resolve(route);
  await retry;
  assert.equal(trip.active,null);
  assert.equal(trip.pending,null);
  assert.equal(trip.saved.done[id],456);
}
console.log('Tour pause, resume, order migration, merge, and in-place import passed', tours.length, bytes);
