// Pedal boats on the Han (public/sights/pedalo*.js): seasons and hours, motion, bumps, time trial, tow, triangles, solid parts, and a whole ride with a small stand-in for the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import * as R from '../public/sights/pedalo-core.js';
import * as M from '../public/sights/pedalo-shapes.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';
const D = JSON.parse(fs.readFileSync(new URL('../public/data/sights/pedalo.json', import.meta.url))), by = Object.fromEntries(D.places.map(p => [p.id, p])), { hypot, abs, PI, sin, cos } = Math;

// ---- hours and seasons
assert.equal(R.state(by.yeouido, 'duck', 12, 14).why, 'rest'); assert.equal(R.state(by.yeouido, 'duck', 12, 14).month, 3); assert.equal(R.state(by.yeouido, 'duck', 2, 14).month, 3);
assert(R.state(by.yeouido, 'duck', 7, 14).open); assert.equal(R.state(by.yeouido, 'duck', 7, 7).why, 'early'); assert.equal(R.state(by.yeouido, 'duck', 7, 19.8).why, 'late');
assert(R.state(by.ttukseom, 'duck', 12, 14).open, 'Ttukseom keeps winter hours'); assert(!R.state(by.ttukseom, 'duck', 12, 10.5).open); assert(R.state(by.ttukseom, 'duck', 7, 22).open); assert(!R.state(by.ttukseom, 'duck', 7, 23).open);
assert.equal(R.state(by.ttukseom, 'kayak', 5, 14).why, 'season'); assert(R.state(by.ttukseom, 'kayak', 7, 14).open); assert.equal(R.state(by.jamsil, 'kayak', 7, 14).why, 'none');

// ---- motion
const go = (b, s, o) => { for (let t = 0; t < s; t += 1 / 30) R.step(b, 1 / 30, o); return b; };
{ const a = go(R.fresh(), 2, { go: 1 }).v, b = go(R.fresh(), 14, { go: 1 }), h = go(R.fresh(), 14, { go: 1, run: true }).v; assert(a < 1 && b.v > 1.2 && b.v < 1.4, 'heavy: speed comes slowly'); assert(h > 1.8 && h < 2.1);
  const v = b.v, z = b.z; go(b, 2, {}); assert(b.v > v * .5 && b.z > z + 1, 'glides on'); go(b, 30, {}); assert(b.v < .05); }
{ const l = go(R.fresh(), 8, { go: 1, turn: 1 }), r = go(R.fresh(), 8, { go: 1, turn: -1 }); assert(l.yaw > .8 && r.yaw < -.8 && l.x > 0 && r.x < 0, 'left is left'); const d = go(R.fresh(), 10, { flow: [-.14, 0] }); assert(abs(d.x + 1.4) < .05 && d.v === 0, 'the river carries it'); }
{ const c = go(R.fresh(), 5, { sea: .15 }), q = go(R.fresh(), 5, {}); let a = 0, b = 0; for (let i = 0; i < 300; i++) { R.step(c, 1 / 30, { sea: .15 }); R.step(q, 1 / 30, {}); a = Math.max(a, abs(c.roll)); b = Math.max(b, abs(q.roll)); assert(c.y > -.11 && abs(c.roll) <= .13); } assert(a > b * 3, 'boat waves rock it'); }
assert(R.waves(8, 30) > R.waves(8, 120) && R.waves(.5, 10) === 0);
// the floor stays above the water at the worst roll, at the feet and at the edge of the cockpit
assert(R.SEAT.duck[1] - .055 - .13 * .3 > .03);

