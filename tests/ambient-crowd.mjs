#!/usr/bin/env node
// Far street crowd (public/npc/ambient-crowd.js): density target, keep right, walk light, spacing, cost. Synthetic pavement grid.
// node tests/ambient-crowd.mjs
import assert from 'node:assert/strict';
import { createContact } from '../public/interact/contact.js';
import { GAIT } from '../public/npc/ambient-events.js';
import { decodeChunk } from '../src/chunk-format.js';
import fs from 'node:fs';
import { COUNTS, HONGDAE, HOURS, counted, hongdaeHour, hourOf, markHongdae, onCounted } from '../public/npc/street-counts.js';
import { createAmbientCrowd, createAmbientSim, weidmann, AMB, nightKeep, plazaChains, yardChains, parkPerM, RAIL_HUBS, railHubPeople, ambRand, zoneCap, chainWeight } from '../public/npc/ambient-crowd.js';

let sd = 12345; const rand = () => ((sd = (sd * 1103515245 + 12345) >>> 0) / 4294967296);
// A 4 x 4 block grid (120 m blocks), pavement both sides of every street, crossings at every corner.
const chain = (pts, c = 2) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
// Nobody turns about in the middle of a step or backs up into a queue: whoever goes back has stood for a moment. The street has what
// real ones have: a line that doubles back at its end, a crossing that leads back over the road, a neighbour that starts some metres
// behind the end, and a light that turns now and then.
{
  const A = chain([0, 0, 60, 0, 60.5, .4, 57, .8]), B = chain([57, 9, 0, 9]), C = chain([48, -3, 48, -50]);
  const zebra = [55, 1, 53, 8]; A.n1 = [[B, 0, true, zebra]]; B.n0 = [[A, 1, true, [53, 8, 55, 1]]]; A.n0 = []; A.hp0 = null; B.n1 = [[A, 0, true]]; A.n0 = [[B, 1, true]];
  C.n0 = []; C.hp0 = [A, 1, true, 48]; C.n1 = []; let now = 0;
  const crowd = createAmbientSim(24, ambRand(5)), env = { nets: [{ chs: [A, B, C] }], px: 45, pz: 0, ok: () => true, density: () => .12, walk: () => now % 30 < 14, seen: () => true, ground: () => 0 };
  const past = new Map(); let abrupt = 0, turns = 0, metres = 0, steps = 0, stops = 0;
  for (; now < 240; now += 1 / 30) {
    crowd.frame(1 / 30, env);
    for (let i = 0; i < crowd.N; i++) {
      if (!crowd.ch[i]) { past.delete(i); continue; } let q = past.get(i); if (!q || q.seed !== crowd.seed[i]) past.set(i, q = { seed: crowd.seed[i], way: [], still: 9 });
      const X = crowd.x[i], Z = crowd.z[i], l = q.way.at(-1), m = l ? Math.hypot(X - l[0], Z - l[1]) : 0; metres += m; if (m < .004) q.still += 1 / 30; else if (q.still < .6) q.still = 0; q.way.push([X, Z]); if (q.way.length > 31) q.way.shift();
      const state = crowd.st[i];
      if (l) {
        const angle = crowd.yaw[i] - q.yaw;
        assert.ok(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) <= 8 / 30 + .0001, 'turn by degrees even when stepping aside');
      }
      if (l && (state === crowd.STATES.CROSS || q.state === crowd.STATES.CROSS)) {
        const phase = (crowd.ph[i] - q.ph + 1.5) % 1 - .5;
        assert.ok(Math.abs(phase - m * .7) < .00001, 'the first and last stride cover only the distance walked');
        steps++;
      }
      if (l && state === crowd.STATES.STOP && m * 30 > .32) {
        assert.equal(crowd.gait[i], 1, 'finish stepping aside before standing or using the phone');
        stops++;
      }
      q.state = state; q.ph = crowd.ph[i]; q.yaw = crowd.yaw[i];
      if (q.way.length < 31) continue; const [a, b, c] = [q.way[0], q.way[15], q.way[30]], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], U = Math.hypot(ux, uz), V = Math.hypot(vx, vz);
      if (U > .3 && V > .3 && (ux * vx + uz * vz) / U / V < -.7) { turns++; abrupt++; q.way.length = 0; } else if (q.still >= .6 && m > .02) { q.still = 0; turns++; }
    }
  }
  assert.ok(metres > 1500, `people walked only ${metres.toFixed()} m`); assert.equal(abrupt, 0, `${abrupt} sudden about-turns in ${metres.toFixed()} m`);
  assert.ok(steps > 300 && stops > 60, 'saw both crossings and steps towards a shop');
  console.log(`[ambient] about-turns: ${abrupt} sudden in ${metres.toFixed()} m of walking`);
}
// Across a square the same walk can be seen up close, or sampled every
// second or fourth frame. The inside shoulder must not swing back when
// the pavement turns. Count the steps at both corners.
for (const distance of [0, 60, 125]) {
  const c = chain([0, 0, 0, 18, 12, 18, 12, 0]);
  c.plaza = 1;
  const s = createAmbientSim(10, ambRand(115)), trails = Array.from({ length: s.N }, () => []);
  const env = { nets: [{ chs: [c] }], px: -distance, pz: 9, seen: () => true, ground: () => 0,
    density: () => .4, width: () => [2.7, 2.7], pairs: 0 };
  let corners = 0;
  for (let f = 0; f < 30 * 48; f++) {
    s.frame(1 / 30, env);
    for (let i = 0; i < s.N; i++) {
      const trail = trails[i], prev = trail.at(-1);
      if (!s.ch[i] || prev && prev.seed !== s.seed[i]) trail.length = 0;
      if (!s.ch[i]) continue;
      const x = s.x[i], z = s.z[i], t = s.s[i];
      if (trail.length) assert.ok(Math.hypot(x - prev.x, z - prev.z) <= 2.71 / 30, 'one stride, even on a sampled frame');
      trail.push({ x, z, t, seed: s.seed[i] });
      if (trail.length < 31) continue;
      const a = trail[0], b = trail[15];
      if ((a.t - 18) * (t - 18) < 0 || (a.t - 30) * (t - 30) < 0) {
        corners++;
        const u = b.x - a.x, v = b.z - a.z, w = x - b.x, r = z - b.z;
        const L = Math.hypot(u, v), R = Math.hypot(w, r);
        assert.ok(L <= .3 || R <= .3 || u * w + v * r >= -.7 * L * R, 'walk round the corner without doubling back');
      }
      trail.shift();
    }
  }
  assert.ok(corners > 300, 'walked through the bends');
}
// First visible frame on a wide sloping pavement. Friends are already
// beside one another, at the height of the spot where they are standing.
{
  const s = createAmbientSim(45, ambRand(92)), c = chain([-75, 0, 75, 0]);
  const env = { nets: [{ chs: [c] }], px: 0, pz: 0, seen: () => true, ground: (x, z) => z * .04,
    density: () => .4, width: () => [4, 4], pairs: 1, trio: 1 };
  s.frame(1 / 30, env);
  assert.ok(s.stats.trios > 5);
  for (let i = 0; i < s.N; i++) {
    if (!s.ch[i]) continue;
    assert.ok(Math.abs(s.y[i] - env.ground(s.x[i], s.z[i])) < .003);
    const j = s.mate[i] > i ? s.mate[i] : s.g3[i];
    if (j < 0) continue;
    const gap = Math.hypot(s.x[i] - s.x[j], s.z[i] - s.z[j]);
    assert.ok(gap > .45 && gap < 1.4, 'companions start one or two shoulders apart');
  }
}
// Someone already on the shoulder of a plaza path can be at its
// first bend. Turn into it when it leads on, not back where they came from.
for (const dir of [-1, 1]) {
  const c = chain([0, 0, 60, 0]), end = 20 + dir * 9;
  const square = chain([20, 1, 20, 3, end, 3, end, 1]);
  square.hp0 = [c, 0, false, 20]; square.hp1 = [c, 0, false, end]; square.plaza = 1;
  c._pz = [{ t: 20, P: square, e: 0, p: 1 }];
  const s = createAmbientSim(3, ambRand(45));
  const env = { nets: [{ chs: [c] }], px: 20, pz: 0, density: () => .3, ground: () => 0,
    arrival: () => ({ ch: c, t: 19.5 }), flow: () => [1, 0, 1], pairs: 0, seen: () => true };
  for (let f = 0; f < 45; f++) s.frame(1 / 30, env);
  assert.equal(s.ch[0], dir < 0 ? c : square);
  if (dir < 0) assert.ok(s.s[0] > 20);
}
// Cells (-5, -5) and (-4, -6) used to share a bucket. Count the
// neighbour once, with the same sidestep as on an identical block.
{
  const stepAt = x => {
    const s = createAmbientSim(2, ambRand(130)), c = chain([x - 12, -4.8, x + 12, -4.8]);
    const env = { nets: [{ chs: [c] }], px: x, pz: 0, density: () => .3, ground: () => 0, pairs: 0, flow: () => [1, 0, 1] };
    s.frame(1 / 30, env);
    for (let i = 0; i < 2; i++) {
      s.s[i] = 12; s.x[i] = x; s.lat[i] = .54 * i; s.z[i] = -4.8 + s.lat[i];
    }
    s.frame(1 / 30, env);
    return s.lat[0];
  };
  const step = stepAt(3.8);
  assert.ok(step < 0);
  assert.equal(stepAt(-4.2), step);
}
// A capped first view with six equally busy streets. Random positions
// on each street, but all streets should get their share right away.
{
  const chs = [-50, -30, -10, 10, 30, 50].map(z => chain([-40, z, 40, z]));
  const s = createAmbientSim(60, ambRand(94));
  s.frame(1 / 30, { nets: [{ chs }], px: 0, pz: 0, open: () => true, ground: () => 0, pairs: 0, density: () => .35 });
  for (const c of chs) assert.equal(s.ch.filter(x => x === c).length, 10);
}
// The fourth value of an alley connection is the distance across the gap.
// A path across a square carries a distance along the pavement instead.
for (const dir of [-1, 1, 0]) {
  const side = chain([47, -11, 47, -3], 5), road = chain(dir ? [0, 0, 47, 0, 91, 0] : [0, 0, 91, 0]);
  side.hp1 = dir ? [road, 1, false, 3, dir] : [road, 0, true, 47];
  const crowd = createAmbientSim(1, ambRand(13));
  let checked = 0;
  const env = { nets: [{ chs: [side] }], px: 47, pz: 0, ok: () => true, density: () => .4,
    flow: () => [0, 1, 1], pairs: 0, seen: () => true, ground: () => 0,
    walk(mx, mz) { assert.ok(Math.abs(mx - 47) < 1 && mz < 0); checked++; return true; } };
  for (let n = 0; crowd.ch[0] !== road && n < 450; n++) crowd.frame(1 / 30, env);
  assert.equal(crowd.ch[0], road);
  assert.equal(crowd.s[0], 47, 'join at the vertex or arc, not the gap');
  if (dir) assert.equal(crowd.d[0], dir);
  else assert.ok(checked && Math.abs(crowd.x[0] - 47) < 1.7, 'cross to the arc between vertices');
}
// The same street, busier and with companions: stepping off a crossing is one step, not two in one frame (that looked like a dart at
// over 3 m/s), a crowd waiting at the kerb does not swing to and fro, and a queue does not start and stop by centimetres.
{
  let darts = 0, flicker = 0, minutes = 0, crossings = 0;
  for (const seed of [5, 6, 7]) {
    const A = chain([0, 0, 60, 0]), B = chain([60, 9, 0, 9]), C = chain([69, 0, 110, 0]);
    A.n1 = [[B, 0, true, [59, 1, 59, 8]], [C, 0, true, [61, 0, 68, 0]]]; B.n0 = [[A, 1, true, [59, 8, 59, 1]]]; B.n1 = [[A, 0, true, [1, 8, 1, 1]]]; A.n0 = [[B, 1, true, [1, 1, 1, 8]]]; C.n0 = [[A, 1, true, [68, 0, 61, 0]]];
    let now = 0; const crowd = createAmbientSim(70, ambRand(seed)), past = new Map();
    const env = { nets: [{ chs: [A, B, C] }], px: 30, pz: 4, ok: () => true, density: () => .4, walk: () => now % 30 < 14, seen: () => true, ground: () => 0 };
    for (; now < 180; now += 1 / 30) {
      crowd.frame(1 / 30, env);
      for (let i = 0; i < crowd.N; i++) {
        if (!crowd.ch[i] || Math.hypot(crowd.x[i] - env.px, crowd.z[i] - env.pz) > 45) { past.delete(i); continue; }
        let q = past.get(i); const go = crowd.gait[i] > 0;
        if (!q || q.seed !== crowd.seed[i]) { past.set(i, { seed: crowd.seed[i], x: crowd.x[i], z: crowd.z[i], go, at: [] }); continue; }
        if (Math.hypot(crowd.x[i] - q.x, crowd.z[i] - q.z) * 30 > 2.9) darts++;
        if (go !== q.go) { q.at.push(now); if (q.at.length > 4) q.at.shift(); if (q.at.length === 4 && now - q.at[0] < 2.5) { flicker++; q.at.length = 0; } }
        q.x = crowd.x[i]; q.z = crowd.z[i]; q.go = go; minutes += 1 / 1800;
      }
    }
    crossings += crowd.stats.crossings;
  }
  console.log(`[ambient] street manners: ${darts} darts, ${flicker} stop and go in ${minutes.toFixed()} person minutes, ${crossings} crossings`);
  assert.ok(crossings > 60, `only ${crossings} crossings`);
  assert.equal(darts, 0, 'nobody covers more ground in a frame than legs can');
  assert.ok(flicker <= minutes / 100, `${flicker} people started and stopped again and again in ${minutes.toFixed()} person minutes`);
}

