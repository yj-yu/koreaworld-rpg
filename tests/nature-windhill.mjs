// The footbridge of Wind Hill in Seoul Forest: a floor without gaps from end to end, railings, room below, and leaning over the deer.
// Run: node tests/nature-windhill.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as W from '../public/nature/windhill.js';
import * as S from '../public/sights/windhill.js';
import { sculpt } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} and ${b}`);

// places along the way and back
for (let s = .5; s < W.LENGTH; s += 3.7) for (const v of [-.9, 0, .9]) { const [x, z] = W.along(s, v), q = W.onBridge(x, z); assert.ok(q, `off the floor at ${s}`); if (Math.abs(s - 84.5) > 2) { near(q[0], s, .01, 'metres along'); near(q[1], v, .01, 'metres to the side'); } }
assert.equal(W.onBridge(...W.along(50, 2)), null); near(W.LENGTH, 538.4, .5, 'length');
for (let i = 1; i < W.LEVEL.length; i++) { const [a, p] = W.LEVEL[i - 1], [b, q] = W.LEVEL[i]; assert.ok(Math.abs(q - p) / (b - a) < .11, `too steep from ${a} to ${b} m`); }

// build everything on flat ground
const H = () => 10, env = { H, free: () => true, low: false, bare: true, winter: true }, all = W.sites(null, 4850, 2650, 1e4), floors = [], solids = []; assert.equal(new Set(all.map(s => s.k)).size, all.length); assert.deepEqual(all.map(s => s.k), W.sites(null, 4850, 2650, 1e4).map(s => s.k));
let tris = 0; for (const s of all) {
  const o = { far: sculpt(), near: sculpt(), coll: [], text() {}, solid(x, z, r, top) { solids.push([x, z, r, top]); }, path(x, z, y, yaw, P, hw, rail) { const fx = Math.cos(yaw), fz = -Math.sin(yaw); assert.ok(rail >= 1.1, 'a railing one cannot step over'); for (const { t, parts } of strip(P, hw, rail)) for (const p of parts) floors.push({ x: x + fx * t, z: z + fz * t, y, fx, fz, p }); } };
  for (const _ of W.build(s, env, o)); const nf = o.far.tris, nn = o.near.tris; for (const d of [o.far.done(), o.near.done()]) assert.ok(d.p.every(Number.isFinite), s.k); assert.ok(nf + nn < 1000, `${s.k}: ${nf + nn} triangles`); if (Math.hypot(s.x - 5030, s.z - 2562) - s.r < W.R) tris += nf + (Math.hypot(s.x - 5030, s.z - 2562) - s.r < W.FINE ? nn : 0);
}
assert.ok(tris < 4200, `${tris} triangles from over the deer`);

// the floor: found everywhere between the railings, at the height of the way, and closed by a railing on both sides
const over = (x, z, guard) => floors.filter(f => !!f.p.guard === guard).map(f => { const dx = x - f.x, dz = z - f.z, u = dx * f.fx + dz * f.fz, v = -dx * f.fz + dz * f.fx, xs = f.p.pts.map(q => q[0]), zs = f.p.pts.map(q => q[1]), [, a, , b] = f.p.rise; if (v < Math.min(...xs) || v > Math.max(...xs) || u < Math.min(...zs) || u > Math.max(...zs)) return null; const [u0, , u1] = [f.p.rise[0], 0, f.p.rise[2]]; return f.y + a + (b - a) * Math.max(0, Math.min(1, (u - u0) / (u1 - u0))); }).filter(y => y !== null);
for (const v of [-.8, 0, .8]) { let last = null; for (let s = .1; s < W.LENGTH - .1; s += .25) { const y = Math.max(...over(...W.along(s, v), false)); near(y, W.levelAt(s), .08, `floor at ${s.toFixed(1)} m, ${v} m aside`); if (last !== null) assert.ok(Math.abs(y - last) < .12, `a step of ${(y - last).toFixed(2)} m at ${s.toFixed(1)} m`); last = y; } }
for (const e of [1, -1]) for (let s = .1; s < W.LENGTH - .1; s += .5) if (Math.abs(s - 84.5) > .6) assert.ok(over(...W.along(s, e * W.HALF), true).length, `no railing at ${s.toFixed(1)} m`);

// piers end below the floor and leave the lanes of the riverside road free (metres along the bridge, height of the lanes: map of the game)
for (const [x, z, r, top] of solids) { const q = W.onBridge(x, z); if (q) assert.ok(top < W.levelAt(q[0]) - .4, `something stands in the way ${q[0].toFixed(1)} m along`); }
for (const [a, b, y] of [[345, 353, 18.9], [377, 389, 17.3], [405, 421, 12.8]]) { for (const p of W.PIERS) assert.ok(p < a - 1 || p > b + 1, `a pier in the lanes at ${p} m`); for (const s of [a, b]) assert.ok(W.levelAt(s) - .62 - y > 4.3, `only ${(W.levelAt(s) - .62 - y).toFixed(2)} m over the lanes at ${s} m`); }

// the visit: lean over the deer, wait, step back; the game gets everything back
assert.ok(S.bridgeOpen(5.5) && S.bridgeOpen(12) && !S.bridgeOpen(5) && !S.bridgeOpen(21.5));
const st = { pos: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, mode: 'walk', seat: null, camDist: 6, camPitch: .2, camYaw: 0, yaw: 0, walkPhase: 0 }, keys = new Set(), said = [], xp = [], bag = {}, herd = { D: [] };
const g = { keys, velVec: { set() {} }, surfaceAt: () => 17.8, heightAt: () => 17.8, hands: { do: () => Promise.resolve(), stop() {} }, avatar: { sit() {} } }, ctx = { G: () => g, st, foot: true, hour: 12, get P() { return st.pos; }, say: (t, o) => said.push(t.replace(/\{(\w+)\}/g, (_, k) => o[k])), tr: t => t, cue: () => ({ stop() {} }), save: k => bag[k] ||= {}, keep() {}, xp: (n, why) => xp.push(why), scene: { userData: { sights: { all: [{ id: 'seoulsup', made: { herd } }] } } } };
const v = S.create(ctx), cards = () => { const o = []; v.near(st.pos.x, st.pos.z, o); return o; }, go = (s, y) => { const [x, z] = W.along(s); st.pos.set(x, y ?? W.levelAt(s), z); }, step = t => { for (let i = 0; i < t * 20 && st.seat; i++) st.seat(.05); };
go(200); assert.equal(cards().length, 0); go(60, 16); assert.equal(cards().length, 0, 'nothing to lean on for somebody below the bridge'); ctx.hour = 23; go(60); assert.match(cards()[0].label, /5시 30분/); ctx.hour = 12;
cards()[0].run(); assert.ok(st.seat); step(3); near(st.pos.y, W.levelAt(60), .01, 'height at the railing'); assert.equal(xp.length, 0, 'no deer, no reward');
herd.D = [0, 1, 2].map(i => ({ i, mode: 'visit', x: st.pos.x + i, z: st.pos.z + 5, head: -.5 })); step(2); assert.equal(xp.length, 2); assert.match(said.at(-1), /3마리/); step(5); assert.equal(xp.length, 2, 'once only');
assert.equal(cards()[0].label, '난간에서 물러나기'); keys.add('KeyW'); step(1); keys.clear(); assert.ok(!st.seat && st.camDist === 6 && st.camPitch === .2 && !v.act, 'walking on ends it'); assert.ok(W.onBridge(st.pos.x, st.pos.z));
st.pos.set(W.SEAT[0], 17.8, W.SEAT[1]); cards().find(c => /바람 듣기/.test(c.label)).run(); step(17); assert.equal(xp.length, 3); cards()[0].run(); assert.ok(!st.seat); v.dispose();

// others on the bridge: between the railings, no jumps, nobody inside somebody who stands at the railing, gone when it is closed
assert.equal(S.crowd(23, 5), 0); assert.equal(S.crowd(18, 5), S.MOST); assert.ok(S.crowd(12, 12, true) < 4); let stood = 0;
for (let t = 0, was = []; t < 2600; t += .5) {
  const now = Array.from({ length: S.MOST }, (_, i) => S.walker(i, t));
  now.forEach((w, i) => { assert.ok(w.s > 1 && w.s < W.LENGTH - 1 && Math.abs(w.v) < .85, `walker ${i} off the floor`); const o = was[i]; if (o) assert.ok(Math.abs(w.s - o.s) < .8 && Math.abs(w.v - o.v) < (o.dir === w.dir ? .5 : 1), `walker ${i} jumps at ${t} s: ${JSON.stringify([o, w])}`); if (w.still) { stood++; assert.ok(w.s > S.DEER[0] && w.s < S.DEER[1]); if (w.turn === 1) now.forEach((q, j) => j === i || assert.ok(Math.hypot(q.s - w.s, q.v - w.v) > .5, `walker ${j} walks into ${i} at the railing`)); } }); was = now;
}
assert.ok(stood > 200, 'some stop over the deer'); assert.ok(S.clear(60, .42, 60, .8) < -.7 && S.clear(60, .42, 66, .8) === .42, 'they walk round the player');

// English for every line the player can see
const src = fs.readFileSync(new URL('../public/sights/windhill.js', import.meta.url), 'utf8'), lines = [...src.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1]), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url))), miss = lines.filter(t => !(t in en)); if (miss.length) console.log('no English yet:', JSON.stringify(miss, null, 1));
console.log(`windhill ok: ${W.LENGTH.toFixed(0)} m, ${all.length} sites, ${tris} triangles from over the deer`);
