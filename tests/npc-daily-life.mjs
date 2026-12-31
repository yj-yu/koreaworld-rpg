import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEOUL_AGES } from '../research/seoulsim/seoul-ages.mjs';
import { create, AGE, SHOP_AGE, SHOP_FEMALE, FEMALE_AGE, HOME_FEMALE, femaleShare, ALONE_AGE, NIGHT_SECTOR, NIGHT_FEMALE, SECTOR_AGE, SECTOR_FEMALE } from '../public/npc/npc-sim.js';
import { daySchedule, ACT, ROLE } from '../public/npc/citizen-sim.js';
import { dailyNeeds, createNeedsReader, planOutings } from '../public/npc/daily-life.js';
import { createWill } from '../public/npc/will.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const S = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), {
  count: 2500, econ: false, toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200],
});
const P = S.P, seg = new Float32Array(70), seen = new Set();
let shortTrips = 0, nightOut = 0;
const read = createNeedsReader();
for (let i = 0; i < P.N; i++) {
  const { npc } = S.person(i, 0, 12, false, []);
  const plan = npc.plan, size = daySchedule(P, i, S.day, false, seg);
  if (i % 23 === 0) {
    for (const h of [0, 6.57, 8, 12.49, 12.5, 12.501, 19.92, 23.98, .13, 12.34, 10.42]) {
      const value = read(Object.create(npc), h, npc);
      assert.deepEqual(value, dailyNeeds(Object.create(npc), h));
      value.soc = -100;
    }
  }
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
// An earlier stop or a future meal may change while the current shift
// stays put. Meetings contribute exactly once, even on a repeated read.
{
  const shift = [[0, 6, 'home_rest'], [6, 13, 'work_focus'], [13, 14, 'errand_shop'], [14, 24, 'home_rest']];
  const p = { uuid:'reader', age:45, plan:shift, ties:[], met:{} };
  const check = h => assert.deepEqual(read(Object.create(p), h, p), dailyNeeds(Object.create(p), h));
  check(12.87);
  shift[2][6] = 'work_lunch';
  check(12.88);
  shift[0][6] = 'nap';
  check(12.91);
  p.ties.push('neighbour');
  p.met.neighbour = 2;
  check(12.91);
  check(12.92);
  p.age = 16;
  check(12.94);
  p.plan = night.plan;
  check(12.97);
  p.plan = [[0, 8.3, 'home_rest'], [8, 15, 'work_focus']];
  check(8.15);
  check(8.24);
  assert.ok(!Object.hasOwn(p, '_bed'));
}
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
// 24차 비평: 밤 넘기기 한 번에 주거비가 두 번. 자정 언저리에서 시계가 흔들려 날이 두 번 넘어가도 하루 마감은 한 번
// 25차 비평: 24차의 실제 시간 30초 막기는 T로 빨리 감은 둘째 밤의 주거비를 빠뜨렸다 (3밤에 2번). 이제 게임 시계로 센다
{
  const { syncDay: sd, dayTurn } = await import('../public/npc/daily-life.js');
  const l = { done: new Set() };
  let charged = 0;
  for (const h of [18, 22, 23.9, 0.1, 23.95, 0.2, 3, 7.4]) { const prev = l.done, today = sd(l, h); if (prev && today !== prev && dayTurn(l)) charged++; }
  assert.equal(charged, 1, 'one housing charge for one night');
  for (const h of [12, 23.9, 0.1]) { const prev = l.done, today = sd(l, h); if (prev && today !== prev && dayTurn(l)) charged++; }
  assert.equal(charged, 2, 'the next night charges again');
  console.log('day end once per night ok');
}
// 25차 비평: T를 1.5초, 2.5초, 5초 간격으로 눌러 밤 세 번. npc-ui.js lifeStep의 순서(syncDay, dayTurn, 일 칸이 바뀌면 payWork,
//   게임 날이 바뀌면 newWageDay, 일 칸이면 accrue)를 15분 걸음(skipBand)으로 그대로 따라 한다. 실제 시간 간격은 이제 셈에 들어가지 않는다
{
  const { syncDay: sd, dayTurn } = await import('../public/npc/daily-life.js');
  const { accrue, workPay, noteAdvance, paidIv, newWageDay, dayPaidH } = await import('../public/npc/life-pay.js');
  const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const lawyer = { uuid: 'r25', age: 51, occupation: '변호사', district: '서울-종로구' };
  const plan = [[0, 7, 'home_rest'], [7, 8.25, 'commute_transit'], [8.25, 12, 'work_focus'], [12, 13, 'lunch_local'], [13, 18, 'work_focus'], [18, 19.5, 'commute_transit'], [19.5, 24, 'home_rest']];
  const slot = h => plan.find(r => h >= r[0] && h < r[1]);
  // 잠깐 멈춘 화면 프레임(실제 시간 gap 동안 1배속, 90초에 1시간)과 T 한 번(15분씩 다음 시간대 들머리까지)
  const bands = [5, 7, 10.5, 16, 17.75];
  for (const gap of [1.5, 2.5, 5]) {
    const ls = mem(), l = { done: new Set() }, days = [], rent = [];
    let h = 11.55, day = 0, wk = null, wd = null, wallet = 1e6, earned = 0, spent = 0;
    const pay = () => { if (!wk || !(wk.hrs >= .05)) return; const r = workPay(lawyer, wk.hrs, wk.iv, false, dayPaidH(ls)); noteAdvance(r.won, ls, wk.k, wk.iv); days[day] = (days[day] || 0) + r.won; wallet += r.won; earned += r.won; };
    const step = dh => {
      h = (h + dh) % 24;
      const prev = l.done, today = sd(l, h);
      if (prev && today !== prev && dayTurn(l)) { day++; rent.push(16400); wallet -= 16400; spent += 16400; }
      const b = slot(h), k = b[0] + b[2];
      if (wk && wk.k !== k) { pay(); wk = null; }
      if (wd !== today) { if (wd) newWageDay(ls); wd = today; }
      if (b[2] === 'work_focus') accrue(wk ||= { k, h: null, hrs: 0, iv: [], pd: paidIv(k, ls) }, h, b[1] - b[0]);
      else if (wk) wk.h = null;
    };
    while (rent.length < 3) {
      for (let t = 0; t < gap; t += 1 / 60) step(1 / 60 / 90); // 누르기 사이 화면이 흐르는 동안
      const i0 = bands.findIndex(x => x > h), to = i0 < 0 ? bands[0] + 24 : bands[i0]; // T: 다음 시간대 들머리까지
      for (let x = h; x < to; x += .25) step(.25);
    }
    assert.equal(rent.length, 3, `gap ${gap}s: rent once per night`);
    assert.equal(rent.reduce((a, b) => a + b, 0), 16400 * 3, `gap ${gap}s: three days of rent`);
    // 첫날은 11:33에 시작해 오전 근무가 없다. 둘째, 셋째 날의 임금이 서로 10 % 안
    const full = days.slice(1, 3);
    assert.ok(full.every(w => w > 0) && Math.abs(full[0] - full[1]) / Math.max(...full) <= .1, `gap ${gap}s: daily wages ${full}`);
    assert.equal(wallet - 1e6, earned - spent, `gap ${gap}s: wallet = earned - spent`);
    console.log('fast nights ok', { gap, rent: rent.length, wages: days });
  }
}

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

// 여성 비율은 나이대별로 서울 주민등록을 따르고, 일하지 않고 집에 있는 역할은 여성이 7할쯤이다(경제활동인구조사 남녀 고용률에서 셈).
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
  assert.ok(hf / hn > .64 && hf / hn < .78, 'people at home ' + (100 * hf / hn).toFixed(1) + '% women');
  assert.ok(HOME_FEMALE.every(v => v > .5 && v < .8));
  assert.ok(femaleShare(ROLE.WORKER, 45) < FEMALE_AGE[4] && femaleShare(ROLE.STUDENT, 18) === FEMALE_AGE[1], 'other roles give way only at ages with homemakers, shop owners or night workers');
  console.log('women by decade (%):', f.map((v, j) => (100 * v / n[j]).toFixed(1)).join(' '), '| homemakers', (100 * hf / hn).toFixed(1));
}

