// 주택 재산세 (kr-paycheck propTax): 자가만 7월, 9월에 절반씩, 서울 건당 약 49.7만 원 x 지역 집값 비 x 집마다 0.5~1.5배
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { propTax, PROP_TAX } from '../public/lib/kr-paycheck.js';
assert.deepEqual(PROP_TAX.months, [7, 9]);
assert.equal(propTax('자가', 1, 'a', 8), 0, '8월 없음');
assert.equal(propTax('월세', 1, 'a', 7), 0, '세입자 없음');
assert.equal(propTax('전세', 1, 'a', 9), 0);
const v = [...Array(300)].map((_, i) => -propTax('자가', 1, 's' + i, 7));
assert.ok(v.every(x => x >= 248000 && x <= 746000), 'range');
const avg = v.reduce((a, b) => a + b) / v.length;
assert.ok(Math.abs(avg - 497000) < 40000, 'avg ' + avg);
assert.equal(propTax('자가', 1, 'x', 7), propTax('자가', 1, 'x', 9), '7월 9월 같음');
assert.ok(-propTax('자가', .68, 'x', 7) < -propTax('자가', 1, 'x', 7), '대구가 서울보다 적음');
const { monthOf, settleWallet } = await import('../public/god/body.js');
const n = { uuid: 'h1', age: 50, occupation: '회사원', housing_type: '자가', district: '대구 수성구' };
const jul = monthOf(n, Date.UTC(2026, 6, 10, 3));
assert.ok(jul.pt < 0, 'pt ' + jul.pt);
assert.equal(monthOf(n, Date.UTC(2026, 7, 10, 3)).pt, 0);
assert.equal(monthOf({ ...n, housing_type: '월세' }, Date.UTC(2026, 6, 10, 3)).pt, 0);
const s = settleWallet(n, 1e6, 48, Date.UTC(2026, 6, 25, 3)); // 2026-07-24(금) 월급날
assert.ok(s.pay === 1 && s.ye === jul.pt + jul.hb + jul.ei + jul.hi, JSON.stringify(s));
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8');
assert.ok(ph.includes("['pt', 'payPt']") && ph.includes('(mo.pt || 0)') && ui.includes('T.bodyPt'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.ok(en[JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t.payPt]);
assert.ok(en[JSON.parse(fs.readFileSync(new URL('../public/data/life-ui.json', import.meta.url), 'utf8')).t.bodyPt]);
console.log('property-tax ok', Math.round(avg), jul.pt);
