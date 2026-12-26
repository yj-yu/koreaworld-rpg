#!/usr/bin/env node
// The player's fist on the unnamed walkers of the far crowd (public/npc/ambient-fight.js), and the one list every other kind of person in the
// street joins (public/life/blow.js): who is offered, who runs, who hits back, who falls, and that they go on with their walk afterwards.
// node tests/ambient-fight.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';
import { createWalkerFights } from '../public/npc/ambient-fight.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { brave, RUN, BACK, ENOUGH } from '../public/npc/street-reacts.js';
import { ADULT, reachable, within, push } from '../public/life/blow.js';

const chain = (pts, c = 2) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
const ring = [chain([-60, -60, 60, -60], 4), chain([60, -60, 60, 60], 4), chain([60, 60, -60, 60], 4), chain([-60, 60, -60, -60], 4)];
ring.forEach((c, i) => { const n = ring[(i + 1) % 4]; c.n1.push([n, 0, false]); n.n0.push([c, 1, false]); });
const dt = 1 / 30, ages = s => [12, 35, 35, 35, 70][s % 5];

function world(seed) {
  let T = 0; const street = createStreetEvents(() => T), sim = createAmbientSim(80, ambRand(seed), 0), health = {}, said = [], down = [], P = { x: 0, z: 0, hp: 100, quiet: 0 };
  const E = { street, nets: [{ chs: ring }], px: 0, pz: 0, ok: () => true, density: () => .2, ground: () => 0, seen: () => true, walk: () => true, red: () => false, trio: 0, pairs: .3, tcap: 0, age: i => ages(sim.seed[i]) };
  const F = sim.fights = createWalkerFights(sim, {
    foe: { get x() { return P.x; }, get z() { return P.z; }, on: () => P.hp > 0, quiet: () => P.quiet, hit(h) { P.hp -= h; } },
    hp: k => health[k] ?? 100, hurt: (k, h) => (health[k] = Math.max(0, (health[k] ?? 100) - h)), fell: (i, f) => { f.k = 1; down.push(i); f.down = () => true; }, scare: (x, z, y) => street.post('shock', x, z, { y, who: 'fist-fight' }),
    bubble: (o, at) => { if (at && o.last !== o.say) said.push(o.last = o.say); } });
  const w = { sim, F, P, health, said, down, step(sec, each) { for (let k = 0; k < sec * 30; k++) { T += dt; P.quiet += dt; sim.frame(dt, E); each?.(k); } } };
  w.stand = i => { P.x = sim.x[i] + 1; P.z = sim.z[i]; };
  w.offered = i => { const out = []; F.offer(p => out.push(p), P); return out.find(p => p.ref === 'w' + sim.seed[i]); };
  w.punch = (i, h = 12) => { P.quiet = 0; const o = w.offered(i); if (!o) return false; const dx = o.x - P.x, dz = o.z - P.z, L = Math.hypot(dx, dz) || 1; return o.hit(h, dx / L, dz / L); };
  w.pick = f => { for (let i = 0; i < sim.N; i++) if (sim.ch[i] && sim.fade[i] >= 1 && sim.st[i] === sim.STATES.WALK && f(i)) return i; assert.fail('nobody like that'); };
  w.step(30); assert.ok(sim.live > 20, `people on the pavement (${sim.live})`); return w;
}
const bold = (w, i, want) => sim35(w, i) && brave(w.sim.seed[i], 35) === want, sim35 = (w, i) => w.sim.ageOf(i) === 35;

