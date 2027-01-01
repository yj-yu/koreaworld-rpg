// 고속, 시외버스 실제 시각표의 읽는 쪽: public/traffic-ext/coach-real-core.js, public/traffic-ext/coach-real.js
// 다음 출발, 요금, 행선지 목록에 붙이기, 게임 노선에 출발 싣기, 필요한 시도만 받고 놓기. 구운 자료(public/data/coach-real)로 돈다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DAY, ageShare, applyTimes, clock, dayOf, decodeIndex, decodeRoutes, findPair, nextDeparture, pairs, quote, ridIndex, share, summary, tagPlaces } from '../public/traffic-ext/coach-real-core.js';
import { createCoachReal } from '../public/traffic-ext/coach-real.js';
import { coachQuote, departures } from '../public/traffic-ext/bus-net.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/data/coach-real/' + f, import.meta.url), 'utf8'));
const db = decodeIndex(read('index.json')), load = slug => decodeRoutes(read(slug + '.json'));

// 다음 출발: 그날 안, 막차 뒤(다음 날 첫차), 자정 출발(1440)
assert.deepEqual(nextDeparture([400, 800, 1200], 500), { i: 1, at: 800, wait: 300, tomorrow: false });
assert.deepEqual(nextDeparture([400, 800, 1200], 800), { i: 1, at: 800, wait: 0, tomorrow: false });
assert.deepEqual(nextDeparture([400, 800, 1200], 1300), { i: 0, at: 400, wait: 540, tomorrow: true });
assert.deepEqual(nextDeparture([30, 800, DAY], 1430), { i: 2, at: 0, wait: 10, tomorrow: true });
assert.deepEqual(nextDeparture([30, 800, DAY], 0), { i: 2, at: 0, wait: 0, tomorrow: false });
assert.deepEqual(nextDeparture([30, 800, DAY], 1440 + 10), { i: 0, at: 30, wait: 20, tomorrow: false });
assert.equal(nextDeparture([], 100), null);
assert.equal(clock(380), '06:20'); assert.equal(clock(DAY), '00:00');
console.log('[PASS] next departure wraps over midnight and reads a 24:00 row as the 00:00 coach');

// 거제(고현) → 김해: 원본 줄 06:40, 11:20, 16:20 우등 12,700원, 80분
const gn = load('gyeongnam'), find = pairs(gn), gohyeon = db.byName.get('고현'), gimhae = db.byName.get('김해');
const gg = find(gohyeon.i, gimhae.i);
assert.equal(gg.length, 1); assert.equal(gg[0].kind, 'intercity'); assert.deepEqual(gg[0].deps, [400, 680, 980]);
const s = summary(gg[0], 600, db.grades);
assert.deepEqual({ ...s }, { real: true, kind: 'intercity', n: 3, untimed: 0, first: '06:40', last: '16:20', next: '11:20', wait: 80, tomorrow: false, grade: '우등', fare: 12700, night: false, min: 80, max: 80 });
assert.equal(summary(gg[0], 1000, db.grades).next, '06:40'); assert.equal(summary(gg[0], 1000, db.grades).tomorrow, true);
console.log('[PASS] Gohyeon to Gimhae reads as the upstream row: 3 departures, 12,700 won, 80 min');

// 요금: 어른은 실제 요금 그대로, 나이 몫은 게임 규칙(bus-net.js coachQuote와 같은 비율)
assert.deepEqual(quote(db, find, '고현', '김해', 'intercity', { min: 600 }), { n: 12700, night: false, real: true });
assert.equal(quote(db, find, '고현', '김해', 'intercity', { age: 10 }).n, 6400);
assert.equal(quote(db, find, '고현', '김해', 'intercity', { age: 15 }).n, 10200);
assert.equal(quote(db, find, '고현', '김해', 'intercity', { age: 3 }).n, 0);
assert.equal(quote(db, find, '고현', '없는곳', 'intercity'), null);
for (const [kind, cls] of [['highway', 'express'], ['intercity', 'intercity']]) for (const age of [3, 10, 15, 30, null]) assert.ok(Math.abs(ageShare(cls, age) - coachQuote(kind, 100, { age }).n / coachQuote(kind, 100).n) < .01, `age share ${kind} ${age}`);
// 심야 등급: 서울경부 → 부산 자정 출발은 심야우등 51,900원
const seoul = load('seoul'), fs2 = pairs(seoul), sb = findPair(db, fs2, '서울경부', '부산', 'highway');
assert.equal(sb.deps.at(-1), DAY);
assert.deepEqual(quote(db, fs2, '서울경부', '부산', 'highway', { min: 1435 }), { n: 51900, night: true, real: true });
assert.equal(quote(db, fs2, '서울경부', '부산', 'highway', { min: 600 }).night, false);
console.log('[PASS] fares are the published adult fare of the next departure, age shares follow the game rule');

