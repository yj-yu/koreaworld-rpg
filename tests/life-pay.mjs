// 12차 비평 C2: 모든 일과가 +40 XP, +2,000원. public/npc/life-pay.js 의 종류별 보상(모형 추정)을 확인한다.
//   일은 직장에 머문 시간 x 시급(최저임금 10,320원 아래 없음), 수다와 여가는 0원, 카페와 식사는 가게 값(city-interact.json)만큼 냄,
//   일한 몫은 다음 월급날 실수령에서 먼저 받은 몫으로 빠진다(god/body.js settleWallet adv).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hourly, workPay, slotReward, accrue, noteAdvance, paidIv, newWageDay, WAGE_KEY, MIN_WAGE } from '../public/npc/life-pay.js';
import { swap } from '../public/god/body.js';
import { settleWallet, monthOf, onLivelihood, pays20 } from '../public/god/body.js';
import { NOJOB, earns, noWork } from '../public/lib/kr-occupation.js';
import { fromNpc } from '../public/npc/psyche.js';
import { roleDay } from '../public/npc/work-day.js';

// 공휴일에는 휴일 가산이 붙으므로 평일(2026-12-23 수요일 정오)부터 흐르는 시계로 검사한다.
// Public holidays add holiday pay, so the clock runs from an ordinary Wednesday noon.
const realNow = Date.now, startedAt = realNow();
Date.now = () => Date.UTC(2026, 11, 23, 3) + realNow() - startedAt;

const ci = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const cafe = ci.menu.cafe.find(m => m[0] === '아메리카노')[1], lunch = ci.meal.food[1], errand = ci.menu.mart.find(m => /라면/.test(m[0]))[1];
const server = { uuid: 'x1', age: 20, occupation: '음식 서비스 종사원', district: '서울-마포구' };
const office = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' };
const lawyer = { uuid: 'x3', age: 45, occupation: '변호사', district: '서울-서초구' };

// A job title can contain the same syllables as a non-working status.
{
  const payday = Date.UTC(2026, 10, 25, -9);
  const person = { ...office, family_type: '혼자 거주' };
  const shift = [[9, 12, 'work_focus', 'work'], [12, 13, 'lunch_local', 'work']];
  for (const [paid, labels] of [
    [true, ['사무직', '공무직', '법무직', '연구직', '가사 도우미', '가사 서비스', '학생 상담사', '구직 상담사']],
    [false, ['가사', '주부', '전업주부', '전직 바텐더, 현재 구직중', '구직 중', '무직', '은퇴', '해당없음']],
  ]) for (const occupation of labels) {
    const n = { ...person, occupation, anchors: { home: {}, work: {} } };
    const plan = roleDay(shift, n);
    assert.equal(NOJOB.test(occupation), !paid, occupation);
    assert.equal(noWork(n), !paid, occupation);
    assert.equal(fromNpc({ ...n, plan: shift }).emp, paid, occupation);
    assert.equal(monthOf(n, payday).gross > 0, paid, occupation);
    assert.equal(workPay(n, 3, [[9, 12]], false).won > 0, paid, occupation);
    assert.equal(!!n.anchors.work, paid, occupation);
    assert.equal(plan.some(row => row[3] === 'work'), paid, occupation);
    assert.ok(plan.every(row => n.anchors[row[3]]), occupation);
  }
  assert.equal(shift[0][3], 'work', 'shared schedule stays untouched');
  for (const occupation of ['공무직', '사무직', '연구직', '전직 소방공무원, 현재 구직중']) {
    const n = { ...person, occupation };
    assert.equal(onLivelihood(n, payday), false);
    assert.equal(pays20(n, payday), false);
  }
  const pupil = { ...person, age: 13, occupation: '중학생', anchors: { home: {}, work: { label: '학교' } } };
  assert.equal(roleDay(shift, pupil)[0][3], 'work');
  assert.equal(pupil.anchors.work.label, '학교');
  assert.equal(workPay(pupil, 3, [[9, 12]], false).won, 0);
  const withWage = { ...person, occupation: '무직', sim: { wageMan: 300 } };
  assert.equal(monthOf(withWage, payday).gross, 3000000);
  assert.equal(pays20(withWage, payday), false);
}

