#!/usr/bin/env node
// The far street crowd and the events of street-events.js (public/npc/ambient-events.js), on a synthetic grid of pavements:
// a blast empties the pavement from the inside outward and it fills again, an accident gathers a loose ring that dissolves,
// a car on the pavement scatters people, companions stay together, nobody jumps, vanishes in view or steps onto the road on red.
// node tests/ambient-events.mjs
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';
import { ACT, GAIT, MOST } from '../public/npc/ambient-events.js';
import { createStreetEvents } from '../public/npc/street-events.js';

const chain = (pts, c = 2) => { const u = [0]; for (let i = 2; i < pts.length; i += 2) u.push(u.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { p: pts, u, l: u.at(-1), c, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts.at(-2)) / 2, z: (pts[1] + pts.at(-1)) / 2, y0: 0, y1: 0, n0: [], n1: [], hp0: null, hp1: null }; };
// 6 x 6 blocks of 80 m: pavements round every block joined at the corners, crossings between the blocks
const B = 80, W = 7, chs = [];
for (let r = -3; r < 3; r++) for (let k = -3; k < 3; k++) {
  const x0 = k * B + W, x1 = (k + 1) * B - W, z0 = r * B + W, z1 = (r + 1) * B - W;
  const ring = [chain([x0, z0, x1, z0]), chain([x1, z0, x1, z1]), chain([x1, z1, x0, z1]), chain([x0, z1, x0, z0])];
  ring.forEach((c, i) => { const n = ring[(i + 1) % 4]; c.n1.push([n, 0, false]); n.n0.push([c, 1, false]); }); chs.push(...ring);
}
const ends = []; for (const c of chs) for (const e of [0, 1]) ends.push([c, e, e ? c.p.at(-2) : c.p[0], e ? c.p.at(-1) : c.p[1]]);
for (const [A, ea, ax, az] of ends) for (const [C, eb, bx, bz] of ends) if (A !== C && Math.abs(Math.hypot(ax - bx, az - bz) - 2 * W) < .1) (ea ? A.n1 : A.n0).push([C, eb, true]);
let T = 0; const green = (dx, dz) => (Math.abs(dx) > Math.abs(dz)) === (T % 60 < 30) && T % 30 < 25, dt = 1 / 30;

function world(seed, extra = {}, N = 300, TN = 0) {
  T = 0; const street = createStreetEvents(() => T), sim = createAmbientSim(N, ambRand(seed), TN);
  const E = { street, nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => .16, ground: () => 0, seen: (x, z) => Math.hypot(x, z) < 110, walk: (x, z, dx, dz) => green(dx, dz), red: (x, z, dx, dz) => !green(dx, dz), trio: .3, pairs: .3, tcap: TN, ...extra };
  const w = { street, sim, E, jumps: 0, popped: 0, ox: new Float32Array(N), oz: new Float32Array(N), was: new Uint8Array(N), id: new Uint32Array(N), of: new Float32Array(N),
    run(sec, each) { for (let f = 0; f < sec * 30; f++) { T += dt; sim.frame(dt, E);
      for (let i = 0; i < N; i++) { const on = !!sim.ch[i];
        if (on && w.was[i] && w.id[i] === sim.seed[i] && Math.hypot(sim.x[i] - w.ox[i], sim.z[i] - w.oz[i]) > .25 && Math.hypot(w.ox[i], w.oz[i]) < 100) w.jumps++; // further off everybody is stepped every fourth frame
        if (w.was[i] && w.of[i] > .6 && (!on || w.id[i] !== sim.seed[i]) && Math.hypot(w.ox[i], w.oz[i]) < 100) w.popped++;
        w.was[i] = on; w.id[i] = sim.seed[i]; w.ox[i] = sim.x[i]; w.oz[i] = sim.z[i]; w.of[i] = sim.fade[i]; }
      each?.(f); } },
    near: (x, z, r) => { let n = 0; for (let i = 0; i < N; i++) if (sim.ch[i] && Math.hypot(sim.x[i] - x, sim.z[i] - z) < r) n++; return n; } };
  return w;
}

