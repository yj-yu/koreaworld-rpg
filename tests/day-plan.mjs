// 날마다 달라지는 일과 (public/npc/work-day.js dayPlan): 쉬는 날 산행은 그날의 일부만 간다.
//   전에는 쉬는 날 산행이 있는 시민이 쉬는 날마다 산에 갔다 (docs/research/frontiers/findings/2026-12-21-day-to-day-variation.md).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRegionalCitizens } from '../public/npc/regional-citizen.js';
import { hashString, planAt, computeSpawnWeight } from '../public/npc/core.js';
import { startDay, planForDay, dayPlan, HIKE_DAY, dayKey, restPlan, offDay, OFF_DAYS, offCount, sunRests, SUN_WORK, OFF_ERRAND, weekPlan, varyDay } from '../public/npc/work-day.js';
const R = JSON.parse(fs.readFileSync(new URL('../public/data/npc/routines.json', import.meta.url), 'utf8'));
const hikers = Object.entries(R.plansRest).filter(([, p]) => p.some(r => r[2] === 'hike'));
assert.ok(hikers.length >= 10, `rest day hikers ${hikers.length}`);
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

let go = 0, all = 0;
for (const [uuid, plan] of hikers) {
  const before = JSON.stringify(plan); let mine = 0;
  for (const d of days) {
    const p = dayPlan(plan, { uuid }, d);
    assert.deepEqual(planForDay({ uuid, planR: plan }, true, d, false), p);
    assert.deepEqual(p, dayPlan(plan, { uuid }, d), 'same day, same plan');
    all++;
    if (p === plan) { go++; mine++; continue; }
    // 산에 가지 않는 날: 산행 행이 없고, 하루가 빈틈없이 이어지며, 그 시간은 집이다
    assert.ok(!p.some(r => r[2] === 'hike' || /^hike/.test(r[3])), `${uuid} ${d}: no hike row left`);
    assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
    for (let i = 1; i < p.length; i++) assert.equal(p[i][0], p[i - 1][1], `${uuid} ${d}: rows are contiguous`);
    const h = plan.find(r => r[2] === 'hike'), at = p.find(r => r[0] <= h[0] && r[1] > h[0]);
    assert.ok(at[2] === 'home_rest' && at[3] === 'home' && at[6] !== 'sleep', `${uuid} ${d}: home and awake at the hike hour`);
    // 다른 집 밖 행은 그대로다
    assert.deepEqual(p.filter(r => r[3] !== 'home'), plan.filter(r => r[2] !== 'hike' && r[3] !== 'home'));
  }
  assert.equal(JSON.stringify(plan), before, 'the baked plan is not changed');
  assert.ok(mine < days.length, `${uuid} does not hike on every rest day`);
}
const share = go / all;
assert.ok(share > .1 && share < .35, `hike day share ${share.toFixed(3)} (HIKE_DAY ${HIKE_DAY})`);
// 산행이 없는 일과, 날짜가 없는 호출(요일을 고정한 점검)은 같은 배열을 돌려준다
const [u0, p0] = Object.entries(R.plansRest).find(([, p]) => !p.some(r => r[2] === 'hike'));
assert.equal(dayPlan(p0, { uuid: u0 }, days[0]), p0);
assert.equal(dayPlan(hikers[0][1], { uuid: hikers[0][0] }, null), hikers[0][1]);
assert.equal(dayPlan(null, {}, days[0]), null);
// 실행 쪽은 쉬는 날 일과를 고를 때 이 단계를 거친다
const manager = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(manager, /startDay\(residents, homeIn, on, dk, sn\)/);
assert.match(manager, /if \(result\.fresh\) \{\s+applyDay\(n\)/);
assert.match(manager, /\.resolve\(u, restOn\);\s+applyDay\(n\)/);
// 날짜 키와 쉬는 날 일과 고르기 (57회차): 한국 날짜로 가르고, 요일을 고정한 점검에서는 가르지 않는다. 식구의 쉬는 날 일과도 같은 단계를 거친다
assert.equal(dayKey(Date.UTC(2027, 0, 1, 14, 59)), '2027-01-01'); assert.equal(dayKey(Date.UTC(2027, 0, 1, 15, 0)), '2027-01-02'); // 한국 자정
{
  const [u, p] = hikers[0], c = { uuid: u, planR: p, planW: R.plans[u] }, off = days.find(d => dayPlan(p, c, d) !== p);
  assert.deepEqual(planForDay(c, true, off), dayPlan(p, c, off));
  assert.deepEqual(restPlan(c, off), dayPlan(p, c, off)); assert.equal(restPlan({ uuid: u, planW: R.plans[u] }, off), R.plans[u], 'no rest plan: the weekday plan');
  globalThis.__game = { weekday: 6 }; assert.equal(dayKey(), null); assert.equal(restPlan(c), p, 'pinned weekday keeps the baked plan'); delete globalThis.__game;
  const fam = fs.readFileSync(new URL('../public/god/family.js', import.meta.url), 'utf8'), out = fs.readFileSync(new URL('../public/home/famout.js', import.meta.url), 'utf8');
  assert.match(fam, /c\.plan = o\.rest \? restPlan\(c\) :/); assert.match(out, /p\.c\.plan = N\.rest \? F\.restPlan\(p\.c\) :/);
}
// 평일 휴무 (62회차): 쉬는 날에도 일하는 시민은 한 주 7일을 일했다. 평일 가운데 시민마다 정해진 이틀을 쉰다 (추정: 주 5일 근무)
const C = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url), 'utf8')).citizens;
const week = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2027, 0, 4 + i)).toISOString().slice(0, 10)); // 2027-01-04는 월요일
// 집을 보정한 뒤 장보기만 가까운 실제 역 주변으로 옮긴다. 원본은 가족과 지방 시민도 빌려 쓴다.
{
  const shop = plan => plan.find(r => r[2] === 'errand_shop');
  let moved = 0, kept = 0;
  for (const sample of C) {
    const c = structuredClone(sample);
    c.planW = varyDay(R.plans[c.uuid], c);
    c.planR = R.plansRest[c.uuid];
    if (shop(c.planR)?.[3] !== 'home') continue;
    const { home, shelter } = c.anchors;
    Object.assign(home, R.homes?.[c.uuid]);
    const d = Math.hypot((home.lat - shelter.lat) * 111e3, (home.lon - shelter.lon) * 88.4e3);
    const near = shelter.stationId && d <= (c.age >= 65 && !c.anchors.work ? 1000 : 1500);
    const before = structuredClone(c.planR);
    c.plan = planForDay(c, true, week[5]);
    const row = shop(c.plan), h = (row[0] + row[1]) / 2;
    assert.equal(row[3], near ? 'shelter' : 'home');
    assert.deepEqual(computeSpawnWeight(c, { todHour: h, weather: 'clear' }).target, near ? shelter : home);
    assert.deepEqual(c.planR, before);
    assert.deepEqual(shop(planForDay(c, true, week[6])), row);
    if (!near) { kept++; continue; }
    moved++;
    delete shelter.stationId;
    assert.deepEqual(restPlan(c, week[5]), dayPlan(c.planR, c, week[5]), 'no station on a regional stop');
  }
  assert.ok(moved && kept);
}
let seven = 0, one = 0, errands = 0, offN = 0, sunOff = 0;
for (const c of C) {
  const planW = varyDay(R.plans[c.uuid], c), planR = R.plansRest[c.uuid], o = { uuid: c.uuid, planW, planR, anchors: c.anchors }, before = JSON.stringify(planW);
  const offs = week.map(d => offDay(o, d));
  for (const [i,d] of week.slice(0,5).entries()) {
    assert.deepEqual(planForDay(o, false, d, false), offs[i] || planW);
    if (offs[i]) assert.deepEqual(planForDay(o, false, d, true), offs[i], 'day off takes priority on exam day');
  }
  assert.equal(offs[5], null); assert.equal(offs[6], null); // 토, 일은 쉬는 날 일과가 맡는다
  if (!planR.some(r => r[2] === 'work_focus')) { assert.ok(offs.every(x => x === null), 'no weekend work: no weekday off'); continue; }
  seven++;
  const sun = +sunRests(o), k = offCount(o); assert.ok(k + sun === 1 || k + sun === OFF_DAYS); one += k + sun === 1; sunOff += sun; // 일요일을 쉬면 평일 휴무가 하루 적다 (122회차)
  { const su = restPlan(o, week[6]), sa = restPlan(o, week[5]); assert.ok(sa.some(r => r[2] === 'work_focus'), `${c.uuid}: works on Saturday`); assert.equal(su.some(r => r[2] === 'work_focus' || r[2] === 'commute_transit' || r[3] === 'work'), !sun, `${c.uuid}: Sunday work follows sunRests`); assert.equal(su[0][0], 0); assert.equal(su.at(-1)[1], 24); for (let i = 1; i < su.length; i++) assert.equal(su[i][0], su[i - 1][1]); }
  // 125회차: 평일에 든 공휴일(쉬는 날 일과를 쓰는 금요일)도 일요일처럼 본다
  { const ho = planForDay(o, true, week[4], false); assert.equal(ho.some(r => r[2] === 'work_focus' || r[2] === 'commute_transit' || r[3] === 'work'), !sun, `${c.uuid}: holiday work follows sunRests`); assert.equal(ho.at(-1)[1], 24); }
  // 한 주에 하루만 쉬는 사람 (OFF_ONE, 빌려 쓴 추정)
  assert.equal(offs.filter(Boolean).length, k, `${c.uuid}: ${k} weekdays off`);
  for (const p of offs.filter(Boolean)) {
    assert.ok(!p.some(r => r[2] === 'work_focus' || r[2] === 'commute_transit' || r[3] === 'work'), `${c.uuid}: no work, commute or workplace row on the day off`);
    assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
    for (let i = 1; i < p.length; i++) assert.equal(p[i][0], p[i - 1][1], `${c.uuid}: rows are contiguous`);
    assert.ok(p.every(r => c.anchors[r[3]] || /^hikeR?$/.test(r[3])), `${c.uuid}: every place exists`);
    // 쉬는 평일의 장보기 (64회차): 많아야 한 번, 한 시간, 낮, 집 쪽 자리
    const er = p.filter(r => r[2] === 'errand_shop'); assert.ok(er.length <= 1); errands += er.length; offN++;
    if (er[0] && !planW.some(r => r[2] === 'errand_shop')) { assert.ok(Math.abs(er[0][1] - er[0][0] - OFF_ERRAND) < 1e-6 && er[0][0] >= 10 && er[0][1] <= 19); assert.ok(er[0][3] === 'home' || er[0][3] === 'shelter'); }
  }
  assert.equal(JSON.stringify(planW), before, 'the weekday plan is not changed');
  assert.deepEqual(offDay(o, week[0]), offDay(o, week[0])); assert.equal(offDay(o, null), null, 'pinned weekday: no day off');
}
assert.ok(seven >= 5, `citizens working on rest days ${seven}`);
assert.ok(errands / offN > .8, `days off with an errand ${errands} of ${offN}`);
assert.ok(one >= 1 && one < seven, `six day workers ${one} of ${seven}`);
// 일요일에도 일하는 몫은 SUN_WORK 근처 (2023년 근로환경조사 토요일 26.9%, 일요일 10.7%의 비; 13명이라 넓게 본다)
assert.equal(SUN_WORK, .4); assert.ok(sunOff >= seven * .35 && sunOff <= seven * .85, `Sunday off ${sunOff} of ${seven}`); assert.equal(offCount({ uuid: 'x', planR: [[0, 24, 'home_rest', 'home', 1, 1, 'sleep']] }), 0);
// 삼성역에서 같은 시간에 다른 활동을 하던 구버전 일과를 그대로 재생한다.
{
  const sample = { uuid: 'friday-shopper',
    anchors: { home: { label: '집', lat: 37.51, lon: 127.06 }, shelter: { label: '삼성역', lat: 37.5088, lon: 127.0631 } },
    planR: [[10.5, 12, 'cafe_break', 'shelter', 1, 0, 'cafe_break']] };
  const plan = [[10.5, 12, 'errand_shop', 'home', 1, 0, 'errand_shop']];
  // The baked time and a personal Friday offset must both clear the
  // previous entrance when the Saturday activity changes at the station.
  for (const [planW, start] of [[plan, 10.5], [varyDay(plan, sample), 11]]) {
    const c = { ...sample, planW };
    const inside = new Map(), todHour = start + .25;
    startDay([c], inside, false, '2027-01-08', false);
    assert.equal(planAt(c, todHour)[0], start);
    assert.equal(planAt(c, todHour)[2], 'errand_shop');
    for (const key of ['2027-01-09', '2027-01-10']) {
      inside.set(c.uuid, planAt(c, todHour)[0]);
      startDay([c], inside, true, key, false);
      assert.equal(planAt(c, todHour)[0], 10.5);
      assert.ok(!inside.has(c.uuid));
      const { target, activity } = computeSpawnWeight(c, { todHour, weather: 'clear' });
      assert.deepEqual([target.label, activity], ['삼성역', 'cafe_break']);
    }
  }
}
// 금요일에 일터에 들어간 뒤 주말 같은 시각에 모임에 나가면 전날의 입장 기록으로 숨지 않는다.
{
  let checked = 0;
  for (const sample of C) {
    const c = { ...sample, planW: varyDay(R.plans[sample.uuid], sample), planR: R.plansRest[sample.uuid] };
    const work = c.planW.find(r => r[2] === 'work_focus' && c.planR.some(t =>
      t[0] === r[0] && t[2] === 'social_chat' && t[3] === 'leisure'));
    if (!work || offDay(c, '2027-01-08')) continue;
    const inside = new Map(), h = work[0] + .1;
    startDay([c], inside, false, '2027-01-08', false);
    assert.equal(planAt(c, h)[2], 'work_focus');
    for (const key of ['2027-01-09', '2027-01-10']) {
      inside.set(c.uuid, planAt(c, h)[0]);
      startDay([c], inside, true, key, false);
      assert.equal(planAt(c, h)[0], work[0]);
      assert.ok(!inside.has(c.uuid));
      const { target, activity } = computeSpawnWeight(c, { todHour: h, weather: 'clear' });
      assert.deepEqual([target.label, activity], [c.anchors.leisure.label, 'social_chat']);
    }
    checked++;
  }
  assert.ok(checked > 0, 'a Friday shift and weekend meeting beginning at the same time');
}
// 금요일에 본 지방 거리 시민과 토요일에 처음 본 시민의 토요일 일과는 같다.
{
  assert.match(manager, /regCit\.updatePlans\(applyDay\)/);
  const region = { sido: '경기', sigungu: '과천시', lat: 37.43, lon: 126.99 };
  const create = () => createRegionalCitizens({ hash: hashString, T: { npk: [] } });
  const pool = C.map(c => ({ ...c, planW: R.plans[c.uuid], planR: R.plansRest[c.uuid] }));
  const friday = create(), saturday = create();
  const apply = (rest, key) => n => { n.plan = planForDay(n, rest, key, false); };
  friday.updatePlans(apply(false, '2027-01-08'));
  const original = friday.poolAt(region, pool).pool;
  const before = original.map(n => n.plan);
  for (const regions of [friday, saturday]) regions.updatePlans(apply(true, '2027-01-09'));
  assert.equal(friday.poolAt(region, pool).pool, original);
  assert.ok(original.some((n, i) => n.plan !== before[i]));
  assert.deepEqual(original.map(n => n.plan), saturday.poolAt(region, pool).pool.map(n => n.plan));
}
// 식구도 평일 휴무를 거친다 (66회차): 날짜가 바뀌면 다시 고른다
{
  const fam = fs.readFileSync(new URL('../public/god/family.js', import.meta.url), 'utf8'), out = fs.readFileSync(new URL('../public/home/famout.js', import.meta.url), 'utf8');
  assert.match(fam, /c\.plan = o\.rest \? restPlan\(c\) : weekPlan\(c\);/); assert.match(out, /dk !== body\.dk/); assert.match(out, /F\.restPlan\(p\.c\) : F\.weekPlan\(p\.c\)/);
  // 평일 휴무가 있는 사람으로 본다 (일요일을 쉬고 엿새 일하는 사람은 평일 휴무가 없다, 122회차)
  const c = C.find(c => R.plansRest[c.uuid].some(r => r[2] === 'work_focus') && offCount({ uuid: c.uuid, planR: R.plansRest[c.uuid] }) > 0), o = { uuid: c.uuid, planW: varyDay(R.plans[c.uuid], c), planR: R.plansRest[c.uuid], anchors: c.anchors };
  const off = week.find(d => offDay(o, d)), on = week.slice(0, 5).find(d => !offDay(o, d));
  assert.deepEqual(planForDay(o, false, off, true), offDay(o, off), 'a day off takes priority over the exam shift');
  assert.deepEqual(weekPlan(o, off), offDay(o, off)); assert.equal(weekPlan(o, on), o.planW); assert.equal(weekPlan(o, null), o.planW);
  assert.equal(weekPlan({ plan: o.planW }, on), o.planW, 'no weekday plan: the current plan');
}
console.log(`[PASS] day plan: ${hikers.length} rest day hikers, hike on ${(share * 100).toFixed(1)}% of rest days over ${days.length} days`);