// 6시간 서비스 근무는 최저임금 x 6 이상
const shift = workPay(server, 6);
assert.ok(shift.won >= 6 * MIN_WAGE, `6 h shift ${shift.won}`);
const mid = n => hourly({ ...n, uuid: undefined }); // 사람마다의 차이를 뺀 직업의 평균
assert.ok(hourly(server) >= MIN_WAGE && mid(office) > mid(server) && mid(lawyer) > mid(office), [mid(server), mid(office), mid(lawyer)].join(' '));
// 일한 시간만: 출근 도착만으로는 0원, 시계가 크게 뛴 몫(택시, 지하철)은 넣지 않는다
assert.equal(slotReward('work_focus', { place: 'x' }).won, 0);
const wk = { h: null, hrs: 0 };
accrue(wk, 9, 8); accrue(wk, 10.5, 8); accrue(wk, 15, 8); accrue(wk, 15.5, 8);
assert.equal(wk.hrs, 2);
assert.equal(workPay(server, 0).won, 0);
// 종류마다 지갑 변화: 일 +, 수다 0, 카페, 점심, 장보기는 낸 값
const chat = slotReward('social_chat', { name: '이웃과 담소', place: 'x', manual: true });
assert.equal(chat.won, 0);
assert.ok(chat.xp > 0 && slotReward('park_leisure').won === 0);
for (const [act, price] of [['cafe_break', cafe], ['lunch_local', lunch], ['errand_shop', errand]]) {
  const r = slotReward(act, { name: act, place: 'x', price });
  assert.equal(r.won, 0);
  assert.ok(price > 0 && r.a.includes(price.toLocaleString()), act);
}
const net = [shift.won, chat.won, -cafe, -lunch, -errand];
assert.ok(new Set(net).size >= 4, net.join(' '));
// 월급날: 먼저 받은 임금만큼 실수령이 줄고, 남은 몫은 다음 달로
const t = Date.UTC(2026, 11, 26, 3), a = settleWallet(office, 0, 72, t), b = settleWallet(office, 0, 72, t, shift.won);
assert.ok(a.pay === 1 && a.inc - b.inc >= shift.won - 100 && b.adv === 0, `${a.inc} ${b.inc} ${b.adv}`);
// 13차 비평: 근무 중에 몸을 떠나면 임금이 나의 지갑으로 새고, 같은 근무에 다시 깃들면 같은 시간을 또 받았다.
//   몸의 임금 칸(wage.v1)에 일 칸별로 받은 시각을 적고, 몸을 바꾸기 전에 적으므로 그 몸의 칸에 남는다
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const ls = mem(), slot = '9work_focus';
ls.setItem('seoulworld-rpg.body.v1', JSON.stringify({ v: 1, cur: 'c1', by: {} }));
const w1 = { k: slot, h: null, hrs: 0, iv: [], pd: paidIv(slot, ls) };
for (let h = 9; h <= 11.01; h += .25) accrue(w1, h, 8);
assert.ok(Math.abs(w1.hrs - 2) < 1e-6, 'first shift ' + w1.hrs);
const p1 = workPay(server, w1.hrs); noteAdvance(p1.won, ls, slot, w1.iv); // 떠나기 전에 지금 몸(c1) 칸에
swap(ls, 'me', () => ({}));
assert.equal(ls.getItem(WAGE_KEY), null, 'own body has no advance after leaving');
swap(ls, 'c1', () => ({}));
assert.equal(JSON.parse(ls.getItem(WAGE_KEY)).adv, p1.won, 'citizen keeps the advance');
// 같은 시각으로 다시 깃듦: 9 ~ 11시는 이미 받았으니 0, 11시 뒤만 쌓인다
const w2 = { k: slot, h: null, hrs: 0, iv: [], pd: paidIv(slot, ls) };
for (let h = 9.02; h <= 11; h += .25) accrue(w2, h, 8);
assert.equal(w2.hrs, 0, 'repeat pays 0 for paid hours');
for (let h = 11; h <= 12.01; h += .25) accrue(w2, h, 8);
assert.ok(Math.abs(w2.hrs - 1) < .02, 'only unpaid hours ' + w2.hrs);
// 근무 한도: 이미 받은 시간과 합쳐 일 칸 길이를 넘지 않는다
const w3 = { k: slot, h: null, hrs: 0, iv: [], pd: [[9, 16]] };
for (let h = 16; h <= 20; h += .5) accrue(w3, h, 8);
assert.ok(Math.abs(w3.hrs - 1) < 1e-6, 'cap ' + w3.hrs);
// 저장 전후와 예전 소수 셋째 자리 기록. 9시 10분, 9시 20분은 반올림 방향이 다르다.
for (const start of [9 + 10 / 60, 9 + 20 / 60]) {
  const box = mem(), at = t => +t.toFixed(3);
  const first = accrue({ h: start, hrs: 0 }, start + 1, 3);
  noteAdvance(workPay(server, first.hrs).won, box, slot, first.iv);
  assert.deepEqual(paidIv(slot, box), [[start, start + 1]]);
  for (const pd of [paidIv(slot, box), [[at(start), at(start + 1)]]]) {
    const replay = accrue({ h: start, hrs: 0, pd }, start + 1, 3);
    assert.equal(replay.hrs, 0);
    assert.equal(workPay(server, replay.hrs).won, 0);
    accrue(replay, start + 1.5, 3);
    assert.ok(Math.abs(replay.hrs - .5) < .000501);
  }
}
// 잘게 나눠 저장했던 지급 내역을 시각순으로 묶고 앞, 사이, 뒤의 시간만 인정한다.
const old = mem();
old.setItem(WAGE_KEY, JSON.stringify({ adv: 10000, paid: { [slot]: [[10.5, 11], [9.25, 9.75], [9.5, 10]] } }));
const spans = paidIv(slot, old);
assert.deepEqual(spans, [[9.25, 10], [10.5, 11]]);
const crossing = accrue({ h: 9, hrs: 0, pd: spans }, 11.5, 3);
assert.equal(crossing.hrs, 1.25);
assert.deepEqual(crossing.iv, [[9, 9.25], [10, 10.5], [11, 11.5]]);
accrue(crossing, 10, 3);
accrue(crossing, 12, 3);
assert.equal(crossing.hrs, 1.75);
noteAdvance(20000, old, slot, crossing.iv);
assert.deepEqual(paidIv(slot, old), [[9, 12]]);
assert.equal(JSON.parse(old.getItem(WAGE_KEY)).adv, 30000);
const tiny = { h: 9, hrs: 0, pd: [[8, 9]] };
for (let i = 1; i <= 3600; i++) accrue(tiny, 9 + i / 3600, 2);
assert.ok(Math.abs(tiny.hrs - 1) < 1e-6, 'ordinary one-second ticks keep earning');
newWageDay(ls); assert.equal(paidIv(slot, ls).length, 0, 'a new game day clears the ledger');
console.log(`[PASS] life-pay: 6 h service shift ${shift.won.toLocaleString()} won (${hourly(server).toLocaleString()}/h), office ${hourly(office).toLocaleString()}/h, chat 0, cafe -${cafe}, lunch -${lunch}, errand -${errand}, payday advance deducted, leave pays the citizen, repeat pays only unpaid hours`);
// 최저임금은 한국 날짜로 바뀜: 2026-12-31 10,320원, 2027-01-01 0시(한국) 10,700원
{ const { minWageAt } = await import('../public/npc/life-pay.js');
  assert.equal(minWageAt(Date.parse('2026-12-31T23:59:00+09:00')), 10320); assert.equal(minWageAt(Date.parse('2027-01-01T00:00:00+09:00')), 10700);
  const LAW = (await import('../public/economy/econ-core.js')).LAW; assert.equal(LAW.find(l => l.date === '2027-01-01').patch.minWage, 10700);
  console.log('min wage by date OK'); }