// 나이대별 일하는 비율은 경제활동인구조사(2025년 11월, 전국)를 따라간다. 대학생이 24세에서 끊기면 20대 후반이 모두 일하고,
// 집에 있는 남성이 없으면 30 ~ 50대 남성이 99% 일한다. 162회차.
{
  const REAL = { m: { 2: 57.7, 3: 87.0, 4: 91.2, 5: 87.4 }, f: { 2: 61.4, 3: 74.0, 4: 69.8, 5: 68.6 } }, T = {}, W = {};
  let lateN = 0, lateW = 0, y = 0, yw = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc, ro = P.role[i], w = ro === ROLE.WORKER || ro === ROLE.SHOPKEEPER || ro === ROLE.NIGHT, key = (p.sex === '여자' ? 'f' : 'm') + (p.age / 10 | 0);
    T[key] = (T[key] || 0) + 1; W[key] = (W[key] || 0) + w;
    if (p.age >= 70 && p.age < 80) { lateN++; lateW += w; }
    if (p.age >= 25 && p.age < 30) { y++; yw += w; }
    if (ro === ROLE.HOMEMAKER) assert.equal(p.occupation, p.sex === '여자' ? '가사' : '무직');
  }
  let sum = 0, n = 0;
  for (const s of ['m', 'f']) for (const d in REAL[s]) { sum += Math.abs(100 * W[s + d] / T[s + d] - REAL[s][d]); n++; }
  assert.ok(sum / n < 6, 'employment by age and sex, mean gap ' + (sum / n).toFixed(1));
  assert.ok(yw / y > .55 && yw / y < .85, 'working at 25 to 29: ' + (100 * yw / y).toFixed(1) + '%');
  assert.ok(lateW / lateN > .2 && lateW / lateN < .5, 'working in their seventies: ' + (100 * lateW / lateN).toFixed(1) + '%');
  console.log('employment by age and sex, mean gap (points):', (sum / n).toFixed(1));
}

