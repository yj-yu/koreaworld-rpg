// 저축에 붙는 이자 (lib/savings-interest.js): 셈, 누가 받는지, 조사와 같은 크기인지, 지갑과 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SAVINGS, savingsInterest } from '../public/lib/savings-interest.js';
import { DEBT } from '../public/lib/household-debt.js';
import { monthOf, settleWallet } from '../public/god/body.js';
const rd = p => fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const at = (m, d) => Date.UTC(2026, m - 1, d, 3);

// 1억 원이면 예금 4,230만 원, 연 이자 998,280원, 세금 떼고 한 달 70,378원
assert.equal(savingsInterest(1e8), 70370);
for (const v of [0, -5, NaN, undefined]) assert.equal(savingsInterest(v), 0);
assert.ok(SAVINGS.rate < DEBT.rate, '받는 이자가 내는 이자보다 싸다');

// 서울 거리 시민: 살림을 맡은 사람만 받고, 가구 평균은 조사의 평균 저축액(1억 1,044만 원)으로 셈한 값과 같은 크기
const C = JSON.parse(rd('data/npc/seoul-citizens.json')).citizens;
const all = C.flatMap(n => [...Array(20)].map((_, i) => monthOf({ ...n, uuid: n.uuid + ':' + i }, at(11, 10))));
assert.ok(all.every(m => m.si === (m.head ? savingsInterest(m.stock) : 0)));
const homes = all.filter(m => m.head && m.stock), mean = homes.reduce((a, m) => a + m.si, 0) / homes.length, want = savingsInterest(11044e4);
assert.ok(mean > want * .75 && mean < want * 1.25, `street mean ${mean}, survey ${want}`);

// 지갑: 월급날 저축에만 쌓이고, 받은 돈과 생활비는 그대로. 용돈으로 지내는 학생은 없다
const n = { uuid: 'save1', age: 45, occupation: '회사원', housing_type: '자가', district: '서울 노원구' };
const mo = monthOf(n, at(11, 25)), s = settleWallet(n, 3e6, 48, at(11, 26));
assert.ok(mo.si > 0); assert.equal(s.pay, 1); assert.equal(mo.save, mo.net + mo.pen - mo.C);
assert.equal(s.save, Math.round((mo.save + mo.jt + mo.li + mo.si) / 100) * 100);
assert.equal(s.inc, Math.round((mo.net + mo.ye + mo.hi + mo.hb + mo.ei + mo.cc + mo.pt + mo.rt + mo.ct + mo.ca + mo.pen) / 100) * 100);
assert.equal(monthOf({ ...n, age: 21, occupation: '학생', family_type: '부모와 함께' }, at(11, 10)).si, 0);

// 문구: 내 몸 화면의 모아 둔 돈 문장, 영어
const T = JSON.parse(rd('data/life-ui.json')).t, en = JSON.parse(rd('i18n/en.json'));
assert.ok(rd('life/life-ui.js').includes('T.bodyStockInt') && /\{v\}.*\{i\}/.test(en[T.bodyStockInt]));
console.log('savings-interest ok', homes.length, Math.round(mean), want, mo.stock, mo.si);
