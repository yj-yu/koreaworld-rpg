// Seoul Metro local services. The source is the ordered segments, never the
// abbreviated legacy map polylines or a nearest-neighbour guess.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSeoulNetwork, importStandardTimes } from '../scripts/build-seoul-subway-network.mjs';

import { capitalNetwork } from '../public/metro/capital-network.js';
import { capitalPlan, localPlan } from '../public/journey/capital-transit.js';
import { localTimes } from '../public/journey/rail-times.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as entrances from '../public/metro/metro-entrance.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import make from '../public/app-ext/subway.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const city = JSON.parse(read('public/data/subway-stations.json'));
const original = structuredClone(city), capital = capitalNetwork(city);
const network = localPlan(city), full = capitalPlan(city);
const { stations, lines, links, oneWay, routes, seconds, branch, turnback, coverageEnds } = network;
assert.deepEqual(city, original, 'Never change the multiplayer station registry');
assert.deepEqual(buildSeoulNetwork(city), { times: localTimes, oneWay, branch }, 'Rebuild rail-times.js from the Seoul CSV');
assert.equal(stations.length, 310);
assert.equal(Object.values(links).flat().length, 393);
assert.equal(Object.values(seconds).flat().filter(Boolean).length, 258);
assert.equal(full.stations.length, 661);
assert.equal(new Set(full.stations.map(s => s.id)).size, full.stations.length);
assert.equal(full.services.length, 35);
assert.equal(Object.values(full.links).flat().length, 782);
assert.deepEqual(full.services, capital.services);
assert.deepEqual(full.links, capital.links);
assert.deepEqual(capitalPlan(capital).seconds, full.seconds);
assert.deepEqual(localPlan(capital).links, links);
assert.deepEqual(full.stations.slice(0, city.stations.length).map(s => s.id), city.stations.map(s => s.id));
for (const [i, s] of full.stations.entries()) {
  const physical = capital.stations[i];
  assert.deepEqual([s.id, s.lat, s.lon, s.exits, s.codes], [physical.id, physical.lat, physical.lon, physical.exits, physical.codes]);
}

// Exercise the actual U-map Fit control. The default viewport is intentionally
// centred on the city. Its expanded view must include all 661 station dots.
{
  const meta = JSON.parse(read('public/data/subway-meta.json'));
  const { origin } = JSON.parse(read('public/chunks/manifest.json'));
  let svg, fit;
  function element(tag, props, parent) {
    const el = { ...props, parentElement: parent, dataset: {}, children: [], style: {},
      classList: { contains: () => false, add() {}, remove() {} },
      appendChild() {}, remove() {}, querySelectorAll: () => [],
      setAttribute(k, v) { this[k] = v; },
      querySelector(q) {
        if (q === '[data-stn].chosen') return null;
        const child = element('div', {}, this);
        if (q === '#sm-svg') svg = child;
        return child;
      },
    };
    if (parent?.className === 'sm-controls' && props.textContent === '전체') fit = el;
    return el;
  }
  globalThis.document = { body: element('body') };
  const mkCv = () => [{}, new Proxy({}, { get: () => () => {} })];
  const metro = make({ entrances, THREE, mergeGeometries, SEOUL_ORIGIN: origin, pip, quadsOf, fmt, segProj, getSh, colGeo, n3,
    mkCv, mkEl: element, J: { 'data/subway-meta.json': async () => ({ ok: true, json: async () => meta }) } });
  await metro.loadSubwayMeta();
  const view = metro.createSubwaySystem({ scene: new THREE.Scene(), stationsRaw: capital, origin, heightAt: () => 0 });
  view.toggleModal(true);
  fit.onclick();
  const [x, y, w, h] = svg.viewBox.split(' ').map(Number);
  const dots = [...svg.innerHTML.matchAll(/data-stn="([^"]+)" cx="([^"]+)" cy="([^"]+)"/g)];
  assert.deepEqual(dots.map(m => m[1]), full.stations.map(s => s.id));
  for (const [, id, cx, cy] of dots) {
    assert.ok(+cx >= x + 10 && +cx <= x + w - 10 && +cy >= y + 10 && +cy <= y + h - 10, id + ' clipped on U map');
  }
  view.dispose();
  delete globalThis.document;
}
const names = new Map(stations.map(s => [s.id, s.name]));
const byName = new Map(stations.map(s => [s.name, s]));
const id = name => byName.get(name).id;
const namesOf = edges => edges.map(edge => edge.map(key => names.get(key)));
assert.equal(id('서울역'), 'seoul-stn');
assert.equal(id('신촌'), 'sinchon');
assert.equal(id('김포공항'), 'gimpo-airport');
assert.equal(id('온수'), 'ov-010');
assert.notEqual(id('신촌'), id('경의선신촌'));
assert.deepEqual(byName.get('신촌').lines, ['2']);
assert.deepEqual(byName.get('경의선신촌').lines, ['경의중앙']);
for (const name of ['광명사거리', '철산', '경의선신촌']) {
  const station = byName.get(name);
  assert.ok(station.signEn, name + ' needs an English station sign');
  assert.ok(station.depthEst && station.exits?.length && station.exits.every(e => e[3]), name + ' needs actual entrances');
}

