// Namdaemun Market on the real tiles: the covered street, the gate pillars, the map boards and the stalls leave the way free and stand in no building,
// every stall has its merchant, they are there in the opening hours only, money is taken once, and nothing stays behind.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { nextGameDay, setGameDay } from '../public/lib/game-day.js';
import { createKit } from '../public/sites/kit.js';
import { create } from '../public/sites/namdaemun-market.js';
import { arcade, GATE } from '../public/sites/namdaemun-arcade.js';
import { USED } from '../public/sites/namdaemun-shops.js';
import { lettering } from '../public/sites/namdaemun-signs.js';
import { BOARDS, PRINTS, FACES } from '../public/sites/namdaemun-words.js';
import { MAIN, CROSS, AXIS, onNamdaemun, underArcade } from '../public/markets/namdaemun-line.js';
const used = new Set(USED), { hypot, abs } = Math, tile = n => { const b = readFileSync(new URL(`../public/chunks/${n}.bin`, import.meta.url)); return decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

// ---- a small world: the buildings of the two tiles and a flat ground
const canvas = new Proxy({ canvas: {}, measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
const old = { d: globalThis.document, r: globalThis.requestAnimationFrame, g: globalThis.__game, s: globalThis.localStorage, f: globalThis.fetch, e: globalThis.dispatchEvent }, kept = {};
globalThis.document = { baseURI: 'http://localhost/', createElement: () => ({ getContext: () => canvas, setAttribute() {}, append() {}, remove() {}, style: {} }), getElementById: () => null, head: { append() {} }, body: { append() {} } };
globalThis.requestAnimationFrame = f => setImmediate(f); globalThis.dispatchEvent = () => true; globalThis.fetch = async () => ({ json: async () => [] });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } });
const byChunk = new Map(), all = []; for (const [k, n] of [['-1,1', 'c_-1_1'], ['0,1', 'c_0_1']]) { const l = tile(n).buildings.map(b => { const pts = [...(b.pts || b.p)], xs = pts.filter((_, i) => !(i & 1)), zs = pts.filter((_, i) => i & 1); return { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: b.h }; }); byChunk.set(k, l); all.push(...l); }
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const inside = (x, z) => all.some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inPoly(x, z, b.pts));
let extra = [];
const coll = { byChunk, hits: (p, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inside(p.x + a, p.z + b)), addExtra: l => extra.push(...l), removeExtra: l => { extra = extra.filter(q => !l.includes(q)); } };
const scene = new THREE.Scene(), st = { pos: new THREE.Vector3(-60, 0, 760), mode: 'walk' }; let hour = 12, won = 100000, paid = 0, menu = null; const toasts = [];
globalThis.__game = { hour: 12, weekday: 3, month: 12, st, scene, streamer: { isChunkLoaded: () => true, collider: coll }, env: { dark: 0 }, weather: { mode: 'clear' } };
const g = { THREE, st, scene, coll, toXZ: () => [0, 0], heightAt: () => 0, toast: s => toasts.push(s), quests: async () => null };
const api = { hour: () => hour, pay: async n => { if (n > won) return false; won -= n; paid++; return true; }, show: (title, sub, rows) => { menu = { title, sub, rows }; }, sfx() {} };
// Thursday, well outside holiday closures. Both purchases happen on this
// game day and count as just one previous visit when the date advances.
const realNow = Date.now, morning = Date.parse('2027-06-10T00:30:00Z');
Date.now = () => morning;
const kit = createKit(g, api).scope('namdaemun-market');
const site = await create(kit), turn = async n => { for (let i = 0; i < n; i++) { site.step(1); await new Promise(r => setImmediate(r)); } };
for (let i = 0; i < 4000 && !scene.userData.namdaemun; i++) await turn(1);
await turn(3);
const me = scene.userData.namdaemun, { stalls, boards } = site.info, mesh = scene.getObjectByName('site-namdaemun-market');
assert.ok(me && mesh, 'the market was built'); assert.equal(scene.children.length, 1, 'one mesh, one draw call');
assert.ok(mesh.geometry.index.count / 3 < 125000, `${mesh.geometry.index.count / 3} triangles`);