// ---- every place: frame, area, bumps, trial, tow
for (const p of D.places) {
  const F = R.frame(p), o = F.out(3, 7); assert(abs(F.side(o.x, o.z) - 3) < 1e-9 && abs(F.ahead(o.x, o.z) - 7) < 1e-9);
  const [s0, s1, a0, a1] = p.area, [bs, ba] = R.BERTH.duck; assert(s0 < bs && bs + 1 < s1 && ba > a0 - .5, p.id + ' berth inside the area'); for (const [s, a] of p.course) assert(s > s0 + 4 && s < s1 - 4 && a > a0 + 10 && a < a1 - 4, p.id);
  { const q = F.out(bs, ba + 5), b = R.fresh(q.x, q.z, F.yaw); let hit = 0; for (let t = 0; t < 120; t += 1 / 30) { R.step(b, 1 / 30, { go: 1, run: true, flow: p.flow }); hit = Math.max(hit, R.fence(b, F, p, .95)); assert(F.ahead(b.x, b.z) < a1 && F.side(b.x, b.z) > s0 && F.side(b.x, b.z) < s1, 'stays inside'); } assert(hit > .5); }
  // somebody steers round the course
  const q = F.out(bs, ba + 5), b = R.fresh(q.x, q.z, F.yaw), T = R.trial(); let t = 0, end = 0; const seen = [];
  for (; t < 240 && !end; t += 1 / 30) { const c = p.course[T.next % 3], w = F.out(c[0] + 2.4, c[1]), e = R.wrap(Math.atan2(w.x - b.x, w.z - b.z) - b.yaw); R.step(b, 1 / 30, { go: 1, run: true, turn: Math.max(-1, Math.min(1, e * 2)), flow: p.flow }); R.fence(b, F, p, .95); const s = F.side(b.x, b.z), a = F.ahead(b.x, b.z); if (R.rearm(T, s, a, p.course)) { const ev = R.lap(T, 1 / 30, s, a, p.course); if (ev) seen.push(ev); if (ev === 'end') end = T.done; } }
  assert.deepEqual(seen, ['go', 'mark', 'mark', 'end'], p.id); assert(end > 25 && end < 110, `${p.id} lap ${end}`); assert(!R.rearm(T, ...p.course[0], p.course), 'leave the buoy first');
  const h = F.out(bs, 13); let n = 0; while (!R.tow(b, 1 / 30, h) && n < 3000) n++; assert(n < 2400, p.id + ' towed home');
  // triangles: jetty and one boat together
  const S = sculpt(), m = M.scene(S, p, 5.5), Z = sculpt(); M.scene(Z, p, 5.5, { cover: true }); const f = sculpt(); M.duck(f, M.LOOKS[0], true); const one = f.tris; assert(m.berth < m.kayak && m.kayak <= m.end); assert(S.tris + one < 8000, `${p.id} ${S.tris} + ${one}`); assert(Z.tris < 5000); const d = S.done(); assert(d.p.every(Number.isFinite) && one > 1800);
}

// ---- walking: the way from the bank to the boats is free, the edges are not
{ const reg = solidsOf({}), p = by.ttukseom, F = R.frame(p), b = reg.add(R.solids(p, 5.5 - .0)), out = {}; reg.move(b, F.x, R.WATER, F.z, F.fx, F.fz);
  const at = (s, a) => { const o = F.out(s, a); return { x: o.x, z: o.z }; };
  for (const [s, a] of [[0, -17], [0, -9], [0, -1], [0, 1.5], [2.2, 2.4], [6.8, 2.3], R.STEP.duck, R.STEP.kayak, [4.3, 2.45]]) { const q = at(s, a), y = reg.topOf(b, q.x, q.z, 99); assert(y > R.WATER + .4, `floor ${s} ${a}`); assert(!reg.push(q, .35, y + .5, y, out), `free ${s} ${a}`); }
  const q = at(4.3, 1); assert(reg.push(q, .35, R.WATER + 1, R.WATER + .5, out), 'the hut is solid'); }

