// What other drivers do after a crash or a blast: public/traffic-ext/after-crash.js, with fake agents on a straight road.
// Run: node tests/after-crash.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createStreetEvents } from '../public/npc/street-events.js';
import { createAfterCrash, reaction, doorway, ring, way, slowTo, LINES, BODIES, LONGEST, CLEAR } from '../public/traffic-ext/after-crash.js';

// ---- choices
assert.equal(reaction({ f: 1.5, h: .6 }), 'go'); assert.equal(reaction({ f: 1.5, h: .1 }), 'wait');
assert.equal(reaction({ f: 5, h: .6 }), 'out'); assert.equal(reaction({ f: 5, h: .05 }), 'away');
assert.equal(reaction({ f: 5, h: .6, near: false }), 'stay'); assert.equal(reaction({ f: 5, h: .6, c: 0 }), 'stay', 'nobody gets out on an expressway');
assert.equal(reaction({ f: 12, h: .6, wanted: 3, h2: .3 }), 'stay'); assert.equal(reaction({ f: 12, h: .6, wanted: 3, h2: .8 }), 'run');
assert.equal(reaction({ f: 3, condition: 10 }), 'run', 'nobody photographs a burning car');
assert.deepEqual(way(0, 2), [1, 2]); assert.deepEqual(way(0, 6), [7, 6]);
assert.deepEqual(way(0, 2, [1, 0, 1, 1, 1, 1, 1, 1]), [7, 6, 5, 4, 3, 2], 'the long way when the short one is blocked');
assert.equal(way(0, 2, [1, 0, 1, 1, 1, 1, 0, 1]), null);
for (const [a, s] of ring(2.3, .9)) assert.ok(Math.abs(a) > 2.3 || Math.abs(s) > .9 + .5, 'every place is outside the body');
assert.ok(slowTo(0, 0) === 0 && slowTo(5, 10) > slowTo(5, 5));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const l of Object.values(LINES).flat()) assert.ok(en[l], 'no English for ' + l);

for (let t = 0; t <= 1; t += .01) for (const into of [false, true]) { const [o, k] = doorway(t, into); assert.ok(o >= 0 && o <= 1 && (k < .02 || k > .98 || o > .6)); }
assert.deepEqual(doorway(0), [0, 0]); assert.deepEqual(doorway(1), [0, 1]); assert.deepEqual(doorway(1, true), [0, 0]); assert.deepEqual(doorway(1, false, 1), [1, 1], 'who runs leaves it open');

