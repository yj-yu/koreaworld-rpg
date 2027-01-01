// The flea market at Dongmyo and the Seoul Folk Flea Market (public/markets/dongmyo*.js): hours, heaps, prices, one payment per thing, stalls that
// leave the way free and stand in no building, a hall where every stall, both floors and the way out can be reached, and nothing left behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as C from '../public/markets/dongmyo-core.js';
import { S, STALLS, HEAPS, FILLS, BROWSERS } from '../public/markets/dongmyo-street.js';
import { F, GATE, PARASOLS, TENTS, GROUND } from '../public/markets/dongmyo-folk.js';
import * as H from '../public/markets/dongmyo-hall.js';
import { shopping } from '../public/markets/dongmyo-play.js';
import { parts, inRoad, clearCars } from '../public/markets/dongmyo-site.js';
import { ZONES, builder, load } from '../public/markets/dongmyo-goods.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { buildingQuery } from './helpers/prop-spatial.mjs';

{ // hours: 2 January 2027 is a Saturday, 5 January a Tuesday, 6 January a Wednesday, 1 March a Monday and a holiday
  const day = (m, d) => C.dayOf(new Date(Date.UTC(2027, m - 1, d))), sat = day(1, 2), tue = day(1, 5), wed = day(1, 6);
  assert.deepEqual([9, 11, 17.9, 18].map(h => C.streetState(h, sat)), ['shut', 'full', 'full', 'shut']); assert.deepEqual([11, 12, 18].map(h => C.streetState(h, wed)), ['shut', 'few', 'shut']); assert.equal(C.streetState(13, day(3, 1)), 'full');
  assert(C.walkOnly(12, sat) && !C.walkOnly(11.9, sat) && !C.walkOnly(14, wed)); assert(C.folkOpen(10, wed) && !C.folkOpen(19, wed) && !C.folkOpen(12, tue)); assert(C.foodOpen(20.9, wed) && !C.foodOpen(21, wed) && !C.foodOpen(12, tue));
}
{ // heaps and haggling
  const wardrobe = await import('../public/people/wardrobe.js'), got = new Set(); let picks = 0;
  for (let i = 0; i < 4000; i++) { const q = C.rummage('x', i); assert([1000, 2000, 3000, 5000].includes(q.won)); got.add(q.name); picks += q.pick; const p = C.haggle(q.won, 's' + i); assert(p >= 1000 && p <= q.won && p % 1000 === 0); }
  assert.equal(got.size, C.CLOTHES.length); assert(picks > 200 && picks < 500); assert.deepEqual(C.rummage('a', 3), C.rummage('a', 3));
  let less = 0; for (let i = 0; i < 1000; i++) { const p = C.haggle(35000, i); assert(p >= 28000 && p <= 35000 && p % 1000 === 0); less += p < 35000; } assert(less > 600 && less < 800);
  const me = { body: 'f', top: 'f-casual-top', colors: { top: '#111111' }, acc: {} }; for (const [name, , , wear] of C.CLOTHES) { const p = C.dressed(me, { name, hex: '#abcdef', wear }); assert(JSON.stringify(p).includes('#abcdef'), name); assert(!JSON.stringify(p).includes('m-'), name); } assert.equal(me.colors.top, '#111111', 'the old profile stays');
  for (const [name, , , w] of C.CLOTHES) if (!w.acc) for (const b of 'mf') assert(({ top: wardrobe.TOPS, legs: wardrobe.LEGS, feet: wardrobe.FEET })[w.slot][w[b]], name);
  for (const [z] of ZONES.slice(1)) assert.ok(C.CURIOS[z].length >= 2);
}
{ // one payment per thing, however often it is pressed; nothing is kept when the purse is empty
  let purse = 6000, paid = 0; const said = [], K = { L: (s, o) => o ? s.replace(/{(\w+)}/g, (_, k) => o[k]) : s, say: (s, o) => said.push(K.L(s, o)), place: { id: 't' }, kept: {}, save() {}, pay: async n => { await new Promise(r => setTimeout(r, 2)); if (purse < n) return false; purse -= n; paid++; return true; } };
  globalThis.__game = { st: { pos: { x: 0, y: 0, z: 0 } } }; const play = shopping(K, null), at = { id: 'h0', kind: 'heap', x: 0, z: 0, r: 2 }, list = () => { const o = []; play.offer(at, 0, 0, o); return o; };
  await list().at(-1).run(); const h = play.hold; assert(h); assert.equal(purse, 6000, 'looking is free');
  if (h.price > 1000) { await list()[1].run(); assert(h.asked); assert(!list().some(o => o.icon === '💬'), 'asked once'); }
  const buy = list()[0].run, price = h.price; await Promise.all([buy(), buy(), buy()]); assert.equal(paid, 1); assert.equal(purse, 6000 - price); assert.equal(K.kept.n, 1); assert.equal(play.hold, null);
  purse = 0; await list().at(-1).run(); await list()[0].run(); assert.equal(K.kept.n, 1); assert.match(said.at(-1), /모자라요/); play.dispose(); assert.equal(list().length, 0); delete globalThis.__game;
}
{ // the way: under the wall a pavement of a person's width stays free, four metres of the asphalt between heaps and stalls, and the folk street keeps two cars apart
  for (const q of STALLS) assert(q.d - .9 - (HEAPS[0].d + 1) > 2.4, q.id);
  const apart = (list, gap) => { const l = [...list].sort((a, b) => a.s - b.s); for (let i = 1; i < l.length; i++) assert(l[i].s - l[i].w / 2 - l[i - 1].s - l[i - 1].w / 2 > gap, l[i].id); };
  apart([...STALLS, ...FILLS], -.02); apart(HEAPS, -.02);
  { // a market day: goods along the whole wall, one gap of a person's width now and then, and people who look at them without standing in them
    const l = [...HEAPS].sort((a, b) => a.s - b.s), gaps = l.slice(1).map((q, i) => q.s - q.w / 2 - l[i].s - l[i].w / 2); assert(gaps.every(g => g < 1.1), 'no bare stretch under the wall'); assert(gaps.filter(g => g > .8).length >= 5, 'ways through to the pavement');
    assert(BROWSERS.length > 90 && new Set(BROWSERS.map(b => b.id)).size === BROWSERS.length); const at = b => [b.q.s + b.side * b.a, b.q.d + b.side * b.out];
    for (const b of BROWSERS) { const d = at(b)[1]; assert(d > 4 && d < 7.2, b.id + ' stands on the road between the rows'); } const mid = Math.max(...BROWSERS.filter(b => b.side > 0).map(b => at(b)[1])), far = Math.min(...BROWSERS.filter(b => b.side < 0).map(b => at(b)[1])); assert(far - mid > 1.8, 'the way between the backs');
  } apart(PARASOLS, .2); apart(TENTS, .2);
  for (const q of PARASOLS) assert(Math.abs(q.s - GATE.s) > q.w / 2 + 3, 'free before the gate'); for (const q of [...PARASOLS, ...TENTS, ...GROUND]) assert(Math.abs(q.d) - 1 > 2.5, q.id);
}
{ // no stall inside a building of the map
  const read = await createRealChunkReader(), at = {}, inB = (x, z) => { const k = Math.floor(x / 500) + '_' + Math.floor(z / 500); at[k] ||= buildingQuery(read(...k.split('_').map(Number))?.coll || [], .05); return at[k](x, z); };
  const test = (fr, q, deep) => { for (const a of [-q.w / 2, 0, q.w / 2]) for (const b of [-deep, deep]) { const [x, z] = fr.P(q.s + a, q.d + b); assert(!inB(x, z), `${q.id} ${x.toFixed(1)},${z.toFixed(1)}`); } };
  for (const q of [...STALLS, ...FILLS, ...HEAPS]) test(S, q, .5); for (const q of [...PARASOLS, ...TENTS, ...GROUND]) test(F, q, .5); assert(!inB(...F.P(GATE.s, GATE.d))); assert(inB(...F.P(GATE.s, -20)) || inB(...F.P(GATE.s, -30)), 'the hall stands behind its gate');
}
{ // the hall: walk from the door over a grid of 25 cm on both floors, stairs included
  assert.equal(H.STALLS.length, 72); assert.equal(new Set(H.STALLS.map(q => q.n)).size, 72); assert.deepEqual([...new Set(H.STALLS.map(q => q.zone))].sort(), [1, 2, 3, 4, 5, 6]); // red is the food court upstairs
  const get = globalThis.fetch, bmp = globalThis.createImageBitmap; globalThis.fetch = async u => ({ ok: true, arrayBuffer: async () => { const b = fs.readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, blob: async () => null }); globalThis.createImageBitmap = async () => ({ width: 8, height: 8, close() {} });
  await load(); globalThis.fetch = get; globalThis.createImageBitmap = bmp; const solid = H.build(THREE, { low: false, day: 20000, walls: { width: 8, height: 8 } }), small = H.build(THREE, { low: true, day: 20000, walls: { width: 8, height: 8 } });
  assert(solid.triangles < 420000, 'triangles ' + solid.triangles); assert(small.triangles < 380000, 'triangles on a phone ' + small.triangles); solid.group.traverse(m => { const p = m.geometry?.attributes.position.array; if (p) for (let i = 0; i < p.length; i += 97) assert(Number.isFinite(p[i]), 'broken shape'); }); const step = .25, seen = new Map(), key = (i, j, y) => i + ',' + j + ',' + (y > 2 ? 1 : 0), queue = [[Math.round(solid.start.x / step), Math.round(solid.start.z / step), 0]]; seen.set(key(...queue[0]), 0);
  while (queue.length) { const [i, j, y] = queue.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * step, z = (j + b) * step, k0 = solid.floor(x, z, y); if (Math.abs(k0 - y) > .45 || solid.hit(x, z, k0)) continue; const k = key(i + a, j + b, k0) + (k0 > .1 && k0 < 3.9 ? 's' : ''); if (seen.has(k)) continue; seen.set(k, k0); queue.push([i + a, j + b, k0]); } }
  const near = (x, z, y, r) => { for (const [k, h] of seen) { const [i, j] = k.split(',').map(parseFloat); if (Math.abs(h - y) < .3 && Math.hypot(i * step - x, j * step - z) < r) return true; } return false; };
  for (const q of H.STALLS) assert(near(q.x, q.z + q.side * 1.15, 0, .6), 'stall ' + q.n); for (const s of solid.spots) assert(near(s.x, s.z, s.y, s.r), `${s.kind} ${s.x},${s.z}`); for (const s of solid.exits) assert(near(s.x, s.z, 0, s.r));
  assert(near(12, 9, H.UP, .5), 'the food court can be reached by the stairs'); for (const q of solid.people) if (q.mode === 'walk') assert(!solid.hit(q.x, q.z, 0), 'walker in a stall');
  assert(solid.people.filter(q => q.role?.startsWith('seller')).length >= 12, 'sellers');
  const shut = solid.people.filter(q => q.y); assert(shut.length > 3, 'people upstairs');
}
{ // parts of one mesh, stalls in the road by market, parked cars given back
  const T = builder(THREE), Q = parts(T); T.at(0, 0, 0); Q.add('a', () => T.box(0xffffff, 0, 0, 0, 1, 1, 1)); Q.add('b', () => T.box(0xffffff, 3, 0, 0, 1, 1, 1).box(0xffffff, 6, 0, 0, 1, 1, 1)); const m = Q.finish('t', new THREE.MeshBasicMaterial()); const a = Q.show(['a']), b = Q.show(['b']); assert.equal(b, 2 * a); assert.equal(Q.show(['a', 'b']), 3 * a); assert.equal(Q.show([]), 0); m.geometry.dispose();
  const sc = { userData: {} }; inRoad(sc, 'x', [{ x: 1 }]); inRoad(sc, 'y', [{ x: 2 }]); assert.equal(sc.userData.marketInRoad.length, 2); inRoad(sc, 'x', []); assert.deepEqual(sc.userData.marketInRoad, [{ key: 'y', x: 2 }]);
  const im = { setMatrixAt() {}, instanceMatrix: {} }, car = x => ({ i: 0, im, motion: [0, 0, 0, 0, x, 0, 0] }), parked = [car(1), car(50)]; globalThis.__game = { traffic: { parked } }; const c = clearCars(THREE, x => x < 10); c.step(); assert.equal(parked.length, 1); assert.equal(parked.gone.size, 1); c.clear(); assert.equal(parked.gone.size, 0); delete globalThis.__game;
}
for (const f of fs.readdirSync(new URL('../public/markets/', import.meta.url)).filter(f => f.startsWith('dongmyo') && f.endsWith('.js'))) assert(!/[\u2013\u2014\u00b7]/.test(fs.readFileSync(new URL('../public/markets/' + f, import.meta.url), 'utf8')), f);
{ // the shops: every picture is on the sheet, every board, door and awning belongs to its own front, no telephone numbers in the pictures' source
  const { FRONTS, SHED, covers } = await import('../public/markets/dongmyo-fronts.js'), { PIC } = await import('../public/markets/dongmyo/signs.js'), { S } = await import('../public/markets/dongmyo-street.js');
  for (const f of [...FRONTS, ...SHED]) {
    const [[a, b], [c, d]] = f.line, w = Math.hypot(c - a, d - b); assert.ok(a > c, f.id + ' runs from left to right');
    for (const n of [f.skin, ...f.doors.map(q => q[2]), ...f.boards.map(q => q[0]), ...f.roofs.map(q => q[0]), ...(f.blades || []).map(q => q[0])]) assert.ok(PIC[n], n);
    for (const q of f.boards) assert.ok(q[1] >= 0 && q[2] <= w + .1 && q[3] < q[4], f.id + ' ' + q[0]); for (const q of f.doors) assert.ok(q[0] >= 0 && q[1] <= w + .05, f.id + ' door');
  }
  const boards = FRONTS.flatMap(f => f.boards.map(q => q[0])); assert.ok(boards.length >= 25 && boards.includes('books') && boards.includes('hangil'));
  const on = covers(S); assert.equal(on(...S.P(75, 15), 3), true); assert.equal(on(...S.P(75, 1), 1), false);
  assert.doesNotMatch(fs.readFileSync(new URL('../scripts/blender/dongmyo/signs.py', import.meta.url), 'utf8'), /\d{3,4}-\d{4}/);
}
// Enter from the actual phone row. The clothing pile or the hall door
// should win even if another tourist action was discovered first.
{
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const { create } = await import('../public/markets/dongmyo.js');
  const { inPoly, segD } = await import('../scripts/lib/korea-cells.mjs');
  const { inBuilding, onRoad, wet } = await import('./helpers/east-world.mjs');
  const [what,, pins] = THINGS.flatMap(g => g[1]).find(row => row[0] === '벼룩시장 구경');
  const scene = new THREE.Scene(), pos = new THREE.Vector3(), said = [];
  let day = 3, hour = 14, paid = 0, moved = 0, owner = 'first';
  const id = 'market-dongmyo', G = globalThis.__game = {
    npc: () => ({ life: { n: { uuid: owner } } }),
    st: { pos, mode: 'walk' }, camera: new THREE.PerspectiveCamera(60, 1.6, .1, 5000), streamer: { collider: { extra: [] } },
    ensureSearch: async () => ({ visit(row) { pos.set(row[3], 0, row[4]); moved++; return { ok: true }; } }),
  };
  const K = { THREE, scene, place: { id }, kept: {}, signal: new AbortController().signal,
    G: () => G, ground: () => 0, show: o => (scene.add(o), o), drop: o => scene.remove(o),
    onFoot: () => true, kst: () => new Date(Date.UTC(2027, 0, day, hour)), hour: () => hour,
    L: s => s, say: s => said.push(s), save() {}, pay: async (n, valid) => valid() && !!++paid,
  };
  const original = globalThis.fetch, image = globalThis.createImageBitmap;
  const site = create(K);
  G.visit = { get: key => key === id ? site : null };
  globalThis.fetch = async u => ({ ok: true, blob: async () => null, arrayBuffer: async () => {
    const b = fs.readFileSync(new URL(u)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  } });
  globalThis.createImageBitmap = async () => ({ width: 8, height: 8, close() {} });
  function press() {
    const out = [];
    site.near(pos.x, pos.z, out);
    return G.st.activityTrip.select([{ kind: 'visit', d: 0, r: 4, label: 'other' },
      ...out.map(o => ({ ...o, placeId: id }))]);
  }
  async function visit(which) {
    assert.ok(await goThing(G, what, pins[which]));
    for (let i = 0; i < 250 && (which ? !site.site?.F : !site.site?.S); i++) {
      site.step(.2);
      await new Promise(r => setImmediate(r));
    }
    assert.ok(which ? site.site?.F : site.site?.S, 'the selected market loaded');
    site.step(.6);
    assert.ok(!inBuilding(pos.x, pos.z, .45) && !wet(pos.x, pos.z) && !onRoad(pos.x, pos.z, .45),
      'stand off the road and outside buildings');
    // The stands are rotated. Check their actual edges, including
    // the last one back to the first vertex, with the player's radius.
    assert.ok(G.streamer.collider.extra.length > 0);
    for (const { pts } of G.streamer.collider.extra) {
      assert.ok(!inPoly(pos.x, pos.z, pts));
      for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
        assert.ok(segD(pos.x, pos.z, pts[i], pts[i + 1], pts[j], pts[j + 1]) >= .45, 'stand outside the market tables');
      }
    }
    return press();
  }
  try {
    const dig = await visit(0);
    assert.equal(dig?.label, '옷더미 뒤져 보기');
    assert.equal(site.site.state, 'full');
    await dig.run();
    assert.ok(site.play.hold && !paid);
    const buy = press();
    day = 4;
    site.step(.6);
    assert.equal(site.site.state, 'few');
    hour = 18;
    site.step(.6);
    await buy.run();
    assert.equal(paid, 0, 'a stale action cannot buy from a closed stall');
    const hours = press();
    assert.equal(hours?.label, '동묘 벼룩시장 영업시간 보기');
    await hours.run();
    assert.match(said.at(-1), /오후 6시/);
    hour = 12;
    site.step(.6);
    assert.equal(press()?.label, '옷더미 뒤져 보기');
    await press().run();
    const previous = press();
    owner = 'second';
    await previous.run();
    assert.equal(paid, 0, 'a different visitor cannot pay the old offer');
    assert.equal(press(), undefined, 'the first citizen’s trip has ended');
    await (await visit(0)).run();
    const current = press();
    await Promise.all([current.run(), current.run()]);
    await current.run();
    assert.equal(paid, 1, 'one purchase, even after a late double tap');
    day = 5;
    const gate = await visit(1);
    assert.equal(gate?.label, '서울풍물시장 영업시간 보기');
    await gate.run();
    assert.match(said.at(-1), /화요일/);
    day = 6;
    site.step(.6);
    const entrance = press();
    assert.equal(entrance?.label, '서울풍물시장 들어가기');
    day = 5; await entrance.run();
    assert.equal(site.hall, null, 'a weekday offer expires when the hall closes');
    assert.equal(moved, 3);
  } finally {
    site.dispose(); delete globalThis.__game;
    globalThis.fetch = original; globalThis.createImageBitmap = image;
  }
}
console.log('market-dongmyo ok'); process.exit(0);
