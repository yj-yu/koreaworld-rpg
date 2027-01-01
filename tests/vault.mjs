// Climbing over fences, railings and low walls with the hands: what can be climbed, the way over it, and who gets the keys back.
import assert from 'node:assert/strict';
import { probe, path, createVault, HIGH, DROP } from '../public/interact/vault.js';
import { CONTACT_MOVES } from '../public/people/contact-moves.js';

// A wall across the way: from z0 to z1, h high. Behind it the ground may lie lower.
const wall = (z0, z1, h, behind = 0) => ({ solid: (x, z, y, r) => z > z0 - r && z < z1 + r && y < h, ground: (x, z) => (z > z1 ? behind : 0) });
const look = (w, reach = 1) => probe({ x: 0, y: 0, z: 0 }, 0, 1, reach, w.solid, w.ground);
{
  const o = look(wall(.6, .72, .93)); assert.ok(o && Math.abs(o.top - .93) < .06, `top ${o?.top}`); assert.ok(o.near > .45 && o.near < .65 && o.land.z > .72 + .3, 'lands clear of it');
  assert.ok(look(wall(.6, 1.2, .8)), 'a planter'); assert.ok(look(wall(.6, .7, 1.4)), 'chest high');
  assert.equal(look(wall(.6, .7, HIGH + .3)), null, 'too high'); assert.equal(look(wall(.6, .7, .3)), null, 'a kerb is only a jump'); assert.equal(look(wall(.6, 2.4, .8)), null, 'too thick');
  assert.equal(look(wall(2, 2.1, .9)), null, 'out of reach'); assert.equal(look(wall(.6, .7, .9, -DROP - 1)), null, 'a bridge railing with nothing behind it'); assert.equal(look(wall(.6, .7, .9, NaN)), null, 'water behind it');
  assert.ok(look(wall(.6, .7, .9, -.5)), 'a step down behind it'); const two = wall(.6, .7, .9); assert.equal(look({ ...two, solid: (x, z, y, r) => two.solid(x, z, y, r) || z > 1.05 }), null, 'no room behind it');
}
for (const run of [true, false]) {
  const o = { ...look(wall(.6, .72, .93, -.2)), from: { x: 0, y: 0, z: 0 }, run }; let last = path(o, 0); assert.ok(Math.abs(last.y) < 1e-6 && last.over < 1e-6); let peak = 0;
  for (let i = 1; i <= 100; i++) { const p = path(o, i / 100); assert.ok(p.z >= last.z && Math.abs(p.y - last.y) < .06, `no jolt at ${i}`); peak = Math.max(peak, p.y); last = p; }
  assert.ok(peak > .2 && peak < .5, `lift ${peak}`); assert.ok(Math.abs(last.y + .2) < 1e-6 && Math.abs(last.z - o.land.z) < 1e-6);
}
// ---- in play
const play = (w, { speed = 0, load = null, space = true } = {}) => {
  const vec = () => ({ x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }), st = { mode: 'walk', pos: vec(), yaw: 0, onGround: true, vy: 0 }, velVec = vec(), keys = new Set(space ? ['Space'] : []); velVec.z = speed;
  const coll = { push: (p, r, y) => { if (w.solid(p.x, p.z, y, r)) p.x += .1; } }, v = createVault({ st, keys, velVec, coll, G: () => ({ surfaceAt: w.ground, loose: { load } }) });
  v.step(); st.vy = 6; st.onGround = false; const took = v.step(); return { st, keys, velVec, v, took };
};
for (const speed of [0, 5]) {
  const t = play(wall(.6, .72, .93), { speed }); assert.ok(t.took && t.v.busy && t.st.seat && !t.keys.has('Space')); const d = t.st.seat.doing; assert.equal(d.do, 'vault'); assert.ok(Math.abs(d.at.hand.y - .93) < .06 && d.at.hand.z > .5 && d.at.hand.z < .8, 'the hand lies on it');
  let n = 0; while (t.st.seat && n++ < 200) t.st.seat(1 / 60); assert.ok(n > 25 && n < 120, `${n} frames`); assert.ok(!t.v.busy && t.st.onGround && t.st.pos.y === 0 && t.st.pos.z > 1); assert.equal(Math.round(t.velVec.z), speed, 'a run goes on');
}
assert.ok(!play(wall(.6, .72, .93), { load: {} }).took, 'not with a box in the arms'); assert.ok(!play(wall(.6, .72, .93), { space: false }).took); assert.ok(!play(wall(3, 3.1, .9)).took, 'an ordinary jump');
{ const t = play(wall(.6, .72, .93)); t.st.mode = 'fly'; assert.equal(t.st.seat(1 / 60), false); assert.ok(!t.st.seat && !t.v.busy, 'something else takes over at once'); }
assert.ok(CONTACT_MOVES.includes('vault'));
console.log('vault ok');
