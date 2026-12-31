import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { connections, connectionChoices } from '../public/app-ext/regional/access/rail-change.js';
import { stationGroups, changeGuide } from '../public/app-ext/regional/access/rail-transfer.js';
import { trainStop, validate } from '../public/app-ext/regional/access/rail-data.js';

const dir = new URL('../public/korea/', import.meta.url);
const read = path => readFileSync(new URL('rail-' + path + '.json', dir));
const load = path => JSON.parse(read(path));
const names = load('inbound/stations');
const file = ([, x, z]) => x + '_' + z;

test('every inbound call exactly mirrors a forward trip and preserves both timetable clocks', () => {
  assert.ok(read('inbound/stations').length <= 12288);
  assert.equal(names.length, 264);
  assert.equal(readdirSync(new URL('rail-inbound/', dir)).length, 2 * names.length + 1);
  const groups = stationGroups(names, names[0], 0);
  assert.deepEqual(groups.flatMap(g => g.stations).sort(), names.slice(1).sort());
  const expected = new Map();
  function count(from, to, mask, type, no, dep, arr, delta) {
    const key = [file(from), file(to), mask, type, no, dep, arr].join('/');
    const n = (expected.get(key) || 0) + delta;
    if (n) expected.set(key, n);
    else expected.delete(key);
  }
  for (const from of names) {
    const out = load('links/' + file(from));
    for (const trip of out.trips) {
      const [days, type, no, dep] = trip;
      for (let i = 4; i < trip.length; i += 2) {
        count(from, out.places[trip[i]], days, type, no, dep, trip[i + 1], 1);
      }
    }
  }
  assert.ok(expected.size > 10000);
  for (const to of names) {
    const bytes = read('inbound/' + file(to));
    assert.ok(bytes.length <= 32768);
    const incoming = validate(JSON.parse(bytes), trainStop(to));
    for (const trip of incoming.trips) {
      const [days, type, no, end] = trip;
      for (let i = 4; i < trip.length; i += 2) {
        count(incoming.places[trip[i]], to, days, type, no, 2879 - trip[i + 1], 2879 - end, -1);
      }
    }
  }
  assert.equal(expected.size, 0);
});

const origin = ['출발역', 20, 10], hub = ['환승역', 30, 40], dest = ['도착역', 10, 80];
const out = (at, days = 2) => ({
  from: origin, places: [hub], trips: [[days, 1, 1, at - 5, 0, at]]
});
const incoming = (start, mask = 2, place = hub) => ({
  from: dest, places: [place], trips: [[mask, 0, 2, 2879 - start - 12, 0, 2879 - start]]
});

test('change limits, station identity and train identity are checked before ranking', () => {
  for (const wait of [0, 9, 10, 120, 121, 1400]) {
    const result = connections(out(500), incoming(500 + wait), 1);
    assert.equal(result.length, +(wait >= 10 && wait <= 120));
  }
  for (const station of [['환승역', 30, 41], ['동명역', 30, 40]]) {
    assert.deepEqual(connections(out(500), incoming(520, 2, station), 1), []);
  }
  const same = incoming(520);
  same.trips[0].splice(1, 2, 1, 1);
  assert.deepEqual(connections(out(500), same, 1), []);
  assert.throws(() => connections(out(500), same, 7));
  assert.throws(() => stationGroups([hub, hub], origin, 0));
  assert.throws(() => stationGroups([['<script>', 1, 2]], origin, 0));
});

test('Saturday to Sunday and the preceding service night retain the correct day mask', () => {
  const [late] = connections(out(1435, 64), incoming(10, 1), 6);
  assert.deepEqual([late.at, late.change, late.arrive, late.wait], [1435, 1450, 1462, 15]);
  assert.deepEqual(connections(out(1435, 64), incoming(10, 64), 6), []);
  const [early] = connections(out(10, 1), incoming(1470, 64), 0);
  assert.deepEqual([early.change, early.arrive, early.wait], [30, 42, 20]);
  assert.deepEqual(connections(out(10, 1), incoming(1470, 1), 0), []);
});

test('busy hubs preserve window boundaries, overnight masks and input order', () => {
  for (const [at, day, offset] of [[119, 1, 0], [1435, 6, -1440], [10, 0, 1440], [1500, 0, -1440]]) {
    for (const wait of [9, 10, 11, 119, 120, 121]) {
      const train = out(at, 1 << day);
      const changeDay = (day - offset / 1440 + 7) % 7;
      const onward = incoming(at + wait + offset, 1 << changeDay);
      const expected = connections(train, onward, day);
      // Pad with equal-time services. None may displace the first train.
      for (let i = 0; i < 80; i++) train.trips.push([1 << day, 1, i + 10, at - 5, 0, at]);
      assert.deepEqual(connections(train, onward, day), expected);
      assert.equal(expected.length, +(wait >= 10 && wait <= 120));
      onward.trips[0][0] = 1 << ((changeDay + 1) % 7);
      assert.deepEqual(connections(train, onward, day), []);
    }
  }
});