// Both ends can lead into a doorway. A single departure should keep its
// heading throughout the fade, while a visible walker should come back.
for (const seed of [83, 88]) for (const visible of [false, true]) {
  const path = chain([-4, 0, 4, 0]);
  const crowd = createAmbientSim(1, ambRand(seed));
  const env = { nets: [{ chs: [path] }], px: 0, pz: 0, ok: () => true, density: () => .25,
    pairs: 0, oldShare: 0, seen: () => visible, ground: () => 0 };
  for (let f = 0; !crowd.stats.turned && !crowd.stats.left && f < 180; f++) crowd.frame(.05, env);
  const walker = crowd.seed[0], direction = crowd.d[0], end = crowd.s[0];
  assert.equal(crowd.stats.left, visible ? 0 : 1);
  assert.equal(crowd.stats.turned, visible ? 1 : 0);
  if (visible) {
    for (let f = 0; f < 54; f++) crowd.frame(.05, env);
    assert.equal(crowd.seed[0], walker);
    assert.ok((crowd.s[0] - end) * direction > .02, 'A visible walker resumes after turning');
    assert.equal(crowd.stats.left, 0);
  } else {
    let fading = 0;
    while (fading < 30 && crowd.ch[0] && crowd.seed[0] === walker) {
      const alpha = crowd.fade[0];
      crowd.frame(.05, env);
      if (!crowd.ch[0] || crowd.seed[0] !== walker) break;
      assert.ok(crowd.fade[0] < alpha, 'Departure fades out');
      assert.equal(crowd.d[0], direction, 'Departure holds its heading');
      assert.equal(crowd.stats.turned, 0);
      fading++;
    }
    assert.ok(fading > 0 && fading < 30, 'A complete fade was observed');
  }
}

// A plaza's custom stride already smooths the turn. When a regular street
// takes over on the next frame, it must not inherit an unconsumed timer.
for (const custom of [false, true]) {
  const path = chain([-4, 0, 4, 0]);
  if (custom) path.strideGain = (dt, frames) => Math.min(1, dt * frames * 7) / frames;
  const crowd = createAmbientSim(1, ambRand(87));
  const env = { nets: [{ chs: [path] }], px: 0, pz: 0, ok: () => true, density: () => .25,
    pairs: 0, oldShare: 0, seen: () => true, ground: () => 0 };
  for (let f = 0; !crowd.stats.turned && f < 180; f++) crowd.frame(.05, env);
  assert.equal(crowd.stats.turned, 1);
  delete path.strideGain;
  crowd.frame(.05, env);
  assert.equal(crowd.stats.walk, custom ? 1 : 0, 'only street turns pause before walking back');
  assert.equal(crowd.stats.stop, custom ? 0 : 1);
}

const B = 120, W = 9, chs = [];
for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
  const x0 = (k - 2) * B + W, x1 = (k - 1) * B - W, zz = (r - 2) * B + s * W;
  chs.push(Object.assign(chain([x0, zz, x1, zz]), { ax: 'x', r, k, s }));
  const z0 = (k - 2) * B + W, z1 = (k - 1) * B - W, xx = (r - 2) * B + s * W;
  chs.push(Object.assign(chain([xx, z0, xx, z1]), { ax: 'z', r, k, s }));
}
// link chain ends that lie within 2 W + 1 (corner turns and crossings): crossing when the line goes over a street centre
const ends = []; for (const c of chs) for (const e of [0, 1]) ends.push([c, e, e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1]]);
for (const [A, ea, ax, az] of ends) for (const [Bc, eb, bx, bz] of ends) {
  if (A === Bc) continue;
  const d = Math.hypot(ax - bx, az - bz); if (d > 2 * W + .5) continue;
  const cross = Math.abs(Math.round(ax / B) * B - ax) < W + .1 && Math.abs(Math.round(ax / B) * B - bx) < W + .1 && Math.sign(ax - Math.round(ax / B) * B) !== Math.sign(bx - Math.round(bx / B) * B)
    || Math.abs(Math.round(az / B) * B - az) < W + .1 && Math.sign(az - Math.round(az / B) * B) !== Math.sign(bz - Math.round(bz / B) * B) && Math.abs(Math.round(az / B) * B - bz) < W + .1;
  (ea ? A.n1 : A.n0).push([Bc, eb, cross]);
}
// signal: x-direction crossings walk in the first 30 s of a 60 s cycle, z-direction in the second half
let T = 0;
const green = (dx, dz) => (Math.abs(dx) > Math.abs(dz)) === (T % 60 < 30) && (T % 60) % 30 < 25; // 5 s of the 30 count as flashing (no start)
let redStarts = 0, crosses = 0;
const E = {
  nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => .3, ground: () => 0,
  walk: (mx, mz, dx, dz) => green(dx, dz),
  red: (mx, mz, dx, dz) => !green(dx, dz),
};
// The same obstacle proxy can walk, run and return to walking. Each contact
// sample must reflect the current gait, not the distance since the last sample.
{
  const m = createAmbientSim(1, ambRand(21)), samples = [];
  const env = { ...E, nets: [{ chs: [chain([0, 0, 60, 0])] }], px: 30, avoid: o => samples.push(o.walkBy) };
  for (let f = 0; f < 12; f++) {
    if (f === 4 || f === 8) m.stride(0, m.x[0], m.z[0], f === 4 ? 3.4 : 1.1);
    m.frame(1 / 30, env);
  }
  assert.deepEqual(samples, [true, false, true, true]);
}
// A shove must reach the visible walker. The object passed to avoid is not
// on the list of full citizens whose knockdown timers count down each frame.
for (const [age, speed, falls] of [[35, 5, true], [35, 1.4, false], [10, 5, false]]) {
  const m = createAmbientSim(1, ambRand(21)), pos = { x: 0, y: 0, z: 0 };
  const body = createContact({ st: { pos, yaw: 0 }, velVec: { x: 0, z: speed } });
  const env = { ...E, nets: [{ chs: [chain([0, 0, 60, 0])] }], px: 30, age: () => age };
  const step = () => { m.frame(1 / 30, env); body.step(1 / 30); };
  step();
  const seed = m.seed[0];
  env.px = m.x[0]; env.pz = m.z[0];
  let hit, passed = false;
  env.avoid = (a, dt) => {
    if (hit) { if (!(a.kdT > 0)) passed = true; return; }
    hit = a;
    pos.x = a.x; pos.z = a.z - .4;
    assert.ok(body.meet(a, dt) > 0);
  };
  for (let f = 0; f < 3; f++) step();
  assert.ok(hit);
  assert.equal(m.falls.has(0), falls, 'only a running impact on an adult causes a fall');
  if (!falls) assert.ok(m.bump(0)?.hard > 0);
  for (let f = 0; f < 45; f++) step();
  assert.equal(m.gait[0] === GAIT.LIE, falls);
  assert.ok(!m.bump(0));
  for (let f = 0; f < 180; f++) step();
  assert.equal(m.seed[0], seed);
  assert.ok(passed && !m.falls.size && m.v[0] > 0, 'the same walker moves and avoids obstacles again');
}
// Both directions use the whole pavement: the line lies 1.8 m from the carriageway with 3.5 m of paving on the other side.
{
  const A = chain([0, 0, 160, 0]); A.n0 = []; A.n1 = []; const crowd = createAmbientSim(60, ambRand(21));
  const env = { nets: [{ chs: [A] }], px: 80, pz: 0, ok: () => true, density: () => .2, walk: () => true, seen: () => false, ground: () => 0, width: () => [1.8, 3.5], kerb: () => 1, pave: (x, z) => z < 1.8 && z > -3.5 };
  const way = { 1: new Set(), [-1]: new Set() }; let line = 0, n = 0;
  for (let f = 0; f < 1800; f++) { crowd.frame(1 / 30, env); if (f > 300 && f % 30 === 0) for (let i = 0; i < crowd.N; i++) if (crowd.ch[i] === A) { const z = crowd.z[i]; n++; if (Math.abs(z) < .3) line++; way[crowd.d[i]].add(Math.round(z)); assert.ok(z < 1.2 && z > -3.4, `walks ${z.toFixed(1)} m beside the line`); } }
  assert.ok(n > 300 && line < n * .15, `${line} of ${n} file along the line`); for (const k of [1, -1]) assert.ok(way[k].size >= 3, `one direction keeps to ${[...way[k]]}`);
}
const N = 360, sim = createAmbientSim(N, rand);
const dt = 1 / 30;