// ---- a road along +z, 4 lanes without a median: u->v northbound, v->u the other way
const L = 400, edge = (id, u, v, z0, z1) => ({ id, u, v, L, c: 2, w: 13, ri: 0, el: -1, pts: [0, z0, 0, z1], cumLen: [0, L], dx0: 0, dz0: Math.sign(z1 - z0), dx1: 0, dz1: Math.sign(z1 - z0) });
function world({ lanes = [4.9], n = 1, gap = 9, mode = 'drive' } = {}) {
  const A = edge(0, 0, 1, 0, L), B = edge(1, 1, 0, L, 0), agents = [];
  const add = (e, s, lo, v = 0, more = {}) => {
    const d = e.dz0, motion = new Float64Array(14), ag = { edge: e, active: true, spawnN: 1, slot: agents.length, kind: 'sedan', model: 'sedan_c', len: 4.6, wid: 1.85, lo, lane: lo > 3 ? 1 : 0, maxSpeed: 13, condition: undefined, motion, ...more };
    motion[0] = s; motion[1] = v; motion[4] = -d * lo; motion[6] = d > 0 ? s : L - s; motion[8] = d; motion[9] = d > 0 ? 0 : Math.PI; agents.push(ag); return ag;
  };
  const car = { pos: new THREE.Vector3(-4.9, 0, 0), yaw: Math.PI, speed: 0 }, bodies = [];
  const events = createStreetEvents(() => W.t), uturns = new Map();
  const W = { t: 0, agents, A, B, add, car, uturns, events, G: { scene: new THREE.Scene(), traffic: { agents, graph: { edges: [A, B], nodes: [[0, 0, 0, [0]], [0, L, 0, [1]]] }, wanted: { level: 0, add() { W.wantedAdds = (W.wantedAdds || 0) + 1; } } }, st: { mode, pos: car.pos, car }, npc: { active: [], crowd: [] }, streamer: {}, fleet: {} } };
  const load = n => { bodies.push(n); n.foot = 0; n.height = 1.7; n.d = { obj: new THREE.Group(), step() {}, dispose() { n.gone = true; } }; return Promise.resolve(); };
  W.bodies = bodies;
  W.after = createAfterCrash({ THREE, G: () => W.G, uturns, events, load, dress: load, unseen: () => false });
  // the manager in short: free speed, maxSpeed, keep behind the car ahead, standing time
  W.step = (dt = 1 / 30) => {
    W.t += dt;
    for (const ag of agents) ag.maxSpeed = 13;
    W.after.update(dt);
    for (const ag of agents) {
      const m = ag.motion; if (!ag.active || ag.condition === 0) continue;
      if (ag.skid) { if (!ag.skid.hold && ag.skid.settle) ag.skid = null; continue; }
      if (m[2] > 0) { m[2] = Math.max(0, m[2] - dt); m[1] = 0; if (!m[2]) ag.sig = 0; continue; }
      if (uturns.has(ag)) continue;
      let sp = ag.maxSpeed;
      for (const q of agents) if (q !== ag && q.edge === ag.edge && Math.abs(q.lo - ag.lo) < 1.9) { const g = q.motion[0] - m[0] - (q.len + ag.len) / 2 - 1.6; if (q.motion[0] > m[0]) sp = Math.min(sp, Math.sqrt(6 * Math.max(0, g))); }
      m[1] += Math.max(-12 * dt, Math.min(2.6 * dt, sp - m[1])); m[0] += m[1] * dt; m[6] += m[8] * m[1] * dt;
      if (ag.hl && m[1] > 0) { const t = 5.3; ag.lo += Math.min(t - ag.lo, m[1] * .3 * dt); m[4] = -m[8] * ag.lo; }
    }
  };
  W.run = s => { for (let i = 0; i < s * 30; i++) W.step(); };
  return W;
}
const crash = (W, ag, f, mine = true) => { ag.skid = { vx: 0, vz: 0, height: 0, spin: 0, settle: 1 }; const m = ag.motion; W.after.hit(ag, f, mine, m[4], m[6] - m[8] * 4.5); };