// 월급도 같은 날 오른다: 하루를 다 일하는 사람의 가장 적은 월급은 시급 x 209시간. 그 위의 월급은 그대로, 짧게 일하는 사람과 가게 사장은 최저 월급이 없다
{ const { ownWage, streetWage, wageFloorAt } = await import('../public/lib/kr-wage.js');
  const { payOf, SELF } = await import('../public/god/body.js');
  const y26 = Date.parse('2026-12-31T23:59:00+09:00'), y27 = y26 + 60000, zs = Array.from({ length: 61 }, (_, i) => (i - 30) / 10);
  assert.deepEqual([wageFloorAt(y26), wageFloorAt(y27)], [216, 224]);
  for (const t of [y26, y27]) for (const z of zs) for (const m of [217, 250, 400]) {
    assert.ok(ownWage(m, z, .9, t) * 1e4 / 209 >= (t === y27 ? 10700 : 10320), `named ${m} ${z}`);
    assert.ok(streetWage(m, 45, true, z, t) * 1e4 / 209 >= (t === y27 ? 10700 : 10320), `street ${m} ${z}`);
    if (ownWage(m, z, .9, y26) >= 224) assert.equal(ownWage(m, z, .9, y27), ownWage(m, z, .9, y26), 'pay above the new minimum stays');
  }
  assert.equal(ownWage(150, 0, .9, y27), 150, 'short hours stay');
  const met = (occupation, wageMan) => ({ uuid: 'sim:1', age: 40, occupation, sim: { wageMan } });
  assert.deepEqual([y26, y27].map(t => payOf(met('음식숙박 직장인', 220), t)), [220, 224], 'someone met last year');
  assert.equal(payOf(met('음식숙박 가게 사장', 220), y27), 220, 'an owner has no minimum');
  const all = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url))).citizens.filter(n => earns(n) && !SELF.test(n.occupation || ''));
  const up = all.filter(n => payOf(n, y27) > payOf(n, y26));
  assert.ok(up.length > 0 && up.every(n => payOf(n, y26) >= 216 && payOf(n, y27) === 224) && all.every(n => payOf(n, y27) >= payOf(n, y26)));
  console.log(`[PASS] monthly minimum: 2.16 to 2.24 million won on 1 January 2027, ${up.length} of ${all.length} named citizens rise`); }

