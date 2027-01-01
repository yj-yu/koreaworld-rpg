// Convenience store outdoor tables (public/props-ext/conv-tables.js): which shops count as convenience stores
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isConv, CANOPY, depth, share } from '../public/props-ext/conv-tables.js';

for (const n of ['CU', 'GS25', 'GS25마포한림', '세븐일레븐', '이마트24 망원점', '미니스톱', '행복편의점']) assert.ok(isConv(n), n);
for (const n of ['세븐스타코인노래연습장', '엄마손마트', '망원동약국', 'CUBE 카페', '', null]) assert.ok(!isConv(n), String(n));
assert.equal(CANOPY.length, 4);
assert.ok(share(true) < share(false), 'fewer sets outside in winter');
assert.equal(depth(Infinity), 1.9); assert.equal(depth(2), null, 'no room beside the guide strip');
for (const s of [2.2, 2.6, 3]) assert.ok(depth(s) + .87 < s - .15 && depth(s) - .87 > 0, 'chairs between wall and guide strip');
const src = fs.readFileSync(new URL('../public/props-ext/conv-tables.js', import.meta.url), 'utf8');
assert.ok(/estimate/.test(src) && /no chain print/.test(src), 'estimate and plain parasol noted');
assert.ok(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8').includes('cvt?.dispose()'));
console.log('conv-tables: PASS');
