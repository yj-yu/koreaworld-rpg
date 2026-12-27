#!/usr/bin/env node
// The player's fist on the unnamed walkers of the far crowd (public/npc/ambient-fight.js), and the one list every other kind of person in the
// street joins (public/life/blow.js): who is offered, who runs, who hits back, who falls, and that they go on with their walk afterwards.
// node tests/ambient-fight.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';
import { createWalkerFights } from '../public/npc/ambient-fight.js';
import { createStreetEvents } from '../public/npc/street-events.js';
import { brave, steps, createReacts, RUN, BACK, ENOUGH, PART, PARTED } from '../public/npc/street-reacts.js';
import { createWalkerCallers } from '../public/npc/ambient-callers.js';
import { createCallers } from '../public/life/callers.js';
import { createWitness } from '../public/life/witness.js';
import { LINES as HELLO } from '../public/npc/greet-back.js';
import { LINES as AFRAID } from '../public/npc/dread.js';
import { join, placeOf, roomFor, MOST } from '../public/npc/step-in.js';
import { ADULT, reachable, within, push } from '../public/life/blow.js';

const chain = (pts, c = 2) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
const ring = [chain([-60, -60, 60, -60], 4), chain([60, -60, 60, 60], 4), chain([60, 60, -60, 60], 4), chain([-60, 60, -60, -60], 4)];
ring.forEach((c, i) => { const n = ring[(i + 1) % 4]; c.n1.push([n, 0, false]); n.n0.push([c, 1, false]); });
const dt = 1 / 30, ages = s => [12, 35, 35, 35, 70][s % 5];

