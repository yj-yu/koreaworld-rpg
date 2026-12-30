// Seonyudo Park and Seonyugyo: rules of the water walk, the crossing and the hours; the bridge is one way without a hole from Yangpyeong-dong to the
// view deck and down to the park and to the river park, with rails that hold; triangle budgets. Run: node tests/sights-seonyudo.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import * as N from '../public/nature/seonyudo.js';
import * as THREE from 'three';
import { createHands } from '../public/interact/hands.js';
import { create, openAt, fresh, turned, crossed, clock, STORY } from '../public/sights/seonyudo.js';
import { decodeSurfaceTile } from '../src/streamer.js';
import { setHanRiverData } from '../src/hanriver.js';
import { surface } from '../scripts/lib/han-meter.mjs';

{ // hours, walk, crossing
  assert.ok(!openAt(0) && !openAt(5.99) && openAt(6) && openAt(23.99)); assert.equal(STORY.length, N.WHEELS.length); assert.equal(clock(125.4), '2:05');
  let w = fresh(); for (let i = 0; i < 5; i++) { w = turned(w, i, 100 + i * 20); assert.equal(w.end, i === 4); } assert.ok(w.straight && w.time === 80); const v = turned(turned(fresh(), 0, 0), 0, 5); assert.ok(v.again && !v.end && v.done.length === 1);
  let q = fresh(); for (const i of [2, 0, 1, 4, 3]) q = turned(q, i, 1); assert.ok(q.end && !q.straight);
  let at = 0, yes; for (const s of [240, 200, 100, 7]) { [at, yes] = crossed(at, s, true); assert.ok(at === 1 && !yes); } assert.deepEqual(crossed(at, 3, true), [-1, true]); assert.deepEqual(crossed(1, 100, false), [0, false]); assert.deepEqual(crossed(0, 100, true), [0, false]);
}
// Use the runtime triangles on both banks, including the 1 m survey layer.
setHanRiverData(JSON.parse(fs.readFileSync(new URL('../public/data/han-river.json', import.meta.url))));
const tiles = new Map();
function ground(x, z) {
  const key = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(key)) tiles.set(key, decodeSurfaceTile(fs.readFileSync(new URL('../public/chunks/height_' + key + '.bin', import.meta.url))));
  return tiles.get(key);
}
const H = (x, z) => surface(ground(x, z), x, z);
function cover(x, z) {
  const t = ground(x, z);
  return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
}
const env = { H, cover, free: () => true, road: () => null, bare: true, winter: true }, L = N.load(), reg = createSolids(), coll = []; let most = 0, sum = 0;
assert.equal(new Set(L.map(s => s.k)).size, L.length); assert.deepEqual(L.map(s => [s.k, s.x, s.z]), N.load().map(s => [s.k, s.x, s.z]));
for (const s of L) {
  const o = { far: sculpt(), near: sculpt(), text() {}, solid(x, z, r, top) { coll.push([x, z, r, top, s.t]); }, path(x, z, y, yaw, P, hw, rail) { const fx = Math.cos(yaw), fz = -Math.sin(yaw); for (const { t, parts } of strip(P, hw, rail)) reg.move(reg.add(parts), x + fx * t, y, z + fz * t, fx, fz); } };
  for (const _ of N.build(s, env, o)); const t = o.far.tris + o.near.tris; assert.ok(t < 2900, `${s.k}: ${t} triangles`); most = Math.max(most, t); sum += t;
}
const big = N.structure(sculpt(), -7059, 2522).tris; assert.ok(big < 6000, `bridge ${big}`);
const walk = (pts, name) => { let y = pts[0][1]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.ceil(l / .1); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[2] + (b[2] - a[2]) * k / n, h = Math.max(reg.top(x, z, y + .5), H(x, z) <= y + .5 ? H(x, z) : -1e9); assert.ok(Math.abs(h - y) < .32, `${name}: from ${y.toFixed(2)} to ${h.toFixed(2)} at ${x.toFixed(1)}, ${z.toFixed(1)}`); y = h;
    const p = { x, y, z }, out = {}; reg.push(p, .35, y + .5, y + .5, out); assert.ok(Math.hypot(p.x - x, p.z - z) < .02, `${name}: pushed at ${x.toFixed(1)}, ${z.toFixed(1)}`); for (const [cx, cz, r, top, t] of coll) if (y < top - .05 && Math.abs(cx - x) < r + .3 && Math.abs(cz - z) < r + .3) assert.fail(`${name}: a solid of ${t} at ${x.toFixed(1)}, ${z.toFixed(1)}`); } } return y; };
