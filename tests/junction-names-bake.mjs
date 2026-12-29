// Junction names outside Seoul: which map tags name a junction (scripts/lib/junction-names/parse.mjs), the rule that keeps a name where
// the game can have a light (match.mjs), the tile format, the loader (public/traffic-ext/junction-names/), then the committed tiles
// (public/data/junction-names/): size, coverage by province, known junctions, and the Seoul list left as it was.
// With the raw answers on disk the bake is repeated. Run: node tests/junction-names-bake.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAP, junctionName, mergeNodes, parseOsm } from '../scripts/lib/junction-names/parse.mjs';
import { crossingNear, matchNames, meet } from '../scripts/lib/junction-names/match.mjs';
import { surveyedJunctions } from '../scripts/lib/junction-names/survey.mjs';
import { newJunctions, parseRegister, registerName, REGISTERS, TAKEN } from '../scripts/lib/junction-names/registers.mjs';
import { REGIONAL_TAIL, romanizeJunction } from '../scripts/lib/junction-roman.mjs';
import { gameRoads } from '../scripts/lib/road-signs/game-roads.mjs';
import { provinceOf } from '../scripts/lib/road-signs/report.mjs';
import { decodeTile, encodeTile, tileError, tileOf, TILE } from '../public/traffic-ext/junction-names/codec.js';
import { createJunctionNames, REACH } from '../public/traffic-ext/junction-names/index.js';
import { buildTurnByTurn } from '../public/nav/nav.js';

// 1. names
const name = (n, more = {}) => junctionName({ name: n, junction: 'yes', ...more });
assert.deepEqual(['내동교차로', '중앙광장사거리', '10호광장', '신제주로타리', '안동대교북단', '순천만IC교차로'].map(n => name(n)), ['내동교차로', '중앙광장사거리', '10호광장', '신제주로타리', '안동대교북단', '순천만IC교차로']);
assert.deepEqual(['일주동로', '진도대로', '서진주IC', '북대구나들목', '푸른마을 3단지', 'Jungang Intersection', '긴이름이붙은어느마을회관건너편삼거리'].map(n => name(n)), ['', '', '', '', '', '', ''], 'roads, interchanges, estates, names without Hangul or too long for the plate');
assert.equal(name('Naedong Intersection', { 'name:ko': '내동교차로' }), '내동교차로');
assert.equal(name('공단사거리(구 시장)'), '공단사거리');
for (const highway of ['motorway_junction', 'bus_stop', 'crossing']) assert.equal(name('중앙사거리', { highway }), '');
{
  const node = { type: 'node', id: 1, lat: 35, lon: 128, tags: { name: '중앙사거리', junction: 'yes' } }, ring = { type: 'way', id: 1, center: { lat: 35.1, lon: 128 }, tags: { name: '시청로터리', junction: 'roundabout' } };
  const { rows, left } = parseOsm([{ elements: [node, ring] }, { elements: [node, { type: 'node', id: 2, lat: 35, lon: 128, tags: { name: '중앙로' } }] }]);
  assert.deepEqual(rows, [{ ko: '중앙사거리', lon: 128, lat: 35 }, { ko: '시청로터리', lon: 128, lat: 35.1 }], 'an element in two boxes counts once');
  assert.deepEqual(left, { elements: 3, other: 1 });
}
{
  const at = (ko, x, z = 0) => ({ ko, x, z }), one = mergeNodes([at('중앙 사거리', 0), at('중앙사거리', 30), at('중앙사거리', 30, 30), at('중앙 사거리', 0, 30), at('중앙사거리', 15, 15)]);
  assert.deepEqual(one, [{ ko: '중앙사거리', x: 15, z: 15, nodes: 5 }], 'four crossings of two wide roads, in the usual spelling');
  assert.equal(mergeNodes([at('중앙사거리', 0), at('중앙사거리', GAP + 1)]).length, 2, 'the same name in another town');
  assert.equal(mergeNodes([at('중앙사거리', 0), at('시청사거리', 5)]).length, 2);
}

