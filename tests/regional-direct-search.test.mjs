import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';
import { preparePack } from '../public/phone/transit/catalog.js';
import { findStops, matchesLine } from '../public/phone/transit/directory.js';
import { areaView, joinAreas } from '../public/phone/transit/network.js';
import { exitPositions, directLeg } from '../public/phone/transit/ride.js';

const identity = name => name;
const match = (name, q) => name.toLowerCase().replace(/\s+/g, '').includes(q);
const line = (name, stops, departures = [480]) =>
  ({ name, stops, departures, offsets: Array.from(stops, (_, i) => i * 3) });
function area(names, routes, id = 'west') {
  const stops = names.map((name, index) => ({
    id: id + '-' + index, name, index, x: index * 100, z: 0, lat: 36, lon: 127 + index / 1000
  }));
  return { id, stops, routes };
}
function search(pack, query, { role = 'board', minute = 480, filter = '', names = identity } = {}) {
  return findStops(pack, pack.stops[0], query, names, match, filter, role, minute, true);
}
const ids = rows => rows.map(([s]) => s.index);

test('rank the entire line before cutting to fourteen, including the final alighting bay', () => {
  const seq = Array.from({ length: 40 }, (_, i) => i);
  const pack = area(seq.map(i => '시장입구' + i), [line('710번', seq), line('710-1', [40, 39])]);
  pack.stops.push({ ...pack.stops[0], id: 'new', name: '시장', index: 40 });
  pack.stops[38].name = '시장';
  assert.equal(search(pack, '710').length, 14);
  assert.ok(!ids(search(pack, '710')).includes(38));
  const hits = search(pack, '710번 시장');
  assert.equal(hits.length, 14);
  assert.deepEqual(ids(hits), [38, ...seq.slice(0, 13)]);
  assert.ok(hits.every(([, , label]) => label === '710'));
  assert.deepEqual(ids(search(pack, '710 @ west-39')), []);
  assert.deepEqual(search(pack, '710 @ west-39', { role: 'exit' }), [[pack.stops[39], 3900]]);
  assert.deepEqual(ids(search(pack, '710-1 @ 시장')), [40]);
  assert.deepEqual(search(pack, '710-2 @ 시장'), []);
});

test('a circular service only appears at visits before a valid exit on that same variant', () => {
  const pack = area(['시청', '시장', '강변', '공원', '학교'], [
    line('2', [0, 1, 0, 2, 0, 3]), line('2', [2, 0, 3]), line('2-1', [0, 2]),
    line('2', [0, 4]), line('2', [4, 2], [])
  ]);
  const planner = createPlanner(pack);
  const hits = search(pack, '2번 시청 → 강변');
  assert.deepEqual(ids(hits), [0]);
  const entries = planner.board(0, 480, hits[0][2]);
  assert.deepEqual(entries.map(e => [e.route, e.index]), [[0, 0], [0, 2]]);
  assert.deepEqual(entries.map(e => directLeg(pack, planner, e, 3).arrive), [489, 489]);
  assert.deepEqual(ids(search(pack, '2번 -> 강변')), [0, 1]);
  assert.deepEqual(ids(search(pack, '시청 -> 강변')), [0]);
  assert.equal(planner.board(0, 480, search(pack, '→ 강변')[0][2]).length, 3);
  assert.deepEqual(search(pack, '학교 → 강변'), []);
  assert.deepEqual(search(pack, '강변 → 강변'), []);
  assert.deepEqual(search(pack, '시청 → 시장 → 강변'), []);
  assert.deepEqual(search(pack, '시청 → 강변', { role: 'exit' }), []);
  assert.ok(planner.board(0, 480).length > entries.length);
});

test('signed platforms, facility filters and display names apply to the correct end', () => {
  const pack = area(['서경주역', '경주역', '정문(승차전용)', '병원(하차전용)', '도서관'],
    [line('시내순환', [0, 1, 2, 3, 4])]);
  assert.deepEqual(ids(search(pack, '경주역 → 병원')), [1]);
  assert.deepEqual(ids(search(pack, '시내순환 @ 경주역 → 병원')), [1]);
  assert.deepEqual(ids(search(pack, '→ 병원', { filter: 'rail' })), [0, 1]);
  assert.deepEqual(ids(search(pack, '→ 정문')), []);
  assert.deepEqual(ids(search(pack, '병원 → 도서관')), []);
  const names = s => ({ 경주역: 'Gyeongju Station', 도서관: 'Library' })[s] || s;
  assert.deepEqual(ids(search(pack, 'Gyeongju station -> library', { names })), [1]);
  assert.deepEqual(ids(search(pack, '시내순환 @ 정문')), [2]);
  assert.deepEqual(search(pack, '시내순환 @ 정문', { role: 'exit' }), []);
});