// 가게 사장의 나이와 성별은 자영업자 통계(비임금근로 부가조사 2026년 8월)를 따른다: 절반 넘게 50세 이상이고 여성은 37%. 164회차.
{
  const d = new Array(6).fill(0); let n = 0, f = 0;
  for (let i = 0; i < P.N; i++) if (P.role[i] === ROLE.SHOPKEEPER) for (let k = 0; k < 8; k++) { const p = S.person(i, k, 12, false, []).npc; d[(p.age / 10 | 0) - 2]++; n++; f += p.sex === '여자'; }
  d.forEach((v, j) => assert.ok(Math.abs(100 * v / n - SHOP_AGE[j]) < 4, 'shop owners aged ' + (j + 2) * 10 + ': ' + (100 * v / n).toFixed(1) + '% against ' + SHOP_AGE[j]));
  assert.ok(Math.abs(SHOP_AGE.reduce((a, b) => a + b, 0) - 100) < .5 && Math.abs(f / n - SHOP_FEMALE) < .04, 'women among shop owners ' + (100 * f / n).toFixed(1));
  console.log('shop owners by decade from the twenties (%):', d.map(v => (100 * v / n).toFixed(1)).join(' '), '| women', (100 * f / n).toFixed(1));
}

// 가구 크기는 사람 기준이다: 2025 센서스 서울에서 혼자 사는 사람은 일반가구원의 19.3% (가구로는 40.5%).
{
  const T = JSON.parse(fs.readFileSync('research/seoulsim/data/targets.json', 'utf8')).households;
  const real = T.counts.slice(0, 4).map((c, j) => 100 * c * T.sizes[j] / T.generalHouseholdMembers); real.push(100 - real.reduce((a, b) => a + b, 0));
  const FT = ['1인 가구', '부부 가구', '3인 가구', '4인 가구', '5인 이상 가구'], got = new Array(5).fill(0);
  let n = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) { got[FT.indexOf(S.person(i, k, 12, false, []).npc.family_type.replace(/^2인/, '부부'))]++; n++; } /* 배우자가 아닌 사람과 둘이 살면 '2인 가구' */
  const pct = got.map(v => 100 * v / n);
  for (let j = 0; j < 5; j++) assert.ok(Math.abs(pct[j] - real[j]) < 2.5, FT[j] + ' ' + pct[j].toFixed(1) + '% of people against ' + real[j].toFixed(1));
  console.log('people by household size (%):', pct.map(v => v.toFixed(1)).join(' '), '| census', real.map(v => v.toFixed(1)).join(' '));
}