// ---- a real hit: out, photographs, a word, back in, gone within a minute; never inside a car
{
  const W = world(); W.car.pos.set(-4.9, 0, 95.3);
  const door = [], sat = []; globalThis.__koopStreetDents = { hinge: () => [.89, .99], door(a, side, f) { assert.equal(a, ag); assert.equal(side, 0); door.push(f); return true; }, gone(a, on) { out = on; } }; let out = false;
  let ag; for (let k = 0; k < 40; k++) { ag = W.add(W.A, 100, 4.9); if (ag) { ag.slot = 40 + k; W.agents.length = 0; W.agents.push(ag); } crash(W, ag, 7.5); W.run(2); if (W.after.bodies.length) break; W.after.dispose(); ag.skid = null; }
  assert.equal(W.after.bodies.length, 1, 'the driver gets out after a real hit');
  assert.ok(ag.skid?.hold, 'the car stays where the crash left it');
  const said = new Set(); let acts = 0, inside = 0, jump = 0, last = null, t = 2;
  while (W.after.cases.size && t < 120) {
    W.step(); t += 1 / 30; const b = W.after.bodies[0]; if (!b?.o.visible) { last = null; continue; }
    if (b.seat > .02 && b.seat < .98) { sat.push(door.at(-1)); assert.ok(out && b.o.visible); }
    if (b.sayT > 0) said.add(b.say); if (b.act === 'photo') acts++;
    if (last) jump = Math.max(jump, Math.hypot(b.x - last[0], b.z - last[1])); last = [b.x, b.z];
    if (b.seat < .01) for (const c of [[ag.motion[4], ag.motion[6]], [W.car.pos.x, W.car.pos.z]]) if (Math.abs(b.x - c[0]) < .92 && Math.abs(b.z - c[1]) < 2.3) inside++;
  }
  assert.ok(acts > 90, 'photographs the damage'); assert.ok(said.size >= 4, 'has something to say: ' + [...said]);
  assert.ok(jump < .2, 'never jumps: ' + jump); assert.equal(inside, 0, 'never stands in a car');
  assert.ok(t < LONGEST + 20, 'over in about a minute: ' + t); assert.ok(W.bodies.every(n => n.closed), 'body handed back');
  delete globalThis.__koopStreetDents; assert.ok(sat.length > 30 && sat.every(f => f > .6), 'the door is open while the body passes: ' + Math.min(...sat));
  assert.equal(door.filter(f => f === 1).length > 1, true); assert.equal(door.filter(f => !f).length, 2, 'shut behind them, and again from the inside'); assert.equal(door.at(-1), 0);
  assert.equal(ag.skid, null); W.run(5); assert.ok(ag.motion[1] > 3, 'drives on'); assert.ok(!ag.hz);
  console.log(`[hit] ${t.toFixed(0)} s, ${[...said].join(' / ')}`);
}
// ---- the player drives off: a last word, back in at once. The player takes the car: no second driver inside
{
  const W = world(); W.car.pos.set(-4.9, 0, 95.3); let ag;
  for (let k = 0; k < 40; k++) { W.agents.length = 0; ag = W.add(W.A, 100, 4.9, 0, { slot: 60 + k }); crash(W, ag, 8); W.run(4); if (W.after.bodies.length) break; W.after.dispose(); }
  const left = W.after.cases.get(ag).t; W.car.speed = 12; W.car.pos.z -= 40; let s = 0; const said = new Set();
  while (W.after.cases.size && s++ < 900) { W.step(); const b = W.after.bodies[0]; if (b?.sayT > 0) said.add(b.say); }
  assert.ok(s < 600, 'goes home when the player leaves'); assert.ok(LINES.gone.some(l => said.has(l)), 'shouts after a hit and run'); assert.ok(left > 0);
  W.car.speed = 0; W.car.pos.z += 40;
  for (let k = 0; k < 40; k++) { W.agents.length = 0; ag = W.add(W.A, 100, 4.9, 0, { slot: 90 + k }); crash(W, ag, 8); W.run(4); if (W.after.bodies.length) break; W.after.dispose(); }
  assert.equal(W.after.take(ag), true); assert.equal(W.after.cases.size, 0); assert.equal(W.after.bodies.length, 1, 'the owner stays in the street'); W.run(3); assert.ok(!ag.hz);
}
// ---- many cars hit at once: never more than two bodies, all of them gone again
{
  const W = world(); W.car.pos.set(-4.9, 0, 100); let most = 0;
  for (let i = 0; i < 8; i++) crash(W, W.add(W.A, 60 + i * 9, i % 2 ? 1.6 : 4.9), 4 + i % 3, i % 2 === 0);
  for (let i = 0; i < 110 * 30; i++) { W.step(); most = Math.max(most, W.after.bodies.length); }
  assert.ok(most <= BODIES && most > 0); assert.equal(W.after.cases.size, 0, 'no permanent jam'); assert.equal(W.after.bodies.length, 0);
}
// ---- a light knock costs nobody more than a few seconds
{
  const W = world(); for (let i = 0; i < 6; i++) crash(W, W.add(W.A, 60 + i * 20, 1.6), 1.6); W.run(30); assert.equal(W.after.cases.size, 0); assert.equal(W.bodies.length, 0);
}
// ---- a burning car: the ones behind stop about 15 m short, the last one warns, and it does not last for ever
{
  const W = world(), fire = W.add(W.A, 200, 1.6, 0, { condition: 0 }); let on = true;
  globalThis.__koopWear = { recs: new Map([[fire, { ag: fire, wrecked: true, x: fire.motion[4], y: 0, z: 200 }]]), fx: null, fires: () => on ? [{ id: fire, x: fire.motion[4], y: 0, z: 200, strength: 1, length: 4.6 }] : [] };
  W.car.pos.set(30, 0, 200); const q = [150, 135, 120].map(s => W.add(W.A, s, 1.6, 11));
  W.run(9); const gap = 200 - q[0].motion[0] - 2.3;
  assert.ok(gap > CLEAR - 2 && gap < CLEAR + 5, 'keeps clear of the fire: ' + gap.toFixed(1)); assert.ok(q[2].hz && !q[1].hz, 'the last car of the queue has its hazards on');
  W.run(45); assert.ok(200 - q[0].motion[0] < CLEAR - 2, 'creeps on after a while'); on = false; globalThis.__koopWear.recs.clear(); W.run(3); assert.ok(q.every(a => !a.hz)); assert.equal(W.after.near.size, 0);
  globalThis.__koopWear = undefined;
}
// ---- a blast: those near it brake hard, some back off or turn round, nobody backs into anybody
{
  let rev = 0, turned = 0;
  for (let k = 0; k < 12; k++) {
    const W = world(), a = W.add(W.A, 180, 4.9, 11, { slot: 200 + k }), b = W.add(W.A, 155, 4.9, 11, { slot: 300 + k }); W.car.pos.set(40, 0, 200);
    W.events.post('blast', -4.9, 208); const z0 = [];
    for (let i = 0; i < 9 * 30; i++) { W.step(); if (i === 45) { z0.push(a.motion[1]); } assert.ok(a.motion[0] - b.motion[0] > 4.6 || W.uturns.has(a) || W.uturns.has(b), 'no contact'); }
    assert.equal(z0[0], 0, 'stands still within 1.5 s'); rev += W.after.stats.reversed; turned += W.after.stats.turned;
    for (const u of W.uturns.values()) assert.ok(u.p === W.B && Math.abs(u.b[6] + u.lo * W.B.dz0) < 1e-6 && Math.abs(u.b[7] - (L - u.s)) < 1e-6, 'lands in the lane of the other direction');
  }
  assert.ok(rev > 0 && turned > 0, `some reverse (${rev}), some turn (${turned})`);
  const W = world(), a = W.add(W.A, 180, 4.9, 11, { slot: 201 }); for (let i = 0; i < 6; i++) W.add(W.B, 180 + i * 7, 4.9, 9); W.events.post('blast', -4.9, 208); W.run(4); assert.equal(W.after.stats.turned, 0, 'not into oncoming traffic'); assert.ok(a);
}
// ---- quiet: next to nothing
{ const W = world(); for (let i = 0; i < 300; i++) W.add(W.A, i, 1.6); const t = performance.now(); for (let i = 0; i < 20000; i++) W.after.update(1 / 60); const us = (performance.now() - t) / 20; assert.ok(us < 20, us + ' us a frame'); assert.equal(W.after.near.size, 0); }
// ---- a parcel truck at the kerb: the driver carries a box to a door across the pavement, photographs it and drives on
{
  const W = world({ mode: 'walk' }), truck = (more = {}) => { const ag = W.add(W.A, 100, 5.3, 0, { kind: 'truck', len: 5.1, wid: 1.74, hc: 90, sig: 3, ...more }); ag.motion[2] = 30; return ag; };
  W.G.st.pos.set(-9, 0, 112); W.G.surfaceAt = x => x < -6.4 ? .15 : 0;
  W.G.streamer = { collider: { sidewalkAt: x => x < -6.4 && x > -11 ? .15 : -1e9, push(p, r) { if (p.x - r > -11) return false; p.x = -11 + r; return true; } } };
  const ag = truck(); let sat = 0, held = 0, high = 0, far = 0, t = 0, inside = 0, acts = new Set(), put = null; const box = () => W.G.scene.getObjectByName('parcel');
  while (t < 90 && (t < 2 || W.after.cases.size)) {
    W.step(); t += 1 / 30; const b = W.after.bodies[0]; if (!b) continue; assert.ok(W.after.bodies.length <= 1); acts.add(b.act); if (b.act === 'car_seat') sat = Math.max(sat, b.seat);
    if (b.box?.parent) { held++; high = Math.max(high, b.box.position.y); assert.ok(b.box.position.y > .1); if (b.act === 'photo') put = b.box.position.clone(); }
    far = Math.min(far, b.x); if (b.x < -11) inside++;
  }
  assert.ok(held > 200 && high > .9 && high < 1.4, `carried in both hands: ${held} ${high}`); assert.ok(far < -10 && !inside, 'up to the wall, not into it: ' + far);
  assert.ok(sat > .9, 'folds down onto the seat'); assert.ok(acts.has('photo') && Math.abs(put.y - .3) < .02 && put.x > -11 && put.x < -10.6, 'on the ground at the door: ' + put?.toArray());
  assert.ok(t > 25 && t < 70, 'takes ' + t); assert.equal(W.after.stats.parcels, 1); W.run(6); assert.ok(ag.motion[1] > 3, 'and drives on'); assert.equal(W.after.bodies.length, 0);
  ag.motion[2] = 30; ag.sig = 3; W.run(3); assert.equal(W.after.bodies.length, 0, 'once for each truck'); assert.ok(box()); W.after.dispose(); assert.equal(box(), undefined);
  console.log(`[parcel] ${t.toFixed(0)} s`);
  // the same with a scooter: its rider leaves the saddle empty, puts a paper bag down and rides on
  {
    const rest = globalThis.__koopRest, geometry = {};
    let requests = 0, ready = false;
    globalThis.__koopRest = { ...rest, whole(g, pending) {
      assert.equal(g, geometry);
      requests++;
      pending.push(Promise.resolve().then(() => { ready = true; }));
      return false;
    } };
    const im = { name: 'scooter_125', rIM: { geometry } }, bike = truck({ kind: 'meal', len: 1.9, wid: .75, im, slot: 7 }); bike.motion[2] = 40; let out = 0, bag = null, lid = 0, most = 0, early = false; const D = globalThis.__koopStreetDents; globalThis.__koopStreetDents = { ...D, hinge: () => null, gone() {}, wait: () => 0, door: (g, k, f) => { if (k === 'lid' && g === bike) { assert.ok(ready, 'the shape is back before the lid opens'); lid = f; most = Math.max(most, f); return true; } return false; } }; for (t = 0; t < 70 && !(out && !W.after.bodies.length); t += 1 / 30) {
      W.step(); await null; if (!(W.i = (W.i || 0) + 1) || W.i % 30 === 0) await new Promise(r => setTimeout(r, 1)); const b = W.after.bodies[0]; if (b?.o.visible) { out++; assert.ok(im.unseated?.has(7), 'nobody sits on it meanwhile'); } if (box()) { bag = box().geometry.parameters.width; if (!early && most < .99) early = true; } }
    if (rest) globalThis.__koopRest = rest; else delete globalThis.__koopRest;
    assert.equal(requests, 1, 'one prefetch per delivery');
    globalThis.__koopStreetDents = D; assert.ok(most === 1 && lid === 0 && !early, `the lid is up before the bag is out and shut afterwards: ${most} ${lid}`);
    assert.ok(out > 300 && bag < .3, `the rider was out for ${out} frames, bag ${bag}`); assert.ok(!im.unseated.has(7) && !bike.unseated, 'back in the saddle'); bike.active = false; W.run(1); for (const b of [box()]) b?.removeFromParent(); }
  W.agents.length = 0; W.G.streamer.collider.push = () => false; truck(); W.run(3); assert.equal(W.after.cases.size, 0, 'no wall, no errand'); W.after.dispose();
}
console.log('[PASS] drivers after a crash or a blast');