// A surveyed gate with a row of posts at the east end. Even walkers
// who normally keep far right have to file through the opening.
{
  const west=chain([-99,0,-11,0]), east=chain([11,0,99,0]);
  const gate={x:0,z:0,ux:1,uz:0,w:9.4,depth:1.9,site:{start:-10,end:10,shift:0,gateSlope:.1}};
  west.n1.push([east,0,true,[-10,0,10,0],false,false,gate]);
  east.n0.push([west,1,true,[10,0,-10,0],false,false,gate]);
  let seed=835, requests=0, bound=0, frame=0;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const crowd=createAmbientSim(48,rng);
  const env={...E,nets:[{chs:[west,east]}],red:()=>false,
    walk:(x,z,dx,dz,ax,az,y,link,speed)=>{
      requests++;
      if (link?.[6]===gate) bound++;
      assert.ok(speed>=20/17);
      return frame>600;
    }};
  let nearest=Infinity, inside=0, outside=0, same=Infinity, opposing=Infinity;
  for (;frame<3600;frame++) {
    crowd.frame(dt,env);
    for(let i=0;i<crowd.N;i++) if (crowd.st[i]===crowd.STATES.CROSS) {
      const x=crowd.x[i], z=crowd.z[i];
      for (let j=0;j<i;j++) if (crowd.st[j]===crowd.STATES.CROSS && Math.abs(x)<9.6 && Math.abs(crowd.x[j])<9.6) {
        const gap=Math.hypot(crowd.x[j]-x,crowd.z[j]-z);
        if (crowd.ch[i]===crowd.ch[j]) same=Math.min(same,gap);
        else opposing=Math.min(opposing,gap);
      }
      if (frame<=600) assert.fail('wait for permission');
      if (x>8.2 && x<10) {
        if (crowd.ch[i]===west) inside++; else outside++;
        nearest=Math.min(nearest,Math.hypot(x-9.1,z-.67),Math.hypot(x-9.1,z+.75));
      }
    }
  }
  console.log('[ambient] Surveyed gate', {inside,outside,nearest,requests,bound,same,opposing});
  assert.ok(inside>30 && outside>30);
  assert.ok(nearest>.55);
  assert.ok(Number.isFinite(same) && same>.65);
  assert.ok(Number.isFinite(opposing) && opposing>.65);
  assert.ok(requests>0);
  assert.equal(requests,bound);
}

let keep = 0, keepN = 0, close = 0, pairsN = 0, worst = 0;
const t0 = performance.now(); let frames = 0;
for (let f = 0; f < 30 * 240; f++) {
  T += dt; const a = performance.now(); sim.frame(dt, E); worst = Math.max(worst, performance.now() - a); frames++;
  if (f > 30 * 20 && f % 15 === 0) {
    const { x, z, ch, st, d, lat, s, mate } = sim;
    const idx = []; for (let i = 0; i < N; i++) if (ch[i] && st[i] === 1) idx.push(i);
    for (const i of idx) if (mate[i] < 0) { keepN++; if (lat[i] * d[i] > .05) keep++; }
    for (let p = 0; p < idx.length; p++) for (let q = p + 1; q < idx.length; q++) {
      const i = idx[p], j = idx[q]; if (ch[i] !== ch[j]) continue; pairsN++;
      if (Math.hypot(x[i] - x[j], z[i] - z[j]) < .38) close++;
    }
  }
}
const ms = (performance.now() - t0) / frames, S = sim.stats;
const totalL = chs.reduce((t, c) => t + c.l, 0);
console.log(`[ambient] live ${sim.live}/${S.target} (chains ${Math.round(totalL)} m), keepRight ${(keep / keepN * 100).toFixed(1)}%, close pairs ${close}/${pairsN}, crossings ${S.crossings}, red starts ${S.redStarts}, left ${S.left}, ${ms.toFixed(3)} ms/frame (worst ${worst.toFixed(1)})`);
assert.ok(S.target === Math.min(N, Math.round(totalL * .3)) || S.target > 300, `target ${S.target}`);
assert.ok(sim.live >= S.target * .9 && sim.live <= S.target * 1.12 + 4, `live ${sim.live} near target ${S.target}`);
assert.ok(keep / keepN > .65, 'most people keep right');
assert.ok(S.crossings > 50, `people cross streets (${S.crossings})`);
assert.equal(S.redStarts, 0, 'nobody starts crossing on red or flashing');
assert.ok(close / Math.max(1, pairsN) < .01, `people do not walk through each other (${close} of ${pairsN})`);
assert.ok(ms < 1.2, `cost ${ms.toFixed(3)} ms per frame for ${sim.live} walkers`);
// Weidmann: free at low density, slow in a crush
assert.ok(weidmann(.1) > .97 && weidmann(2) < .65 && weidmann(4.5) < .15);
// Determinism
const run = () => { let q = 7; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296); const m = createAmbientSim(64, r); T = 0; for (let f = 0; f < 600; f++) { T += dt; m.frame(dt, E); } return Array.from(m.x).join(); };
assert.equal(run(), run(), 'same seed, same crowd');
assert.ok(AMB.rIn === 0 && AMB.rOut <= 260, 'no hole around the player, reach bounded');

