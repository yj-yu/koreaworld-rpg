// What goes along a way keeps to it: trains on their rails with the speed that height gives them, carts between the kerbs, riders in their slide, stones on the belt, and cars in
// their lane, that stop at red, on the hill, before one another, and go backwards into the bay
import assert from 'node:assert/strict';
import { BRAKED, LIFT } from '../public/grounds/rides/coaster/physics.js';
import { framesOfTrack } from '../public/grounds/rides/coaster/track.js';
import { HALF, laid } from '../public/grounds/rides/luge/chute.js';
import { BORE, slideFrames } from '../public/grounds/rides/water/slide.js';
import { CAR } from '../public/grounds/rides/coaster/station.js';
import { TYPES } from '../public/grounds/rides/format.js';
import { BAY, CORE, HILL, ROAD } from '../public/grounds/training/format.js';
import { coastersNear, roundOf } from '../public/grounds/motion/machines/coaster.js';
import { lugesNear, sledgesNear } from '../public/grounds/motion/machines/downhill.js';
import { lessonsNear, timetable } from '../public/grounds/motion/machines/lesson.js';
import { AXLE, HALT, NOSE, STEP, courseOf, paceOf, routeOf } from '../public/grounds/motion/machines/route.js';
import { shape } from '../public/grounds/motion/shapes.js';
import { shows, GREEN, RED, roadOf } from '../public/grounds/motion/machines/signals.js';
import { rowsOf as rowsOfWays } from '../public/grounds/motion/way.js';
import { at, inWorldOf } from './lib/grounds-motion-poses.mjs';
import { finish, plansOf } from './lib/grounds-motion-kinds.mjs';
import { arrive, cornersAt, rowsOf, setTime, stores } from './lib/grounds-motion.mjs';
import { testEnv } from './lib/countryside.mjs';

const { abs, cos, hypot, max, min, sin } = Math;
setTime('2026-07-15', 14);
const env = await testEnv({ H: (x, z) => 30 + 5 * sin(x / 300) + 2 * cos(z / 200), day: 195, hour: 14 });
const told = [];

/** Metres from a place to the line through points */
function off(p, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const d = b.map((v, k) => v - a[k]);
    const t = max(0, min(1, p.reduce((s, v, k) => s + (v - a[k]) * d[k], 0) / (d.reduce((s, v) => s + v * v, 0) || 1)));
    best = min(best, hypot(...p.map((v, k) => a[k] + d[k] * t - v)));
  }
  return best;
}

// ---- coasters ----

const rides = rowsOf('rides');
const seen = new Set();
for (const s of rides.filter(r => r.kind === 'track' && ['coaster', 'small'].includes(TYPES[r.type]))) {
  if ([...seen].some(m => hypot(m.x - s.x, m.z - s.z) < m.r + 5)) continue;
  await arrive(s.x, s.z);
  for (const m of coastersNear(stores.rides.near(s.x, s.z, 400))) {
    if ([...seen].some(o => o.key === m.key)) continue;
    seen.add(m);
    const plan = finish(m.plan('open'));
    const type = TYPES[s.type];
    const pieces = roundOf(stores.rides.near(m.x, m.z, m.r).find(p => m.key.endsWith(p.k)));
    const line = pieces.flatMap(p => framesOfTrack(p).map(f => [f.p[0] + p.x, f.p[1], f.p[2] + p.z]));
    const n = plan.parts.length;
    const mid = { ...plan.parts[0], ahead: 0, shift: 0 };
    let wide = 0; // moments off the middle of the rails: the baked track has a jog where a loop begins and ends
    let [far, fast, stood, last, low] = [0, 0, 0, null, Infinity];
    const dt = plan.cycle / 900;
    for (let i = 0; i <= 900; i++) {
      const T = plan.cycle * i / 900;
      const cars = plan.parts.map(part => inWorldOf(plan, { ...part, shift: 0 }, T));
      for (const c of cars) {
        const d = off(c.p, line);
        far = max(far, d);
        if (d > .16) wide++;
      }
      for (let k = 1; k < n; k++) {
        const d = hypot(...cars[k].p.map((v, q) => v - cars[k - 1].p[q]));
        assert(abs(d - CAR) < .35, `${m.key}: cars ${d.toFixed(2)} m apart`);
      }
      const p = inWorldOf(plan, mid, T).p;
      if (last) {
        const v = hypot(...p.map((w, k) => w - last[k])) / dt;
        fast = max(fast, v);
        if (v < .05) stood += dt;
        else if (i > 180 && i < 720) low = min(low, v);
      }
      last = p;
    }
    assert(far < .36 && wide < .01 * 900 * n, `${m.key}: ${far.toFixed(2)} m off its rails, ${wide} times`);
    assert(stood > 35 && stood < 60, `${m.key}: stands for ${stood.toFixed(0)} s`);
    if (type === 'coaster') assert(fast * 3.6 > 70 && fast * 3.6 < 110 && low > 1.2 && LIFT.speed === 2.5 && BRAKED === 5, `${m.key}: ${(fast * 3.6).toFixed(0)} km/h, slowest ${low.toFixed(1)} m/s`);
    else assert(fast < 4.6);
    told.push(`${type} ${(fast * 3.6).toFixed(0)} km/h in ${plan.cycle.toFixed(0)} s`);
  }
}
assert.equal(seen.size, 4, 'three coasters and one for children');