// A past or future replay must use KST at the supplied instant, even on a
// host whose calendar is on the other side of the change.
{
  const before = Date.parse('2026-12-31T14:59:59.999Z'), after = before + 1;
  const cleaner = { ...server, occupation: '청소' }, realTime = Date.now;
  try {
    for (const [clock, replay, oldRate, replayRate] of [
      [before,after,10320,10700],[after,before,10700,10320]
    ]) {
      Date.now = () => clock;
      assert.equal(hourly(cleaner), oldRate);
      assert.equal(workPay(cleaner, 2).won, oldRate * (clock === after ? 3 : 2));
      const holiday = replay === after;
      assert.equal(hourly(cleaner, replay), replayRate);
      const night = workPay(cleaner, 2, [[22,24]], undefined, 0, replay);
      assert.equal(night.nh, 2);
      assert.equal(night.hol, holiday);
      assert.equal(night.won, replayRate * (holiday ? 4 : 3));
      const late = workPay(cleaner, 2, [[22,24]], undefined, 8, replay);
      assert.equal(late.ot, holiday ? 0 : 2);
      assert.equal(late.won, replayRate * (holiday ? 5 : 4));
      // The same instant must still respect the job's eligibility.
      const owner = workPay({...cleaner, occupation: '도소매 가게 사장'}, 2, [[22,24]], undefined, 8, replay);
      assert.deepEqual([owner.hol, owner.nh, owner.ot], [false, 0, 0]);
      assert.equal(owner.won, Math.round(owner.rate * 2 / 10) * 10);
      assert.equal(workPay(cleaner, 2, [[22,24]], false, 0, replay).won, replayRate*3);
      const split = workPay(cleaner, 2, [[5.5,6.5],[21.5,22.5]], undefined, 0, replay);
      assert.equal(split.nh, 1);
      assert.equal(split.won, replayRate * (holiday ? 3.5 : 2.5));
      assert.equal(workPay(cleaner, 2, undefined, undefined, 0, replay).won, replayRate * (holiday ? 3 : 2));
      assert.equal(workPay(cleaner, 2, undefined, undefined, 0, replay).rate, replayRate);
      assert.equal(workPay(lawyer, 2, undefined, undefined, 0, replay).rate, hourly(lawyer, clock));
    }
  } finally {
    Date.now = realTime;
  }
  console.log('[PASS] Replay KST and live wage dates stay independent');
}
// 산업 이름이 앞에 오는 직업('정보통신 사무'): 직업 비는 뒤 낱말만 보고, 산업 낱말('음식숙박')로 한 번 더 깎지 않음
{ const { payOf } = await import('../public/god/body.js');
  const a = { age: 45, occupation: '음식숙박 사무', district: '마포구' }, b = { age: 45, occupation: '정보통신 사무', district: '마포구' };
  assert.equal(hourly(a), Math.max(10320, Math.round(payOf(a) * 1e4 / 209 * 1.1 / 10) * 10), '음식숙박 사무는 사무 비 1.1');
  assert.ok(hourly(b) > hourly(a), 'industry ratio carries into hourly');
  console.log('industry hourly OK'); }
