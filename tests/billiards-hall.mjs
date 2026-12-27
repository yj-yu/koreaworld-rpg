// 당구장 (city-interact.json shop pool): 12~2시, 한 시간 12,000원(창업 안내의 시간당 매출 가정, 추정)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('신촌당구장'), 'pool'); assert.equal(kindOf('큐당구클럽'), 'pool'); assert.equal(kindOf('신촌PC방'), 'pc');
delete globalThis.__game;
assert.deepEqual(hoursFor('pool', J, Date.UTC(2026, 11, 15, 3)), [12, 26]);
assert.deepEqual(J.menu.pool, [['당구 한 시간', 12000, 'pool']]); // 'pool' opens the table (interact/pool-game.js, tests/pool.mjs)
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
assert.ok(en['당구 한 시간'] && en['당구 치기']);
console.log('billiards-hall OK');
