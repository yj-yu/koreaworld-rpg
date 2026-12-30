import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { insertRide, rankPairs } from '../public/app-ext/regional/access/link-pairs.js';
import { separation } from '../public/app-ext/regional/access/plan.js';
import { trainStop } from '../public/app-ext/regional/access/rail-data.js';
import { stations, trainsBetween, visitDay } from '../public/app-ext/regional/access/rail-pairs.js';
import { railGuide } from '../public/app-ext/regional/access/rail.js';
import { trainGuide } from '../public/app-ext/regional/access/train-guide.js';

const read = key => readFileSync(new URL('../public/korea/rail-links/' + key, import.meta.url));
const graph = stations(JSON.parse(read('direct.json')));
const pins = graph.places.map(trainStop);
const monday = 1;
const unfiltered = (a, b) => rankPairs(graph.places, a, b,
  (i, visit) => visitDay(graph.rows[i], monday, visit));
const kerbs = p => [pins[p.from], pins[p.to]];

test('nearby station pairs keep their insertable choices in the same order', t => {
  let legs = 0, invalid = 0, refilled = 0, recovered = 0;
  for (const a of pins) for (const b of pins) {
    const distance = separation(a, b);
    if (distance < 2000 || distance > 30000) continue;
    legs++;
    const old = unfiltered(a, b);
    const usable = old.filter(p => {
      try {
        insertRide([a, b], 0, kerbs(p));
        return true;
      } catch (error) {
        assert.equal(error.message, 'Repeated stop');
        return false;
      }
    });
    const next = trainsBetween(graph, monday, a, b);
    assert.deepEqual(next.slice(0, usable.length), usable);
    assert.ok(next.length <= 8);
    invalid += old.length - usable.length;
    for (const p of next.slice(usable.length)) {
      assert.ok(!old.some(r => r.from === p.from && r.to === p.to));
      insertRide([a, b], 0, kerbs(p));
      recovered++;
    }
    if (next.length > usable.length) refilled++;
  }
  assert.ok(invalid && refilled && recovered);
  t.diagnostic(JSON.stringify({ legs, invalid, refilled, recovered }));
});

// In each itinerary every previously listed pair boarded at the first
// station, which the traveller had already visited before this leg.
for (const [prev, from, to, board, leave] of [
  ['영주역', '봉화역', '부발역', '풍기역', '양평역'],
  ['동백산역', '철암역', '부발역', '태백역', '양평역'],
  ['동대구역', '대구역', '승부역', '하양역', '승부역']
]) {
  test(from + ' to ' + to + ' no longer requires returning to ' + prev, async t => {
    const stops = [prev, from, to].map(name => pins.find(row => row[0] === name).slice());
    stops[0][1] = '기차역, 경유지';
    const blocked = unfiltered(stops[1], stops[2]);
    assert.equal(blocked.length, 8);
    for (const p of blocked) assert.throws(() => insertRide(stops, 1, kerbs(p)), /Repeated stop/);
    const context = { signal: new AbortController().signal, enN: name => name };
    const requests = [];
    t.mock.method(globalThis, 'fetch', async url => {
      const key = url.pathname.split('/').pop();
      requests.push(key);
      return new Response(read(key));
    });
    const list = await trainGuide('trainleg', '1', { stops }, context);
    assert.deepEqual(requests, ['direct.json']);
    const best = list.access.results[0];
    assert.deepEqual(kerbs(best).map(s => s[0]), [board, leave]);
    for (const p of list.access.results) insertRide(stops, 1, kerbs(p));
    const detail = await trainGuide('trainpair', '0', list.access, context);
    assert.match(detail.head, /access:trainadd/);
    const itinerary = await trainGuide('trainadd', '', detail.access, context);
    assert.deepEqual(itinerary.access.stops, insertRide(stops, 1, kerbs(best)));
    assert.equal(requests.length, 2);
  });
}

test('retain unrelated pins, same-name stations elsewhere, and the inclusive 30 km edge', () => {
  const data = stations({
    v: 1, places: [['가역', 30000, 0], ['나역', 80000, 0], ['나역', 80003, 0]],
    links: [['Bg=='], ['AA=='], ['AA==']]
  });
  const a = ['출발', '', 'p', 0, 0], b = ['도착', '', 'p', 50000, 0];
  const find = prior => trainsBetween(data, monday, a, b, [prior, a, b]).map(p => p.to);
  assert.deepEqual(find(['나역', '버스 정류장', 'p', 80000, 0]), [1]);
  assert.deepEqual(find(trainStop(data.places[2])), [1]);
  assert.deepEqual(find(trainStop(data.places[1])), []);
  assert.deepEqual(find(trainStop(data.places[0])), []);
});

