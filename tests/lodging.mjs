// 숙박(모텔, 호텔, 게스트하우스 등, shop stay): 하룻밤 7만 원(모텔 기준 어림, 추정), 24시간, 깃든 몸이 청소년이면 묵지 못함
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { checkShopAge } from './helpers/shop-age-panel.mjs';
import { hoursFor } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
for (const n of ['신촌모텔', '그랜드호텔', '홍대게스트하우스', '바다펜션', '대전여인숙']) assert.equal(kindOf(n), 'stay', n);
delete globalThis.__game;
assert.equal(hoursFor('stay', J, Date.UTC(2026, 11, 15, 3)), undefined, '24시간');
assert.deepEqual(J.menu.stay, [['하룻밤 묵기', 70000, 'heal']]);
await checkShopAge(J, 'stay', '신촌모텔', J.t.minorStay);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
assert.ok(en[J.t.minorStay] && en['하룻밤 묵기']);
console.log('lodging OK');