// Round 2: other people (near citizens, player) are stepped around; nobody appears or vanishes in view; stops go to the
// building side; the commute flow sets the direction; the player's car scares people aside.
{
  let q = 99; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296); const m = createAmbientSim(240, r);
  const c0 = chs.find(c => c.ax === 'x' && c.r === 2 && c.k === 1 && c.s === 1); // a pavement through the middle
  const ox = (c0.p[0] + c0.p[2]) / 2, oz = c0.p[1];
  // The two distant people share the same grid bucket. Neither may
  // displace the person in the middle or affect the walker's path.
  const blockers = new Float32Array([ox - 384, oz, ox, oz, ox + 384, oz]);
  const E2 = { ...E, oth: blockers, nOth: 3, seen: () => true, kerb: () => 1, flow: () => [1, 0, .8], car: null };
  T = 0; let minD = 9, stopLat = [], dirs = [0, 0];
  for (let f = 0; f < 30 * 120; f++) {
    T += dt; m.frame(dt, E2);
    if (f < 30 * 10) continue;
    for (let i = 0; i < m.N; i++) if (m.ch[i]) {
      if (m.st[i] === 1) { const dd = Math.hypot(m.x[i] - ox, m.z[i] - oz); if (dd < minD) minD = dd; }
      if (m.st[i] === 4 && f % 30 === 0) stopLat.push(m.lat[i]);
      if (f % 30 === 0 && m.ch[i].ax === 'x' && m.st[i] === 1 && m.mate[i] < 0) dirs[m.d[i] > 0 ? 0 : 1]++;
    }
  }
  const S2 = m.stats;
  console.log(`[ambient] round 2: dodged ${S2.dodged}, min distance to the standing person ${minD.toFixed(2)} m, left in view ${S2.left}, turned ${S2.turned}, stops on building side ${stopLat.filter(v => v < 0).length}/${stopLat.length}, east/west ${dirs}`);
  assert.ok(S2.dodged > 3 && minD > .3, 'walkers step around a person standing on the pavement');
  assert.equal(S2.left, 0, 'nobody vanishes while in view');
  assert.ok(stopLat.length > 3 && stopLat.filter(v => v < 0).length >= stopLat.length * .8, 'stops are by the building side (away from the kerb)');
  assert.ok(dirs[0] > dirs[1] * 1.5, `commute flow biases the direction (${dirs})`);
  // one dead-end pavement in view: people turn back at the ends instead of vanishing
  { let q2 = 3; const r2 = () => ((q2 = (q2 * 1103515245 + 12345) >>> 0) / 4294967296); const m1 = createAmbientSim(30, r2);
    const c1 = chain([-60, 500, 60, 500]); const E1 = { ...E, nets: [{ chs: [c1] }], pz: 500, seen: () => true, oth: null, nOth: 0 };
    for (let f = 0; f < 30 * 90; f++) m1.frame(dt, E1);
    assert.ok(m1.stats.turned > 5 && m1.stats.left === 0, `dead end in view: turned ${m1.stats.turned}, left ${m1.stats.left}`); }
  // a wide pavement (6 m on the +lat side, 1 m on the other, measured by E.width): people spread over it instead of one file
  { let q4 = 7; const r4 = () => ((q4 = (q4 * 1103515245 + 12345) >>> 0) / 4294967296); const m4 = createAmbientSim(60, r4);
    // +lat side (+z for an eastbound line) has 6 m of pavement; E.pave says the pavement ends 3 m out along the east half
    const c4 = chain([-60, 1300, 60, 1300]), E4 = { ...E, nets: [{ chs: [c4] }], px: 0, pz: 1300, nOth: 0, car: null, density: () => .5, width: () => [6, 1],
      pave: (x, z) => x < 0 ? z < 1300 + 6 && z > 1299 : z < 1300 + 3 && z > 1299 };
    let samples = 0, outside = 0;
    for (let f = 0; f < 30 * 40; f++) {
      m4.frame(dt, E4);
      if (f % 6) continue;
      for (let i = 0; i < m4.N; i++) if (m4.ch[i] && m4.st[i] === 1 && m4.x[i] > 8) {
        if (!f) assert.ok(m4.z[i] < 1303.1, 'first step on the measured pavement');
        if (f > 300) { samples++; if (m4.z[i] > 1303.3) outside++; }
      }
    }
    assert.ok(samples > 500 && outside < samples * .01, 'stay inside the narrower section across the whole walk');
    const lats = [], east = []; for (let i = 0; i < m4.N; i++) if (m4.ch[i] && m4.st[i] === 1) { lats.push(m4.lat[i]); if (m4.x[i] > 8) east.push(m4.lat[i]); }
    const wide = lats.filter(v => v > 1.5).length, over = lats.filter(v => v < -.9 || v > 5.6).length, offE = east.filter(v => v > 3.3).length;
    console.log(`[ambient] wide pavement: ${lats.length} walking, ${wide} more than 1.5 m to the wide side, ${over} off the measured width, east half ${east.length} with ${offE} beyond the 3 m pavement`);
    assert.ok(lats.length > 20 && wide > lats.length * .25 && over === 0, 'people spread over a wide pavement and stay on it');
    assert.ok(east.length > 5 && offE <= east.length * .15, 'where the pavement narrows people come back toward the line'); }
  // the player's car driving along a busy pavement: people just ahead of it stop and move aside (the player sits in the car)
  { let q3 = 5; const r3 = () => ((q3 = (q3 * 1103515245 + 12345) >>> 0) / 4294967296); const m3 = createAmbientSim(40, r3);
    const c3 = chain([-60, 900, 60, 900]), E3 = { ...E, nets: [{ chs: [c3] }], px: 0, pz: 900, nOth: 0, car: null, density: () => .3 };
    for (let f = 0; f < 300; f++) m3.frame(dt, E3);
    E3.car = { x: -30, z: 900, fx: 1, fz: 0, v: 6 };
    let ahead = 0, scared = 0, aside = 0;
    for (let f = 0; f < 90; f++) {
      E3.car.x += 6 * dt; E3.px = E3.car.x; m3.frame(dt, E3);
      if (f < 20) continue;
      for (let i = 0; i < m3.N; i++) if (m3.ch[i]) { const a = m3.x[i] - E3.car.x; if (a > 0 && a < 8) { ahead++; if (m3.st[i] === 4) scared++; if (Math.abs(m3.lat[i]) > .7) aside++; } }
    }
    console.log(`[ambient] car on the pavement: of ${ahead} walker-frames just ahead, ${scared} standing, ${aside} at the pavement edge`);
    assert.ok(ahead > 20 && scared > ahead * .6 && aside > ahead * .6, 'a car on the pavement makes people stop and step aside'); }
}
// night: nightlife districts keep most of the evening crowd near midnight and longer on Friday and Saturday, homes empty early
{
  const nl = nightKeep(0, 'nl', false), late = nightKeep(0, 'nl', true), cm = nightKeep(0, 'cm', false), res = nightKeep(0, 'res', false);
  console.log(`[ambient] night keep at 0 h: nightlife ${nl.toFixed(2)} (Fri/Sat ${late.toFixed(2)}), shops ${cm.toFixed(2)}, homes ${res.toFixed(2)}; day ${nightKeep(14, 'nl', true)}`);
  assert.ok(late > nl && nl > cm && cm > res && res > 0, 'night order: late nightlife > nightlife > shops > homes');
  assert.equal(nightKeep(14, 'nl', true), 0, 'no night floor by day');
  assert.ok(nightKeep(20.6, 'nl', false) < nightKeep(21.5, 'nl', false), 'the floor eases in after 20:30');
  let prev = 2; for (let h = 21; h < 29; h += .5) { const v = nightKeep(h % 24, 'nl', true); assert.ok(v <= prev + 1e-9, 'thins through the night'); prev = v; }
}
// rain: with umbrellas people keep wider gaps (a canopy is about 1 m across)
{
  const gapAt = umb => {
    let q = 77; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(120, r);
    const c = chain([-80, 1500, 80, 1500], 1), E4 = { ...E, nets: [{ chs: [c] }], px: 0, pz: 1500, nOth: 0, car: null, density: () => .8, umb, walk: () => false };
    let sum = 0, n = 0;
    for (let f = 0; f < 900; f++) { m.frame(dt, E4); if (f < 300 || f % 10) continue;
      for (let i = 0; i < m.N; i++) if (m.ch[i] && m.st[i] === 1) { let b = 99; for (let j = 0; j < m.N; j++) if (j !== i && m.ch[j] && m.st[j] === 1 && m.mate[i] !== j) b = Math.min(b, Math.hypot(m.x[i] - m.x[j], m.z[i] - m.z[j])); if (b < 99) { sum += b; n++; } } }
    return sum / n;
  };
  const dry = gapAt(0), wet = gapAt(1);
  console.log(`[ambient] rain: mean nearest walker ${dry.toFixed(2)} m dry, ${wet.toFixed(2)} m under umbrellas`);
  assert.ok(wet > dry * 1.08, 'people keep wider gaps under umbrellas');
}
// People who share one canopy are meant to be closer than a usual
// pair. They have room to walk side by side on this straight pavement.
{
  const c = chain([-44, 0, 44, 0]);
  const sim = createAmbientSim(18, ambRand(18)), env = {
    nets: [{ chs: [c] }], px: 0, pz: 0, density: () => .5, ground: () => 0, pairs: 1,
    umb: 1, width: () => [3, 3], pave: (x, z) => Math.abs(z) < 3, seen: () => true
  };
  let shared = 0, beside = 0;
  for (let f = 0; f < 480; f++) {
    sim.frame(1 / 30, env);
    if (f < 90) continue;
    for (let i = 0; i < sim.slotEnd; i++) {
      const j = sim.mate[i];
      if (j <= i || !sim.shareUmb(i) || Math.abs(sim.x[i]) > 37 || sim.st[i] !== 1 || sim.st[j] !== 1) continue;
      shared++;
      const gap = Math.abs(sim.z[i] - sim.z[j]);
      if (gap > .34 && gap < .7 && Math.abs(sim.x[i] - sim.x[j]) < .3) beside++;
    }
  }
  console.log(`[ambient] sharing an umbrella side by side ${beside}/${shared}`);
  assert.ok(shared > 300 && beside > .8 * shared, 'a shared umbrella does not make the pair walk single file');
}

for (const hz of [15, 30, 60]) {
  // Move a pair through both distance bands and back. They still take
  // every visible step, even while decisions are shared across frames.
  const c = chain([-60, 0, 60, 0]), sim = createAmbientSim(2, ambRand(8));
  const env = { px: 0, pz: -60, nets: [{ chs: [c] }], density: () => .5, pairs: 1, umb: 1,
    width: () => [3, 3], pave: () => true, seen: () => true, ground: () => 0 };
  let least = 9, most = 0, min = 4, max = 0, steps = 0;
  for (let f = 0; f <= hz * 16; f++) {
    env.pz = -55 - Math.min(f/hz, 16-f/hz) * 10;
    const a = sim.x[0], b = sim.x[1];
    sim.frame(1/hz, env);
    if (f < hz || Math.max(Math.abs(sim.x[0]), Math.abs(sim.x[1])) > 54) continue;
    assert.equal(sim.mate[0], 1);
    const gap = Math.hypot(sim.z[0] - sim.z[1], sim.x[0] - sim.x[1]);
    least = Math.min(least, gap); most = Math.max(most, gap);
    const step = Math.abs(a - sim.x[0]), step2 = Math.abs(b - sim.x[1]);
    min = Math.min(min, step * hz, step2 * hz);
    max = Math.max(max, step * hz, step2 * hz);
    steps++;
  }
  assert.ok(steps > 14*hz && min > .55 && max < 2.3, 'one visible stride per frame across the distance bands');
  assert.ok(least > .84 && most < 1.05, 'the pair stays level at a walking pace');
}

// Two companions reach a narrow approach together. One takes a step
// first. The other still needs a walk signal when there is room to start.
for (const change of [false, true]) {
  const A = chain([-30, 0, 0, 0]), B = chain([5, 11, -30, 11]);
  A.n1 = [[B, 0, true, [4, 0, 4, 11]]];
  const sim = createAmbientSim(2, ambRand(8));
  let f = 0, first = -1, next = -1, gap = Infinity;
  const red = () => change && first >= 0 && f - first >= 4 && f - first < 70;
  const env = { px: 0, pz: -10, nets: [{ chs: [A] }], density: () => .5, pairs: 1, umb: 1,
    width: () => [.65, 1.10], pave: () => true, seen: () => true, walk: () => !red(), red, ground: () => 0 };
  for (; f < 900; f++) {
    sim.frame(1 / 30, env);
    if (first < 0 && sim.stats.crossings) first = f;
    if (sim.stats.crossings === 2 && next < 0) next = f;
    if (sim.ch[0] === B && sim.ch[1] === B) break;
    if (first >= 0) gap = Math.min(gap, Math.hypot(sim.x[0] - sim.x[1], sim.z[0] - sim.z[1]));
  }
  assert.ok(f < 900 && first >= 0 && next > first && gap > .32, 'file onto the same crossing without overlapping');
  assert.equal(sim.stats.redStarts, 0);
  assert.ok(change ? next - first >= 70 : next - first < 30, 'step out promptly if still green');
}

