// 12차 비평 C2: 모든 일과가 +40 XP, +2,000원. public/npc/life-pay.js 의 종류별 보상(모형 추정)을 확인한다.
//   일은 직장에 머문 시간 x 시급(최저임금 10,320원 아래 없음), 수다와 여가는 0원, 카페와 식사는 가게 값(city-interact.json)만큼 냄,
//   일한 몫은 다음 월급날 실수령에서 먼저 받은 몫으로 빠진다(god/body.js settleWallet adv).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hourly, workPay, slotReward, accrue, noteAdvance, paidIv, newWageDay, WAGE_KEY, MIN_WAGE } from '../public/npc/life-pay.js';
import { swap } from '../public/god/body.js';
import { settleWallet } from '../public/god/body.js';

const ci = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const cafe = ci.menu.cafe.find(m => m[0] === '아메리카노')[1], lunch = ci.meal.food[1], errand = ci.menu.mart.find(m => /라면/.test(m[0]))[1];
const server = { uuid: 'x1', age: 20, occupation: '음식 서비스 종사원', district: '서울-마포구' };
const office = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' };
const lawyer = { uuid: 'x3', age: 45, occupation: '변호사', district: '서울-서초구' };

// 6시간 서비스 근무는 최저임금 x 6 이상
const shift = workPay(server, 6);
assert.ok(shift.won >= 6 * MIN_WAGE, `6 h shift ${shift.won}`);
assert.ok(hourly(server) >= MIN_WAGE && hourly(office) > hourly(server) && hourly(lawyer) > hourly(office), [hourly(server), hourly(office), hourly(lawyer)].join(' '));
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