// 혼자 사는 비율은 나이와 성별에 따라 다르다: 서울은 20대와 30대가 1인 가구의 절반이고, 젊은 남성과 나이 든 여성이 많이 혼자 산다.
{
  const n = {}, a = {}, dec = new Array(6).fill(0); let all = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc; if (p.age < 20) { assert.notEqual(p.family_type, '1인 가구'); continue; }
    const d = Math.min(6, (p.age / 10 | 0) - 2), q = d * 2 + (p.sex === '여자' ? 1 : 0); n[q] = (n[q] || 0) + 1;
    if (p.family_type === '1인 가구') { a[q] = (a[q] || 0) + 1; dec[Math.min(5, d)]++; all++; }
  }
  for (const q in n) assert.ok(Math.abs(a[q] / n[q] - ALONE_AGE[q >> 1][q & 1]) < .05, 'living alone in group ' + q + ': ' + (100 * a[q] / n[q]).toFixed(1));
  assert.ok(a[2] / n[2] > a[3] / n[3] && a[13] / n[13] > a[12] / n[12], 'men in their thirties and women over eighty live alone more');
  const mix = dec.map(v => 100 * v / all); /* 표 52 서울 1인 가구의 나이 구성 */
  [24.3, 24.1, 11.8, 11.2, 13.0, 15.6].forEach((v, d) => assert.ok(Math.abs(mix[d] - v) < 4, 'one person households at ' + (d + 2) * 10 + ': ' + mix[d].toFixed(1) + '% against ' + v));
  console.log('one person households by decade (%):', mix.map(v => v.toFixed(1)).join(' '));
}

// 밤새 일하는 사람: 열에 일곱은 남성, 평균 41.6세 (2023 근로환경조사, 2024 생활시간조사). 업종 순서는 경제 자료와 같다.
{
  const a = []; let f = 0;
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) if (P.role[i] === 6) { const p = S.person(i, k, 12, false, []).npc; a.push(p.age + .5); f += p.sex === '여자'; }
  const m = a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(Math.abs(m - 41.6) < 1.5, 'mean age of night workers ' + m.toFixed(1)); assert.ok(Math.abs(f / a.length - .294) < .04, 'women among night workers ' + (f / a.length).toFixed(3));
  const nat = JSON.parse(fs.readFileSync('public/data/economy/national.json', 'utf8')), n = nat.sectors.length, w = nat.sectors.map((_, j) => nat.guNames.reduce((x, _g, g) => x + nat.E0[g * n + j], 0) * NIGHT_SECTOR[j]);
  const part = h => { const q = w.map((x, j) => x * h(j)), t = q.reduce((x, y) => x + y, 0); return q.map(x => x / t); }, t = 1;
  const g = [0, 0, 0, 0]; for (const x of a) g[x < 35 ? 0 : x < 55 ? 1 : x < 65 ? 2 : 3] += 1 / a.length;
  const mix = SECTOR_AGE.map(A => { const wf = part(j => A[j] * SECTOR_FEMALE[j]), wm = part(j => A[j] * (1 - SECTOR_FEMALE[j])); return wf.map((x, j) => NIGHT_FEMALE * x + (1 - NIGHT_FEMALE) * wm[j]); });
  const e = w.map((_, j) => mix.reduce((x, m, i) => x + g[i] * m[j], 0));
  for (const [k, v] of [['MFG', 20.1], ['HEALTH', 15.6], ['TRANS', 12.2], ['FOOD', 10.7], ['PUB', 7.8]]) assert.ok(Math.abs(100 * e[nat.sectors.indexOf(k)] / t - v) < 1, k + ' ' + (100 * e[nat.sectors.indexOf(k)] / t).toFixed(1));
}

