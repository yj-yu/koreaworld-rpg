import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { preparePack } from '../public/phone/transit/catalog.js';
import { withCalendar } from '../public/phone/transit/calendar.js';
import { joinAreas, areaView, detach } from '../public/phone/transit/network.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { projectedX, projectedZ, walkBetween } from '../public/app-ext/regional-transit/planner-walk.js';

const monday = { today: 1, yesterday: 0, tomorrow: 2, date: '2026-12-28' };

test('long joined sequences preserve loops, short branches and the 16-bit boundary', () => {
  const a = Array.from({ length: 61 }, (_, i) => i % 3);
  const b = Uint16Array.from(a, i => 2 - i);
  const right = {
    id: 'right', stops: [0, 1, 2].map(index => ({ index, id: String(index) })),
    routes: [a, [2, 1], b].map(stops => ({ stops }))
  };
  for (const size of [65533, 65534]) {
    const left = { id: 'left', stops: Array(size).fill({}), routes: [] };
    const { routes } = joinAreas(left, right);
    for (const [i, route] of routes.entries()) {
      assert.deepEqual([...route.stops], Array.from(right.routes[i].stops, s => size + s));
    }
    if (size === 65533) {
      assert.ok(routes[0].stops instanceof Uint16Array);
      assert.equal(routes[0].stops.buffer, routes[2].stops.buffer);
      assert.notEqual(routes[0].stops.buffer, b.buffer);
      assert.equal(routes[2].stops.byteOffset, a.length * 2);
    } else assert.equal(routes[2].stops[0], 65536);
  }
});
const project = (lat, lon) => [projectedX({ lon }), projectedZ({ lat })];

function load(city, province = 'jeolla') {
  const id = 'kr-' + province + '-' + city;
  const url = new URL('../public/data/regional-transit/' + id + '.json', import.meta.url);
  return withCalendar(preparePack(JSON.parse(readFileSync(url)), id, project), monday);
}

const jeonju = load('jeonju'), wanju = load('wanju');
const samnyeJ = 'jeonju-GGB312500010', samnyeW = 'wanju-GGB312500010';

function local(pack, id) {
  const stop = pack.stops.find(s => s.id === id);
  assert.ok(stop, id);
  return stop;
}

function combined(pack, area, id) {
  return areaView(pack, area.id).stops[local(area, id).index].index;
}

test('two agencies share one boarding index without changing either native stop list', () => {
  for (const [first, second, a, b] of [
    [jeonju, wanju, samnyeJ, samnyeW], [wanju, jeonju, samnyeW, samnyeJ]
  ]) {
    const left = local(first, a), right = local(second, b);
    const native = right.index;
    assert.equal(left.name, '삼례시외버스터미널');
    assert.equal(right.name, left.name);
    const pack = joinAreas(first, second);
    assert.equal(combined(pack, first, a), left.index);
    assert.equal(combined(pack, second, b), left.index);
    assert.equal(pack.stops[left.index].id, a);
    const directory = areaView(pack, second.id);
    assert.equal(directory.stops[native].id, b);
    assert.equal(local(directory, b).index, left.index);
    const detached = detach(pack, second.id, left.index);
    assert.equal(detached.origin, native);
    assert.equal(detached.pack.stops[native].id, b);
    assert.equal(right.index, native);
  }
});