// late night: taxi hailing at the kerb facing the road, arm up now and then; tipsy walkers sway more
{
  let q = 91; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(80, r);
  const c = chain([-80, 2500, 80, 2500], 2), E5 = { ...E, nets: [{ chs: [c] }], px: 0, pz: 2500, nOth: 0, car: null, density: () => .4, hail: .5, kerb: () => 1, walk: () => false };
  let atKerb = 0, facing = 0, armUp = 0, hailF = 0;
  for (let f = 0; f < 3600; f++) { m.frame(dt, E5); if (f < 600 || f % 10) continue;
    for (let i = 0; i < m.N; i++) if (m.ch[i] && m.hl[i] && m.st[i] === 4) { hailF++; if (m.lat[i] > .3) atKerb++; if (Math.cos(m.yaw[i]) > .8) facing++; if (m.gait[i] === -3) armUp++; } }
  console.log(`[ambient] taxi: hails ${m.stats.hails}, got a taxi ${m.stats.taxis}, hailing frames ${hailF}: at the kerb ${atKerb}, facing the road ${facing}, arm up ${armUp}`);
  assert.ok(m.stats.hails > 10 && m.stats.taxis > 3, 'people hail taxis and leave in them');
  assert.ok(atKerb > hailF * .7 && facing > hailF * .6 && armUp > hailF * .15 && armUp < hailF * .6, 'hailing at the kerb, facing the road, arm up part of the time');
  // a taxi pulls over (traffic hail): the hailer walks to its door and gets in
  let hi = -1; for (let f = 0; f < 900 && hi < 0; f++) { m.frame(dt, E5); for (let i = 0; i < m.N; i++) if (m.ch[i] && m.hl[i] && m.st[i] === 4 && m.fade[i] >= 1) { hi = i; break; } }
  assert.ok(hi >= 0, 'someone is hailing');
  const DX = m.x[hi] + .3, DZ = m.z[hi] + 2.2; m.door(hi, DX, DZ);
  for (let f = 0; f < 90; f++) {
    const x = m.x[hi], z = m.z[hi], phase = m.ph[hi];
    m.frame(dt, E5);
    if (x === m.x[hi] && z === m.z[hi]) assert.equal(m.ph[hi], phase, 'feet stay planted while waiting at the door');
    else assert.equal(m.gait[hi], 1, 'walk the last step to the taxi');
  }
  const toDoor = Math.hypot(m.x[hi] - DX, m.z[hi] - DZ);
  console.log(`[ambient] taxi door: ${toDoor.toFixed(2)} m from the door after 3 s, still hailing ${!!m.hl[hi]}`);
  assert.ok(toDoor < .3 && m.hl[hi], 'the hailer walks to the taxi door and waits there');
  m.board(hi); assert.ok(!m.ch[hi] && m.stats.boarded === 1, 'gets in');
  const sway = tipsy => {
    let q2 = 17; const r2 = () => ((q2 = (q2 * 1103515245 + 12345) >>> 0) / 4294967296), m2 = createAmbientSim(30, r2);
    const c2 = chain([-80, 3000, 80, 3000], 1), E6 = { ...E, nets: [{ chs: [c2] }], px: 0, pz: 3000, nOth: 0, car: null, density: () => .1, tipsy, walk: () => false };
    let sum = 0, n = 0, prev = new Map();
    for (let f = 0; f < 1800; f++) { m2.frame(dt, E6); if (f < 300) continue;
      for (let i = 0; i < m2.N; i++) if (m2.ch[i] && m2.st[i] === 1 && m2.mate[i] < 0) { const p = prev.get(i); if (p !== undefined) { sum += Math.abs(m2.lat[i] - p); n++; } prev.set(i, m2.lat[i]); } }
    return sum / n / dt;
  };
  const s0 = sway(0), s1 = sway(1);
  console.log(`[ambient] tipsy: mean sideways speed ${s0.toFixed(3)} m/s sober, ${s1.toFixed(3)} m/s tipsy`);
  assert.ok(s1 > s0 * 2 && s1 < .6, 'tipsy walkers sway gently');
}
// 휴대폰을 보는 사람은 느리다 (walk-style.js pace via E.pace)
{
  const speed = pace => { let q = 11; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(40, r); T = 0; const E2 = { ...E, pace: pace && (() => pace) }; let sum = 0, n = 0;
    for (let f = 0; f < 400; f++) { T += dt; m.frame(dt, E2); if (f > 100) for (let i = 0; i < 40; i++) if (m.st[i] === 1 && m.v[i] > .2) { sum += m.v[i]; n++; } } return sum / n; };
  const v1 = speed(0), v2 = speed(.86);
  console.log(`[ambient] phone pace: ${v1.toFixed(2)} m/s, reading a phone ${v2.toFixed(2)} m/s`);
  assert.ok(v2 < v1 * .92 && v2 > v1 * .8, 'phone walkers slow down');
}
// a station square beside the road: open paving 2 to 40 m back for x in -40..40 gets paths, and people walk across it
{
  const base = Object.assign(chain([-90, 4000, 90, 4000], 1), { zn: 'subway' }), Z = 4000;
  const pave = (x, z, open) => Math.abs(z - Z) < 2 || !!open && z > Z && z < Z + 40 && Math.abs(x) < 40;
  const P = plazaChains([base], pave, () => 0, (() => { let q = 3; return () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296); })());
  assert.ok(P.length >= 4 && base._pz?.length >= 4, `square paths ${P.length}`);
  for (const c of P) for (let k = 0; k < c.p.length; k += 2) assert.ok(pave(c.p[k], c.p[k + 1], true), 'square paths stay on the paving');
  let q = 8; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(90, r);
  const E7 = { ...E, nets: [{ chs: [base] }, { chs: P }], px: 0, pz: Z + 10, nOth: 0, car: null, density: c => c.plaza ? .05 : .3, walk: () => false, pave };
  let deep = 0, off = 0, n = 0;
  for (let f = 0; f < 3600; f++) { m.frame(dt, E7); if (f < 900 || f % 15) continue;
    for (let i = 0; i < m.N; i++) if (m.ch[i] && m.st[i] === 1) { n++; const dz = m.z[i] - Z; if (dz > 10) deep++; if (!(Math.abs(dz) < 3 || pave(m.x[i], m.z[i], true))) off++; } }
  console.log(`[ambient] square: ${P.length} paths, ${m.stats.plaza} turned off the road onto them, ${(deep / n * 100).toFixed(1)}% of walkers more than 10 m into the square, ${off} off the paving`);
  assert.ok(m.stats.plaza > 20 && deep > n * .08 && off === 0, 'people use the square and stay on the paving');
}
// a park beside the street: footways in (OSM class 6) become far crowd paths; a pond and a flight of steps cut them, and people walk them
{
  const Z = 8000, base = Object.assign(chain([-100, Z, 100, Z], 3), { zn: 'park', v: .6 });
  const pond = (x, z) => x > 20 && x < 40 && z > Z + 74 && z < Z + 86, ground = (x, z) => z > Z + 40 + 1e-6 && x < 1 ? min3(z - Z - 40) : 0;
  function min3(t) { return Math.min(3, t * .75); } // steps: 3 m up over 4 m at z 40..44 on the north leg
  const fw = [{ c: 6, w: 2.4, pts: [[0, Z + 3], [0, Z + 80], [60, Z + 80], [60, Z + 3]] }, { c: 6, w: 2.4, pts: [[-300, Z + 300], [-260, Z + 300]] }];
  const net = { tx: 0, tz: Math.floor(Z / 500), chs: [base], fw }, A = { CS: 500, ground: (x, z) => ground(x, z), foot: (x, z) => !pond(x, z) };
  base.tx = 0; base.tz = net.tz;
  const Y = yardChains(net, A);
  const spans = Y.map(c => `${c.l.toFixed(0)} m`);
  assert.ok(Y.length >= 3, `park footways ${Y.length} (${spans})`);
  for (const c of Y) { assert.equal(c.zn, 'park'); for (let k = 0; k < c.p.length; k += 2) { const x = c.p[k], z = c.p[k + 1]; assert.ok(!pond(x, z), 'not through the pond'); assert.ok(!(x < 1 && z > Z + 40.5 && z < Z + 43.5), 'not up the steps'); assert.ok(Math.abs(z - Z) > 2.4, 'not on the pavement line'); } }
  assert.ok(!Y.some(c => c.p[0] < -200), 'a lone footway far from any street stays out');
  assert.ok(base._pz?.length >= 2 && Y.some(c => c.hp0 || c.hp1), 'joined to the pavement');
  let inPark = 0, n = 0;
  for (const seed of [9, 11, 13]) { // a few walkers decide the share, so average three runs
  let q = seed; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(60, r);
  const E8 = { ...E, nets: [{ chs: [base] }, { chs: Y }], px: 0, pz: Z + 30, nOth: 0, car: null, density: c => c.yd ? .05 : .2, walk: () => false, pave: () => true, ground };
  for (let f = 0; f < 3000; f++) { m.frame(dt, E8); if (f < 600 || f % 15) continue; for (let i = 0; i < m.N; i++) if (m.ch[i] && m.st[i] === 1) { n++; if (m.z[i] - Z > 6) inPark++; } }
  }
  console.log(`[ambient] park: ${Y.length} footway paths (${spans.join(', ')}), ${(inPark / n * 100).toFixed(1)}% of walkers inside the park`);
  assert.ok(inPark > n * .03, 'people walk in the park');
}
// the kerb side keeps a furnishing strip (trees, poles, tactile paving): walkers stay 1.2 m off the carriageway, hailers go to it
{
  const Z = 12000, c = Object.assign(chain([-80, Z, 80, Z], 2), { zn: 'commercial' });
  let q = 21; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(60, r);
  const E9 = { ...E, nets: [{ chs: [c] }], px: 0, pz: Z, nOth: 0, car: null, density: () => .4, walk: () => false, width: () => [3, 3], kerb: () => 1, pave: () => true };
  let worst = -9, n = 0; for (let f = 0; f < 1500; f++) { m.frame(dt, E9); if (f > 300) for (let i = 0; i < m.N; i++) if (m.ch[i] && m.st[i] === 1) { n++; worst = Math.max(worst, m.lat[i]); } }
  console.log(`[ambient] kerb strip: ${n} walker-frames, nearest to the kerb ${(3 - worst).toFixed(2)} m from it`);
  assert.ok(3 - worst >= 1.15, 'walkers keep out of the kerb strip');
}
{ // park visitors: Han river parks average about .036 people per metre of path on an open hour (estimate from visit counts)
  let sum = 0; for (let h = 0; h < 24; h++) sum += (5 * parkPerM(h, 0, 10, 0) + 2 * parkPerM(h, 1, 10, 0)) / 7; // November: month factor 1
  const mean = sum / 24;
  console.log(`[ambient] park paths: mean ${mean.toFixed(3)} per m, Sun 16 h May ${parkPerM(16, 1, 4, 0).toFixed(3)}, Wed 3 h Dec ${parkPerM(3, 0, 11, 0).toFixed(4)}`);
  assert.ok(mean > .025 && mean < .05, 'park mean near the visit count estimate');
  assert.ok(parkPerM(16, 1, 4, 0) > 3 * parkPerM(16, 0, 11, 0) && parkPerM(3, 0, 11, 0) < .002, 'busy spring weekends, empty winter nights');
  assert.ok(parkPerM(16, 1, 4, 1) < parkPerM(16, 1, 4, 0) * .3 && parkPerM(16, 1, 4, 0) < AMB.cap.alley, 'rain thins it; under the path cap');
}
{ // groups of three (lunch coworkers): walk level, one shoulder width apart, nobody inside another
  let q = 21; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(90, r);
  const c = chain([-120, 2600, 120, 2600], 1), E3 = { ...E, nets: [{ chs: [c] }], px: 0, pz: 2600, nOth: 0, car: null, density: () => .5, pairs: .5, trio: 1, walk: () => false, width: () => [4, 4] };
  let n = 0, near = 0, lev = 0;
  for (let f = 0; f < 1200; f++) { m.frame(dt, E3); if (f < 300 || f % 10) continue;
    for (let i = 0; i < m.N; i++) { const L = m.g3?.[i]; if (L === undefined || L < 0 || !m.ch[i] || m.st[i] !== 1 || m.st[L] !== 1) continue;
      n++; const g = Math.hypot(m.x[i] - m.x[L], m.z[i] - m.z[L]); if (g < .4) near++; if (Math.abs(m.s[i] - m.s[L]) < .3) lev++; } }
  console.log(`[ambient] threes: ${m.stats.trios} formed, ${n} samples, ${near} under .4 m, ${(lev / n * 100).toFixed(0)}% level with the leader`);
  assert.ok(m.stats.trios >= 5 && n > 100 && near < n * .01 && lev > .5 * n, 'threes walk abreast (a moment closer when the leader steps round someone)');
}
console.log('[ambient] ok');
// children out alone (not at a school gate) get a parent beside them at the child's pace
{
  let q = 55; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(120, r);
  let kid = false; const kids = new Set();
  const E6 = { ...E, density: () => .4, pairs: 0, look: (i, sd) => { kid = sd % 5 === 0; if (kid) kids.add(i); else kids.delete(i); return kid ? 1 : 0; }, lookAdult: (i) => { kid = false; kids.delete(i); return 0; }, escort: () => kid };
  for (let f = 0; f < 300; f++) m.frame(dt, E6);
  let alone = 0, withAdult = 0;
  for (const i of kids) if (m.ch[i]) { const j = m.mate[i]; if (j >= 0 && m.mate[j] === i && !kids.has(j)) withAdult++; else alone++; }
  console.log(`[ambient] children: ${withAdult} with an adult, ${alone} alone, escorted ${m.stats.escorted}`);
  assert.ok(withAdult > 5 && alone <= withAdult * .1, 'children walk with an adult');
}
// rail terminals: travellers on the street by the hour (estimated users a day x hour share x street share x 150 s)
{
  const [, , n, sh] = RAIL_HUBS[0], at = h => railHubPeople(n, sh, h, false);
  let day = 0; for (let h = 0; h < 24; h += .25) day += at(h) * .25;
  console.log(`[ambient] Seoul Station street travellers: 08:20 ${at(8.33).toFixed(0)}, 03:00 ${at(3).toFixed(1)}, person-hours a day ${day.toFixed(0)}`);
  assert.ok(at(8.33) > 100 && at(8.33) < 300, 'Seoul Station morning travellers on the street');
  assert.equal(at(3), 0, 'no trains at 3 a.m.');
  assert.ok(Math.abs(day - n * sh * 150 / 3600) < 1, 'the day sums to users x street share x 150 s');
}
// the light outer ring (tail): past 130 m people glide on straight pieces; full walkers inside, handed over both ways as the
// player walks; tail bodies stay on the pavement lines, never jump, never come nearer than the hand-over distance, cost little
{
  let q = 31; const r = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296), m = createAmbientSim(160, r, 400);
  const E7 = { ...E, px: -90, pz: 10, density: () => .3, tcap: 400, capN: 160 };
  const T7 = m.tail, prev = new Float32Array(400 * 2).fill(NaN), pc = new Array(400).fill(null);
  let jumps = 0, inside = 0, off = 0, samples = 0, tms = 0;
  const onLine = (b) => { let best = 1e9; const c = T7.tc[b], p = c.p; for (let k = 0; k + 3 < p.length; k += 2) { const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((T7.tx[b] - ax) * dx + (T7.tz[b] - az) * dz) / L2)); best = Math.min(best, Math.hypot(T7.tx[b] - ax - dx * t, T7.tz[b] - az - dz * t)); } return best; };
  for (let f = 0; f < 30 * 150; f++) {
    T += dt; E7.px += 1.4 * dt * (f < 30 * 120 ? 1 : 0);
    const a = performance.now(); m.frame(dt, E7); if (f > 300) tms += performance.now() - a;
    if (f < 300) continue;
    for (let b = 0; b < 400; b++) {
      if (!T7.tc[b]) { prev[2 * b] = NaN; pc[b] = null; continue; }
      assert.equal(T7.tSpeed[b], Math.hypot(T7.tVx[b], T7.tVz[b]), 'cached stride follows turns, stops and partner changes');
      T7.pos(b);
      const st = Math.hypot(T7.tx[b] - prev[2 * b], T7.tz[b] - prev[2 * b + 1]);
      if (pc[b] === T7.tseed[b] && st > 1.4 * 1.5 * dt + .05) jumps++;
      prev[2 * b] = T7.tx[b]; prev[2 * b + 1] = T7.tz[b]; pc[b] = T7.tseed[b];
      if (f % 30) continue;
      samples++;
      if (T7.tlead[b] < 0 && T7.tfade[b] >= 1 && Math.hypot(T7.tx[b] - E7.px, T7.tz[b] - E7.pz) < AMB.tHand - 3) inside++;
      if (onLine(b) > 2) off++;
    }
  }
  const S7 = m.stats;
  console.log(`[ambient] tail: ${T7.live} (target ${S7.tailTarget}), full ${m.live}/${S7.target}, want ${S7.want}, hand in ${S7.handIn}, out ${S7.handOut}, faded ${S7.tailFade || 0}, turned ${S7.tailTurn || 0}, stops ${S7.tailStops || 0}, jumps ${jumps}, inside ${inside}, off line ${off}/${samples}, ${(tms / (30 * 150 - 300)).toFixed(3)} ms/frame`);
  assert.ok(T7.live > 150 && T7.live >= S7.tailTarget * .85, 'the outer ring is filled');
  assert.ok(m.live + T7.live > Math.min(S7.want, 560) * .85, 'full and tail walkers together come near the wanted density');
  assert.ok(S7.handIn > 5 && S7.handOut > 5, 'walkers are handed over both ways as the player walks');
  assert.equal(jumps, 0, 'tail walkers never jump');
  assert.ok(S7.tailStops > 20, 'tail walkers stop now and then');
  assert.equal(inside, 0, 'no settled tail walker inside the hand-over distance');
  assert.ok(off <= samples * .01, 'tail walkers stay on the pavement lines');
}

