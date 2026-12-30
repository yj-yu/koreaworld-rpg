// 전국 버스터미널 목록: 원본 줄임 파일, 구운 시도 파일, 시도별 수, 받는 양, 읽는 쪽. 굽기: scripts/bake-bus-terminals.mjs
// The national bus terminal list: the reduced upstream file, the baked province files, coverage, payload and the runtime reader.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { korea, xz } from '../scripts/lib/korea-cells.mjs';
import { PIN, TERMS, TYPES, fromTsv, parseUpstream, readRow, stem } from '../scripts/bus-terminals/upstream.mjs';
import { verify } from '../scripts/fetch-bus-terminals.mjs';
import { PROVINCES, officialContext } from '../scripts/bus-terminals/context.mjs';
import { OUT, build } from '../scripts/bake-bus-terminals.mjs';
import { FLAG, REACH, coverage, decode, nearest, provincesFor, tagPlaces, terminalOf, wordsOf } from '../public/traffic-ext/bus-terminals-core.js';
import { createTerminalPlaces } from '../public/traffic-ext/bus-terminals.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// ---- 원본 읽기 ----
{ const ok = { name: '가은버스정류장 Gaeun Bus Terminal', type: 'local', lat: 36.64682, lng: 128.06023, osmId: 'n/1' };
  assert.deepEqual(readRow(ok), { name: '가은버스정류장', lat: 36.64682, lon: 128.06023, type: 'local', osm: 'n/1', exp: '', sub: '', tago: '' });
  assert.equal(readRow({ ...ok, lat: null }), 'no position'); assert.equal(readRow({ ...ok, osmId: undefined }), 'no OSM object');
  assert.equal(readRow({ ...ok, name: 'Bus Terminal' }), 'no place name'); assert.equal(readRow({ ...ok, name: '버스정류장' }), 'no place name');
  assert.equal(readRow({ ...ok, name: '안강시외버스터미널(2025년예정)' }), 'not a terminal by name'); assert.equal(readRow({ ...ok, lat: 39.5 }), 'outside the map');
  assert.equal(stem('강진공용버스터미널'), '강진'); assert.equal(stem('창녕 시외버스 터미널'), '창녕'); assert.equal(stem('대천여객터미널'), '대천');
  assert.throws(() => parseUpstream({ v: 2, terminals: [] })); }

// ---- 받을 때 보는 조건: 원본이 조건을 바꾸면 멈춘다 ----
{ const bytes = Buffer.from('{}'), hash = 'b' + '0'.repeat(15), src = Object.keys(TERMS), man = lic => ({ files: [{ file: 'bus/terminals.json', hash, sources: src, count: 1 }], sources: src.map(id => ({ id, license: lic(id) })) });
  const all = { sources: Object.fromEntries(src.map(id => [id, { license: TERMS[id] }])) };
  assert.throws(() => verify(bytes, man(id => TERMS[id]), all), /hash/);
  const real = '44136fa355b3678a'; // sha256('{}')의 앞 16자리
  const m = man(id => TERMS[id]); m.files[0].hash = real; assert.equal(verify(bytes, m, all).hash, real);
  const bad = man(id => (id === 'geofabrik' ? 'unknown' : TERMS[id])); bad.files[0].hash = real; assert.throws(() => verify(bytes, bad, all), /licence/);
  const more = man(id => TERMS[id]); more.files[0].hash = real; more.files[0].sources = [...src, 'other']; assert.throws(() => verify(bytes, more, all), /sources changed/); }

// ---- 저장소에 넣은 줄임 파일 ----
const text = fs.readFileSync('data/bus/terminals/upstream.tsv', 'utf8').replaceAll('\r\n', '\n');
const up = fromTsv(text);
assert.deepEqual(fromTsv(text.replaceAll('\n', '\r\n')), up, 'Windows checkout preserves metadata and TAGO codes');
assert.equal(up.meta.commit, PIN.sha); assert.ok(up.meta.source.includes(PIN.sha) && /ODbL-1.0/.test(up.meta.license) && /KOGL Type 1/.test(up.meta.license));
assert.ok(up.rows.length > 550 && up.rows.length < 700, 'rows ' + up.rows.length);
assert.equal(new Set(up.rows.map(r => r.osm)).size, up.rows.length, 'one row per OSM object');
for (const r of up.rows) { assert.ok(r.name && korea(r.lon, r.lat) && TYPES.includes(r.type) && /^[nwr]\/\d+$/.test(r.osm), JSON.stringify(r)); assert.ok(!r.exp || /^NAEK\d+$/.test(r.exp), r.exp); assert.ok(!r.sub || /^NAI\d+$/.test(r.sub), r.sub); }

// ---- 굽기: 다시 구워도 같은 파일 ----
const B = build(), names = fs.readdirSync(OUT).sort();
assert.deepEqual(names, [...B.files.keys()].sort());
for (const [f, s] of B.files) assert.equal(fs.readFileSync(`${OUT}/${f}`, 'utf8'), s, f + ' is out of date: node scripts/bake-bus-terminals.mjs');

