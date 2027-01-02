// Dongwon market at Myeonmok station (public/markets/dongwon*.js) and the square before the station (public/sites/myeonmok-square.js): shops keep off the side streets and
// off each other, the way through stays wide enough, every shop can be furnished, signs hang over heads, the gates leave the way free and nothing is left behind on leaving.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DOMES, END, IDS, MOUTHS, shops } from '../public/markets/dongwon-plan.js';
import { buildRoof } from '../public/markets/dongwon-roof.js';
import { discs } from '../public/markets/dongwon.js';
import { frame, isOpen } from '../public/markets/mangwon-plan.js';
import { mesher } from '../public/markets/mangwon-roof.js';
import { SHEETS, boardsOf, dress, place, stand } from '../public/markets/mangwon-shops.js';
import { BAG, MENU, dishOf } from '../public/markets/mangwon-eat.js';
import { maker } from '../public/markets/kit/build.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { PARTS, TREES, build, create } from '../public/sites/myeonmok-square.js';
const all = shops(), named = all.filter(q => q.name); await Promise.all(SHEETS.map(loadTable));
assert.equal(new Set(all.map(q => q.id)).size, all.length); assert.ok(all.length > 120 && named.length > 85); assert.equal(new Set(named.map(q => q.name)).size, named.length, 'real shops, each once');
// where the pictures show them: the pharmacy at the west mouth, the corner at the branch, the paper shop and the tailor of cosmetics in the east, the raw fish shop at the main gate
for (const [n, lane, side, from, to] of [['뉴월드약국', 'dongwon', -1, 0, 12], ['에녹농수산물', 'dongwon', 1, 108, 118], ['돈까스짱', 'dongwon', -1, 90, 102], ['고은지업사', 'dongwon', 1, 225, 243], ['거제회직판장', 'dongwon-s', 1, 44, 56]]) { const q = all.find(a => a.name === n); assert.ok(q && q.lane === lane && q.side === side && q.s > from && q.s < to, n + ' stands in its place'); }
for (const id of IDS) for (const side of [1, -1]) {
  const row = all.filter(q => q.lane === id && q.side === side).sort((a, b) => a.s - b.s), L = END[id];
  row.forEach((q, i) => {
    const a = q.s - q.w / 2, b = q.s + q.w / 2; assert.ok(a > -1 && b < L + 1, q.id + ' beyond the end of the lane');
    for (const [m, n] of MOUTHS[id][side === 1 ? 0 : 1]) assert.ok(b < m + .35 || a > n - .35, `${q.id} stands in a side street`);
    if (i) assert.ok(a > row[i - 1].s + row[i - 1].w / 2 - .12, `${q.id} overlaps its neighbour`);
    assert.ok(q.back - 1.5 > 1.5, `${q.id} leaves less than three metres to walk`);
  });
}
let near = 0;
for (const q of all) {
  assert.ok(MENU[dishOf(q)] || BAG[q.trade] || q.trade === 'front', q.trade + ' sells nothing');
  const P = place(q, () => 0), who = stand(q, P), c = frame(q.lane).at(q.s, 0);
  for (const far of [false, true]) for (const open of [true, false]) { const m = maker({ x: 0, y: 0, z: 0 }, SHEETS); dress(m, q, P, { far, open }); assert.ok(m.triangles > 0 && m.triangles < (far ? 2300 : 7000), `${q.id} ${q.trade}: ${m.triangles} triangles`); if (!far && open) near += m.triangles; }
  const d = Math.hypot(who.x - c.x, who.z - c.z), e = Math.hypot(who.cx - c.x, who.cz - c.z); assert.ok(d < q.back && d > e, `${q.id}: the merchant stands behind the counter, the customer before it`);
}
assert.ok([10, 12, 15, 18].every(h => all.filter(q => isOpen(q, h, 3)).length > all.length * .8), 'open by day'); assert.ok(all.every(q => !isOpen(q, 3, 3)), 'shut at night');
const list = all.map(q => ({ q, P: place(q, () => 0) })), B = boardsOf(list), D = discs(list);
assert.ok(B.length === all.length && B.every(b => b.parts.length && b.y - b.h / 2 > 1.98)); assert.ok(D.length === named.length && D.every(d => d.y - d.h / 2 > 2.3), 'round signs hang over heads');
for (const b of B) for (const p of b.parts) { const box = p[0] === 'print' || p[0] === 'raise'; if (!box) continue; const [u, v, w, h] = p.slice(2, 6); assert.ok([u, v, w, h].every(Number.isFinite) && Math.abs(u) + w / 2 < b.w / 2 + .06, `${p[1]} runs over its board`); if (/\d{4}/.test(p[1])) assert.match(p[1], /^(000-|010-0000-)\d{4}$/, 'no real telephone number'); }
for (const id of IDS) {
  const M = mesher([0, 0, 0]), R = buildRoof(M, id, () => 0), F = frame(id); assert.ok(M.triangles < 46000, `${id}: ${M.triangles}`); assert.ok(R.signs.every(s => s.y > 2.7 && [s.x, s.z, s.yaw].every(Number.isFinite)), 'signs of the market hang over heads');
  for (const [x, z] of R.posts) { let d = 1e9; for (let s = -2; s <= F.length + 2; s += .5) { const c = F.at(Math.max(0, Math.min(F.length, s))); d = Math.min(d, Math.hypot(c.x - x, c.z - z)); } assert.ok(d > 1.6, `${id}: a post ${d.toFixed(2)} m from the middle`); }
  for (const d of DOMES[id]) assert.ok(d > 5 && d < F.length - 5);
}
// The phone must land in reach of a real food offer, not just within the market.
{
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const { table } = await import('../public/markets/mangwon-eat.js'), { makeKit } = await import('../public/visit/kit.js');
  const id = 'market-dongwon', [what, , [pin]] = THINGS.flatMap(g => g[1]).find(([, , pins]) => pins?.[0]?.[3] === id);
  const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 } }, paid = [], prev = globalThis.__game;
  let h = 21;
  const game = globalThis.__game = {
    st, clockH: () => h, heightAt: () => 0, surfaceAt: () => 0, visit: { get: key => key === id ? { on: true } : null },
    ensureSearch: async () => ({ visit(row) { [st.pos.x, st.pos.z] = row.slice(3, 5); } }),
    ensureQuests: async () => ({ stats: () => ({ won: 20000 }), addWon: n => paid.push(n) }),
  };
  const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id } }), shop = table(kit, list, () => null);
  kit.kst = () => new Date('2027-07-03');
  async function visit() {
    assert.ok(await goThing(game, what, pin));
    const out = []; shop.near(st.pos.x, st.pos.z, out, q => isOpen(q, h, 6));
    const offer = st.activityTrip.select(out.map(o => ({ ...o, placeId: id })));
    assert.ok(offer?.s, 'the counter is out of reach at the activity pin');
    const { P } = list.find(a => a.q.id === offer.s);
    assert.ok(Math.cos(st.camYaw - P.yaw) > .98, 'look at the stall from the aisle');
    return offer;
  }
  try {
    const closed = await visit(); assert.equal(closed.icon, '🌙'); await closed.run(); assert.deepEqual(paid, []);
    h = 13; const offer = await visit(); assert.equal(offer.s, 'dongwon/n25');
    await Promise.all([offer.run(), offer.run()]); assert.deepEqual(paid, [-MENU.tteok[1]]); assert.ok(st.seat);
  } finally { shop.dispose(); globalThis.__game = prev; }
}
// ---- the square
{
  const M = mesher([9626, 0, -2456]), R = build(M, () => 0); assert.ok(M.triangles < 9000, 'square ' + M.triangles); assert.ok(R.solids.every(([P, top]) => P.every(Number.isFinite) && top > 0) && R.floors.length === 1);
  const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
  for (const [, x, z] of TREES) assert.ok(!R.solids.some(([P]) => inside(x, z, P)) && !inside(x, z, R.floors[0][0]), `a tree at ${x}, ${z} stands in something`);
  assert.equal(PARTS.booths.length, 4);
  const extra = [], scene = new THREE.Scene(), prev = globalThis.__game; let planted = 0;
  const G = globalThis.__game = { heightAt: () => 0, streamer: { isChunkLoaded: () => true, collider: { extra }, addTrees: () => { planted++; return () => { planted--; }; } } };
  const it = create({ THREE, G: () => G, scene, ground: () => 0 }); it.step(1); assert.ok(it.on && extra.length > 20 && planted === 2 && scene.children.length === 1); it.step(1); assert.equal(scene.children.length, 1);
  it.dispose(); assert.deepEqual([extra.length, planted, scene.children.length], [0, 0, 0], 'nothing is left behind'); globalThis.__game = prev;
}
console.log(`ok Dongwon market: ${all.length} shops (${named.length} by name), ${Math.round(near / all.length)} triangles each from near`);
