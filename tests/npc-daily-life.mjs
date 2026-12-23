import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEOUL_AGES } from '../research/seoulsim/seoul-ages.mjs';
import { create, AGE, FEMALE_AGE, HOME_FEMALE, femaleShare, ALONE_AGE } from '../public/npc/npc-sim.js';
import { daySchedule, ACT, ROLE } from '../public/npc/citizen-sim.js';
import { dailyNeeds, planOutings } from '../public/npc/daily-life.js';
import { createWill } from '../public/npc/will.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const S = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), {
  count: 2500, econ: false, toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200],
});
const P = S.P, seg = new Float32Array(70), seen = new Set();
let shortTrips = 0, nightOut = 0;
for (let i = 0; i < P.N; i++) {
  const { npc } = S.person(i, 0, 12, false, []);
  const plan = npc.plan, size = daySchedule(P, i, S.day, false, seg);
  assert.equal(plan[0][0], 0);
  assert.equal(plan.at(-1)[1], 24);
  for (const [a, b, act, anchor] of plan) {
    assert.ok(b > a && npc.anchors[anchor]);
    seen.add(act);
  }
  for (let j = 0; j < size; j++) {
    const [a, b, code, from, to] = seg.subarray(j * 5, j * 5 + 5);
    const r = plan.find(row => a >= row[0] && a < row[1]);
    assert.ok(r[1] >= b);
    if (code === ACT.TRANSIT) {
      assert.equal(r[2], 'commute_transit');
      if (b - a < .25) shortTrips++;
      const dest = npc.anchors[r[3]];
      assert.deepEqual([dest.lat, dest.lon], S.chunkLL(to));
      if (P.role[i] === ROLE.NIGHT && to === P.work[i]) assert.equal(from, P.home[i]);
    }
    if (P.role[i] === ROLE.NIGHT && code === ACT.OUT) {
      nightOut++;
      assert.ok(a >= 15 && b < 20);
    }
  }
}
assert.ok(shortTrips && nightOut);
for (const key of ['cafe_break', 'lunch_local', 'social_chat', 'park_leisure', 'exercise_run', 'errand_shop']) assert.ok(seen.has(key), key);

const n = { plan: [[0, 7, 'home_rest'], [7, 12, 'work_focus'], [12, 12.5, 'lunch_local'], [12.5, 14, 'social_chat']] };
assert.ok(dailyNeeds(n, 7).ene > dailyNeeds(n, 12).ene);
assert.ok(dailyNeeds(n, 12.5).hun > dailyNeeds(n, 12).hun);
assert.ok(dailyNeeds(n, 14).soc > dailyNeeds(n, 12.5).soc);
const night = { plan: [[0, 7, 'work_focus'], [7, 15, 'home_rest']] };
assert.ok(dailyNeeds(night, 7).ene < dailyNeeds(night, 15).ene);
const rows = [[0, 7, 'home_rest'], [7, 12, 'work_focus'], [12, 13, 'errand_shop']];
assert.equal(planOutings(rows, 1, 1, 25)[2][2], 'lunch_local');
const peer = { npc: { age: 35, uuid: 'peer' }, x: 10, z: 12 };
const will = await createWill({ n: { uuid: 'me' }, g: {}, active: () => [peer] });
const context = { b: [13, 14, 'social_chat'], h: 13.2, tx: 10, tz: 10 }, state = { won: 30000, p: { x: 0, z: 0 } };
assert.equal(will.choose(context, state).do.talk, peer);
will.talked('peer');
assert.ok(!will.choose(context, state).do.talk);
console.log('NPC daily life passed', { people: P.N, shortTrips, nightOut, activities: seen.size });

const ci = { re: [['food', /meal/]], open: { food: [10, 13] }, menu: {}, meal: { food: ['meal', 8000] } };
const g = { streamer: { root: { children: [{ children: [{ userData: { signInfo: [[20, 0, 0, 'meal', 1]] } }] }] } } };
const diner = await createWill({ g, n: { uuid: 'diner' }, ci });
const lunch = h => diner.choose({ b: [12, 13, 'lunch_local'], h, tx: 0, tz: 0 }, state);
assert.equal(lunch(12).do.shop.name, 'meal');
assert.ok(!lunch(12.8).do.shop, 'avoids a restaurant closing before the meal ends');

// 거리 인구의 나이 구성은 서울 주민등록 연령 구조(행정안전부, 2026년 11월, 10세 단위 %)를 따른다.
// 6만 명에서는 차이의 합이 0.7점이고, 여기 2,500명에서는 역할 뽑기의 우연 때문에 3점쯤 된다. 65 ~ 69세에도 일하는 사람이 있다.
{
  const REAL = SEOUL_AGES, got = new Array(9).fill(0);
  let n = 0, late = 0, work = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const { age } = S.person(i, k, 12, false, []).npc, ro = P.role[i], [a0, a1] = AGE[ro];
    assert.ok(age >= a0 && age <= a1, `role ${ro} aged ${age}`);
    got[Math.min(8, age / 10 | 0)]++; n++;
    if (age >= 65 && age < 70) { late++; work += ro === ROLE.WORKER || ro === ROLE.SHOPKEEPER; }
  }
  const pct = got.map(v => 100 * v / n), gap = pct.reduce((s, v, j) => s + Math.abs(v - REAL[j]), 0);
  assert.ok(gap < 5, 'age mix against Seoul registration: ' + pct.map(v => v.toFixed(1)).join(' ') + ' (sum of gaps ' + gap.toFixed(1) + ')');
  assert.ok(pct[6] > 12.5 && pct[6] < 16, 'people in their sixties ' + pct[6].toFixed(1) + '%');
  assert.ok(pct[7] > 8, 'people in their seventies ' + pct[7].toFixed(1) + '%');
  assert.ok(work / late > .35 && work / late < .65, 'working at 65 to 69: ' + (100 * work / late).toFixed(1) + '%');
  assert.ok(pct[8] < 6.5, 'people aged 80 and over ' + pct[8].toFixed(1) + '%');
  console.log('street population age mix by decade (%):', pct.map(v => v.toFixed(1)).join(' '), '| sum of gaps', gap.toFixed(1));
}