assert.deepEqual([romanizeJunction('큰마을네거리', REGIONAL_TAIL), romanizeJunction('구덕로타리', REGIONAL_TAIL), romanizeJunction('옥동사거리', REGIONAL_TAIL)], ['Keunmaeul Intersection', 'Gudeok Rotary', 'Ok-dong Intersection']);
{ // registers of local governments
  assert.deepEqual(['큰마을네거리', '용신IC삼거리', '봉명(단)', '동래광혜병원', '효동현대APT삼거리', '(천성~눌차간)서중2교차로', ''].map(registerName), ['큰마을네거리', '용신IC삼거리', '', '', '', '', ''], 'working labels stay out');
  const [grid, , busan] = REGISTERS, [a] = parseRegister(grid, '\ufeff순번,엑스축좌표,와이축좌표,교차로순번,교차로명\n1,177562.5170,353841.9530,1,삽교역네거리\n2,,,2,빈사거리\n');
  assert.ok(Math.abs(a.lat - 36.68) < .02 && Math.abs(a.lon - 126.75) < .02 && a.ko === '삽교역네거리', 'the older grid of the Chungnam register: ' + JSON.stringify(a));
  assert.deepEqual(parseRegister(busan, '교차로명,경도,위도\n"구덕로타리",129.01,35.11\n'), [{ ko: '구덕로타리', lon: 129.01, lat: 35.11 }]);
  assert.throws(() => parseRegister(busan, 'a,b\n1,2\n'), /교차로명/);
  const row = (ko, x) => ({ ko, x, z: 0 }), mapped = [row('시청 네거리', 0)];
  assert.deepEqual(newJunctions(mapped, [row('시청네거리', GAP - 1), row('옛이름네거리', TAKEN - 1), row('다음네거리', TAKEN + 1), row('시청네거리', GAP + 1)], GAP).map(r => r.x), [TAKEN + 1, GAP + 1]);
}

// 2. where the game can have a light. Segment: [ax, az, bx, bz, half width, class, flags]
const main = [-100, 0, 100, 0, 8, 2, 0], side = [0, -80, 0, 80, 4, 3, 0], lane = [0, -80, 0, 80, 2, 4, 0], stem = [0, 0, 0, 80, 4, 3, 0], along = [-100, -5, 100, 40, 4, 3, 0];
assert.deepEqual(meet(main, side), [0, 0]);
assert.ok(meet(main, stem) && meet(main, [0, 1, 0, 80, 4, 3, 0]), 'a T junction, also with the end a little short');
assert.equal(meet(main, [0, 3, 0, 80, 4, 3, 0]), null, 'ends 3 m before the road');
assert.equal(meet(main, along), null, 'a road that runs along is no junction');
assert.ok(crossingNear([main, side], 30, 30));
assert.ok(!crossingNear([main, side], 40, 40), 'more than 50 m away');
assert.ok(!crossingNear([main, lane], 0, 0), 'an alley gets no light');
assert.ok(!crossingNear([side, [-90, 0, 90, 0, 4, 3, 0]], 0, 0), 'two minor roads get no estimated light');
{
  const rows = [{ ko: 'a', x: 0, z: 0 }, { ko: 'b', x: 500, z: 0 }, { ko: 'c', x: 900, z: 0 }];
  assert.deepEqual(matchNames(rows, x => x === 500, x => x < 500 ? [main, side] : []).map(r => [r.ko, r.by]), [['a', 'estimated'], ['b', 'surveyed']]);
}