{ // a blast at a kerb, seen
  const w = world(5), { sim, street } = w; w.run(20);
  const bx = 40, bz = 3, before = w.near(bx, bz, 35), all = sim.live; assert.ok(before > 8, `people near the spot before (${before})`);
  street.post('blast', bx, bz);
  const first = new Map(), ran = new Set(); let duck = 0, steps = 0, off = 0, cnt = 0; const t0 = T;
  const red0 = sim.stats.redStarts;
  const at = []; for (let i = 0; i < sim.N; i++) at[i] = sim.ch[i] ? Math.hypot(sim.x[i] - bx, sim.z[i] - bz) : -1;
  let maxLook = 0, lone = 0, pairN = 0;
  w.run(14, () => { for (let i = 0; i < sim.N; i++) { if (!sim.ch[i]) continue; if (sim.gait[i] === GAIT.DUCK) duck++; if (sim.gait[i] === GAIT.RUN) { ran.add(i); steps++; } if (sim.react.flees(i) && !first.has(i) && at[i] > 36) first.set(i, T - t0);
      const m = sim.mate[i]; if (m >= 0 && m < i && at[i] >= 0 && at[i] < 55) { pairN++; if (Math.hypot(sim.x[i] - sim.x[m], sim.z[i] - sim.z[m]) > 6) lone++; } }
    maxLook = Math.max(maxLook, sim.react.lookers); });
  const mean = (a, b) => { const q = [...first].filter(([i]) => at[i] >= a && at[i] < b).map(([, t]) => t); return q.reduce((s, t) => s + t, 0) / q.length; };
  const after = w.near(bx, bz, 35);
  console.log(`[events] blast: within 35 m ${before} before, ${after} after 14 s; ${ran.size} ran, crouched frames ${duck}, set off at ${mean(36, 48).toFixed(2)} s (36 to 48 m) and ${mean(48, 60).toFixed(2)} s (48 to 60 m), onlookers at most ${maxLook}, pairs apart ${lone}/${pairN}`);
  assert.ok(after <= before * .15, `the pavement empties (${before} to ${after})`); assert.ok(ran.size > 15 && duck > 60);
  assert.ok(mean(48, 60) > mean(36, 48), 'the wave travels outward'); assert.ok(maxLook <= MOST); assert.ok(lone < pairN * .03, 'companions stay together');
  assert.equal(sim.stats.redStarts, red0, 'nobody runs over a red light');
  let least = 99, most = 0; w.run(12, () => { const n = w.near(bx, bz, 25); most = Math.max(most, n); });
  assert.ok(most <= 2, `kept clear for a while (${most} inside 25 m)`);
  w.run(110); const again = w.near(bx, bz, 35); assert.ok(again >= before * .4, `people come back (${again} of ${before})`);
  assert.equal(sim.react.busy, 0, 'everybody goes on with their day'); assert.equal(w.jumps, 0, 'no jumps'); assert.equal(w.popped, 0, 'nobody vanishes in view');
  assert.ok(sim.live > all * .8);
}
{ // an accident: a loose ring at different distances, passers-by turn their heads and slow down, and it dissolves
  const w = world(11), { sim, street, E } = w; w.run(20);
  street.post('crash', 40, 1, { power: 1 }); let most = 0, film = 0, call = 0, turned = 0; const dist = new Map();
  w.run(25, () => { most = Math.max(most, sim.react.lookers); for (let i = 0; i < sim.N; i++) { if (!sim.ch[i]) continue; const q = Math.hypot(sim.x[i] - 40, sim.z[i] - 1), a = sim.react.act[i];
    if (sim.gait[i] === GAIT.FILM) film++; if (sim.gait[i] === GAIT.CALL) call++; if (a === ACT.GLANCE && Math.abs(sim.hd[i]) > .3) turned++;
    if (a >= ACT.WATCH && a <= ACT.CALL && sim.st[i] === 4) { dist.set(i, q); if (sim.gait[i] === GAIT.FILM || sim.gait[i] === GAIT.CALL) { const r = Math.atan2(40 - sim.x[i], 1 - sim.z[i]) - sim.yaw[i]; assert.ok(Math.abs(Math.atan2(Math.sin(r), Math.cos(r))) < .7, 'they face it'); } } } });
  const D = [...dist.values()].sort((a, b) => a - b); console.log(`[events] crash: ${dist.size} stopped to look (at most ${most} at once), ${D[0]?.toFixed(1)} to ${D.at(-1)?.toFixed(1)} m, filming frames ${film}, calling ${call}, heads turned ${turned}`);
  assert.ok(dist.size >= 5 && most <= MOST && film > 30 && turned > 100); assert.ok(D.at(-1) - D[0] > 3, 'not all at one distance');
  w.run(45); assert.equal(sim.react.lookers, 0, 'the ring dissolves'); assert.equal(sim.react.busy, 0); assert.equal(w.jumps, 0); assert.equal(w.popped, 0);
}
{ // a car along the pavement at 8 m/s: people are off before it arrives
  const w = world(23), { sim, street, E } = w; w.run(20); let hit = 0, ran = new Set(), X = -30; const who = {};
  // the pavement z = 7 from x = 7 to 73
  w.run(12, () => { X += 8 * dt; street.post('danger', X, 7, { vx: 8, who }); E.car = { x: X, z: 7, fx: 1, fz: 0, v: 8 };
    for (let i = 0; i < sim.N; i++) if (sim.ch[i]) { if (sim.react.act[i] === ACT.FLEE) ran.add(i); if (Math.abs(sim.x[i] - X) < 2 && Math.abs(sim.z[i] - 7) < .7 && sim.st[i] !== 3) hit++; } });
  E.car = null; w.run(20); console.log(`[events] car on the pavement: ${ran.size} ran from it, ${hit} walker-frames under it`);
  assert.ok(ran.size > 5); assert.equal(sim.react.busy, 0); assert.equal(w.jumps, 0);
}
{ // the outer ring runs too, and comes nearer still running
  const w = world(31, {}, 200, 200), { sim, street } = w; w.run(25); const tl = sim.tail; let n0 = 0, most = 0, jump = 0; const X = 150, px = [], pz = [], pid = [];
  street.post('blast', X, 0);
  w.run(12, () => { let k = 0; for (let b = 0; b < tl.TN; b++) { if (!tl.tc[b]) { pid[b] = 0; continue; } tl.pos(b); if (tl.tRun[b]) k++; if (pid[b] === tl.tseed[b] && Math.hypot(tl.tx[b] - px[b], tl.tz[b] - pz[b]) > .4) jump++; px[b] = tl.tx[b]; pz[b] = tl.tz[b]; pid[b] = tl.tseed[b]; } most = Math.max(most, k); });
  let inside = 0; for (let b = 0; b < tl.TN; b++) if (tl.tc[b] && Math.hypot(tl.tx[b] - X, tl.tz[b]) < 30) inside++;
  console.log(`[events] outer ring: ${most} running, ${inside} left within 30 m, jumps ${jump}`);
  assert.ok(most >= 5 && inside <= 3); assert.equal(jump, 0); w.run(60); for (let b = 0; b < tl.TN; b++) if (tl.tc[b]) assert.ok(!tl.tRun[b]);
  const b = tl.tc.findIndex((c, i) => c && tl.tlead[i] < 0);
  assert.ok(b >= 0); tl.pos(b);
  street.post('crash', tl.tx[b], tl.tz[b], { y: tl.ty[b] + 5 });
  w.run(dt);
  assert.ok(!tl.tRun.some(Boolean), 'distant walkers do not flee a collision on the bridge above');
}
{ // nothing happens: exactly the street of before, and the hook does nothing
  const sum = s => { const w = world(7, s); w.run(20); return Array.from(w.sim.x).join(); }, quiet = { any: false, get list() { throw new Error('not read'); }, live() { throw new Error('not read'); } };
  assert.equal(sum({}), sum({ street: quiet }));
  const w = world(9); w.run(5); let t = performance.now(); for (let k = 0; k < 2e5; k++) w.sim.react.frame(0, w.E); console.log(`[events] idle hook ${((performance.now() - t) / 200).toFixed(3)} us a frame`);
}
// somebody greets (life/greet.js): a few in front lift a hand or look, then walk on. A siren turns heads and stops nobody
{
  let waved = 0, asked = 0; const w = world(5); w.run(12);
  for (let k = 0; k < 30; k++) {
    const i = Array.from({ length: 300 }, (_, j) => j).find(j => w.sim.ch[j] && w.sim.st[j] === 1 && !w.sim.react.act[j] && Math.hypot(w.sim.x[j], w.sim.z[j]) < 90 && j % 30 === k); if (i == null) continue;
    const yaw = w.sim.yaw[i], id = w.sim.seed[i]; asked++; assert.ok(w.sim.react.greet({ what: 'wave', x: w.sim.x[i] + Math.sin(yaw) * 4, y: w.sim.y[i], z: w.sim.z[i] + Math.cos(yaw) * 4, yaw: yaw + Math.PI }, 2) <= 2);
    let up = 0; w.run(1.8, () => { if (w.sim.seed[i] === id && w.sim.gait[i] === GAIT.WAVE) up++; }); if (up) { waved++; assert.equal(w.sim.st[i], 4, 'stands while waving'); }
  }
  assert.ok(waved > asked * .2 && waved < asked * .85, `${waved} of ${asked} wave back`); w.run(8); assert.equal(w.sim.react.busy, 0, 'and walk on'); assert.equal(w.jumps, 0);
  const s = { n: 7, x: 0, z: 0, v: 15 }; let near = 0; for (let j = 0; j < 300; j++) if (w.sim.ch[j] && Math.hypot(w.sim.x[j], w.sim.z[j]) < 29) near++;
  w.sim.react.siren(s); const n = w.sim.react.busy; assert.ok(n >= near * .35 && n <= near + 2, `${n} of ${near} look`); w.sim.react.siren(s); assert.equal(w.sim.react.busy, n, 'each once'); w.run(5); assert.equal(w.sim.react.busy, 0);
}
console.log('[events] ok');