// Seen from the air (E.air): the same street, but everybody glides like the outer ring, except the few who cross at a zebra. Nobody
// jumps when the player takes off, flies on and lands, nobody new appears in the open close by, and crossings still wait for the light.
{
  const m = createAmbientSim(300, ambRand(77), 600), T8 = m.tail;
  const E8 = { ...E, px: -40, pz: 10, density: () => .3, tcap: 300, capN: 300, seen: (x, z) => Math.hypot(x - E8.px, z - E8.pz) < AMB.seen };
  const run = (sec, vx, each) => { for (let f = 0; f < 30 * sec; f++) { T += dt; E8.px += vx * dt; m.frame(dt, E8); each?.(f); } };
  run(40, 0); const before = m.live + T8.live, red0 = m.stats.redStarts;
  const at = new Map(); let jumps = 0, popped = 0, most = 0;
  const look = () => { // a full walker lining up at the kerb slides up to a metre in one step, on the ground too
    const now = new Map();
    for (let i = 0; i < m.N; i++) if (m.ch[i]) now.set(m.seed[i], [m.x[i], m.z[i], m.fade[i]]);
    for (let b = 0; b < T8.TN; b++) if (T8.tc[b]) { T8.pos(b); now.set(T8.tseed[b], [T8.tx[b], T8.tz[b], T8.tfade[b]]); }
    if (at.size) for (const [k, [x, z, f]] of now) {
      const o = at.get(k), near = Math.hypot(x - E8.px, z - E8.pz) < AMB.seen - 5;
      if (o) { if (Math.hypot(x - o[0], z - o[1]) > 2.6 * dt + 1) jumps++; } else if (near) popped++;
    }
    for (const [k, [x, z, f]] of at) if (f > .5 && !now.has(k) && Math.hypot(x - E8.px, z - E8.pz) < AMB.seen - 5) popped++;
    at.clear(); for (const e of now) at.set(...e);
  };
  look(); E8.air = true; run(30, 0, look); const up = m.live + T8.live, full = m.live, cross0 = m.stats.crossings;
  run(60, 0, () => { look(); most = Math.max(most, m.live); }); const crossed = m.stats.crossings - cross0;
  run(6, 20, look); // on over the city
  E8.air = false; run(20, 0, look); const down = m.live;
  console.log(`[ambient] air: ${before} people before, ${up} in the air (${full} full, most ${most}), ${crossed} crossings, ${down} full after landing, jumps ${jumps}, popped ${popped}`);
  assert.ok(up > before * .8 && up < before * 1.35, 'about as many people as from the ground');
  assert.ok(most <= AMB.airFull + 2, 'only the few at the crossings take the full step');
  assert.ok(crossed > 10, 'people still cross the street');
  assert.equal(m.stats.redStarts, red0, 'and never start on red');
  assert.equal(jumps, 0, 'nobody jumps at take-off, in flight or at landing');
  assert.ok(popped <= 3, 'nobody appears or vanishes close by');
  assert.ok(down > 100, 'the street is full again after landing');
}

// Nobody jumps, walks back over the seam of two pavements, or trembles on the spot.
// Two pieces of pavement overlap by 4 m, as the city's data does at corners. A post stands on the way; the push of
// carjack.js away from posts comes in from outside on every third frame.
{
  const a = chain([0, 0, 60, 0]), b = chain([56, .4, 120, .4]);
  a.n1.push([b, 0, false]); b.n0.push([a, 1, false]);
  let seed = 77; const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const s = createAmbientSim(24, rng), post = { x: 30, z: 0, r: .3 };
  const away = o => { const dx = o.x - post.x, dz = o.z - post.z, d = Math.hypot(dx, dz) || 1; if (d < .8) { o.x += dx / d * (.8 - d); o.z += dz / d * (.8 - d); } };
  const env = { ...E, nets: [{ chs: [a, b] }], px: 58, pz: 0, avoid: away };
  const was = []; let far = 0, back = 0, over = 0;
  for (let f = 0; f < 5400; f++) {
    s.frame(dt, env);
    for (let i = 0; i < s.N; i++) {
      const p = was[i];
      if (s.st[i] === s.STATES.FREE || !s.ch[i]) { was[i] = null; continue; }
      if (p && p.seed === s.seed[i]) {
        if (Math.abs(s.x[i] - env.px) < 45) far = Math.max(far, Math.hypot(s.x[i] - p.x, s.z[i] - p.z)); // further off every second frame is guessed
        if (p.ch !== s.ch[i] && p.d * s.d[i] > 0) { over++; p.far = s.x[i]; }
        if (p.far != null && Math.abs(s.x[i] - p.far) < 6) back = Math.max(back, (p.far - s.x[i]) * p.d);
      }
      was[i] = { x: s.x[i], z: s.z[i], ch: s.ch[i], d: s.d[i], seed: s.seed[i], far: p?.seed === s.seed[i] && p.d === s.d[i] ? p.far : null };
    }
  }
  assert.ok(over > 5, `walkers pass the seam (${over})`);
  assert.ok(far < .12, `nobody moves further in one frame than legs carry them (${far.toFixed(3)} m)`);
  assert.ok(back < .3, `nobody walks back at a seam (${back.toFixed(2)} m)`);
}