test('the weekday 07:59 arrival at Samnye catches the 08:01 onward bus', () => {
  const pack = joinAreas(jeonju, wanju);
  // The unmerged concatenation used index 1376. Earlier shared calls
  // shift the combined index, so follow the original Wanju stop ID.
  const dest = combined(pack, wanju, 'wanju-JUB312101673');
  assert.equal(pack.stops[dest].name, '삼례터미널');
  assert.equal(pack.stops[0].id, 'jeonju-JUB305100651');
  const transfer = combined(pack, jeonju, samnyeJ);
  assert.notEqual(transfer, dest);
  const planner = createPlanner(pack);
  const result = planner.plan(0, dest, 431);
  assert.equal(result.status, 'ok');
  assert.deepEqual(result.legs.map(leg => leg.type), ['bus', 'bus']);
  const [inbound, outbound] = result.legs;
  assert.deepEqual([inbound.from, inbound.to, outbound.from, outbound.to], [0, transfer, transfer, dest]);
  assert.deepEqual([inbound.depart, inbound.arrive, outbound.depart, result.arrive], [435, 479, 481, 482]);
  assert.equal(outbound.arrive, result.arrive);
  assert.equal(pack.routes[inbound.route].areaId, jeonju.id);
  assert.equal(pack.routes[outbound.route].areaId, wanju.id);
  assert.ok(planner.board(transfer, 479).some(row =>
    row.route === outbound.route && row.index === outbound.start && row.depart === outbound.depart));
  // These times exercise game scheduling, including estimated offsets.
  assert.equal(result.estimated, true);
});

test('same published location but different shelters still requires a walk', () => {
  const pack = joinAreas(jeonju, wanju);
  const a = pack.stops[combined(pack, jeonju, 'jeonju-JUB312101906')];
  const b = pack.stops[combined(pack, wanju, 'wanju-JUB312101906')];
  assert.deepEqual([a.name, a.lat, a.lon], [b.name, b.lat, b.lon]);
  assert.notEqual(a.index, b.index);
  assert.deepEqual(walkBetween(a, b), { meters: 7, minutes: 1 });
});

function pair(change, { firstId = jeonju.id, secondId = wanju.id, leftId = samnyeJ } = {}) {
  const a = { ...local(jeonju, samnyeJ), index: 0, id: leftId };
  const b = { ...local(wanju, samnyeW), index: 0, ...change };
  return joinAreas({ id: firstId, stops: [a], routes: [] }, { id: secondId, stops: [b], routes: [] });
}

test('zero is a valid shared index and every identity check matters independently', () => {
  assert.equal(pair({}).stops.length, 1);
  const b = local(wanju, samnyeW);
  for (const [field, value] of [
    ['name', '삼례터미널'],
    ['id', 'wanju-GGB312500011'],
    ['id', 'wanju-JUB312500010'],
    ['id', 'jeonju-GGB312500010'],
    ['lat', b.lat + 0.00001],
    ['lon', b.lon - 0.00001],
    ['x', b.x + 8],
    ['z', b.z - 8]
  ]) {
    const separated = pair({ [field]: value });
    assert.equal(separated.stops.length, 2, field);
    assert.equal(areaView(separated, wanju.id).stops[0].index, 1, field);
  }
  assert.equal(pair({}, { firstId: 'osm-jeonju' }).stops.length, 2);
  assert.equal(pair({}, { secondId: 'local-wanju' }).stops.length, 2);
  for (const code of ['HS82', 'O123', '1234', 'K123', 'GGB312500010X']) {
    assert.equal(pair({ id: 'wanju-' + code }, { leftId: 'jeonju-' + code }).stops.length, 2, code);
  }
});

test('each Goseong county shares its own platforms with the correct neighboring feed', () => {
  for (const [province, neighbor, code] of [
    ['gangwon', 'inje', 'K265000002'],
    ['gyeongnam', 'changwon', 'CWB379001756']
  ]) {
    const county = load('goseong', province), other = load(neighbor, province);
    const bay = local(county, 'goseong-' + province + '-' + code);
    const pack = joinAreas(county, other);
    assert.equal(combined(pack, other, neighbor + '-' + code), bay.index);
    // An identical code in a mislabelled feed cannot certify the operator.
    const wrong = province === 'gangwon' ? 'gyeongnam' : 'gangwon';
    const relabelled = { ...county, id: 'kr-' + wrong + '-goseong' };
    const separated = joinAreas(relabelled, other);
    assert.notEqual(combined(separated, other, neighbor + '-' + code), bay.index);
  }
});
