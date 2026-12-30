// How the machines of the grounds move: the shader and the script reckon alike, a round begins and ends at rest, and no part leaves its machine, whatever it does
import assert from 'node:assert/strict';
import { STOREY, standing } from '../public/grounds/construction/rules.js';
import { LUFFING } from '../public/grounds/construction/rules.js';
import { swinging, falling, SWINGS } from '../public/grounds/motion/machines/tall.js';
import { FLIGHT, flung } from '../public/grounds/motion/machines/rounds.js';
import { crane as craneKind, doing } from '../public/grounds/motion/machines/crane.js';
import { HINGES } from '../public/grounds/construction/machines.js';
import { digging, lifted } from '../public/grounds/motion/machines/diggers.js';
import { lamp } from '../public/grounds/training/beside.js';
import { AMBER, ARROW, GREEN, PROGRAMME, RED, shows, untilGreen } from '../public/grounds/motion/machines/signals.js';
import { drive, ease, keyed, placesAt, run, slopes } from '../public/grounds/motion/clock.js';
import { EVER, phaseAt, planOf, where } from '../public/grounds/motion/plan.js';
import { REST, about, aroundX, aroundY, aroundZ, at, between, on, pose, rotate, times } from '../public/grounds/motion/poses.js';
import { shape } from '../public/grounds/motion/shapes.js';
import { HIGH, WIDE, writeTable } from '../public/grounds/motion/table.js';
import { kinds, plansOf } from './lib/grounds-motion-kinds.mjs';
import { cornersAt, rowsOf, setTime, shaderOf, stores } from './lib/grounds-motion.mjs';
import { testEnv } from './lib/countryside.mjs';

const { PI, abs, cos, hypot, max, min, sin } = Math;
const close = (a, b, e, text = '') => assert(abs(a - b) <= e, `${text}: ${a} is not ${b}`);
const near = (a, b, e, text) => a.forEach((v, k) => close(v, b[k], e, text));
const gap = (a, b) => hypot(...a.map((v, k) => v - b[k]));

// ---- turns and times ----

near(rotate(aroundX(PI / 2), [0, 1, 0]), [0, 0, 1], 1e-9, 'x: up goes ahead');
near(rotate(aroundY(PI / 2), [0, 0, 1]), [1, 0, 0], 1e-9, 'y: as the yaw of sculpt()');
near(rotate(aroundZ(PI / 2), [1, 0, 0]), [0, 1, 0], 1e-9, 'z: right goes up');
near(rotate(times(aroundY(.4), aroundX(.7)), [1, 2, 3]), rotate(aroundY(.4), rotate(aroundX(.7), [1, 2, 3])), 1e-9, 'one after the other');
near(at(about([1, 2, 3], aroundZ(1.1)), [1, 2, 3]), [1, 2, 3], 1e-9, 'a hinge stays');
near(at(on(pose([1, 0, 0], aroundY(PI / 2)), pose([0, 0, 2])), [0, 0, 0]), [3, 0, 0], 1e-9, 'a part goes with what carries it');
for (const [a, b] of [[[0, 0, 0], [3, 4, 5]], [[1, 5, 1], [1, 2, 1]], [[2, 2, 2], [2, 9, 2]]]) {
  const rope = between(a, b);
  near(at(rope, [0, 0, 0]), a, 1e-6, 'a rope begins');
  near(at(rope, [0, 1, 0]), b, 1e-6, 'and ends');
}
assert(ease(0) === 0 && ease(1) === 1 && ease(.5) === .5 && keyed([[0, 1], [2, 5], [3, 5]], 1)[0] === 3);
const ride = run({ cycle: 100, up: 10, down: 20, stand: 30 });
assert(ride(0) === 0 && ride(70) === 1 && ride(100) === 1);
for (let t = 1; t < 100; t++) assert(ride(t) >= ride(t - 1), 'a run never goes back');
close(ride(40) - ride(39), 1 / 55, 1e-9, 'between it goes evenly');
{
  const table = drive({ step: 1, limit: [0, ...Array(98).fill(8), 0], gain: 1, brake: 2, wait: () => 3 });
  assert(table.v.every((v, i) => !i || (v ** 2 - table.v[i - 1] ** 2) / 2 < 1.001 && (v ** 2 - table.v[i - 1] ** 2) / 2 > -2.001), 'within what a car can do');
  const p = placesAt(table, 40, 80);
  assert(p[0] === 0 && p[6] === 0 && p.at(-1) === 99 && p.every((v, i) => !i || v >= p[i - 1]));
}
{
  // a clock that stands does stand
  const u = [0, 0, 0, 1, 4, 5, 5, 5];
  const m = slopes(u, false);
  const plan = planOf({ cycle: 7, tracks: [{ path: [pose(), pose([5, 0, 0])], clock: u.map(v => v / 5) }], parts: [{}] });
  assert(m[1] === 0 && m[6] === 0);
  for (let t = 0; t < 7; t += .05) {
    const [x] = where(plan, plan.parts[0], t).p;
    assert(x > -1e-9 && x < 5 + 1e-9 && (t > 2 || abs(x) < 1e-9), `${t}: ${x}`);
  }
  // rounds are not begun after the end, nor before the beginning
  const share = (T, begin, until) => phaseAt(plan, { shift: 0 }, T, begin, until);
  close(share(17.5), .5, 1e-9);
  close(share(17.5, -EVER, 14.5), .5, 1e-9, 'a round that has begun goes on');
  assert(share(22, -EVER, 14.5) === 0 && share(17.5, 15, EVER) === 0 && share(22, 15, EVER) > 0);
}

