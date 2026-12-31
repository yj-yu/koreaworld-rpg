// Yeongcheon Market: numbers of the plan. The shops with their own signs, the aisle stays free, hours and prices, the seven turns.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Y from '../public/markets/yeongcheon-plan.js';
import { cut } from '../public/markets/kit/row.js';
import { OLD, SHOPS as LIST, box, fascia } from '../public/markets/yeongcheon-signs.js';
import { GOODS, SHEETS } from '../public/markets/yeongcheon-shops.js';

// a place on the line and back again
for (const [s, off] of [[3, 0], [60, 2.4], [131, -3.2], [172.6, 3.2], [240, -1]]) { const p = Y.at(s, off), w = Y.where(p.x, p.z); assert.ok(Math.abs(w.s - s) < .5 && Math.abs(w.off - off) < .15, `${s}, ${off}: ${w.s}, ${w.off}`); }
assert.ok(Y.LONG > 230 && Y.LONG < 260);

// shops: one after the other as their signs hang, none over another, none in a side lane or over the doughnut shop or the snack bar, 3.6 m to walk between the counters
const shops = cut({ ...Y.ROW, fronts: LIST.map(q => [q.side, q.from, q.to, 'lit', q, q.sells, {}]) }), LANES = [[43.6, 47.4, 1], [63, 65, 1], [88.5, 93.5, 1], [139, 149.4, 1], [180, 183, 1], [196.2, 204, 1], [213, 216.8, 1], [49, 54, -1], [103.5, 107, -1], [121.5, 125, -1]];
assert.equal(shops.length, LIST.length); assert.ok(shops.length > 85, `${shops.length} shops`);
for (const q of shops) { assert.ok((q.front - q.out) * 2 > 3.6, `counter of ${q.sign.name} at ${q.front - q.out}`); for (const [a, b, side] of [...LANES, ...Object.values(Y.SHOPS)]) assert.ok(q.sign.side !== side || q.sign.to <= a + .2 || q.sign.from >= b - .2, `${q.sign.name} stands in ${a} to ${b}`); }
for (const side of [1, -1]) { const L = LIST.filter(q => q.side === side); L.slice(1).forEach((q, i) => assert.ok(q.from >= L[i].to - 1e-6, `${q.name} over ${L[i].name}`)); }

// signs: the shop's own name on the board and on the box, letters inside the board, over head height, and no telephone number that somebody could have
const goods = Object.assign({}, ...await Promise.all(SHEETS.map(async n => (await import(`../public/markets/sheets/${n}.js`)).default))), texts = b => b.parts.filter(p => p[0] === 'print').map(p => p[1]); let named = 0;
for (const q of LIST) {
  assert.ok(GOODS[q.sells], `${q.name} sells ${q.sells}`); for (const g of [...GOODS[q.sells].goods, GOODS[q.sells].back, q.dish]) assert.ok(!g || g === 'gangjeong' || goods[g], `no picture of ${g}`);
  if (!q.name) { assert.equal(q.sells, 'shut'); continue; } named++; const w = q.to - q.from, F = fascia(q, w, .78), B = box(q); assert.ok(texts(F).some(t => t.replaceAll(' ', '').includes(q.name.join(''))) && q.name.every(t => texts(B).includes(t)), q.name.join(''));
  for (const [b, W, H] of [[F, w, .78], [B, B.w, B.h]]) for (const p of b.parts) if (p[0] === 'print') { assert.ok(Math.abs(p[2]) + p[4] / 2 < W / 2 + .01 && Math.abs(p[3]) + p[5] / 2 < H / 2 + .01, `${p[1]} runs over the board of ${q.name.join('')}`); if (/\d-\d/.test(p[1])) assert.match(p[1], /^000-\d{4}$/); }
}
for (const b of Object.values(OLD).flat()) for (const t of texts(b)) if (/\d-\d/.test(t)) assert.match(t, /^000-/);
assert.ok(named > 80); for (const n of ['한방족발', '청춘식빵', '고기백화점', '밀알축산', '부흥수산', '여수건어물']) assert.ok(LIST.some(q => q.name?.join('') === n), n);

// hours and prices
assert.ok(!Y.marketOpen(7.9) && Y.marketOpen(8) && !Y.marketOpen(21)); assert.ok(Y.twistOpen(7, 1) && !Y.twistOpen(15.5, 1) && !Y.twistOpen(11, 0));
assert.deepEqual(Object.values(Y.SELL).map(q => [q.n, q.won]), [[3, 1000], [5, 1000], [2, 1000]]);
assert.deepEqual([7, 6.8, 6.2, 5, 9].map(Y.grade), ['best', 'best', 'good', 'loose', 'tight']);

// what a buyer reads has English
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const k of ['꽈배기 꼬아 보기', '분식 매대에 앉기', '{name} {n}개 사기 ({w}원)']) assert.ok(en[k], k);
// ground that the map's own clutter leaves to the market: the lane and both shops, but no upper floor and no other street
const mid = Y.at(120, 0), t = Y.at(6.7, -3.4), far = Y.at(120, 12);
assert.ok(Y.taken(mid.x, mid.z) && Y.taken(t.x, t.z) && !Y.taken(t.x, t.z, 6) && !Y.taken(far.x, far.z));
{
  const THREE = await import('three'), { play } = await import('../public/markets/yeongcheon-play.js'), { makeKit, xz } = await import('../public/visit/kit.js');
  const [x, z] = xz(37.5711739, 126.9605988), st = { pos: { x, z }, mode: 'walk' }, prev = globalThis.__game;
  let h = 15;
  globalThis.__game = { st, clockH: () => h, heightAt: () => 0, surfaceAt: () => 0 };
  const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id: 'market-yeongcheon' } }); kit.kst = () => new Date('2027-07-03');
  const shop = play(kit, {}, () => 0), out = [];
  try {
    shop.near(x, z, out, true, true); const [twist] = out;
    h = 15.5; twist.run(); assert(!st.seat);
    h = 15; st.pos.x += 9; twist.run(); assert(!st.seat);
    st.pos.x = x; twist.run(); assert(st.seat);
  } finally { shop.dispose(); globalThis.__game = prev; }
}
console.log(`yeongcheon: ${shops.length} shops, ${named} with their own name, ok`);