// 행선지 목록: 쌍이 있는 곳에만 붙고, 찾는 말에 실제 터미널 이름이 더해진다
const tagged = tagPlaces([{ name: '김해', from: '고현', kind: 'intercity', km: 60 }, { name: '통영', from: '고현', kind: 'intercity', km: 20 }], db, find, 600);
assert.equal(tagged[0].real.fare, 12700); assert.match(tagged[0].words, /김해/); assert.equal(tagged[1].real, undefined);
// 남원고속버스터미널은 가까운 남원(공용터미널)에서 타고, 그 이름으로 찾을 수 있다
const namwon = db.byName.get('남원'); assert.equal(namwon.near, true); assert.equal(namwon.label, '남원고속버스터미널');
const toNamwon = tagPlaces([{ name: '남원', from: '서울호남', kind: 'highway', km: 300 }], db, fs2, 600)[0];
assert.equal(toNamwon.real.n, 7); assert.match(toNamwon.words, /남원고속버스터미널/);
assert.equal(db.byName.get('진도').label, '진도공용터미널');
console.log('[PASS] destinations with a real pair gain fare, next departure and the real terminal name');

// 게임 노선에 싣기: 차례로 나눈 몫, 하루 형식, 추정 표시
assert.deepEqual(share([1, 2, 3, 4, 5], 0, 2), [1, 3, 5]); assert.deepEqual(share([1, 2, 3, 4, 5], 1, 2), [2, 4]);
assert.deepEqual(dayOf([]), [0, 0, 0]); assert.deepEqual(dayOf([5]), [5, 5, 1]); assert.deepEqual(dayOf([5, 9]), [5, 9, 2]); assert.deepEqual(dayOf([5, 7, 9]), [5, 7, 9, -1]);
for (const L of [[], [5], [5, 9], [5, 7, 9], [5, 6, 7, 9]]) assert.deepEqual(departures(dayOf(L)), L, 'bus-net departures reads the day back');
const ix = JSON.parse(fs.readFileSync(new URL('../public/bus/coach/index.json', import.meta.url), 'utf8'));
const line = rid => { const S = ix.r[rid >> 1][2], L = rid & 1 ? [...S].reverse() : S; return { id: 'coach:' + rid, from: ix.s[L[0]][0], to: ix.s[L.at(-1)][0], est: 7, wd: ix.r[rid >> 1][4], sat: 0, sun: 0 }; };
// Gwangju runs carry the full timetable across the bridge. Mokpo is an
// intermediate call and must not replace the vehicle's end-to-end times.
const jindoRoutes = [...load('jeonnam'), ...load('gwangju')], jindoIndex = ridIndex(jindoRoutes);
const island = db.byName.get('진도');
const crossings = jindoRoutes.filter(r => r.from === island.i || r.to === island.i);
assert.equal(crossings.length, 4);
for (const pair of crossings) {
  if (!pair.rids.length) {
    assert.ok([pair.from, pair.to].includes(db.byName.get('목포').i));
    assert.equal(pair.deps.length, 8);
    continue;
  }
  assert.ok([pair.from, pair.to].includes(db.byName.get('광주').i));
  const actual = pair.rids.flatMap(rid => {
    const service = line(rid);
    assert.equal(applyTimes(service, db, jindoIndex), true);
    return departures(service.wd);
  });
  assert.deepEqual(actual.sort((a, b) => a - b), pair.deps);
}
assert.equal(crossings.reduce((n, pair) => n + pair.deps.length, 0), 43);
const byRid = ridIndex(gn), one = gn.find(r => r.rids.length === 1 && r.deps.length > 3), r1 = line(one.rids[0]);
assert.equal(applyTimes(r1, db, byRid), true); assert.deepEqual(r1.wd, one.deps); assert.equal(r1.est, 1); assert.notEqual(r1.wd, ix.r[one.rids[0] >> 1][4]);
const many = seoul.find(r => r.rids.length > 1), parts = many.rids.map(rid => { const r = line(rid); assert.equal(applyTimes(r, db, ridIndex(seoul)), true); assert.equal(r.est & 6, 6); return departures(r.wd); });
assert.deepEqual(parts.flat().sort((a, b) => a - b), many.deps, 'the game routes of one pair carry every real departure once');
// 번호가 어긋났거나(고속버스 노선을 다시 구움) 자료에 없는 노선은 그대로 둔다
const wrong = { ...line(one.rids[0]), from: '없는곳' }, was = wrong.wd;
assert.equal(applyTimes(wrong, db, byRid), false); assert.equal(wrong.wd, was);
assert.equal(applyTimes({ id: 'coach:999999', from: '고현', to: '김해', est: 7, wd: [1, 2, 3] }, db, byRid), false);
console.log('[PASS] game routes take the real departures of their pair and keep estimates when the ids do not match');