// 야간근로 가산(근로기준법 56조): 22~6시 일한 시간 50 % 더
{ const { nightHours } = await import('../public/npc/life-pay.js');
  assert.equal(nightHours([[20, 24]]), 2); assert.equal(nightHours([[23, 26.5]]), 3.5); assert.equal(nightHours([[1, 3], [9, 18]]), 2); assert.equal(nightHours([[9, 18]]), 0);
  const n = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' }, day = workPay(n, 4, [[9, 13]]), night = workPay(n, 4, [[22, 26]]);
  assert.equal(day.nh, 0); assert.equal(night.nh, 4); assert.equal(night.won, Math.round(4 * 1.5 * night.rate / 10) * 10); assert.ok(/50 %/.test(night.t) && !/50 %/.test(day.t));
  assert.equal(workPay(n, 4).won, day.won, 'iv 없으면 가산 없음');
  console.log('night pay OK'); }
// 휴일근로 가산(근로기준법 56조 2항): 공휴일 8시간까지 50 %, 넘으면 100 %
{ const n = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' };
  const a = workPay(n, 4, [[9, 13]], false), b = workPay(n, 4, [[9, 13]], true), c = workPay(n, 10, [[9, 19]], true), d = workPay(n, 4, [[22, 26]], true);
  assert.equal(b.won, Math.round(4 * 1.5 * b.rate / 10) * 10); assert.equal(c.won, Math.round((10 + 4 + 2) * c.rate / 10) * 10); assert.equal(d.won, Math.round((4 + 2 + 2) * d.rate / 10) * 10);
  assert.ok(b.hol && !a.hol && /공휴일/.test(b.t) && /공휴일/.test(d.t) && /\{5\}/.test(d.t));
  const { holidayOf } = await import('../public/lib/kr-holidays.js');
  globalThis.__game = { weekday: 3 }; assert.equal(workPay(n, 4, [[9, 13]]).hol, false, '요일 고정 판은 공휴일 아님'); delete globalThis.__game;
  assert.equal(workPay(n, 4, [[9, 13]]).hol, !!holidayOf());
  console.log('holiday pay OK'); }