// Traffic estimates velocity from the previous position on each obstacle.
// A walker entering the list must not inherit somebody else's last frame.
{
  const THREE = await import('three');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(90, 1, .01, 800);
  camera.position.set(0, 20, 5);
  camera.lookAt(0, 0, -90);
  // In place of people/walkers.js: writes down who is shown in a frame.
  let shown = [];
  const walkers = {
    person: (k, seed, id) => ({ m: { age: 34, female: false }, seed, id }), phase: (w, p, d) => p + d,
    begin() { shown = []; }, add(w, x, y, z, yaw, p, gait, style, show, how) { shown.push({ w, style, held: how.held, seen: how.seen }); return how.held ? [x, y + 1, z] : null; },
    end() {}, hide() { shown = []; }, thing: () => false, stats: () => ({ seen: shown.length }), dispose() { shown = []; },
  };
  let away = null;
  const start = (tail = 0, umb, max = 240) => createAmbientCrowd({
    THREE, scene, max, tail, umb, archs: [{ id: 'kr-office-m' }], look: () => ({ c: 0x112233 }),
    away: () => away, load: async () => ({ createWalkers: async () => walkers }),
  });
  const files = () => new Promise(ok => setTimeout(ok));
  const make = async (...a) => { const c = start(...a); c.frame(1/30, { ...E, nets: [] }, camera); await files(); return c; };
  // The moving player should not bounce off a person without a model, even
  // for a step. Once ready, the same obstacle proxy makes contact.
  {
    const c = await make(0, null, 1), m = c.sim, pos = { x: 0, y: 0, z: 0 };
    const body = createContact({ st: { pos, yaw: 0 }, velVec: { x: 0, z: 1.4 } });
    let ready = false, first, touches = 0;
    const env = { ...E, nets: [{ chs: [chain([0, 0, 60, 0])] }], px: 30 };
    const step = () => c.frame(1/30, env, camera);
    for (let i = 0; i < 45; i++) step();
    assert.equal(shown.length, 1);
    const walker = shown[0].w;
    walkers.canMeet = w => { assert.equal(w, walker); return ready; };
    env.avoid = (a, dt) => {
      first ||= a; assert.equal(a, first);
      pos.x = a.x; pos.z = a.z - .3;
      const from = [pos.x, pos.z], z = a.z;
      const impact = body.meet(a, dt, 0, -1.4);
      if (!ready) {
        assert.ok(a.z > z, 'the pedestrian still steps aside');
        assert.deepEqual([pos.x, pos.z], from);
        assert.equal(impact, 0); assert.equal(body.recoil, 0); assert.ok(!a.shv);
      } else assert.ok(impact > 0 && body.recoil > 0);
      touches++;
    };
    for (let i = 0; i < 9; i++) {
      env.px = m.x[0]; env.pz = m.z[0]; ready = i >= 6;
      step();
    }
    assert.equal(shown[0].w, walker);
    assert.equal(touches, 3);
    delete walkers.canMeet; c.dispose();
  }
  // Before the files of the people are there nobody walks either, so nobody unseen stands in the way of a car.
  {
    const c = start(), step = () => { for (let f = 0; f < 60; f++) c.frame(1/30, { ...E, walk: () => true, red: () => false }, camera); };
    away = 'a fault'; step(); await files(); step();
    assert.ok(!c.people && !shown.length && !c.ob.length && !c.sim.ch.some(Boolean));
    away = null; step(); await files(); step(); assert.ok(shown.length && c.ob.length && c.stats().visible === shown.length);
    away = 'a fault'; c.reopen(); step(); await files(); step();
    assert.ok(!c.people && !shown.length && !c.ob.length && !c.sim.ch.some(Boolean), 'everybody is put away');
    away = null; step(); await files(); step(); assert.ok(shown.length && c.ob.length, 'and comes back');
    scene.userData.moved = () => [{ arch: 5, seed: 77, x: 0, y: 0, z: -9, yaw: 0, ph: .2, sty: 0 }]; step();
    assert.equal(shown.filter(p => p.w.seed === 77 && p.seen).length, 1, 'somebody another module moves'); delete scene.userData.moved;
    c.dispose();
  }
  // A plaza can have its own paths before any ordinary pavement loads.
  const plaza = await make(), path = { ...chain([0,-16,0,-116], 4), kp: true, plaza: true };
  const north = { addPromenades(nets, x, z) {
    if (x === 0 && z === 0) nets.push({ chs: [path] });
  } };
  const visit = x => {
    const nets = [];
    if (plaza.prepareNets(nets, north, x, 0))
      plaza.frame(1/30, { ...E, nets, px: x, ok: c => c.kp, netsChanged: true }, camera);
  };
  visit(0);
  assert.ok(plaza.stats().visible > 0 && plaza.sim.ch.includes(path), 'walk on the plaza alone');
  visit(600);
  assert.equal(plaza.stats().visible, 0, 'hide only after leaving the last path');
  plaza.dispose();

  const crowd = await make();
  const env = { ...E, walk: () => true, red: () => false };
  let prior = new Map(), moved = false;
  for (let f = 0; f < 150 && !moved; f++) {
    crowd.frame(1/30, env, camera);
    const current = new Map(), list = crowd.ob;
    for (let k = 0; k < Math.min(48, crowd.sim.ob.length); k++) {
      const i = crowd.sim.ob[k], b = list[k], old = prior.get(i);
      if (old) {
        assert.equal(b, old.b, 'keep the velocity history with the same walker');
        assert.ok(Math.hypot(b.x - old.x, b.z - old.z) < .2);
        if (old.k !== k) moved = true;
      } else assert.ok(!b.tracked, 'no prior velocity on a new crossing');
      b.tracked = true;
      current.set(i, { b, k, x: b.x, z: b.z });
    }
    prior = current;
  }
  assert.ok(moved, 'two simultaneous crossings changed order');
  assert.ok(crowd.ob.length);
  crowd.hide();
  assert.equal(crowd.ob.length, 0, 'hidden pedestrians cannot block cars');
  assert.equal(crowd.stats().visible, 0);
  crowd.frame(1/30, env, camera);
  assert.ok(crowd.ob.length && !crowd.ob[0].tracked, 'resume without a stale velocity');
  crowd.frame(1/30, { ...env, nets: [] }, camera);
  assert.equal(crowd.ob.length, 0, 'waiting for the next pavement network');
  crowd.frame(1/30, env, camera);
  assert.ok(crowd.ob.length);
  env.hail = 1; env.kerb = () => 1;
  let fare;
  for (let f = 0; f < 600 && !fare; f++) {
    crowd.frame(1/30, env, camera);
    fare = crowd.ob.find(p => p.isCrowd);
  }
  assert.ok(fare);
  fare.st = { tx: true, x: fare.x + .5, z: fare.z };
  crowd.frame(1/30, env, camera);
  assert.ok(crowd.sim.dr.some(Boolean));
  crowd.dispose();
  assert.ok(fare.ab, 'release the waiting taxi');
  assert.equal(crowd.ob.length, 0);

  // Umbrellas come with the rain and go with it, over people in the picture only.
  const rainy = await make(120, { mesh: { p: [0,0,0, 1,0,0, 0,0,1], c: [50,50,50], i: [0,1,2] } });
  const parasols = scene.children.find(m => m.name === 'ambient-umbrellas');
  const turn = (umb, fov) => {
    camera.fov = fov; camera.updateProjectionMatrix();
    rainy.frame(1/30, { ...E, umb, rain: !!umb }, camera);
    assert.ok(shown.length);
    const under = shown.filter(p => p.held && p.seen).length;
    assert.equal(parasols.count, under); assert.equal(rainy.stats().umbrellas, under); assert.equal(under > 0, !!umb);
    return shown.filter(p => p.seen).length;
  };
  for (let k = 0; k < 2; k++) { const full = turn(.65, 90); assert.ok(turn(0, 28) < full); turn(.65, 28); turn(0, 90); }
  rainy.dispose();
  assert.ok(!scene.children.includes(parasols));
  camera.fov = 90;
  camera.updateProjectionMatrix();

  // The way of walking of everybody shown, including the outer ring that chooses its own before its first draw.
  async function clips(hour) {
    const group = await make(120);
    group.frame(1/30, { ...E, hour }, camera);
    const result = shown.map(p => p.style);
    assert.ok(group.sim.tail.tc.some(Boolean) && group.sim.ch.some(Boolean));
    group.dispose();
    return result;
  }
  const midnight = await clips(0);
  assert.deepEqual(midnight, await clips(23.99));
  assert.deepEqual(midnight, await clips(.01));
  assert.notDeepEqual(midnight, await clips(12));

  {
    // Rotate across a real camera rather than changing a body's visibility.
    // An offscreen figure still reaches the renderer for its shadow.
    const turn = await make();
    const view = { ...E, pairs:0, nets:[{chs:[-110,-90].map(z=>chain([-55,z,55,z]))}] };
    const step = () => turn.frame(1/30,view,camera);
    const { ch, outside, seed } = turn.sim;
    for (let f=0;f<80;f++) step();
    const visible = ch.findIndex(Boolean);
    assert.ok(visible >= 0);
    const person = seed[visible];
    const drawn = () => shown.find(p=>p.w.seed === person);
    assert.ok(drawn()?.seen);
    assert.equal(outside[visible],0);
    camera.lookAt(0,0,95);
    step();
    assert.equal(drawn()?.seen,false);
    assert.equal(outside[visible],1);
    step();
    assert.equal(outside[visible],2);
    camera.lookAt(0,0,-90);
    step();
    assert.ok(drawn()?.seen);
    assert.equal(outside[visible],0);
    turn.dispose();
  }
}