const graph = () => new Map(stations.map(s => [s.id, []]));
const edges = graph(), reverse = graph();
function connect(a, b) {
  edges.get(a).push(b);
  reverse.get(b).push(a);
}
for (const line of Object.keys(lines)) {
  const listed = new Set(stations.filter(s => s.lines.includes(line)).map(s => s.id));
  const actual = new Set(coverageEnds[line]);
  assert.equal(links[line].length, seconds[line].length);
  for (const [i, [a, b]] of links[line].entries()) {
    actual.add(a); actual.add(b);
    connect(a, b);
    if (!oneWay[line]?.some(([u, v]) => a === u && b === v)) connect(b, a);
    const t = seconds[line][i];
    assert.ok(Number.isInteger(t) && (t === 0 || t >= 60 && t <= 270));
  }
  assert.deepEqual(actual, listed, line + ' stations must have a real neighbour or an explicit boundary');
  const main = routes[line];
  for (let i = 1; i < main.length; i++) {
    assert.ok(links[line].some(([a, b]) => a === id(main[i - 1]) && b === id(main[i])), line + ' main line jumps over a station');
  }
}
// In and out of every station, even after respecting the one-way loop.
for (const list of [edges, reverse]) {
  const seen = new Set([id('서울역')]);
  for (const here of seen) for (const there of list.get(here)) seen.add(there);
  assert.equal(seen.size, stations.length);
}

const gap = (line, a, b) => seconds[line][links[line].findIndex(e => e.includes(id(a)) && e.includes(id(b)))];
assert.equal(gap('2', '성수', '건대입구'), 90);
assert.equal(gap('2', '건대입구', '구의'), 120);
assert.equal(gap('2', '신도림', '도림천'), 90);
assert.equal(gap('2', '시청', '용답'), undefined);
assert.deepEqual(namesOf(branch['2']), [['성수', '용답'], ['신도림', '도림천']]);
assert.equal(new Set(routes['2']).size, 43);
assert.equal(routes['2'][0], routes['2'].at(-1));
assert.equal(gap('3', '을지로3가', '충무로'), 60);
assert.equal(gap('4', '회현', '서울역'), 90);
assert.equal(gap('4', '서울역', '숙대입구'), 90);
assert.equal(gap('4', '이수', '사당'), 90);
assert.ok(!byName.get('용산').lines.includes('4'));
assert.ok(!byName.get('고덕').lines.includes('9'));
assert.equal(gap('5', '강동', '둔촌동'), 110);
assert.deepEqual(namesOf(turnback['5']), [['길동', '강동', '둔촌동']]);
assert.deepEqual(namesOf(turnback['1']), [['구일', '구로', '가산디지털단지']]);
assert.deepEqual(namesOf(turnback['경의중앙']), [['홍대입구', '가좌', '경의선신촌']]);
assert.deepEqual(namesOf(oneWay['6']), [
  ['응암', '역촌'], ['역촌', '불광'], ['불광', '독바위'], ['독바위', '연신내'], ['연신내', '구산'], ['구산', '응암'],
]);
assert.equal(gap('7', '가산디지털단지', '천왕'), undefined);
assert.equal(gap('7', '철산', '광명사거리'), 110);
assert.equal(gap('9', '노량진', '노들'), 0, 'Unpublished running time stays unknown');
assert.deepEqual(namesOf(links['GTX-A']), [['연신내', '서울역']]);
assert.deepEqual(coverageEnds, { 'GTX-A': [id('수서')] });