// ---- shops under the roof: filled with goods of the shared sheets, the floor lies just over the pavement
{ const m = mesh.material; assert.ok(!Array.isArray(m) && m.polygonOffset && m.polygonOffsetFactor < -2, 'the floor is drawn over the road'); assert.equal(mesh.children.length, 1, 'signs in one draw'); }
for (const n of ['dry', 'dry2', 'dry3']) { const t = (await import(`../public/markets/sheets/${n}.js`)).default; for (const [k, q] of Object.entries(t)) assert.ok(q.w > 0 && q.d > 0 && q.up > 0 && Buffer.from(q.h, 'base64').length === 17 * 13, `${n} ${k}`); for (const k of USED) used.delete(k in t ? k : ''); }
assert.equal(used.size, 0, 'goods without a picture: ' + [...used]);
{ const letters = lettering(THREE); assert.equal(letters, null, 'no letters without the letter sheet'); for (const [k, l] of [...Object.entries(BOARDS), ...Object.entries(PRINTS)]) for (const q of l) assert.ok(FACES.includes(q.at(-1)), `${k}: ${q}`); }

// ---- the stretch that stands as it is: every sign has its picture, boards hang on the band and not over each other, shops do not run into each other
{ const F = await import('../public/sites/namdaemun-fronts.js'), T = (await import('../public/markets/fronts/namdaemun.js')).default, ids = [...F.BOARDS.flatMap(b => [b[0], b[0] + '_']), ...F.POSTS.flatMap(p => p.slice(2)), ...F.SHOPS.flatMap(q => (q.signs || []).map(x => x[0]))];
  for (const id of ids) assert.ok(T[id]?.w > 0 && T[id].uv.every(v => v >= 0 && v <= 1), 'no picture of the sign ' + id); assert.equal(F.BOARDS.length, 61);
  for (const e of [1, -1]) { const b = F.BOARDS.filter(q => q[1] === e).map(q => [F.along(q[2]), F.along(q[2]) + T[q[0]].w, q[0]]).sort((a, b) => a[0] - b[0]); b.forEach((q, i) => assert.ok(!i || b[i - 1][1] < q[0] + .06, `${b[i - 1]?.[2]} hangs over ${q[2]}`)); for (const [id, side] of F.BOARDS) if (side === e) assert.ok(T[id].h < F.HIGH - F.LOW + .1, id + ' is higher than the band');
    const l = F.SHOPS.filter(q => q.e === e).map(q => q.z).sort((a, b) => a[0] - b[0]); l.forEach((q, i) => assert.ok(!i || l[i - 1][1] <= q[0] + .01, `shops meet at ${q[0]}`)); }
  assert.ok(stalls.filter(q => q.real).length >= 24); const flags = mesh.getObjectByName('site-namdaemun-signs'); assert.ok(flags && flags.geometry.index.count > 300 && !flags.castShadow); }

