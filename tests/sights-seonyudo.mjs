// Seonyudo Park and Seonyugyo: rules of the water walk, the crossing and the hours; the bridge is one way without a hole from the levee road to the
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
import { decodeTerrainTile } from '../src/chunk-format.js';

{ // hours, walk, crossing
  assert.ok(!openAt(0) && !openAt(5.99) && openAt(6) && openAt(23.99)); assert.equal(STORY.length, N.WHEELS.length); assert.equal(clock(125.4), '2:05');
  let w = fresh(); for (let i = 0; i < 5; i++) { w = turned(w, i, 100 + i * 20); assert.equal(w.end, i === 4); } assert.ok(w.straight && w.time === 80); const v = turned(turned(fresh(), 0, 0), 0, 5); assert.ok(v.again && !v.end && v.done.length === 1);
  let q = fresh(); for (const i of [2, 0, 1, 4, 3]) q = turned(q, i, 1); assert.ok(q.end && !q.straight);
  let at = 0, yes; for (const s of [240, 200, 100, 7]) { [at, yes] = crossed(at, s, true); assert.ok(at === 1 && !yes); } assert.deepEqual(crossed(at, 3, true), [-1, true]); assert.deepEqual(crossed(1, 100, false), [0, false]); assert.deepEqual(crossed(0, 100, true), [0, false]);
}
// the real ground of the game under it
const tiles = {}, node = (i, j) => { const k = `${Math.floor(i / 100)}_${Math.floor(j / 100)}`, t = tiles[k] ||= decodeTerrainTile(fs.readFileSync(new URL(`../public/chunks/height_${k}.bin`, import.meta.url))), n = Math.round((j * 10 - t.z0) / t.cell) * t.n + Math.round((i * 10 - t.x0) / t.cell); return [t.heights[n], t.cover[n]]; };
const H = (x, z) => { const i = Math.floor(x / 10), j = Math.floor(z / 10), u = x / 10 - i, v = z / 10 - j; return (node(i, j)[0] * (1 - u) + node(i + 1, j)[0] * u) * (1 - v) + (node(i, j + 1)[0] * (1 - u) + node(i + 1, j + 1)[0] * u) * v; }, cover = (x, z) => node(Math.round(x / 10), Math.round(z / 10))[1];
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
{ const a = B(253); a[1] = H(a[0], a[2]); walk([a, B(230), B(97), B(43), B(-2), D(-3, -2.4), D(-59.9, 0), D(-59.9, 7.5), D(-59.9, 24)], 'levee road to the park'); }
{ const y = walk([B(200, 0), B(200, 24)], 'stairs of the river park'); assert.ok(y < 8); } { const y = walk([B(206, 0), B(206, -4.5), B(151, -4.5), B(150.5, -6.9), B(205, -6.9)], 'ramp of the river park'); assert.ok(y < 8.2); }
for (const s of [20, 70, 120, 180, 230]) for (const e of [-1, 1]) { const [x, , z] = B(s, e * 2.1), y = N.deckY(s), p = { x, y, z }; reg.push(p, .35, y + .5, y + .5, {}); assert.ok(Math.abs(N.alongBridge(p.x, p.z)[1]) < 2.05, `rail at ${s}`); }
for (const s of [40, 70, 100]) assert.ok(reg.ceil(...B(s).filter((_, i) => i !== 1), 3.2, 30) > 13, 'boats pass under the arch');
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