// ---- every kind ----

setTime('2026-07-15', 14);
const env = await testEnv({ H: (x, z) => 30 + .012 * (x % 700) + .4 * sin(x / 40) * cos(z / 50), day: 195, hour: 14 });
const all = plansOf(env);
for (const kind of kinds) assert(all.some(p => p.kind === kind), `${kind} is somewhere`);

const data = new Float32Array(WIDE * HIGH * 4);
const most = {};
for (const { kind, name, plan, cost } of all) {
  for (const _ of shape(plan));
  const T0 = 1.8e9 + 1234.5;
  const used = writeTable(data, [{ plan, begin: -EVER, until: EVER }], T0, [Math.round(plan.x) - 40, Math.round(plan.z) + 25]);
  const shader = shaderOf(data);
  const span = plan.once ? 1 : plan.cycle;
  // the shader puts every corner where the script does
  for (const share of [0, .13, .38, .61, .86, .999]) {
    const now = span * share + 3;
    for (const { part, k, hidden, pose: own, points } of cornersAt(plan, T0 + now, max(1, Math.round(plan.corners[0] / 60)))) {
      const every = max(1, Math.round(plan.corners[0] / 60));
      if (hidden) {
        assert(shader([1, 1, 1], [0, 1, 0], k, now).p[1] === -9999, `${name}: a part that is gone is seen`);
        continue;
      }
      points.forEach((q, i) => {
        const j = i * every;
        const c = [part.far.p[j * 3], part.far.p[j * 3 + 1], part.far.p[j * 3 + 2]];
        const n = [part.far.v[j * 4], part.far.v[j * 4 + 1], part.far.v[j * 4 + 2]].map(v => v / 127);
        const s = shader(c, n, k, now);
        near([s.p[0] + Math.round(plan.x) - 40, s.p[1], s.p[2] + Math.round(plan.z) + 25], q, .02, `${name} part ${k} at ${share}`);
        near(s.n, rotate(own.q, n), 2e-3, `${name}: a normal`);
      });
    }
  }
  if (!plan.once) assert(plan.parts.some(part => Array.from({ length: 48 }, (_, i) => (i + .5) / 48).some(f => gap(where(plan, part, T0 + span * f).p, where(plan, part, T0).p) > 1e-3 || abs(where(plan, part, T0 + span * f).q[3] - where(plan, part, T0).q[3]) > 1e-4 || where(plan, part, T0 + span * f).s !== where(plan, part, T0).s)), `${name}: nothing moves`);
  // it stays within its circle, does not jump, and comes back to rest
  const steps = 240;
  let last = null;
  for (let i = 0; i <= steps; i++) {
    const T = T0 + span * i / steps;
    const now = cornersAt(plan, T, max(1, Math.round(plan.corners[0] / 24)));
    now.forEach(({ hidden, points }, k) => {
      for (const p of points) assert(p.every(Number.isFinite) && hypot(p[0] - plan.x, p[2] - plan.z) < plan.reach + 1, `${name}: ${hypot(p[0] - plan.x, p[2] - plan.z).toFixed(1)} m from its middle, reach ${plan.reach.toFixed(1)}`);
      if (last && !hidden && !last[k].hidden) points.forEach((p, q) => {
        const v = gap(p, last[k].points[q]) / (span / steps);
        assert(plan.once || v < 40, `${name}: part ${k} goes ${v.toFixed(0)} m/s`);
      });
    });
    last = now;
  }
  if (!plan.once) for (const part of plan.parts) {
    const [a, b] = [0, 1 - 1e-7].map(f => where(plan, { ...part, shift: 0 }, plan.cycle * f));
    if (a.s > 0 && b.s > 0 && kind !== 'belt' && kind !== 'cannon') {
      near(b.p, a.p, .05, `${name}: a round ends where it began`);
      assert(abs(a.q.reduce((s, v, k) => s + v * b.q[k], 0)) > .9995, `${name}: and turned as it was`);
    }
  }
  // no more than is said of it
  const [far, close_] = plan.corners;
  const m = most[kind] ||= { far: 0, near: 0, parts: 0, texels: 0, cost };
  Object.assign(m, { far: max(m.far, far), near: max(m.near, close_), parts: max(m.parts, plan.parts.length), texels: max(m.texels, used - 2048) });
}
for (const [kind, m] of Object.entries(most)) {
  assert(m.far <= m.cost.corners && m.parts <= m.cost.parts && m.texels <= m.cost.texels, `${kind} takes ${JSON.stringify(m)}`);
  assert(m.far + m.near <= 24000 * .6, `${kind}: too much for the mesh`);
}

