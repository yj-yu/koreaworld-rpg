// Gwangjang Market: hours, where goods, gates, merchants and guests stand, one payment for each purchase, and nothing left behind after leaving.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BAYS, CARTS, BEEF, STALLS, GATES, TRADES, room, FOOD, YUKHOE, DONUT, stateOf, showing, out, front, gateFrame, strips, stroll } from '../public/markets/gwangjang-plan.js';
import { join as shapes, place } from '../public/markets/gwangjang-kit.js';
import { SIGNS, hung, written } from '../public/markets/gwangjang-signs.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { create, walkable, footprints, staff, guests } from '../public/markets/gwangjang.js';
import { makeKit } from '../public/visit/kit.js';
import { interruptVisitors } from '../public/lib/visitor.js';

// ---- hours: shops 9 to 18 but not on Sundays, food 9 to 23 every day
assert.deepEqual([[8.9, 1], [9, 1], [17.9, 6], [18, 6], [12, 0], [22.9, 0], [23, 3], [3, 3]].map(([h, d]) => stateOf(h, d)), [0, 2, 2, 1, 1, 1, 0, 0]);

// ---- places
const flat = () => 0, gates = GATES.map(gateFrame), hit = (list, x, z) => list.some(({ pts: p }) => { let inside = false; for (let i = 0, j = 6; i < 8; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside; return inside; });
const open = footprints(2, flat, gates), food = footprints(1, flat, gates), shut = footprints(0, flat, gates);
assert.ok(open.length > food.length && food.length > shut.length, 'goods are taken in when the shops shut');
for (const b of BAYS) {
  assert.ok(TRADES[b[4]], b[4]); const f = front(b); assert.ok(f.x1 - f.x0 > 1 && f.man + .3 < b[3] / 2, 'room for goods and a merchant');
  assert.ok(!f.deep || room(b) - f.deep > .55, 'the goods of ' + b.slice(0, 2) + ' leave a way past the stalls'); if (f.staffed) assert.ok(room(b) > 1.3);
}
for (const g of gates) for (const a of [-1.2, 0, 1.2]) for (const b of [-1, 0, 1]) assert.ok(!hit(open, ...out(g.at, a, b)), 'the gates are open');
for (const [i, b] of BEEF.entries()) assert.ok(!hit(open, ...out(b, .05, 1.44)), 'one can step up to counter ' + i);
const { STALLS: LANE_STALLS } = await import('../public/visit/gwangjang.js'); assert.equal(STALLS.length, LANE_STALLS.length, 'every stall of the food lane has its cover');

// ---- people: everybody stands free, nobody works in a shut shop, the same people on every device
for (const state of [1, 2]) {
  const men = staff(state, flat), folk = guests(state, flat), solid = state === 2 ? open : food;
  assert.equal(new Set(men.map(q => q.id)).size, men.length); for (const q of men) if (q.id[0] === 'c') assert.ok(CARTS.some(c => { const a = q.x - c[0], b = q.z - c[1]; return Math.abs(b * Math.cos(c[2]) + a * Math.sin(c[2])) < .2; }), q.id + ' stands inside the ring of the stall'); else assert.ok(!hit(solid, q.x, q.z), q.id + ' stands in the goods');
  assert.deepEqual(folk, guests(state, flat)); for (const q of folk) if (q.mode === 'stand') assert.ok(!hit(solid, q.x, q.z), q.id);
  assert.ok(folk.every(q => q.age >= 20));
}
const manned = BAYS.filter(b => front(b).staffed), at2 = n => staff(n, flat).filter(q => q.id[0] === 'b').length; assert.ok(manned.length > 100); assert.equal(at2(2), manned.length); assert.equal(at2(1), manned.filter(b => FOOD.has(b[4])).length); assert.equal(staff(0, flat).length + guests(0, flat).length, 0);

// ---- people who stroll: on free ground, along the strip, never through goods, benches or stalls
{ const S = strips(walkable(open)), seen = new Set(); assert.ok(S.length > 3); for (let i = 0; i < 60; i++) for (let t = 0; t < 120; t += 7) { const q = stroll(S, i, 1.8e9 + t), r = stroll(S, i, 1.8e9 + t + .1); assert.ok(!hit(open, q.x, q.z), `stroller ${i} walks through goods at ${q.x}, ${q.z}`); assert.ok(Math.hypot(q.x - r.x, q.z - r.z) < .25, 'nobody jumps'); seen.add(q.walk); } assert.equal(seen.size, 2, 'they walk and they stop'); assert.equal(strips(() => false).length, 0); }

// ---- the shapes: whole, small enough for 16 bit indices, and everything the plan sets down exists and stays in its own metres
const glb = readFileSync(new URL('../public/models/markets/gwangjang.glb', import.meta.url)), webp = readFileSync(new URL('../public/models/markets/gwangjang.webp', import.meta.url));
{ await MeshoptDecoder.ready; const n = glb.readUInt32LE(12), k = shapes(JSON.parse(glb.subarray(20, 20 + n)), glb.subarray(28 + n), MeshoptDecoder); assert.ok(k.points < 65536 && k.index instanceof Uint16Array); assert.ok(k.index.every(i => i < k.points)); assert.ok(glb.length + webp.length < 1.4e6, 'download');
  const items = place(k, flat); assert.ok(items.length > 700); for (const e of items) { assert.ok(k.parts[e.k], e.k); assert.ok([e.x, e.y, e.z, e.yaw].every(Number.isFinite), e.k); }
  for (const [name, p] of Object.entries(k.parts)) { assert.ok(p.count > 0 && p.count % 3 === 0, name); if (/^(silk|fabric|bedding|curtain|vintage|dried|candy|banchan|fruit|trim|yukhoe|pancake|gimbap|donut)\d/.test(name)) assert.ok(p.max[2] < (name.endsWith('_flat') ? .5 : 1.1) && p.min[0] > -2.4 && p.max[0] < 2.4, name + ' stays in front of its shop'); }
  }

// ---- signs: one over every shop, real names, nobody's telephone number, everything written stays on its board and is no bigger than the board
{ const S = hung(), seen = new Map(); for (const q of S) for (const i of q.bays) { assert.ok(!seen.has(i), `two signs over bay ${i}`); seen.set(i, q.s[1]); } assert.equal(seen.size, BAYS.length, 'a sign over every shop');
  assert.ok(new Set(seen.values()).size > 170, 'names'); assert.ok(SIGNS.filter(s => s[4].seen).length > 40, 'read in pictures');
  const all = written(flat); assert.deepEqual(all, written(flat)); assert.ok(all.every(e => [e.x, e.y, e.z, e.yaw, e.w].every(Number.isFinite)));
  for (const e of all) for (const [kind, ...p] of e.parts) { const text = kind === 'print' || kind === 'raise', [u, v, w, h] = text ? p.slice(1) : p; assert.ok(['box', 'band', 'print', 'raise'].includes(kind) && p.every(x => x !== undefined && !Number.isNaN(x)), kind);
    if (text) { for (const n of p[0].match(/\d{3,4}-\d{4}/g) || []) assert.match(n, /^000-/, p[0]); assert.ok(!/01\d-|02-/.test(p[0])); }
    assert.ok(Math.abs(u) + w / 2 < e.w / 2 + .03 && Math.abs(v) + h / 2 < e.h / 2 + .03, `${p[0]} leaves its board ${e.w} x ${e.h}: ${[u, v, w, h]}`); } }

// ---- buying, sitting, eating
const old = [globalThis.__game, globalThis.__god, globalThis.document, globalThis.setTimeout, globalThis.fetch, globalThis.createImageBitmap], canvas = new Proxy({ measureText: () => ({ width: 10 }) }, { get: (o, k) => o[k] ?? (() => ({})) });
const none = { style: {}, classList: { toggle() {}, add() {}, remove() {} } };
const scene = new THREE.Scene(), pos = new THREE.Vector3(), extra = [], keys = new Set(), st = { pos, mode: 'walk', yaw: 0, walkPhase: 0 }, collider = { extra }; let won = 100000, bills = [], held = null, gate = null;
const wallet = { stats: () => ({ won }), addWon: n => { won += n; bills.push(-n); }, addXp() {} };
try {
  const speech = new Set(), styles = new Map();
  let shut_ = 0; globalThis.fetch = async u => ({ ok: true, arrayBuffer: async () => glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), blob: async () => webp }); globalThis.createImageBitmap = async () => ({ width: 2048, height: 1024, close() { shut_++; } });
  globalThis.document = { baseURI: 'http://localhost/', getElementById: id => styles.get(id), head: { append: e => styles.set(e.id, e) }, body: { append: e => speech.add(e) }, createElement: () => ({ ...none, style: {}, offsetWidth: 9, offsetHeight: 9, getContext: () => canvas, setAttribute() {}, remove() { speech.delete(this); } }) };
  globalThis.window = globalThis; globalThis.innerWidth ??= 800; globalThis.innerHeight ??= 600; globalThis.__god = { s: {}, sv() {} }; globalThis.setTimeout = (f, ms) => ms === 4 ? queueMicrotask(f) : old[3](f, ms);
  const g = globalThis.__game = { st, keys, scene, hour: 12, weekday: 1, clockH: () => g.hour, camera: new THREE.PerspectiveCamera(), streetlights: { glow: 0 }, streamer: { collider }, heightAt: () => 0, surfaceAt: () => 0, hands: { carry: n => { held = n; } }, ensureQuests: () => gate?.promise ?? Promise.resolve(wallet) };
  await import('../public/street/encounters.js');
  const K = makeKit({ THREE, scene, place: { id: 'market-gwangjang' } }), m = await create(K), run = (s, dt = .1) => { for (let t = 0; t < s; t += dt) { m.step(dt); st.seat?.(dt); } }, list = () => { const o = []; m.near(pos.x, pos.z, o); return o; }, at = p => { pos.set(p[0], 0, p[1]); run(1); };
  // a shop: look first, then pay once, also when the key is pressed twice
  const shop = BAYS.findIndex(b => b[4] === 'silk' && front(b).staffed), b = BAYS[shop], [thing, price] = showing('silk', shop); at(out(b, front(b).man - .5, 1.3)); assert.equal(m.state.state, 2); assert.equal(extra.length, open.length);
  assert.ok(collider.outdoorVisitors?.some(q => q.y === 0), 'merchants stand near the player');
  await list()[0].run(); assert.deepEqual(bills, []); { const e = list()[0]; await Promise.all([e.run(), e.run()]); } assert.deepEqual(bills.splice(0), [price]); assert.equal(K.kept.bought[thing], 1);
  // carried off while the purse opens: nothing is paid
  await list()[0].run(); gate = Promise.withResolvers(); { const p = list()[0].run(); interruptVisitors(st); gate.resolve(wallet); await p; } gate = null; assert.deepEqual(bills, []);
  // the doughnut: held, four bites, then gone
  const d = BAYS.findIndex(q => q[4] === 'donut' && front(q).staffed); at(out(BAYS[d], front(BAYS[d]).man - .5, 1.3)); await list()[0].run(); assert.deepEqual(bills.splice(0), [DONUT.won]); assert.equal(held, 'hold_at');
  for (let i = 0; i < DONUT.bites; i++) { const e = list(); assert.equal(e.length, 1); e[0].run(); run(2); } assert.equal(held, null); assert.equal(K.kept.donut, 1);
  // raw beef: sit down, order, eat it up, get up
  at(out(BEEF[1], .05, 1.5)); list()[0].run(); run(6); assert.ok(st.seat?.on, 'seated'); { const e = list()[0]; await Promise.all([e.run(), e.run()]); } assert.deepEqual(bills.splice(0), [YUKHOE.won]); run(7);
  for (let i = 0; i < YUKHOE.bites; i++) { const e = list(); assert.equal(e.length, 1, 'bite ' + i); e[0].run(); run(3); } assert.equal(K.kept.yukhoe, 1); keys.add('KeyS'); run(2); keys.clear(); assert.equal(st.seat, null);
  won = 0; list()[0].run(); run(6); await list()[0].run(); assert.deepEqual(bills, []); assert.equal(m.state.meal, null); // an empty purse
  keys.add('KeyS'); run(2); keys.clear();
  // Sunday and night: only a word about the hours
  g.weekday = 0; at(out(b, front(b).man - .5, 1.3)); assert.equal(m.state.state, 1); await list()[0].run(); g.hour = 23.5; run(1); assert.equal(m.state.state, 0); assert.equal(extra.length, shut.length); assert.ok(!collider.outdoorVisitors, 'nobody works at night'); await list()[0].run(); assert.deepEqual(bills, []);
  g.hour = 12; g.weekday = 1; g.streetlights.glow = 1; run(1); assert.ok(g.streetlights.areaFronts.has('market-gwangjang-lanes'));
  m.dispose(); K.clear(); assert.equal(extra.length, 0); assert.equal(scene.children.length, 0); assert.equal(shut_, 1, 'the picture is given back'); assert.ok(!collider.outdoorVisitors); assert.equal(speech.size, 0); assert.equal(g.streetlights.areaFronts.size, 0);
} finally { [globalThis.__game, globalThis.__god, globalThis.document, globalThis.setTimeout, globalThis.fetch, globalThis.createImageBitmap] = old; }
console.log('market-gwangjang ok');