// ---- down the hill ----

const chutes = rides.filter(r => r.kind === 'chute');
const luges = new Map();
for (const s of chutes.filter((_, i) => i % 6 === 0)) {
  await arrive(s.x, s.z);
  for (const p of stores.rides.near(s.x, s.z, 1500)) if (p.kind === 'chute') p.laid = laid(p, env);
  for (const m of lugesNear(stores.rides.near(s.x, s.z, 200), env)) luges.set(m.key, m);
}
assert(luges.size > 6, `${luges.size} ways down`);
for (const m of luges.values()) {
  await arrive(m.x, m.z);
  const plan = finish(m.plan('open:1'));
  const pieces = stores.rides.near(m.x, m.z, m.r + 50).filter(p => p.kind === 'chute');
  const lines = pieces.map(p => laid(p, env).map(f => [f.p[0] + p.x, f.p[1], f.p[2] + p.z]));
  let many = 0;
  for (let i = 0; i < 40; i++) {
    const carts = plan.parts.map(part => inWorldOf(plan, part, 977 + plan.cycle * i / 40)).filter(p => p.s > 0);
    many = max(many, carts.length);
    carts.forEach((c, k) => {
      const d = min(...lines.map(l => off(c.p, l)));
      assert(d < HALF - .6, `${m.key}: ${d.toFixed(2)} m from the middle of the track`);
      for (const o of carts.slice(k + 1)) assert(hypot(...c.p.map((v, q) => v - o.p[q])) > 3 || abs(c.p[1] - o.p[1]) > 1.5, `${m.key}: one cart in another`);
    });
  }
  assert(many >= 2);
}
{
  const s = rides.find(r => r.kind === 'track' && TYPES[r.type] === 'alpine');
  await arrive(s.x, s.z);
  const [m] = sledgesNear(stores.rides.near(s.x, s.z, 300));
  const plan = finish(m.plan('open'));
  const [part] = plan.parts;
  let last = null;
  let [up, down] = [0, 0];
  for (let i = 1; i < 90; i++) {
    const p = inWorldOf(plan, { ...part, shift: 0 }, plan.cycle * i / 100);
    if (p.s < 0) continue;
    if (last !== null) p.p[1] > last ? up++ : down++;
    last = p.p[1];
  }
  assert(up > 10 && down > 10 && plan.parts.length > 5, `a sledge is pulled up and rolls down: ${up}, ${down}`);
}
for (const { plan, site } of plansOf(env, 5).filter(p => p.kind === 'slide')) {
  for (const _ of shape(plan));
  const line = slideFrames(site, env).map(f => [f.p[0] + site.x, f.p[1], f.p[2] + site.z]);
  for (let T = 0; T < plan.cycle; T += .7) for (const { points } of cornersAt(plan, T, 4)) for (const p of points) assert(off(p, line) < BORE + .35, `a rider ${off(p, line).toFixed(2)} m from the middle of the slide`);
}
for (const { plan, site } of plansOf(env, 5).filter(p => p.kind === 'belt')) {
  for (const _ of shape(plan));
  for (let T = 0; T < plan.cycle; T += .5) for (const { points } of cornersAt(plan, T)) for (const p of points) {
    const [dx, dz] = [p[0] - site.x, p[2] - site.z];
    const [u, v] = [cos(site.yaw) * dx - sin(site.yaw) * dz, sin(site.yaw) * dx + cos(site.yaw) * dz];
    assert(abs(v) < .46 && abs(u) < site.long / 2 + .3, `a stone beside its belt: ${u.toFixed(1)}, ${v.toFixed(2)}`);
  }
}
{
  // rows are found whichever way the pieces are told
  const P = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => ({ a: { x: a * 9, z: a }, b: { x: b * 9, z: b } }));
  const [row] = rowsOfWays([P[1], P[2], P[0]], p => [p.a, p.b]);
  assert(row.closed && row.pieces.length === 3 && rowsOfWays([P[1], P[0]], p => [p.a, p.b])[0].pieces[0] === P[0]);
}

// ---- lessons ----