test('late departures that arrive earlier can win even with unsorted arrival calls', () => {
  const train = out(300);
  for (let i = 0; i < 64; i++) train.trips.push([2, 1, 100 + i, 300 + i, 0, 750 - i]);
  train.trips.push([2, 1, 200, 370, 0, 401]);
  const [best] = connections(train, incoming(420), 1);
  assert.equal(best.firstNo, 200);
  assert.equal(best.wait, 19);
});

test('a single interchange can have three different best trains, including overnight', () => {
  const first = out(300, 64), second = incoming(390, 64);
  first.trips.push([64, 1, 3, 600, 0, 605], [64, 1, 5, 1410, 0, 1435]);
  second.trips.push([64, 0, 4, 2879 - 630, 0, 2879 - 615], ...incoming(20, 1).trips);
  const choices = connectionChoices(first, second, 6);
  assert.deepEqual(choices[0], connections(first, second, 6));
  assert.deepEqual(choices.map(([p]) => [p.firstNo, p.arrive]), [[1, 402], [3, 630], [5, 1472]]);
  assert.deepEqual(connectionChoices(first, second, 5), [[], [], []]);
});

test('ranking reuses the inbound fetch and adds the displayed interchange to the trip', async t => {
  const places = [hub, ['남역', 50, 40], ['북역', 60, 50]];
  const rail = { from: origin, places, trips: [
    [2, 1, 11, 300, 0, 340], [2, 1, 12, 400, 1, 410], [2, 1, 13, 500, 2, 525]
  ] };
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    reads++;
    return Response.json({ v: 1, from: dest, places, trips: [
      [2, 0, 23, 2879 - 600, 2, 2879 - 540], [2, 0, 22, 2879 - 435, 1, 2879 - 420],
      [2, 0, 21, 2879 - 390, 0, 2879 - 350]
    ] });
  });
  const context = { signal: new AbortController().signal, enN: name => name };
  const state = { rail, day: 1, page: 0, stops: [trainStop(origin)], groups: [{ stations: [dest] }], group: 0 };
  const start = await changeGuide('railxdest', '0', state, context);
  assert.match(start.head, /railxorder:0" aria-pressed="true"/);
  const fast = await changeGuide('railxorder', '1', start.access, context);
  assert.match(fast.head, /남역<small>총 35분, 환승 대기 10분/);
  const late = await changeGuide('railxorder', '2', fast.access, context);
  assert.equal(late.access.choices[2][0].via, 2);
  const trip = await changeGuide('railxadd', '0', late.access, context);
  assert.deepEqual(trip.access.stops.map(s => s[0]), ['출발역', '북역', '도착역']);
  await assert.rejects(changeGuide('railxorder', '3', start.access, context), /Unknown/);
  assert.equal(reads, 1);
});

test('Dongdaegu to Ganam via Chungju is reachable without a direct train', () => {
  const station = name => names.find(p => p[0] === name);
  const depart = load('links/' + file(station('동대구역')));
  const arrive = load('inbound/' + file(station('가남역')));
  assert.ok(!depart.places.some(p => p[0] === '가남역'));
  const [best] = connections(depart, arrive, 1);
  assert.equal(depart.places[best.via][0], '충주역');
  assert.deepEqual([best.firstNo, best.secondNo, best.wait, best.arrive], [4301, 734, 75, 678]);
});

test('stop checking each train when it calls at the opposite endpoint, in either direction', () => {
  const first = out(300);
  const second = incoming(350);
  first.places.push(dest);
  second.places.push(origin);
  // A calls at the destination before reaching the interchange. B returns
  // through the origin after the transfer (its board is in reverse order).
  first.trips[0].splice(4, 0, 1, 296);
  second.trips[0].splice(4, 0, 1, 2879 - 360);
  const directFirst = first.trips[0], directSecond = second.trips[0];
  const local = [2, 1, 10, 280, 0, 330];
  const express = [2, 0, 11, 2879 - 450, 0, 2879 - 390];
  assert.deepEqual(connections(first, { ...second, trips: [express] }, 1), []);
  assert.deepEqual(connections({ ...first, trips: [local] }, second, 1), []);
  // A slower train to the same hub must survive. Post-ranking filters
  // would discard the only usable transfer in two of the three lists.
  first.trips = [local, directFirst];
  second.trips = [express, directSecond];
  for (const options of connectionChoices(first, second, 1)) {
    assert.deepEqual(options.map(t => [t.firstNo, t.secondNo]), [[10, 11]]);
  }
  assert.deepEqual(connections(first, second, 1), connectionChoices(first, second, 1)[0]);
});

test('a call beyond the transfer does not disqualify the part actually travelled', () => {
  const first = out(1435, 64), second = incoming(10, 1);
  first.places.push(dest);
  second.places.push(origin);
  first.trips[0].push(1, 1500);
  second.trips[0].push(1, 2879);
  const [trip] = connections(first, second, 6);
  assert.deepEqual([trip.leave, trip.change, trip.arrive], [1430, 1450, 1462]);
});