const B = (s, x = 0, y = N.DECK) => { const [X, Z] = N.bp(s, x); return [X, y, Z]; }, D = (t, x, y = N.DECK) => { const [X, Z] = N.dp(t, x); return [X, y, Z]; };
{ const a = B(368), b = B(N.END, 0, N.deckY(N.END)); a[1] = H(a[0], a[2]); walk([a, B(N.FOOT_S[0], 0, N.FOOT_S[1]), b, B(N.CLIMB[1], 0, N.deckY(N.END)), B(N.CLIMB[0]), B(97), B(43), B(-2), D(-3, -2.4), D(-59.9, 0), D(-59.9, 7.5), D(-59.9, 24)], 'levee road to the park'); }
{ const y = walk([B(200, 0), B(200, 24)], 'stairs of the river park'); assert.ok(y < 8); } { const y = walk([B(206, 0), B(206, -4.5), B(151, -4.5), B(150.5, -6.9), B(205, -6.9)], 'ramp of the river park'); assert.ok(y < 8.2); }
for (const s of [20, 70, 120, 180, 230, 262, 300, 340]) for (const e of [-1, 1]) { const [x, , z] = B(s, e * 2.1), y = N.deckY(s), p = { x, y, z }; reg.push(p, .35, y + .5, y + .5, {}); assert.ok(Math.abs(N.alongBridge(p.x, p.z)[1]) < 2.05, `rail at ${s}`); }
for (const s of [40, 70, 100]) assert.ok(reg.ceil(...B(s).filter((_, i) => i !== 1), 3.2, 30) > 13, 'boats pass under the arch');
// Olympic-daero and Nodeul-ro pass under it: 4.3 m free below the beam (1.25 m deep) at both edges of every roadway, and no pier stands on one
for (const [a, b] of [[253.8, 274.2], [279, 300], [322, 334], [337.5, 350.3]]) { for (const s of [a, b]) for (const x of [-3, 0, 3]) { const [X, , Z] = B(s, x); assert.ok(N.deckY(s) - 1.25 - H(X, Z) > 4.3, `road under the bridge at ${s}: ${(N.deckY(s) - 1.25 - H(X, Z)).toFixed(2)} m`); } }
for (const [x, z] of N.WHEELS) assert.ok(cover(x, z) !== 3); console.log(`[PASS] seonyudo: ${L.length} sites, at most ${most}, ${sum} in all; bridge ${big} triangles; both banks, stairs and ramp walk through`);
{ // The old hand and completion notice must not affect another visit, even at the same wheel.
  const timers = new Map(), schedule = globalThis.setTimeout, clear = globalThis.clearTimeout;
  let seq = 0; globalThis.setTimeout = fn => (timers.set(++seq, fn), seq); globalThis.clearTimeout = id => timers.delete(id);
  try {
    const P = new THREE.Vector3(), scene = new THREE.Scene(), calls = [], messages = [], xp = [], cues = [], saved = {};
    const st = { pos: P, mode: 'walk', seat: null, onGround: true };
    const g = { heightAt: H, hands: { do: (_, p, o) => new Promise(done => calls.push({ touch: o.touch, done })) } };
    const v = create({ THREE, scene, st, P, sculpt, G: () => g, hour: 12, foot: true, tr: s => s, save: () => saved, keep() {},
      say: s => messages.push(s), xp: n => xp.push(n), cue: n => cues.push(n) });
    const at = i => { const q = N.wheelSpot(N.WHEELS[i]); P.set(q.x, H(q.x, q.z), q.z); v.tick(.05, P); };
    const begin = i => { at(i); const job = v.turn(i); return { job, ...calls.shift() }; };
    const complete = async i => { const b = begin(i); b.touch(); b.done(true); await b.job; };
    const a = begin(0); a.touch();
    const buf = v.mesh.geometry.attributes.position, start = buf.updateRanges[0].start;
    assert(buf.array.subarray(start).some(x => x !== 0)); v.leave();
    P.set(0, 0, 0); v.tick(.05, P); assert(buf.array.subarray(start).every(x => !x), 'no previous wheel when re-entering from the bridge');
    const b = begin(0), before = cues.length; a.touch(); a.done(true); await a.job;
    assert.equal(cues.length, before); assert.equal(messages.length, 0); assert.deepEqual(v.walk.done, []);
    b.touch(); b.done(true); await b.job; assert.equal(messages.length, 1);
    for (let i = 1; i < N.WHEELS.length; i++) await complete(i);
    assert(v.walk.end); assert.deepEqual(xp, [80]); assert.equal(timers.size, 1);
    const old = [...timers.values()][0]; v.leave(); assert.equal(timers.size, 0);
    await complete(1); const count = messages.length; old();
    assert.deepEqual(v.walk.done, [1]); assert.equal(messages.length, count);
    g.hands = createHands({ st, keys: new Set(), velVec: new THREE.Vector3() });
    at(2); const touch = v.turn(2); assert(g.hands.busy); v.leave(); await touch;
    assert(!g.hands.busy && !st.seat); assert.equal(scene.children.length, 0); v.dispose();
  } finally { globalThis.setTimeout = schedule; globalThis.clearTimeout = clear; }
}
console.log('[PASS] seonyudo interrupted hand and delayed completion');

