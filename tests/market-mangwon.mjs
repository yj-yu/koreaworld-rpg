// Mangwon and World Cup markets (public/markets/mangwon*.js): the shops keep off the side streets and off each other, the way through stays wide enough,
// every shop can be furnished from the sheets, everything on sale has a price, and nothing hangs in the way of heads.
import assert from 'node:assert/strict';
import { MOUTHS, SHOPS, frame, isOpen, shops } from '../public/markets/mangwon-plan.js';
import { buildRoof, mesher } from '../public/markets/mangwon-roof.js';
import { SHEETS, boardsOf, corner, dress, place, stand } from '../public/markets/mangwon-shops.js';
import { BAG, MENU, dishOf } from '../public/markets/mangwon-eat.js';
import { maker } from '../public/markets/kit/build.js';
import { loadTable } from '../public/markets/kit/sheets.js';
const all = shops(), en = JSON.parse((await import('node:fs')).readFileSync('public/i18n/en.json', 'utf8'));
await Promise.all(SHEETS.map(loadTable));
assert.equal(new Set(all.map(q => q.id)).size, all.length); assert.ok(all.length > 120); const named = all.filter(q => q.name), real = q => all.find(a => a.name === q);
assert.ok(named.length > 95 && new Set(named.map(q => q.name)).size === named.length, 'real shops, each once'); assert.ok(Object.values(SHOPS).flat().length > 180);
// where the road view shows them: north, the fish shop to the east of the first crossing and the shoe shop to the west, south, fruit to the east and dried fish to the west
for (const [n, side, from, to] of [['섬수산', -1, 88, 97], ['모든발', 1, 88, 97], ['진영농산물직판장', -1, 104, 112], ['성미건어물', 1, 106, 114], ['망원틈새전', -1, 166, 174], ['혜성유통', 1, 164, 174], ['대박수산', -1, 181, 188], ['망원팝업스토어', 1, 182, 190], ['바다를사랑하는형제들', 1, 240, 248], ['풍년기름', -1, 240, 248]]) { const q = real(n); assert.ok(q && q.lane === 'mangwon' && q.side === side && q.s > from && q.s < to, n + ' stands at its corner'); }
for (const id in MOUTHS) {
  const F = frame(id);
  for (const side of [1, -1]) {
    const row = all.filter(q => q.lane === id && q.side === side).sort((a, b) => a.s - b.s);
    row.forEach((q, i) => {
      const a = q.s - q.w / 2, b = q.s + q.w / 2; assert.ok(a > -1 && b < F.length + 1, q.id + ' beyond the end of the street');
      for (const [m, n] of MOUTHS[id][side === 1 ? 0 : 1]) assert.ok(b < m + .35 || a > n - .35, `${q.id} stands in a side street`);
      if (i) assert.ok(a > row[i - 1].s + row[i - 1].w / 2 - .12, `${q.id} overlaps its neighbour`);
      assert.ok(q.back - 1.5 > 1.5, `${q.id} leaves less than three metres to walk`);
    });
  }
}
let near = 0;
for (const q of all) {
  assert.ok(MENU[dishOf(q)] || BAG[q.trade] || q.trade === 'front', q.trade + ' sells nothing');
  const P = place(q, () => 0), who = stand(q, P), F = frame(q.lane);
  for (const far of [false, true]) for (const open of [true, false]) { const m = maker({ x: 0, y: 0, z: 0 }, SHEETS); dress(m, q, P, { far, open }); assert.ok(m.triangles > 0 && m.triangles < (far ? 1900 : 6500), `${q.id} ${q.trade}: ${m.triangles} triangles`); if (!far && open) near += m.triangles; }
  const c = F.at(q.s, 0), d = Math.hypot(who.x - c.x, who.z - c.z), e = Math.hypot(who.cx - c.x, who.cz - c.z); assert.ok(d < q.back && d > e, `${q.id}: the merchant stands behind the counter, the customer before it`);
}
assert.ok([10, 12, 15, 18].every(h => all.filter(q => isOpen(q, h, 3)).length > all.length * .8), 'open by day'); assert.ok(all.every(q => !isOpen(q, 3, 3)), 'shut at night');
assert.ok(all.filter(q => isOpen(q, 14, 1)).length < all.filter(q => isOpen(q, 14, 3)).length, 'some rest on Mondays');
const B = boardsOf(all.map(q => ({ q, P: null }))); assert.ok(B.length > all.length + 60 && B.every(b => b.parts.length && b.y - b.h / 2 > 1.98), 'signs hang over heads');
for (const b of B) for (const p of b.parts) { const f = p[0], box = f === 'print' || f === 'raise'; const [u, v, w, h] = box ? p.slice(2, 6) : f === 'disc' ? [p[1], p[2], p[3] * 2, p[3] * 2] : p.slice(1, 5); assert.ok([u, v, w, h].every(Number.isFinite) && w > 0 && h > 0, 'numbers in ' + JSON.stringify(p)); if (box) { assert.ok(Math.abs(u) + w / 2 < b.w / 2 + .06, `${p[1]} runs over its board`); if (/\d{4}/.test(p[1])) assert.match(p[1], /^(000-|010-0000-)\d{4}$/, 'no real telephone number'); } }
for (const q of all.filter(q => q.corner)) { const C = corner(q, place(q, () => 0)), m = maker({ x: 0, y: 0, z: 0 }, SHEETS); dress(m, C.q, C.P, {}); assert.ok(m.triangles > 0); }
for (const id in MOUTHS) {
  const M = mesher([0, 0, 0]), R = buildRoof(M, id, () => 0), F = frame(id); assert.ok(M.triangles < 30000, `${id}: ${M.triangles}`);
  assert.ok(R.signs.length > 8 && R.signs.every(s => s.y > 2.7), 'signs of the market hang over heads');
  for (const [x, z] of R.posts) { let d = 1e9; for (let s = 0; s <= F.length; s += .5) { const c = F.at(s); d = Math.min(d, Math.hypot(c.x - x, c.z - z)); } assert.ok(d > 1.6, `${id}: a post ${d.toFixed(2)} m from the middle`); }
  for (const s of R.signs) if (s.text && /[가-힣]/.test(s.text)) assert.ok(en[s.text] || en[s.text.replace(/\s+/g, ' ')] || ['망원', '시장', '망원동', '월드컵', '월드컵시장'].includes(s.text), s.text + ' has no English');
}
for (const [n, , , , t] of Object.values(MENU)) assert.ok(en[n] && en[t], n + ' / ' + t); for (const [n, w] of Object.values(BAG)) assert.ok(en[n] && w >= 1000, n);
{
  const THREE = await import('three'), { table } = await import('../public/markets/mangwon-eat.js'), { makeKit, xz } = await import('../public/visit/kit.js');
  const [x, z] = xz(37.5568909, 126.9059235), st = { pos: { x, z }, mode: 'walk' }, paid = [], prev = globalThis.__game;
  let h = 13;
  globalThis.__game = { st, clockH: () => h, heightAt: () => 0, surfaceAt: () => 0, ensureQuests: async () => ({ stats: () => ({ won: 20000 }), addWon: n => paid.push(n) }) };
  const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id: 'market-mangwon' } }), shop = table(kit, all.map(q => ({ q, P: place(q, () => 0) })), () => null);
  kit.kst = () => new Date('2027-07-03');
  try {
    const out = []; shop.near(x, z, out, q => isOpen(q, h, 6)); const [offer] = out; assert.equal(offer.s, 'mangwon/w9');
    const away = offer.run(); st.pos.x += 9; await away; st.pos.x = x;
    const late = offer.run(); h = 21; await late; h = 13;
    assert.deepEqual(paid, []); assert(!st.seat);
    await offer.run(); assert.deepEqual(paid, [-5000]); assert(st.seat);
  } finally { shop.dispose(); globalThis.__game = prev; }
}
console.log(`ok Mangwon and World Cup markets: ${all.length} shops, ${Math.round(near / all.length)} triangles each from near`);
