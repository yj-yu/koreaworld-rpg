// Gwanghalluwon: hours and fees by the date, and a swing that only good timing carries up to the bell.
import assert from 'node:assert/strict';
import { ChunkCollider, pushWalker, walkSupport } from '../src/streamer.js';
import { game, mapped, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/gwanghallu/rules.js';
import { BOARD_AT, SWING } from '../public/visit/west/gwanghallu/build.js';
import { create } from '../public/visit/west/gwanghallu/index.js';

assert.ok(R.isOpen(12, 19.9) && !R.isOpen(12, 20) && R.isOpen(6, 20.5) && !R.isOpen(6, 7.9)); assert.equal(R.fee('2026-12-26', 14), 4000); assert.equal(R.fee('2026-12-26', 19), 0); assert.equal(R.fee('2027-01-01', 19), 4000);
/** pushes when `when(swing)` says so; the highest angle after s seconds, and whether the bell rang */
function ride(when, s = 60) { const w = R.createSwing(); let bell = null; for (let t = 0; t < s; t += 1 / 60) { if (when(w, t)) w.push(); if (w.step(1 / 60) === 'bell') bell ??= t; assert.ok(Math.abs(w.angle) <= R.LIMIT + 1e-9); } return { best: w.best, bell }; }
const good = ride(w => Math.abs(w.angle) < .1); assert.ok(good.bell > 8 && good.bell < 45, `bell after ${good.bell} s`); assert.ok(good.best <= R.LIMIT);
assert.ok(ride(() => false).best < .2, 'without a push it stays low'); assert.equal(ride((w, t) => Math.abs(w.speed) < .2 && t > 3).bell, null, 'pushing at the ends does not help'); assert.equal(ride(() => true, 40).bell, null, 'neither does hammering the key');
{ const w = R.createSwing(); w.angle = 1; let n = 0, t = 0; for (; n < 2; t += .005) if (w.step(.005) === 'turn') n++; assert.ok(t > R.period && t < R.period * 1.15, 'a wide swing takes a little longer than a small one'); }

for (const [x, z] of [SWING, [SWING[0], SWING[1] + 5], [SWING[0], SWING[1] - 5], BOARD_AT]) assert.ok((await mapped(x, z)).clear > 1.8, `free ground at ${x}, ${z}`);
const [x, z] = SWING;
const g = game({ x, z: z - 1, hour: 14 });
const coll = g.streamer.collider = new ChunkCollider(() => 0);
const v = await open('gwanghallu', create);
const feet = { x, y: 0, z: z + .8 };
pushWalker(coll, { pos: feet, onGround: true }, x, z - .8, 1.6);
assert.ok(Math.abs(feet.z - z - .8) < .001, 'walk under the crossbar');
function floorAt(x, z, y) {
  return walkSupport(coll, { pos: { x, z, y }, onGround: false }, x, z, 0, 0, -Infinity);
}
const beam = R.BOARD + R.ROPE + .16;
assert.equal(floorAt(x, z, 1.5), 0, 'no floor suspended below the beam');
assert.ok(Math.abs(floorAt(x, z, 7) - beam) < .001, 'crossbar catches a landing');
assert.equal(floorAt(x, z + .25, 7), 0, 'no invisible roof over the swing');
assert.equal(floorAt(x - 1.75, z, 7), R.POSTS, 'land on the post');
assert.ok(Math.abs(floorAt(x + 1.48, z, .25) - .14) < .001, 'stone base');
await v.press('그네 타기');
assert.ok(g.st.seat);
assert.equal(v.it.destination(), null, 'already riding');
const s = v.it.c, turn = dt => { g.st.seat?.(dt); v.run(dt, dt); }; let top = 0; for (let t = 0; t < 45 && g.st.seat; t += 1 / 30) { turn(1 / 30); top = Math.max(top, g.st.pos.y); if (Math.abs(g.st.pos.z - s.spot.z) < .35) await v.press('구르기'); }
assert.ok(top > 2.2, `${top.toFixed(2)} m up`); assert.ok(globalThis.__god.s.visit.gwanghallu.bells, 'the bell rang'); g.keys.add('KeyW'); for (let t = 0; t < 40 && g.st.seat; t += 1 / 30) turn(1 / 30); assert.equal(g.st.seat, null, 'back on the ground'); assert.ok(g.st.pos.y < .1 && globalThis.__god.s.visit.gwanghallu.best > 200); g.keys.clear();
// A hand action ends before the ride. A different citizen must not ride out
// the previous player's score or inherit a callback from that attempt.
await new Promise(resolve => setImmediate(resolve));
const { st } = g, first = globalThis.__god.s.visit.gwanghallu;
const xp = g.purse.xp;
let fun = 0;
g.life = { act: () => { fun++; } };
g.npc = { life: { n: { uuid: 'a' } } };
const climb = async () => {
  for (let i = 0; i < 185; i++) {
    turn(1 / 30);
    if (Math.abs(st.pos.z - s.spot.z) < .35) await v.press('구르기');
  }
};
await v.press('그네 타기');
await climb();
const oldSeat = st.seat, oldPush = v.offers().find(q => q.label.includes('구르기'));
g.npc.life = { n: { uuid: 'b' } };
globalThis.__god.s = {};
const here = st.pos.clone();
turn(1 / 30);
assert.equal(st.seat, null, 'a new citizen does not stay on the swing');
assert.deepEqual(st.pos, here);
assert.equal(first.rides, 1, 'keep the completed ride, discard the interruption');
v.go(...SWING);
await v.press('그네 타기');
oldSeat(.1);
oldPush.run();
assert.equal(st.pos.y, 0);
turn(1 / 30);
assert.equal(st.seat.doing.arg.dip, 0, 'a saved push cannot kick a later ride');
st.tpFrom = [];
v.go(SWING[0] + 10, SWING[1]);
v.run(1 / 30, 1 / 30);
assert.equal(st.seat, null, 'a local teleport cancels even for the same citizen');
assert.equal(st.pos.x, SWING[0] + 10);
assert.equal(fun, 0);
assert.equal(globalThis.__god.s.visit?.gwanghallu?.rides, undefined);
v.go(...SWING);
await v.press('그네 타기');
await climb();
g.keys.add('KeyW');
for (let i = 0; i < 1200 && st.seat; i++) turn(1 / 30);
g.keys.clear();
await new Promise(resolve => setImmediate(resolve));
assert.equal(st.seat, null);
assert.equal(globalThis.__god.s.visit.gwanghallu.rides, 1);
assert.equal(fun, 1);
assert.equal(g.purse.xp - xp, 50, 'only the new citizen’s own ride counts');
g.hour = 21; await v.press('그네'); assert.ok(g.said.at(-1).includes('20')); sound(v, 'gwanghallu'); console.log(`visit-west-gwanghallu ok: bell after ${good.bell.toFixed(0)} s, ${v.triangles} triangles`);
