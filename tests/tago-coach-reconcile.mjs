// TAGO 터미널 번호를 게임의 터미널과 서는 곳에 맞추는 규칙: scripts/tago-coach/reconcile.mjs
// 지어낸 작은 예로 규칙 하나씩, 그리고 구운 결과에서 실제 터미널 몇 곳.
import assert from 'node:assert/strict';
import { NEAR, resolve } from '../scripts/tago-coach/reconcile.mjs';
import { build } from '../scripts/bake-tago-coach.mjs';

const G = (name, x, z, coach, also = []) => ({ name, also, x, z, prov: 0, county: '', coach, added: 0 });
const world = {
  rows: [{ name: '가나고속버스터미널', osm: 'n/1', exp: 'E1', sub: '' }, { name: '다라터미널', osm: 'w/2', exp: 'E2', sub: 'S2' }, { name: '마바고속버스터미널', osm: 'n/3', exp: 'E3', sub: '' }, { name: '사아고속버스터미널', osm: 'n/4', exp: 'E4', sub: '' }],
  gazetteer: [G('가나고속버스터미널', 0, 0, ['가나', '가나고속버스터미널']), G('다라종합터미널', 5000, 0, ['다라'], ['다라터미널']), G('마바시외버스터미널', 9000, 0, ['마바']), G('사아고속버스터미널', 20000, 0, []), G('자차터미널', 30000, 0, ['자차']), G('사아공용터미널', 21400, 0, ['사아'])],
  stops: [{ name: '가나', x: 10, z: 0 }, { name: '가나고속버스터미널', x: 0, z: 5 }, { name: '다라', x: 5000, z: 0 }, { name: '마바', x: 9000, z: 0 }, { name: '사아', x: 21400, z: 0 }, { name: '자차', x: 30010, z: 0 }, { name: '카타', x: 50000, z: 0 }, { name: '카타', x: 60000, z: 0 }],
};
const T = (id, name, x = null, z = null, osm = '', osmName) => ({ id, name, x, z, osm, osmName });

let m = resolve(T('E1', '가나', 0, 0, 'n/1'), world);
assert.equal(m.rule, 'id'); assert.deepEqual(m.names, ['가나', '가나고속버스터미널']); assert.equal(m.est, false);
m = resolve(T('S2', '다라', 5010, 0, 'w/2'), world); assert.equal(m.rule, 'id'); assert.equal(m.gz.name, '다라종합터미널', 'a row kept as another name of a listed terminal');
// 한 터미널의 둘째 TAGO 번호: 줄에 적힌 번호는 아니지만 OSM 객체가 같다
m = resolve(T('E9', '가나(센트럴)', 0, 0, 'n/1'), world); assert.equal(m.rule, 'osm'); assert.equal(m.gz.name, '가나고속버스터미널');
// 줄은 있지만 목록에 그 이름이 없다(이웃 터미널에 묶임): 자리와 곳 이름으로
m = resolve(T('E3', '마바', 9300, 0, 'n/3', '마바고속버스터미널'), world); assert.equal(m.rule, 'place'); assert.equal(m.gz.name, '마바시외버스터미널'); assert.deepEqual(m.names, ['마바']);
m = resolve(T('E8', '하하', 9300, 0, 'n/8', '하하고속버스터미널'), world); assert.equal(m.rule, '', 'another place name 300 m away is not the same terminal'); assert.equal(m.gz, null);
// 서는 곳이 없는 터미널: 같은 이름의 서는 곳이 NEAR 안에 있으면 거기서 타고 est
m = resolve(T('E4', '사아', 20000, 0, 'n/4'), world); assert.equal(m.rule, 'id'); assert.deepEqual(m.names, ['사아']); assert.equal(m.est, true);
assert.ok(NEAR < 21400 - 15000); m = resolve(T('E4', '사아', 20000, 0, 'n/4'), { ...world, stops: world.stops.map(s => (s.name === '사아' ? { ...s, x: 20000 + NEAR + 1 } : s)) }); assert.deepEqual(m.names, [], 'too far to board there');
// 자리가 없는 터미널: 글자까지 같은 이름의 서는 곳이 하나뿐일 때만
m = resolve(T('S7', '자차'), world); assert.equal(m.rule, 'name'); assert.deepEqual(m.names, ['자차']); assert.equal(m.gz.name, '자차터미널'); assert.equal(m.x, 30010);
m = resolve(T('S6', '카타'), world); assert.equal(m.rule, '', 'two stops of that name: not decided'); assert.deepEqual(m.names, []);
m = resolve(T('S5', '없음'), world); assert.equal(m.rule, ''); assert.equal(m.x, null);
console.log('[PASS] rules id, osm, place, name and the near boarding place, each on a made-up case');

// 실제: 구운 결과의 터미널
const { nodes, routes } = build(), by = label => nodes.find(n => n.label === label);
assert.deepEqual(by('청주고속버스터미널').tago, ['청주(고속)', '청주(센트럴)']); assert.deepEqual(by('청주고속버스터미널').rules.sort(), ['id', 'osm']);
assert.deepEqual(by('경주시외버스터미널').rules, ['place']); assert.ok(by('경주시외버스터미널').names.includes('경주'));
assert.deepEqual(by('영광종합버스터미널').rules, ['name']); assert.deepEqual(by('마산남부시외버스터미널').names, ['마산남부']);
assert.equal(by('남원고속버스터미널').near, true); assert.equal(by('남원고속버스터미널').added, true); assert.deepEqual(by('남원고속버스터미널').names, ['남원']);
assert.deepEqual(by('진도공용터미널').names, []);
// 고속 창구와 시외 창구는 한 터미널이고, 서울의 두 터미널은 따로다
assert.deepEqual(by('창원종합버스터미널').tago, ['창원']); assert.deepEqual(by('세종고속시외버스터미널').tago.sort(), ['세종시', '세종터미널']);
assert.deepEqual(by('서울고속버스터미널').names, ['서울경부']); assert.deepEqual(by('센트럴시티터미널').names, ['서울호남']);
assert.equal(nodes.length, 66); assert.equal(nodes.filter(n => !n.names.length).length, 1); assert.equal(nodes.filter(n => n.near).length, 1);
assert.equal(routes.filter(r => !r.a.names.length || !r.b.names.length).length, 4, 'only the four Jindo pairs cannot be boarded');
console.log('[PASS] 82 TAGO ids become 66 terminals: 65 boardable, Namwon express boards at the public terminal, Jindo has no coach stop');