// 연장근로 가산(56조 1항): 오늘 이미 받은 시간까지 더해 하루 8시간 넘긴 몫 50 %
{ const { dayPaidH, newWageDay: nwd, noteAdvance: na } = await import('../public/npc/life-pay.js');
  const n = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' };
  const a = workPay(n, 5, [[13, 18]], false, 4), b = workPay(n, 10, [[8, 18]], false), c = workPay(n, 4, [[9, 13]], false, 0), d = workPay(n, 4, [[14, 18]], true, 6);
  assert.equal(a.ot, 1); assert.equal(a.won, Math.round((5 + .5) * a.rate / 10) * 10); assert.equal(b.ot, 2); assert.equal(c.ot, 0);
  assert.equal(d.ot, 0); assert.equal(d.won, Math.round((4 + .5 * 2 + 1 * 2) * d.rate / 10) * 10, '공휴일은 8시간까지 50, 넘으면 100');
  assert.ok(/8시간 넘긴/.test(a.t) && /\{6\}/.test(a.t));
  const mem = new Map(), ls = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  na(1000, ls, 'w1', [[9, 12]]); na(1000, ls, 'w2', [[13, 15.5]]); assert.equal(dayPaidH(ls), 5.5); nwd(ls); assert.equal(dayPaidH(ls), 0);
  console.log('overtime pay OK'); }
// ko-personas KSCO-9 이름('운수 장치조작')도 직업 비에 걸림
{ const { payOf } = await import('../public/god/body.js');
  const n = { age: 45, occupation: '제조 장치조작', district: '마포구' };
  assert.equal(hourly(n), Math.max(10320, Math.round(payOf(n) * 1e4 / 209 * .9 / 10) * 10), '장치조작 .9');
  console.log('ksco names OK'); }
// 가게 사장(자영업자)은 근로자가 아니라 가산 없음
{ const own = { uuid: 'o1', age: 50, occupation: '도소매 가게 사장', district: '마포구' }, r = workPay(own, 10, [[20, 30]], true, 4);
  assert.equal(r.won, Math.round(10 * r.rate / 10) * 10); assert.equal(r.nh, 0); assert.equal(r.ot, 0); assert.equal(r.hol, false); assert.ok(!/50 %|가산/.test(r.t));
  console.log('shop owner no premium OK'); }
