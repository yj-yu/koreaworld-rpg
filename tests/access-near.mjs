// Offline amenity queries. No browser, fetch, model data or local clock needed.
import assert from 'node:assert/strict';
import { nearby, nearestForRoute, routeFacilities } from '../public/journey/regional-pass/access/near.js';

const district = 'q42109';
const centre = [38.2083, 128.5911];
const latStep = 180 / (6371008.8 * Math.PI);
const at = (kind, name, north, id = district) => Object.freeze([
  id, kind, name, centre[0] + north * latStep, centre[1],
]);
const distance = (value, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(value - expected) < tolerance, value + ' vs ' + expected);
const query = (rows, options) => nearby(rows, district, ...centre, options);
const stop = north => Object.freeze(['지점', 'Stop', centre[0] + north * latStep, centre[1]]);
const journey = (...stops) => Object.freeze({ district, stops: Object.freeze(stops) });

// Interleave kinds, counties and repeated names. Only the three closest
// matches of each kind survive, including the point exactly at the cutoff.
const rows = Object.freeze([
  at('parking', '해변 주차장', 1300),
  at('parking', '공영 주차장', 200),
  at('library', '도서관', 2000),
  at('info', '안내소', -350),
  at('parking', '환승 주차장', 600),
  at('parking', '시장 주차장', 100),
  at('toilet', '화장실', 0),
  at('toilet', '경계 밖', 2000.0005),
  at('library', '도서관', 1, 'q50209'),
]);
const all = query(rows);
assert.deepEqual(all.map(r => r.name), [
  '화장실', '시장 주차장', '공영 주차장', '안내소', '환승 주차장', '도서관',
]);
distance(all.at(-1).metres, 2000);
assert.equal(all[3].bearing, 180);
assert.deepEqual(query(rows, { radius: 0 }), [{
  kind: 'toilet', name: '화장실', lat: centre[0], lon: centre[1], metres: 0, bearing: 0,
}]);
assert.deepEqual(query(rows, { kind: 'library' }), [all.at(-1)]);
assert.deepEqual(query(rows, { kind: 'parking', limit: 2 }), all.slice(1, 3));
assert.deepEqual(query(rows, { limit: 1 }), [all[0], all[1], all[3], all[5]]);
assert.deepEqual(query(rows, { limit: 1000000 }), all);
assert.equal(query(rows, { radius: 1999.9999 }).length, 5);
assert.equal(query(rows, { radius: 2001 }).length, 7);
all[1].name = 'mutated result';
assert.equal(query(rows)[1].name, '시장 주차장');

// For equal distances the source order is the last tiebreaker, even when
// splitting a tie would put a later kind ahead in the internal grouping.
const tied = ['info', 'library', 'parking', 'info', 'parking', 'info', 'info']
  .map((kind, i) => at(kind, String(i), 7));
assert.deepEqual(query(tied).map(p => p.name), ['0', '1', '2', '3', '4', '5']);
assert.deepEqual(query(tied, { limit: 1 }).map(p => p.name), ['0', '1', '2']);

// Invalid input fails closed. No coordinate, district or name coercion.
for (const value of [null, undefined, {}, 23, 'garbage']) {
  assert.deepEqual(query(value), []);
  assert.equal(nearestForRoute(rows, value, 'parking'), null);
}
for (const id of [null, undefined, '', '  ', {}, 0]) {
  const bad = [at('parking', 'invalid', 0, id)];
  assert.deepEqual(nearby(bad, id, ...centre), []);
  assert.equal(nearestForRoute(bad, { district: id, stops: [stop(0)] }, 'parking'), null);
}
for (const kind of ['unknown', 'constructor', '__proto__', '', null, 1]) {
  assert.deepEqual(query(rows, { kind }), []);
  assert.equal(nearestForRoute(rows, journey(stop(0)), kind), null);
}
for (const limit of [-1, 0, 0.9, Infinity, NaN, '2']) assert.deepEqual(query(rows, { limit }), []);
for (const radius of [-1, Infinity, NaN, '5']) assert.deepEqual(query(rows, { radius }), []);
const invalid = [null, {}, [], ['x'], at('cafe', 'x', 0), at('info', '  ', 0), at('info', false, 0)];
for (const [lat, lon] of [[NaN, 0], [0, NaN], [Infinity, 0], [-91, 0], [0, 181],
  [90.01, 0], [0, -180.1], [null, 0], ['38', 128], [0, undefined]]) {
  const row = [district, 'info', 'invalid', lat, lon];
  invalid.push(row);
  assert.deepEqual(nearby([row], district, lat, lon), []);
  assert.deepEqual(nearby([row], district, 0, 0, { radius: 30000000 }), []);
}
assert.deepEqual(query(invalid), []);
assert.equal(nearestForRoute(invalid, journey(stop(0)), 'info'), null);

