// 장려금이 들어오는 달 (public/lib/credit-paydays.js, god/body.js monthOf ei, cc): 반기 12월과 6월, 정기 8월, 국세청 발표와 비교, 지갑과 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HALF, REGULAR, advanceOf, creditMonth, creditNote, creditsIn, halfYearly } from '../public/lib/credit-paydays.js';
import { CTC, creditAsset, eitc } from '../public/lib/kr-paycheck.js';
import { childAgeOf, monthOf, settleWallet } from '../public/god/body.js';

const months = Array.from({ length: 12 }, (_, i) => i + 1), at = (m, d = 10) => Date.UTC(2026, m - 1, d, 3);
// 어느 길로 받아도 한 해 합은 같고, 받는 달만 다르다
for (const half of [true, false]) for (const ei of [0, 3e5, 428000, 429000, 165e4, 33e5]) {
  const paid = months.map(m => creditsIn(m, { ei, cc: 5e5 }, half));
  assert.equal(paid.reduce((s, p) => s + p.ei, 0), ei); assert.equal(paid.reduce((s, p) => s + p.cc, 0), 5e5);
  assert.deepEqual(months.filter((m, i) => paid[i].cc), [half ? HALF.rest : REGULAR]); // 자녀장려금은 나누지 않는다
  assert.ok(months.every((m, i) => creditMonth(m) || !paid[i].ei && !paid[i].cc));
}
assert.deepEqual(creditsIn(12, { ei: 165e4, cc: 1e6 }, true), { ei: 578000, cc: 0 }); // 165만 원의 35 %
assert.equal(advanceOf(42e4), 0); assert.equal(advanceOf(43e4), 151000); // 15만 원보다 적으면 6월에 함께
// 사업소득이 있으면 반기 신청을 할 수 없다
assert.ok(months.every(i => !halfYearly(false, 'x' + i)));
{ const N = 20000; let k = 0; for (let i = 0; i < N; i++) k += halfYearly(true, 'h' + i); assert.ok(Math.abs(k / N - 204 / (204 + 59)) < .015, 'share ' + k / N); }

// 혼자 사는 사람: 12월에 35 %, 6월에 나머지. 8월에 받는 사람은 그대로
const solo = (id, occupation = '판매원') => ({ uuid: id, age: 72, occupation, household_type: '1인 가구', district: '전북 전주시 완산구' });
const people = Array.from({ length: 400 }, (_, i) => solo('s' + i)), halves = people.filter(n => halfYearly(true, n.uuid));
const some = halves.find(n => monthOf(n, at(12)).ei), once = people.find(n => !halfYearly(true, n.uuid) && monthOf(n, at(8)).ei);
const dec = monthOf(some, at(12)), jun = monthOf(some, at(6)), year = eitc(dec.gross * 12 / 1e4, 'single');
assert.equal(dec.ei, advanceOf(year)); assert.equal(jun.ei, year - dec.ei); assert.equal(monthOf(some, at(8)).ei, 0);
assert.equal(monthOf(once, at(8)).ei, eitc(monthOf(once, at(8)).gross * 12 / 1e4, 'single')); assert.ok(!monthOf(once, at(6)).ei && !monthOf(once, at(12)).ei);
assert.ok(people.every(n => { const o = solo(n.uuid, '자영업자'); return !monthOf(o, at(6)).ei && !monthOf(o, at(12)).ei; }));
// 자녀장려금은 6월에 함께, 재산 요건은 그대로
const kids = Array.from({ length: 300 }, (_, i) => ({ uuid: 'k' + i, age: 38, sex: '여자', marital_status: '이혼', occupation: '판매원', family_type: '자녀와 거주', housing_type: '월세', district: '전북 전주시' })).filter(n => { const a = childAgeOf(n); return a >= 0 && a < CTC.under && halfYearly(true, n.uuid); });
assert.ok(kids.some(n => monthOf(n, at(6)).cc)); assert.ok(kids.every(n => !monthOf(n, at(8)).cc && !monthOf(n, at(12)).cc && (creditAsset(monthOf(n, at(6)).tenure, n.uuid) || !monthOf(n, at(6)).cc)));

// 12월 월급날(2026-12-24, 25일이 휴일)을 지나면 지갑에 들어온다
const s = settleWallet(some, 1e6, 96, at(12, 27)); assert.equal(s.pay, 1); assert.ok(s.ye >= dec.ei - 100, JSON.stringify(s));
// 문구와 영어
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), T = JSON.parse(rd('data/life-ui.json')).t, en = JSON.parse(rd('i18n/en.json'));
assert.deepEqual([6, 8, 12].map(creditNote), ['Rest', '', 'Pre']);
for (const m of [6, 8, 12]) assert.ok(en[T['bodyEi' + creditNote(m)]]?.includes('{v}'), 'text for month ' + m);
assert.ok(rd('life/life-ui.js').includes("T['bodyEi' + creditNote("));
console.log('[PASS] credit-paydays', dec.ei, jun.ei);
