// Inheon Market: the lane runs between its houses, the shops stand side by side with a number each, the cloth above leaves the middle open, the way stays free, and what can be bought has a counter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CROSS, LINE, along, length, place } from '../public/markets/inheon-line.js';
import { SHOPS } from '../public/markets/inheon-signs.js';
import { GOODS, H, SHEETS, reach, stall } from '../public/markets/inheon-shops.js';
import { BOARD, POLES } from '../public/markets/inheon-street.js';
import { SHUT, lanes, taken } from '../public/markets/inheon.js';
import { counter, sold } from '../public/markets/yongmun.js';
import { BAG, MENU } from '../public/markets/mangwon-eat.js';
import { cut } from '../public/markets/kit/row.js';
import { LANES } from '../public/props-ext/market-lanes.js';
import { MARKETS } from '../public/markets/list.js';

assert.ok(length(LINE) > 150 && length(LINE) < 160); assert.ok(Math.abs(along(LINE[3][1]) - length(LINE.slice(0, 4))) < 1e-6);
assert.deepEqual(LANES.find(l => l.id === 'inheon').line, LINE);
{ const a = place(LINE, 40), b = place(LINE, 40, 14), c = place(LINE, along((CROSS[0] + CROSS[1]) / 2)); assert.ok(taken(a.x, a.z), 'the market holds its own ground'); assert.ok(!taken(b.x, b.z)); assert.ok(!taken(c.x, c.z), 'the street across stays'); }

// shops in order along each side, none over the next or on the street across, and no telephone number that somebody could have
for (const side of [-1, 1]) SHOPS.filter(q => q[0] === side).forEach((q, i, A) => { const n = `${side} ${q[1]} ${q[5].name}`; assert.ok(q[2] - q[1] > 2.1, n); assert.ok(!i || q[1] >= A[i - 1][2] - 1e-6, n); assert.ok(q[2] <= CROSS[0] || q[1] >= CROSS[1], n); });
for (const q of SHOPS) { assert.ok(q[4] === 'shut' || GOODS[q[4]], q[4]); for (const m of JSON.stringify(q).matchAll(/\d[\d-]*-\d{3,4}/g)) assert.match(m[0], /^(02-)?000-/); }
const goods = Object.assign({}, ...await Promise.all(SHEETS.map(async n => (await import(`../public/markets/sheets/${n}.js`)).default)));
for (const k of new Set(SHOPS.map(q => q[4]))) if (k !== 'shut') assert.ok(GOODS[k].goods?.every(g => goods[g] || g === 'gangjeong') ?? true, `${k}: a picture is missing`);

// the row as the game builds it: numbers as on the plates of July 2026, a way of 2.6 m and more, sky between the two rows of cloth, heads below it
const [L] = lanes(false), S = cut(L); assert.equal(S.length, SHOPS.length); assert.equal(stall(S.find(s => s.sign.name === '제일수산')), '가-12');
assert.equal(new Set(S.map(stall)).size, S.length, 'two shops share a number'); assert.ok(H.to - H.hang > 2.2);
for (const s of S) { assert.ok(s.front - s.out >= L.aisle - 1e-6 && L.aisle * 2 > 2.6, `${s.sign.name}: ${s.front - s.out}`); assert.ok(reach(s) < s.front - .3, s.sign.name); }
assert.ok(lanes(true)[0].fronts.every(f => f.at(-1).shut || f[5] === 'shut')); assert.ok(SHUT(7.9) && !SHUT(8) && !SHUT(20.9) && SHUT(21));
// poles and the board leave the middle free, and nothing but the ground is asked for
for (const [, off] of POLES) assert.ok(Math.abs(off) > 2.6); assert.ok(Math.abs(BOARD.off) - BOARD.w / 2 > 1.5);

const open = S.map(s => ({ ...s, trade: s.sells })).filter(s => s.sign.name && sold(s)), kinds = new Set(open.map(sold)); assert.ok(open.length > 15, `${open.length} counters`);
for (const k of ['bunsik', 'greens', 'fish', 'meat', 'banchan']) assert.ok(kinds.has(k), k); for (const k of kinds) assert.ok(MENU[k] || BAG[k], k);
for (const s of open) { const { q, P } = counter({ ...s, y: 0, id: 'x' }), [x, z] = P.at(0, 1.95), d = (x - s.x) * s.fx + (z - s.z) * s.fz; assert.ok(Math.abs(d - s.out - .45) < 1e-6 && d < s.front, q.name); }
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); assert.ok(en['인헌시장 떡볶이와 장보기']);
assert.ok(MARKETS.some(m => m[0] === 'market-inheon'));
console.log(`inheon: ${SHOPS.length} shops, ${open.length} counters to buy at, ok`);