// Use meridians, the equator and both sides of the antimeridian to catch
// reversed axes, planar distance and bearing measured counterclockwise.
function vector(a, b, lat, lon) {
  const [point] = nearby([[district, 'parking', 'pin', lat, lon]], district, a, b,
    { radius: 21000000 });
  assert.ok(point.bearing >= 0 && point.bearing < 360);
  assert.ok(Number.isFinite(point.metres));
  return point;
}
for (const [lat, lon, bearing] of [[1, 0, 0], [0, 1, 90], [-1, 0, 180], [0, -1, 270]]) {
  const p = vector(0, 0, lat, lon);
  distance(p.metres, 1 / latStep);
  distance(p.bearing, bearing);
}
distance(vector(0, 179.999, 0, -179.999).metres, .002 / latStep);
distance(vector(0, -179.999, 0, 179.999).bearing, 270);
assert.equal(vector(25, 180, 25, -180).metres, 0);
assert.equal(vector(90, 0, 90, 160).metres, 0);
distance(vector(0, 0, 0, 180).metres, Math.PI * 6371008.8);
distance(vector(89.999, 0, 89.999, 180).metres, .002 / latStep);
assert.equal(vector(-90, 0, -90, -37).bearing, 0);
assert.ok(vector(38, 128, 38, 128.001).metres < vector(0, 0, 0, .001).metres);

// The best route stop need not be first. Input remains immutable. A valid
// match behind an invalid stop keeps its index in the original itinerary.
const route = journey(stop(550), stop(160), stop(99.75));
const chosen = nearestForRoute(rows, route, 'parking');
assert.equal(chosen.index, 2);
distance(chosen.metres, .25);
assert.equal(chosen.bearing, 0);
assert.equal(chosen.name, '시장 주차장');
assert.deepEqual(chosen, { ...nearby(rows, district, ...route.stops[2].slice(2), { kind: 'parking' })[0], index: 2 });
const mixed = journey(null, [], ['invalid', 'invalid', '0', 0], stop(100));
assert.equal(nearestForRoute(rows, mixed, 'parking').index, 3);
assert.equal(nearestForRoute(rows, journey(), 'parking'), null);
assert.equal(nearestForRoute(rows, journey(stop(0)), 'library').name, '도서관');
assert.equal(nearestForRoute(rows, journey(stop(-1)), 'library'), null);
assert.equal(nearestForRoute([at('info', 'midpoint', 0)], journey(stop(-3000), stop(3000)), 'info'), null);
const reverse = [at('info', 'second', 10), at('info', 'first', 0), at('info', 'also first', 0)];
const same = nearestForRoute(reverse, journey(stop(0), stop(10)), 'info');
assert.equal(same.index, 0);
assert.equal(same.name, 'first');
assert.equal(same.metres, 0);
assert.equal(nearestForRoute(tied, journey(stop(0), stop(0)), 'info').name, '0');

// When two different rows hit two stops exactly, the earlier stop wins
// even if its row was stored later. Malformed stops retain their indices.
{
  const stops = journey(null, stop(0), stop(600));
  const input = Object.freeze([
    at('library', 'later stop', 600),
    at('library', 'first stop', 0),
    at('library', 'same location', 0),
    at('info', 'outside', 2700),
    at('toilet', 'other district', 0, 'q00000'),
    at('parking', 'car park', 140),
    at('toilet', 'toilet', 610),
    [district, 'info', 'bad coordinate', null, 128],
  ]);
  let reads = 0;
  const counted = new Proxy(input, {get(target, key) {
    if (/^\d+$/.test(String(key))) reads++;
    return target[key];
  }});
  const all = routeFacilities(counted, stops);
  assert.equal(reads, input.length, 'one pass across all kinds');
  assert.deepEqual(all.map(r => [r.kind, r.name, r.index]), [
    ['parking', 'car park', 1], ['toilet', 'toilet', 2], ['library', 'first stop', 1]
  ]);
  assert.deepEqual(routeFacilities(input, journey()), []);
  assert.deepEqual(routeFacilities(input, null), []);
  assert.deepEqual(routeFacilities(input, stops, 'unknown'), []);
  assert.deepEqual(routeFacilities(input, journey(null, undefined)), []);
}

console.log('[PASS] amenity lookup: four kinds, radius, direction, ties, bad records and route selection');
