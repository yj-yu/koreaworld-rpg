// Gyeongdong Market and Seoul Yangnyeongsi (public/markets/gyeongdong*.js): the ways stay free, shops stand where the plan says, hours, one payment for one
// purchase, the brew of gathered herbs, model files with all shapes, everything is given back, and every line has its English.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { LANES } from '../public/props-ext/market-lanes.js';
import * as street from '../public/markets/gyeongdong-plan.js';
import * as market from '../public/markets/gyeongdong-gates-plan.js';
import { draw } from '../public/markets/gyeongdong-draw.js';

const { hypot, min, max } = Math, inside = (p, x, z) => { let c = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const gap = (p, x, z) => { if (inside(p, x, z)) return 0; let d = 1e9; for (let i = 0, j = 6; i < 8; j = i, i += 2) { const ux = p[i] - p[j], uz = p[i + 1] - p[j + 1], t = min(1, max(0, ((x - p[j]) * ux + (z - p[j + 1]) * uz) / (ux * ux + uz * uz))); d = min(d, hypot(x - p[j] - ux * t, z - p[j + 1] - uz * t)); } return d; };
const A = street.lay(), B = market.lay();
assert.deepEqual(A, street.lay(), 'the same for every player'); assert.deepEqual(B, market.lay());

// ---- the shapes of the plans are in the model files; files, corners and pictures stay small
const glb = n => { const b = fs.readFileSync(new URL('../public/models/markets/gyeongdong-' + n + '.glb', import.meta.url)), k = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + k)); return { size: b.length, ...j.nodes[0].extras, points: j.accessors[0].count }; };
const files = { herb: glb('herb'), gates: glb('gates') };
for (const [name, plan] of [['herb', A], ['gates', B]]) {
  const f = files[name]; assert(f.size < 2.6e6, `${name} ${f.size} bytes`); assert(f.points < 65536, `${name}: ${f.points} corners need no wide index`);
  for (const q of plan.shapes) { assert(f.shapes[q.s], `${name} has no ${q.s}`); assert(Number.isFinite(q.x + q.z + (q.y || 0) + (q.yaw || 0))); }
  for (const [n, [steps]] of Object.entries(f.shapes)) assert(steps.length === 3 && steps[0][1] >= steps[2][1], n);
}

