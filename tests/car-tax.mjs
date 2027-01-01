// 자동차세 (lib/car-tax.js): 세율, 차령 경감, 소액 6월 한 번, 1월 연납, 시도별 보유 비율, 지갑과 휴대폰 문자
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CAR_OWN, CAR_MIX, CAR_TAX, carOf, carYear, carBill, carTax } from '../public/lib/car-tax.js';
const car = (cc, age = 1, prepay = false) => ({ cc, age, prepay }), year = c => [...Array(12)].reduce((s, _, i) => s + carBill(c, i + 1), 0);
// 법의 계산: 1,998 cc 새 차 399,600원 + 교육세 30 % = 519,480원을 두 번에
assert.equal(carBill(car(1998), 6), 259740); assert.equal(carBill(car(1998), 12), 259740); assert.equal(year(car(1998)), 519480);
assert.equal(carYear(car(1598)), 1598 * 140); assert.equal(carYear(car(998)), 998 * 80);
// 차령 2년까지 그대로, 3년째 5 %, 12년째부터 절반
assert.equal(carYear(car(2000, 2)), 400000);
assert.ok(Math.abs(carYear(car(2000, 3)) - 380000) < 1 && Math.abs(carYear(car(2000, 12)) - 200000) < 1 && carYear(car(2000, 16)) === carYear(car(2000, 12)));
// 경차와 전기차는 6월 한 번, 하반기분 5 % 할인. 전기차 13만 원에서 3,250원
assert.equal(carBill(car(0, 9), 6), 126750); assert.equal(carBill(car(0), 12), 0); assert.equal(carBill(car(998), 12), 0);
// 연납은 1월만, 한 해 부담의 약 4.6 % 할인
const pre = car(1998, 1, true); assert.equal(carBill(pre, 6) + carBill(pre, 12), 0);
assert.ok(Math.abs(1 - carBill(pre, 1) / 519480 - .0458) < .0005);
assert.equal(carBill(null, 6), 0);
assert.ok(Math.abs(CAR_MIX.reduce((s, r) => s + r[0], 0) - 1) < 1e-9);
// 시도별 보유 비율, 서울 12월 고지서 평균(약 12.8만 원)이 교육세를 빼고 넣은 모형 평균 사이
const N = 20000;
for (const id of ['seoul', 'gyeonggi', 'sejong']) { let k = 0; for (let i = 0; i < N; i++) k += !!carOf(id, 's' + i); assert.ok(Math.abs(k / N - CAR_OWN[id]) < .015, id + ' ' + k / N); }
const dec = [...Array(N)].map((_, i) => -carTax('seoul', 's' + i, 2026, 12)).filter(Boolean), avg = dec.reduce((a, b) => a + b) / dec.length;
assert.ok(avg / (1 + CAR_TAX.edu) < 191300 / 1.49 && avg > 191300 / 1.49, 'avg ' + avg);
// 같은 차는 해마다 한 살씩, maxAge 뒤에 새 차
const id = [...Array(99)].map((_, i) => 'c' + i).find(s => carOf('jeju', s, 2026)?.age === 5);
assert.equal(carOf('jeju', id, 2027).age, 6); assert.equal(carOf('jeju', id, 2026 + CAR_TAX.maxAge).age, 5); assert.equal(carOf('jeju', id, 2026 + 12).age, 1);
// 지갑: 12월 월급날(2026-12-24, 25일이 성탄절)에 같은 값이 빠진다
const { monthOf, settleWallet } = await import('../public/god/body.js');
const at = (m, d) => Date.UTC(2026, m - 1, d, 3), base = { age: 45, occupation: '회사원', district: '경기도 수원시' };
const n = [...Array(99)].map((_, i) => ({ ...base, uuid: 'w' + i })).find(x => monthOf(x, at(12, 10)).ct < 0), dm = monthOf(n, at(12, 10));
assert.equal(dm.ct, carTax('gyeonggi', n.uuid, 2026, 12)); assert.equal(monthOf(n, at(11, 10)).ct, 0);
const s = settleWallet(n, 3e6, 48, at(12, 25)); assert.equal(s.pay, 1);
assert.equal(s.ye, Math.round((dm.ye + dm.hi + dm.hb + dm.ei + dm.pt + dm.rt + dm.ct + dm.ca + dm.pen) / 100) * 100);
for (let i = 0; i < 99; i++) assert.equal(monthOf({ uuid: 'w' + i, age: 21, occupation: '학생', family_type: '부모와 함께', district: '경기도 수원시' }, at(12, 10)).ct, 0, '용돈 받는 학생');
// 문구: 휴대폰 문자와 내 몸 화면, 영어
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8'), en = JSON.parse(rd('i18n/en.json'));
assert.ok(rd('phone/phone.js').includes("['ct', 'payCt']") && rd('phone/phone.js').includes('(mo.ct || 0)') && rd('life/life-ui.js').includes('T.bodyCt'));
assert.ok(en[JSON.parse(rd('data/phone.json')).t.payCt] && en[JSON.parse(rd('data/life-ui.json')).t.bodyCt]);
console.log('car-tax ok, December bill in Seoul', Math.round(avg), dm.ct);
