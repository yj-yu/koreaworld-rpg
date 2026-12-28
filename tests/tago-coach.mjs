// 고속, 시외버스 실제 시각표(국토교통부 TAGO, iseohyun/transit 고정 커밋)의 받기, 읽기, 굽기:
// scripts/fetch-tago-coach.mjs, scripts/tago-coach/upstream.mjs, scripts/tago-coach/schema.mjs, scripts/bake-tago-coach.mjs
// 줄임 파일 data/bus/tago/coach.json과 구운 public/data/coach-real/ 이 원본의 줄과 같은지, 다시 구워도 같은지, 크기가 예산 안인지.
// 고속버스 노선(public/bus/coach/index.json)을 다시 구우면 게임 노선 번호가 바뀌므로 이 시험이 다시 굽도록 알린다.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { verify } from '../scripts/fetch-tago-coach.mjs';
import { PIN, TERMS, UNTIMED, minutes, parseUpstream, readRoute } from '../scripts/tago-coach/upstream.mjs';
import { validate, validateFile, validateIndex } from '../scripts/tago-coach/schema.mjs';
import { OUT, build, coverage } from '../scripts/bake-tago-coach.mjs';

// 읽기: 시각, 줄 하나
assert.equal(minutes('06:20'), 380); assert.equal(minutes('24:00'), 1440); assert.ok(Number.isNaN(minutes('24:01'))); assert.ok(Number.isNaN(minutes('7:5'))); assert.ok(Number.isNaN(minutes('12:60')));
const row = (over = {}) => ({ kind: 'intercity', fromId: 'a', toId: 'b', fromTerminalId: 'NAI1', toTerminalId: 'NAI2', from: '가', to: '나', count: 3, minMin: 60, maxMin: 70, first: '07:00', last: '23:59', fares: { 일반: 5000, 우등: 6500 }, departures: [['09:00', '10:10', '우등', 6500], ['07:00', '08:00', '일반', 5000], [UNTIMED, '01:30', '일반', 5000]], ...over });
const ok = readRoute(row());
assert.deepEqual(ok.deps, [[420, 60, '일반', 5000], [540, 70, '우등', 6500]]); assert.equal(ok.untimed, 1);
assert.equal(readRoute(row({ kind: 'express' })).deps.length, 3, 'an express row at 23:59 is a departure');
assert.equal(readRoute(row({ count: 4 })), 'count differs from the departure list');
assert.equal(readRoute(row({ fares: { 일반: 5100, 우등: 6500 } })), 'fare differs from the fare table');
assert.equal(readRoute(row({ kind: 'airport' })), 'unknown kind');
assert.equal(readRoute(row({ departures: [['7시', '08:00', '일반', 5000]], count: 1 })), 'unreadable departure');
const parsed = parseUpstream({ v: 1, departureFields: ['dep', 'arr', 'grade', 'fare'], routes: [row(), row({ toTerminalId: '' })] }, { terminals: [{ id: 'a', osmId: 'n/1', lat: 35.123456, lng: 127.5 }] });
assert.equal(parsed.routes.length, 1); assert.deepEqual([...parsed.skipped], [['no terminal id', 1]]); assert.deepEqual(parsed.terminals.get('NAI1'), { id: 'NAI1', name: '가', osm: 'n/1', lat: 35.12346, lon: 127.5 }); assert.equal(parsed.terminals.get('NAI2').lat, null);
assert.throws(() => parseUpstream({ v: 2, routes: [] }, { terminals: [] }), /format/);
console.log('[PASS] upstream rows: times, fares against the fare table, unscheduled 23:59 intercity rows, bad rows named');

// 받기: 해시와 조건이 다르면 멈춘다
const hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);
const A = Buffer.from('routes'), B = Buffer.from('terminals'), lic = Object.values(TERMS)[0];
const manifest = (over = {}) => ({ files: [{ file: 'bus/intercity.json', hash: over.hash, count: 1, sources: over.sources || Object.keys(TERMS) }, { file: 'bus/terminals.json', hash: over.places }], sources: Object.keys(TERMS).map(id => ({ id, license: over.license || lic })) });
const sources = { sources: Object.fromEntries(Object.keys(TERMS).map(id => [id, { license: lic }])) }, hA = hash(A), hB = hash(B);
assert.deepEqual(verify(A, B, manifest({ hash: hA, places: hB }), sources), { hash: hA, count: 1 });
assert.throws(() => verify(Buffer.from('other'), B, manifest({ hash: hA, places: hB }), sources), /hash/);
assert.throws(() => verify(A, B, manifest({ hash: hA, places: hB, license: 'CC BY-NC' }), sources), /licence/);
assert.throws(() => verify(A, B, manifest({ hash: hA, places: hB, sources: ['tago-express-bus', 'someone-else'] }), sources), /sources changed/);
assert.match(PIN.sha, /^[0-9a-f]{40}$/); assert.ok(Object.values(TERMS).every(t => t.includes('KOGL Type 1')));
console.log('[PASS] fetch refuses another hash, another licence or another source list');