// 월급은 직업을 따른다: 나이와 성별이 같아도 변호사, 사무원, 경비원이 다르다. 직업 비는 월급에 한 번만 들어간다
{ const { payOf, jobPayK } = await import('../public/god/body.js'), { occOf, OCC_MEAN, OCC_BASE } = await import('../public/lib/kr-wage.js');
  const at = (occupation, age = 52, sex = '남자') => ({ age, sex, occupation, district: '마포구' });
  const [law, desk, guard] = ['변호사', '법무 사무원', '아파트 경비원'].map(o => payOf(at(o)));
  assert.ok(law > desk && desk > guard * 1.5, [law, desk, guard].join(' '));
  assert.equal(jobPayK(at('회사원')), 1); assert.equal(jobPayK(at('제조 단순노무')), 1); assert.equal(jobPayK(at('도소매 가게 사장')), 1); assert.equal(jobPayK(at('농림어업 숙련 종사자')), 1);
  assert.equal(hourly(at('변호사')), Math.round(law * 1e4 / 209 / 10) * 10, 'the occupation ratio counts once');
  const jobs = JSON.parse(fs.readFileSync(new URL('../public/data/npc/ko-personas-tables.json', import.meta.url), 'utf8'));
  jobs.kscoSido[0].forEach((row, sx) => { const mean = row.reduce((s, w, i) => s + w * OCC_MEAN[jobs.ksco[i]], 0) / row.reduce((a, b) => a + b); assert.ok(Math.abs(mean - OCC_BASE[sx ? 'f' : 'm']) < 1, 'base ' + mean); });
  // 거리 시민의 직업 이름도 대분류를 찾는다(예전엔 16%가 빠져 평균을 받았다). 글자 일부가 겹쳐 잘못 읽히던 이름도 본다. 군인만 평균
  for (const [o, k] of [['주방 보조원', '단순노무'], ['우편집배원', '단순노무'], ['산업 안전원', '전문가'], ['간호조무사', '전문가'], ['청소년 지도사', '전문가'], ['소아청소년과 전문 의사', '전문가'], ['공공행정 전문가', '전문가'], ['사회복지사', '전문가'],
    ['요양 보호사', '서비스'], ['장례 지도사', '서비스'], ['금형원', '기능원'], ['가스 배관공', '기능원'], ['사무용 전자기기 설치 및 수리원', '기능원'], ['주입\u00b7포장 및 봉함기 조작원', '장치조작'], ['총무 및 인사 관리자', '관리자'], ['육군 부사관', null]]) assert.equal(occOf(o), k, o);
  for (const [o, k] of [['그 외 금융 사무원', '사무'], ['영업 관련 관리자', '관리자'], ['그 외 일반 영업원', '판매'], ['건물 청소원', '단순노무'], ['웹 프로그래머', '전문가'], ['승용차 및 승합차 운전원', '장치조작'], ['바텐더', '서비스'], ['컴퓨터 설치 및 수리원', '기능원']]) assert.equal(occOf(o), k, o);
  assert.equal(payOf({ uuid: 'st', age: 26, occupation: '학생', district: '마포구' }), payOf({ uuid: 'st', age: 23, occupation: '학생', district: '마포구' }), 'a student of 26 has the same allowance');
  console.log('occupation pay OK', law, desk, guard); }
// 같은 일을 하는 사람들의 월급도 사람마다 다르다: 평균은 그대로이고, 월 250만 원 이상의 구간 비율은 임금 통계에 가깝다
{ const { payOf } = await import('../public/god/body.js'), base = { age: 45, sex: '남자', occupation: '총무 사무원', district: '마포구' }, mean = payOf(base);
  const pay = Array.from({ length: 4000 }, (_, i) => payOf({ ...base, uuid: 'sp' + i })), avg = pay.reduce((a, b) => a + b) / pay.length;
  assert.ok(Math.abs(avg / mean - 1) < .05, 'mean kept ' + avg + ' ' + mean); assert.ok(Math.min(...pay) >= 216 && new Set(pay).size > 500);
  const old = { uuid: 'sp-old', age: 76, sex: '여자', occupation: '건물 청소원', district: '마포구' }; assert.equal(payOf(old), payOf({ ...old, uuid: undefined }), 'short hours stay at the average');
  const all = JSON.parse(fs.readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url), 'utf8')), { earns } = await import('../public/lib/kr-occupation.js');
  const own = (all.citizens || all).filter(n => earns(n) && n.age < 65).map(n => payOf(n)).filter(v => v >= 250), cut = [250, 350, 450, 550, 650, 800, 1000, Infinity], real = [34.4, 20, 13.3, 9.1, 9.6, 6.3, 7.4];
  const gap = real.reduce((s, v, i) => s + Math.abs(100 * own.filter(w => w >= cut[i] && w < cut[i + 1]).length / own.length - v), 0);
  assert.ok(gap < 25, 'pay bands of the named citizens, sum of gaps ' + gap.toFixed(1));
  console.log('pay spread OK', Math.round(avg), mean, 'gap', gap.toFixed(1)); }