// 직장인의 업종은 성별을 따른다: 건설과 운수에는 남성이, 보건복지와 교육에는 여성이 많다 (지역별고용조사 2025년 상반기). 업종의 몫은 그대로다.
{
  const eb = JSON.parse(fs.readFileSync('public/data/economy/base.json', 'utf8')), by = {}, ages = {};
  const W = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), { count: 60000, econ: false, econBase: eb, dongs: JSON.parse(fs.readFileSync('public/data/seoul-dongs.json', 'utf8')), toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200] });
  for (let i = 0; i < 60000; i++) for (let k = 0; k < 3; k++) { const p = W.person(i, k, 12, false, []).npc; if (p.sim.role !== ROLE.WORKER || !p.sim.industry) continue; const q = by[p.sim.industry] ??= [0, 0]; q[0]++; q[1] += p.sex === '여자'; const v = ages[p.sim.industry] ??= [0, 0, 0, 0]; v[p.age < 35 ? 0 : p.age < 55 ? 1 : p.age < 65 ? 2 : 3]++; }
  assert.ok(Object.keys(by).length > 12, 'industries were drawn');
  for (const [k, q] of Object.entries(by)) if (q[0] > 400) assert.ok(Math.abs(q[1] / q[0] - SECTOR_FEMALE[eb.short.indexOf(k)]) < .09, k + ' women ' + (100 * q[1] / q[0]).toFixed(1));
  // 나이대마다 업종의 구성비가 다르다 (경제활동인구조사 2026년 5월, 청년층과 고령층 부가조사): 정보통신과 전문서비스는 젊고, 부동산과 사업지원은 나이가 많다
  const n = [0, 1, 2, 3].map(i => Object.values(ages).reduce((x, v) => x + v[i], 0)), sh = (k, i) => ages[k][i] / n[i];
  assert.ok(sh('정보통신', 0) > 3 * sh('정보통신', 2) && sh('전문서비스', 0) > 2 * sh('전문서비스', 3), 'young industries');
  assert.ok(sh('보건복지', 3) > 1.8 * sh('보건복지', 1) && sh('사업지원', 3) > 1.8 * sh('사업지원', 0) && sh('부동산', 3) > 3 * sh('부동산', 0), 'older industries');
  console.log('women by industry (%):', Object.entries(by).map(([k, q]) => k + ' ' + (100 * q[1] / q[0]).toFixed(0)).join(', '));
}

// 식구 수는 나이를 따른다: 나이 든 부부는 둘이, 40대 부부는 자녀와 산다 (장래가구추계). 2인 가구의 43% 는 가구주가 65세 이상이다.
{
  let two = 0, old = 0; const wed = {};
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc, z2 = /^(부부|2인) 가구$/.test(p.family_type);
    if (z2) { two++; old += p.age >= 65; }
    if (p.marital_status === '배우자있음') { const w = wed[Math.min(8, p.age / 10 | 0)] ??= [0, 0]; w[0]++; w[1] += z2; }
  }
  const c = d => wed[d][1] / wed[d][0];
  assert.ok(Math.abs(old / two - .43) < .05, 'two person homes with someone 65 or over: ' + (100 * old / two).toFixed(1) + '%');
  assert.ok(c(4) < .16 && c(7) > .6 && c(4) < c(3) && c(5) < c(6), 'couples on their own by decade ' + Object.keys(wed).map(d => (100 * c(d)).toFixed(0)).join(' '));
}

