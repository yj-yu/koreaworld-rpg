// Dongdaemun markets (public/markets/dongdaemun*.js): goods stay out of the lane and out of the way, hours and prices, the errand can always be done,
// one draw call a part and a triangle budget, everything is given back, and every line has its English.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as R from '../public/markets/dongdaemun-rules.js';

// A nearby shopkeeper may speak as the shutters go up.
globalThis.document = { body: { classList: { contains: () => false }, append() {} }, head: { append() {} },
  getElementById: () => null, createElement: () => ({ setAttribute() {}, remove() {}, style: {} }) };
// the worker that packs the pictures, here a grey dot
globalThis.Worker = class { postMessage({ url }) { assert(fs.existsSync(new URL(url)), url); queueMicrotask(() => this.onmessage({ data: { out: [{ data: new Uint8Array(4), width: 1, height: 1 }] } })); } terminate() {} };
const A = await import('../public/markets/dongdaemun-art.js');

// ---- hours: fabric 8 to 18 and not on Sundays, beads later, toys on Sundays too
assert(R.isOpen('cloth', 8, 3) && R.isOpen('cloth', 17.9, 6) && !R.isOpen('cloth', 18, 3) && !R.isOpen('cloth', 7.9, 3) && !R.isOpen('cloth', 12, 0));
assert(!R.isOpen('beads', 9, 2) && R.isOpen('beads', 18.5, 2) && R.isOpen('toys', 12, 0) && !R.isOpen('toys', 22, 3));
for (const f of R.FLOORS) assert(R.HOURS[f.hours], f.id);

// ---- the toy street: a bay for every wall, stands leave the green lane free
const bays = R.bays(); assert(bays.length > 70 && bays.length < 120, 'bays ' + bays.length); assert.deepEqual(bays, R.bays(), 'the same for everybody');
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