{ // Walk the two levels and their approaches on the real height tiles in both directions.
  const frame = (x, z, a, b) => (u, v) => {
    const r = Math.hypot(a, b), X = x + (u * a - v * b) / r, Z = z + (u * b + v * a) / r;
    return [X, H(X, Z), Z];
  };
  const time = frame(-6958.4, 2484.3, .8413, .5406), lily = frame(-6877.4, 2518.8, .8432, .5376);
  const pure = frame(-6725.5, 2637.6, .5437, -.8393), theatre = frame(-6992.4, 2500.6, 23.9, 1.9);
  const court = frame(-6823.975, 2584.425, .8413, .5406);
  const deck = ([x, , z]) => reg.top(x, z, 20);
  const across = (name, ...pts) => { walk(pts, name); walk(pts.reverse(), name); };
  across('Time Garden stairs and upper deck', time(-6, 15.7), time(86.1, 15.7));
  // Every streamed part must meet the same deck, including the former 20 cm opening.
  const upper = deck(time(42.9, 15.7));
  assert.ok(upper > 13.8 && upper < 13.85);
  for (let u = 2.01; u < 2 + 11 * (41 / 6); u += .25) assert.ok(Math.abs(deck(time(u, 15.7)) - upper) < .001, 'Walk joint at ' + u);
  across('under the upper deck', time(4.7, 10.5), time(4.7, 15.7), time(75, 15.7), time(75, 20));
  for (let u = 4; u < 77; u++) {
    const [x, y, z] = time(u, 15.7), clearance = reg.ceil(x, z, y + .5, 20) - y;
    assert.ok(clearance > 2.6 && clearance < 3.5);
  }
  across('garden lane', time(1.5, 8.55), time(83.5, 8.55));
  across('filter walk', lily(-3.4, 28.2), lily(47.4, 28.2));
  across('filter crosswalk', lily(22.3, 14.6), lily(22.3, 42.5));
  across('open junction', lily(22.3, 14.6), lily(22.3, 28.2), lily(46.9, 28.2));
  across('water walk', lily(0, 14.8), lily(44, 14.8));
  across('purification walk', pure(-4.1, 9.7), pure(45.7, 9.7));
  assert.ok(deck(lily(22.3, 28.2)) > 8.5 && deck(pure(36, 9.7)) > deck(pure(1, 9.7)) + .5);
  across('footbridge in the tank', theatre(0, -21.9), theatre(0, 21.9));
  const stage = deck(theatre(0, 0));
  assert.ok(Math.abs(stage - theatre(0, 0)[1] - 2.75) < .001);
  across('theatre west entrance', theatre(-1.25, 0), theatre(-1.25, -6.8), theatre(-11.5, -8.3));
  across('theatre east entrance', theatre(11.6, 8.3), theatre(7.6, 6.9), theatre(4, 1.6), theatre(-1.15, 1.6));
  assert.ok(walk([theatre(-1.25, 0), theatre(-9.6, 0)], 'audience stairs') > 9.5);
  for (const [F, u, v, width] of [[time, 25, 15.7, 2.66], [lily, 9, 28.2, .68], [pure, 14, 9.7, .66]]) {
    const y = deck(F(u, v));
    for (const e of [-1, 1]) {
      const [x, , z] = F(u, v + e * (width - .045)), p = { x, z };
      assert.ok(reg.push(p, .35, y + .5, y + .5, {}), 'both rails hold');
    }
  }
  const bigParks = await import('../public/nature/big-parks.js');
  const data = await bigParks.load({ json: async f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url))) });
  const site = data.find(s => s.kind === 'columns');
  assert.ok(Math.hypot(site.x + 6823.975, site.z - 2584.425) < .2, 'clear-water tank at the Story Hall');
  const run = (m, s, bare, solids = [], low = false) => {
    const out = { far: sculpt(), near: sculpt(), text() {}, path() {}, solid(x, z, r, top) { solids.push([x, z, r, top, s.kind]); } };
    for (const _ of m.build(s, { ...env, bare, winter: bare, low }, out));
    const parts = [out.far.done(), out.near.done()];
    for (const g of parts) assert.ok(g.p.every(Number.isFinite));
    for (const g of parts) {
      if (s.kind !== 'columns' || bare) { assert.equal(g.u, undefined); continue; }
      assert.equal(g.u.length, g.n * 2);
      for (let j = 0; j < g.n; j += 3) {
        const u = [0, 1, 2].map(l => g.u[(j + l) * 2]);
        assert.ok(Math.max(...u) - Math.min(...u) < 21500, 'one continuous projection per face');
        assert.equal(g.k[j * 4 + 2], 64);
        assert.ok(g.u[j * 2 + 1] < 62000);
      }
    }
    return (parts[0].n + parts[1].n) / 3;
  };
  assert.ok(run(bigParks, site, true) < 6000 && run(bigParks, site, false, coll) < 6000);
  const courtSite = L.find(s => s.t === 'court');
  assert.ok(run(bigParks, site, false, [], true) + run(N, courtSite, false) < 5000, 'low pool holds the whole court');
  assert.equal(coll.filter(c => c[4] === 'columns').length, 24);
  across('ivy court', court(-20, -7.15), court(15, -7.15), court(15, 17));
  across('between ivy columns', court(-13.25, -7.15), court(-13.25, 17));
  assert.ok(walk([court(-20, -11.65), court(18.6, -11.65)], 'ramp beside court') > 10.8);
  for (const [x, z, yaw] of N.WHEELS) {
    const at = d => { const a = x + Math.sin(yaw) * d, b = z + Math.cos(yaw) * d; return [a, H(a, b), b]; };
    walk([at(1.5), at(.8)], 'reach the wheel');
  }
  for (const s of L.filter(s => ['lily', 'planks', 'time', 'pure', 'court', 'drum', 'wheel'].includes(s.t))) {
    assert.ok(s.r + .55 * N.FINE > 18, 'even on low, details can appear');
    const t = run(N, s, false);
    assert.ok(t > 0 && t < 2900, s.k + ' summer triangles ' + t);
  }
  console.log('[PASS] Seonyudo gardens, tank rows, court ramp, wheel approaches and paths on both levels');
}