// 결혼한 사람의 비율은 나이와 성별을 따른다 (2025 등록센서스 표 12, 서울 합계는 표 13: 배우자 있음 남 52.9, 여 49.3 / 미혼 남 39.8, 여 34.6)
{
  const n = [0, 0], wed = [0, 0], un = [0, 0], by = {};
  for (let i = 0; i < P.N; i++) for (let k = 0; k < 8; k++) {
    const p = S.person(i, k, 12, false, []).npc, x = p.sex === '여자' ? 1 : 0, w = p.marital_status === '배우자있음';
    if (p.age < 20) { assert.equal(p.marital_status, '미혼'); continue; }
    assert.ok(!w || p.family_type !== '1인 가구'); assert.equal(p.family_type === '부부 가구' && !w, false, 'only spouses are a couple household');
    n[x]++; wed[x] += w; un[x] += p.marital_status === '미혼'; const b = by[Math.min(8, p.age / 10 | 0)] ??= [0, 0]; b[0]++; b[1] += w;
  }
  [[52.9, 39.8], [49.3, 34.6]].forEach(([w, u], x) => {
    assert.ok(Math.abs(100 * wed[x] / n[x] - w) < 3, 'married ' + (100 * wed[x] / n[x]).toFixed(1)); assert.ok(Math.abs(100 * un[x] / n[x] - u) < 3, 'never married ' + (100 * un[x] / n[x]).toFixed(1));
  });
  const r = d => by[d][1] / by[d][0];
  assert.ok(r(2) < .06 && r(3) > .25 && r(3) < .45 && r(5) > .65 && r(8) < r(7), 'marriage by decade ' + Object.keys(by).map(d => (100 * r(d)).toFixed(1)).join(' '));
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

// 거리 직장인의 월급은 사람마다 다르다: 월 250만 원 이상의 구간 비율이 2024년 임금근로 일자리 소득과 비슷하고, 하루를 다 일하므로 최저임금 아래는 없다.
{
  const rj = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const E = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), { count: 4000, econ: false, econBase: rj('public/data/economy/base.json'), dongs: rj('public/data/seoul-dongs.json'), toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200] });
  const LO = [250, 350, 450, 550, 650, 800, 1000, Infinity], REAL = [34.4, 20, 13.3, 9.1, 9.6, 6.3, 7.4], pay = [], age = { 30: [], 40: [], 60: [] };
  for (let i = 0; i < E.P.N; i++) for (let k = 0; k < 3; k++) {
    const n = E.person(i, k, 12, false, []).npc; if (E.P.role[i] !== ROLE.WORKER && E.P.role[i] !== ROLE.NIGHT) continue;
    pay.push(n.sim.wageMan); age[Math.floor(n.age / 10) * 10]?.push(n.sim.wageMan);
  }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, top = pay.filter(v => v >= 250), got = REAL.map((_, j) => 100 * top.filter(v => v >= LO[j] && v < LO[j + 1]).length / top.length);
  const gap = got.reduce((s, v, j) => s + Math.abs(v - REAL[j]), 0), med = pay.sort((a, b) => a - b)[pay.length >> 1];
  assert.ok(gap < 16, 'wage bands ' + got.map(v => v.toFixed(1)).join(' ') + ' (sum of gaps ' + gap.toFixed(1) + ')');
  assert.ok(pay[0] >= 216 && med < mean(pay) * .87, `lowest ${pay[0]}, median ${med}, mean ${mean(pay).toFixed(0)}`);
  assert.ok(mean(age[60]) < mean(age[30]) && mean(age[30]) < mean(age[40]), 'forties earn most, sixties least');
  assert.equal(E.person(5, 1, 12, false, []).npc.sim.wageMan, E.person(5, 1, 20, true, []).npc.sim.wageMan, 'the same person keeps the same wage');
  console.log('street wages (%), 2.5 million won and over:', got.map(v => v.toFixed(1)).join(' '), '| sum of gaps', gap.toFixed(1), '| median', med, 'mean', mean(pay).toFixed(0));
}
// 가게 사장의 소득: 소상공인연합회 2026년 1월 조사(100만원 미만 17.9%, 200 미만 38.4%, 300 미만 58.2%)와 임차 소상공인 연 4,800만원
{
  const { shopIncome } = await import('../public/lib/kr-wage.js'), { hourly } = await import('../public/npc/life-pay.js');
  const { create } = await import('../public/npc/npc-sim.js'), fs = await import('node:fs'), rd = f => fs.readFileSync(new URL('../public/data/' + f, import.meta.url));
  const raw = rd('citizens/capacity.bin'), sim = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), { count: 30000, econ: false, econBase: JSON.parse(rd('economy/base.json')), dongs: JSON.parse(rd('seoul-dongs.json')), toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200] });
  const w = []; for (let i = 0; i < sim.P.N; i++) { const n = sim.person(i, 0, 12, false, []).npc; if (/가게 사장$/.test(n.occupation)) w.push(n.sim.wageMan); }
  const under = x => w.filter(v => v < x).length / w.length, mean = w.reduce((a, b) => a + b, 0) / w.length;
  for (const [x, p] of [[100, .179], [200, .384], [300, .582]]) assert.ok(Math.abs(under(x) - p) < .04, `shop owners under ${x}: ${under(x).toFixed(3)} vs ${p}`);
  assert.ok(Math.abs(mean / 400 - 1) < .08 && Math.min(...w) > 0, 'mean ' + mean);
  const poor = { uuid: 'own', age: 50, occupation: '음식숙박 가게 사장', sim: { wageMan: shopIncome(220, -1.5) } };
  assert.ok(hourly(poor) < 5000, 'no minimum wage for an owner: ' + hourly(poor));
}
