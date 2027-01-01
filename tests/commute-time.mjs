// 지방 시민 출퇴근길 (public/npc/commute-time.js): 서울에서 구운 일과의 출퇴근 행(30분~1시간)을 2025 인구주택총조사 표본 표 28
//   시도별 평균 통근 시간 / 서울 값으로 줄인다. regional-citizen regionalize와 national-citizens list가 쓴다 (모형 추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COMMUTE_MIN, commuteK, shortCommute, COMMUTE_FLOOR, COMMUTE_MODE, commuteMode, modeCommute, commuteKm, WALK_SURE, WALK_MAX } from '../public/npc/commute-time.js';
import { WALK_SHARE } from '../public/npc/regional-crowd.js';
import { regionalize } from '../public/npc/regional-citizen.js';
assert.deepEqual(Object.keys(COMMUTE_MIN).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도');
assert.equal(commuteK('서울'), 1); assert.equal(commuteK('없는 곳'), 1);
assert.ok(commuteK('전남') < .55 && commuteK('경기') > .9 && commuteK('경기') < 1);
const P = [[0, 7.25, 'home_rest', 'home', 1, 1, 'sleep'], [7.25, 7.75, 'home_rest', 'home', 1, 1, 'home_rest'], [7.75, 8.5, 'commute_transit', 'shelter', 1.3, 0, 'commute'],
  [8.5, 12, 'work_focus', 'work', 1.2, 1, 'work'], [12, 13, 'lunch_local', 'work', 1.05, 0, 'work_lunch'], [13, 17.5, 'work_focus', 'work', 1.2, 1, 'work'],
  [17.5, 18.5, 'commute_transit', 'shelter', 1.3, 0, 'commute'], [18.5, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
const snap = JSON.stringify(P);
assert.equal(shortCommute(P, 1), P); assert.equal(shortCommute(P, 1.2), P);
const q = shortCommute(P, commuteK('전남'));
assert.equal(JSON.stringify(P), snap, '원래 일과는 안 바뀜');
const len = r => r[1] - r[0], com = p => p.filter(r => r[2] === 'commute_transit');
console.log('[info] 전남 출퇴근', com(q).map(r => (len(r) * 60).toFixed(0) + '분').join(', '));
assert.ok(Math.abs(len(com(q)[0]) - .75 * commuteK('전남')) < 1 / 60 && Math.abs(len(com(q)[1]) - commuteK('전남')) < 1 / 60);
assert.equal(q[3][0], 8.5, '출근 시각은 그대로'); assert.equal(q[6][0], 17.5, '퇴근 시각은 그대로');
assert.ok(q[1][1] > 7.75 && q[1][1] === q[2][0], '집에서 더 있다가 나섬');
assert.ok(q[7][0] < 18.5 && q[7][0] === q[6][1], '집에 일찍 닿음');
for (let i = 1; i < q.length; i++) assert.equal(q[i][0], q[i - 1][1], '빈틈 없음');
assert.ok(com(shortCommute(P, .01)).every(r => len(r) >= COMMUTE_FLOOR - 1e-9), '바닥 12분');
// regionalize: 전남 시민은 줄고, 서울 이름 그대로인 plan 참조도 같이
const base = { uuid: 'x1', age: 40, sex: '남자', occupation: '사무직', planW: P, planR: P.slice(0, 1).concat([[7.25, 24, 'home_rest', 'home', 1, 1, 'home_rest']]) }; base.plan = base.planW;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const T = { npk: [] };
const jn = regionalize(base, { sido: '전남', sigungu: '나주시', lat: 35.0, lon: 126.7 }, [], T, hash, []);
if (jn.occupation === base.occupation) { assert.ok(len(com(jn.planW)[0]) < .5, '전남 출근길 짧아짐'); }
assert.equal(jn.plan, jn.planW, 'plan은 새 planW를 가리킴');
const se = regionalize(base, { sido: '서울', sigungu: '종로구', lat: 37.57, lon: 126.98 }, [], T, hash, []);
assert.equal(se.planW, P, '서울은 그대로');
const src = fs.readFileSync('public/npc/national-citizens.js', 'utf8');
assert.match(src, /shortCommute\(varyDay\(/); assert.match(src, /planR0 = shortCommute\(/);
// 출퇴근 수단(표 27): 시도마다 걷기, 차, 대중교통 몫. 서울은 대중교통 절반 넘고, 전남은 차가 2/3
assert.deepEqual(Object.keys(COMMUTE_MODE).sort(), Object.keys(COMMUTE_MIN).sort());
for (const [k, m] of Object.entries(COMMUTE_MODE)) assert.ok(Math.abs(m[0] + m[1] + m[2] - 100) < 1.2, k);
const share = sd => { const c = { walk: 0, car: 0, transit: 0 }; for (let i = 0; i < 1000; i++) c[commuteMode(sd, (i + .5) / 1000)]++; return c; };
const sS = share('서울'), sJ = share('전남');
console.log('[info] 서울', sS, '전남', sJ);
assert.ok(sS.transit > 540 && sJ.car > 650 && sJ.transit < 140);
assert.equal(commuteMode('없는 곳', .5), 'transit');
// 걷기는 집과 일터 사이 거리로: 가까우면 모두 걷고 멀면 아무도 걷지 않는다. 나머지는 시도의 차와 대중교통 비
{ const sh = (sd, km) => { const c = { walk: 0, car: 0, transit: 0 }; for (let i = 0; i < 1000; i++) c[commuteMode(sd, (i + .5) / 1000, km)]++; return c; };
  assert.equal(sh('서울', WALK_SURE - .1).walk, 1000); assert.equal(sh('서울', WALK_MAX).walk, 0); assert.equal(sh('서울', 20).walk, 0);
  const mid = sh('서울', (WALK_SURE + WALK_MAX) / 2); assert.ok(Math.abs(mid.walk - 500) <= 2, 'half walk midway');
  const far = sh('서울', 10), m = COMMUTE_MODE.서울; assert.ok(Math.abs(far.car / 1000 - m[1] / (m[1] + m[2])) < .01, 'car share among non walkers');
  assert.ok(Math.abs(mid.car / (mid.car + mid.transit) - m[1] / (m[1] + m[2])) < .02);
  assert.equal(commuteMode('없는 곳', .5, .2), 'transit');
  assert.equal(commuteKm(null, { lat: 37.5, lon: 127 }), null); assert.ok(Math.abs(commuteKm({ lat: 37.5, lon: 127 }, { lat: 37.51, lon: 127 }) - 1.11) < .01);
  // 서울 시민 일과의 일하는 사람: 걷는 몫이 센서스(19.4%)와 10점 안, 걷는 사람은 모두 WALK_MAX 안
  const R = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), C = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8'));
  const { attachRoutine } = await import('../public/npc/work-day.js');
  let n = 0, w = 0;
  for (const raw of (C.citizens || C)) { if (!R.plans[raw.uuid]?.some(r => r[2] === 'work_focus')) continue; const c = attachRoutine(structuredClone(raw), R); n++;
    if (c.commute === 'walk') { w++; assert.ok(commuteKm(c.anchors.home, c.anchors.work) < WALK_MAX, c.uuid + ' walks too far'); } }
  assert.ok(n >= 50 && Math.abs(w / n - m[0] / 100) < .1, `walk share ${w}/${n}`);
  // 걷는 사람의 출퇴근길은 걷는 시간만큼: 일찍 나서고 늦게 닿는다. 일과는 0시부터 24시까지 이어진다
  const { walkCommute, walkHours } = await import('../public/npc/commute-time.js');
  const W = [[0, 7, 'home_rest', 'home', 1, 1, 'sleep'], [7, 8.75, 'home_rest', 'home', 1, 1, 'home_rest'], [8.75, 9, 'commute_transit', 'work', 1.3, 0, 'commute'], [9, 18, 'work_focus', 'work', 1, 1, 'work'], [18, 18.25, 'commute_transit', 'home', 1.3, 0, 'commute'], [18.25, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
  assert.equal(walkCommute(W, .5), W, 'short walk fits the row');
  const x = walkCommute(W, 1.8), need = walkHours(1.8); assert.notEqual(x, W); assert.equal(W[2][0], 8.75, 'source rows untouched');
  assert.ok(Math.abs(x[2][1] - x[2][0] - need) < .02 && x[2][1] === 9 && x[1][1] === x[2][0], 'leaves earlier');
  assert.ok(Math.abs(x[4][1] - x[4][0] - need) < .02 && x[4][0] === 18 && x[5][0] === x[4][1], 'arrives later');
  const tight = walkCommute([[0, 8.75, 'home_rest', 'home', 1, 1, 'sleep'], ...W.slice(2)], 1.8); assert.equal(tight[1][0], 8.75, 'sleep is not cut');
  let longer = 0;
  for (const raw of (C.citizens || C)) { if (!R.plans[raw.uuid]?.some(r => r[2] === 'work_focus')) continue; const c = attachRoutine(structuredClone(raw), R); if (c.commute !== 'walk') continue;
    const km = commuteKm(c.anchors.home, c.anchors.work);
    for (const p of [c.planW, c.planR]) { assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24); for (let i = 0; i < p.length; i++) { assert.ok(p[i][1] > p[i][0]); if (i) assert.ok(Math.abs(p[i][0] - p[i - 1][1]) < 1e-9); } }
    const go = c.planW.find(r => r[2] === 'commute_transit'); if (go[1] - go[0] > .26) longer++;
    assert.ok(go[1] - go[0] >= Math.min(walkHours(km), .25) - .02 || c.planW[c.planW.indexOf(go) - 1][6] === 'sleep' || c.planW[c.planW.indexOf(go) - 1][1] - c.planW[c.planW.indexOf(go) - 1][0] < .52, c.uuid + ' walk too fast'); }
  assert.ok(longer >= 5, 'walkers beyond 1 km leave earlier: ' + longer); }
// 차로 다니는 사람의 저녁 퇴근길: 달리는 시간이 아침과 저녁 통행속도의 비만큼 길다. 아침 출근길과 낮 퇴근길은 그대로
{ const { carEvening, CAR_AM_KMH, CAR_PM_KMH, CAR_FIXED } = await import('../public/npc/commute-time.js');
  const D = [[0, 7, 'home_rest', 'home', 1, 1, 'sleep'], [7, 8.5, 'commute_transit', 'home', 1.3, 1, 'commute'], [8.5, 18, 'work_focus', 'work', 1, 1, 'work'], [18, 19.5, 'commute_transit', 'work', 1.3, 1, 'commute'], [19.5, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
  const e = carEvening(D), want = CAR_FIXED + (1.5 - CAR_FIXED) * CAR_AM_KMH / CAR_PM_KMH;
  assert.notEqual(e, D); assert.equal(D[3][1], 19.5, 'source rows untouched'); assert.deepEqual(e[1], D[1], 'morning leg unchanged');
  assert.ok(Math.abs(e[3][1] - e[3][0] - want) < .02 && e[4][0] === e[3][1], 'evening leg ' + (e[3][1] - e[3][0]));
  const noon = D.map(r => r.slice()); noon[2][1] = 13; noon[3] = [13, 14.5, 'commute_transit', 'work', 1.3, 1, 'commute']; noon[4][0] = 14.5;
  assert.equal(carEvening(noon), noon, 'off peak leg unchanged');
  const R = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8')), C = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8'));
  const { attachRoutine } = await import('../public/npc/work-day.js'); let cars = 0, slow = 0;
  for (const raw of (C.citizens || C)) { if (!R.plans[raw.uuid]?.some(r => r[2] === 'work_focus')) continue; const c = attachRoutine(structuredClone(raw), R); if (c.commute !== 'car') continue; cars++;
    const p = c.planW; assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24); for (let i = 1; i < p.length; i++) { assert.ok(p[i][1] > p[i][0]); assert.ok(Math.abs(p[i][0] - p[i - 1][1]) < 1e-9); }
    const legs = p.filter(r => r[2] === 'commute_transit'); if (legs.length === 2 && legs[1][1] - legs[1][0] > legs[0][1] - legs[0][0] + .01) slow++; }
  assert.ok(cars >= 8 && slow >= 4, `car commuters ${cars}, slower evening ${slow}`); }
assert.equal(modeCommute(P, 'transit'), P);
const wk = modeCommute(P, 'walk'), cr = modeCommute(P, 'car');
assert.deepEqual(com(wk).map(r => r[3]), ['work', 'home'], '걷는 사람은 곧장');
assert.deepEqual(com(cr).map(r => [r[3], r[5]]), [['home', 1], ['work', 1]], '차는 정류장에 서지 않음(실내)');
assert.deepEqual(com(cr).map(r => [r[0], r[1]]), com(P).map(r => [r[0], r[1]]), '시각은 그대로');
assert.ok(['walk', 'car', 'transit'].includes(jn.commute));
{ let st = 0; for (let i = 0; i < 300; i++) { const c = regionalize({ ...base, uuid: 'm' + i }, { sido: '전남', sigungu: '나주시', lat: 35.0, lon: 126.7 }, [], T, hash, []); if (com(c.planW).some(r => r[3] === 'shelter')) st++; }
  console.log('[info] 전남 300명 중 출근길 정류장', st); assert.ok(st > 15 && st < 70, '전남은 열에 한두 명만 정류장'); }
assert.match(src, /modeCommute\(planR0, n\.commute\)/);
// 서울 시민(npc.js 처음 불러올 때)도 시민마다 수단을 정해 평일, 쉬는 날 일과에 씀
{ const npc = fs.readFileSync('public/npc/work-day.js', 'utf8');
  assert.match(fs.readFileSync('public/npc/npc.js', 'utf8'), /attachRoutine\(c,\s*rt\)/);
  const live=fs.readFileSync('tools/pc/world/nation.mjs','utf8');
  assert.match(live,/import \{[^}]*seoulResident[^}]*\} from '\.\/roster\.mjs'/);
  assert.match(live,/people\.citizens\.map\(seoulResident\)/);
  assert.match(fs.readFileSync('tools/pc/world/roster.mjs','utf8'),/attachRoutine\(n,\s*routines\)/);
  assert.match(npc, /import \{ commuteMode, modeCommute \} from '\.\/commute-time\.js';/);
  assert.match(npc, /c\.commute = commuteMode\('서울', /);
  assert.match(npc, /c\.planW = c\.plan = modeCommute\(varyDay\(rt\.plans\?\.\[c\.uuid\], c\), c\.commute\)/);
  assert.match(npc, /c\.planR = modeCommute\(rt\.plansRest\?\.\[c\.uuid\], c\.commute\)/); }
// Compare one of each mode through the real PC entry. The source
// templates must survive unmodified for the next player or a reload.
{
  const { people, seoulResident } = await import('../tools/pc/world/roster.mjs');
  const { attachRoutine } = await import('../public/npc/work-day.js');
  const rt = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8'));
  const missing = new Set(['walk', 'car', 'transit']);
  for (const template of people.citizens) {
    const original = structuredClone(template);
    const web = attachRoutine(structuredClone(template), rt);
    if (!missing.has(web.commute) || !com(web.planW || []).length) continue;
    const pc = seoulResident(template);
    assert.equal(pc.commute, web.commute);
    assert.deepEqual(pc.planW, web.planW);
    assert.deepEqual(pc.planR, web.planR);
    assert.equal(pc.plan, pc.planW);
    assert.deepEqual(template, original);
    missing.delete(web.commute);
    if (!missing.size) break;
  }
  assert.deepEqual([...missing], []);
}
console.log('[PASS] commute-time');
