// Cross-check that tile reconstruction respects one-way declarations in
// the source documents, service-day minutes and passenger-only sequences.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCoach } from '../tools/intermodal/coach.mjs';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
const ix = read('public/bus/coach/index.json');
const { stops, trips, source } = buildCoach();
assert.deepEqual(stops, ix.s);
assert.match(source, /CC BY-SA 4.0/);
assert.match(source, /15067528/);
assert.match(source, /ODbL/);
const names = sequence => sequence.map(i => stops[i][0]);
const oneWay = new Set();
for (const kind of ['highway', 'intercity', 'airport']) {
  const data = read('data/bus/coach/' + kind + '.json');
  for (const r of data.routes) {
    if (r.one) oneWay.add(JSON.stringify(r.stops.map(i => data.stops[i][1])));
  }
}
assert.ok(oneWay.size > 0);

// Two timetable identifiers serve Taein. The source previously located
// the express terminal at Sintaein (TSB309001205), over 6 km away.
{
  const directory = read('public/data/intermodal/directory.json');
  const ids = name => directory.stops.flatMap(([label], i) => label === name ? [i] : []);
  const taein = ids('태인'), sintaein = ids('신태인');
  const linked = (a, b) => directory.walks.some(([i, j]) =>
    (i === a && j === b) || (i === b && j === a));
  assert.equal(taein.length, 2, 'retain both passenger identifiers');
  assert.ok(linked(...taein), 'Taein services share a walkable transfer');
  const bay = sintaein.find(i => i < stops.length);
  const station = sintaein.find(i => i >= stops.length);
  assert.ok(linked(bay, station), 'keep the real Sintaein rail connection');
  for (const i of taein) {
    assert.equal(linked(i, bay), false);
    assert.equal(linked(i, station), false);
  }
}

// Construct the independently expected departure counts by directed stop
// pattern. A reverse service needs its own entry or a two-way declaration.
const expected = new Map(), actual = new Map();
const add = (counts, key, n) => counts.set(key, (counts.get(key) || 0) + n);
let single = 0;
for (const [, , sequence, , day] of ix.r) {
  const runs = day.length === 3 ? day[2] : day.length - Number(day.at(-1) === -1);
  add(expected, sequence.join(','), runs);
  if (oneWay.has(JSON.stringify(names(sequence)))) single++;
  else add(expected, [...sequence].reverse().join(','), runs);
}
assert.equal(single, oneWay.size);

const sample = new Map();
for (const trip of trips) {
  assert.equal(trip.days, 127);
  assert.equal(trip.estimated, true);
  assert.equal(trip.travelEstimated, true);
  assert.equal(typeof trip.departureEstimated, 'boolean');
  let previous = -1;
  const ids = [];
  for (const [id, arrival, departure] of trip.calls) {
    assert.ok(stops[id] && Number.isInteger(arrival) && Number.isInteger(departure));
    assert.ok(previous < arrival && arrival <= departure);
    previous = departure;
    ids.push(id);
  }
  assert.ok(ids.length >= 2);
  add(actual, ids.join(','), 1);
  const path = names(ids).join('>');
  if (!sample.has(path)) sample.set(path, []);
  sample.get(path).push(trip);
}
assert.deepEqual(actual, expected);

const times = path => sample.get(path).map(t => t.calls[0][2]);
// The former Cheongju North stop is at the university, not at either
// of the namesake Mungyeong platforms within walking range of Jeomchon.
for (const [destination, minutes] of [
  ['단양', [465, 757, 1059]], ['매포>단양', [550, 790]], ['점촌', [712]]
]) {
  const path = '청주>청주대>' + destination;
  assert.deepEqual(times(path), minutes);
  assert.deepEqual(times(path.split('>').reverse().join('>')), minutes);
  assert.ok(!sample.has('청주>북부정류장>' + destination));
}
assert.deepEqual(times('안양>강릉'), [520, 610, 710, 810, 910, 1010, 1120]);
assert.ok(!sample.has('강릉>안양'));
assert.deepEqual(times('개양>동서울'), [600, 790, 960], 'ignore the three-run sentinel');
assert.ok(sample.get('개양>동서울').every(t => !t.departureEstimated));
assert.ok(sample.get('동서울>개양').every(t => t.departureEstimated));
const overnight = sample.get('김해>장유>선산휴게소>서울경부');
assert.equal(overnight.at(-1).calls[0][2], 1500, '25:00 must not become 01:00');
assert.ok(overnight.at(-1).calls.at(-1)[1] > 1500);
assert.ok(overnight.slice(1, -1).every(t => t.departureEstimated));
assert.ok(overnight.every(t => t.calls.length === 4), 'no boarding on highway guide points');
console.log('[PASS] coach stop sequences, timing and direction', { stops: stops.length, departures: trips.length, single });
