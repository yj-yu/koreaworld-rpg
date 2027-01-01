// 주민세 개인분 (kr-paycheck resTax): 8월 월급날에 세대주만, 서울 6,000원(서울시 2025), 다른 곳 12,500원(추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resTax, RES_TAX } from '../public/lib/kr-paycheck.js';
assert.equal(RES_TAX.m, 8);
assert.equal(resTax('seoul', 8), -6000); assert.equal(resTax('gangnam', 8), -6000);
assert.equal(resTax('busan', 8), -12500);
assert.equal(resTax('seoul', 7), 0, '8월만'); assert.equal(resTax('seoul', 8, false), 0, '세대주만');
const { monthOf, settleWallet } = await import('../public/god/body.js');
const aug = Date.UTC(2026, 7, 10, 3);
const solo = { uuid: 'r1', age: 34, occupation: '회사원', household_type: '1인 가구', district: '부산 해운대구' };
assert.equal(monthOf(solo, aug).rt, -12500, '1인 가구는 세대주');
assert.equal(monthOf({ ...solo, district: '서울 마포구' }, aug).rt, -6000);
assert.equal(monthOf(solo, Date.UTC(2026, 8, 10, 3)).rt, 0);
const m = monthOf(solo, aug), s = settleWallet(solo, 1e6, 48, Date.UTC(2026, 7, 26, 3)); // 2026-08-25(화) 월급날
assert.ok(s.pay === 1 && s.ye === m.rt + m.hb + m.ei + m.pt, JSON.stringify(s));
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../public/life/life-ui.js', import.meta.url), 'utf8');
assert.ok(ph.includes("['rt', 'payRt']") && ph.includes('(mo.rt || 0)') && ui.includes('T.bodyRt'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.ok(en[JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t.payRt]);
assert.ok(en[JSON.parse(fs.readFileSync(new URL('../public/data/life-ui.json', import.meta.url), 'utf8')).t.bodyRt]);
console.log('resident-tax ok');