const training = rowsOf('training');
const hills = training.filter(s => s.kind === 'hill');
let [courses, bays, stopped, cars, backwards] = [0, 0, 0, 0, 0];
for (const hill of hills.filter((_, i) => i % 5 === 0)) {
  await arrive(hill.x, hill.z);
  const near = stores.training.near(hill.x, hill.z, 160);
  const own = near.find(s => s.kind === 'hill' && hypot(s.x - hill.x, s.z - hill.z) < .1);
  const course = courseOf(own, near);
  assert(course && course.p > 25 && course.q > 10, `${hill.k}: no course`);
  courses++;
  const P = routeOf(course);
  const table = finish(timetable(course, P));
  // steps are even, so that the timetable is right
  P.slice(1).forEach((q, i) => {
    const d = hypot(q.u - P[i].u, q.v - P[i].v);
    assert(d < STEP * 1.6, `${hill.k}: a step of ${d.toFixed(2)} m at ${i}`);
    const turn = abs(Math.atan2(sin(q.yaw - P[i].yaw), cos(q.yaw - P[i].yaw)));
    assert(turn < .3, `${hill.k}: turns by ${turn.toFixed(2)} at ${i}`);
  });
  const pace = paceOf(course, P);
  assert(max(...pace) >= 20 / 3.6, 'over 20 km/h on the straight');
  if (course.bays.length) {
    bays++;
    assert(P.some(q => q.back), `${hill.k}: a bay that nobody uses`);
  }
  backwards += P.some(q => q.back) ? 1 : 0;
  // the whole car stays on the asphalt
  const inBay = (u, v) => course.bays.some(b => {
    const [a, d] = [-(v + ROAD.half + BAY.long / 2), u - b];
    return abs(a) < BAY.long / 2 + 1.4 && abs(d) < BAY.lane / 2 + .25 || abs(a) < BAY.bay / 2 + 1 && d > 0 && d < BAY.lane / 2 + BAY.deep;
  });
  const { p, q: half } = course;
  const wide = ROAD.half + .3;
  const onLoop = (u, v) => {
    const [a, b] = [abs(u), abs(v)];
    const [x, y] = [a - (p - ROAD.turn), b - (half - ROAD.turn)];
    if (x > 0 && y > 0) return abs(hypot(x, y) - ROAD.turn) < wide;
    return abs(b - half) < wide && a < p || abs(a - p) < wide && b < half;
  };
  const onCross = (u, v) => course.cores.length > 0 && (abs(v) < wide && abs(u) < p || course.cores.some(c => abs(u - c.u) < CORE - 1.8 && abs(v - c.v) < CORE - 1.8));
  for (const q of P) {
    for (const [a, b] of [[NOSE + AXLE, .85], [NOSE + AXLE, -.85], [AXLE - 2.2, .85], [AXLE - 2.2, -.85]]) {
      const [u, v] = [q.u + sin(q.yaw) * a + cos(q.yaw) * b, q.v + cos(q.yaw) * a - sin(q.yaw) * b];
      assert(onLoop(u, v) || onCross(u, v) || inBay(u, v), `${hill.k}: a corner of the car is off the road at ${u.toFixed(1)}, ${v.toFixed(1)} of ${p.toFixed(1)} by ${half.toFixed(1)}`);
    }
  }
  // it goes over no line while its signal is red
  P.forEach((q, i) => {
    if (typeof q.halt !== 'object') return;
    const { leave, t } = table.times[i];
    assert(shows(q.halt.road, leave).includes(GREEN), `${hill.k}: over the line at red`);
    if (leave > t) stopped++;
    const c = q.halt.core;
    const [ahead] = [hypot(c.u - q.u, c.v - q.v)];
    assert(ahead > CORE + NOSE && ahead < HALT + 2.5);
  });
  // the signals in the game are those that the timetable goes by
  for (const s of near.filter(o => o.kind === 'signal' && course.pieces.includes(o))) {
    const [dx, dz] = [s.x - course.x, s.z - course.z];
    const [u, v] = [cos(course.yaw) * dx - sin(course.yaw) * dz, sin(course.yaw) * dx + cos(course.yaw) * dz];
    const core = course.cores.reduce((a, c) => (hypot(c.u - u, c.v - v) < hypot(a.u - u, a.v - v) ? c : a));
    assert.equal(roadOf(s), abs(u - core.u) > abs(v - core.v) ? 0 : 1, `${s.k}: hangs over the other road`);
  }
  // all cars of the plan: apart, and on the ground
  const m = lessonsNear([own], env)[0];
  const plan = finish(m.plan('drive'));
  cars += plan.parts.length;
  for (let T = 3; T < plan.cycle; T += 1.7) {
    const C = plan.parts.map(part => inWorldOf(plan, part, T));
    C.forEach((c, k) => {
      const h = c.p[1] - env.H(c.p[0], c.p[2]);
      assert(h > .03 && h < HILL.high + .25, `${hill.k}: a car ${h.toFixed(2)} m over the ground`);
      const nose = at(c, [0, 0, 1]);
      assert(abs(nose[1] - c.p[1]) < .25, 'it does not stand on its nose');
      for (const o of C.slice(k + 1)) assert(hypot(c.p[0] - o.p[0], c.p[2] - o.p[2]) > 4.6, `${hill.k}: two cars ${hypot(c.p[0] - o.p[0], c.p[2] - o.p[2]).toFixed(1)} m apart`);
    });
  }
  for (const s of m.sites) assert.equal(s.kind, 'car');
}
assert(stopped > courses / 3 && bays > courses / 3 && backwards === bays && cars > courses * 1.3, `${courses} courses, ${bays} with bays, ${stopped} stops at red, ${cars} cars`);
assert(shows(0, 40).includes(RED));
console.log(`[PASS] ${told.join(', ')}; ${luges.size} ways down luge tracks; ${courses} courses, ${bays} with bays: ${cars} cars, ${stopped} stops at red`);
