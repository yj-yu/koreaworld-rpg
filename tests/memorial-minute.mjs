// The minute of silence on Memorial Day (public/npc/memorial-minute.js, public/sfx/memorial-siren.js): when it begins, who stops, how the
// far crowd takes part, and the siren. Run: node tests/memorial-minute.mjs
import assert from 'node:assert/strict';
import { createMemorialMinute, pauseAt, lingers, SECONDS, SHARE, LATE } from '../public/npc/memorial-minute.js';
import { memorialSiren, sirenAt, LEVEL, NAME } from '../public/sfx/memorial-siren.js';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';
import { createWorldSounds, LOOPS } from '../public/sfx/world-sounds.js';

const seed = i => Math.imul(i + 1, 48271) >>> 0;
const world = (d, h) => { const w = { d, h, t: 0 }; w.m = createMemorialMinute({ day: () => w.d, hour: () => w.h, now: () => w.t }); w.go = (sec, rate = 1 / 3600) => { let heard = 0; for (let i = 0; i < sec * 2; i++) { if (w.m.at != null) heard += .5; w.t += .5; w.h += rate / 2; if (w.h >= 24) { w.h -= 24; w.d = '2027-06-06'; } } return heard; }; return w; };

// ---- once, for a minute, at ten on 6 June ----
{
  const w = world('2027-06-06', 9.99); assert.equal(w.go(30), 0, 'silent before ten'); assert.equal(w.go(120), SECONDS); assert.equal(w.go(3600), 0, 'once'); assert.equal(w.m.serial, 1);
  assert.equal(world('2027-06-05', 9.99).go(200), 0); assert.equal(world('2027-08-15', 9.99).go(200), 0); assert.equal(world('2027-06-06', 12).go(200), 0);
  assert.equal(world('2027-06-06', 9.5).go(300, 1 / 90), SECONDS, 'a game clock of 90 s an hour still gives a whole minute');
  const late = world('2027-06-06', 10.008); assert.equal(late.go(200), SECONDS, 'arriving during the minute'); assert.equal(world('2027-06-06', 10.1).go(200), 0, 'arriving after it');
  const skip = world('2027-06-06', 9); skip.go(2); skip.h = 13; assert.equal(skip.go(100), 0, 'a clock moved past it'); const quarter = world('2027-06-06', 9.75); quarter.go(2); quarter.h = 10; assert.equal(quarter.go(100), SECONDS);
  const night = world('2027-06-05', 23.9); assert.equal(night.go(2000, 1 / 90), SECONDS, 'through midnight into the day'); assert.equal(world('2027-06-06', NaN).go(10), 0, 'no clock');
}
// ---- the near citizens ----
{
  const w = world('2027-06-06', 9.9999); w.go(2); const all = Array.from({ length: 500 }, (_, i) => ({ hs0: seed(i), wt: 0, ph: 1 })), road = all.find(a => pauseAt(a.hs0) != null);
  for (let t = 0; t < SECONDS; t += .25) for (const a of all) { a.wt = Math.max(0, a.wt - .25); w.m.step(a, t, a !== road || t > 12); if (a === road && t <= 12) assert.equal(a.wt, 0, 'nobody stops on a crossing'); }
  const stood = all.filter(a => a.wt > 0); assert.ok(Math.abs(stood.length / all.length - SHARE) < .07, 'share ' + stood.length); assert.ok(stood.includes(road) && stood.every(a => a.wt < 4 && a.ph === 0), 'until shortly after the siren');
  for (const a of all) a.wt += 20; for (const a of all) w.m.step(a, SECONDS + 3.5, true); assert.ok(stood.every(a => a.wt === 0) && all.some(a => a.wt === 20), 'a slow device lets go of them in time, and of nobody else');
  for (const a of all) { const p = pauseAt(a.hs0); assert.ok(p == null || p >= .5 && p <= LATE); assert.ok(lingers(a.hs0) >= 1 && lingers(a.hs0) <= 3); }
}
// ---- the far crowd: pavements round one block ----
{
  const chain = p => { const u = [0]; for (let i = 2; i < p.length; i += 2) u.push(u.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); return { p, u, l: u.at(-1), c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (p[0] + p.at(-2)) / 2, z: (p[1] + p.at(-1)) / 2, n0: [], n1: [], r: 90, y0: 0 }; };
  const ring = [chain([-60, -60, 60, -60]), chain([60, -60, 60, 60]), chain([60, 60, -60, 60]), chain([-60, 60, -60, -60])]; ring.forEach((c, i) => { const n = ring[(i + 1) % 4]; c.n1.push([n, 0, false]); n.n0.push([c, 1, false]); });
  const N = 160, sim = createAmbientSim(N, ambRand(3), 0), { WALK, STOP } = sim.STATES, E = { nets: [{ chs: ring }], px: 0, pz: 0, ok: () => true, density: () => .16, ground: () => 0, seen: () => true, walk: () => true, red: () => false, trio: .3, pairs: .3 };
  const run = (sec, each) => { for (let f = 0; f < sec * 30; f++) { each?.(f / 30); sim.frame(1 / 30, E); } }, count = s => { let n = 0; for (let i = 0; i < N; i++) if (sim.ch[i] && sim.st[i] === s) n++; return n; };
  run(20); const walking = count(WALK), before = count(STOP); assert.ok(walking > 40, 'people about ' + walking);
  run(12, t => sim.react.minute(1, t)); const stood = count(STOP), all = stood + count(WALK); assert.ok(stood > before + all * .35 && stood < all * .9, `most stand (${stood} of ${all}, ${before} before)`);
  const at = []; for (let i = 0; i < N; i++) if (sim.st[i] === STOP) at.push([i, sim.seed[i], sim.x[i], sim.z[i]]);
  run(30, t => sim.react.minute(1, 12 + t)); let held = 0; for (const [i, s, x, z] of at) if (sim.seed[i] === s && Math.hypot(sim.x[i] - x, sim.z[i] - z) < .6) held++; assert.ok(held > at.length * .85, `they stay (${held} of ${at.length})`);
  run(4, t => sim.react.minute(1, SECONDS + t)); run(4); /* the clock is ahead of the crowd here, as with few frames a second */ assert.ok(count(WALK) > walking * .6, 'and walk on ' + count(WALK)); const n = count(STOP); assert.ok(n < stood * .5, 'few still stand ' + n);
}
// ---- the siren ----
{
  assert.equal(sirenAt(-1).gain, 0); assert.equal(sirenAt(SECONDS).gain, 0); assert.ok(sirenAt(1).gain < sirenAt(3).gain && sirenAt(1).rate < 1); for (let t = 5; t < 54; t++) assert.deepEqual(sirenAt(t), { gain: LEVEL, rate: 1 }, 'one steady tone');
  const got = [], play = (name, gain) => got.push([name, gain]); memorialSiren(play, .5, false, { at: 20 }); memorialSiren(play, 1, true, { at: 20 }); memorialSiren(play, 1, false, { at: null }); assert.deepEqual(got, [[NAME, LEVEL / 2], [NAME, 0], [NAME, 0]]);
  assert.ok(LOOPS.includes(NAME), 'silent with the rest below ground');
  // through the real mixer, with the clock of the game at ten
  const loops = [], quiet = () => {}, h = { loop: n => (loops.push(n), { g: { gain: {} } }), quiet, ramp: quiet, setRate: quiet, ready: quiet, shot: quiet, engine: () => quiet };
  const none = { update: () => ({ jets: [], boats: [], trains: [], crossings: [], work: [] }) }; globalThis.__game = { hour: 10.001, online: null };
  const real = Date.now; Date.now = () => Date.parse('2027-06-06T01:00:04Z'); try { const S = createWorldSounds(h, () => globalThis.__game, none); S.step(0, .05, { x: 0, y: 0, z: 0 }, 1); const until = performance.now() + 1500; while (performance.now() < until && !loops.includes(NAME)) { await new Promise(r => setTimeout(r, 60)); S.step(0, .05, { x: 0, y: 0, z: 0 }, 1); } assert.deepEqual(loops.filter(n => n === NAME).slice(0, 1), [NAME]); } finally { Date.now = real; }
}
console.log('memorial minute ok: ten on 6 June, people pause, the siren');
