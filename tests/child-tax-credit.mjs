// 자녀장려금 (public/lib/kr-paycheck.js childCredit, creditAsset, god/body.js monthOf cc): 산정식, 자녀 나이, 재산 요건, 한부모, 지급 가구 몫, 지갑과 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CTC, childCredit, creditAsset, eitc } from '../public/lib/kr-paycheck.js';
import { halfYearly } from '../public/lib/credit-paydays.js';
import { childAgeOf, monthOf, settleWallet } from '../public/god/body.js';
// 법의 산정식: 홑벌이 2,100만, 맞벌이 2,500만 원 미만은 100만 원, 7,000만 원 바로 아래 50만 원
assert.equal(childCredit(2000, 'one', 5), 1e6); assert.equal(childCredit(2499, 'dual', 5), 1e6);
assert.equal(childCredit(4550, 'one', 5), 75e4); assert.equal(childCredit(4750, 'dual', 5), 75e4);
assert.equal(childCredit(6999.9, 'one', 5), 5e5); assert.equal(childCredit(7000, 'one', 5), 0); assert.equal(childCredit(7000, 'dual', 5), 0);
assert.equal(childCredit(2000, 'single', 5), 0); assert.equal(childCredit(0, 'one', 5), 0); assert.equal(childCredit(3000, 'one', -1), 0);
assert.ok(childCredit(3000, 'one', CTC.under - 1) > 0 && childCredit(3000, 'one', CTC.under) === 0);
// 재산 요건은 가구마다 고정, 자가가 더 많이 빠진다
{ const N = 20000, pass = tn => { let k = 0; for (let i = 0; i < N; i++) k += creditAsset(tn, 'a' + i) > 0; return k / N; };
  assert.equal(creditAsset('자가', 'x'), creditAsset('자가', 'x')); assert.ok(Math.abs(pass('자가') - .59) < .02 && Math.abs(pass('월세') - .96) < .02); }
const at = (m, d = 10) => Date.UTC(2026, m - 1, d, 3), JOBS = ['사무원', '회사원', '판매원', '자영업자'];
const POP = { 서울: 93, 부산: 33, 대구: 24, 인천: 31, 광주: 14, 대전: 14, 울산: 11, 세종: 4, 경기: 137, 강원: 15, 충북: 16, 충남: 21, 전북: 17, 전남: 18, 경북: 25, 경남: 32, 제주: 7 }; // 인구 비 어림
const fams = Object.entries(POP).flatMap(([p, w]) => Array.from({ length: w * 12 }, (_, i) => ({ uuid: 'c' + p + i, age: 30 + i * 7 % 25, sex: i % 2 ? '여자' : '남자', marital_status: '배우자있음', occupation: JOBS[i % 4], family_type: '배우자,자녀와 거주', housing_type: '아파트', district: p })));
const kids = fams.filter(n => { const a = childAgeOf(n); return a >= 0 && a < CTC.under; }), due = n => halfYearly(n.occupation !== '자영업자', n.uuid) ? 6 : 8, paid = kids.map(n => monthOf(n, at(due(n)))).filter(m => m.cc); // 반기로 받는 가구는 6월
// 받는 가구 몫 (8월 66만 + 6월 13만) / 378만 5천 = 21 %
assert.ok(Math.abs(paid.length / kids.length - .209) < .025, 'share ' + paid.length / kids.length);
assert.ok(paid.every(m => m.cc >= 25e4 && m.cc <= 1e6));
// 8월에만, 자녀가 없으면 없음. 재산에서 빠진 가구는 두 장려금 모두 없음
const n = kids.find(x => monthOf(x, at(8)).cc), mo = monthOf(n, at(8));
assert.equal(monthOf(n, at(7)).cc, 0); assert.equal(monthOf({ ...n, family_type: '배우자와 거주' }, at(8)).cc, 0);
assert.ok(kids.map(x => [x, monthOf(x, at(8))]).every(([x, m]) => creditAsset(m.tenure, x.uuid) || !(m.ei || m.cc)));
// 한부모는 단독이 아니라 홑벌이로 센다
{ const solo = Array.from({ length: 400 }, (_, i) => ({ uuid: 'p' + i, age: 38, sex: '여자', marital_status: '이혼', occupation: '판매원', family_type: '자녀와 거주', housing_type: '월세', district: '전북 전주시' })).find(x => { if (due(x) !== 8) return false; const m = monthOf(x, at(8)), y = m.gross * 12 / 1e4; return creditAsset(m.tenure, x.uuid) === 1 && childAgeOf(x) >= 0 && y > 2200 && y < 3100; });
  const m = monthOf(solo, at(8)), y = m.gross * 12 / 1e4; assert.equal(m.sp, null); assert.equal(m.ei, eitc(y, 'one')); assert.ok(m.ei > 0 && eitc(y, 'single') === 0); assert.equal(m.cc, childCredit(y, 'one', childAgeOf(solo))); }
// 8월 월급날(2026-08-25)을 지나면 지갑에 들어온다
const s = settleWallet(n, 1e6, 48, at(8, 26)); assert.equal(s.pay, 1);
assert.equal(s.ye, Math.round((mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen) / 100) * 100);
// 문구: 휴대폰 문자와 내 몸 화면, 영어
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), en = JSON.parse(rd('i18n/en.json'));
assert.ok(rd('phone/phone.js').includes("['cc', 'payCc']") && rd('phone/phone.js').includes('(mo.cc || 0)') && rd('life/life-ui.js').includes('T.bodyCc'));
assert.ok(en[JSON.parse(rd('data/phone.json')).t.payCc] && en[JSON.parse(rd('data/life-ui.json')).t.bodyCc]);
console.log('child-tax-credit ok', (paid.length / kids.length * 100).toFixed(1) + ' % of families,', 'average', Math.round(paid.reduce((a, m) => a + m.cc, 0) / paid.length));