function shifted(pin, dx, dz) {
  const copy = pin.slice();
  copy[0] = pin[0].normalize('NFD') + ' ';
  copy[1] = '기차역, 지역 검색';
  copy[3] += dx;
  copy[4] += dz;
  return copy;
}

test('a previous station within two metres cannot crowd out usable alternatives', () => {
  const [prior, a, b] = ['영주역', '봉화역', '부발역'].map(name => pins.find(pin => pin[0] === name));
  const expected = trainsBetween(graph, monday, a, b, [prior, a, b]);
  for (const [dx, dz] of [[1, 1], [-2, 0], [0, 2]]) {
    const stops = [shifted(prior, dx, dz), a, b];
    const choices = trainsBetween(graph, monday, a, b, stops);
    assert.deepEqual(choices, expected);
    for (const p of choices) insertRide(stops, 1, kerbs(p));
  }
  const outside = [shifted(prior, 2, 1), a, b];
  assert.deepEqual(trainsBetween(graph, monday, a, b, outside), unfiltered(a, b));
});

test('one free slot still admits a rounded boarding or alighting station', () => {
  for (const index of [1, 2]) {
    const stops = ['강릉역', '봉양역', '각계역', '목포역'].map(name => pins.find(pin => pin[0] === name));
    if (index === 2) stops.reverse();
    const adjusted = stops.slice();
    adjusted[index] = shifted(stops[index], 1, -1);
    adjusted[index].push('', { gate: [1, 1] });
    const result = trainsBetween(graph, monday, adjusted[1], adjusted[2], adjusted);
    const reuse = p => index === 1 ? !p.start : !p.end;
    const ride = result.find(reuse);
    assert.ok(ride);
    assert.deepEqual(ride, trainsBetween(graph, monday, stops[1], stops[2], stops).find(reuse));
    const next = insertRide(adjusted, 1, kerbs(ride));
    assert.deepEqual(next[1], adjusted[1]);
    assert.deepEqual(next.at(-2), adjusted[2]);
  }
});

test('different names, nearby bus stops and coach kerbs remain distinct', () => {
  const from = trainStop(['가역', 0, 0]), to = trainStop(['나역', 1000, 0]);
  const add = (pin, kerb) => insertRide([pin, to], 0, [kerb, to]);
  assert.deepEqual(add(shifted(from, 1, 1), from), [shifted(from, 1, 1), to]);
  for (const pin of [shifted(from, 2, 1), trainStop(['다역', 1, 0]), ['가역', '버스', 'p', 1, 0]]) {
    assert.deepEqual(add(pin, from), [pin, from, to]);
  }
  assert.throws(() => add(['가역', '버스', 'p', 1, 0], ['가역', '버스', 'p', 0, 0]), /Repeated stop/);
});

test('direct and transfer boards cannot add a prior rounded station twice', async () => {
  const hub = ['충주역', 1000, 0], dest = ['가남역', 2000, 0], from = ['동대구역', 0, 0];
  const rail = { from, places: [hub, dest], trips: [[127, 0, 1, 100, 0, 150, 1, 200]] };
  const context = { enN: name => name, signal: new AbortController().signal };
  const choices = [[{ via: 0, firstType: 0, firstNo: 1, secondType: 1, secondNo: 2,
    leave: 100, at: 150, change: 160, arrive: 220, wait: 10 }]];
  for (const place of [hub, dest]) {
    for (const dz of [2, 3]) {
      const stops = [shifted(trainStop(place), 0, dz), trainStop(from)];
      const state = { rail, stops, dest, choices, day: monday, page: 0,
        groups: [{ stations: [dest] }], group: 0 };
      const direct = await railGuide('railto', String(rail.places.indexOf(place)), state, context);
      const transfer = await railGuide('railxpage', '0', state, context);
      assert.equal(direct.head.includes('access:railadd'), dz > 2);
      assert.equal(transfer.head.includes('access:railxadd'), dz > 2);
    }
  }
});
