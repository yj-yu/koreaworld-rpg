// 동물병원은 사람 병원(hosp)과 따로: 건강검진, 예방접종 메뉴가 뜨지 않고 반려동물 물건만, 평일 9~20시, 토 9~18시, 일, 공휴일 휴무(추정)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('행복동물병원'), 'vet'); assert.equal(kindOf('24시 동물의료센터'), 'vet');
assert.equal(kindOf('서울대학교병원'), 'hosp'); assert.equal(kindOf('연세내과의원'), 'hosp');
assert.ok(!J.menu.vet.some(([n]) => /검진|예방접종|진료/.test(n)));
delete globalThis.__game;
const day = d => Date.UTC(2026, 11, d, 3);
assert.deepEqual(hoursFor('vet', J, day(15)), [9, 20]); assert.deepEqual(hoursFor('vet', J, day(19)), [9, 18]); assert.equal(hoursFor('vet', J, day(20)), null);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const [n] of J.menu.vet) assert.ok(en[n], n);
console.log('vet-clinic OK');
