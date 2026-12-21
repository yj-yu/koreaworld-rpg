// 잠드는 시각: 평균은 2024년 생활시간조사(23시 28분), 사람마다 다르고, 같은 사람은 늘 같다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bedHour, sleepPeriod, dailyNeeds, wakeHour } from '../public/npc/daily-life.js';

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
// 낮잠 행 (53회차): 구운 일과의 이유 'nap' 행은 자는 시간이고, 그 앞뒤의 집 시간은 깨어 있다. 기상 시각은 첫 행 그대로다
{
  const P = [[0, 6.5, 'home_rest', 'home', 1, 1, 'sleep'], [6.5, 13.25, 'home_rest', 'home', 1, 1, 'home_rest'], [13.25, 14.25, 'home_rest', 'home', 1, 1, 'nap'], [14.25, 24, 'home_rest', 'home', 1, 1, 'home_rest']], N = { uuid: 'nap-case', age: 70, plan: P };
  assert.equal(sleepPeriod(N, P[2], 13.5), true, 'nap row is sleep');
  assert.equal(sleepPeriod(N, P[1], 13), false, 'awake before the nap');
  assert.equal(sleepPeriod(N, P[3], 15), false, 'awake after the nap');
  assert.equal(wakeHour(P), 6.5, 'the nap does not move the wake hour');
  const R = JSON.parse((await import('node:fs')).readFileSync(new URL('../public/data/npc/routines.json', import.meta.url), 'utf8'));
  let naps = 0, people = 0; for (const p of [...Object.values(R.plans), ...Object.values(R.plansRest)]) { people++; for (const r of p) if (r[6] === 'nap') { naps++; assert.ok(r[2] === 'home_rest' && r[3] === 'home' && r[0] >= 13 && r[1] <= 16.5 && Math.abs(r[1] - r[0] - 1) < .01, `nap row ${r}`); } }
  assert.ok(naps >= 30 && naps <= people * .5, `naps ${naps} of ${people} person-days`); // 추정 몫: 조사의 낮잠 평균(하루 30분쯤)을 넘지 않는다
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
console.log(`[PASS] bed-hour: named citizens mean ${mean(beds).toFixed(2)}, survey mix mean ${wm.toFixed(2)}, twenties ${m(2).toFixed(2)}, sixties ${m(6).toFixed(2)}`);