{ // every grown-up in reach is offered, no child
  const w = world(3); let grown = 0, young = 0;
  for (let i = 0; i < w.sim.N; i++) { if (!w.sim.ch[i] || w.sim.fade[i] <= .5) continue; w.stand(i); const o = w.offered(i); if (w.sim.ageOf(i) < ADULT) { assert.ok(!o); young++; } else { assert.ok(o); grown++; } }
  assert.ok(grown > 15 && young > 2, `${grown} grown-ups, ${young} children`);
}
{ // the timid reel, cry out and run, then go on with their walk
  const w = world(10), i = w.pick(i => bold(w, i, false)), seed = w.sim.seed[i]; w.stand(i); const x0 = w.sim.x[i], z0 = w.sim.z[i];
  assert.equal(w.punch(i), 'hit'); assert.equal(w.F.list.get(i).ph, 'reel'); assert.ok(w.F.knock(i).hard > .3); assert.equal(w.health['walker-' + (seed >>> 0)], 88);
  w.step(.3); assert.ok(w.sim.x[i] < x0 - .05, 'pushed away from the fist'); let jump = 0, fast = 0, px = w.sim.x[i], pz = w.sim.z[i];
  w.step(5, () => { if (w.sim.seed[i] !== seed) return; jump = Math.max(jump, Math.hypot(w.sim.x[i] - px, w.sim.z[i] - pz)); fast = Math.max(fast, w.sim.v[i]); px = w.sim.x[i]; pz = w.sim.z[i]; });
  assert.ok(RUN.some(s => w.said.includes(s))); assert.ok(fast > 2.5, `runs (${fast.toFixed(1)} m/s)`); assert.ok(jump < .35, `no jump (${jump.toFixed(2)} m)`); assert.ok(Math.hypot(px - x0, pz - z0) > 5, 'gets away');
  assert.equal(w.P.hp, 100); w.step(60); assert.equal(w.F.size, 0, 'nothing is left over');
}
{ // nearly everybody who is hit gets away, those who walked with somebody as well: the companion runs too and is not in their way
  let n = 0, slow = 0; for (let q = 10; q < 24; q++) { const w = world(q); let c = 0; for (let i = 0; i < w.sim.N && c < 3; i++) { if (!w.sim.ch[i] || w.sim.fade[i] < 1 || w.sim.st[i] !== w.sim.STATES.WALK || !bold(w, i, false)) continue;
    c++; n++; w.stand(i); const x = w.sim.x[i], z = w.sim.z[i]; w.punch(i); w.step(5); if (Math.hypot(w.sim.x[i] - x, w.sim.z[i] - z) < 3) slow++; } }
  assert.ok(n > 30 && slow <= n * .12, `${slow} of ${n} still beside the player after 5 s`);
}
{ // the bold put their fists up, come after the player and hit back; badly hurt, some have had enough; when it is over they walk on
  const w = world(5), i = w.pick(i => bold(w, i, true)), seed = w.sim.seed[i]; w.stand(i); w.punch(i); assert.equal(w.F.list.get(i).ph, 'fight'); assert.equal(w.F.act(i).name, 'guard');
  w.step(6, () => { w.P.quiet = 0; }); assert.ok(w.P.hp < 100 && w.P.hp > 40, `hits back (${w.P.hp})`); assert.ok(BACK.some(s => w.said.includes(s)));
  w.P.hp = 100; w.P.x += 4; w.step(2.5, () => { w.P.quiet = 0; }); assert.ok(Math.hypot(w.sim.x[i] - w.P.x, w.sim.z[i] - w.P.z) < 1.4, 'comes after the player');
  w.P.hp = 0; w.step(8); assert.notEqual(w.F.list.get(i)?.ph, 'fight', 'nobody beats somebody who is down'); const x = w.sim.x[i], z = w.sim.z[i]; w.step(6); assert.ok(w.sim.seed[i] !== seed || Math.hypot(w.sim.x[i] - x, w.sim.z[i] - z) > 2, 'walks on');
}
{ // beaten until they drop: they lie there and cannot be hit again. A new walker in the same place is somebody else
  const w = world(6), i = w.pick(i => bold(w, i, false)); w.stand(i); const o = w.offered(i); let r; for (let n = 0; n < 9 && (r = o.hit(12, -1, 0)) === 'hit'; n++);
  assert.equal(r, 'down'); assert.deepEqual(w.down, [i]); assert.ok(w.sim.falls.has(i)); assert.ok(!w.F.list.has(i)); assert.ok(!w.offered(i)); assert.equal(o.hit(12, -1, 0), false);
  w.sim.seed[i] += 1; w.sim.falls.delete(i); assert.equal(o.hit(12, -1, 0), false, 'the blow meant for the one before does not land on the next');
}
{ // walkers with somebody: the companion goes on alone, and clearing the street leaves nothing behind
  const w = world(7), i = w.pick(i => sim35(w, i) && w.sim.mate[i] >= 0), m = w.sim.mate[i]; w.stand(i); w.punch(i); assert.equal(w.sim.mate[i], -1); assert.notEqual(w.sim.mate[m], i); w.sim.clear(); assert.equal(w.F.size, 0);
}
{ // the shared list
  const off = reachable((add, P) => { add({ ref: 'a', x: P.x + 1, z: P.z }); add({ ref: 'b', x: P.x + 9, z: P.z }); }); assert.deepEqual(within({ x: 5, z: 5 }).map(p => p.ref), ['a']); off(); assert.equal(within({ x: 5, z: 5 }).length, 0);
  const p = push(0, 12, 0, 1), q = push(Math.PI, 12, 0, 1); assert.ok(p.z > .99 && q.z < -.99, 'pushed forward from behind, back from the front'); assert.ok(push(0, 99, 0, 1).hard === 1);
}
assert.ok(ENOUGH.length);
console.log('ambient fight ok: every grown-up in reach, children never; run, hit back, fall, walk on');