// 받기: 목록, 떠나는 터미널의 시도 파일 하나만. 못 받은 파일은 다시 청하지 않고, 떠나면 놓는다
const asked = [], tick = () => new Promise(r => setTimeout(r, 0)); let changed = 0, fail = '';
const C = createCoachReal(f => { asked.push(f); return f === fail ? Promise.reject(new Error('offline')) : Promise.resolve(read(f)); }, () => changed++);
const P = [{ name: '김해', from: '고현', kind: 'intercity', km: 60 }];
assert.equal(C.tag(P), P); assert.deepEqual(asked, ['index.json']); await tick(); await tick();
assert.equal(C.tag(P), P); assert.deepEqual(asked, ['index.json', 'gyeongnam.json']); await tick(); await tick();
assert.equal(C.tag(P, 600)[0].real.next, '11:20'); assert.deepEqual(C.loaded, ['gyeongnam']); assert.equal(changed, 2);
assert.equal(C.quote('고현', '김해', 'intercity', { min: 600 }).n, 12700); assert.equal(C.quote('', '김해', 'intercity'), null);
const r2 = line(one.rids[0]); assert.equal(C.times(r2), true); assert.deepEqual(r2.wd, one.deps);
assert.equal(C.tag([{ name: '어디', from: '게임에만있는곳', kind: 'intercity' }]).length, 1); assert.deepEqual(asked.length, 2, 'a stop outside the data fetches nothing');
C.sweep(); assert.deepEqual(C.loaded, ['gyeongnam'], 'used since the last sweep'); C.sweep(); assert.deepEqual(C.loaded, [], 'unused province dropped');
fail = 'gyeongnam.json'; C.tag(P); await tick(); await tick(); C.tag(P); C.tag(P); assert.equal(asked.filter(f => f === 'gyeongnam.json').length, 2, 'a failed file is not asked again');
C.release(); assert.deepEqual(C.loaded, []);
console.log('[PASS] loader fetches the index and one province, drops unused provinces and does not retry a failed file');

// 붙이는 자리: 번들 밖에서 처음 쓸 때만 받는다
const service = fs.readFileSync(new URL('../public/traffic-ext/bus-service.js', import.meta.url), 'utf8'), boarding = fs.readFileSync(new URL('../public/traffic-ext/bus-boarding.js', import.meta.url), 'utf8');
assert.match(service, /real && ix \? realTimes\(\) : null/); assert.match(service, /import\('\.\/coach-real\.js'\)/); assert.doesNotMatch(service, /^import .*coach-real/m);
assert.match(boarding, /import\('\.\/coach-real\.js'\)/); assert.doesNotMatch(boarding, /^import .*coach-real/m); assert.match(boarding, /CR\?\.release\(\)/);
console.log('[PASS] bus-service.js and bus-boarding.js load the timetable lazily');
