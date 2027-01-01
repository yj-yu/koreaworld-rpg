// Taereung Market: the booths stand in order along both kerbs as they were read off road view, hold their own ground, and what can be bought has a counter on the side of the shops.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOOTHS, CREAM, INK, LINE, PARASOLS, PILLARS, STEEL } from '../public/markets/taereung-signs.js';
import { BACK, EDGE, FRONT, SHEETS, SHUT, TRADES, at, counter, fill, plan, signs, taken } from '../public/markets/taereung.js';
import { length, place } from '../public/markets/yongmun-line.js';
import { BAG, MENU } from '../public/markets/mangwon-eat.js';
import { MARKETS } from '../public/markets/list.js';

const list = plan(), L = length(LINE);
assert.equal(list.length, 71);
for (const side of [1, -1]) list.filter(q => q.side === side).sort((a, b) => a.a - b.a).forEach((q, i, A) => { assert.ok(q.w > 1.2 && q.w < 9 && q.a >= 0 && q.b <= L, `${q.name} is ${q.w} m`); assert.ok(!i || q.a >= A[i - 1].b - 1e-6, `${q.name} over ${A[i - 1]?.name}`); });
for (const q of list) for (const [p, , c] of q.words) assert.ok('LCR'.includes(p) && INK[c], q.name);
assert.ok(!/\d{3,4}-\d{4}|\d{4,}/.test(JSON.stringify(list.map(q => q.words))), 'no telephone numbers');
for (const n of ['갈릴떡볶이', '건강호떡', '형제농산', '더덕할매', '장수떡집', '양평야채']) assert.ok(list.some(q => q.name === n), n);
for (const [a, b] of [...STEEL, ...CREAM]) assert.ok(a >= 0 && b > a && b <= L);

// every picture on the counters exists
const goods = Object.assign({}, ...await Promise.all(SHEETS.map(async n => (await import(`../public/markets/sheets/${n}.js`)).default)));
for (const [k, T] of Object.entries(TRADES)) { for (const g of T.goods) assert.ok(goods[g], `${k}: ${g}`); if (T.back) assert.ok(goods[T.back], `${k}: ${T.back}`); if (T.buy) assert.ok(MENU[T.buy] || BAG[T.buy], `${k}: ${T.buy}`); }
for (const q of list) assert.ok(TRADES[q.trade], q.trade); for (const p of PARASOLS) assert.ok(TRADES[p[3]]);

// the back to the street, the goods to the shops, and a buyer before the counter on the pavement
assert.ok(BACK < FRONT && FRONT < EDGE);
for (const q of list) {
  const c = place(LINE, q.s), f = ([x, z]) => (x - c.x) * q.o[0] + (z - c.z) * q.o[1]; assert.ok(Math.abs(f(at(q, 0, BACK)) - BACK) < 1e-6);
  const buyer = counter(q, 0).P.at(0, 1.95); assert.ok(Math.abs(f(buyer) - EDGE - .45) < 1e-6, q.name);
  assert.ok(taken(...at(q, 0, (BACK + FRONT) / 2)) && taken(...at(q, 0, BACK - 1)) && !taken(...at(q, 0, (BACK + FRONT) / 2), 3.5) && !taken(...at(q, 0, 3)) && !taken(...at(q, 0, 12)));
}

// by day and by night it can be built, at night with fewer faces: the shutters are down and the parasols folded away
const build = shut => { const n = { box: 0, face: 0, tray: 0 }, real = a => a.every(v => typeof v !== 'number' || Number.isFinite(v)), M = Object.fromEntries(Object.keys(n).map(k => [k, (...a) => { assert.ok(real(a.flat()), k); n[k]++; }])); fill(M, () => 0, shut, list); return n; };
const day = build(false), night = build(true); assert.ok(day.tray > 200 && night.tray === 0 && night.box < day.box && night.face < day.face, JSON.stringify([day, night]));
assert.ok(SHUT(7.9) && !SHUT(8) && !SHUT(20.9) && SHUT(21));
assert.equal(signs(() => 0, list).length, 2 * list.filter(q => q.words.length).length + 2 * PILLARS.length);

// no arch of the map's own over the ways here: the real market has pillars
assert.ok(!JSON.parse(fs.readFileSync(new URL('../public/data/market-gates-seoul.json', import.meta.url), 'utf8')).m.some(m => m[0] === '태릉시장'));
assert.ok(MARKETS.some(m => m[0] === 'market-taereung'));
console.log(`taereung: ${list.length} booths, ${list.filter(q => TRADES[q.trade].buy).length} counters to buy at, ok`);