// ---- 구운 파일의 모양과 받는 양 ----
const index = read('public/data/bus-terminals/index.json'), all = [], coachNames = new Set();
for (const kind of ['highway', 'intercity', 'airport']) for (const s of read(`data/bus/coach/${kind}.json`).stops) coachNames.add(s[1]);
assert.ok(index.estimated === true && index.commit === PIN.sha && /ODbL-1.0/.test(index.license) && index.source && index.method);
assert.ok(fs.statSync(`${OUT}/index.json`).size < 3000); let bytes = 0;
for (const [slug, ko, before, after, x0, z0, x1, z1] of index.p) {
  assert.ok(PROVINCES.some(p => p[0] === slug && p[1] === ko), slug);
  const size = fs.statSync(`${OUT}/${slug}.json`).size; bytes += size; assert.ok(size < 12000, `${slug} ${size} bytes`);
  const file = read(`${OUT}/${slug}.json`), L = decode(file, ko); all.push(...L);
  assert.equal(L.length, after); assert.equal(L.filter(t => !t.added).length, before); assert.ok(after >= before);
  for (const [i, row] of file.t.entries()) {
    const t = L[i], say = `${slug} ${t.name}`;
    assert.ok(t.name && Number.isInteger(t.x) && Number.isInteger(t.z) && t.x >= x0 && t.x <= x1 && t.z >= z0 && t.z <= z1, say);
    assert.ok(row[3] >= -1 && row[3] < TYPES.length && row[4] >= 0 && row[4] < file.c.length && (row[5] & ~(FLAG.added | FLAG.tago)) === 0, say);
    assert.ok(t.coach.every(n => coachNames.has(n)), say + ' coach stops exist in data/bus/coach'); assert.ok(Number.isInteger(t.bus) && t.bus >= 0 && t.nos.length <= Math.min(6, t.bus), say);
    assert.ok(!t.added || t.type, say + ' added rows come from upstream'); assert.equal(t.service, t.coach.length ? 'coach' : t.bus ? 'bus' : 'none');
  }
}
assert.ok(bytes < 90000, 'all provinces ' + bytes);

// ---- 시도별 수 ----
const cov = coverage(index), added = all.filter(t => t.added), by = ko => cov.rows.find(r => r[0] === ko);
assert.equal(cov.before, fs.readFileSync('data/bus/coach/terminals.tsv', 'utf8').trim().split('\n').length, 'every game terminal is listed');
assert.equal(cov.after - cov.before, B.added.length); assert.ok(added.length > 120 && added.length < 200, 'added ' + added.length);
assert.equal(cov.rows.length, 17, 'all 17 provinces');
for (const ko of ['경북', '전남', '전북']) assert.ok(by(ko)[2] - by(ko)[1] >= 20, ko + ' gains county terminals');
for (const ko of ['강원', '충북', '충남', '경남', '경기']) assert.ok(by(ko)[2] > by(ko)[1], ko);
// 서는 버스를 찾지 못한 터미널은 자리와 이름만 있다
{ const none = added.filter(t => t.service === 'none'); assert.ok(none.length > 0 && none.length < added.length * .25, 'no service ' + none.length); assert.ok(none.every(t => !t.coach.length && !t.bus && !t.nos.length)); }
// 새로 넣은 곳은 게임의 터미널과 겹치지 않는다
for (const t of added) assert.ok(!all.some(o => !o.added && Math.hypot(o.x - t.x, o.z - t.z) < 150), t.name + ' duplicates a game terminal');

// ---- 실제와 견주기 ----
const find = n => all.filter(t => t.name === n), at = (t, la, lo, m = 300) => { const [x, z] = xz(lo, la); return Math.hypot(t.x - x, t.z - z) < m; };
{ const [d] = find('도동정류소'); assert.ok(d && d.added && d.prov === '경북' && d.county === '울릉군 울릉읍' && at(d, 37.4838, 130.9057, 600), '울릉 도동'); assert.equal(d.service, 'bus');
  const [h] = find('화개시외버스터미널'); assert.ok(h && h.added && h.prov === '경남' && h.county === '하동군 화개면' && at(h, 35.1888, 127.6243, 600), '하동 화개');
  const [j] = find('제주시외버스터미널'); assert.ok(j && j.prov === '제주' && j.tago && at(j, 33.4998, 126.5149), '제주');
  const [g] = find('거진종합버스터미널'); assert.ok(g && g.prov === '강원' && g.county.startsWith('고성군'), '강원 고성 거진');
  // 이름이 같은 다른 군은 따로 있다: 전남 강진과 전북 임실 강진면, 경기 안성과 전북 무주 안성면, 경기 양평 용문과 경북 예천 용문
  const pair = (re, want) => assert.deepEqual(all.filter(t => re.test(t.name)).map(t => `${t.prov} ${t.county}`).sort(), want);
  pair(/^강진(시외|공용)/, ['전남 강진군 강진읍', '전북 임실군 강진면']); pair(/^안성(종합|공용)/, ['경기 안성시 안성1동', '전북 무주군 안성면']); pair(/^용문버스/, ['경기 양평군 용문면', '경북 예천군 용문면']);
  // 같은 이름의 고속버스 정류장은 가까운 터미널에만 붙는다
  const an = all.filter(t => /^안성(종합|공용)/.test(t.name)); for (const t of an) assert.equal(terminalOf(all, { name: '안성', x: t.x + 50, z: t.z }), t);
  const seoul = all.filter(t => t.prov === '서울'); assert.ok(seoul.some(t => [t.name, ...t.also].some(n => /서울고속버스터미널/.test(n))), '서울'); }