// More people than can be simulated: the street in front of the eye and all within AMB.near are full, those behind the buildings
// keep a share, and people move over where nobody sees it. Walkers out of sight take fewer steps but keep their pace.
{
  const rows = [], street = z => { const a = chain([-120, z, 0, z]), b = chain([0, z, 120, z]); a.n1 = [[b, 0, false]]; b.n0 = [[a, 1, false]]; a.n0 = []; b.n1 = []; rows.push(a, b); };
  for (let z = -120; z <= 120; z += 20) street(z);
  let facing = 0; const open = (x, z) => Math.abs(z - facing) < 1;
  const seen = (x, z) => open(x, z) && x > 0, sim = createAmbientSim(300, ambRand(9)), env = { nets: [{ chs: rows }], px: 0, pz: 0, ok: () => true, density: () => .35, walk: () => true, seen, open, hidden: (x, z) => !open(x, z), ground: () => 0 };
  const on = z => { let n = 0; for (let i = 0; i < sim.N; i++) if (sim.ch[i] && Math.abs(sim.z[i] - z) < 3) n++; return n; }, full = .35 * 240;
  let popped = 0, last = new Map();
  const run = secs => { for (let f = 0; f < secs * 30; f++) { sim.frame(1 / 30, env); if (f > 200) { for (const [i, q] of last) if (sim.seed[i] !== q[0] && seen(q[1], q[2]) && Math.abs(q[1]) < 100) popped++; } last = new Map(); for (let i = 0; i < sim.N; i++) if (sim.ch[i] && sim.fade[i] > .5) last.set(i, [sim.seed[i], sim.x[i], sim.z[i]]); } };
  run(40); const here = on(0), away = (on(-100) + on(100)) / 2;
  assert.ok(sim.stats.want > 700, `${sim.stats.want} wanted, a street that needs sharing out`);
  assert.ok(here > full * .5 && here > 2 * 300 / 13, /* twice an equal share: in view nobody steps out of a door, so it fills from its ends */ `${here} of ${full} in the street in view`); assert.ok(away > full * .1 && away < here * .6, `${away} in a street behind`);
  assert.equal(popped, 0, 'nobody comes or goes in view');
  let far = 0, metres = 0, secs = 0; const at0 = []; for (let i = 0; i < sim.N; i++) if (sim.ch[i] && sim.hid[i] && sim.st[i] === 1) at0[i] = [sim.seed[i], sim.x[i]];
  for (let f = 0; f < 64; f++) sim.frame(1 / 30, env);
  at0.forEach((q, i) => { if (sim.seed[i] === q[0] && sim.st[i] === 1 && Math.hypot(sim.x[i], sim.z[i]) > 60) { far++; metres += Math.abs(sim.x[i] - q[1]); secs += 64 / 30; } });
  assert.ok(far > 30 && metres / secs > .8 && metres / secs < 1.6, `${far} out of sight walk at ${(metres / secs).toFixed(2)} m/s`);
  facing = 100; run(40); assert.ok(on(100) > away * 1.5, `${on(100)} in the street now in view, ${away} before`);
  console.log(`[ambient] shared out: ${here} of ${full} in view, ${away} in a street behind, ${on(100)} there once it is in view`);
}
// A pedestrian shopping street carries more than an alley, the wide one more than the narrow one, up to what was counted in Myeongdong.
{
  const w = ped => ({ c: 6, zn: 'commercial', ...(ped ? { ped } : null) });
  assert.ok(zoneCap(w(8)) > 2 * zoneCap(w()) && zoneCap(w(10)) > zoneCap(w(4))); assert.ok(chainWeight(w(8)) > chainWeight(w(4)) && chainWeight(w(4)) > chainWeight(w()));
  assert.ok(2 * zoneCap(w(8)) > 66633 / 14 / 3600 / 1.2 && 2 * zoneCap(w(20)) < 3, 'both sides of the street together');
}
// Streets where the city counted passers-by: on the street itself, not on one across it, and not more than people fit.
{
  const toX = lo => (lo - 126.98) * 88237, toZ = la => (37.5636 - la) * 110950, [, day, , [la0, lo0, la1, lo1]] = COUNTS[0], at = (turn, more) => { const x = (toX(lo0) + toX(lo1)) / 2, z = (toZ(la0) + toZ(la1)) / 2; return { ...chain(turn ? [x, z - 30, x, z + 30] : [x - 30, z, x + 30, z], 6), x, z, ped: 8, ...more }; };
  const per = counted(at(false), toX, toZ).n; assert.ok(Math.abs(2 * per * 1.2 * 3600 * 14 - day) < 1, 'both sides together carry the count');
  assert.equal(counted(at(true), toX, toZ), null); assert.equal(counted(at(false, { ped: 0 }), toX, toZ), null, 'a footway is no street'); assert.equal(counted(at(false, { z: 500 }), toX, toZ), null);
  for (const r of COUNTS) assert.ok(HOURS[r[2]] && r[1] > 1e4 && r[1] / 14 / 3600 / 1.2 * Math.max(...HOURS[r[2]].sat, ...HOURS[r[2]].fri) < 4.5, 'room for everybody at the peak');
  // Each stretch lies on its street as the map has it: Myeongdong 8-gil and Insadong-gil once ran across the blocks and most of them got nobody.
  const seen = new Map(), roads = (tx, tz) => { const k = `${tx}_${tz}`; if (!seen.has(k)) { const b = fs.readFileSync(`public/chunks/c_${k}.bin`); seen.set(k, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads); } return seen.get(k); };
  const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, mapX = lo => (lo - O.lon) * O.kx, mapZ = la => (O.lat - la) * O.kz;
  for (const [m, day, at, g] of COUNTS) for (let k = 0; k + 3 < g.length; k += 2) for (const f of [.2, .5, .8]) {
    const x = mapX(g[k + 1] + (g[k + 3] - g[k + 1]) * f), z = mapZ(g[k] + (g[k + 2] - g[k]) * f); let near = 1e9;
    for (const w of roads(Math.floor(x / 500), Math.floor(z / 500))) if (w.c === 6 ? m <= 16 && w.w > 6 : m > 16 && w.c <= 3) for (let i = 0; i + 3 < w.pts.length; i += 2) { const ax = w.pts[i], az = w.pts[i + 1], bx = w.pts[i + 2] - ax, bz = w.pts[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); near = Math.min(near, Math.hypot(ax + bx * t - x, az + bz * t - z)); }
    assert.ok(near < (m > 16 ? 18 : 5), `${at} ${day}: ${near.toFixed(1)} m from its street at ${x | 0},${z | 0}`);
  }
  assert.ok(onCounted(mapX(126.98642), mapZ(37.57276), mapX, mapZ) && !onCounted(mapX(126.9890), mapZ(37.5740), mapX, mapZ), 'Insadong-gil, not the block east of it');
  // The counted hours: a full day each, no lull on a weekday afternoon, no jump, empty before dawn.
  for (const [at, H] of Object.entries(HOURS)) {
    for (const k of ['week', 'fri', 'sat', 'sun']) assert.ok(H[k].length === 24 && H[k].every(v => v > 0 && v < 3), `${at} ${k}`);
    for (let h = 13; h <= 17; h += .25) assert.ok(hourOf(H, h, 2) > .7, `${at} ${h} h on a Tuesday: ${hourOf(H, h, 2)}`);
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h += .25) assert.ok(Math.abs(hourOf(H, (h + .25) % 24, h === 23.75 ? (d + 1) % 7 : d) - hourOf(H, h, d)) < .3, `${at} day ${d} ${h} h`);
    assert.ok(hourOf(H, 4.5, 3) < .25);
  }
  assert.ok(hourOf(HOURS.gangnam, 19.5, 5) > 2 * hourOf(HOURS.gangnam, 14.5, 5) && hourOf(HOURS.myeongdong, 14.5, 2) > .85 * hourOf(HOURS.myeongdong, 12.5, 2)); 
  assert.equal(zoneCap({ c: 1, zn: 'commercial', cnt: 1.5 }), 1.5);
}
// Hongdae: the lines the map draws side by side on one street share its count, none beside or across it takes any, and the hours follow the
// survey: a weekday afternoon is no lull, Saturday evening is the peak, and Friday and Saturday run on past midnight.
{
  const toX = lo => (lo - 126.978) * 88237.38, toZ = la => (37.5665 - la) * 110950, line = (la0, lo0, la1, lo1, off = 0, more) => { const x0 = toX(lo0), z0 = toZ(la0), x1 = toX(lo1), z1 = toZ(la1), L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * off, nz = (x1 - x0) / L * off; return { ...chain([x0 + nx, z0 + nz, x1 + nx, z1 + nz], 6), x: (x0 + x1) / 2 + nx, z: (z0 + z1) / 2 + nz, ped: 6, ...more }; };
  const [day, , pace, g] = HONGDAE.rows[0], plaza = [-9, -4, 4, 9].map(o => line(g[2], g[3], g[4], g[5], o)), wide = line(g[2], g[3], g[4], g[5], 0, { ped: 12 }), full = day / 14 / 3600 / pace;
  const across = line(37.5566, 126.9240, 37.5551, 126.9246), away = line(37.4985, 127.0275, 37.5038, 127.0244), square = line(g[2], g[3], g[4], g[5], 1, { plaza: 1 });
  markHongdae([...plaza, across, away, square], toX, toZ); assert.ok(Math.abs(plaza.reduce((a, c) => a + c._hd, 0) - full) < .01 * full, 'four lines carry the street once'); assert.deepEqual([across._hd, away._hd, square._hd], [0, 0, 0]);
  markHongdae([...plaza, wide], toX, toZ); assert.ok(Math.abs(wide._hd / plaza[0]._hd - 2) < .01, 'the wide line takes twice as many');
  for (const [d, m, v] of HONGDAE.rows) assert.ok(d > 5e3 && d / 14 / 3600 / v * Math.max(...HONGDAE.sat) / m < .25, 'room for everybody at the peak, .25 people per square metre at most');
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h += .25) { const v = hongdaeHour(h, d); assert.ok(v > 0 && v < 3.4); assert.ok(Math.abs(hongdaeHour((h + .25) % 24, h === 23.75 ? (d + 1) % 7 : d) - v) < .3, 'no jump, midnight included'); }
  assert.ok(hongdaeHour(14.5, 1) > .9 * hongdaeHour(12.5, 1), 'no lull after lunch'); assert.ok(hongdaeHour(18.5, 6) > 1.4 * hongdaeHour(18.5, 2) && hongdaeHour(18.5, 6) > hongdaeHour(14.5, 6));
  assert.ok(hongdaeHour(.5, 0) > 3 * hongdaeHour(.5, 3) && hongdaeHour(23.5, 6) > 1.8 * hongdaeHour(23.5, 2), 'Saturday night is long'); assert.ok(hongdaeHour(4.5, 3) < .05);
}