// 3. tiles
{
  const r = { ko: '내동교차로', en: 'Naedong Intersection', x: -1.4, z: 16003.2 }, id = tileOf(r.x, r.z), t = encodeTile(id, [r]);
  assert.equal(id, '-1_1'); assert.equal(tileError(t), null);
  assert.deepEqual(decodeTile(id, t), [['내동교차로', 'Naedong Intersection', -1, 16003]]);
  for (const bad of [null, [], [['내동', '', 1]], [['Naedong', '', 1, 1]], [['내동', '내동', 1, 1]], [['내동', '', TILE, 1]], [['내동', '', 1.5, 1]], [['내동(구)', '', 1, 1]]]) assert.ok(tileError(bad), JSON.stringify(bad));
  assert.throws(() => decodeTile('0_0', []), /0_0/);
}

// 4. the loader: tiles on demand, the nearest name, no more than four tiles, a failed request asked for again
{
  const asked = [], settle = () => new Promise(r => setTimeout(r, 5));
  let time = 0, down = true, changed = 0;
  const names = createJunctionNames(async f => {
    asked.push(f);
    if (f === 'index.json') return { size: TILE, tiles: ['0_0', '1_0', '2_0', '3_0', '4_0', '5_0'] };
    if (down) throw Error('offline');
    return [['가까운사거리', '', 100, 100], ['먼사거리', '', 130, 100]];
  }, () => changed++, () => time);
  assert.equal(names.at(105, 100), null); assert.equal(asked.length, 0, 'the answer comes later'); await settle();
  assert.deepEqual(asked, ['index.json', '0_0.json']);
  down = false; names.at(105, 100); await settle(); assert.equal(asked.length, 2, 'not at once'); assert.equal(changed, 0);
  time = 15e3; names.at(105, 100); await settle(); assert.equal(changed, 1);
  assert.equal(names.at(105, 100)[0], '가까운사거리'); assert.equal(names.at(125, 100)[0], '먼사거리'); assert.equal(names.at(100, 100 + REACH), null);
  names.at(8000, -8000); await settle(); assert.equal(asked.length, 3, 'a tile off the list is not asked for');
  for (let i = 1; i < 6; i++) names.at(i * TILE + 8000, 8000);
  await settle(); assert.equal(names.size, 4);
}
console.log('[PASS] junction names: tags, one row a junction, matching rule, tile format, loader');

// An old unordered tile must keep its first match in a tie. Compare the
// clipped search with the original full scan, including exact tangencies.
{
  const points = [['첫길', '', 100, 100], ['둘길', '', 120, 100],
    ['물길', '', 90, 150], ['산길', '', 96, 195], ['숲길', '', 100, 206]];
  for (const rows of [points, points.slice().reverse()]) {
    const names = createJunctionNames(async file => file === 'index.json'
      ? { size: TILE, tiles: ['0_0'] } : rows, () => {});
    names.at(100, 100);
    await new Promise(setImmediate);
    for (const x of [50, 51, 90, 110, 150, 169.99, 170]) {
      for (let z = 50; z <= 256; z += .5) {
        let want = null, best = REACH;
        for (const row of rows) {
          const distance = Math.hypot(row[2] - x, row[3] - z);
          if (distance < best) { best = distance; want = row; }
        }
        assert.deepEqual(names.at(x, z), want);
      }
    }
  }
}

// Crossing five tiles before the index arrives evicts the first request.
// A later visit to that tile still loads its data normally.
{
  const asked = [];
  const names = createJunctionNames(async file => {
    if (file === 'index.json') return { size: TILE, tiles: ['0_0'] };
    asked.push(file);
    return [['돌길', '', 100, 100]];
  }, () => {});
  for (let i = 0; i < 5; i++) names.at(i * TILE + 100, 100);
  await new Promise(setImmediate);
  assert.deepEqual(asked, []);
  names.at(100, 100);
  await new Promise(setImmediate);
  assert.deepEqual(asked, ['0_0.json']);
  assert.equal(names.at(100, 100)[0], '돌길');
}