// ---- machines on a building site ----

for (let t = 0; t <= 28; t += .1) {
  for (const swing of [1.75, -1.75, .5]) {
    const [, , , b] = digging(t, swing);
    const teeth = at(b, HINGES.teeth);
    const turned = abs(Math.atan2(teeth[0], teeth[2]));
    assert(teeth[1] > -.9 && teeth[1] < 4.5 && hypot(teeth[0], teeth[2]) < 8.4 && hypot(teeth[0], teeth[2]) > 2.6, `teeth at ${teeth.map(v => v.toFixed(1))} after ${t.toFixed(1)} s`);
    if (turned > .12) assert(teeth[1] > .35, `the bucket is dragged through the ground: ${teeth[1].toFixed(2)} m at ${t.toFixed(1)} s`);
  }
}
for (let t = 0; t < 64; t += .01) assert(lifted(t) >= 0 && lifted(t) <= 1.3);

let [cranes, whole, turning] = [0, 0, 0];
const buildings = rowsOf('construction');
const squares = new Map();
for (const s of buildings) {
  const k = `${Math.floor(s.x / 200)},${Math.floor(s.z / 200)}`;
  if (!squares.has(k)) squares.set(k, []);
  squares.get(k).push(s);
}
const lookedUp = stores.construction.near;
stores.construction.near = (x, z, r) => {
  const out = [];
  for (let i = Math.floor((x - r - 150) / 200); i <= (x + r + 150) / 200; i++) for (let j = Math.floor((z - r - 150) / 200); j <= (z + r + 150) / 200; j++) for (const s of squares.get(i + ',' + j) || []) if (hypot(s.x - x, s.z - z) < r + s.r) out.push(s);
  return out;
};
const flat = await testEnv({ H: () => 30 });
for (const site of buildings.filter(s => s.kind === 'crane').filter((_, i) => i % 9 === 0)) {
  cranes++;
  const place = { x: site.x, y: 30, z: site.z, yaw: site.yaw };
  const others = stores.construction.near(site.x, site.z, site.reach).filter(s => ['tower', 'frame', 'hall'].includes(s.kind));
  const masts = stores.construction.near(site.x, site.z, site.reach).filter(s => s.kind === 'crane' && s !== site);
  const inside = (s, [x, , z], m = 0) => { const [dx, dz, a, b] = [x - s.x, z - s.z, sin(s.yaw), cos(s.yaw)]; return abs(b * dx - a * dz) < s.long / 2 + m && abs(a * dx + b * dz) < s.wide / 2 + m; };
  const topOf = s => 30 + (s.kind === 'hall' ? s.high : standing(s)) + 1;
  for (const mode of ['work', 'vane:3', 'home:3', 'out:14', 'turn:0:9']) {
    const plan = craneKind.plan(site, mode, place, flat);
    if (mode === 'work') {
      whole += place.known.run?.whole ? 1 : 0;
      turning += place.known.task ? 1 : 0;
      if (place.known.task) assert(plan.cycle > 110 && plan.cycle < 700, `a round of ${plan.cycle} s`);
    }
    if (!place.known.run) continue; // it stands as it was built
    const { joints } = doing(site, place, place.known, mode);
    for (let i = 0; i <= 90; i++) {
      const t = plan.cycle * i / 90;
      const [, out, down] = joints(t);
      assert(down < site.high + 4 && down > -site.reach, `hook ${down} under the jib`);
      const top = where(plan, plan.parts[0], t);
      const hook = where(plan, plan.parts.at(-2), t);
      const load = where(plan, plan.parts.at(-1), t);
      const yaw = Math.atan2(rotate(top.q, [0, 0, 1])[0], rotate(top.q, [0, 0, 1])[2]) + site.yaw;
      const jib = site.type === LUFFING ? out : 0;
      for (let r = -10; r <= site.reach; r += 3) {
        const c = r > 0 ? r * cos(jib) : r;
        const p = [site.x + sin(yaw) * c, 30 + site.high + (r > 0 ? 1.4 + r * sin(jib) : -.6), site.z + cos(yaw) * c];
        for (const s of others) assert(!(inside(s, p) && p[1] < topOf(s)), `${mode}: the jib of ${site.k} goes through a ${s.kind}`);
        for (const s of masts) if (30 + s.high > p[1] + 1) assert(hypot(p[0] - s.x, p[2] - s.z) > 1.2, `${mode}: the jib of ${site.k} goes through a mast`);
      }
      const [s, c] = [sin(site.yaw), cos(site.yaw)];
      const p = [site.x + c * hook.p[0] + s * hook.p[2], 30 + hook.p[1] - (load.s > 0 ? 3.55 : 1), site.z - s * hook.p[0] + c * hook.p[2]];
      if (mode === 'work') for (const o of others) assert(!(inside(o, p) && p[1] < 30 + (o.kind === 'hall' ? o.high : o.built * STOREY[o.kind]) - .1), `${site.k}: the load is in a ${o.kind}`);
      assert(p[1] > 29.9, 'nothing is let down into the ground');
      if (site.type !== LUFFING) assert(hook.p[1] < site.high && hypot(hook.p[0], hook.p[2]) < site.reach + 1, 'the hook hangs from the jib');
    }
  }
}
stores.construction.near = lookedUp;
assert(turning > cranes * .7, `${turning} of ${cranes} cranes have something to do`);

