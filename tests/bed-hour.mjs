// 잠드는 시각: 평균은 2024년 생활시간조사(23시 28분), 사람마다 다르고, 같은 사람은 늘 같다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sleepHours } from '../scripts/lib/routine-sleep.mjs';
import { varyDay } from '../public/npc/work-day.js';
import { bedHour, sleepPeriod, dailyNeeds, wakeHour, skipsBreakfast } from '../public/npc/daily-life.js';

const C = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url), 'utf8'));
const ai = C.npkSchemaColumns.indexOf('age');
const people = C.citizens.map(c => Array.isArray(c) ? { uuid: c[0], age: c[ai] } : { uuid: c.uuid, age: c.age });
const beds = people.map(n => bedHour(n)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
assert.ok(new Set(beds.map(b => b.toFixed(2))).size > people.length / 3, 'citizens do not all fall asleep at one time');
assert.ok(beds.every(b => b > 21.5 && b < 25.6), 'bedtimes stay between 21:30 and 01:36');
for (const n of people) assert.equal(bedHour({ uuid: n.uuid, age: n.age }), bedHour(n), 'same citizen, same bedtime');

// 조사의 나이 구성(추정)으로 가중한 평균이 23시 28분에서 6분 안
const W = [0, .10, .13, .14, .17, .18, .28], synth = [];
for (let d = 1; d <= 6; d++) for (let i = 0; i < 4000; i++) synth.push([d, bedHour({ uuid: `s${d}-${i}`, age: d * 10 + (i % 10) })]);
const wm = [1, 2, 3, 4, 5, 6].reduce((s, d) => s + W[d] * mean(synth.filter(x => x[0] === d).map(x => x[1])), 0);
assert.ok(Math.abs(wm - (23 + 28 / 60)) < .1, `weighted mean bedtime ${wm.toFixed(3)} is near 23:28`);
const m = d => mean(synth.filter(x => x[0] === d).map(x => x[1]));
assert.ok(m(2) > m(4) && m(4) > m(6), 'people in their twenties go to bed later than those in their forties, seniors earliest');

// 일과 행과 함께: 저녁 집 행에서는 잠들기 전까지 깨어 있고, 자정을 넘겨 자는 사람은 새벽 수면 행 앞머리에도 깨어 있다
const late = synth.map(x => x[1]).findIndex(b => b > 24.4), early = synth.map(x => x[1]).findIndex(b => b < 22.4);
const mk = i => ({ uuid: `s${synth[i][0]}-${i % 4000}`, age: synth[i][0] * 10 + (i % 4000 % 10), plan: [[0, 7, 'home_rest', 'home', 1, 1, 'sleep']] });
const L = mk(late), E = mk(early), eve = [20, 24, 'home_rest', 'home', 1, 1, 'home_rest'], dawn = [0, 7, 'home_rest', 'home', 1, 1, 'sleep'];
assert.equal(sleepPeriod(L, eve, 23.5), false);
assert.equal(sleepPeriod(L, dawn, .2), false);
assert.equal(sleepPeriod(L, dawn, 2), true);
assert.equal(sleepPeriod(E, eve, 22.5), true);
assert.equal(sleepPeriod(E, eve, 21), false);
assert.equal(sleepPeriod({ plan: [[0, 6, 'work_focus']] }, [7, 18, 'home_rest'], 12), true, 'night shift day sleep unchanged');
// 실제 수면 판정으로 평일 5일과 쉬는 날 2일을 센다. 야간 근무자의 아침 기상 시각은 null이다.
const R = JSON.parse(fs.readFileSync(new URL('../public/data/npc/routines.json', import.meta.url), 'utf8'));
const nightWorker = {uuid:'night'};
const nightPlan = [[0,7,'work_focus'],[7,7.75,'commute_transit'],[7.75,16,'home_rest'],[16,24,'exercise_run']];
assert.equal(wakeHour(nightPlan), null);
// 야간 근무와 외출 중인 저녁은 취침 시각에서 단순히 빼면 잠으로 잘못 센다.
assert.equal(sleepHours(L, nightPlan), 7.25, 'a late bedtime never gives negative sleep on a night shift');
assert.equal(sleepHours(E, [dawn, [7, 23, 'work_focus'], [23, 24, 'home_rest']]), dawn[1] + 1, 'a late shift delays sleep until home');
assert.equal(sleepHours(nightWorker, nightPlan), 7.25, 'sleep after a night shift counts through 15:00');
for (const [age, target] of [[20, 8 + 26 / 60], [30, 8 + 6 / 60]]) {
  const sample = C.citizens.filter(c => c.age >= age && c.age < age + 10);
  const avg = mean(sample.map(c => {
    const weekday = varyDay(R.plans[c.uuid], c);
    return (5 * sleepHours(c, weekday) + 2 * sleepHours(c, R.plansRest[c.uuid])) / 7;
  }));
  console.log('Weekly sleep', age, sample.length, avg.toFixed(3));
  assert.ok(Math.abs(avg - target) < .2, `${age}s weekly sleep ${avg.toFixed(2)} h`);
}
// 낮잠 행 (53회차): 구운 일과의 이유 'nap' 행은 자는 시간이고, 그 앞뒤의 집 시간은 깨어 있다. 기상 시각은 첫 행 그대로다
{
  const P = [[0, 6.5, 'home_rest', 'home', 1, 1, 'sleep'], [6.5, 13.25, 'home_rest', 'home', 1, 1, 'home_rest'], [13.25, 14.25, 'home_rest', 'home', 1, 1, 'nap'], [14.25, 24, 'home_rest', 'home', 1, 1, 'home_rest']], N = { uuid: 'nap-case', age: 70, plan: P };
  assert.equal(sleepPeriod(N, P[2], 13.5), true, 'nap row is sleep');
  assert.equal(sleepPeriod(N, P[1], 13), false, 'awake before the nap');
  assert.equal(sleepPeriod(N, P[3], 15), false, 'awake after the nap');
  assert.equal(wakeHour(P), 6.5, 'the nap does not move the wake hour');
  const begin = dailyNeeds(N, 13.25).ene, half = dailyNeeds(N, 13.75).ene;
  assert.ok(Math.abs(half - Math.min(1, begin + .105 / 2)) < 1e-9, 'half an hour asleep when joining a citizen');
  assert.ok(dailyNeeds(N, 14.25).ene >= half && dailyNeeds(N, 14.5).ene < dailyNeeds(N, 14.25).ene,
    'resting awake after the nap does not keep recovering');
  for (const plans of [R.plans, R.plansRest]) for (const [uuid, plan] of Object.entries(plans)) {
    for (const [a,b,,,,,why] of plan) if (why === 'nap') {
      const n = { uuid, plan }, before = dailyNeeds(n, a), after = dailyNeeds(n, b);
      assert.ok(after.ene >= before.ene && (after.ene === 1 || after.ene > before.ene), 'a nap spent energy');
      assert.ok(after.hun <= before.hun, 'a nap is not a meal');
    }
  }
  assert.ok(Math.abs(sleepHours(N, P) - (6.5 + 24 - bedHour(N) + 1)) < 1e-9, 'count the nap once');
  let naps = 0, people = 0; for (const p of [...Object.values(R.plans), ...Object.values(R.plansRest)]) { people++; for (const r of p) if (r[6] === 'nap') { naps++; assert.ok(r[2] === 'home_rest' && r[3] === 'home' && r[0] >= 13 && r[1] <= 16.5 && Math.abs(r[1] - r[0] - 1) < .01, `nap row ${r}`); } }
  assert.ok(naps >= 30 && naps <= people * .5, `naps ${naps} of ${people} person-days`); // 추정 몫: 조사의 낮잠 평균(하루 30분쯤)을 넘지 않는다
}
// 집 저녁 행(dinner_local)은 끼니이자 집에 있는 시간이다. 행이 있다고 배고픔이 더 커지지 않고, 두 번 먹은 것으로 세지도 않는다.
{
  /* 이 비교는 아침을 먹는 사람을 전제로 한다 (111회차: 아침을 거르는 습관이 생겨 그런 사람으로 고정) */
  const who = { uuid: 'dinner-row-a', age: 45 }; assert.equal(skipsBreakfast(who), false);
  const hr = (a, b, why = 'home_rest') => [a, b, 'home_rest', 'home', 1, 1, why];
  const base = [hr(0, 7, 'sleep'), hr(7, 8), [8, 17, 'work_focus', 'work', 1, 1, 'work'], hr(17, 24)];
  const withRow = [...base.slice(0, 3), hr(17, 18.5), [18.5, 19, 'dinner_local', 'home', 1, 1, 'meal_home'], hr(19, 24)];
  const none = [...base.slice(0, 3), [17, 24, 'social_chat', 'shelter', 1, 0, 'social_chat']];
  const at = (plan, h) => dailyNeeds({ ...who, plan }, h);
  assert.ok(at(withRow, 19).hun > at(withRow, 18.5).hun + .5, 'the dinner row feeds');
  assert.ok(at(withRow, 19).hun > at(none, 19).hun + .5, 'and beats a day with no dinner');
  assert.ok(Math.abs(at(withRow, 19).fun - at(base, 19).fun) < .02 && Math.abs(at(withRow, 19).ene - at(base, 19).ene) < .02, 'a dinner row counts as time at home for the other needs');
  assert.ok(at(withRow, 23).hun <= at(base, 23).hun + .01, 'no second dinner on top of the row');
}
// 욕구(기운)도 같은 취침 시각을 쓴다: 늦게 자는 사람은 23시부터 자정까지 깨어 있어 기운이 덜 찬다.
{
  const plan = [[0, 7, 'home_rest'], [7, 18, 'work_focus'], [18, 24, 'home_rest']];
  const sorted = [...people].sort((a, b) => bedHour(a) - bedHour(b)), early = { ...sorted[0], plan }, late = { ...sorted.at(-1), plan };
  assert.ok(bedHour(late) > 24 && bedHour(early) < 23, 'sample has an early and a late sleeper');
  assert.ok(dailyNeeds(early, 24).ene > dailyNeeds(late, 24).ene + .05, 'late sleeper has less energy at midnight');
  // 5시에 잰다: 가장 늦게 자는 사람(0시 37분)도 6.9시에는 기운이 가득 차서 차이가 사라진다 (67회차에 20, 30대 취침을 앞당긴 뒤)
  assert.ok(dailyNeeds(early, 5).ene > dailyNeeds(late, 5).ene + .03, 'and has slept less by dawn');
}
{
  // 구운 일과의 잠 행이 끝난 뒤에는 7시 전이라도 깨어 있다. 잠 행이 없는 일과는 예전처럼 7시까지 잔다.
  const up = [0, 5.75, 'home_rest', 'home', 1, 1, 'sleep'], rest = [5.75, 6.5, 'home_rest', 'home', 1, 1, 'home_rest'];
  const riser = { uuid: 'riser', age: 62, plan: [up, rest, [6.5, 24, 'park_leisure', 'park', 1, 0, 'walk']] };
  assert.equal(wakeHour(riser.plan), 5.75);
  assert.equal(sleepPeriod(riser, up, 5), true, 'asleep inside the sleep row');
  assert.equal(sleepPeriod(riser, rest, 6), false, 'awake at home after the sleep row, before 7');
  const plain = { uuid: 'riser', age: 62, plan: [[0, 24, 'home_rest', 'home', 1, 1, 'home_rest']] };
  assert.equal(wakeHour(plain.plan), null);
  assert.equal(sleepPeriod(plain, plain.plan[0], 6), true, 'a plan without a sleep row keeps the 7:00 rule');
  const late = { uuid: 'riser', age: 62, plan: [[0, 8.5, 'home_rest', 'home', 1, 1, 'sleep'], [8.5, 24, 'home_rest', 'home', 1, 1, 'home_rest']] };
  assert.ok(dailyNeeds(late, 8.5).ene >= dailyNeeds(riser, 8.5).ene, 'sleeping in does not cost energy');
}
// 111회차: 아침을 거르는 습관은 나이대별 결식률(2024 국민건강영양조사)을 따르고, 거르는 사람은 점심 앞에 더 배고프다
{
  const share = (lo, n = 20000) => { let k = 0; for (let i = 0; i < n; i++) k += skipsBreakfast({ uuid: 'bf' + lo + ':' + i, age: lo + i % 10 }); return k / n; };
  for (const [lo, want] of [[0, .09], [10, .355], [20, .621], [30, .468], [40, .391], [50, .253], [60, .11], [70, .049]]) assert.ok(Math.abs(share(lo) - want) < .012, `breakfast skipping at ${lo}: ${share(lo)}`);
  assert.equal(skipsBreakfast({ uuid: 'a', age: 25 }), skipsBreakfast({ uuid: 'a', age: 25 }));
  const plan = [[0, 7, 'home_rest', 'home', 1, 1, 'sleep'], [7, 9, 'home_rest', 'home', 1, 1, 'home_rest'], [9, 13, 'work_focus', 'work', 1.2, 1, 'work']];
  let a, b; for (let i = 0; !(a && b); i++) { const n = { uuid: 'bfp' + i, age: 25, plan }; if (skipsBreakfast(n)) a ||= n; else b ||= n; }
  assert.ok(dailyNeeds(a, 11.5).hun < dailyNeeds(b, 11.5).hun - .1, 'a breakfast skipper is hungrier before lunch');
  for (const h of [8.5, 10, 12]) assert.ok(dailyNeeds(a, h).hun >= .2 - 1e-9, 'a habitual skipper does not read as starving all morning: ' + h);
  const early = [[0, 5, 'home_rest', 'home', 1, 1, 'sleep'], [5, 5.5, 'breakfast_local', 'home', 1, 1, 'meal_home'], [5.5, 12, 'work_focus', 'work', 1.2, 1, 'work']];
  const bare = [early[0], [5, 5.5, 'home_rest', 'home', 1, 1, 'home_rest'], early[2]];
  assert.ok(dailyNeeds({ ...a, plan: early }, 9).hun > dailyNeeds({ ...a, plan: bare }, 9).hun + .3, 'a planned breakfast row is eaten even by a skipper'); }
// 114회차: 같은 하루는 행을 어떻게 나누어 적든 욕구가 같다 (허기가 바닥이던 시간의 소모를 다음 끼니에서 빼지 않는다)
{ const hr = (a, b, why = 'home_rest') => [a, b, 'home_rest', 'home', 1, 1, why], wk = [8, 17, 'work_focus', 'work', 1, 1, 'work'];
  const one = [hr(0, 7, 'sleep'), hr(7, 8), wk, hr(17, 24)], cut = [hr(0, 7, 'sleep'), hr(7, 8), wk, hr(17, 17.5), hr(17.5, 21), hr(21, 24)];
  for (const uuid of ['split-a', 'split-b', 'split-c']) for (const age of [25, 45, 70]) for (const h of [18, 19, 20.5, 23]) { const x = dailyNeeds({ uuid, age, plan: one }, h), y = dailyNeeds({ uuid, age, plan: cut }, h);
    for (const k of ['ene', 'hun', 'soc', 'fun']) assert.ok(Math.abs(x[k] - y[k]) < 1e-9, `split rows change ${k} at ${h}: ${x[k]} ${y[k]}`); } }
// 116회차: 6만 명 쪽 나들이 고르기도 행을 나눈 방식에 좌우되지 않는다 (같은 15분 계산).
//   종일 끼니 없이 밖에 있다가 17시에 돌아온 사람이 19시 45분에 나갈 때: 예전에는 집 행을 17시 30분에서 나누느냐에 따라 외식 여부가 갈렸다.
{ const { planOutings } = await import('../public/npc/daily-life.js');
  const hr = (a, b) => [a, b, 'home_rest', 'home', 1, 1, 'home_rest'], away = [7, 17, 'exercise_run', 'leisure', 1.9, 0, 'exercise_run'], out = () => [19.75, 20.75, 'errand_shop', 'leisure', 1, 0, 'errand_shop'];
  for (let seed = 1; seed < 200; seed += 7) { const sd = seed * 2654435761 >>> 0; /* 고르는 난수는 행 번호를 쓰므로 두 일과의 행 수를 같게 둔다 */
    const one = planOutings([hr(0, 3), hr(3, 7), [...away], hr(17, 19.75), out()], sd, 3, 40), cut = planOutings([hr(0, 7), [...away], hr(17, 17.5), hr(17.5, 19.75), out()], sd, 3, 40);
    assert.equal(one[4][2], cut[4][2], `outing choice depends on row splits (seed ${seed})`); } }
// 118회차: 끼니 시간대의 외출이 늘 외식은 아니다 (하루 1회 이상 음식점 식사 33.6%에 맞춘 확률). 허기가 바닥이면 늘 먹으러 간다.
{ const { planOutings } = await import('../public/npc/daily-life.js');
  const hr = (a, b) => [a, b, 'home_rest', 'home', 1, 1, 'home_rest'], wk = (a, b) => [a, b, 'work_focus', 'work', 1.2, 1, 'work'], out = (a, b) => [a, b, 'errand_shop', 'leisure', 1, 0, 'errand_shop'];
  let meal = 0, n = 0, starved = 0, brk = 0;
  for (let k = 1; k <= 3000; k++) { const sd = Math.imul(k, 2654435761) >>> 0; n++;
    meal += planOutings([hr(0, 12), out(12, 13), hr(13, 24)], sd, k % 7, 40)[1][2] === 'lunch_local';
    brk += planOutings([hr(0, 8), wk(8, 12), out(12, 13), wk(13, 18), hr(18, 24)], sd, k % 7, 40)[2][2] === 'lunch_local';
    starved += planOutings([hr(0, 6), [6, 16, 'commute_transit', 'work', 1.3, 0, 'commute'], out(16, 16.5), hr(16.5, 24)], sd, k % 7, 40)[2][2] === 'lunch_local'; }
  assert.ok(meal / n > .77 && meal / n < .87, `share of lunch hour outings from home that are a meal out: ${meal / n}`);
  assert.equal(starved, n, 'an empty stomach always goes to eat'); assert.equal(brk, n, 'a lunch break between two work rows is a meal (119회차)'); }
console.log(`[PASS] bed-hour: named citizens mean ${mean(beds).toFixed(2)}, survey mix mean ${wm.toFixed(2)}, twenties ${m(2).toFixed(2)}, sixties ${m(6).toFixed(2)}`);