// 시도 읽기: 서울은 공식 정류장으로, 밖은 읍면동 대표점으로
{ const ctx = officialContext(); assert.deepEqual(ctx.district({ lat: 37.5049, lon: 127.0049 }), { prov: 0, county: '', town: '' });
  const d = ctx.district({ lat: 38.3792, lon: 128.4725 }); assert.equal(PROVINCES[d.prov][1], '강원'); assert.equal(d.county, '고성군');
  const e = ctx.district({ lat: 34.9731, lon: 128.3222 }); assert.equal(PROVINCES[e.prov][1], '경남'); assert.equal(e.county, '고성군'); }

// ---- 읽는 쪽 ----
{ const T = decode({ c: ['가군', '나군'], t: [['가공용버스터미널', 1000, 1000, 0, 0, FLAG.added, ['가'], 3, ['1', '2'], ['가터미널']], ['가정류장', 90000, 1000, 4, 1, FLAG.added, ['가'], 0, []], ['다정류소', 5000, 5000, 4, 1, 3, [], 0, []]] }, '도');
  assert.deepEqual(T.map(t => t.service), ['coach', 'coach', 'none']); assert.equal(T[2].tago, true);
  const near = { name: '가', x: 1400, z: 1100 }, far = { name: '가', x: 90200, z: 900 }, other = { name: '나', x: 1000, z: 1000 }, gone = { name: '가', x: 1000 + REACH + 5, z: 1000 };
  assert.equal(terminalOf(T, near), T[0]); assert.equal(terminalOf(T, far), T[1], '이름이 같아도 가까운 쪽'); assert.equal(terminalOf(T, other), null); assert.equal(terminalOf(T, gone), null);
  const tagged = tagPlaces([near, other], T); assert.equal(tagged[0].terminal, T[0]); assert.equal(tagged[0].words, '가공용버스터미널 가터미널 도 가군'); assert.equal(tagged[1], other);
  assert.equal(wordsOf(T[2]), '다정류소 도 나군'); assert.equal(nearest(T, 5010, 5000, 50), T[2]); assert.equal(nearest(T, 6000, 5000, 50), null);
  const ix = { p: [['a', '가', 1, 2, 0, 0, 10000, 10000], ['b', '나', 0, 1, 80000, 0, 95000, 5000]] };
  assert.deepEqual(provincesFor(ix, [near]), ['a']); assert.deepEqual(provincesFor(ix, [far, near]), ['a', 'b']); assert.deepEqual(provincesFor(ix, [{ x: -50000, z: 0 }]), []); }
// 받기: 목록을 먼저, 행선지가 있는 시도만, 떠나면 놓는다
{ const asked = [], get = async f => { asked.push(f); return read(`${OUT}/${f}`); }, P = createTerminalPlaces(get), tick = () => new Promise(r => setTimeout(r, 5));
  const t = all.find(t => t.added && t.coach.length && t.prov === '전남'), place = { name: t.coach[0], x: t.x + 200, z: t.z - 100, kind: 'intercity', km: 40 };
  assert.deepEqual(P.tag([]), []); assert.equal(asked.length, 0, '행선지가 없으면 받지 않는다');
  assert.equal(P.tag([place])[0], place); await tick(); await tick();
  assert.ok(asked.includes('index.json') && asked.includes('jeonnam.json') && !asked.includes('gyeongbuk.json') && asked.length < 6, asked.join());
  const got = P.tag([place])[0]; assert.equal(got.terminal.name, t.name); assert.ok(got.words.includes(t.name) && got.words.includes('전남'));
  assert.ok(P.loaded.includes('jeonnam')); P.release(); assert.deepEqual(P.loaded, []); assert.equal(P.tag([place])[0], place); }

console.log(`[PASS] bus terminals: ${cov.before} game terminals, ${added.length} added (${added.filter(t => t.service === 'coach').length} with coaches, ${added.filter(t => t.service === 'bus').length} with local buses only, ${added.filter(t => t.service === 'none').length} without service), ${names.length} files, ${bytes} bytes in province files`);