test('an overnight run has to reach the requested sign after boarding', () => {
  const pack = area(['터미널', '시장', '역앞'], [
    { ...line('N1', [0, 1, 2], []), previousDepartures: [1438], nextDepartures: [20] },
    line('N2', [1, 0])
  ]);
  const query = minute => ids(search(pack, 'N1번 → 역앞', { minute }));
  assert.deepEqual(query(1), [1]);
  assert.deepEqual(query(2), []);
  assert.deepEqual(query(1259), []);
  assert.deepEqual(query(1260), [0, 1]);
  assert.deepEqual(query(1), [1]);
});

test('literal signs take priority and joined areas use view-local call numbers', () => {
  const left = area(['1번 출구', '마을'], [line('1', [0, 1])]);
  const right = area(['출구', '마을회관'], [line('1', [0, 1])], 'east');
  const view = areaView(joinAreas(left, right), 'east');
  assert.equal(search(left, '1번 출구')[0].length, 2);
  assert.deepEqual(ids(search(view, '1번 출구')), [2]);
  assert.deepEqual(ids(search(view, '1 @ east-1', { role: 'exit' })), [3]);
  assert.ok(matchesLine(right.routes[0], search(view, '1번 출구')[0][2]));
});

test('real packs agree with independent downstream visit enumeration', () => {
  const root = new URL('../public/data/regional-transit/', import.meta.url);
  const files = process.env.ALL_AREAS ? readdirSync(root).filter(f => f !== 'index.json') :
    ['kr-gangwon-inje.json', 'kr-gyeongbuk-gimcheon.json', 'kr-jeolla-muan.json'];
  for (const file of files) {
    const raw = JSON.parse(readFileSync(new URL(file, root)));
    const pack = preparePack(raw, raw.id, (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950]);
    const planner = createPlanner(pack);
    const route = pack.routes.find(r => r.stops.length > 2 && r.departures?.length !== 0 &&
      exitPositions(pack, r, 0).length && planner.board(r.stops[0], 480).length);
    assert.ok(route, file);
    const target = route.stops[exitPositions(pack, route, 0).at(-1)];
    const from = pack.stops[route.stops[0]], to = pack.stops[target];
    const hits = search(pack, from.id + ' -> ' + to.id);
    const hit = hits.find(([s]) => s === from);
    assert.ok(hit, file);
    const expected = planner.board(from.index, 480).filter(e => {
      const r = pack.routes[e.route];
      return r.departures?.length !== 0 && exitPositions(pack, r, e.index).some(i => pack.stops[r.stops[i]].id === to.id);
    });
    assert.deepEqual(planner.board(from.index, 480, hit[2]), expected, file);
  }
});

test('Taehwagang numbered bays keep their literal names before a destination', () => {
  const raw = JSON.parse(readFileSync(new URL('../public/data/regional-transit/kr-gyeongnam-ulsan.json', import.meta.url)));
  const pack = preparePack(raw, raw.id, (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950]);
  const planner = createPlanner(pack);
  for (const [bay, next] of [[1, '명촌차고지(종점)'], [2, '이마트앞,울산통계청']]) {
    const sign = '태화강역(' + bay + '번 정류소)';
    const stop = pack.stops.find(s => s.name === sign);
    const departures = prefix => {
      const hit = search(pack, prefix + ' -> ' + next).find(([s]) => s === stop);
      assert.ok(hit, prefix);
      return planner.board(stop.index, 480, hit[2]);
    };
    const expected = departures(stop.id);
    assert.ok(expected.some(e => matchesLine(pack.routes[e.route], '1154')));
    assert.deepEqual(departures(sign), expected);
    assert.ok(departures('1154 @ ' + sign).every(e => matchesLine(pack.routes[e.route], '1154')));
  }
});
