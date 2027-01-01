// 안경원 (city-interact.json shop optic): 시력 검사 무료, 안경 맞추기 12만 원(추정), 평일 10~21시, 일요일 11~19시(추정). 카센타 표기도 정비소
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('밝은눈안경원'), 'optic'); assert.equal(kindOf('으뜸50안경'), 'optic'); assert.equal(kindOf('안경마트 신촌점'), 'optic');
assert.equal(kindOf('제일카센타'), 'car'); assert.equal(kindOf('현대정비공업'), 'car');
delete globalThis.__game;
assert.deepEqual(hoursFor('optic', J, Date.UTC(2026, 11, 15, 3)), [10, 21]);
assert.deepEqual(hoursFor('optic', J, Date.UTC(2026, 11, 20, 3)), [11, 19]);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const [n] of J.menu.optic) assert.ok(en[n], n);
console.log('optician OK');