// Never bind on a bare name in the full catalogue. All three additions in
// the old timetable scope now point at their in-game physical station IDs.
assert.equal(id('경의선신촌'), 'sinchon-rail');
assert.equal(id('철산'), 'osm-6048953567');
assert.equal(id('광명사거리'), 'osm-6048953566');
assert.deepEqual(full.stations.filter(s => s.name === '양평').map(s => s.lines), [['5'], ['경의중앙']]);
const physicalNames = new Map(full.stations.map(s => [s.id, s.name]));
const describe = ids => ids.map(key => physicalNames.get(key));
const branches = Object.values(full.turnback).flat().map(describe);
for (const [a, junction, b] of [
  ['광명', '금천구청', '석수'], ['서동탄', '병점', '세마'], ['파주', '문산', '운천'], ['중랑', '상봉', '광운대'],
]) {
  assert.ok(branches.some(([x, y, z]) => y === junction && [x, z].includes(a) && [x, z].includes(b)), junction);
}
assert.deepEqual(full.services.filter(s => s.line === 'GTX-A').map(s => describe(s.stops)), [
  ['운정중앙', '킨텍스', '대곡', '연신내', '서울역'], ['수서', '성남', '구성', '동탄'],
]);
assert.deepEqual(full.coverageEnds, {});
assert.ok(!full.links['GTX-A'].some(pair => pair.includes(id('서울역')) && pair.includes(id('수서'))));
assert.equal(new Set(network.services.map(s => JSON.stringify(s))).size, network.services.length);
for (const [line, pairs] of Object.entries(links)) for (const [i, [a, b]] of pairs.entries()) {
  const j = full.links[line].findIndex(([x, y]) => x === a && y === b);
  assert.ok(j >= 0);
  assert.equal(full.seconds[line][j], seconds[line][i]);
}
const rail = JSON.parse(read('public/data/seoul-subway-real.json'));
assert.equal(rail.st['7|철산'].id, id('철산'));
assert.equal(rail.st['7|광명사거리'].id, id('광명사거리'));
for (const [line, , stops] of rail.runs) for (let i = 1; i < stops.length; i++) {
  const a = stops[i - 1], b = stops[i];
  assert.ok(links[line].some(pair => pair.includes(a) && pair.includes(b)));
  assert.ok(!oneWay[line]?.some(([u, v]) => u === b && v === a));
}

// Verify branch starts, historic naming and a reverse-order source row.
const csv = 'line,from,to,seconds,service\n2,성수,용답,,branch\n4,상계,불암산,,\n9,노량진,노들,,\n';
const times = '번호,호선,역명,소요시간\n1,2,시청,00:00\n2,2,용답,03:00\n3,4,당고개,00:00\n4,4,상계,01:30';
assert.equal(importStandardTimes(csv, times), csv.replace('용답,,', '용답,180,').replace('불암산,,', '불암산,90,'));
assert.throws(() => importStandardTimes(csv, times.replace('03:00', '03:99')), /Bad OA-12034/);
assert.throws(() => buildSeoulNetwork(city, csv + '2,용답,성수,,\n'), /repeated/);
assert.throws(() => buildSeoulNetwork(city, csv + '2,용답,missing,,\n'), /Unknown/);
console.log('[PASS] Seoul subway:', stations.length, 'stations,', Object.values(links).flat().length, 'links,',
  Object.values(seconds).flat().filter(Boolean).length, 'standard running times, loops, branches and transfer points');
