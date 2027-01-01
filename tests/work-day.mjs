// 11차 비평 W3: 직장인 모두 같은 하루. public/npc/work-day.js varyDay 가 직업 종류와 id로 출근 시각을 나누고,
// 퇴근해 집에 온 뒤의 저녁은 집에서, 60세 이상은 일하는 날 밤 카페에 가지 않는다 (생활시간조사 기반 단순화, 추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dailyNeeds, homeMealSlot, plannedMeal, sleepPeriod } from '../public/npc/daily-life.js';
import { varyDay, jobKind, offDay, offCount, sunRests } from '../public/npc/work-day.js';
import { createDirectory } from '../public/npc/national-citizens.js';
const get = f => JSON.parse(fs.readFileSync('public/data/npc/' + f + '.json'));
const roster = get('seoul-citizens'), routines = get('routines');
const d = createDirectory(get('citizen-areas'), get('ko-personas-tables'), roster, routines, get('spawn-pool'));
const seoul = roster.citizens.map(c => ({ ...c, anchors: { ...c.anchors, ...(routines.hikes?.[c.uuid] ? { hike: routines.hikes[c.uuid] } : {}) }, plan: varyDay(routines.plans[c.uuid], c) })); // 산행 장소는 런타임처럼 routines.json hikes에서
const people = [...seoul];
for (const a of d.regions.filter(r => r.stops).slice(0, 4)) people.push(...d.list(a, false));
// 야간 근무자의 평일 휴무에도 아침 식사 뒤 한 번만 자고, 자는 동안 기력이 회복된다.
{
  const nights = people.filter(n => n.planW?.[0]?.[2] === 'work_focus');
  assert.ok(nights.length); let offs = 0;
  for (const citizen of nights) {
    const n = { ...citizen, planR: citizen.planW }; // 주말 근무자 조건으로 평일 휴무를 만든다.
    n.plan = ['04','05','06','07','08'].map(d => offDay(n, '2027-01-' + d)).find(Boolean);
    if (!n.plan) { assert.equal(offCount(n), 0, 'no weekday off only for a six day worker who rests on Sunday'); assert.ok(sunRests(n)); continue; } // 122회차
    offs++;
    const sleep = n.plan.find(r => r[6] === 'sleep');
    assert.ok(sleep && sleep[0] > 6 && sleep[1] === 15);
    assert.equal(sleepPeriod(n, n.plan[0], 2), false);
    assert.equal(sleepPeriod(n, sleep, 12), true);
    const meals = n.plan.filter(homeMealSlot);
    assert.equal(meals.length, 2);
    for (const row of meals) assert.ok(dailyNeeds(n, row[1]).hun > dailyNeeds(n, row[0]).hun, 'night shift meals restore fullness');
    assert.equal(sleepPeriod(n, n.plan.at(-1), 23.75), false);
    assert.ok(dailyNeeds(n, 14).ene > dailyNeeds(n, 8).ene);
  }
  assert.ok(offs > 0, 'some night workers still have a weekday off');
}
const emp = people.filter(n => n.plan?.some(r => r[2] === 'work_focus')).slice(0, 400);
assert.ok(emp.length >= 200, 'employed ' + emp.length);
const startOf = p => { const w = p.filter(r => r[2] === 'work_focus'); return w[0][0] === 0 && w.length > 1 ? w.at(-1)[0] : w[0][0]; };
const buckets = new Set(), byK = { prod: [], office: [], serv: [], farm: [] };
let early = 0, badMeal = 0, lateCafe = 0, bad = 0;
for (const n of emp) {
  const p = n.plan, s = startOf(p);
  buckets.add(Math.floor(s * 4));
  if (s < 8 || s >= 20) early++;
  if (s < 14) byK[jobKind(n.occupation)].push(s);
  // 행은 0시부터 24시까지 빈틈없이, 겹침 없이
  let t = 0; for (const r of p) { if (Math.abs(r[0] - t) > 1e-6 || r[1] <= r[0]) bad++; t = r[1]; } if (Math.abs(t - 24) > 1e-6) bad++;
  assert.ok(p.every(r => n.anchors[r[3]]), 'anchor ' + n.uuid);
  const home = p.findIndex((r, i) => r[2] === 'commute_transit' && i > 0 && p.slice(0, i).some(q => q[2] === 'work_focus') && r[3] === 'home');
  if (home >= 0) for (const r of p.slice(home + 1)) if (/lunch_local|dinner_local/.test(r[2]) && r[3] === 'work') badMeal++;
  if (n.age >= 60) for (const r of p) if (r[2] === 'cafe_break' && r[0] >= 19) lateCafe++;
  // 집 저녁 행은 퇴근길에 잘려도 30분이다 (전에는 5분짜리가 나왔다)
  for (const r of p) if (r[2] === 'dinner_local' && r[6] === 'meal_home') assert.ok(r[1] - r[0] > .49, `home dinner of ${Math.round((r[1] - r[0]) * 60)} min: ${n.uuid}`);
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
{
  // 퇴근 뒤 외식: 굽기가 외식으로 고른 끼니(이유 lunch_local)는 집 근처 자리에서 밖에서 먹고, 나머지는 집밥 (모두 집밥으로 바뀌어 평일 저녁 외식이 0%였다)
  const A = { home: { lat: 37.5, lon: 127 }, work: { lat: 37.55, lon: 127.05 }, shelter: { lat: 37.501, lon: 127.001 } };
  const base = [[0, 7, 'home_rest', 'home', 1, 1, 'sleep'], [7, 8, 'commute_transit', 'shelter', 1.3, 0, 'commute'], [8, 17, 'work_focus', 'work', 1.2, 1, 'work'], [17, 18, 'commute_transit', 'shelter', 1.3, 0, 'commute']];
  const day = (why, anchors = A) => varyDay([...base, [18, 20, 'home_rest', 'home', 1, 1, 'home_rest'], [20, 21, 'lunch_local', 'work', 1.05, 0, why], [21, 24, 'home_rest', 'home', 1, 1, 'home_rest']], { uuid: 'eve-meal', age: 40, occupation: '사무 보조원', anchors });
  const m = p => p.find(r => r[2] === 'lunch_local' && p.indexOf(r) > p.findIndex(q => q[2] === 'work_focus'));
  const out = m(day('lunch_local')), far = m(day('lunch_local', { ...A, shelter: { lat: 37.53, lon: 127 } })), inn = m(day('work_lunch'));
  assert.deepEqual([out[3], out[5], out[6]], ['shelter', 0, 'lunch_local'], 'chosen eat-out stays out, near home');
  assert.deepEqual([far[3], far[6]], ['home', 'lunch_local'], 'no stop within 1.5 km: home area');
  assert.deepEqual([inn[3], inn[5], inn[6]], ['home', 1, 'meal_home'], 'other meals after work are eaten at home');
}
assert.equal(bad, 0, 'plan rows must tile 0 to 24');
{
  // 늦게까지 일하는 사람은 일터에서 저녁을 먹고(굽기의 WORK_DINNER) 집에 와서 다시 먹지 않는다
  const row = (a, b, k, at, why) => [a, b, k, at, 1, 1, why];
  const plan = [row(0, 7, 'home_rest', 'home', 'sleep'), row(7, 8.25, 'home_rest', 'home', 'home_rest'), row(8.25, 9, 'commute_transit', 'shelter', 'commute'), row(9, 12, 'work_focus', 'work', 'work'),
    row(12, 13, 'lunch_local', 'work', 'work_lunch'), row(13, 18.5, 'work_focus', 'work', 'work'), row(18.5, 19, 'lunch_local', 'work', 'work_dinner'), row(19, 20.5, 'work_focus', 'work', 'work'),
    row(20.5, 21.25, 'commute_transit', 'shelter', 'commute'), row(21.25, 24, 'home_rest', 'home', 'home_rest')];
  const p = varyDay(plan, { uuid: 'late-worker', age: 40, occupation: '경영 관련 사무원' }), meals = p.filter(r => /lunch_local|dinner_local/.test(r[2]));
  assert.equal(meals.filter(r => r[6] === 'work_dinner').length, 1, 'dinner at work is kept');
  assert.equal(meals.length, 2, 'lunch and one dinner, no second dinner at home');
  assert.ok(plannedMeal(p, 18.5), 'skip an extra dinner while fast-forwarding');
  const eveningOut = [row(17.5, 18.75, 'lunch_local', 'leisure', 'lunch_local')];
  assert.ok(plannedMeal(eveningOut, 18.5));
  assert.ok(!plannedMeal(eveningOut, 12.5), 'an evening outing does not replace lunch');
  assert.equal(plannedMeal(plan.filter(r => r[6] !== 'work_dinner'), 18.5), false, 'keep the fallback without dinner');
  const late = { plan: [...plan.slice(0, 5), row(13, 20, 'work_focus', 'work', 'work'), row(20, 20.5, 'lunch_local', 'work', 'work_dinner')] };
  assert.ok(dailyNeeds(late, 20).hun < dailyNeeds(late, 18.5).hun, 'wait for the scheduled dinner');
  assert.ok(dailyNeeds(late, 20.5).hun > dailyNeeds(late, 20).hun);
  const worker = { uuid: 'rest-dinner-b', planW: p, planR: p }; // 평일 휴무가 있는 사람 (122회차: 일요일을 쉬고 엿새 일하면 평일 휴무가 없다)
  assert.ok(offCount(worker) > 0);
  const rest = ['04','05','06','07','08'].map(d => offDay(worker, '2027-01-' + d)).find(Boolean);
  assert.ok(rest.some(r => r[2] === 'dinner_local' && homeMealSlot(r)), 'day off dinner is cooked at home');
  const q = varyDay(plan.map(r => r[6] === 'work_dinner' ? row(18.5, 19, 'work_focus', 'work', 'work') : r), { uuid: 'late-worker', age: 40, occupation: '경영 관련 사무원' });
  assert.ok(q.some(r => r[2] === 'dinner_local' && r[3] === 'home'), 'without it a home dinner is added after the commute');
  // 일찍 끝나는 사람의 집 저녁은 퇴근 직후(13시대)가 아니라 18시부터, 퇴근 뒤 나들이가 먼저 오는 사람은 집에 돌아온 뒤에
  const who = { uuid: 'late-worker', age: 40, occupation: '경영 관련 사무원' };
  // 출근이 25분 밀려도 저녁 30분과 다음 외출을 지킨다. 구운 집 저녁을 그대로 자르면 5분만 남는다.
  const baked = [row(0, 7, 'home_rest', 'home', 'sleep'), row(7, 7.75, 'home_rest', 'home', 'home_rest'),
    row(7.75, 8.5, 'commute_transit', 'work', 'commute'), row(8.5, 17.5, 'work_focus', 'work', 'work'),
    row(17.5, 18.25, 'commute_transit', 'home', 'commute'), row(18.25, 18.75, 'dinner_local', 'home', 'meal_home'),
    row(18.75, 19.5, 'home_rest', 'home', 'home_rest'), row(19.5, 20.5, 'exercise_run', 'leisure', 'exercise_run'),
    row(20.5, 24, 'home_rest', 'home', 'home_rest')];
  const adjusted = varyDay(baked, who), meal = adjusted.filter(homeMealSlot);
  assert.equal(meal.length, 1);
  assert.equal(meal[0][1] - meal[0][0], .5);
  assert.equal(adjusted.find(r => r[2] === 'exercise_run')[0], 19.5);
  const evening = [row(0, 18, 'home_rest', 'home', 'home_rest'), row(18, 23, 'work_focus', 'work', 'work'), row(23, 24, 'home_rest', 'home', 'sleep')];
  const off = ['04','05','06','07','08'].map(d => offDay({ ...who, planW: evening, planR: evening }, '2027-01-' + d)).find(Boolean);
  assert.deepEqual(off.filter(homeMealSlot).map(r => r.slice(0, 2)), [[18, 18.5]]);
  const early = varyDay([row(0, 7, 'home_rest', 'home', 'sleep'), row(7, 8.25, 'home_rest', 'home', 'home_rest'), row(8.25, 9, 'commute_transit', 'shelter', 'commute'), row(9, 13, 'work_focus', 'work', 'work'),
    row(13, 13.75, 'commute_transit', 'shelter', 'commute'), row(13.75, 24, 'home_rest', 'home', 'home_rest')], who).filter(r => r[2] === 'dinner_local');
  assert.equal(early.length, 1); assert.ok(early[0][0] >= 18 && early[0][0] < 18.01, 'home dinner at 18:00, not right after an early commute: ' + early[0][0]);
  const outing = varyDay([row(0, 7, 'home_rest', 'home', 'sleep'), row(7, 8.25, 'home_rest', 'home', 'home_rest'), row(8.25, 9, 'commute_transit', 'shelter', 'commute'), row(9, 17.5, 'work_focus', 'work', 'work'),
    row(17.5, 18.25, 'commute_transit', 'shelter', 'commute'), row(18.25, 19.5, 'cafe_break', 'shelter', 'cafe_break'), row(19.5, 24, 'home_rest', 'home', 'home_rest')], who);
  const od = outing.filter(r => r[2] === 'dinner_local'), cafe = outing.find(r => r[2] === 'cafe_break');
  assert.equal(od.length, 1); assert.ok(cafe && Math.abs(od[0][0] - cafe[1]) < .01, 'dinner at home right after the outing');
  for (const p2 of [outing]) assert.ok(p2.every((r, i) => !i || Math.abs(r[0] - p2[i - 1][1]) < 1e-6) && p2.at(-1)[1] === 24, 'rows still tile the day');
}
assert.ok(buckets.size >= 25, 'distinct quarter-hour starts ' + buckets.size);
assert.ok(early / emp.length >= .08, 'early or night ' + early / emp.length);
assert.equal(badMeal, 0, 'meal at the work anchor after the commute home');
assert.equal(lateCafe, 0, 'late cafe for 60+ on a workday');
assert.ok(byK.prod.length >= 5 && mean(byK.office) - mean(byK.prod) >= .5, `prod ${mean(byK.prod)} office ${mean(byK.office)}`);
// 농사짓는 시민(농림어업)은 6~7시에 나간다 (FARM_START, 추정)
assert.ok(byK.farm.every(s => s >= 5.9 && s <= 7.1), 'farm starts ' + byK.farm);
assert.equal(jobKind('기반산업 농림어업'), 'farm'); assert.equal(jobKind('제조 기능원'), 'prod');
{ const c = seoul.find(n => n.plan?.some(r => r[2] === 'work_focus')), f = { ...c, occupation: '기반산업 농림어업' }, p = varyDay(routines.plans[c.uuid], f);
  const w = p.find(r => r[2] === 'work_focus'); assert.ok(w[0] >= 6 && w[0] <= 7.1, 'farmer works from ' + w[0]);
  assert.ok(!p.some(r => r[2] === 'park_leisure' && r[1] <= w[0]), 'no park walk before farm work'); }
// 같은 사람은 늘 같은 하루 (결정적)
assert.deepEqual(varyDay(routines.plans[seoul[0].uuid], seoul[0]), seoul[0].plan);
console.log(`[PASS] work-day: ${emp.length} employed, ${buckets.size} quarter-hour starts, ${(early / emp.length * 100).toFixed(1)}% before 8:00 or nights, 0 meals at work after the commute home, production ${mean(byK.prod).toFixed(2)}h vs office ${mean(byK.office).toFixed(2)}h (n ${byK.prod.length}/${byK.office.length}/${byK.serv.length})`);

{ // 185회차: 사무직 등이 집을 나서는 시(통계청 통근 근로자 이동 특성 2024: 6시대 15.7 %, 7시대 31.5, 8시대 28.7)와 정오 둘레의 직장 점심
  const plan = [[0, 7, 'home_rest', 'home', 1, 1, 'sleep'], [7, 8.25, 'home_rest', 'home', 1, 1, 'home_rest'], [8.25, 9, 'commute_transit', 'work', 1.3, 0, 'commute'], [9, 12, 'work_focus', 'work', 1.2, 1, 'work'],
    [12, 13, 'lunch_local', 'work', 1, 0, 'work_lunch'], [13, 18, 'work_focus', 'work', 1.2, 1, 'work'], [18, 18.75, 'commute_transit', 'home', 1.3, 0, 'commute'], [18.75, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
  const N = 2000, leave = Array(24).fill(0), quit = Array(24).fill(0);
  for (let i = 0; i < N; i++) {
    const p = varyDay(plan, { uuid: 'office-' + i, age: 40, occupation: '경영 관련 사무원' }), lunch = p.filter(r => r[6] === 'work_lunch');
    leave[Math.floor(p.find(r => r[2] === 'commute_transit')[0])]++;
    const work = p.filter(r => r[2] === 'work_focus'), stay = work.at(-1)[1] - work[0][0];
    quit[Math.floor(work.at(-1)[1] + 1e-9)]++;
    assert.ok(stay >= 8.25 - 1e-6 && stay <= 9.75 + 1e-6, 'a full day stays a full day ' + stay);
    assert.ok(lunch.length === 1 && Math.abs(lunch[0][0] - 12) < .6 && Math.abs(lunch[0][1] - lunch[0][0] - 1) < 1e-6, 'lunch near noon ' + JSON.stringify(lunch));
    assert.ok(p.every((r, k) => r[1] > r[0] && (!k || Math.abs(r[0] - p[k - 1][1]) < 1e-6)), 'the day has no gap');
  }
  console.log('office workers leave home at 6, 7, 8, 9:', [6, 7, 8, 9].map(h => (100 * leave[h] / N).toFixed(1)).join(' '));
  assert.ok((quit[17] + quit[18]) / N > .7, 'most quit between 17:00 and 19:00 (186회차) ' + quit);
  assert.ok(leave[6] / N > .08 && leave[7] / N < .42 && leave[8] / N < .42, 'departures are spread over the morning');
}