// ---- a whole ride with a stand-in for the game
globalThis.document = { baseURI: 'http://x/', createElement: () => ({ style: {}, setAttribute() {}, remove() { this.gone = true; } }), body: { append() {} } }; globalThis.fetch = async () => ({ json: async () => structuredClone(D) });
class Obj { constructor(g) { this.geometry = g; this.position = { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); }, copy(p) { Object.assign(this, { x: p.x, y: p.y, z: p.z }); } }; this.rotation = { set(x, y, z) { Object.assign(this, { x, y, z }); } }; } }
const told = [], cues = [], keys = new Set(), saved = {}, scene = { list: new Set(), add(o) { this.list.add(o); }, remove(o) { this.list.delete(o); } }; let won = 100000, xp = 0;
const st = { pos: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, mode: 'walk', yaw: 0, camYaw: 0, camPitch: .3, lastMouse: 0, vy: 0, onGround: true, seat: null }, coll = {}, g = { st, keys, THREE: { DynamicDrawUsage: 1 }, heightAt: () => 5.5, streamer: { collider: coll }, velVec: { set() {} }, ensureQuests: async () => ({ addWon: n => { won += n; } }) }; globalThis.__game = g;
const mesh = (S, name) => { const d = S.done(), o = new Obj({ dispose() { this.gone = true; }, setDrawRange(a, n) { this.range = [a, n]; }, boundingSphere: {}, attributes: { position: { array: d.p, count: d.n, setUsage() {} } } }); o.name = name; return o; };
const ctx = { G: () => g, scene, sculpt, mesh, st, tr: (s, o) => o ? s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m) : s, say: (s, o) => told.push(ctx.tr(s, o)), cue: n => cues.push(n), save: id => saved[id] ||= {}, keep() {}, xp: async n => { xp += n; }, pay: async n => won >= n && (won -= n, true), month: 7, hour: 15, get foot() { return st.mode === 'walk' && !st.seat; } };
const P = await (await import('../public/sights/pedalo.js')).create(ctx), F = R.frame(by.ttukseom), stand = (s, a) => { const o = F.out(s, a); st.pos.set(o.x, R.WATER + .5, o.z); }, cand = () => { const o = []; P.near(st.pos.x, st.pos.z, o); return o.sort((a, b) => a.d - b.d)[0]; }, run = (s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) { st.seat?.(dt); P.tick(dt, st.pos); } };
st.pos.set(0, 5, 0); run(1); assert.equal(scene.list.size, 0, 'nothing drawn far away'); stand(...R.STEP.duck); run(1); assert.equal(scene.list.size, 2); let c = cand(); assert.match(c.label, /25,000/);
// A prompt captured before opening is information, never a payment authorisation.
for (const kind of ['duck', 'kayak']) {
  stand(...R.STEP[kind]); ctx.hour = 7;
  const notice = cand();
  assert.match(notice.label, /영업/);
  ctx.hour = 15;
  await notice.run();
  assert.equal(won, 100000, 'the displayed hours had no price');
  assert(!P.ride && !st.seat);
  assert.match(cand().label, /원/);
}
stand(...R.STEP.duck);
won = 100; await c.run(); assert(!P.ride && won === 100, 'no money, no boat'); won = 100000; await c.run(); assert.equal(won, 75000); assert(P.ride && st.seat); await c.run(); assert.equal(won, 75000, 'pays once');
run(5); assert.equal(P.ride.phase, 'free'); assert(abs(st.pos.y - R.WATER - R.SEAT.duck[1]) < .1); assert.equal(st.seat.doing.do, 'pedalo'); keys.add('KeyW'); run(22); keys.clear(); assert(P.ride.b.v > 1); assert(hypot(st.pos.x - F.out(...R.STEP.duck).x, st.pos.z - F.out(...R.STEP.duck).z) > 10); assert(cues.includes('gear'));
c = cand(); assert.match(c.label, /구조정/); await c.run(); assert.equal(P.ride.phase, 'tow'); run(60); assert(!P.ride && !st.seat, 'back on the jetty'); assert(abs(st.pos.y - R.WATER - .5) < 1e-6 && hypot(st.pos.x - F.out(...R.STEP.duck).x, st.pos.z - F.out(...R.STEP.duck).z) < .1); assert(xp >= 20);
// time up
P.force({ month: 7, hour: 15, rent: 6 }); run(1); await cand().run(); run(5); keys.add('KeyW'); run(8); keys.clear(); assert.equal(P.ride.phase, 'tow'); assert(told.some(s => /30분이 다/.test(s))); run(80); assert(!P.ride);
// docking by hand, with the kayak
P.force({ month: 7, hour: 15 }); stand(...R.STEP.kayak); run(1); won = 100000; await cand().run(); assert.equal(won, 90000); run(5); assert.equal(st.seat.doing.do, 'pedalo_kayak'); c = cand(); assert.match(c.label, /내리기/); await c.run(); run(8); assert(!P.ride && !st.seat);
// something else takes the player away: nothing stays behind
stand(...R.STEP.duck); run(1); await cand().run(); run(5); st.mode = 'fly'; run(.2); assert(!P.ride && st.seat === null); st.mode = 'walk';
const { movers } = await import('../public/app-ext/scene-movers.js'); assert(!movers().update.of, 'the shared list of boats is as it was');
// winter: Yeouido lies under covers
P.force({ month: 12, hour: 15 }); { const Y = R.frame(by.yeouido), o = Y.out(...R.STEP.duck); st.pos.set(o.x, R.WATER + .5, o.z); } run(1); assert.equal(scene.list.size, 1); c = cand(); assert.match(c.label, /겨울 휴장, 3월/); const before = won; await c.run(); assert(!P.ride && won === before && /3월에/.test(told.at(-1)));
P.leave(); assert.equal(scene.list.size, 0); assert.equal(solidsOf(coll).list.length, 0);
console.log('sights-pedalo ok');