// ---- ways: the middle of every lane, of the herb street and under the gates is open, by day and at night
for (const when of [0, 1]) {
  const solid = B.solids.filter(s => s.when === undefined || s.when === when); let least = 9;
  for (const L of LANES.filter(l => l.id.startsWith('gyeongdong'))) for (let i = 0; i + 1 < L.line.length; i++) { const [a, b] = L.line[i], [c, e] = L.line[i + 1], n = Math.ceil(hypot(c - a, e - b)); for (let k = 0; k <= n; k++) { const x = a + (c - a) * k / n, z = b + (e - b) * k / n; for (const s of solid) if (Math.abs(s.pts[0] - x) < 9 && Math.abs(s.pts[1] - z) < 9) { const d = gap(s.pts, x, z); if (d < least) least = d; assert(d > .9, `${L.id} blocked at ${x.toFixed(1)}, ${z.toFixed(1)}: ${d.toFixed(2)} m`); } } }
  for (const g of market.GATES) for (const s of solid) assert(gap(s.pts, g.x, g.z) > 1.4, 'gate ' + g.no);
  const herbs = A.solids.filter(s => s.when === undefined || s.when === when); for (let d = 2; d < street.LENGTH - 2; d++) { const p = street.along(d); for (const s of herbs) assert(gap(s.pts, p.x, p.z) > (d < 24 ? 2.2 : 2.6), 'herb street blocked at ' + d); }
}
// a customer stands free at every shop, the merchant is an arm's length behind the goods, ids are unique
for (const [P, name, most] of [[A, 'herb', 60], [B, 'market', 450]]) {
  assert(P.shops.length >= most, name + ' ' + P.shops.length); assert.equal(new Set(P.people.map(p => p.id)).size, P.people.length);
  for (const s of P.shops) { for (const q of P.solids) if (q.when !== 0) assert(!inside(q.pts, s.x, s.z), `${name}: nobody can stand at ${s.id}`); assert(P.people.some(p => p.id === s.id)); const d = hypot(s.x - s.face[0], s.z - s.face[1]); assert(d > 1.4 && d < 2.6, s.id + ' ' + d); }
}
// ---- the signs: read from the street, one over each shop that has one, none with a number somebody could have
{
  const { read, figures } = await import('../public/markets/gyeongdong-boards.js'), { LANE_SIGNS, KERB_SIGNS, HERB_SIGNS } = await import('../public/markets/gyeongdongmore-signs.js');
  const lists = [...Object.entries(LANE_SIGNS).flatMap(([k, q]) => q.slice(2).map(l => [k, l])), ...KERB_SIGNS.map(l => ['kerb', l]), ...HERB_SIGNS.map(l => ['herb', l])]; let names = 0;
  for (const [k, [side, text]] of lists) { let end = -9; for (const q of read(text)) { assert(side === 1 || side === -1); assert(q.b > q.a && q.a >= end - .6, `${k} ${q.a} ${q.name}`); end = q.b; assert('vrcdfnmsxpgb-'.includes(q.sold), k + ' ' + q.sold); if (q.name) names++; assert(!/[0-9]{3,4}-[0-9]{4}/.test([q.name, ...q.l || [], ...q.r || []].join(' ')), 'a telephone number: ' + q.name); } }
  assert(names > 330, 'signs ' + names); for (const n of ['a', 'bc', 'def']) assert.match(figures(n), /^(000|010-0000)-[0-9]{4}$/);
  for (const P of [A, B]) for (const q of P.signs) { assert(q.parts.length && Number.isFinite(q.x + q.y + q.z + q.yaw)); for (const p of q.parts) for (const v of p) assert(typeof v !== 'number' || Number.isFinite(v), p.join()); }
  assert(A.signs.length > 80 && B.signs.length > 600, A.signs.length + ' ' + B.signs.length); console.log(`  ${names} names`);
}
// ---- the whole module
const scene = new THREE.Scene(), extra = [], collider = { extra, addExtra: l => extra.push(...l), removeExtra: l => { for (const s of l) { const i = extra.indexOf(s); assert(i >= 0); extra.splice(i, 1); } } };
let hour = 13, day = 3, won = 1e5, paid = 0; const said = [], kept = {}; globalThis.__game = { st: { pos: { x: 5204, y: 0, z: -1500 }, mode: 'walk' }, streamer: { collider } };
const K = { THREE, scene, place: { id: 'market-gyeongdong' }, G: () => __game, L: (s, v) => { for (const k in v || {}) s = s.replaceAll('{' + k + '}', v[k]); return s; }, say: (s, v) => said.push(K.L(s, v)), hour: () => hour, kst: () => new Date(Date.UTC(2026, 11, 27 + day, hour)), ground: () => 0, onFoot: () => true, signal: new AbortController().signal, kept, save() {}, reward: async () => {}, async pay(n, valid) { await 0; return valid() && won >= n && (won -= n, paid++, true); }, show: o => (scene.add(o), o), drop: o => o.removeFromParent() };
const { walls, trade, ours, BREW, CUP, BOIL, missing } = await import('../public/markets/gyeongdong-trade.js');
{
  const w = walls(K, A.solids, () => 0); w.step(true); assert(extra.length > 10 && extra.length < 200, 'only what is near: ' + extra.length); const n = extra.length; w.step(true); assert.equal(extra.length, n);
  __game.st.pos.z = -1700; w.step(true); assert(extra.every(s => s.z0 < -1650)); w.step(false); w.clear(); assert.equal(extra.length, 0, 'nothing left');
  const men = { by: () => ({}), busy() {}, say() {} }, shop = { id: 'a', x: 0, z: 0, goods: BREW.map(n => [n, 9000]) }, brew = { id: 'b', x: 9, z: 0, brew: true, goods: [] }, open = () => hour >= 9 && hour < 19, t = trade(K, men, [shop, brew], { open, unit: '한 봉지 600그램 값이에요.', herbs: true });
  Object.assign(__game.st.pos, { x: 0, z: 0 }); const at = (x, h) => { hour = h; const o = []; t.near(x, 0, o); return o; };
  assert.equal(at(.4, 13)[0].label, '약재 고르기'); assert.equal(at(9.2, 13)[0].label, '쌍화탕 마시기'); assert.equal(at(4, 13).length, 0); assert.equal(at(0, 20).length, 0, 'shut'); hour = 13;
  __game.st.activityTrip = { id: K.place.id, close: () => true };
  const closed = at(0, 20);
  assert.equal(closed[0].label, '영업시간 보기'); closed[0].run(); assert(said.at(-1).includes('09:00'));
  __game.st.activityTrip.close = () => false; assert.equal(at(0, 20).length, 0);
  __game.st.activityTrip = null; hour = 13;
  const late = t.buy(shop, shop.goods[0]); hour = 19; await late; hour = 13;
  const moved = t.buy(shop, shop.goods[0]); __game.st.pos.x = 2; await moved; __game.st.pos.x = 0;
  const stale = t.buy(shop, shop.goods[0]); __game.st.tpFrom = []; await stale;
  assert.equal(paid, 0, 'orders must still belong to a customer at an open counter');
  const double = [t.buy(shop, shop.goods[0]), t.buy(shop, shop.goods[0])]; await Promise.all(double); assert.equal(paid, 1, 'a double press pays once'); assert.equal(won, 91000);
  for (const g of shop.goods.slice(1)) await t.buy(shop, g); assert.equal(missing(kept).length, 0); assert(said.at(-1).startsWith('쌍화탕 약재를 다'));
  Object.assign(__game.st.pos, { x: 9 }); let before = won; await t.drink(brew, true); assert.equal(before - won, BOIL); assert.equal(missing(kept).length, BREW.length, 'the herbs are used up'); before = won; await t.drink(brew, true); assert.equal(won, before, 'cannot reuse spent herbs'); await t.drink(brew, false); assert.equal(before - won, CUP);
  won = 100; await t.drink(brew, false); assert.equal(won, 100); assert(said.at(-1).includes('모자라')); __game.st.pos.x = 50; won = 1e5; t.end(); assert.equal(at(0, 13).length, 0);
}
// the ground floor of our shops is ours, the street, the floors above and the houses between are not
for (const P of [A, B]) { const t = ours(P.fronts); for (const [x, z, yaw, , , , top] of P.fronts) assert(t(x + Math.sin(yaw) * .2, z + Math.cos(yaw) * .2, 2.5)); } assert(!ours(B.fronts)(5425, -1587.3) && !ours(A.fronts)(5204, -1500) && !ours(A.fronts)(A.fronts[9][0], A.fronts[9][1], 6));
// every herb of the brew is a herb of the shops
for (const n of BREW) assert(street.HERBS.some(h => h[0] === n), n);
// ---- one draw for a whole half; at night the goods are gone and the shutters down
{
  const geometry = new THREE.BufferGeometry(); geometry.setIndex([0, 1, 2]); const f = files.gates, M = { geometry, map: new THREE.Texture(), shapes: f.shapes, scale: f.scale }; let open = true, asked = 0; const y = B.shapes.map(q => ({ ...q, y: q.y || 0 })), mesh = draw(THREE, M, y, { name: 'gyeongdong-gates', open: () => open });
  const cam = new THREE.PerspectiveCamera(60, 1.7, .1, 2000); cam.position.set(5420, 1.6, -1587); cam.lookAt(5500, 1.6, -1589); cam.updateMatrixWorld(); mesh.updateMatrixWorld();
  mesh.onBeforeRender(null, null, cam); const day = mesh._multiDrawCount; open = false; mesh.onBeforeRender(null, null, cam); assert(day > 150 && mesh._multiDrawCount < day * .8, `${day} ${mesh._multiDrawCount}`); const t0 = performance.now(); open = true; for (let i = 0; i < 200; i++) mesh.onBeforeRender(null, null, cam); console.log(`  choosing what is drawn: ${((performance.now() - t0) / 200).toFixed(3)} ms, ${day} things`); 
  // walking on: every thing that is near has its own row in the tables, however far one goes
  const U = mesh.userData.gyeongdong; let most = 0; for (let z = -1380; z > -1760; z -= 7) { cam.position.set(5520 + z % 11, 1.6, z); cam.updateMatrixWorld(); mesh.onBeforeRender(null, null, cam); most = max(most, U.close); const seen = U.rows.filter(e => e && e.slot >= 0); for (const e of seen) assert.equal(U.rows[e.slot], e); assert.equal(new Set(seen.map(e => e.i)).size, seen.length); const at = U.rows[U.rows.length >> 3]; if (at) { const m = mesh._matricesTexture.image.data.subarray(at.slot * 16 + 12, at.slot * 16 + 15); assert(Math.abs(m[0] + mesh.position.x - at.q.x) < .01 && Math.abs(m[2] + mesh.position.z - at.q.z) < .01, 'the row holds its place'); } }
  console.log(`  at most ${most} near things`); assert(most < 4000, 'the tables hold all that is near'); mesh.free(); assert(!mesh.parent);
}
// ---- nothing takes a height before its tiles are there, and the list of tiles holds the whole half
{
  const { create, HALF } = await import('../public/markets/gyeongdong.js'); [A, B].forEach((P, i) => { const at = new Set(HALF[i][3].map(String)); for (const q of [...P.shapes, ...P.people]) assert(at.has([Math.floor(q.x / 500), Math.floor(q.z / 500)].join()), q.s || q.id); });
  let asked = 0; __game.streamer.isChunkLoaded = (x, z) => z !== -4; const m = create({ ...K, ground: () => (asked++, 0) }); for (let i = 0; i < 5; i++) m.step(1); assert.equal(asked, 0, 'coarse ground'); m.dispose(); delete __game.streamer.isChunkLoaded;
}
// ---- English for every line, no forbidden punctuation
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')), miss = new Set();
for (const f of fs.readdirSync(new URL('../public/markets/', import.meta.url)).filter(f => /^gyeongdong.*\.js$/.test(f))) {
  const src = fs.readFileSync(new URL('../public/markets/' + f, import.meta.url), 'utf8'); for (const c of [0x2013, 0x2014, 0xb7]) assert(!src.includes(String.fromCharCode(c)), f);
  if (/trade|herbs|gates\.js/.test(f)) for (const [, s] of src.replace(/\/\/.*$/gm, '').matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) if (!en[s]) miss.add(s);
}
for (const [n] of [...street.HERBS, ...market.GOODS]) if (!en[n]) miss.add(n);
assert.deepEqual([...miss], [], 'no English');
console.log('ok market gyeongdong');