// 5. what is committed
const ROOT = fileURLToPath(new URL('../', import.meta.url)), DIR = ROOT + 'public/data/junction-names/', index = JSON.parse(fs.readFileSync(DIR + 'index.json'));
const { origin: O, chunks } = JSON.parse(fs.readFileSync(ROOT + 'public/chunks/manifest.json'));
assert.equal(index.size, TILE); assert.equal(index.license, 'ODbL-1.0');
assert.deepEqual(index.registers.map(r => [r.source.split(' ')[1], r.license, r.names > 50]), REGISTERS.map(r => [r.id, '이용허락범위 제한 없음', true]));
assert.deepEqual(fs.readdirSync(DIR).sort(), [...index.tiles.map(id => id + '.json'), 'index.json'].sort(), 'the index lists every tile');
const rows = [];
let total = 0;
for (const id of index.tiles) {
  const text = fs.readFileSync(DIR + id + '.json');
  total += text.length;
  assert.ok(text.length < 28e3, id + ' is ' + text.length + ' bytes');
  rows.push(...decodeTile(id, JSON.parse(text)));
}
assert.ok(total < 6e5, total + ' bytes in all');
const surveyed = surveyedJunctions(ROOT), near = gameRoads(ROOT).near;
for (const [ko, en, x, z] of rows) {
  assert.ok(!chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)], ko + ' is on the Seoul map, which has its own list');
  assert.ok(!en || en === romanizeJunction(ko, REGIONAL_TAIL), en);
}
for (let i = 0; i < rows.length; i += 41) { const [ko, , x, z] = rows[i]; assert.ok(surveyed(x, z, REACH + 1) || crossingNear(near(x, z, REACH + 1), x, z, REACH + 1), ko + ' has no junction of the game'); }

const of = provinceOf(ROOT, O), provinces = {};
for (const [, , x, z] of rows) { const p = of(x, z); provinces[p] = (provinces[p] || 0) + 1; }
for (const p of ['부산', '대구', '인천', '광주', '대전', '울산', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']) assert.ok(provinces[p] >= 80, `${p}: ${provinces[p]}`);
assert.ok(provinces['세종'] >= 20, 'Sejong ' + provinces['세종']);
const find = (ko, lat, lon) => rows.find(r => r[0].replace(/ /g, '') === ko && Math.hypot(r[2] - (lon - O.lon) * O.kx, r[3] - (O.lat - lat) * O.kz) < 5000);
const known = [['공단광장사거리', 35.18, 128.12], ['옥동사거리', 36.56, 128.70], ['팔마오거리', 34.95, 127.50]].map(([ko, lat, lon]) => find(ko, lat, lon) || assert.fail(ko + ' is missing'));
console.log('[PASS] junction names:', rows.length, 'in', index.tiles.length, 'tiles,', total, 'bytes', JSON.stringify(provinces));

// 6. route wording takes such a name for the place it leads to
{
  const [ko, en, x, z] = known[1], steps = buildTurnByTurn([[x, z + 300], [x, z + 100], [x - 100, z + 100]], { destination: ko, destinationEn: en });
  assert.equal(steps.at(-1).ko, ko + ' 도착'); assert.equal(steps.at(-1).en, 'Arrive at ' + en); assert.equal(en, 'Ok-dong Intersection'); assert.equal(steps[1].action, 'left');
}

// 7. Seoul: the bake still gives the committed list, byte for byte
{
  const file = ROOT + 'public/data/intersections.json', hash = () => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), before = fs.readFileSync(file), was = hash();
  try { execFileSync('node', [ROOT + 'scripts/build-intersections.mjs'], { cwd: ROOT }); assert.equal(hash(), was); } finally { if (hash() !== was) fs.writeFileSync(file, before); }
  console.log('[PASS] junction names: the Seoul list is unchanged');
}
if (fs.existsSync(ROOT + 'raw/osm/junction-names') && REGISTERS.every(r => fs.existsSync(`${ROOT}raw/bus/${r.id}.csv`))) { execFileSync('node', [ROOT + 'scripts/bake-junction-names.mjs', '--check'], { cwd: ROOT }); console.log('[PASS] junction names: the bake gives the committed tiles'); }
else console.log('[SKIP] no raw files: bake --check not run');
