// Seoul Metro local services. The source is the ordered segments, never the
// abbreviated legacy map polylines or a nearest-neighbour guess.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSeoulNetwork, importStandardTimes } from '../scripts/build-seoul-subway-network.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const network = JSON.parse(read('public/data/subway-stations.json'));
const { stations, lines, links, oneWay, routes, seconds, branch, turnback, coverageEnds } = network;
assert.deepEqual(buildSeoulNetwork(structuredClone(network)), network, 'Rebuild the Seoul subway graph');
// Stations at either end of the original viewport were outside the SVG.
const meta = JSON.parse(read('public/data/subway-meta.json'));
const [, width, height] = meta.modalHtml.match(/id="sm-svg" viewBox="0 0 (\d+) (\d+)"/);
const [left, west, dx, w, bottom, south, dy, h] = meta.map;
for (const station of stations) {
  const x = left + (station.lon - west) * w / dx;
  const y = bottom - (station.lat - south) * h / dy;
  assert.ok(x >= 10 && y >= 10 && x <= width - 10 && y <= height - 10, station.name + ' clipped on U map');
}
const names = new Map(stations.map(s => [s.id, s.name]));
const byName = new Map(stations.map(s => [s.name, s]));
const id = name => byName.get(name).id;
const namesOf = edges => edges.map(edge => edge.map(key => names.get(key)));
assert.equal(id('서울역'), 'seoul-stn');
assert.equal(id('신촌'), 'sinchon');
assert.equal(id('김포공항'), 'gimpo-airport');
assert.equal(id('온수'), 'ov-010');
assert.notEqual(id('신촌'), id('신촌(경의중앙)'));
assert.deepEqual(byName.get('신촌').lines, ['2']);
assert.deepEqual(byName.get('신촌(경의중앙)').lines, ['경의중앙']);
for (const name of ['광명사거리', '철산', '신촌(경의중앙)']) {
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
assert.deepEqual(namesOf(turnback['경의중앙']), [['홍대입구', '가좌', '신촌(경의중앙)']]);
assert.deepEqual(namesOf(oneWay['6']), [
  ['응암', '역촌'], ['역촌', '불광'], ['불광', '독바위'], ['독바위', '연신내'], ['연신내', '구산'], ['구산', '응암'],
]);
assert.equal(gap('7', '가산디지털단지', '천왕'), undefined);
assert.equal(gap('7', '철산', '광명사거리'), 110);
assert.equal(gap('9', '노량진', '노들'), 0, 'Unpublished running time stays unknown');
assert.deepEqual(namesOf(links['GTX-A']), [['연신내', '서울역']]);
assert.deepEqual(coverageEnds, { 'GTX-A': [id('수서')] });

// Verify branch starts, historic naming and a reverse-order source row.
const csv = 'line,from,to,seconds,service\n2,성수,용답,,branch\n4,상계,불암산,,\n9,노량진,노들,,\n';
const times = '번호,호선,역명,소요시간\n1,2,시청,00:00\n2,2,용답,03:00\n3,4,당고개,00:00\n4,4,상계,01:30';
assert.equal(importStandardTimes(csv, times), csv.replace('용답,,', '용답,180,').replace('불암산,,', '불암산,90,'));
assert.throws(() => importStandardTimes(csv, times.replace('03:00', '03:99')), /Bad OA-12034/);
assert.throws(() => buildSeoulNetwork(structuredClone(network), csv + '2,용답,성수,,\n'), /repeated/);
assert.throws(() => buildSeoulNetwork(structuredClone(network), csv + '2,용답,missing,,\n'), /Unknown/);
console.log('[PASS] Seoul subway:', stations.length, 'stations,', Object.values(links).flat().length, 'links,',
  Object.values(seconds).flat().filter(Boolean).length, 'standard running times, loops, branches and transfer points');