// ---- the ways: a person walks the main street and the cross street, a middle lane of three metres stays free in each
const solid = (x, z, r) => extra.some(b => (b.low ?? 0) < 1.8 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && (inPoly(x, z, b.pts) || b.pts.some((_, i) => !(i & 1) && (() => { const j = (i + 2) % b.pts.length, u = b.pts[j] - b.pts[i], v = b.pts[j + 1] - b.pts[i + 1], t = Math.max(0, Math.min(1, ((x - b.pts[i]) * u + (z - b.pts[i + 1]) * v) / (u * u + v * v))); return hypot(x - b.pts[i] - u * t, z - b.pts[i + 1] - v * t) < r; })())));
for (const L of [MAIN, CROSS]) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], l = hypot(c - a, d - b); for (let q = 0; q < l; q += .5) { const x = a + (c - a) * q / l, z = b + (d - b) * q / l; if (inside(x, z)) continue; let room = false; for (let o = -2.4; o <= 2.4 && !room; o += .2) { const X = x - (d - b) / l * o, Z = z + (c - a) / l * o; room = !solid(X, Z, .75) && !inside(X, Z); } assert.ok(room, `no way through at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
for (const b of extra) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; assert.ok(!inside(x, z), `a solid in a building at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
assert.equal(boards.length, 4); assert.equal(GATE.length, 7);

// ---- the arcade: straight, 135 m, and the lines the prop makers ask for
assert.ok(abs(hypot(AXIS.x1 - AXIS.x, AXIS.z1 - AXIS.z) - 135) < 1.5);
assert.ok(onNamdaemun(-60, 760) && onNamdaemun(-71, 916) && !onNamdaemun(-110, 760)); assert.ok(underArcade(-61, 770) && !underArcade(-61, 690) && !underArcade(-70, 770));
assert.ok(stalls.filter(q => q.arcade).length > 30); assert.ok(stalls.filter(q => q.arcade && q.centre).length < 7, 'the middle of the covered street is mostly open');
{ const posts = [], q = arcade({ s: null, C: {}, ground: () => 0, inside, solids: posts, taken: [], blocked: inside }); assert.ok(posts.length > 30 && q.bays.flat().filter(Boolean).length > 30 && q.sight.length > 60); }

// ---- merchants and customers
assert.ok(me.sellers.length > stalls.length * .9, `${me.sellers.length} merchants at ${stalls.length} stalls`); assert.ok(me.sellers.some(a => a.stool) && me.buyers.length > 20);
for (const a of me.sellers) { assert.ok(!inside(a.x, a.z), `merchant ${a.id} in a wall`); assert.ok(Number.isFinite(a.y + a.yaw)); }
assert.equal(new Set(me.sellers.map(a => a.id)).size, me.sellers.length);
if (existsSync(new URL('../public/markets/merchants.js', import.meta.url))) {
  const { makeKit } = await import('../public/visit/kit.js'), { create: people } = await import('../public/markets/namdaemun.js'), K = makeKit({ THREE, scene, place: { id: 'market-namdaemun' } }), m = people(K), drawn = () => (coll.outdoorVisitors || []).filter(q => q.y > -1e3).length, run = n => { for (let i = 0; i < n; i++) m.step(.5); };
  run(4); assert.ok(m.info.men.length + m.info.loud.length === me.sellers.length); assert.ok(drawn() > 8 && drawn() <= 20, `${drawn()} people near`);
  hour = 23.9; globalThis.__game.weekday = 0; await turn(2); run(4); assert.equal(me.state, 'shut'); assert.equal(drawn(), 0, 'nobody at night after Sunday');
  hour = 12; globalThis.__game.weekday = 3; await turn(2); run(4); assert.ok(drawn() > 8); me.serve(me.sellers.find(a => !a.stool).q); m.dispose(); assert.ok(!coll.outdoorVisitors, 'the crowd is given back'); assert.equal(me.serve, null);
}

// ---- buying: a plate is paid once and eaten, never kept; the map board shows ways
const at = q => { st.pos.set(q.x + q.nx * 1.4, 0, q.z + q.nz * 1.4); const out = []; site.near(st.pos.x, st.pos.z, out); return out; };
const snacks = stalls.filter(q => q.kind === 'snack'), presses = snacks.map(q => at(q).find(o => /떡볶이/.test(o.label))), p = presses.find(Boolean); assert.ok(p, 'one can press at the snack stall'); p.run(); const plate = menu.rows[0]; assert.ok(plate[1] >= 1000); await plate[2](); assert.equal(paid, 1); assert.equal(won, 100000 - plate[1]);
won = 0; assert.equal(await plate[2](), false); assert.equal(paid, 1, 'no money, nothing sold');
{ const b = boards[0], out = []; st.pos.set(b.x, 0, b.z); site.near(b.x, b.z, out); out.find(o => o.icon === '🗺️').run(); assert.ok(menu.rows.length >= 7 && menu.rows.every(r => /^\d+m$/.test(r[1]))); }

// Come in via the same activity row and site scanner as the phone. A nearby
// tourist activity may register first while the market is still loading.
{
  const game = globalThis.__game;
  const [title,, [pin]] = THINGS.flatMap(([, rows]) => rows).find(r => r[0] === '남대문시장 장보기');
  game.ensureSearch = async () => ({ visit(row) { st.pos.set(row[3], 0, row[4]); return { ok: true }; } });
  hour = 9.5;
  delete game.weekday;
  delete game.month;
  won = 100000;
  const enter = async () => {
    assert.ok(await goThing(game, title, pin));
    const { x, z } = st.pos;
    assert.ok(!coll.hits(st.pos, .45) && !solid(x, z, .45), 'the market pin needs standing room outside buildings and stalls');
    const out = [{ kind: 'visit', label: 'other', d: 0, r: 2 }];
    site.near(x, z, out);
    const shop = st.activityTrip.select(out);
    assert.equal(shop.kind, 'site');
    assert.equal(shop.placeId, 'namdaemun-market');
    return shop;
  };
  const prices = async () => {
    const shop = await enter();
    assert.match(shop.label, /걸어 둔 옷/);
    shop.run();
    await menu.rows.find(([item]) => item === '기모 바지')[2]();
    return menu.rows.filter(([item]) => item.endsWith('% 깎아 주세요'));
  };
  try {
    const first = await prices();
    assert.equal(first.length, 4);
    assert.equal(won, 100000, 'reading prices is free');
    await first[0][2]();
    const [, price, buy] = menu.rows[0];
    assert.ok(price > 0 && price < 12000);
    await buy();
    assert.equal(won, 100000 - price);
    assert.equal((await prices()).length, 0, 'returning on the same day gives no second haggle');
    const oldPrice = menu.rows.at(-1)[2];
    nextGameDay();
    await oldPrice();
    assert.equal(won, 100000 - price, 'a stale quote cannot charge a visitor');
    const tomorrow = await prices();
    assert.equal(tomorrow.length, 4, 'the following game day allows another offer');
    assert.match(menu.sub.join(' '), /단골 2%/);
    nextGameDay();
    await tomorrow[0][2]();
    assert.equal((await prices()).length, 4, "yesterday's menu cannot use today's offer");
    assert.match(menu.sub.join(' '), /단골 2%/, 'browsing alone earns no more discount');
    nextGameDay(); // Sunday
    hour = 19;
    const covered = await enter();
    assert.equal(covered.label, '천막으로 덮어 둔 가판');
    covered.run();
    assert.equal(won, 100000 - price);
    game.online = { hour };
    assert.match((await enter()).label, /걸어 둔 옷/, 'a shared clock reads Thursday evening');
  } finally {
    setGameDay(null, true);
    Date.now = realNow;
    delete game.online;
    game.weekday = 3;
    game.month = 12;
    hour = 12;
  }
}

// ---- closed: covers, and nothing behind after leaving
hour = 20; await turn(2); assert.equal(me.state, 'eve'); hour = 12;
site.dispose(); assert.equal(scene.children.length, 0); assert.equal(extra.length, 0); assert.ok(!coll.siteWalls); assert.ok(!scene.userData.namdaemun);
Object.assign(globalThis, { document: old.d, requestAnimationFrame: old.r, __game: old.g, fetch: old.f, dispatchEvent: old.e });
console.log(`market-namdaemun ok: ${stalls.length} stalls, ${me.sellers.length} merchants, ${mesh.geometry.index?.count / 3 | 0} triangles`);
