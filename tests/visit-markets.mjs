// Rules of the market visits (public/visit/market-food-core.js), and the words of both modules have their English.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../public/visit/market-food-core.js';

// pancakes: too soon tears nothing and costs nothing, golden pays best, forgotten ones are burnt
{
  const g = R.griddle(); assert.equal(R.turn(g), null); R.cook(g, 2); assert.equal(R.turn(g), 'raw'); assert.equal(g.next, 0);
  while (!R.griddleDone(g)) { const c = g.cakes[g.next]; if (g.t - c.on > (R.GOLD[0] + R.GOLD[1]) / 2) assert.equal(R.turn(g), 'gold'); else R.cook(g, .05); }
  assert.equal(R.wage(g), R.CAKES * R.WAGE.gold); assert(g.t < 40, 'a round stays short');
  const idle = R.griddle(); for (let i = 0; i < 2000 && !R.griddleDone(idle); i++) R.cook(idle, .05); assert(R.griddleDone(idle)); assert.equal(R.wage(idle), 0);
  for (let a = 0, p = -1; a < 20; a += .1) { const b = R.brown(a); assert(b >= p && b <= 2); p = b; }
  assert(R.GAP > R.GOLD[1] - R.GOLD[0], 'one cake at a time is golden');
}
// brass coins
{
  const b = R.newBox(); assert.equal(R.putIn(b, 'egg'), 'coins'); assert.equal(R.buyCoins(b), 10000); assert.equal(b.coins, 20);
  assert.equal(R.putIn(b, 'tteok'), ''); assert.equal(R.refund(b), 0, 'nothing back before 8,000 won are used');
  assert.equal(R.putIn(b, 'japchae'), ''); assert.equal(R.putIn(b, 'mandu'), ''); assert.equal(b.coins, 4); assert.equal(R.putIn(b, 'chicken'), 'coins'); assert.equal(R.giveBackCoins(b), 2000); assert.equal(b.coins, 0);
  let n = 0; for (let q; (q = R.bite(b)); n++) assert.equal(q.last, n === 5); assert.equal(n, 6); assert.equal(b.used + 4, b.bought);
  const f = R.newBox(); for (let i = 0; i < 9; i++) R.buyCoins(f); for (let i = 0; i < R.SLOTS; i++) assert.equal(R.putIn(f, 'rice'), ''); assert.equal(R.putIn(f, 'rice'), 'full');
}
// opening days: 24 December 2026 is a Thursday, the 21st a Monday, the 20th the third Sunday, the 27th the fourth
{
  const d = n => new Date(Date.UTC(2026, 11, n)); assert.equal(R.coinDesk(d(24), 12), ''); assert.equal(R.coinDesk(d(24), 15.2), 'late'); assert.equal(R.coinDesk(d(24), 9), 'early');
  assert.equal(R.coinDesk(d(26), 15.5), ''); assert.equal(R.coinDesk(d(21), 12), 'day'); assert.equal(R.coinDesk(d(20), 12), 'day'); assert.equal(R.coinDesk(d(27), 12), '');
  assert(R.foodOpen(22.9) && !R.foodOpen(23.1) && R.stallOpen(12) && !R.stallOpen(22));
}
// the English of every line
const en = Object.assign({}, ...[new URL('../public/i18n/en.json', import.meta.url)].filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f))));
const missing = new Set(), names = [...Object.values(R.FOODS).flatMap(f => [f.name, f.unit]), ...R.DISHES.map(d => d.name)];
for (const n of names) if (!en[n]) missing.add(n);
for (const f of ['gwangjang', 'seochon', 'market-table']) {
  const src = fs.readFileSync(new URL(`../public/visit/${f}.js`, import.meta.url), 'utf8'); assert(!/[\u2013\u2014\u00b7]/.test(src), f);
  // every Korean text in the code except comments, the boards of the shops (they stay Korean) and the two words for a guest's sex
  const said = src.replace(/^const SIGNS = [\s\S]*?\]\];$/m, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  if (f !== 'market-table') for (const m of said.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) if (!en[m[1]] && m[1] !== '여자' && m[1] !== '남자') missing.add(m[1]);
}
assert.deepEqual([...missing], [], 'lines without English');
{ // what the roof of the lane hides is left out only under it
  const { roofed } = await import('../public/visit/market-table.js'), lane = [[0, 0], [30, 0], [60, 10]], at = (x, y, z) => Math.round(roofed(lane, [x, y, z], 0));
  assert.deepEqual([at(5, 1.7, 1), at(30, 1.7, 0), at(-2, 1.7, 0), at(5, 9, 0), at(5, 1.7, 6), at(64, 1.7, 11)], [5, 30, -1, -1, -1, -1]);
}
console.log('visit-markets ok');