function world(seed, more = {}) {
  let T = 0; const street = createStreetEvents(() => T), sim = createAmbientSim(80, ambRand(seed), 0), health = {}, said = [], down = [], P = { x: 0, z: 0, hp: 100, quiet: 0 };
  const E = { street, nets: [{ chs: ring }], px: 0, pz: 0, ok: () => true, density: () => .2, ground: () => 0, seen: () => true, walk: () => true, red: () => false, trio: 0, pairs: .3, tcap: 0, age: i => ages(sim.seed[i]) };
  const F = sim.fights = createWalkerFights(sim, {
    foe: { get x() { return P.x; }, get z() { return P.z; }, on: () => P.hp > 0, quiet: () => P.quiet, hit(h) { P.hp -= h; } },
    hp: k => health[k] ?? 100, hurt: (k, h) => (health[k] = Math.max(0, (health[k] ?? 100) - h)), fell: (i, f) => { f.k = 1; down.push(i); f.down = () => true; }, scare: (x, z, y) => street.post('shock', x, z, { y, who: 'fist-fight' }),
    bubble: (o, at) => { if (at && o.last !== o.say) said.push(o.last = o.say); }, ...more });
  const w = { street, sim, F, P, health, said, down, step(sec, each) { for (let k = 0; k < sec * 30; k++) { T += dt; P.quiet += dt; sim.frame(dt, E); each?.(k); } } };
  w.stand = i => { P.x = sim.x[i] + 1; P.z = sim.z[i]; };
  w.offered = i => { const out = []; F.offer(p => out.push(p), P); return out.find(p => p.ref === 'w' + sim.seed[i]); };
  w.punch = (i, h = 12) => { P.quiet = 0; const o = w.offered(i); if (!o) return false; const dx = o.x - P.x, dz = o.z - P.z, L = Math.hypot(dx, dz) || 1; return o.hit(h, dx / L, dz / L); };
  w.pick = f => { for (let i = 0; i < sim.N; i++) if (sim.ch[i] && sim.fade[i] >= 1 && sim.st[i] === sim.STATES.WALK && f(i)) return i; assert.fail('nobody like that'); };
  sim.callers = createWalkerCallers(sim, F.voices.say); w.step(30); assert.ok(sim.live > 20, `people on the pavement (${sim.live})`); return w;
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
const D = Math.hypot, parting = w => [...w.F.list].filter(([, b]) => b.ph === 'part').map(([i]) => i);
{ // the player and a walker fight on: with three or four people within reach somebody comes up about every other time, stands between them, talks, and both sides leave off. Then everybody walks on
  let scenes = 0, came = 0, ended = 0, words = 0, thanks = 0, most = 0, apartMin = 9, jump = 0, fast = 0; const by = new Set();
  for (let q = 30; q < 54; q++) {
    const w = world(q); let i = -1; for (let k = 0; k < w.sim.N && i < 0; k++) if (w.sim.ch[k] && w.sim.fade[k] >= 1 && w.sim.st[k] === w.sim.STATES.WALK && bold(w, k, true)) i = k; if (i < 0) continue; scenes++;
    w.stand(i); w.punch(i); w.street.post('shock', w.sim.x[i], w.sim.z[i], { who: 'fist-fight' }); const seen = new Set(), was = new Map(); let near = 0;
    w.step(16, () => {
      const L = parting(w); most = Math.max(most, L.length); for (const j of L) { seen.add(j); by.add(w.sim.ageOf(j)); const o = was.get(j); if (o) { jump = Math.max(jump, D(w.sim.x[j] - o[0], w.sim.z[j] - o[1])); fast = Math.max(fast, w.sim.v[j]); } was.set(j, [w.sim.x[j], w.sim.z[j]]);
        if (w.F.act(j)?.name === 'calm_down') near++; for (const k of L) if (k !== j && w.F.act(k) && w.F.act(j)) apartMin = Math.min(apartMin, D(w.sim.x[j] - w.sim.x[k], w.sim.z[j] - w.sim.z[k])); }
    });
    if (seen.size) came++; if (near > 20) { ended++; assert.ok(PART.some(s => w.said.includes(s))); words++; assert.notEqual(w.F.list.get(i)?.ph, 'fight', 'the walker leaves off as well'); if (PARTED.some(s => w.said.includes(s))) thanks++; }
    w.step(50); assert.equal(w.F.size, 0, 'nobody is left standing there'); assert.equal(w.F.voices.list.size, 0);
    for (const j of seen) assert.ok(!w.sim.ch[j] || w.sim.STATES.WALK === 1 && Number.isFinite(w.sim.x[j]));
  }
  assert.ok(scenes > 12 && came >= scenes * .35 && ended >= came * .7, `${came} of ${scenes} fights, ${ended} ended`); assert.ok(words && thanks); assert.ok(most <= MOST); assert.ok(apartMin > .5, 'not onto one spot'); assert.ok(jump < .12 && fast <= 3, 'they walk up'); assert.deepEqual([...by], [35], 'grown-ups in their best years only');
}
{ // whoever steps in and is hit runs or hits back; nobody comes once the police are there, or when the fight is long over
  const w = world(33, { police: () => true }), i = w.pick(i => bold(w, i, true)); w.stand(i); w.punch(i); w.street.post('shock', w.P.x, w.P.z, { who: 'fist-fight' }); w.step(5, () => assert.equal(parting(w).length, 0));
  const v = world(33), k = v.pick(i => bold(v, i, true)); v.stand(k); v.P.quiet = 9; v.street.post('shock', v.P.x, v.P.z, { who: 'fist-fight' }); v.step(5, () => assert.equal(parting(v).length, 0));
  let hit = 0; for (let q = 30; q < 50 && hit < 3; q++) { const w = world(q); for (let i = 0; i < w.sim.N; i++) if (w.sim.ch[i] && bold(w, i, true) && w.sim.st[i] === w.sim.STATES.WALK && w.sim.fade[i] >= 1) { w.stand(i); w.punch(i); break; } w.street.post('shock', w.P.x, w.P.z, { who: 'fist-fight' });
    let j = -1; w.step(8, () => { w.P.quiet = 0; w.P.hp = 100; if (j < 0) for (const p of parting(w)) if (w.F.act(p)) j = p; }); if (j < 0 || w.F.list.get(j)?.ph !== 'part') continue; hit++;
    const o = (() => { const out = []; w.F.offer(p => out.push(p), { x: w.sim.x[j], z: w.sim.z[j] }); return out.find(p => p.ref === 'w' + w.sim.seed[j]); })(); assert.equal(o.hit(12, 1, 0), 'hit'); assert.ok(['reel', 'fight'].includes(w.F.list.get(j).ph)); }
  assert.ok(hit, 'somebody who stepped in was hit');
}
{ // named citizens and walkers know of each other: the same fight, both sides, no more than MOST together
  const e = {}, F = { x: 0, z: 0 }, M = { x: 1, z: 0 }; for (const k of ['a', 'b', 'c']) { assert.ok(roomFor(e)); join(e, k, () => k !== 'b' || !e.gone); } assert.ok(!roomFor(e));
  const a = placeOf(e, 'a', 0, 5, F, M), b = placeOf(e, 'b', 0, 6, F, M), c = placeOf(e, 'c', 0, 7, F, M); assert.ok(a.z > .9 && b.z < -.9 && c.z > 1.7, JSON.stringify([a, b, c])); e.gone = true; assert.ok(roomFor(e));
  const p = placeOf(e, 'a', 0, 5, F, null), q = placeOf(e, 'c', .2, 5, F, null); assert.ok(D(p.x - q.x, p.z - q.z) > .8 && D(p.x, p.z) > 1.1);
  let held = 0; for (let q = 30; q < 42 && !held; q++) { const w = world(q, { rival: () => ({ x: 1, z: -60, hold: () => held++ }) }); w.P.x = 0; w.P.z = -60; w.P.quiet = 0; w.street.post('shock', 0, -60, { who: 'fist-fight' }); w.step(12, () => { w.P.quiet = 0; }); } assert.ok(held > 10, 'a named citizen who fights is held back by a walker');
}
{ // two others fight, the player is nowhere near: the same people step in, part() runs once a frame at most, and they walk on once the two have let go
  let ended = 0; for (let q = 30; q < 42; q++) {
    const w = world(q); w.P.x = w.P.z = 900; let held = 0, k = 0, last = -1, came = 0; const F = { brawl: true, x: .5, z: -58, a: { x: 0, z: -58 }, b: { x: 1, z: -58 }, on: () => held < 4, part(t) { assert.notEqual(last, k, 'once a frame'); last = k; held += t; } };
    w.step(40, n => { k = n + 1; if (F.on() && n % 30 === 0) w.street.post('shock', F.x, F.z, { who: F }); came = Math.max(came, parting(w).length); }); if (!came) continue; assert.ok(held >= 4); ended++; w.step(5); assert.equal(w.F.size, 0);
  } assert.ok(ended > 3, 'fights ended ' + ended);
}
{ // somebody the player has hit is afraid when they meet again; a stranger is not
  let ran = 0, all = 0; for (let q = 60; q < 72; q++) {
    const w = world(q); let i = -1; for (let k = 0; k < w.sim.N && i < 0; k++) if (w.sim.ch[k] && w.sim.fade[k] >= 1 && w.sim.st[k] === 1 && bold(w, k, false)) i = k; if (i < 0) continue; const seed = w.sim.seed[i];
    w.stand(i); w.punch(i); w.P.x = w.P.z = 999; w.step(45); if (w.sim.seed[i] !== seed || w.sim.st[i] !== 1 || w.sim.react.act[i]) continue; all++; const n = w.said.length;
    w.P.x = w.sim.x[i] + Math.sin(w.sim.yaw[i]) * 6; w.P.z = w.sim.z[i] + Math.cos(w.sim.yaw[i]) * 6; w.step(1.2); if (w.sim.react.act[i] === 1) { ran++; assert.ok(w.said.slice(n).some(s => AFRAID.includes(s))); }
    for (let j = 0; j < w.sim.N; j++) if (j !== i && w.sim.ch[j]) assert.notEqual(w.sim.react.act[j], 1, 'nobody else runs');
  } assert.ok(all > 4 && ran > all * .3 && ran < all, `${ran} of ${all} are afraid`);
}
{ // a greeting is answered in words by some; the second time within a minute they say so or only look
  const said = new Set(), H = Object.values(HELLO).flat(); for (let q = 80; q < 100; q++) { const w = world(q), i = w.pick(i => sim35(w, i)); w.stand(i); w.P.x = w.sim.x[i] + Math.sin(w.sim.yaw[i]) * 3; w.P.z = w.sim.z[i] + Math.cos(w.sim.yaw[i]) * 3; w.sim.react.greet({ what: 'wave', x: w.P.x, y: 0, z: w.P.z, yaw: w.sim.yaw[i] + Math.PI }, 1); w.step(2); for (const s of w.said) said.add(s); }
  assert.ok(said.size > 3 && [...said].every(s => H.includes(s)), [...said].join());
}
{ // a walker rings 112: stops, telephone at the ear, says it, and walks on afterwards. The nearest of both kinds of people is chosen, nobody rings about themselves
  const w = world(9), W = createWitness({ casualties: () => null, wear: () => null, fires: () => [] }), named = [], R = createReacts(w.street, { ok: () => true, solid: () => false, turn: () => 1, free() {}, join() {} }), O = createCallers({ witness: W, reacts: R, walkers: () => w.sim.callers });
  let done = null; O.frame(named); const c = W.call({ id: 'a1', kind: 'assault', to: 112, x: 0, y: 0, z: -60, see: 45, done: (ok, c) => { done = [ok, c.by]; } }); assert.equal(c.state, 'phone', 'somebody has seen it');
  const i = [...Array(w.sim.N).keys()].find(i => w.sim.react.phones(i)); assert.ok(i >= 0); let up = 0; w.P.x = w.sim.x[i]; w.P.z = w.sim.z[i]; w.step(9, () => { O.frame(named); W.step(dt); if (w.sim.gait[i] === -5) up++; });
  assert.ok(done?.[0] && done[1].key.startsWith('walker-') && done[1].name === '', JSON.stringify(done)); assert.ok(up > 100 && w.said.some(s => s.includes('112'))); w.step(12); assert.ok(!w.sim.react.phones(i)); assert.notEqual(w.sim.gait[i], -5);
  // the one on the telephone is hit: somebody else has to
  const d = W.call({ id: 'a2', kind: 'assault', to: 112, x: 0, y: 0, z: -60, see: 45 }), j = [...Array(w.sim.N).keys()].find(i => w.sim.react.phones(i)); w.stand(j); if (w.sim.ageOf(j) >= ADULT) { w.punch(j); w.step(1, () => { O.frame(named); W.step(dt); }); assert.ok(!w.sim.react.phones(j)); assert.notEqual(d.who?.key, 'walker-' + w.sim.seed[j]); }
}
{ // the shared list
  const off = reachable((add, P) => { add({ ref: 'a', x: P.x + 1, z: P.z }); add({ ref: 'b', x: P.x + 9, z: P.z }); }); assert.deepEqual(within({ x: 5, z: 5 }).map(p => p.ref), ['a']); off(); assert.equal(within({ x: 5, z: 5 }).length, 0);
  const p = push(0, 12, 0, 1), q = push(Math.PI, 12, 0, 1); assert.ok(p.z > .99 && q.z < -.99, 'pushed forward from behind, back from the front'); assert.ok(push(0, 99, 0, 1).hard === 1);
}
assert.ok(ENOUGH.length);
console.log('ambient fight ok: every grown-up in reach, children never; run, hit back, fall, step in, ring 112, answer a greeting, walk on');
