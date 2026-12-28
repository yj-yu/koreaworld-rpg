import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { insertRide, rankPairs } from '../public/app-ext/regional/access/link-pairs.js';
import { separation } from '../public/app-ext/regional/access/plan.js';
import { trainStop } from '../public/app-ext/regional/access/rail-data.js';
import { stations, trainsBetween, visitDay } from '../public/app-ext/regional/access/rail-pairs.js';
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
    v: 1, places: [['가역', 30000, 0], ['나역', 80000, 0], ['나역', 80001, 0]],
    links: [['Bg=='], ['AA=='], ['AA==']]
  });
  const a = ['출발', '', 'p', 0, 0], b = ['도착', '', 'p', 50000, 0];
  const find = prior => trainsBetween(data, monday, a, b, [prior, a, b]).map(p => p.to);
  assert.deepEqual(find(['나역', '버스 정류장', 'p', 80000, 0]), [1]);
  assert.deepEqual(find(trainStop(data.places[2])), [1]);
  assert.deepEqual(find(trainStop(data.places[1])), []);
  assert.deepEqual(find(trainStop(data.places[0])), []);
});