// 여성 비율은 나이대별로 서울 주민등록을 따르고, 가사 역할은 대부분 여성이다(경제활동인구조사 가사, 육아 인구의 96%).
{
  const n = new Array(9).fill(0), f = new Array(9).fill(0);
  let hn = 0, hf = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc, d = Math.min(8, p.age / 10 | 0), w = p.sex === '여자' ? 1 : 0;
    n[d]++; f[d] += w;
    if (P.role[i] === ROLE.HOMEMAKER) { hn++; hf += w; }
  }
  for (let d = 0; d < 9; d++) assert.ok(Math.abs(f[d] / n[d] - FEMALE_AGE[d]) < .035, 'women among people aged ' + d * 10 + ': ' + (100 * f[d] / n[d]).toFixed(1) + '% against ' + FEMALE_AGE[d] * 100);
  assert.ok(f[8] / n[8] > f[3] / n[3] + .05, 'more women among the oldest');
  assert.ok(Math.abs(hf / hn - HOME_FEMALE) < .03, 'homemakers ' + (100 * hf / hn).toFixed(1) + '% women');
  assert.ok(femaleShare(ROLE.WORKER, 45) < FEMALE_AGE[4] && femaleShare(ROLE.WORKER, 20) === FEMALE_AGE[2], 'other roles give way only at ages with homemakers');
  console.log('women by decade (%):', f.map((v, j) => (100 * v / n[j]).toFixed(1)).join(' '), '| homemakers', (100 * hf / hn).toFixed(1));
}

// 가구 크기는 사람 기준이다: 2025 센서스 서울에서 혼자 사는 사람은 일반가구원의 19.3% (가구로는 40.5%).
{
  const T = JSON.parse(fs.readFileSync('research/seoulsim/data/targets.json', 'utf8')).households;
  const real = T.counts.slice(0, 4).map((c, j) => 100 * c * T.sizes[j] / T.generalHouseholdMembers); real.push(100 - real.reduce((a, b) => a + b, 0));
  const FT = ['1인 가구', '부부 가구', '3인 가구', '4인 가구', '5인 이상 가구'], got = new Array(5).fill(0);
  let n = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) { got[FT.indexOf(S.person(i, k, 12, false, []).npc.family_type)]++; n++; }
  const pct = got.map(v => 100 * v / n);
  for (let j = 0; j < 5; j++) assert.ok(Math.abs(pct[j] - real[j]) < 2.5, FT[j] + ' ' + pct[j].toFixed(1) + '% of people against ' + real[j].toFixed(1));
  console.log('people by household size (%):', pct.map(v => v.toFixed(1)).join(' '), '| census', real.map(v => v.toFixed(1)).join(' '));
}

// 혼자 사는 비율은 나이에 따라 다르다: 20대와 60대 이상이 높고 40대가 가장 낮다 (1인 가구 연령 구성에서 얻은 추정).
{
  const n = new Array(6).fill(0), a = new Array(6).fill(0);
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc; if (p.age < 20) { assert.notEqual(p.family_type, '1인 가구'); continue; }
    const d = Math.min(5, (p.age / 10 | 0) - 2); n[d]++; if (p.family_type === '1인 가구') a[d]++;
  }
  for (let d = 0; d < 6; d++) assert.ok(Math.abs(a[d] / n[d] - ALONE_AGE[d]) < .035, 'living alone at ' + (d + 2) * 10 + ': ' + (100 * a[d] / n[d]).toFixed(1) + '% against ' + ALONE_AGE[d] * 100);
  assert.ok(a[2] / n[2] < a[0] / n[0] && a[2] / n[2] < a[5] / n[5], 'people in their forties live alone least');
  console.log('living alone by decade from the twenties (%):', a.map((v, j) => (100 * v / n[j]).toFixed(1)).join(' '));
}

// 오늘 일이 없는 사람(가사, 은퇴)의 이동을 HUD 가 '출퇴근길'이라 부르지 않는다 (영어 문구도 있어야 한다).
{
  const ui = fs.readFileSync('public/npc/npc-ui.js', 'utf8'), en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  assert.match(ui, /t === 'commute_transit' && !n\.plan\.some\(r => r\[2\] === 'work_focus'\) \? '이동 중'/);
  assert.ok(en['이동 중'], 'English for 이동 중');
  assert.match(ui, /n\.sim\?\.role === 1 \|\| n\.sim\?\.role === 2 \|\| \/학생\|어린이\/\.test\(n\.occupation \|\| ''\)\) \? '등하굣길'/);
  assert.equal(ROLE.STUDENT, 1); assert.equal(ROLE.CHILD, 2);
  assert.ok(en['등하굣길'], 'English for 등하굣길');
}