// ---- rides ----

const ofKind = k => all.filter(p => p.kind === k);
for (const { plan, name } of ofKind('cabins')) {
  const n = plan.parts.length;
  for (let T = 0; T < 600; T += 7) {
    const P = plan.parts.map(part => where(plan, part, T));
    for (const p of P) near(rotate(p.q, [0, 1, 0]), [0, 1, 0], 1e-9, `${name}: a cabin hangs level`);
    P.forEach((p, i) => close(gap(p.p, P[(i + n / 2) % n].p), gap(P[0].p, P[n / 2].p), .02, `${name}: cabins keep their places on the rim`));
  }
  // and on the rims, which are another site
  const rims = ofKind('wheel').find(w => abs(w.plan.x - plan.x) < .1 && abs(w.plan.z - plan.z) < .1).plan;
  for (let T = 1e6; T < 1e6 + 600; T += 13) {
    const start = where(plan, plan.parts[0], 0).p; // a place of the rim at rest
    const turned = where(rims, rims.parts[0], T);
    const rest = where(rims, rims.parts[0], 0);
    const own = at(turned, at({ p: rotate(rest.q.map((v, i) => (i < 3 ? -v : v)), rest.p.map(v => -v)), q: rest.q.map((v, i) => (i < 3 ? -v : v)), s: 1 }, start));
    assert(gap(own, where(plan, plan.parts[0], T).p) < .03, `${name}: ${gap(own, where(plan, plan.parts[0], T).p).toFixed(2)} m between rim and cabin`);
  }
}
for (const { plan, name } of ofKind('carousel')) {
  const high = [];
  for (let T = 0; T < plan.cycle; T += .25) high.push(where(plan, { ...plan.parts[3], shift: 0 }, T).p[1]);
  assert(max(...high) - min(...high) > .25 && min(...high) > 1.1 && max(...high) < 1.7, `${name}: horses rise and sink`);
}
close(flung(0, 6, 8), 0, 1e-6, 'chairs hang');
assert(flung(1, 6, 8) > .6 && flung(1, 6, 8) < 1.1 && FLIGHT.stand > 20);
assert(max(...Array.from({ length: 1700 }, (_, i) => abs(swinging(i / 10)))) > 1 && swinging(0) === 0 && swinging(SWINGS.cycle) === 0);
for (const high of [25, 35, 45]) {
  const f = falling(high);
  let [low, top] = [Infinity, 0];
  for (let t = 0; t <= f.cycle; t += .05) [low, top] = [min(low, f.at(t)), max(top, f.at(t))];
  assert(low === 0 && abs(top - f.way) < 1e-6 && f.at(f.cycle) === 0 && f.fastest < 30, `${high} m`);
}
for (const { plan, name } of ofKind('ship')) for (let T = 0; T < plan.cycle; T += .5) for (const { points } of cornersAt(plan, T, 6)) for (const p of points) assert(p[1] > plan.y + .3, `${name}: the ship goes through its slab`);