test('Ahwa passengers do not overshoot Angang or return through Ahwa en route to North Ulsan', () => {
  const key = name => file(names.find(p => p[0] === name));
  const depart = load('links/' + key('아화역'));
  const angang = load('inbound/' + key('안강역'));
  const ulsan = load('inbound/' + key('북울산역'));
  const calls = (page, no) => page.trips.find(t => t[2] === no)
    .slice(4).filter((_, i) => i % 2 === 0).map(id => page.places[id][0]);
  const forward = calls(depart, 1851), reverse = calls(ulsan, 1871);
  assert.deepEqual(forward.slice(0, 5), ['서경주역', '안강역', '포항역', '월포역', '강구역']);
  assert.deepEqual(reverse.slice(0, 3), ['경주역', '아화역', '영천역']);
  for (const [board, expected] of [[angang, [1881, 1895]], [ulsan, [1871, 1822]]]) {
    const lists = connectionChoices(depart, board, 1);
    const [best] = lists[0];
    assert.equal(depart.places[best.via][0], '경주역');
    assert.deepEqual([best.firstNo, best.secondNo], expected);
    for (const list of lists) for (const item of list) {
      const via = depart.places[item.via][0];
      if (item.firstNo === 1851 && board === angang) assert.equal(via, '서경주역');
      if (item.secondNo === 1871 && board === ulsan) assert.equal(via, '경주역');
    }
  }
});

test('interchanges keep the latest departure then shortest wait at equal arrival', () => {
  const west = ['서쪽역', -450000, 510000];
  const east = ['서쪽역', -449999, -510000];
  const depart = {
    from: origin, places: [west, east, hub],
    trips: [
      [2, 1, 40, 390, 0, 420, 2, 435],
      [2, 1, 41, 400, 0, 430],
      [2, 1, 42, 400, 0, 440],
      [2, 1, 43, 405, 1, 450]
    ]
  };
  const arrive = {
    from: dest, places: [east, west],
    trips: [
      [2, 1, 56, 2879 - 530, 1, 2879 - 465],
      [2, 1, 57, 2879 - 500, 1, 2879 - 460],
      [2, 1, 58, 2879 - 500, 0, 2879 - 470]
    ]
  };
  const rows = connections(depart, arrive, 1);
  assert.deepEqual(rows.map(r => [r.via, r.firstNo, r.secondNo, r.wait]),
    [[1, 43, 58, 20], [0, 42, 57, 20]]);
  assert.deepEqual(connections(depart, arrive, 2), []);
});

test('picker excludes unreachable stations without hiding a valid transfer on any weekday', () => {
  const incoming = names.map(to => load('inbound/' + file(to)));
  let offered = 0;
  for (const from of names) {
    const key = file(from);
    const out = load('links/' + key);
    const bytes = read('inbound/to-' + key);
    assert.ok(bytes.length <= 12288);
    const rows = JSON.parse(bytes);
    for (let day = 0; day < 7; day++) {
      const groups = stationGroups(rows, from, day);
      const choices = new Set(groups.flatMap(g => g.stations.map(file)));
      offered += choices.size;
      for (const target of incoming) {
        const dest = file(target.from);
        if (dest === key) continue;
        const possible = connections(out, target, day).length > 0;
        assert.equal(choices.has(dest), possible, key + ' to ' + dest + ' day ' + day);
      }
    }
  }
  assert.ok(offered > 0 && offered < names.length * (names.length - 1) * 7);
});

test('directory handles weekday-only service, empty days and malformed masks', () => {
  const from = names[0], to = names[1];
  const sunday = [...to, 1];
  assert.deepEqual(stationGroups([sunday], from, 1), []);
  assert.deepEqual(stationGroups([sunday], from, 0)[0].stations, [sunday]);
  for (const mask of [0, 128, -1, null, 0.5, '7']) {
    assert.throws(() => stationGroups([[...to, mask]], from, 1), /transfer days/);
  }
  assert.throws(() => stationGroups([to], from, 7), /weekday/);
});

test('station keys distinguish adjacent columns and keep service masks out of pins', () => {
  const first = ['가역', -450000, 510000, 1];
  const next = ['나역', -449999, -510000, 3];
  const last = ['다역', 450000, 510000, 127];
  const rows = [first, next, last];
  const origin = ['출발역', 0, 0];
  assert.deepEqual(stationGroups(rows, origin, 0).flatMap(g => g.stations), rows);
  assert.deepEqual(trainStop(first), ['가역', '기차역', 'p', -450000, 510000]);
  assert.throws(() => stationGroups([...rows, ['다른역', -450000, 510000]], origin, 0), /Duplicate/);
  for (const name of ['  ', '역'.repeat(101), '가\u200b역', '<역>']) {
    const station = [name, 10, 20];
    assert.throws(() => trainStop(station));
    assert.throws(() => stationGroups([station], origin, 0));
  }
});
