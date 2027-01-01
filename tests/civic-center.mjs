// 행정복지센터(주민센터) 민원 창구 (city-interact.json shop civic): 평일 9~18시, 토, 일, 공휴일 휴무.
// 수수료: 주민등록표 등본 창구 400원(주민등록법 시행규칙, 무인발급기 200원), 가족관계증명서 창구 1,000원(무인 500원, 인천시 안내)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('중앙동행정복지센터'), 'civic'); assert.equal(kindOf('서창동주민센터'), 'civic'); assert.equal(kindOf('가평읍사무소'), 'civic');
delete globalThis.__game;
const day = d => Date.UTC(2026, 11, d, 3); // 2026-12-14 월, 12-19 토, 12-20 일, 12-25 성탄절(금)
assert.deepEqual(hoursFor('civic', J, day(14)), [9, 18]);
assert.equal(hoursFor('civic', J, day(19)), null); assert.equal(hoursFor('civic', J, day(20)), null); assert.equal(hoursFor('civic', J, day(25)), null);
assert.deepEqual(J.menu.civic.map(([n, p]) => p), [400, 1000, 200, 500], "창구와 무인발급기");
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const [n] of J.menu.civic) assert.ok(en[n], n);
assert.ok(en[J.shop.find(s => s[0] === 'civic')[3]]);
console.log('civic-center OK');