// The retired clear water reservoir is open to the sky. Its rows of
// planted columns replace exactly one generic building in either LOD.
{
  const { mk } = await import('../public/structs/road-structs.js');
  const { WORKER_TABLES } = await import('../src/worker-tables.js');
  const { decodeChunk } = await import('../src/chunk-decode.js');
  const { readWoods } = await import('../public/nature/park-woods.js');
  const bytes = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
  const { buildings } = decodeChunk(bytes('chunks/c_-14_5.bin'));
  const save = globalThis.self;
  try {
    globalThis.self = { postMessage() {} };
    const road = mk({ tables: WORKER_TABLES, structs: bytes('data/road-structures.bin') });
    for (const coll of [[], false]) {
      const skipped = buildings.filter(b => road.pr('-14,5', b.pts, null, null, coll, b));
      assert.equal(skipped.length, 1);
      const [b] = skipped;
      assert.ok(Math.abs(b.pts[0] + 6798.9) < .02 && Math.abs(b.pts[1] - 2581.7) < .02);
      assert.ok(!road.pr('-13,5', b.pts, null, null, coll, b));
    }
  } finally {
    if (save === undefined) delete globalThis.self;
    else globalThis.self = save;
  }
  const { inflateSync } = await import('node:zlib');
  const woods = readWoods(new Uint8Array(inflateSync(bytes('data/nature/park-woods.bin'))).buffer);
  for (const [i, j, k] of [[-28, 10, 39], [-28, 10, 72], [-27, 10, 486]]) {
    assert.equal(woods.get(i + ',' + j)[k >> 3] & 1 << (k & 7), 0, 'tree inside a water garden path');
  }
}