// 줄임 파일: 고정한 커밋의 것이고 원본의 수와 같다
const src = JSON.parse(fs.readFileSync(new URL('../data/bus/tago/coach.json', import.meta.url), 'utf8'));
assert.equal(src.commit, PIN.sha); assert.equal(src.hash, 'f1ee1db00daf19c4'); assert.equal(src.routes.length, 234); assert.equal(src.terminals.length, 82);
assert.equal(src.routes.reduce((n, r) => n + r[6].length, 0), 4404); assert.equal(src.routes.reduce((n, r) => n + r[7], 0), 9);
// 원본 줄과 견줌(2026-12-23 조회): 강릉 → 동서울 12회 06:20 ~ 20:40 150분, 13:20만 프리미엄 27,300원, 나머지 우등 24,300원
const pair = (a, b) => src.routes.find(r => src.terminals.find(t => t[0] === r[1])[1] === a && src.terminals.find(t => t[0] === r[2])[1] === b), g = i => src.grades[i];
let r = pair('강릉', '동서울');
assert.equal(r[0], 'express'); assert.equal(r[6].length, 12); assert.deepEqual([r[6][0][0], r[6].at(-1)[0]], [380, 1240]); assert.ok(r[6].every(d => d[1] === 150));
assert.deepEqual(r[5], { 우등: 24300, 프리미엄: 27300 }); assert.deepEqual(r[6].filter(d => g(d[2]) === '프리미엄').map(d => d[0]), [800]);
// 광주 → 해남 6회 05:50 ~ 21:00, 원주 → 춘천 64회, 담양 → 광주는 시각 없는 한 줄뿐
r = pair('광주(유,스퀘어)', '해남'); assert.equal(r[0], 'intercity'); assert.deepEqual([r[6].length, r[6][0][0], r[6].at(-1)[0]], [6, 350, 1260]);
assert.equal(pair('원주', '춘천')[6].length, 64); assert.deepEqual([pair('담양', '광주(유,스퀘어)')[6].length, pair('담양', '광주(유,스퀘어)')[7]], [0, 1]);
assert.equal(pair('합천', '부산서부(사상)')[6].length, 8); assert.deepEqual(pair('대전복합', '보은')[6].map(d => d[0]), [420, 680]);
console.log('[PASS] reduced file: 234 pairs, 82 terminal ids, 4,404 timed departures, rows as published upstream');

// 굽기: 다시 구워도 같고, 모양이 맞고, 크기가 예산 안
const built = build(), have = fs.readdirSync(OUT).sort();
assert.deepEqual(have, [...built.files.keys()].sort(), 'run node scripts/bake-tago-coach.mjs');
for (const [f, s] of built.files) assert.equal(fs.readFileSync(new URL('../public/data/coach-real/' + f, import.meta.url), 'utf8'), s, f + ' is out of date: run node scripts/bake-tago-coach.mjs (also after baking public/bus/coach/index.json again)');
const index = JSON.parse(built.files.get('index.json')), files = new Map([...built.files].filter(([f]) => f !== 'index.json').map(([f, s]) => [f, JSON.parse(s)]));
validate(index, files);
assert.throws(() => validateIndex({ ...index, estimated: true }), /estimated/);
assert.throws(() => validateFile('gyeongnam.json', { r: files.get('gyeongnam.json').r.map((q, i) => (i ? q : [...q.slice(0, 6), [900, 400], '55', ...q.slice(8)])) }, index), /in order/);
assert.throws(() => validate(index, new Map([...files, ['busan.json', { r: files.get('busan.json').r.map((q, i) => (i ? q : [...q.slice(0, 9), files.get('seoul.json').r.find(s => s[9].length)[9]])) }]])), /carries two pairs/);
const size = f => Buffer.byteLength(built.files.get(f)), total = [...built.files.keys()].reduce((n, f) => n + size(f), 0);
assert.ok(size('index.json') < 8000, 'index ' + size('index.json')); assert.ok(total < 50000, 'total ' + total);
for (const f of files.keys()) assert.ok(size(f) < 12000, `${f} ${size(f)}`);
assert.equal(index.estimated, false); assert.match(index.license, /KOGL Type 1/); assert.equal(index.sample, '2026-12-23');
console.log(`[PASS] bake is reproducible, valid and small: index ${size('index.json')} B, largest province ${Math.max(...[...files.keys()].map(size))} B, total ${total} B`);

// 게임 노선과의 관계와 시도별 수
const R = built.routes, cov = Object.fromEntries(coverage(built).map(c => [c.ko, c]));
assert.equal(R.filter(q => q.rids.length).length, 209); assert.equal(R.filter(q => q.through).length, 21); assert.equal(R.filter(q => !q.rids.length && !q.through).length, 4);
assert.deepEqual(cov['전남'], { ko: '전남', routes: 56, terminals: 11, boardable: 10, timed: 39, through: 13, absent: 4 });
assert.deepEqual(cov['경남'], { ko: '경남', routes: 40, terminals: 9, boardable: 9, timed: 40, through: 0, absent: 0 });
assert.deepEqual(cov['강원'], { ko: '강원', routes: 30, terminals: 8, boardable: 8, timed: 27, through: 3, absent: 0 });
assert.equal(cov['제주'], undefined);
console.log('[PASS] 209 pairs ride a game route end to end, 21 a passing route, 4 (Jindo) are not in the game');
