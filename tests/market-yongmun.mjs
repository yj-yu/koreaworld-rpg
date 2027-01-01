// Yongmun Market: its two streets run where the map has them, the shops with their real signs stand side by side, the way stays free, and what can be bought has a counter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COVERED, OPEN, length, place } from '../public/markets/yongmun-line.js';
import { OPEN_SHOPS, ROOFED_SHOPS } from '../public/markets/yongmun-signs.js';
import { GOODS, SHEETS } from '../public/markets/yongmun-shops.js';
import { SHUT, counter, lanes, sold, taken } from '../public/markets/yongmun.js';
import { BAG, MENU } from '../public/markets/mangwon-eat.js';
import { cut } from '../public/markets/kit/row.js';
import { LANES } from '../public/props-ext/market-lanes.js';
import { MARKETS } from '../public/markets/list.js';

// the lines: metres along them and to the side, and the roof of the shared lanes over the covered one
assert.ok(length(OPEN) > 160 && length(OPEN) < 200, 'open street'); assert.ok(length(COVERED) > 120 && length(COVERED) < 145, 'covered street');
for (const L of [OPEN, COVERED]) { const a = place(L, 40), b = place(L, 40, 3); assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 3) < 1e-6); assert.ok(taken(a.x, a.z), 'the market holds its own ground'); }
assert.deepEqual(LANES.find(l => l.id === 'yongmun').line.map(p => [...p]), COVERED.map(p => [...p]));
assert.ok(!taken(place(OPEN, 40, 14).x, place(OPEN, 40, 14).z));

// shops in order along each side, none over the next, a name or shut, and no telephone number that somebody could have
for (const L of [OPEN_SHOPS, ROOFED_SHOPS]) for (const side of [-1, 1]) L.filter(q => q[0] === side).sort((a, b) => a[1] - b[1]).forEach((q, i, A) => { assert.ok(q[2] - q[1] > 2.1, `${q[4].name} is ${q[2] - q[1]} m`); assert.ok(!i || q[1] >= A[i - 1][2] - 1e-6, `${q[4].name} over ${A[i - 1]?.[4].name}`); });
const all = [...OPEN_SHOPS, ...ROOFED_SHOPS]; assert.equal(all.length, 107);
for (const q of all) { assert.ok(q[3] === 'shut' || GOODS[q[3]], q[3]); for (const m of JSON.stringify(q[4]).matchAll(/\d[\d-]*-\d{3,4}/g)) assert.match(m[0], /^(02-)?000-/); }
for (const n of ['바다한스푼 수산마켓', '충무수산', '쌍방울상회', '만나분식', '부산어묵', '용문화원', '장수흑염소건강원', '용문닭집']) assert.ok(all.some(q => q[4].name === n), n);
const goods = Object.assign({}, ...await Promise.all(SHEETS.map(async n => (await import(`../public/markets/sheets/${n}.js`)).default)));
for (const k of new Set(all.map(q => q[3]))) if (k !== 'shut') assert.ok(GOODS[k].goods?.every(g => goods[g] || g === 'gangjeong') ?? true, `${k}: a picture is missing`);

// the rows as the game builds them: goods never narrow the way under 2.6 m, at night every shutter is down
for (const l of lanes(false)) { const S = cut(l); assert.ok(S.length > 40, l.id); for (const s of S) assert.ok(s.front - s.out >= l.aisle - 1e-6 && l.aisle * 2 > 2.6, `${l.id}: ${s.sign.name}`); }
assert.ok(lanes(true).every(l => l.fronts.every(f => f.at(-1).shut || f[5] === 'shut'))); assert.ok(SHUT(7.9) && !SHUT(8) && !SHUT(20.9) && SHUT(21));

// buying: a counter for snacks and for each kind of groceries, and the buyer stands in the way, before the goods
const open = lanes(false).flatMap(l => cut(l)).map(s => ({ ...s, trade: s.sells })).filter(s => s.sign.name && sold(s)), kinds = new Set(open.map(sold)); assert.ok(open.length > 25, `${open.length} counters`);
for (const k of ['bunsik', 'jeon', 'greens', 'fish', 'meat', 'banchan']) assert.ok(kinds.has(k), k); for (const k of kinds) assert.ok(MENU[k] || BAG[k], k);
for (const s of open) { const { q, P } = counter({ ...s, y: 0, id: 'x' }), [x, z] = P.at(0, 1.95), d = (x - s.x) * s.fx + (z - s.z) * s.fz; assert.ok(Math.abs(d - s.out - .45) < 1e-6 && d < s.front, q.name); }

const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const k of ['용문시장 떡볶이와 장보기', '떡볶이 한 접시']) assert.ok(en[k], k);
assert.ok(MARKETS.some(m => m[0] === 'market-yongmun'));
console.log(`yongmun: ${all.length} shops, ${open.length} counters to buy at, ok`);