// ---- signals ----

for (let t = 0; t < PROGRAMME; t += .5) {
  const [a, b] = [shows(0, t), shows(1, t)];
  assert(a.includes(RED) || b.includes(RED), `both roads may go at ${t}`);
  for (const road of [0, 1]) {
    const wait = untilGreen(road, t);
    assert(shows(road, t + wait).includes(GREEN) && shows(road, t + wait).includes(ARROW) && wait < PROGRAMME);
  }
}
assert(Array.from({ length: PROGRAMME }, (_, t) => shows(0, t)).some(l => l.includes(AMBER)) && typeof lamp === 'function' && REST.s === 1);
for (const { plan } of ofKind('signal').slice(0, 6)) {
  for (let t = .25; t < PROGRAMME; t += .5) assert(plan.parts.filter(p => where(plan, p, t).s > 0).length >= 1, `no lamp burns at ${t}`);
}

console.log(`[PASS] ${all.length} machines of ${kinds.length} kinds move as the shader says; ${cranes} cranes looked at, ${turning} at work, ${whole} may turn all round. Most triangles far + near, parts, texels:`,
  Object.entries(most).map(([k, m]) => `${k} ${Math.round(m.far / 3)}+${Math.round(m.near / 3)}, ${m.parts}, ${m.texels}`).join('; '));