// ---- each part as built: one mesh, a triangle budget, nobody inside a stand they should stand in front of, solids off the lane
const { SHEETS } = await import('../public/markets/dongdaemun-sheet.js'); let webp = 0;
for (const [p, q] of Object.entries(SHEETS)) { assert(q.w <= 2048 && q.h <= 4096, p + ' picture'); webp += fs.statSync(new URL(`../public/markets/dongdaemun/${p}.webp`, import.meta.url)).size; for (const [n, [x, y, w, h]] of Object.entries(q.cells)) assert(x >= 4 && y >= 4 && x + w <= q.w - 4 && y + h <= q.h - 4, p + ' ' + n); } assert(webp < 2e6, 'pictures ' + webp);
const K = { THREE, ground: () => 30, L: (s, o) => { for (const k in o || {}) s = s.replaceAll('{' + k + '}', o[k]); return s; }, signal: new AbortController().signal };
for (const [name, most] of [['toys', 62000], ['cloth', 62000], ['shoes', 44000]]) {
  const m = await import(`../public/markets/dongdaemun-${name}.js`), b = m.build(K); assert(b.B.triangles > 5000 && b.B.triangles < most, `${name} ${b.B.triangles} triangles`);
  const mesh = b.B.mesh(b.name, new THREE.MeshBasicMaterial()), g = mesh.geometry; assert(g.attributes.position.array.every(Number.isFinite), name); assert(g.index.count / 3 === b.B.triangles);
  let bytes = g.index.array.byteLength; for (const k in g.attributes) bytes += g.attributes[k].array.byteLength; assert(bytes < 1.9e6, `${name} ${(bytes / 1e6).toFixed(2)} MB`);
  mesh.userData.open(true); const on = g.drawRange.count; mesh.userData.open(false); assert(g.drawRange.start > 0 && g.drawRange.count !== on && g.drawRange.start + g.drawRange.count === g.index.count, 'shut at night');
  assert(b.folk.filter(f => !f.guest).length >= 20, name + ' merchants'); assert.equal(new Set(b.folk.map(f => f.id)).size, b.folk.length, 'ids'); assert(b.spots.length > 1);
  for (const s of b.solids) for (const [x, z] of s.pts) { assert(Number.isFinite(x + z + s.top)); if (name === 'toys') assert(R.off(R.LANE, x, z) > R.GREEN + .2, `stand in the lane at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  for (const s of b.spots) assert(!b.solids.some(q => inside(q.pts, s.x, s.z)), `${name}: one can stand at ${s.id || s.name}`);
  for (const f of b.folk) if (f.guest) assert(!b.solids.some(q => inside(q.pts, f.x, f.z)), `${name}: customer in a stand ${f.id}`);
  for (const d of R.DOORS) assert(!b.solids.some(q => inside(q.pts, d.x, d.z)), 'door blocked');
}

// ---- the hall: every stall can be reached on foot from the door and from the lift
{
  const q = [[0, 1.4]], seen = new Set(['0,14']), at = (x, z) => seen.has(Math.round(x * 10 / 2) * 2 + ',' + Math.round(z * 10 / 2) * 2); seen.clear(); seen.add('0,14');
  while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { const u = x + a, v = z + b, k = Math.round(u * 10) + ',' + Math.round(v * 10); if (!seen.has(k) && !R.hallHit(u, v)) { seen.add(k); q.push([u, v]); } } }
  const near = (x, z) => [...seen].some(k => { const [a, b] = k.split(','); return Math.hypot(a / 10 - x, b / 10 - z) < .5; }), S = R.stalls(); assert.equal(S.length, 48);
  for (const s of S) assert(near(s.x + Math.sin(s.yaw) * .8, s.z + Math.cos(s.yaw) * .8), 'stall ' + s.i); assert(near(R.LIFT.x, R.LIFT.z));
  assert(R.hallHit(-4, 9) && R.hallHit(13.2, 9) && !R.hallHit(8.7, 25), 'stalls are solid, lanes are free');
  const { floorMesh } = await import('../public/markets/dongdaemun-hall.js'); for (const f of R.FLOORS.keys()) { const n = floorMesh(THREE, f, null).geometry.index.count / 3; assert(n > 5000 && n < 30000, `floor ${f}: ${n} triangles`); }
  // twelve cloths, each at one stall that is never shut, so the errand of every day has an answer
  const src = fs.readFileSync(new URL('../public/markets/dongdaemun-hall.js', import.meta.url), 'utf8'), clothAt = i => { const k = (i * 5 + 3) % 48; return k < R.CLOTH.length ? k : -1; }; assert(src.includes('const k = (i * 5 + 3) % 48') && src.includes('!(f === 2 && clothAt(i) >= 0)'));
  assert.deepEqual(S.map(s => clothAt(s.i)).filter(c => c >= 0).sort((a, b) => a - b), R.CLOTH.map((_, i) => i)); for (let d = 20000; d < 20400; d++) assert(R.CLOTH[R.errandOf(d)]);
  assert.equal(R.price(R.CLOTH[0][2], 3), 18000);
}
// ---- capsules: all kinds can fall
assert.equal(new Set(Array.from({ length: 80 }, (_, i) => R.prize(i / 80))).size, R.CAPSULE.prizes.length); assert(R.prize(1));

// ---- the whole module: parts wake when near and leave nothing behind
{
  const scene = new THREE.Scene(), extra = [], collider = { extra, addExtra: l => extra.push(...l) }; globalThis.__game = { camera: new THREE.PerspectiveCamera(), st: { pos: { x: 3112, y: 30, z: -568 }, mode: 'walk' }, streamer: { collider }, hour: 13 };
  const paid = [];
  const kit = { ...K, scene, place: { id: 'market-dongdaemun' }, G: () => __game, hour: () => __game.hour, kept: {}, save() {},
    async pay(n, valid) { await 0; if (!valid()) return false; paid.push(n); return true; }, kst: () => new Date(Date.UTC(2026, 11, 30, 13)), onFoot: () => true, show: o => (scene.add(o), o), drop: o => { o.removeFromParent(); o.geometry?.dispose(); }, say() {} };
  const { create } = await import('../public/markets/dongdaemun.js'), it = create(kit); assert.equal(it.on, false); it.step(1); assert.equal(it.on, true); assert.equal(scene.children.length, 1, 'one mesh, one draw call'); assert(!scene.children[0].visible, 'not before its picture'); await new Promise(r => setTimeout(r)); assert(scene.children[0].visible); assert(extra.length > 60);
  const spot = it.parts.get('toys').made.spots[0], out = []; it.near(spot.x, spot.z, out); assert.equal(out.length, 1); assert(out[0].run && out[0].label);
  const { THINGS } = await import('../public/ui/things-to-do.js');
  const { xz } = await import('../public/visit/places.js');
  const pins = THINGS.flatMap(([, rows]) => rows.flatMap(r => r[2] ?? [])).filter(p => p[3] === 'market-dongdaemun');
  const point = ([, lat, lon]) => xz(lat, lon);
  const [x, z] = point(pins[1]);
  const near = () => { const a = []; it.near(x, z, a); return a[0]; };
  Object.assign(__game.st.pos, { x, z }); const capsule = near();
  assert.equal(capsule.s, 'dongdaemun-capsule');
  const late = capsule.run(); __game.hour = 19; await late;
  it.step(.6); assert.equal(near().s, 'dongdaemun-hours');
  __game.hour = 13; it.step(.6);
  const left = near().run(); __game.st.pos.x += 2; await left;
  __game.st.pos.x = x; __game.st.tpFrom = []; await capsule.run();
  assert.deepEqual(paid, []);
  const one = near(); await Promise.all([one.run(), one.run()]); assert.deepEqual(paid, [R.CAPSULE.won]);
  __game.st.pos.x = 2597; __game.st.pos.z = -497; for (let i = 0; i < 4; i++) it.step(1); assert.deepEqual([...it.parts.keys()], ['cloth'], 'the far part is given back'); assert(collider.outdoorVisitors?.length > 20, 'merchants in the crowd');
  const [cx, cz] = point(pins[0]), cloth = []; it.near(cx, cz, cloth); assert.equal(cloth[0]?.s, 'dongdaemun-door');
  it.dispose(); assert.equal(scene.children.length, 0); assert.equal(extra.length, 0); assert(!collider.outdoorVisitors);
}

// ---- English for every line, no forbidden punctuation
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')), missing = [];
for (const f of fs.readdirSync(new URL('../public/markets/', import.meta.url)).filter(f => f.startsWith('dongdaemun') && f.endsWith('.js'))) {
  const src = fs.readFileSync(new URL('../public/markets/' + f, import.meta.url), 'utf8'); assert(!/[\u2013\u2014\u00b7]/.test(src), f);
  for (const m of src.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/\/\*\*.*?\*\//g, '').matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) if (!en[m[1]] && m[1] !== '남자') missing.push(m[1]);
}
assert.deepEqual(missing, [], 'lines without English');
console.log('market-dongdaemun: PASS');
